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
import { ScrollArea } from "@/components/ui/scroll-area";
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
  const selectedAssignee =
    selectedIndex >= 0 ? assignees[selectedIndex] : null;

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

  const findNextUngradedId = (currentId: string) => {
    const nextUngraded = assignees.find(
      (a) => a.id !== currentId && a.has_submitted && !a.submission?.grade
    );
    if (nextUngraded) return nextUngraded.id;
    const idx = assignees.findIndex((a) => a.id === currentId);
    if (idx >= 0 && idx + 1 < assignees.length) {
      return assignees[idx + 1].id;
    }
    return null;
  };

  return (
    <div className="container mx-auto max-w-[1400px] space-y-6 p-4 md:p-8">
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

      <div className="relative grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Panel: Assignees Queue */}
        <Card className="flex flex-col overflow-hidden lg:sticky lg:top-20 lg:col-span-3 lg:h-[calc(100vh-7rem)]">
          <CardHeader className="border-b bg-muted/35 pb-3">
            <CardTitle className="flex items-center justify-between text-base">
              <span>Assigned ({assignees.length})</span>
              {needsGradingCount > 0 ? (
                <Badge className="bg-brand-coral-soft text-brand-coral-ink hover:bg-brand-coral-soft">
                  {needsGradingCount} to grade
                </Badge>
              ) : (
                <Badge variant="secondary">All graded</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <ScrollArea className="flex-1">
            <div className="divide-y divide-border">
              {assignees.length === 0 ? (
                <div className="flex flex-col items-center p-8 text-center text-muted-foreground">
                  <UserMinus className="mb-2 h-10 w-10 opacity-25" weight="duotone" />
                  <p className="text-sm">No students assigned.</p>
                </div>
              ) : (
                assignees.map((assignee) => {
                  const isSelected = selectedAssignee?.id === assignee.id;
                  return (
                    <button
                      type="button"
                      key={assignee.id}
                      onClick={() => handleSelectAssignee(assignee)}
                      className={`group flex w-full items-center justify-between gap-2 border-l-4 p-3.5 text-left transition-colors hover:bg-accent/60 ${
                        isSelected
                          ? "border-l-primary bg-primary/8"
                          : "border-l-transparent"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                          {assignee.full_name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          @{assignee.username}
                        </p>
                      </div>
                      {!assignee.has_submitted ? (
                        <Badge
                          variant="outline"
                          className="shrink-0 gap-1 text-muted-foreground"
                        >
                          <Clock className="h-3 w-3" /> Pending
                        </Badge>
                      ) : assignee.submission?.grade ? (
                        <Badge className="shrink-0 gap-1 bg-success-soft text-success-ink hover:bg-success-soft">
                          <CheckCircle className="h-3 w-3" weight="duotone" />
                          {assignee.submission.grade}/100
                        </Badge>
                      ) : (
                        <Badge className="shrink-0 gap-1 bg-brand-sun-soft text-brand-sun-ink hover:bg-brand-sun-soft">
                          <Feather className="h-3 w-3" weight="duotone" /> Needs Grading
                        </Badge>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </ScrollArea>
          {assignees.length > 1 && (
            <div className="flex items-center justify-between border-t bg-muted/25 p-2.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => selectAdjacent(-1)}
                className="gap-1 text-xs"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Prev
              </Button>
              <span className="text-xs text-muted-foreground">
                {selectedIndex >= 0 ? `${selectedIndex + 1} / ${assignees.length}` : "—"}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => selectAdjacent(1)}
                className="gap-1 text-xs"
              >
                Next <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </Card>

        {/* Right Panel: Side-by-side Submission Viewer & Grading on xl */}
        <div className="lg:col-span-9">
          {!selectedAssignee ? (
            <Card className="flex min-h-[460px] w-full flex-col items-center justify-center bg-muted/25 p-8 text-muted-foreground">
              <FileText className="mb-4 h-14 w-14 opacity-25" weight="duotone" />
              <h3 className="mb-1 font-heading text-xl font-semibold text-foreground">
                Select a Student
              </h3>
              <p className="max-w-sm text-center text-sm">
                Click on a student from the left panel to view their submission status and
                submitted files.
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
            <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
              <div className="xl:col-span-7">
                <SubmissionViewer
                  key={selectedAssignee.submission.id}
                  studentName={selectedAssignee.full_name}
                  submission={selectedAssignee.submission}
                />
              </div>

              <div className="xl:sticky xl:top-20 xl:col-span-5">
                <ReviewEditor
                  key={`review-${selectedAssignee.submission.id}`}
                  submission={selectedAssignee.submission}
                  hasNextStudent={Boolean(findNextUngradedId(selectedAssignee.id))}
                  onDirtyChange={setReviewDirty}
                  onBusyChange={setReviewBusy}
                  onSaved={(review, options) => {
                    const updated = { ...selectedAssignee.submission!, ...review };
                    setUpdatedReviews((previous) => ({
                      ...previous,
                      [selectedAssignee.id]: updated,
                    }));
                    if (options?.advanceNext) {
                      const nextId = findNextUngradedId(selectedAssignee.id);
                      if (nextId) {
                        setReviewDirty(false);
                        setSelectedAssigneeId(nextId);
                      }
                    }
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
