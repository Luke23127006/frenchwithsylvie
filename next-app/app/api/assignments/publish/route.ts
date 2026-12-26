import { NextRequest, NextResponse } from "next/server";
import { verifySignatureAppRouter } from "@upstash/qstash/nextjs";
import { createAdminClient } from "@/lib/supabase-admin";
import { notifyNewAssignment } from "@/lib/services/notifications";

async function handler(req: NextRequest) {
  try {
    const body = (await req.json()) as { assignmentId?: string };
    const { assignmentId } = body;

    if (!assignmentId) {
      return NextResponse.json({ error: "assignmentId is required" }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    // 0. Verify the assignment's current state to handle Zombie Events
    const { data: existingAssignment, error: fetchError } = await adminSupabase
      .from("assignments")
      .select("id, is_hidden, deleted_at")
      .eq("id", assignmentId)
      .single();

    if (fetchError || !existingAssignment) {
      return NextResponse.json({ success: true, message: "Assignment not found, skipping." });
    }

    if (existingAssignment.deleted_at !== null) {
      return NextResponse.json({ success: true, message: "Assignment deleted, skipping." });
    }

    if (existingAssignment.is_hidden === false) {
      return NextResponse.json({ success: true, message: "Assignment already visible, skipping." });
    }

    // 1. Unhide the assignment and clear publish_at
    const { data: assignmentData, error: assignmentError } = await adminSupabase
      .from("assignments")
      .update({
        is_hidden: false,
        publish_at: null,
      })
      .eq("id", assignmentId)
      .select(
        `
        *,
        users!assignments_created_by_fkey (full_name)
      `
      )
      .single();

    if (assignmentError || !assignmentData) {
      console.error("Failed to unhide assignment:", assignmentError);
      return NextResponse.json({ error: "Failed to update assignment" }, { status: 500 });
    }

    // 2. Fetch assignees and dispatch notifications
    const { data: assigneesData, error: assigneesError } = await adminSupabase
      .from("assignment_assignees")
      .select("student_id")
      .eq("assignment_id", assignmentId);

    if (assigneesError || !assigneesData) {
      console.error("Failed to fetch assignees:", assigneesError);
      return NextResponse.json({ error: "Failed to fetch assignees" }, { status: 500 });
    }

    const assigneeIds = assigneesData.map((a) => a.student_id);
    if (assigneeIds.length > 0) {
      const rawTeacher = Array.isArray(assignmentData.users)
        ? assignmentData.users[0]
        : assignmentData.users;
      const teacherName = rawTeacher?.full_name || "Your Teacher";

      await notifyNewAssignment(
        {
          assignmentId,
          assignmentTitle: assignmentData.title,
          teacherName,
          assigneeIds,
        },
        adminSupabase
      );
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Webhook processing error:", error);
    const message = error instanceof Error ? error.message : "Webhook processing error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export const POST = verifySignatureAppRouter(handler, {
  currentSigningKey: process.env.QSTASH_CURRENT_SIGNING_KEY || "dummy_key_for_build",
  nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY || "dummy_key_for_build",
});
