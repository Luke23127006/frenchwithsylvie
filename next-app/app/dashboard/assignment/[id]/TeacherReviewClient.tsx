"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { CheckCircle2, Clock, FileText, UserMinus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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

export default function TeacherReviewClient({
  assignmentData,
  allStudents,
}: TeacherReviewClientProps) {
  const [selectedAssignee, setSelectedAssignee] = useState<AssigneeWithSubmission | null>(null);
  const [reviewDirty, setReviewDirty] = useState(false);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [updatedReviews, setUpdatedReviews] = useState<Record<string, SubmissionWithAttachments>>({});

  const assignees = assignmentData.assignees.map((assignee) => ({
    ...assignee,
    submission: updatedReviews[assignee.id] || assignee.submission,
  }));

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
    setSelectedAssignee(assignee);
  };

  return (
    <div className="container mx-auto max-w-7xl p-4 md:p-8 space-y-6">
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
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Listening Audio</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-3">
              {assignmentData.audio_urls.map((audioUrl, index) => (
                <audio key={index} controls className="w-full h-10" src={audioUrl}>
                  Your browser does not support the audio element.
                </audio>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 relative items-start">
        {/* Left Panel: Assignees List */}
        <Card className="md:col-span-3 flex flex-col h-[calc(100vh-8rem)] overflow-hidden sticky top-8">
          <CardHeader className="pb-3 border-b bg-slate-50/50">
            <CardTitle className="text-lg flex justify-between items-center">
              Assigned
              <Badge variant="secondary">{assignmentData.assignees.length}</Badge>
            </CardTitle>
          </CardHeader>
          <ScrollArea className="flex-1">
            <div className="divide-y">
              {assignmentData.assignees.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground flex flex-col items-center">
                  <UserMinus className="h-10 w-10 mb-2 opacity-20" />
                  <p>No students assigned.</p>
                </div>
              ) : (
                assignees.map((assignee) => (
                  <button
                    key={assignee.id}
                    onClick={() => handleSelectAssignee(assignee)}
                    className={`w-full text-left p-4 hover:bg-slate-50 transition-colors flex items-center justify-between group ${
                      selectedAssignee?.id === assignee.id
                        ? "bg-primary/5 border-l-4 border-l-primary"
                        : "border-l-4 border-l-transparent"
                    }`}
                  >
                    <div>
                      <p className="font-medium text-slate-900 group-hover:text-primary transition-colors">
                        {assignee.full_name}
                      </p>
                      <p className="text-xs text-muted-foreground">@{assignee.username}</p>
                    </div>
                    {!assignee.has_submitted ? (
                      <Badge variant="outline" className="text-slate-500 border-slate-200">
                        <Clock className="h-3 w-3 mr-1" /> Pending
                      </Badge>
                    ) : assignee.submission?.grade ? (
                      <Badge variant="default" className="bg-green-600 hover:bg-green-700">
                        <CheckCircle2 className="h-3 w-3 mr-1" /> {assignee.submission.grade}/100
                      </Badge>
                    ) : (
                      <Badge variant="default" className="bg-amber-500 hover:bg-amber-600 text-white">
                        <Clock className="h-3 w-3 mr-1" /> Needs Grading
                      </Badge>
                    )}
                  </button>
                ))
              )}
            </div>
          </ScrollArea>
        </Card>

        {/* Right Panel: Submission Viewer & Grading */}
        <div className="md:col-span-9 flex flex-col gap-6 items-start">
          {!selectedAssignee ? (
            <Card className="w-full flex flex-col items-center justify-center text-muted-foreground p-8 min-h-[500px] bg-slate-50/50">
              <FileText className="h-16 w-16 mb-4 opacity-20" />
              <h3 className="text-xl font-medium text-slate-700 mb-1">Select a Student</h3>
              <p className="text-center max-w-sm">
                Click on a student from the left panel to view their submission status and submitted files.
              </p>
            </Card>
          ) : !selectedAssignee.has_submitted || !selectedAssignee.submission ? (
            <Card className="w-full flex flex-col items-center justify-center text-muted-foreground p-8 min-h-[500px] bg-slate-50/50">
              <Clock className="h-16 w-16 mb-4 opacity-20" />
              <h3 className="text-xl font-medium text-slate-700 mb-1">Waiting for Submission</h3>
              <p className="text-center max-w-sm">
                {selectedAssignee.full_name} hasn&apos;t submitted their work for this assignment yet.
              </p>
            </Card>
          ) : (
            <>
              <SubmissionViewer
                key={selectedAssignee.submission.id}
                studentName={selectedAssignee.full_name}
                submission={selectedAssignee.submission}
              />

              <ReviewEditor
                key={`review-${selectedAssignee.submission.id}`}
                submission={selectedAssignee.submission}
                onDirtyChange={setReviewDirty}
                onBusyChange={setReviewBusy}
                onSaved={(review) => {
                  const updated = { ...selectedAssignee.submission!, ...review };
                  setUpdatedReviews((previous) => ({ ...previous, [selectedAssignee.id]: updated }));
                  setSelectedAssignee({ ...selectedAssignee, submission: updated });
                }}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
