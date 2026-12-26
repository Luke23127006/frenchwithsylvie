import "server-only";
import { z } from "zod";
import { createSafeAction } from "../safe-action";
import type { StudentSummary } from "../types";

export const getAllStudents = createSafeAction(
  z.object({}),
  ["teacher", "admin"],
  async ({ supabase }): Promise<StudentSummary[]> => {
    const { data, error } = await supabase
      .from("users")
      .select("id, full_name, username")
      .eq("role", "student");

    if (error) throw new Error(error.message);
    return data || [];
  }
);
