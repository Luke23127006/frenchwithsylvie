"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { createSafeAction } from "../safe-action";
import { saveReviewSchema } from "../feedback";
import { cleanupFeedbackFiles, saveFeedbackReview } from "../feedback-server";
import { requireStudentAssignmentAccess, requireTeacherAssignmentAccess } from "../authz";
import { notifyAssignmentGraded, notifySubmissionReceived } from "../services/notifications";
import type { AttachmentType, SubmissionAttachment, SubmissionWithAttachments } from "../types";

export const submitSolution = createSafeAction(
  z
    .object({
      assignmentId: z.string(),
      attachments: z.array(
        z.object({
          fileName: z.string(),
          fileUrl: z.string(),
          fileType: z.enum(["document", "audio"]),
          orderIndex: z.number(),
        })
      ),
    })
    .refine((data) => data.attachments.length > 0, {
      message: "At least one attachment must be provided",
    }),
  ["student"],
  async ({ input, user, supabase }) => {
    await requireStudentAssignmentAccess(supabase, user, input.assignmentId);

    const { data: existing } = await supabase
      .from("submissions")
      .select("id, file_url, audio_url, grade")
      .eq("assignment_id", input.assignmentId)
      .eq("student_id", user.id)
      .maybeSingle();

    if (existing?.grade !== null && existing?.grade !== undefined) {
      throw new Error(
        "This submission has already been graded and cannot be modified. Please contact your teacher."
      );
    }

    let data;
    let error;
    let submissionId: string | undefined;

    const firstDoc = input.attachments.find((a) => a.fileType === "document");
    const firstAudio = input.attachments.find((a) => a.fileType === "audio");
    const legacyFileUrl = firstDoc ? firstDoc.fileUrl : null;
    const legacyAudioUrl = firstAudio ? firstAudio.fileUrl : null;

    if (existing) {
      submissionId = existing.id;
      const result = await supabase
        .from("submissions")
        .update({
          file_url: legacyFileUrl,
          audio_url: legacyAudioUrl,
        })
        .eq("id", existing.id)
        .select();
      data = result.data;
      error = result.error;

      await supabase.from("submission_attachments").delete().eq("submission_id", submissionId);
    } else {
      const fallbackUrl = legacyFileUrl || legacyAudioUrl || input.attachments[0]?.fileUrl;
      const result = await supabase
        .from("submissions")
        .insert([
          {
            assignment_id: input.assignmentId,
            student_id: user.id,
            student_name: user.full_name,
            file_url: legacyFileUrl || (legacyAudioUrl ? null : fallbackUrl),
            audio_url: legacyAudioUrl || (legacyFileUrl ? null : fallbackUrl),
          },
        ])
        .select();
      data = result.data;
      error = result.error;
      if (data && data.length > 0) {
        submissionId = data[0].id;
      }
    }

    if (error) throw new Error(error.message);

    if (submissionId && input.attachments.length > 0) {
      const attachmentsToInsert = input.attachments.map((att) => ({
        submission_id: submissionId,
        file_name: att.fileName,
        file_url: att.fileUrl,
        file_type: att.fileType,
        order_index: att.orderIndex,
      }));

      const { error: attachError } = await supabase
        .from("submission_attachments")
        .insert(attachmentsToInsert);

      if (attachError) throw new Error(attachError.message);
    }

    const assignmentId = input.assignmentId;
    const studentName = user.full_name;
    after(async () => {
      try {
        await notifySubmissionReceived({ assignmentId, studentName });
      } catch (err) {
        console.error("Failed to send submission notification:", err);
      }
    });

    revalidatePath(`/dashboard/assignment/${input.assignmentId}`);
    revalidatePath(`/dashboard/analytics/${user.id}`);
    revalidatePath("/dashboard/analytics");
    return data;
  }
);

export const getSubmissionsByAssignment = createSafeAction(
  z.object({ assignmentId: z.string() }),
  ["teacher", "admin"],
  async ({ input, user, supabase }): Promise<SubmissionWithAttachments[]> => {
    await requireTeacherAssignmentAccess(supabase, user, input.assignmentId);

    const { data, error } = await supabase
      .from("submissions")
      .select(
        `
        *,
        submission_attachments (*)
      `
      )
      .eq("assignment_id", input.assignmentId)
      .order("submitted_at", { ascending: false });

    if (error) throw new Error(error.message);

    return (data || []).map((sub) => {
      const sortedAttachments: SubmissionAttachment[] = [...(sub.submission_attachments || [])]
        .sort((a, b) => a.order_index - b.order_index)
        .map((att) => ({
          ...att,
          file_type: (att.file_type === "audio" ? "audio" : "document") as AttachmentType,
        }));
      return {
        ...sub,
        submission_attachments: sortedAttachments,
      };
    });
  }
);

