"use client";

import { useState, useTransition } from "react";
import toast from "react-hot-toast";
import { v4 as uuidv4 } from "uuid";
import {
  CheckCircle,
  FileText,
  GraduationCap,
  PaperPlaneTilt,
  Trash,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  MultiAttachmentUploader,
  type StagedAttachment,
} from "@/components/MultiAttachmentUploader";
import { MaterialViewer } from "@/components/student/MaterialViewer";
import { FeedbackCard } from "@/components/student/FeedbackCard";
import { removeSubmission, submitSolution } from "@/lib/actions/submissions";
import { uploadAttachmentsToBucket } from "@/lib/upload";
import type { StudentAssignmentDetail, SubmissionWithAttachments } from "@/lib/types";

interface StudentPortalClientProps {
  assignment: StudentAssignmentDetail;
  existingSubmission: SubmissionWithAttachments | null;
}

export default function StudentPortalClient({
  assignment,
  existingSubmission,
}: StudentPortalClientProps) {
  const [submission, setSubmission] = useState<SubmissionWithAttachments | null>(
    existingSubmission
  );
  const [stagedAttachments, setStagedAttachments] = useState<StagedAttachment[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [viewMode, setViewMode] = useState<"assignment" | "submission">("assignment");
  const [mobileTab, setMobileTab] = useState<"materials" | "work">("materials");
  const [isRecording, setIsRecording] = useState(false);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const submittedAttachments = submission?.submission_attachments || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (stagedAttachments.length === 0) {
      toast.error("Please add at least one file or recording.");
      return;
    }

    setIsUploading(true);
    setUploadProgress({});

    startTransition(async () => {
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
          bucketName: "submissions",
          attachments: attachmentsToUpload,
          onProgress: (att, percentage) => {
            setUploadProgress((prev) => ({ ...prev, [att.id]: percentage }));
          },
        });

        const submitResult = await submitSolution({
          assignmentId: assignment.id,
          attachments: uploadedAttachments,
        });

        if (submitResult.error) {
          throw new Error(submitResult.error);
        }

        const newSubmission = submitResult.data?.[0];
        if (newSubmission) {
          const hydratedSubmission: SubmissionWithAttachments = {
            ...newSubmission,
            submission_attachments: uploadedAttachments.map((att, i) => ({
              id: `temp-${Date.now()}-${i}`,
              file_name: att.fileName,
              file_url: att.fileUrl,
              file_type: att.fileType,
              order_index: att.orderIndex,
            })),
          };
          setSubmission(hydratedSubmission);
          setViewMode("submission");
        }

        setStagedAttachments([]);
        setUploadProgress({});
        setIsUploading(false);
        toast.success("Submission successful!");
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Submission failed";
        toast.error(`Error: ${message}`);
        setIsUploading(false);
        setUploadProgress({});
      }
    });
  };

  const confirmRemove = () => {
    if (!submission) return;
    setConfirmRemoveOpen(false);

    startTransition(async () => {
      try {
        const result = await removeSubmission({
          submissionId: submission.id,
          assignmentId: assignment.id,
        });
        if (result.error) {
          toast.error(`Removal failed: ${result.error}`);
          return;
        }

        setSubmission(null);
        setViewMode("assignment");
        toast.success("Submission removed successfully.");
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Removal failed";
        toast.error(`Error: ${message}`);
      }
    });
  };

  return (
    <div className="min-h-[calc(100vh-65px)] bg-background md:flex md:h-[calc(100vh-65px)] md:flex-row">
      {/* Mobile Segmented Switcher (eliminates cramped 50/50 nested scroll on phones) */}
      <div className="sticky top-16 z-30 border-b border-border bg-card/95 px-4 py-2.5 backdrop-blur-md md:hidden">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
          <button
            type="button"
            onClick={() => setMobileTab("materials")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition-colors ${
              mobileTab === "materials"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground"
            }`}
          >
            <FileText className="h-4 w-4" weight="duotone" />
            Materials
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("work")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition-colors ${
              mobileTab === "work"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground"
            }`}
          >
            {submission?.grade ? (
              <>
                <GraduationCap className="h-4 w-4 text-primary" weight="duotone" />
                Feedback ({submission.grade})
              </>
            ) : submission ? (
              <>
                <CheckCircle className="h-4 w-4 text-success" weight="duotone" />
                Submitted
              </>
            ) : (
              <>
                <PaperPlaneTilt className="h-4 w-4 text-primary" weight="duotone" />
                Submit Work
              </>
            )}
          </button>
        </div>
      </div>

      {/* Left Area: Materials & Preview (always visible on md+, toggled on mobile) */}
      <div className={`${mobileTab === "materials" ? "block" : "hidden"} md:contents`}>
        <MaterialViewer
          assignmentTitle={assignment.title}
          hasSubmission={Boolean(submission)}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          assignmentAttachments={assignment.assignment_attachments || []}
          submissionAttachments={submittedAttachments}
        />
      </div>

      {/* Right Area: Submission Form / Feedback (always visible on md+, toggled on mobile) */}
      <div
        className={`${
          mobileTab === "work" ? "block" : "hidden"
        } w-full p-4 md:block md:h-full md:w-[40%] md:overflow-y-auto md:p-8`}
      >
        <div className="mx-auto max-w-md space-y-6">
          {!submission ? (
            <Card className="border-t-4 border-t-primary shadow-md">
              <CardHeader>
                <CardTitle className="font-heading text-2xl">Submit Your Work</CardTitle>
                <CardDescription>
                  Upload PDFs, images, or record audio clips. Drag and drop to reorder before submitting.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <MultiAttachmentUploader
                  attachments={stagedAttachments}
                  setAttachments={setStagedAttachments}
                  uploadProgress={uploadProgress}
                  isUploading={isUploading}
                  allowRecord={true}
                  onRecordingChange={setIsRecording}
                />

                <Button
                  type="button"
                  onClick={handleSubmit}
                  className="mt-4 h-12 w-full rounded-full text-base"
                  disabled={
                    isPending ||
                    isUploading ||
                    stagedAttachments.length === 0 ||
                    isRecording
                  }
                >
                  {isUploading ? (
                    "Uploading..."
                  ) : isPending ? (
                    "Submitting..."
                  ) : (
                    <>
                      <CheckCircle className="mr-2 h-5 w-5" weight="duotone" />
                      Submit Assignment
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              <Card className="border-success/30 bg-success-soft py-6 text-center shadow-xs">
                <CardContent className="space-y-3.5 pt-4">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success/15 text-success">
                    <CheckCircle className="h-9 w-9" weight="duotone" />
                  </div>
                  <CardTitle className="font-heading text-2xl text-success-ink">
                    Submitted Successfully!
                  </CardTitle>
                  <p className="text-sm font-medium text-success-ink/85">
                    {submittedAttachments.length} attachment
                    {submittedAttachments.length === 1 ? "" : "s"} submitted.
                  </p>
                  {submission.grade !== null && submission.grade !== undefined ? (
                    <p className="text-xs text-muted-foreground">
                      This submission has been graded and can no longer be removed.
                    </p>
                  ) : (
                    <div className="mt-3 flex justify-center">
                      <Button
                        variant="destructive"
                        disabled={isPending}
                        onClick={() => setConfirmRemoveOpen(true)}
                      >
                        <Trash className="mr-2 h-4 w-4" />
                        {isPending ? "Removing..." : "Remove Submission"}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              <FeedbackCard
                submissionId={submission.id}
                grade={submission.grade}
                feedback={submission.feedback}
              />
            </>
          )}
        </div>
      </div>

      <AlertDialog open={confirmRemoveOpen} onOpenChange={setConfirmRemoveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove your submission?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete your submitted files so you can upload a new
              attempt. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmRemove}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove Submission
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
