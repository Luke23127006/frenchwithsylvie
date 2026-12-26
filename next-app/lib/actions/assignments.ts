"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { createSafeAction } from "../safe-action";
import { requireTeacherAssignmentAccess } from "../authz";
import { getAppBaseUrl } from "../app-url";
import { notifyNewAssignment } from "../services/notifications";
import type {
  AssignmentAttachment,
  AssigneeWithSubmission,
  AttachmentType,
  StudentAssignmentDetail,
  StudentAssignmentSummary,
  SubmissionAttachment,
  SubmissionWithAttachments,
  TeacherAssignmentDetail,
  TeacherAssignmentSummary,
  TrashedAssignmentSummary,
} from "../types";

export const createAssignment = createSafeAction(
  z.object({
    title: z.string().min(1),
    attachments: z.array(
      z.object({
        fileUrl: z.string(),
        fileName: z.string(),
        fileType: z.enum(["document", "audio"]),
        orderIndex: z.number(),
      })
    ),
    submissionFormat: z.enum(["DOCUMENT", "AUDIO", "BOTH"]),
    assigneeIds: z.array(z.string()),
    publishAt: z.string().optional(),
  }),
  ["teacher"],
  async ({ input, supabase, user }) => {
    const { data: assignmentData, error: assignmentError } = await supabase
      .from("assignments")
      .insert([
        {
          title: input.title,
          submission_format: input.submissionFormat,
          created_by: user.id,
          is_hidden: !!input.publishAt,
          publish_at: input.publishAt || null,
        },
      ])
      .select();

    if (assignmentError) throw new Error(assignmentError.message);

    const assignmentId = assignmentData[0].id;

    if (input.attachments.length > 0) {
      const attachmentsToInsert = input.attachments.map((att) => ({
        assignment_id: assignmentId,
        file_name: att.fileName,
        file_url: att.fileUrl,
        file_type: att.fileType,
        order_index: att.orderIndex,
      }));

      const { error: attachmentsError } = await supabase
        .from("assignment_attachments")
        .insert(attachmentsToInsert);

      if (attachmentsError) {
        console.error("Failed to insert attachments:", attachmentsError);
        throw new Error("Failed to save assignment attachments: " + attachmentsError.message);
      }
    }

    if (input.assigneeIds.length > 0) {
      const assigneesToInsert = input.assigneeIds.map((id) => ({
        assignment_id: assignmentId,
        student_id: id,
      }));

      const { error: assigneesError } = await supabase
        .from("assignment_assignees")
        .insert(assigneesToInsert);

      if (assigneesError) throw new Error(assigneesError.message);

      if (input.publishAt) {
        try {
          const { Client } = await import("@upstash/qstash");
          const qstashClient = new Client({ token: process.env.QSTASH_TOKEN! });

          await qstashClient.publishJSON({
            url: `${getAppBaseUrl()}/api/assignments/publish`,
            body: { assignmentId },
            notBefore: Math.floor(new Date(input.publishAt).getTime() / 1000),
          });
        } catch (error) {
          console.error("Failed to schedule assignment publish with QStash:", error);
        }
      } else {
        const teacherName = user.full_name || "Your Teacher";
        const assigneeIds = input.assigneeIds;
        const assignmentTitle = input.title;
        after(async () => {
          try {
            await notifyNewAssignment({
              assignmentId,
              assignmentTitle,
              teacherName,
              assigneeIds,
            });
          } catch (error) {
            console.error("Failed to send assignment notifications:", error);
          }
        });
      }
    }

    revalidatePath("/dashboard");
    return assignmentData;
  }
);

