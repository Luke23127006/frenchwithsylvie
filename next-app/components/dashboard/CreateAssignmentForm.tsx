"use client";

import { useState, useTransition, useEffect } from "react";
import { Plus } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { DatePickerTime } from "@/components/ui/date-picker-time";
import { MultiAttachmentUploader, type StagedAttachment } from "@/components/MultiAttachmentUploader";
import { createAssignment } from "@/lib/actions/assignments";
import { uploadAttachmentsToBucket } from "@/lib/upload";

interface CreateAssignmentFormProps {
  selectedStudents: string[];
  onCreated: () => void;
}

function getDefaultPublishAt() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(8, 0, 0, 0);
  const tzOffset = tomorrow.getTimezoneOffset() * 60000;
  return new Date(tomorrow.getTime() - tzOffset).toISOString().slice(0, 16);
}

export function CreateAssignmentForm({ selectedStudents, onCreated }: CreateAssignmentFormProps) {
  const [title, setTitle] = useState("");
  const [stagedAttachments, setStagedAttachments] = useState<StagedAttachment[]>([]);
  const [isScheduled, setIsScheduled] = useState(false);
  const [publishAt, setPublishAt] = useState(getDefaultPublishAt);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [isRecording, setIsRecording] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!isUploading) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      const message = "Files are still uploading. Are you sure you want to leave and cancel the upload?";
      e.returnValue = message;
      return message;
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isUploading]);

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedStudents.length === 0) {
      toast.error("Please select at least one student to assign.");
      return;
    }

    if (!title) {
      toast.error("Please provide a title for the assignment.");
      return;
    }

    const hasImages = stagedAttachments.some((att) => att.file?.type.startsWith("image/"));
    if (hasImages) {
      toast.error("Please convert your images to a PDF before creating the assignment.");
      return;
    }

    setIsUploading(true);
    setUploadProgress({});

    try {
      const uploadedAttachments = await uploadAttachmentsToBucket({
        bucketName: "assignments",
        attachments: stagedAttachments,
        onProgress: (att, percentage) => {
          setUploadProgress((prev) => ({ ...prev, [att.name]: percentage }));
        },
      });

      startTransition(async () => {
        const createResult = await createAssignment({
          title,
          attachments: uploadedAttachments,
          submissionFormat: "BOTH",
          assigneeIds: selectedStudents,
          publishAt: isScheduled ? new Date(publishAt).toISOString() : undefined,
        });

        if (createResult.error) {
          toast.error(`Creation failed: ${createResult.error}`);
          setIsUploading(false);
          return;
        }

        toast.success("Assignment created successfully!");
        setTitle("");
        setStagedAttachments([]);
        setIsUploading(false);
        setUploadProgress({});
        onCreated();
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Upload failed";
      toast.error(`Error: ${message}`);
      setIsUploading(false);
    }
  };

  return (
    <Card className="md:col-span-1">
      <CardHeader>
        <CardTitle>Create New Assignment</CardTitle>
        <CardDescription>Upload a new PDF or image document for your students.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleCreateAssignment} className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="title">Assignment Title</Label>
            <Input
              id="title"
              placeholder="e.g., Chapter 1 Homework"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isPending}
              required
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
            <div className="space-y-0.5">
              <Label>Schedule Assignment</Label>
              <p className="text-xs text-muted-foreground">Publish this assignment at a later time</p>
            </div>
            <Switch
              checked={isScheduled}
              onCheckedChange={setIsScheduled}
              disabled={isPending || isUploading}
            />
          </div>

          {isScheduled && (
            <div className="space-y-2">
              <DatePickerTime
                value={publishAt}
                onChange={setPublishAt}
                disabled={isPending || isUploading}
              />
            </div>
          )}

          <MultiAttachmentUploader
            attachments={stagedAttachments}
            setAttachments={setStagedAttachments}
            uploadProgress={uploadProgress}
            isUploading={isUploading}
            allowRecord={false}
            onRecordingChange={setIsRecording}
          />
          <Button
            type="submit"
            className="w-full md:w-auto"
            disabled={isPending || isUploading || isRecording}
          >
            <Plus className="mr-2 h-4 w-4" />{" "}
            {isUploading ? "Uploading..." : isPending ? "Creating..." : "Create Assignment"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
