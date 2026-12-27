"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  CaretDown,
  CaretRight,
  CheckCircle,
  FileText,
  Microphone,
  PencilSimple,
  Users,
  X,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  const [selectedStudentIds, setSelectedStudentIds] =
    useState<string[]>(initialAssigneeIds);

  const sortedAttachments = [...attachments].sort(
    (a, b) => a.order_index - b.order_index
  );

  const handleSaveTitle = () => {
    if (!titleInput.trim() || titleInput.trim() === currentTitle) {
      setIsEditingTitle(false);
      setTitleInput(currentTitle);
      return;
    }

    startTransition(async () => {
      try {
        const result = await updateAssignmentTitle({
          assignmentId,
          title: titleInput.trim(),
        });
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
        const result = await updateAssignees({
          assignmentId,
          newAssigneeIds: selectedStudentIds,
        });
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
    <div className="space-y-2">
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
      >
        <button
          type="button"
          onClick={() => {
            if (canLeaveReview()) router.push("/dashboard");
          }}
          className="cursor-pointer transition-colors hover:text-primary"
        >
          Assignments
        </button>
        <CaretRight className="h-3 w-3" />
        <span className="truncate font-medium text-foreground">{currentTitle}</span>
      </nav>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          {isEditingTitle ? (
            <div className="flex items-center gap-1.5">
              <Input
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSaveTitle();
                  } else if (e.key === "Escape") {
                    setIsEditingTitle(false);
                    setTitleInput(currentTitle);
                  }
                }}
                className="h-auto py-1 font-heading text-2xl font-bold"
                autoFocus
                disabled={isPending}
              />
              <Button
                size="icon"
                variant="ghost"
                aria-label="Save title"
                onClick={handleSaveTitle}
                disabled={isPending}
              >
                <CheckCircle className="h-5 w-5 text-success" weight="duotone" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Cancel title edit"
                onClick={() => {
                  setIsEditingTitle(false);
                  setTitleInput(currentTitle);
                }}
                disabled={isPending}
              >
                <X className="h-5 w-5 text-destructive" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <h1 className="truncate font-heading text-2xl font-bold tracking-tight sm:text-3xl">
                {currentTitle}
              </h1>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Rename assignment"
                className="h-8 w-8 shrink-0 text-muted-foreground hover:text-primary"
                onClick={() => setIsEditingTitle(true)}
              >
                <PencilSimple className="h-4 w-4" />
              </Button>
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            {new Date(createdAt).toLocaleDateString()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {sortedAttachments.length === 1 && (
            <Button variant="outline" size="sm" asChild className="gap-1.5">
              <a
                href={sortedAttachments[0].file_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {sortedAttachments[0].file_type === "document" ? (
                  <FileText className="h-4 w-4 text-primary" weight="duotone" />
                ) : (
                  <Microphone className="h-4 w-4 text-primary" weight="duotone" />
                )}
                <span className="max-w-[160px] truncate">
                  {sortedAttachments[0].file_name}
                </span>
              </a>
            </Button>
          )}

          {sortedAttachments.length > 1 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5">
                  <FileText className="h-4 w-4 text-primary" weight="duotone" />
                  Materials ({sortedAttachments.length})
                  <CaretDown className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                {sortedAttachments.map((att, idx) => (
                  <DropdownMenuItem key={att.id || idx} asChild>
                    <a
                      href={att.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex cursor-pointer items-center gap-2"
                    >
                      {att.file_type === "document" ? (
                        <FileText className="h-4 w-4 shrink-0 text-primary" weight="duotone" />
                      ) : (
                        <Microphone className="h-4 w-4 shrink-0 text-primary" weight="duotone" />
                      )}
                      <span className="truncate">{att.file_name}</span>
                    </a>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {sortedAttachments.length === 0 && legacyFileUrl && (
            <Button variant="outline" size="sm" asChild className="gap-1.5">
              <a href={legacyFileUrl} target="_blank" rel="noopener noreferrer">
                <FileText className="h-4 w-4 text-primary" weight="duotone" />
                Material
              </a>
            </Button>
          )}

          <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5">
                <Users className="h-4 w-4 text-primary" weight="duotone" />
                Assignees ({selectedStudentIds.length})
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Edit Assignees</DialogTitle>
                <DialogDescription>
                  Select students assigned to this task.
                </DialogDescription>
              </DialogHeader>
              <div className="py-3">
                <AssigneePicker
                  students={allStudents}
                  selectedIds={selectedStudentIds}
                  onChange={setSelectedStudentIds}
                  idPrefix="edit-student"
                  heightClass="h-[240px]"
                  footer={
                    <div className="flex items-center justify-between">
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
    </div>
  );
}
