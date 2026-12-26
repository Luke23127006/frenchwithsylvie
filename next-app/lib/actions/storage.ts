"use server";

import { cookies } from "next/headers";
import { verifyToken } from "../auth";
import { createAdminClient } from "../supabase-admin";

export async function uploadFile(formData: FormData) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;
    if (!token) return { error: "Not authenticated" };

    const user = await verifyToken(token);
    if (!user) return { error: "Invalid token" };

    const file = formData.get("file") as File;
    const bucketName = formData.get("bucketName") as string;
    if (!["assignments", "submissions"].includes(bucketName)) return { error: "Invalid upload bucket" };

    if (!file) {
      return { error: "No file provided" };
    }

    const supabase = createAdminClient();

    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error } = await supabase.storage
      .from(bucketName)
      .upload(filePath, file);

    if (error) {
      console.error("Upload error:", error);
      return { error: error.message };
    }

    const { data: publicUrlData } = supabase.storage
      .from(bucketName)
      .getPublicUrl(filePath);

    return { data: { url: publicUrlData.publicUrl } };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "An unexpected error occurred";
    return { error: message };
  }
}

export async function getSignedUploadUrls(input: { files: { fileName: string; bucketName: string }[] }) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;
    if (!token) return { error: "Not authenticated" };

    const user = await verifyToken(token);
    if (!user) return { error: "Invalid token" };

    const supabaseAdmin = createAdminClient();

    const results = await Promise.all(
      input.files.map(async (f) => {
        if (!["assignments", "submissions"].includes(f.bucketName)) throw new Error("Invalid upload bucket");
        const fileExt = f.fileName.split('.').pop();
        const newFileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;

        const { data, error } = await supabaseAdmin.storage
          .from(f.bucketName)
          .createSignedUploadUrl(newFileName);

        if (error) throw new Error(`Failed to create signed URL for ${f.fileName}: ${error.message}`);

        const { data: publicUrlData } = supabaseAdmin.storage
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

    return { data: results };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "An unexpected error occurred";
    return { error: message };
  }
}