export const getAssignments = createSafeAction(
  z.object({}),
  [],
  async ({ user, supabase }): Promise<StudentAssignmentSummary[] | TeacherAssignmentSummary[]> => {
    if (user.role === "student") {
      const { data, error } = await supabase
        .from("assignments")
        .select(
          `
          *,
          assignment_assignees!inner(student_id),
          submissions (id, student_id, grade)
        `
        )
        .eq("assignment_assignees.student_id", user.id)
        .is("deleted_at", null)
        .eq("is_hidden", false)
        .order("created_at", { ascending: false });

      if (error) throw new Error(error.message);

      return (data || []).map((assignment) => {
        const submissions = assignment.submissions || [];
        const userSubmission = submissions.find((sub) => sub.student_id === user.id);
        return {
          id: assignment.id,
          title: assignment.title,
          file_url: assignment.file_url,
          audio_urls: assignment.audio_urls,
          submission_format: assignment.submission_format,
          created_by: assignment.created_by,
          created_at: assignment.created_at,
          is_hidden: assignment.is_hidden,
          publish_at: assignment.publish_at,
          deleted_at: assignment.deleted_at,
          submissions_count: submissions.length,
          has_submitted: !!userSubmission,
          grade: userSubmission?.grade ?? null,
        };
      });
    } else {
      let query = supabase
        .from("assignments")
        .select(
          `
          *,
          submissions (id, grade),
          assignment_assignees (count)
        `
        )
        .is("deleted_at", null);

      if (user.role !== "admin") {
        query = query.eq("created_by", user.id);
      }

      const { data, error } = await query.order("created_at", { ascending: false });

      if (error) throw new Error(error.message);

      return (data || []).map((assignment) => {
        const submissions = assignment.submissions || [];
        const assigneesCount = assignment.assignment_assignees?.[0]?.count ?? 0;
        return {
          id: assignment.id,
          title: assignment.title,
          file_url: assignment.file_url,
          audio_urls: assignment.audio_urls,
          submission_format: assignment.submission_format,
          created_by: assignment.created_by,
          created_at: assignment.created_at,
          is_hidden: assignment.is_hidden,
          publish_at: assignment.publish_at,
          deleted_at: assignment.deleted_at,
          submissions_count: submissions.length,
          ungraded_submissions_count: submissions.filter((sub) => sub.grade === null).length,
          assignees_count: assigneesCount,
        };
      });
    }
  }
);

export const getAssignmentById = createSafeAction(
  z.object({ id: z.string() }),
  [],
  async ({ input, user, supabase }): Promise<StudentAssignmentDetail> => {
    const { data, error } = await supabase
      .from("assignments")
      .select(
        `
        *,
        assignment_assignees(student_id),
        assignment_attachments(*)
      `
      )
      .eq("id", input.id)
      .is("deleted_at", null)
      .single();

    if (error) throw new Error(error.message);

    if (user.role === "student") {
      if (data.is_hidden) throw new Error("Assignment not found");

      const isAssigned = (data.assignment_assignees || []).some(
        (a) => a.student_id === user.id
      );

      if (!isAssigned) throw new Error("You are not assigned to this assignment.");
    } else if (user.role !== "admin" && data.created_by !== user.id) {
      throw new Error("Assignment not found or access denied.");
    }

    const attachments: AssignmentAttachment[] = (data.assignment_attachments || []).map((att) => ({
      ...att,
      file_type: (att.file_type === "audio" ? "audio" : "document") as AttachmentType,
    }));

    return {
      id: data.id,
      title: data.title,
      file_url: data.file_url,
      audio_urls: data.audio_urls,
      submission_format: data.submission_format,
      created_by: data.created_by,
      created_at: data.created_at,
      is_hidden: data.is_hidden,
      publish_at: data.publish_at,
      deleted_at: data.deleted_at,
      assignment_attachments: attachments,
    };
  }
);

