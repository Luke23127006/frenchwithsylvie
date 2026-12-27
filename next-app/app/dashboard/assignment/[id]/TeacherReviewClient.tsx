"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Clock,
  Feather,
  FileText,
  UserMinus,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AssignmentReviewHeader } from "@/components/dashboard/AssignmentReviewHeader";
import { SubmissionViewer } from "@/components/dashboard/SubmissionViewer";
import ReviewEditor from "@/components/dashboard/ReviewEditor";
import type {
  AssigneeWithSubmission,
  StudentSummary,
  SubmissionWithAttachments,
  TeacherAssignmentDetail,
} from "@/lib/types";

interface TeacherReviewClientProps {
  assignmentData: TeacherAssignmentDetail;
  allStudents: StudentSummary[];
}

function getInitialAssignee(
  assignees: AssigneeWithSubmission[]
): AssigneeWithSubmission | null {
  return (
    assignees.find((a) => a.has_submitted && !a.submission?.grade) ||
    assignees.find((a) => a.has_submitted) ||
    null
  );
}

export default function TeacherReviewClient({
  assignmentData,
  allStudents,
}: TeacherReviewClientProps) {
  const [selectedAssigneeId, setSelectedAssigneeId] = useState<string | null>(
    () => getInitialAssignee(assignmentData.assignees)?.id ?? null
  );
  const [reviewDirty, setReviewDirty] = useState(false);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [updatedReviews, setUpdatedReviews] = useState<
    Record<string, SubmissionWithAttachments>
  >({});

  const assignees = assignmentData.assignees.map((assignee) => ({
    ...assignee,
    submission: updatedReviews[assignee.id] || assignee.submission,
  }));

  const selectedIndex = assignees.findIndex((a) => a.id === selectedAssigneeId);
  const selectedAssignee = selectedIndex >= 0 ? assignees[selectedIndex] : null;

  const needsGradingCount = assignees.filter(
    (a) => a.has_submitted && !a.submission?.grade
  ).length;

  const canLeaveReview = () => {
    if (reviewBusy) {
      toast.error("Please wait for the review to finish saving.");
      return false;
    }
    return !reviewDirty || window.confirm("Discard unsaved review changes?");
  };

  const handleSelectAssignee = (assignee: AssigneeWithSubmission) => {
    if (selectedAssignee?.id === assignee.id || !canLeaveReview()) return;
    setReviewDirty(false);
    setSelectedAssigneeId(assignee.id);
  };

  const selectAdjacent = (direction: -1 | 1) => {
    if (assignees.length === 0) return;
    const nextIdx =
      selectedIndex < 0
        ? 0
        : (selectedIndex + direction + assignees.length) % assignees.length;
    handleSelectAssignee(assignees[nextIdx]);
  };

  return (
    <div className="container mx-auto max-w-[1600px] space-y-5 px-4 py-5 md:px-6">
      <AssignmentReviewHeader
        assignmentId={assignmentData.id}
        initialTitle={assignmentData.title}
        createdAt={assignmentData.created_at}
        legacyFileUrl={assignmentData.file_url}
        attachments={assignmentData.assignment_attachments || []}
        initialAssigneeIds={assignmentData.assignees.map((a) => a.id)}
        allStudents={allStudents}
        canLeaveReview={canLeaveReview}
      />

      {assignmentData.audio_urls && assignmentData.audio_urls.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="font-heading text-lg">Listening Audio</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-3">
              {assignmentData.audio_urls.map((audioUrl, index) => (
                <audio key={index} controls className="h-10 w-full" src={audioUrl}>
                  Your browser does not support the audio element.
                </audio>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Compact Horizontal Student Switcher Bar (frees full width for PDF + Review) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 shadow-warm-sm">
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-0.5">
          <div className="mr-1 flex shrink-0 items-center gap-2 border-r border-border pr-3">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Students ({assignees.length})
            </span>
            {needsGradingCount > 0 && (
              <Badge className="bg-brand-coral-soft text-brand-coral-ink hover:bg-brand-coral-soft">
                {needsGradingCount} to grade
              </Badge>
            )}
          </div>

          {assignees.length === 0 ? (
            <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
              <UserMinus className="h-4 w-4" /> No students assigned.
            </span>
          ) : (
            assignees.map((assignee) => {
              const isSelected = selectedAssignee?.id === assignee.id;
              return (
                <button
                  type="button"
                  key={assignee.id}
                  onClick={() => handleSelectAssignee(assignee)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-all ${
                    isSelected
                      ? "border-primary bg-primary/10 text-foreground shadow-xs ring-1 ring-primary/30"
                      : "border-border bg-muted/35 text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  <span className={isSelected ? "font-semibold text-foreground" : ""}>
                    {assignee.full_name}
                  </span>
                  {!assignee.has_submitted ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      <Clock className="h-3 w-3" /> Pending
                    </span>
                  ) : assignee.submission?.grade ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success-ink">
                      <CheckCircle className="h-3 w-3" weight="duotone" />
                      {assignee.submission.grade}/100
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-sun-soft px-2 py-0.5 text-[11px] font-semibold text-brand-sun-ink">
                      <Feather className="h-3 w-3" weight="duotone" /> Grade
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {assignees.length > 1 && (
          <div className="flex shrink-0 items-center gap-1 border-l border-border pl-2">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Previous student"
              onClick={() => selectAdjacent(-1)}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <span className="px-1 text-xs font-medium tabular-nums text-muted-foreground">
              {selectedIndex >= 0 ? `${selectedIndex + 1}/${assignees.length}` : "—"}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Next student"
              onClick={() => selectAdjacent(1)}
            >
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Wide 2-Column Grading Workspace (67% Submission / 33% Review) */}
      {!selectedAssignee ? (
        <Card className="flex min-h-[460px] w-full flex-col items-center justify-center bg-muted/25 p-8 text-muted-foreground">
          <FileText className="mb-4 h-14 w-14 opacity-25" weight="duotone" />
          <h3 className="mb-1 font-heading text-xl font-semibold text-foreground">
            Select a Student
          </h3>
          <p className="max-w-sm text-center text-sm">
            Choose a student from the bar above to review their submission.
          </p>
        </Card>
      ) : !selectedAssignee.has_submitted || !selectedAssignee.submission ? (
        <Card className="flex min-h-[460px] w-full flex-col items-center justify-center bg-muted/25 p-8 text-muted-foreground">
          <Clock className="mb-4 h-14 w-14 opacity-25" weight="duotone" />
          <h3 className="mb-1 font-heading text-xl font-semibold text-foreground">
            Waiting for Submission
          </h3>
          <p className="max-w-sm text-center text-sm">
            {selectedAssignee.full_name} hasn&apos;t submitted their work for this
            assignment yet.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <SubmissionViewer
              key={selectedAssignee.submission.id}
              studentName={selectedAssignee.full_name}
              submission={selectedAssignee.submission}
            />
          </div>

          <div className="lg:sticky lg:top-20 lg:col-span-4">
            <ReviewEditor
              key={`review-${selectedAssignee.submission.id}`}
              submission={selectedAssignee.submission}
              onDirtyChange={setReviewDirty}
              onBusyChange={setReviewBusy}
              onSaved={(review) => {
                const updated = { ...selectedAssignee.submission!, ...review };
                setUpdatedReviews((previous) => ({
                  ...previous,
                  [selectedAssignee.id]: updated,
                }));
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
