import "server-only";
import type { TokenPayload } from "./auth";
import type { AdminSupabaseClient } from "./supabase-admin";

export async function requireTeacherAssignmentAccess(
  supabase: AdminSupabaseClient,
  user: TokenPayload,
  assignmentId: string
) {
  if (user.role !== "teacher" && user.role !== "admin") {
    throw new Error("Unauthorized");
  }

  const { data: assignment, error } = await supabase
    .from("assignments")
    .select("id, created_by, deleted_at")
    .eq("id", assignmentId)
    .single();

  if (error || !assignment) {
    throw new Error("Assignment not found or access denied.");
  }

  if (user.role !== "admin" && assignment.created_by !== user.id) {
    throw new Error("Assignment not found or access denied.");
  }

  return assignment;
}

export async function requireStudentAssignmentAccess(
  supabase: AdminSupabaseClient,
  user: TokenPayload,
  assignmentId: string
) {
  if (user.role !== "student") {
    throw new Error("Unauthorized");
  }

  const { data: assignment, error } = await supabase
    .from("assignments")
    .select("id, is_hidden, deleted_at, assignment_assignees!inner(student_id)")
    .eq("id", assignmentId)
    .eq("assignment_assignees.student_id", user.id)
    .is("deleted_at", null)
    .single();

  if (error || !assignment || assignment.is_hidden) {
    throw new Error("Assignment not found or you are not assigned to it.");
  }

  return assignment;
}
