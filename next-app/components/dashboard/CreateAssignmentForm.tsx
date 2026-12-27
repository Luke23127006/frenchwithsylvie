"use client";

import { useState, useTransition, useEffect } from "react";
import { CalendarBlank, Plus } from "@phosphor-icons/react";
import toast from "react-hot-toast";
import { v4 as uuidv4 } from "uuid";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { DatePickerTime } from "@/components/ui/date-picker-time";
import {
  MultiAttachmentUploader,
  type StagedAttachment,
} from "@/components/MultiAttachmentUploader";
import { AssigneePicker } from "@/components/dashboard/AssigneePicker";
import { createAssignment } from "@/lib/actions/assignments";
import { uploadAttachmentsToBucket } from "@/lib/upload";
import type { StudentSummary } from "@/lib/types";

interface CreateAssignmentFormProps {
  students: StudentSummary[];
  selectedStudents: string[];
  onSelectedStudentsChange: (nextIds: string[]) => void;
  onCreated: () => void;
  onCancel?: () => void;
}

function getDefaultPublishAt() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(8, 0, 0, 0);
  const tzOffset = tomorrow.getTimezoneOffset() * 60000;
  return new Date(tomorrow.getTime() - tzOffset).toISOString().slice(0, 16);
}

export function CreateAssignmentForm({
  students,
  selectedStudents,
  onSelectedStudentsChange,
  onCreated,
  onCancel,
}: CreateAssignmentFormProps) {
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
      const message =
        "Files are still uploading. Are you sure you want to leave and cancel the upload?";
      e.returnValue = message;
      return message;
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isUploading]);

  const handleSelectAll = () => {
    if (selectedStudents.length === students.length) {
      onSelectedStudentsChange([]);
    } else {
      onSelectedStudentsChange(students.map((s) => s.id));
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedStudents.length === 0) {
      toast.error("Please select at least one student to assign.");
      return;
    }

    if (!title.trim()) {
      toast.error("Please provide a title for the assignment.");
      return;
    }

    setIsUploading(true);
    setUploadProgress({});

    try {
      let attachmentsToUpload = stagedAttachments;
      const imageAttachments = stagedAttachments.filter((att) =>
        att.file?.type.startsWith("image/")
      );
      if (imageAttachments.length > 0) {
        const { convertImagesToPDF } = await import("@/lib/pdf");
        const pdfFile = await convertImagesToPDF(
          imageAttachments.map((att) => att.file!)
        );
        const imageIds = new Set(imageAttachments.map((att) => att.id));
        const pdfAttachment: StagedAttachment = {
          id: uuidv4(),
          type: "document",
          file: pdfFile,
          url: URL.createObjectURL(pdfFile),
          name: pdfFile.name,
        };
        attachmentsToUpload = [
          ...stagedAttachments.filter((att) => !imageIds.has(att.id)),
          pdfAttachment,
        ];
      }

      const uploadedAttachments = await uploadAttachmentsToBucket({
        bucketName: "assignments",
        attachments: attachmentsToUpload,
        onProgress: (att, percentage) => {
          setUploadProgress((prev) => ({ ...prev, [att.name]: percentage }));
        },
      });

      startTransition(async () => {
        const createResult = await createAssignment({
          title: title.trim(),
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
        setIsScheduled(false);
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
    <form onSubmit={handleCreateAssignment} className="space-y-5">
      <div className="grid gap-2">
        <Label htmlFor="title">Assignment Title</Label>
        <Input
          id="title"
          placeholder="e.g., Chapter 4: L'Imparfait"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={isPending || isUploading}
          required
        />
      </div>

      <div className="flex items-center justify-between rounded-xl border border-border bg-muted/30 p-3.5">
        <div className="flex items-center gap-3">
          <CalendarBlank className="h-5 w-5 text-primary" weight="duotone" />
          <div className="space-y-0.5">
            <Label>Schedule Assignment</Label>
            <p className="text-xs text-muted-foreground">
              Publish and notify students automatically at a later time
            </p>
          </div>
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

      <div className="space-y-2">
        <Label>Materials (PDF, Images, Audio)</Label>
        <MultiAttachmentUploader
          attachments={stagedAttachments}
          setAttachments={setStagedAttachments}
          uploadProgress={uploadProgress}
          isUploading={isUploading}
          allowRecord={false}
          onRecordingChange={setIsRecording}
        />
      </div>

      <div className="space-y-2.5 border-t border-border pt-4">
        <div className="flex items-center justify-between">
          <div>
            <Label>Assign Students</Label>
            <p className="text-xs text-muted-foreground">
              Select who should receive this assignment.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleSelectAll}
            disabled={isPending || isUploading}
          >
            {selectedStudents.length === students.length ? "Deselect All" : "Select All"}
          </Button>
        </div>
        <AssigneePicker
          students={students}
          selectedIds={selectedStudents}
          onChange={onSelectedStudentsChange}
          idPrefix="student"
          heightClass="h-[180px]"
        />
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isPending || isUploading}
          >
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          disabled={isPending || isUploading || isRecording}
          className="gap-1.5"
        >
          <Plus className="h-4 w-4" weight="bold" />
          {isUploading ? "Uploading..." : isPending ? "Creating..." : "Create Assignment"}
        </Button>
      </div>
    </form>
  );
}