export const getAssignmentDetailsForTeacher = createSafeAction(
  z.object({ assignmentId: z.string() }),
  ["teacher", "admin"],
  async ({ input, user, supabase }): Promise<TeacherAssignmentDetail> => {
    await requireTeacherAssignmentAccess(supabase, user, input.assignmentId);

    const { data: assignment, error: assignmentError } = await supabase
      .from("assignments")
      .select("*, assignment_attachments(*)")
      .eq("id", input.assignmentId)
      .single();

    if (assignmentError) throw new Error(assignmentError.message);

    const { data: assigneesData, error: assigneesError } = await supabase
      .from("assignment_assignees")
      .select(
        `
        student_id,
        users ( full_name, username )
      `
      )
      .eq("assignment_id", input.assignmentId);

    if (assigneesError) throw new Error(assigneesError.message);

    const { data: submissionsData, error: submissionsError } = await supabase
      .from("submissions")
      .select(
        `
        *,
        submission_attachments (*)
      `
      )
      .eq("assignment_id", input.assignmentId);

    if (submissionsError) throw new Error(submissionsError.message);

    const assignees: AssigneeWithSubmission[] = (assigneesData || []).map((a) => {
      const rawUser = Array.isArray(a.users) ? a.users[0] : a.users;
      const rawSubmission = (submissionsData || []).find((s) => s.student_id === a.student_id);

      let submission: SubmissionWithAttachments | null = null;
      if (rawSubmission) {
        const sortedAttachments: SubmissionAttachment[] = [
          ...(rawSubmission.submission_attachments || []),
        ]
          .sort((attA, attB) => attA.order_index - attB.order_index)
          .map((att) => ({
            ...att,
            file_type: (att.file_type === "audio" ? "audio" : "document") as AttachmentType,
          }));

        submission = {
          ...rawSubmission,
          submission_attachments: sortedAttachments,
        };
      }

      return {
        id: a.student_id,
        full_name: rawUser?.full_name || "Unknown Student",
        username: rawUser?.username || "",
        has_submitted: !!submission,
        submission,
      };
    });

    const assignmentAttachments: AssignmentAttachment[] = (
      assignment.assignment_attachments || []
    ).map((att) => ({
      ...att,
      file_type: (att.file_type === "audio" ? "audio" : "document") as AttachmentType,
    }));

    return {
      id: assignment.id,
      title: assignment.title,
      file_url: assignment.file_url,
      audio_urls: assignment.audio_urls,
      submission_format: assignment.submission_format,
      created_by: assignment.created_by,
      created_at: assignment.created_at,
      is_hidden: assignment.is_hidden,
      publish_at: assignment.publish_at,
      deleted_at: assignment.deleted_at,
      assignment_attachments: assignmentAttachments,
      assignees,
    };
  }
);

export const updateAssignees = createSafeAction(
  z.object({
    assignmentId: z.string(),
    newAssigneeIds: z.array(z.string()),
  }),
  ["teacher", "admin"],
  async ({ input, user, supabase }) => {
    await requireTeacherAssignmentAccess(supabase, user, input.assignmentId);

    const { error: deleteError } = await supabase
      .from("assignment_assignees")
      .delete()
      .eq("assignment_id", input.assignmentId);
    if (deleteError) throw new Error(deleteError.message);

    if (input.newAssigneeIds.length > 0) {
      const assigneesToInsert = input.newAssigneeIds.map((id) => ({
        assignment_id: input.assignmentId,
        student_id: id,
      }));
      const { error: insertError } = await supabase
        .from("assignment_assignees")
        .insert(assigneesToInsert);
      if (insertError) throw new Error(insertError.message);
    }

    revalidatePath(`/dashboard/assignment/${input.assignmentId}`);
    return { success: true };
  }
);

export const updateAssignmentTitle = createSafeAction(
  z.object({
    assignmentId: z.string(),
    title: z.string().min(1),
  }),
  ["teacher", "admin"],
  async ({ input, user, supabase }) => {
    await requireTeacherAssignmentAccess(supabase, user, input.assignmentId);

    const { data, error } = await supabase
      .from("assignments")
      .update({ title: input.title })
      .eq("id", input.assignmentId)
      .select()
      .single();

    if (error) throw new Error(error.message);

    revalidatePath(`/dashboard/assignment/${input.assignmentId}`);
    revalidatePath(`/dashboard`);
    return data;
  }
);

