"use client";

import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { ArrowRight, Paperclip } from "@phosphor-icons/react";
import { gradeSubmission, removeSubmissionReview } from "@/lib/actions/submissions";
import { listFeedbackAttachments, prepareFeedbackUpload } from "@/lib/actions/feedback";
import {
  feedbackUploadSchema,
  MAX_FEEDBACK_FILES,
  reviewGradeSchema,
  type FeedbackAttachment,
} from "@/lib/feedback";
import { uploadFileToSignedUrl } from "@/lib/upload";
import { FeedbackPdfActions } from "@/components/FeedbackPdfList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { getRatingInfo } from "@/lib/utils";

type Review = { id: string; grade: string | null; feedback: string | null };
type DraftPdf = { key: string; file: File; uploadedId?: string; progress?: number };

export default function ReviewEditor({
  submission,
  hasNextStudent = false,
  onSaved,
  onDirtyChange,
  onBusyChange,
}: {
  submission: Review;
  hasNextStudent?: boolean;
  onSaved: (review: Review, options?: { advanceNext?: boolean }) => void;
  onDirtyChange: (dirty: boolean) => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const [grade, setGrade] = useState(submission.grade || "");
  const [feedback, setFeedback] = useState(submission.feedback || "");
  const [baseline, setBaseline] = useState({
    grade: submission.grade || "",
    feedback: submission.feedback || "",
    ids: [] as string[],
  });
  const [attachments, setAttachments] = useState<FeedbackAttachment[]>([]);
  const [drafts, setDrafts] = useState<DraftPdf[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const dirty =
    grade !== baseline.grade ||
    feedback !== baseline.feedback ||
    drafts.length > 0 ||
    attachments.map((a) => a.id).join() !== baseline.ids.join();

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => {
    onBusyChange(busy);
  }, [busy, onBusyChange]);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty || busy) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, busy]);
  useEffect(() => {
    let active = true;
    listFeedbackAttachments({ submissionId: submission.id }).then((result) => {
      if (!active) return;
      if (result.error) {
        setLoadError(result.error);
        return;
      }
      const files = result.data || [];
      setAttachments(files);
      setBaseline((previous) => ({ ...previous, ids: files.map((a) => a.id) }));
      setLoaded(true);
      setLoadError("");
    });
    return () => {
      active = false;
    };
  }, [submission.id, attempt]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview]
  );

  function addFiles(files: File[]) {
    if (busy || !loaded) return;
    setError("");
    if (files.length + drafts.length + attachments.length > MAX_FEEDBACK_FILES) {
      setError("You can attach up to 3 PDFs to a review.");
      return;
    }
    for (const file of files) {
      const parsed = feedbackUploadSchema.safeParse({
        submissionId: submission.id,
        fileName: file.name,
        fileSize: file.size,
      });
      if (!parsed.success || (file.type && file.type !== "application/pdf")) {
        setError(`${file.name}: choose a PDF of 5 MB or smaller.`);
        return;
      }
    }
    setDrafts((previous) => [
      ...previous,
      ...files.map((file) => ({ key: crypto.randomUUID(), file })),
    ]);
  }

  function updateDraft(key: string, update: Partial<DraftPdf>) {
    setDrafts((previous) =>
      previous.map((draft) => (draft.key === key ? { ...draft, ...update } : draft))
    );
  }

  async function save(advanceNext = false) {
    const validGrade = reviewGradeSchema.safeParse(grade);
    if (!validGrade.success) {
      setError("A whole-number grade from 0 to 100 is required to save the review.");
      return;
    }
    if (busy || !loaded) return;
    setBusy(true);
    setError("");
    try {
      const ids = attachments.map((a) => a.id);
      for (const draft of drafts) {
        if (draft.uploadedId) {
          ids.push(draft.uploadedId);
          continue;
        }
        const result = await prepareFeedbackUpload({
          submissionId: submission.id,
          fileName: draft.file.name,
          fileSize: draft.file.size,
        });
        if (result.error || !result.data)
          throw new Error(result.error || "Unable to start upload.");
        const { id, signedUrl } = result.data;
        updateDraft(draft.key, { progress: 0 });
        await uploadFileToSignedUrl({
          url: signedUrl,
          file: draft.file,
          fileName: draft.file.name,
          contentType: "application/pdf",
          timeoutMs: 120000,
          onProgress: (progress) => updateDraft(draft.key, { progress }),
        });
        ids.push(id);
        updateDraft(draft.key, { uploadedId: id, progress: 100 });
      }
      const result = await gradeSubmission({
        submissionId: submission.id,
        grade: validGrade.data,
        feedback,
        attachmentIds: ids,
      });
      if (result.error || !result.data)
        throw new Error(result.error || "Unable to save review.");
      const saved = result.data;
      setAttachments(saved.feedback_attachments);
      setDrafts([]);
      setGrade(saved.grade || "");
      setBaseline({
        grade: saved.grade || "",
        feedback: saved.feedback || "",
        ids: saved.feedback_attachments.map((a) => a.id),
      });
      onSaved(saved, { advanceNext });
      toast.success("Grade, feedback, and PDFs saved.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to save review.");
    } finally {
      setBusy(false);
    }
  }

  async function removeReview() {
    if (
      busy ||
      !window.confirm(
        "Remove this review, including its grade, written feedback, and all feedback PDFs?"
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      const result = await removeSubmissionReview({ submissionId: submission.id });
      if (result.error || !result.data)
        throw new Error(result.error || "Unable to remove review.");
      setGrade("");
      setFeedback("");
      setAttachments([]);
      setDrafts([]);
      setBaseline({ grade: "", feedback: "", ids: [] });
      onSaved(result.data);
      toast.success("Review removed.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to remove review.");
    } finally {
      setBusy(false);
    }
  }

  const rating = getRatingInfo(grade);

  return (
    <Card
      role="region"
      aria-label="Grading and feedback"
      className="w-full shrink-0 border-t-4 border-t-primary"
    >
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="font-heading text-lg">Review</CardTitle>
        {rating && <Badge className={rating.color}>{rating.label}</Badge>}
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="grade">Score</Label>
          <div className="flex items-center gap-2">
            <Input
              id="grade"
              type="number"
              min="0"
              max="100"
              step="1"
              placeholder="0–100"
              required
              value={grade}
              onChange={(event) => setGrade(event.target.value)}
              disabled={busy}
              className="w-24 text-base font-semibold"
            />
            <span className="text-sm text-muted-foreground">/ 100</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Feedback</Label>
          <RichTextEditor value={feedback} onChange={setFeedback} disabled={busy} />
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="feedback-pdfs">Feedback PDFs</Label>
            <span className="text-xs text-muted-foreground">Up to 3 · 5 MB max</span>
          </div>
          {loadError ? (
            <div role="alert" className="text-sm text-destructive">
              {loadError}{" "}
              <Button variant="outline" size="sm" onClick={() => setAttempt(attempt + 1)}>
                Retry loading PDFs
              </Button>
            </div>
          ) : !loaded ? (
            <p className="text-xs text-muted-foreground">Loading feedback PDFs…</p>
          ) : null}

          {/* Compact 1-row PDF Dropzone */}
          <div
            className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-border bg-muted/25 px-3 py-2.5 transition-colors hover:border-primary/50"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              addFiles(Array.from(event.dataTransfer.files));
            }}
          >
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Paperclip className="h-4 w-4 shrink-0 text-primary" />
              <span>Drop PDFs here</span>
            </div>
            <input
              id="feedback-pdfs"
              ref={fileInput}
              type="file"
              accept=".pdf,application/pdf"
              multiple
              className="sr-only"
              disabled={busy || !loaded}
              onChange={(event) => {
                addFiles(Array.from(event.target.files || []));
                event.target.value = "";
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy || !loaded}
              onClick={() => fileInput.current?.click()}
            >
              Add PDFs
            </Button>
          </div>

          {attachments.map((attachment) => (
            <div
              key={attachment.id}
              className="space-y-2 rounded-lg border bg-muted/20 p-2.5"
            >
              <p className="break-all text-xs font-medium">
                {attachment.file_name} · {(attachment.file_size / 1024).toFixed(1)} KB
              </p>
              <div className="flex flex-wrap gap-1.5">
                <FeedbackPdfActions attachment={attachment} />
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    setAttachments(attachments.filter((a) => a.id !== attachment.id))
                  }
                >
                  Remove PDF
                </Button>
              </div>
            </div>
          ))}
          {drafts.map((draft) => (
            <div
              key={draft.key}
              className="space-y-2 rounded-lg border border-primary/30 bg-primary/5 p-2.5"
            >
              <p className="break-all text-xs">
                {draft.file.name} · {(draft.file.size / 1024).toFixed(1)} KB · Unsaved
              </p>
              {draft.progress !== undefined && (
                <div className="flex items-center gap-2">
                  <progress
                    aria-label={`Upload progress for ${draft.file.name}`}
                    value={draft.progress}
                    max="100"
                    className="flex-1"
                  />
                  <span className="text-xs">{draft.progress}%</span>
                </div>
              )}
              <div className="flex gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPreview(URL.createObjectURL(draft.file))}
                >
                  Preview
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => setDrafts(drafts.filter((d) => d.key !== draft.key))}
                >
                  Remove PDF
                </Button>
              </div>
            </div>
          ))}
          {preview && (
            <div className="space-y-2">
              <Button variant="outline" size="sm" onClick={() => setPreview(null)}>
                Close preview
              </Button>
              <iframe
                title="Unsaved feedback PDF preview"
                src={preview}
                className="h-96 w-full rounded-lg border"
              />
            </div>
          )}
        </div>

        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-3">
          {(baseline.grade || baseline.feedback || baseline.ids.length > 0) && (
            <Button
              variant="destructive"
              size="sm"
              disabled={busy || !loaded}
              onClick={removeReview}
              className="mr-auto"
            >
              Remove Review
            </Button>
          )}
          <Button disabled={busy || !loaded} onClick={() => save(false)}>
            {busy ? "Saving review…" : "Save Review"}
          </Button>
          {hasNextStudent && (
            <Button
              variant="secondary"
              disabled={busy || !loaded}
              onClick={() => save(true)}
              className="gap-1.5"
            >
              Save &amp; Next
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
