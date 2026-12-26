import "server-only";
import * as React from "react";
import { Resend } from "resend";
import { createAdminClient, type AdminSupabaseClient } from "../supabase-admin";
import { getAppBaseUrl } from "../app-url";
import { NewAssignmentEmail } from "@/emails/NewAssignmentEmail";
import SubmissionReceivedEmail from "@/emails/SubmissionReceivedEmail";
import AssignmentGradedEmail from "@/emails/AssignmentGradedEmail";

type NotificationSettingsRow = {
  email: string;
  notify_new_assignment?: boolean;
  notify_submission_received?: boolean;
  notify_assignment_graded?: boolean;
};

function unwrapSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  return apiKey ? new Resend(apiKey) : null;
}

function getFromEmail(): string {
  return process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";
}

async function dispatchInAppNotification(
  supabase: AdminSupabaseClient,
  payload: {
    user_id: string;
    type: string;
    title: string;
    message: string;
    action_url: string;
  }
) {
  const { data: inserted, error } = await supabase
    .from("in_app_notifications")
    .insert(payload)
    .select()
    .single();

  if (error || !inserted) {
    console.error("Failed to insert in-app notification:", error);
    return;
  }

  await supabase.channel(`user_notifications_${payload.user_id}`).send({
    type: "broadcast",
    event: "new_notification",
    payload: inserted,
  });
}

export async function notifyNewAssignment(
  params: {
    assignmentId: string;
    assignmentTitle: string;
    teacherName: string;
    assigneeIds: string[];
  },
  supabase: AdminSupabaseClient = createAdminClient()
) {
  if (params.assigneeIds.length === 0) return;

  const { data: studentsData, error } = await supabase
    .from("users")
    .select("id, full_name, user_notification_settings(email, notify_new_assignment)")
    .in("id", params.assigneeIds);

  if (error || !studentsData?.length) {
    if (error) console.error("Failed to fetch students for assignment notification:", error);
    return;
  }

  const assignmentLink = `${getAppBaseUrl()}/assignment/${params.assignmentId}`;
  const resend = getResendClient();
  const fromEmail = getFromEmail();

  for (const student of studentsData) {
    await dispatchInAppNotification(supabase, {
      user_id: student.id,
      type: "new_assignment",
      title: "New Assignment",
      message: `You have a new assignment: ${params.assignmentTitle}`,
      action_url: `/assignment/${params.assignmentId}`,
    });

    if (!resend) continue;

    const settings = unwrapSingle(
      student.user_notification_settings as NotificationSettingsRow | NotificationSettingsRow[] | null
    );
    if (settings?.email && settings.notify_new_assignment) {
      try {
        await resend.emails.send({
          from: fromEmail,
          to: settings.email,
          subject: `New Assignment: ${params.assignmentTitle}`,
          react: React.createElement(NewAssignmentEmail, {
            studentName: student.full_name,
            assignmentTitle: params.assignmentTitle,
            teacherName: params.teacherName,
            assignmentLink,
          }),
        });
      } catch (emailError) {
        console.error("Failed to send new assignment email to", settings.email, emailError);
      }
    }
  }
}

export async function notifySubmissionReceived(
  params: {
    assignmentId: string;
    studentName: string;
  },
  supabase: AdminSupabaseClient = createAdminClient()
) {
  const { data: assignmentData, error } = await supabase
    .from("assignments")
    .select("title, created_by, users!assignments_created_by_fkey(full_name)")
    .eq("id", params.assignmentId)
    .single();

  if (error || !assignmentData?.created_by) {
    if (error) console.error("Failed to fetch assignment for submission notification:", error.message);
    return;
  }

  const teacherId = assignmentData.created_by;

  await dispatchInAppNotification(supabase, {
    user_id: teacherId,
    type: "submission_received",
    title: "New Submission",
    message: `${params.studentName} submitted: ${assignmentData.title}`,
    action_url: `/dashboard/assignment/${params.assignmentId}`,
  });

  const resend = getResendClient();
  if (!resend) return;

  const { data: settings } = await supabase
    .from("user_notification_settings")
    .select("email, notify_submission_received")
    .eq("user_id", teacherId)
    .maybeSingle();

  if (settings?.email && settings.notify_submission_received) {
    const teacherProfile = unwrapSingle(
      assignmentData.users as { full_name?: string } | { full_name?: string }[] | null
    );
    const teacherName = teacherProfile?.full_name || "Teacher";
    const submissionLink = `${getAppBaseUrl("http://localhost:3000")}/dashboard/assignment/${params.assignmentId}`;

    try {
      await resend.emails.send({
        from: getFromEmail(),
        to: settings.email,
        subject: `New Submission: ${assignmentData.title}`,
        react: React.createElement(SubmissionReceivedEmail, {
          teacherName,
          studentName: params.studentName,
          assignmentTitle: assignmentData.title,
          submissionLink,
        }),
      });
    } catch (emailError) {
      console.error("Failed to send submission received email:", emailError);
    }
  }
}

export async function notifyAssignmentGraded(
  params: {
    assignmentId: string;
    assignmentTitle: string;
    studentId: string;
    teacherName: string;
    grade: string | null;
    feedback: string | null;
  },
  supabase: AdminSupabaseClient = createAdminClient()
) {
  const { data: studentData, error } = await supabase
    .from("users")
    .select("id, full_name, user_notification_settings(email, notify_assignment_graded)")
    .eq("id", params.studentId)
    .maybeSingle();

  if (error || !studentData) {
    if (error) console.error("Failed to fetch student for grading notification:", error);
    return;
  }

  await dispatchInAppNotification(supabase, {
    user_id: params.studentId,
    type: "assignment_graded",
    title: "Assignment Graded",
    message: `Your assignment "${params.assignmentTitle || "Assignment"}" has been graded.`,
    action_url: `/assignment/${params.assignmentId}`,
  });

  const resend = getResendClient();
  if (!resend) return;

  const settings = unwrapSingle(
    studentData.user_notification_settings as NotificationSettingsRow | NotificationSettingsRow[] | null
  );

  if (settings?.email && settings.notify_assignment_graded) {
    const assignmentLink = `${getAppBaseUrl("http://localhost:3000")}/assignment/${params.assignmentId}`;
    try {
      await resend.emails.send({
        from: getFromEmail(),
        to: settings.email,
        subject: `Assignment Graded: ${params.assignmentTitle || "Your Assignment"}`,
        react: React.createElement(AssignmentGradedEmail, {
          studentName: studentData.full_name,
          assignmentTitle: params.assignmentTitle || "Assignment",
          teacherName: params.teacherName || "Your Teacher",
          assignmentLink,
          grade: params.grade,
          feedback: params.feedback,
        }),
      });
    } catch (emailError) {
      console.error("Failed to send assignment graded email:", emailError);
    }
  }
}
