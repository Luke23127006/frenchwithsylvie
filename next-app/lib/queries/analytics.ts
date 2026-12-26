import "server-only";
import { z } from "zod";
import { createSafeAction } from "../safe-action";
import { getStudentOverview } from "../analytics";

export const getClassOverviewData = createSafeAction(
  z.object({}),
  ["teacher", "admin"],
  async ({ supabase }) => {
    const { data, error } = await supabase
      .from("users")
      .select("id, full_name, assignment_assignees(assignment_id), submissions(assignment_id, grade)")
      .eq("role", "student")
      .order("full_name", { ascending: true });

    if (error) {
      console.error("Failed to fetch class overview:", error);
      throw new Error(error.message);
    }
    return (data || []).map(getStudentOverview);
  }
);

export const getStudentDetailedAnalytics = createSafeAction(
  z.object({ studentId: z.string() }),
  ["teacher", "admin"],
  async ({ input, supabase }) => {
    const [profileRes, submissionsRes, assignedRes] = await Promise.all([
      supabase
        .from("users")
        .select("id, full_name, username, role")
        .eq("id", input.studentId)
        .single(),
      supabase
        .from("submissions")
        .select("id, assignment_id, submitted_at, grade, feedback, assignments(title)")
        .eq("student_id", input.studentId)
        .order("submitted_at", { ascending: true }),
      supabase
        .from("assignment_assignees")
        .select("assignments(id, title, created_at, is_hidden)")
        .eq("student_id", input.studentId),
    ]);

    if (submissionsRes.error) throw new Error(submissionsRes.error.message);
    if (assignedRes.error) throw new Error(assignedRes.error.message);

    return {
      profile: profileRes.data,
      profileError: profileRes.error,
      submissions: submissionsRes.data,
      submissionsError: submissionsRes.error,
      assigned: assignedRes.data,
      assignedError: assignedRes.error,
    };
  }
);
