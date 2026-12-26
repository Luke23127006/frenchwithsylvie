"use client";

import { useState, useTransition } from "react";
import toast from "react-hot-toast";
import { CheckCircle2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MultiAttachmentUploader, type StagedAttachment } from "@/components/MultiAttachmentUploader";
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
  const [submission, setSubmission] = useState<SubmissionWithAttachments | null>(existingSubmission);
  const [stagedAttachments, setStagedAttachments] = useState<StagedAttachment[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [viewMode, setViewMode] = useState<"assignment" | "submission">("assignment");
  const [isRecording, setIsRecording] = useState(false);
  const [isPending, startTransition] = useTransition();

  const submittedAttachments = submission?.submission_attachments || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (stagedAttachments.length === 0) {
      toast.error("Please add at least one file or recording.");
      return;
    }

    const hasImages = stagedAttachments.some((att) => att.file?.type.startsWith("image/"));
    if (hasImages) {
      toast.error("Please convert your images to a PDF before submitting!");
      return;
    }

    setIsUploading(true);
    setUploadProgress({});

    startTransition(async () => {
      try {
        const uploadedAttachments = await uploadAttachmentsToBucket({
          bucketName: "submissions",
          attachments: stagedAttachments,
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

  const handleRemove = () => {
    if (!submission) return;
    if (
      !window.confirm(
        "Are you sure you want to remove your submission? This action cannot be undone."
      )
    ) {
      return;
    }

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
    <div className="h-[calc(100vh-65px)] bg-slate-50 flex flex-col md:flex-row">
      <MaterialViewer
        assignmentTitle={assignment.title}
        hasSubmission={Boolean(submission)}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        assignmentAttachments={assignment.assignment_attachments || []}
        submissionAttachments={submittedAttachments}
      />

      {/* Right/Bottom Area: Submission Form / Feedback (40%) */}
      <div className="w-full md:w-[40%] p-4 md:p-8 h-auto md:h-full md:overflow-y-auto">
        <div className="max-w-md mx-auto space-y-6">
          {!submission ? (
            <Card className="shadow-lg border-t-4 border-t-primary">
              <CardHeader>
                <CardTitle className="text-2xl">Submit Your Work</CardTitle>
                <CardDescription>
                  Upload documents, images, or record audio clips. Drag and drop to reorder before submitting.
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
                  className="w-full text-lg h-14 rounded-full mt-4"
                  disabled={isPending || isUploading || stagedAttachments.length === 0 || isRecording}
                >
                  {isUploading ? (
                    "Uploading..."
                  ) : isPending ? (
                    "Submitting..."
                  ) : (
                    <>
                      <CheckCircle2 className="mr-2 h-5 w-5" /> Submit Assignment
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              <Card className="border-green-200 bg-green-50 text-center py-6 shadow-sm">
                <CardContent className="space-y-4 pt-6">
                  <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                    <CheckCircle2 className="w-10 h-10 text-green-600" />
                  </div>
                  <CardTitle className="text-2xl text-green-800">Submitted Successfully!</CardTitle>
                  <p className="text-green-700 font-medium">
                    {submittedAttachments.length} attachments submitted.
                  </p>
                  {submission.grade !== null && submission.grade !== undefined ? (
                    <p className="text-xs text-slate-600">
                      This submission has been graded and can no longer be removed.
                    </p>
                  ) : (
                    <div className="flex justify-center space-x-4 mt-4">
                      <Button variant="destructive" disabled={isPending} onClick={handleRemove}>
                        <Trash2 className="w-4 h-4 mr-2" />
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
    </div>
  );
}
