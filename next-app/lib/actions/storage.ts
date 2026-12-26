"use server";

import { z } from "zod";
import { createSafeAction } from "../safe-action";

const signedUploadUrlsSchema = z.object({
  files: z
    .array(
      z.object({
        fileName: z.string().min(1),
        bucketName: z.enum(["assignments", "submissions"]),
      })
    )
    .min(1),
});

export const getSignedUploadUrls = createSafeAction(
  signedUploadUrlsSchema,
  [],
  async ({ input, supabase }) => {
    return await Promise.all(
      input.files.map(async (f) => {
        const fileExt = f.fileName.split(".").pop();
        const newFileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;

        const { data, error } = await supabase.storage
          .from(f.bucketName)
          .createSignedUploadUrl(newFileName);

        if (error) throw new Error(`Failed to create signed URL for ${f.fileName}: ${error.message}`);

        const { data: publicUrlData } = supabase.storage
          .from(f.bucketName)
          .getPublicUrl(newFileName);

        return {
          originalName: f.fileName,
          token: data.token,
          path: data.path,
          publicUrl: publicUrlData.publicUrl,
        };
      })
    );
  }
);