export const updateAssignmentFormat = createSafeAction(
  z.object({
    assignmentId: z.string(),
    submissionFormat: z.enum(["DOCUMENT", "AUDIO", "BOTH"]),
  }),
  ["teacher", "admin"],
  async ({ input, user, supabase }) => {
    await requireTeacherAssignmentAccess(supabase, user, input.assignmentId);

    const { count, error: countError } = await supabase
      .from("submissions")
      .select("*", { count: "exact", head: true })
      .eq("assignment_id", input.assignmentId);

    if (countError) throw new Error(countError.message);

    if (count && count > 0) {
      throw new Error("Cannot change format because submissions already exist.");
    }

    const { data, error } = await supabase
      .from("assignments")
      .update({ submission_format: input.submissionFormat })
      .eq("id", input.assignmentId)
      .select()
      .single();

    if (error) throw new Error(error.message);

    revalidatePath(`/dashboard/assignment/${input.assignmentId}`);
    return data;
  }
);

export const toggleHideAssignment = createSafeAction(
  z.object({
    assignmentId: z.string(),
    isHidden: z.boolean(),
  }),
  ["teacher", "admin"],
  async ({ input, user, supabase }) => {
    await requireTeacherAssignmentAccess(supabase, user, input.assignmentId);

    const { error } = await supabase
      .from("assignments")
      .update({ is_hidden: input.isHidden })
      .eq("id", input.assignmentId);

    if (error) throw new Error(error.message);

    revalidatePath(`/dashboard`);
    return { success: true };
  }
);

export const moveToTrash = createSafeAction(
  z.object({ assignmentId: z.string() }),
  ["teacher", "admin"],
  async ({ input, user, supabase }) => {
    await requireTeacherAssignmentAccess(supabase, user, input.assignmentId);

    const { error } = await supabase
      .from("assignments")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", input.assignmentId);

    if (error) throw new Error(error.message);

    revalidatePath(`/dashboard`);
    return { success: true };
  }
);

export const restoreAssignment = createSafeAction(
  z.object({ assignmentId: z.string() }),
  ["teacher", "admin"],
  async ({ input, user, supabase }) => {
    await requireTeacherAssignmentAccess(supabase, user, input.assignmentId);

    const { error } = await supabase
      .from("assignments")
      .update({ deleted_at: null })
      .eq("id", input.assignmentId);

    if (error) throw new Error(error.message);

    revalidatePath(`/dashboard`);
    return { success: true };
  }
);

export const permanentlyDeleteAssignment = createSafeAction(
  z.object({ assignmentId: z.string() }),
  ["teacher", "admin"],
  async ({ input, user, supabase }) => {
    await requireTeacherAssignmentAccess(supabase, user, input.assignmentId);

    const { error } = await supabase
      .from("assignments")
      .delete()
      .eq("id", input.assignmentId);

    if (error) throw new Error(error.message);

    revalidatePath(`/dashboard`);
    return { success: true };
  }
);

export const getTrashedAssignments = createSafeAction(
  z.object({}),
  ["teacher", "admin"],
  async ({ user, supabase }): Promise<TrashedAssignmentSummary[]> => {
    let query = supabase
      .from("assignments")
      .select(
        `
        *,
        submissions (count)
      `
      )
      .not("deleted_at", "is", null);

    if (user.role !== "admin") {
      query = query.eq("created_by", user.id);
    }

    const { data, error } = await query.order("deleted_at", { ascending: false });

    if (error) throw new Error(error.message);

    return (data || []).map((assignment) => ({
      id: assignment.id,
      title: assignment.title,
      file_url: assignment.file_url,
      audio_urls: assignment.audio_urls,
      submission_format: assignment.submission_format,
      created_by: assignment.created_by,
      created_at: assignment.created_at,
      is_hidden: assignment.is_hidden,
      publish_at: assignment.publish_at,
      deleted_at: assignment.deleted_at,
      submissions_count: assignment.submissions?.[0]?.count ?? 0,
    }));
  }
);
