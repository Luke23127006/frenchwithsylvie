"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { signToken } from "@/lib/auth";
import { createSafeAction } from "@/lib/safe-action";
import type { NotificationSettingsData } from "@/lib/types";

export const generateOAuthState = createSafeAction(
  z.object({}),
  [],
  async ({ user }): Promise<string> => {
    return await signToken({ id: user.id, role: user.role, state: user.state });
  }
);

export const getNotificationSettings = createSafeAction(
  z.object({}),
  [],
  async ({ user, supabase }): Promise<NotificationSettingsData | null> => {
    const { data, error } = await supabase
      .from("user_notification_settings")
      .select(
        "email, notify_new_assignment, notify_assignment_graded, notify_deadline_reminder, notify_submission_received"
      )
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return data;
  }
);

const updatePreferencesSchema = z.object({
  notify_new_assignment: z.boolean().optional(),
  notify_assignment_graded: z.boolean().optional(),
  notify_deadline_reminder: z.boolean().optional(),
  notify_submission_received: z.boolean().optional(),
});

export const updateNotificationPreferences = createSafeAction(
  updatePreferencesSchema,
  [],
  async ({ input, user, supabase }) => {
    const { error } = await supabase
      .from("user_notification_settings")
      .update(input)
      .eq("user_id", user.id);

    if (error) {
      console.error("Failed to update notification preferences:", error);
      throw new Error("Failed to update preferences");
    }

    revalidatePath("/dashboard");
    revalidatePath("/student");
    return { success: true };
  }
);

export const unlinkEmail = createSafeAction(
  z.object({}),
  [],
  async ({ user, supabase }) => {
    const { error } = await supabase
      .from("user_notification_settings")
      .delete()
      .eq("user_id", user.id);

    if (error) {
      console.error("Failed to unlink email:", error);
      throw new Error("Failed to unlink email");
    }

    revalidatePath("/dashboard");
    revalidatePath("/student");
    return { success: true };
  }
);
