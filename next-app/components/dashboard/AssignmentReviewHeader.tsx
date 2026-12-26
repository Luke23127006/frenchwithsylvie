"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { ArrowLeft, CheckCircle2, FileText, Mic, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { AssigneePicker } from "@/components/dashboard/AssigneePicker";
import { updateAssignees, updateAssignmentTitle } from "@/lib/actions/assignments";
import type { AssignmentAttachment, StudentSummary } from "@/lib/types";

interface AssignmentReviewHeaderProps {
  assignmentId: string;
  initialTitle: string;
  createdAt: string;
  legacyFileUrl: string | null;
  attachments: AssignmentAttachment[];
  initialAssigneeIds: string[];
  allStudents: StudentSummary[];
  canLeaveReview: () => boolean;
}

export function AssignmentReviewHeader({
  assignmentId,
  initialTitle,
  createdAt,
  legacyFileUrl,
  attachments,
  initialAssigneeIds,
  allStudents,
  canLeaveReview,
}: AssignmentReviewHeaderProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState(initialTitle);
  const [currentTitle, setCurrentTitle] = useState(initialTitle);

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>(initialAssigneeIds);

  const sortedAttachments = [...attachments].sort((a, b) => a.order_index - b.order_index);

  const handleSaveTitle = () => {
    if (!titleInput.trim() || titleInput.trim() === currentTitle) {
      setIsEditingTitle(false);
      setTitleInput(currentTitle);
      return;
    }

    startTransition(async () => {
      try {
        const result = await updateAssignmentTitle({ assignmentId, title: titleInput.trim() });
        if (result.error) {
          toast.error("Failed to update title: " + result.error);
        } else {
          toast.success("Title updated successfully!");
          setCurrentTitle(titleInput.trim());
          setIsEditingTitle(false);
        }
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : "Unexpected error";
        toast.error("Error: " + message);
      }
    });
  };

  const handleSaveAssignees = () => {
    startTransition(async () => {
      try {
        const result = await updateAssignees({ assignmentId, newAssigneeIds: selectedStudentIds });
        if (result.error) {
          toast.error("Failed to update assignees: " + result.error);
        } else {
          toast.success("Assignees updated successfully!");
          setIsEditDialogOpen(false);
        }
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : "Unexpected error";
        toast.error("Error: " + message);
      }
    });
  };

  return (
    <div className="flex justify-between items-center">
      <div className="flex items-center space-x-4">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Go back"
          onClick={() => {
            if (canLeaveReview()) router.back();
          }}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          {isEditingTitle ? (
            <div className="flex items-center space-x-2">
              <Input
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                className="text-2xl font-bold h-auto py-1"
                autoFocus
                disabled={isPending}
              />
              <Button size="icon" variant="ghost" onClick={handleSaveTitle} disabled={isPending}>
                <CheckCircle2 className="h-5 w-5 text-green-600" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => {
                  setIsEditingTitle(false);
                  setTitleInput(currentTitle);
                }}
                disabled={isPending}
              >
                <X className="h-5 w-5 text-red-600" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center space-x-2 group">
              <h1 className="text-3xl font-bold tracking-tight">{currentTitle}</h1>
              <Button
                size="icon"
                variant="ghost"
                className="opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => setIsEditingTitle(true)}
              >
                <Pencil className="h-4 w-4 text-muted-foreground" />
              </Button>
            </div>
          )}
          <div className="flex items-center gap-3 mt-2 text-muted-foreground">
            <span className="text-sm">Created on {new Date(createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {sortedAttachments.map((att, idx) => (
          <Button key={att.id || idx} variant="outline" asChild>
            <a href={att.file_url} target="_blank" rel="noopener noreferrer">
              {att.file_type === "document" ? (
                <FileText className="mr-2 h-4 w-4 text-blue-600" />
              ) : (
                <Mic className="mr-2 h-4 w-4 text-indigo-600" />
              )}
              {att.file_name}
            </a>
          </Button>
        ))}

        {sortedAttachments.length === 0 && legacyFileUrl && (
          <Button variant="outline" asChild>
            <a href={legacyFileUrl} target="_blank" rel="noopener noreferrer">
              <FileText className="mr-2 h-4 w-4 text-blue-600" />
              View Document
            </a>
          </Button>
        )}

        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline">Edit Assignees</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Edit Assignees</DialogTitle>
              <DialogDescription>
                Select which students should be assigned to this task.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <AssigneePicker
                students={allStudents}
                selectedIds={selectedStudentIds}
                onChange={setSelectedStudentIds}
                idPrefix="edit-student"
                heightClass="h-[250px]"
                footer={
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">
                      {selectedStudentIds.length} selected
                    </span>
                    <Button onClick={handleSaveAssignees} disabled={isPending}>
                      {isPending ? "Saving..." : "Save Changes"}
                    </Button>
                  </div>
                }
              />
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
