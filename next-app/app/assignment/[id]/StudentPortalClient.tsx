"use client";

import { useState, useTransition, useEffect, useRef } from "react";
import { CheckCircle2, GraduationCap, FileText, ArrowLeft, Trash2, FileAudio, Play, Pause } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { submitSolution, removeSubmission } from "@/lib/actions/submissions";
import { uploadAttachmentsToBucket } from "@/lib/upload";
import type {
  AssignmentAttachment,
  StudentAssignmentDetail,
  SubmissionAttachment,
  SubmissionWithAttachments,
} from "@/lib/types";
import toast from "react-hot-toast";
import DOMPurify from "isomorphic-dompurify";
import { getRatingInfo } from "@/lib/utils";
import { MultiAttachmentUploader, StagedAttachment } from "@/components/MultiAttachmentUploader";
import Link from "next/link";
import FeedbackPdfList from "@/components/FeedbackPdfList";

type PreviewAttachment = AssignmentAttachment | SubmissionAttachment;

interface StudentPortalClientProps {
  assignment: StudentAssignmentDetail;
  existingSubmission: SubmissionWithAttachments | null;
}

export default function StudentPortalClient({ assignment, existingSubmission }: StudentPortalClientProps) {
  const [submission, setSubmission] = useState<SubmissionWithAttachments | null>(existingSubmission);

  const isFullySubmitted = () => Boolean(submission);

  const [stagedAttachments, setStagedAttachments] = useState<StagedAttachment[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [viewMode, setViewMode] = useState<"assignment" | "submission">("assignment");
  const [selectedPreviewAttId, setSelectedPreviewAttId] = useState<string | null>(null);
  const [selectedAssignmentAttId, setSelectedAssignmentAttId] = useState<string | null>(null);
  const [selectedAudioTrackId, setSelectedAudioTrackId] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isPending, startTransition] = useTransition();

  const submittedAttachments = submission?.submission_attachments || [];
  const submittedDocs = submittedAttachments.filter((a) => a.file_type === "document");
  const submittedAudios = [...submittedAttachments]
    .filter((a) => a.file_type === "audio")
    .sort((a, b) => a.order_index - b.order_index);

  const assignmentAttachments = [...(assignment.assignment_attachments || [])].sort(
    (a, b) => a.order_index - b.order_index
  );
  const assignmentDocs = assignmentAttachments.filter((a) => a.file_type === "document");
  const assignmentAudios = assignmentAttachments.filter((a) => a.file_type === "audio");

  const activeAudios: PreviewAttachment[] = viewMode === "assignment" ? assignmentAudios : submittedAudios;
  const activeAudioTrack: PreviewAttachment | null =
    activeAudios.find((a) => a.id === selectedAudioTrackId) || activeAudios[0] || null;

  const activeAssignmentDocId =
    assignmentDocs.find((a) => a.id === selectedAssignmentAttId)?.id || assignmentDocs[0]?.id || null;
  const activeSubmissionDocId =
    submittedDocs.find((a) => a.id === selectedPreviewAttId)?.id || submittedDocs[0]?.id || null;

  const previewUrl =
    viewMode === "assignment"
      ? assignmentDocs.find((a) => a.id === activeAssignmentDocId)?.file_url
      : submittedDocs.find((a) => a.id === activeSubmissionDocId)?.file_url;

  const handleViewModeChange = (nextMode: "assignment" | "submission") => {
    setViewMode(nextMode);
    setSelectedAudioTrackId(null);
    setIsPlaying(false);
  };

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
          handleViewModeChange("submission");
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
    if (!window.confirm("Are you sure you want to remove your submission? This action cannot be undone.")) return;

    startTransition(async () => {
      try {
        const result = await removeSubmission({ submissionId: submission.id, assignmentId: assignment.id });
        if (result.error) {
          toast.error(`Removal failed: ${result.error}`);
          return;
        }

        setSubmission(null);
        handleViewModeChange("assignment");
        toast.success("Submission removed successfully.");
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Removal failed";
        toast.error(`Error: ${message}`);
      }
    });
  };

  const createMarkup = (html: string) => ({
    __html: DOMPurify.sanitize(html),
  });

  const togglePlay = (track: PreviewAttachment) => {
    if (activeAudioTrack?.id === track.id) {
      if (isPlaying) {
        audioRef.current?.pause();
      } else {
        audioRef.current?.play();
      }
    } else {
      setSelectedAudioTrackId(track.id);
      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.play().catch((e) => console.error("Playback failed:", e));
        }
      }, 50);
    }
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);

    return () => {
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
    };
  }, [activeAudioTrack?.id]);

  return (
    <div className="h-[calc(100vh-65px)] bg-slate-50 flex flex-col md:flex-row">
      {/* Left/Top Area: Document Viewer (60%) */}
      <div className="w-full md:w-[60%] border-r bg-white p-4 md:p-8 flex flex-col h-[50vh] md:h-[calc(100vh-65px)] overflow-y-auto relative custom-scrollbar">
        <div className="flex justify-between items-start mb-4 flex-wrap gap-4 shrink-0">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" asChild className="h-8 w-8 -ml-2 shrink-0">
                <Link href="/student">
                  <ArrowLeft className="h-5 w-5 text-slate-500 hover:text-slate-900" />
                </Link>
              </Button>
              <h1 className="text-2xl font-bold">{assignment.title}</h1>
            </div>
            {isFullySubmitted() && (
              <div className="flex bg-slate-100 p-1.5 rounded-xl w-fit mt-1">
                <Button
                  variant={viewMode === "assignment" ? "default" : "ghost"}
                  size="lg"
                  onClick={() => handleViewModeChange("assignment")}
                  className={`rounded-lg font-semibold text-base px-6 ${viewMode === "assignment" ? "shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
                >
                  Assignment
                </Button>
                <Button
                  variant={viewMode === "submission" ? "default" : "ghost"}
                  size="lg"
                  onClick={() => handleViewModeChange("submission")}
                  className={`rounded-lg font-semibold text-base px-6 ${viewMode === "submission" ? "shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
                >
                  My Submission
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Master Audio Player */}
        {activeAudioTrack && (
          <div className="shrink-0 bg-white border rounded-xl shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] p-3 flex items-center gap-4 animate-in fade-in mb-4">
            <div className="bg-indigo-100 p-2.5 rounded-lg shrink-0">
              <FileAudio className="h-5 w-5 text-indigo-700" />
            </div>
            <div className="flex-1 min-w-0 flex flex-col justify-center">
              <p className="text-sm font-semibold text-slate-800 truncate mb-1 px-1">{activeAudioTrack.file_name}</p>
              <audio
                ref={audioRef}
                controls
                className="w-full h-8 outline-none [&::-webkit-media-controls-panel]:bg-slate-50"
                src={activeAudioTrack.file_url}
              >
                Your browser does not support the audio element.
              </audio>
            </div>
          </div>
        )}

        {activeAudios.length > 0 && (
          <div className="mb-4 space-y-3 shrink-0">
            <h3 className="font-semibold text-slate-700">
              {viewMode === "assignment" ? "Listening Audio" : "My Speaking Audios"}
            </h3>
            <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
              {activeAudios.map((att) => {
                const isCurrent = activeAudioTrack?.id === att.id;
                return (
                  <div
                    key={att.id}
                    onClick={() => togglePlay(att)}
                    className={`flex-shrink-0 flex items-center gap-3 p-2 pr-4 rounded-md cursor-pointer transition-colors border ${isCurrent ? "bg-indigo-50 border-indigo-200" : "bg-slate-50 border-transparent hover:bg-slate-100 hover:border-slate-200"}`}
                  >
                    <div className="flex items-center gap-2 overflow-hidden">
                      <div
                        className={`p-1.5 rounded-full ${isCurrent ? "bg-indigo-100 text-indigo-700" : "bg-slate-200 text-slate-600"}`}
                      >
                        {isCurrent && isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
                      </div>
                      <span
                        className={`text-sm font-medium whitespace-nowrap ${isCurrent ? "text-indigo-900" : "text-slate-700"}`}
                      >
                        {att.file_name}
                      </span>
                    </div>
                    {isCurrent && isPlaying && (
                      <div className="flex gap-1 items-end h-4 ml-2">
                        <span className="w-1 bg-indigo-400 animate-pulse h-full rounded-t-sm"></span>
                        <span
                          className="w-1 bg-indigo-400 animate-pulse h-2/3 rounded-t-sm"
                          style={{ animationDelay: "150ms" }}
                        ></span>
                        <span
                          className="w-1 bg-indigo-400 animate-pulse h-4/5 rounded-t-sm"
                          style={{ animationDelay: "300ms" }}
                        ></span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-between items-center mb-3 shrink-0 mt-2">
          <h3 className="font-semibold text-slate-700">Document Preview</h3>
          {previewUrl && (
            <Button variant="outline" size="sm" asChild className="h-8">
              <a href={previewUrl} target="_blank" rel="noopener noreferrer">
                <FileText className="mr-2 h-3.5 w-3.5 text-blue-600" />
                View Full
              </a>
            </Button>
          )}
        </div>

        {/* Thumbnail Selector for Multiple Documents in Assignment Mode */}
        {viewMode === "assignment" && assignmentDocs.length > 1 && (
          <div className="flex gap-2 mb-4 overflow-x-auto pb-2 shrink-0 custom-scrollbar">
            {assignmentDocs.map((att, index) => (
              <button
                key={att.id}
                onClick={() => setSelectedAssignmentAttId(att.id)}
                className={`flex-shrink-0 px-4 py-2 rounded-md border text-sm font-medium transition-colors ${activeAssignmentDocId === att.id ? "bg-blue-50 border-blue-500 text-blue-700" : "bg-white hover:bg-slate-50 text-slate-600"}`}
              >
                {att.file_name || `Document ${index + 1}`}
              </button>
            ))}
          </div>
        )}

        {/* Thumbnail Selector for Multiple Documents in Submission Mode */}
        {viewMode === "submission" && submittedDocs.length > 1 && (
          <div className="flex gap-2 mb-4 overflow-x-auto pb-2 shrink-0 custom-scrollbar">
            {submittedDocs.map((att, index) => (
              <button
                key={att.id}
                onClick={() => setSelectedPreviewAttId(att.id)}
                className={`flex-shrink-0 px-4 py-2 rounded-md border text-sm font-medium transition-colors ${activeSubmissionDocId === att.id ? "bg-blue-50 border-blue-500 text-blue-700" : "bg-white hover:bg-slate-50 text-slate-600"}`}
              >
                {att.file_name || `Document ${index + 1}`}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 min-h-[40vh] md:min-h-[400px] lg:min-h-[500px] bg-slate-100 rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden relative mb-4 shrink-0 group">
          {previewUrl ? (
            <iframe
              src={previewUrl}
              className="absolute inset-0 w-full h-full"
              title={viewMode === "assignment" ? assignment.title : "Preview"}
            />
          ) : (
            <div className="text-muted-foreground flex flex-col items-center p-8 text-center">
              <FileText className="h-16 w-16 mb-4 opacity-20" />
              <p>No document provided for this {viewMode}.</p>
            </div>
          )}
        </div>
      </div>

      {/* Right/Bottom Area: Submission Form / Feedback (40%) */}
      <div className="w-full md:w-[40%] p-4 md:p-8 h-auto md:h-full md:overflow-y-auto">
        <div className="max-w-md mx-auto space-y-6">
          {!isFullySubmitted() ? (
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

                {/* Submit Button */}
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
                  {submission?.grade !== null && submission?.grade !== undefined ? (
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

              {/* Grading and Feedback Section */}
              {submission && (submission.grade || submission.feedback) && (
                <Card className="border-t-4 border-t-blue-500 shadow-md">
                  <CardHeader className="bg-blue-50/50 pb-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center text-blue-900">
                        <GraduationCap className="w-5 h-5 mr-2 text-blue-600" />
                        Teacher&apos;s Feedback
                      </CardTitle>
                      {submission.grade && (
                        <div className="flex flex-col items-end gap-1">
                          <Badge className="bg-blue-600 hover:bg-blue-700 text-sm px-3 py-1">
                            Score: {submission.grade} / 100
                          </Badge>
                          {getRatingInfo(submission.grade) && (
                            <Badge className={getRatingInfo(submission.grade)?.color}>
                              {getRatingInfo(submission.grade)?.label}
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="pt-6">
                    {submission.feedback ? (
                      <div
                        className="prose prose-sm max-w-none text-slate-700 prose-p:leading-relaxed"
                        dangerouslySetInnerHTML={createMarkup(submission.feedback)}
                      />
                    ) : (
                      <p className="text-muted-foreground italic">No written feedback provided.</p>
                    )}
                    <FeedbackPdfList key={submission.id} submissionId={submission.id} />
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
