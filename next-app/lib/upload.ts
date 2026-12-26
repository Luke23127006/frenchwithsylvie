import { getSignedUploadUrls } from "@/lib/actions/storage";
import type { AttachmentType } from "@/lib/types";

export interface UploadableAttachment {
  id: string;
  type: AttachmentType;
  file?: File;
  blob?: Blob;
  name: string;
}

export interface UploadedAttachmentMetadata {
  fileName: string;
  fileUrl: string;
  fileType: AttachmentType;
  orderIndex: number;
}

export function uploadFileToSignedUrl(options: {
  url: string;
  file: Blob;
  fileName: string;
  contentType?: string;
  includeAuthBearer?: boolean;
  timeoutMs?: number;
  onProgress?: (percentage: number) => void;
}): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", options.url, true);

    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (anonKey) {
      xhr.setRequestHeader("apikey", anonKey);
      if (options.includeAuthBearer) {
        xhr.setRequestHeader("Authorization", `Bearer ${anonKey}`);
      }
    }

    xhr.setRequestHeader("Content-Type", options.contentType || "application/octet-stream");
    if (options.timeoutMs) {
      xhr.timeout = options.timeoutMs;
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && options.onProgress) {
        options.onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        options.onProgress?.(100);
        resolve();
      } else {
        reject(new Error(`Upload failed for ${options.fileName}. Retry saving.`));
      }
    };

    xhr.onerror = () => reject(new Error(`Network error uploading ${options.fileName}. Retry saving.`));
    xhr.ontimeout = () => reject(new Error(`Upload timed out for ${options.fileName}. Retry saving.`));
    xhr.send(options.file);
  });
}

export async function uploadAttachmentsToBucket(options: {
  bucketName: "assignments" | "submissions";
  attachments: UploadableAttachment[];
  onProgress?: (attachment: UploadableAttachment, percentage: number) => void;
}): Promise<UploadedAttachmentMetadata[]> {
  const uploaded: UploadedAttachmentMetadata[] = [];

  for (let i = 0; i < options.attachments.length; i++) {
    const att = options.attachments[i];
    const fileToUpload =
      att.file || new File([att.blob!], att.name, { type: att.blob!.type || "application/octet-stream" });

    const signedUrlResult = await getSignedUploadUrls({
      files: [{ fileName: fileToUpload.name, bucketName: options.bucketName }],
    });

    if (signedUrlResult.error || !signedUrlResult.data?.length) {
      throw new Error(`Failed to initialize upload for ${att.name}`);
    }

    const { path, token, publicUrl } = signedUrlResult.data[0];
    const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/upload/sign/${options.bucketName}/${path}?token=${token}`;

    await uploadFileToSignedUrl({
      url,
      file: fileToUpload,
      fileName: att.name,
      contentType: fileToUpload.type || "application/octet-stream",
      includeAuthBearer: true,
      onProgress: (percentage) => options.onProgress?.(att, percentage),
    });

    uploaded.push({
      fileName: att.name,
      fileUrl: publicUrl,
      fileType: att.type,
      orderIndex: i,
    });
  }

  return uploaded;
}