export const gradeSubmission = createSafeAction(
  saveReviewSchema,
  ["teacher"],
  async ({ input, user }) => {
    const data = await saveFeedbackReview(user, input);

    after(async () => {
      try {
        await cleanupFeedbackFiles();
      } catch (error) {
        console.error("Feedback cleanup:", error);
      }

      if (data.student_id) {
        try {
          const assignmentTitle = Array.isArray(data.assignments)
            ? data.assignments[0]?.title
            : data.assignments?.title;
          await notifyAssignmentGraded({
            assignmentId: data.assignment_id,
            assignmentTitle: assignmentTitle || "Assignment",
            studentId: data.student_id,
            teacherName: user.full_name || "Your Teacher",
            grade: input.grade,
            feedback: input.feedback,
          });
        } catch (error) {
          console.error("Failed to send grading notification:", error);
        }
      }
    });

    revalidatePath(`/dashboard/assignment/${data.assignment_id}`);
    revalidatePath(`/assignment/${data.assignment_id}`);
    if (data.student_id) revalidatePath(`/dashboard/analytics/${data.student_id}`);
    revalidatePath("/dashboard/analytics");
    return data;
  }
);

export const removeSubmissionReview = createSafeAction(
  z.object({ submissionId: z.string().uuid() }),
  ["teacher"],
  async ({ input, user }) => {
    const data = await saveFeedbackReview(user, {
      submissionId: input.submissionId,
      grade: null,
      feedback: null,
      attachmentIds: [],
    });
    after(async () => {
      try {
        await cleanupFeedbackFiles();
      } catch (error) {
        console.error("Feedback cleanup:", error);
      }
    });
    revalidatePath(`/dashboard/assignment/${data.assignment_id}`);
    revalidatePath(`/assignment/${data.assignment_id}`);
    if (data.student_id) revalidatePath(`/dashboard/analytics/${data.student_id}`);
    revalidatePath("/dashboard/analytics");
    return data;
  }
);

export const getStudentSubmission = createSafeAction(
  z.object({ assignmentId: z.string() }),
  ["student"],
  async ({ input, user, supabase }): Promise<SubmissionWithAttachments | null> => {
    const { data, error } = await supabase
      .from("submissions")
      .select(
        `
        *,
        submission_attachments (*)
      `
      )
      .eq("assignment_id", input.assignmentId)
      .eq("student_id", user.id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;

    const sortedAttachments: SubmissionAttachment[] = [...(data.submission_attachments || [])]
      .sort((a, b) => a.order_index - b.order_index)
      .map((att) => ({
        ...att,
        file_type: (att.file_type === "audio" ? "audio" : "document") as AttachmentType,
      }));

    return {
      ...data,
      submission_attachments: sortedAttachments,
    };
  }
);

export const removeSubmission = createSafeAction(
  z.object({
    submissionId: z.string(),
    assignmentId: z.string(),
  }),
  ["student"],
  async ({ input, user, supabase }) => {
    const { data: existing, error: fetchError } = await supabase
      .from("submissions")
      .select("id, grade")
      .eq("id", input.submissionId)
      .eq("student_id", user.id)
      .maybeSingle();

    if (fetchError) throw new Error(fetchError.message);
    if (!existing) throw new Error("Submission not found.");
    if (existing.grade !== null && existing.grade !== undefined) {
      throw new Error(
        "This submission has already been graded and cannot be removed. Please contact your teacher."
      );
    }

    const { error } = await supabase
      .from("submissions")
      .delete()
      .eq("id", input.submissionId)
      .eq("student_id", user.id);

    if (error) throw new Error(error.message);

    revalidatePath(`/assignment/${input.assignmentId}`);
    revalidatePath(`/dashboard/analytics/${user.id}`);
    revalidatePath("/dashboard/analytics");
    return { success: true };
  }
);
