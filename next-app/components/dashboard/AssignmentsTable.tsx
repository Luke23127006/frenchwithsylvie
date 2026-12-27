"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  ArrowCounterClockwise,
  ArrowRight,
  CalendarBlank,
  CheckCircle,
  Clock,
  Copy,
  DotsThree,
  Eye,
  EyeSlash,
  Feather,
  FileAudio,
  FileText,
  MagnifyingGlass,
  Microphone,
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  moveToTrash,
  permanentlyDeleteAssignment,
  restoreAssignment,
  toggleHideAssignment,
} from "@/lib/actions/assignments";
import type { TeacherAssignmentSummary, TrashedAssignmentSummary } from "@/lib/types";

export type AssignmentStatusFilter =
  | "all"
  | "needs_grading"
  | "waiting"
  | "completed"
  | "scheduled";
type SortBy = "date_desc" | "date_asc" | "title_asc" | "title_desc";

interface AssignmentsTableProps {
  assignments: TeacherAssignmentSummary[];
  trashedAssignments: TrashedAssignmentSummary[];
  statusFilter: AssignmentStatusFilter;
  onStatusFilterChange: (next: AssignmentStatusFilter) => void;
}

export function getAssignmentState(assignment: TeacherAssignmentSummary) {
  if (assignment.publish_at) return "scheduled";

  const ungraded = assignment.ungraded_submissions_count || 0;
  const submissions = assignment.submissions_count || 0;
  const assignees = assignment.assignees_count || 0;

  if (ungraded > 0) return "needs_grading";
  if (assignees > 0 && submissions === assignees && ungraded === 0) return "completed";
  if (submissions < assignees) return "waiting";
  return "no_assignees";
}

function FormatIcon({ format }: { format: string }) {
  if (format === "AUDIO") {
    return <Microphone className="h-4 w-4 text-primary" weight="duotone" />;
  }
  if (format === "BOTH") {
    return <FileAudio className="h-4 w-4 text-primary" weight="duotone" />;
  }
  return <FileText className="h-4 w-4 text-primary" weight="duotone" />;
}

export function AssignmentsTable({
  assignments,
  trashedAssignments,
  statusFilter,
  onStatusFilterChange,
}: AssignmentsTableProps) {
  const [activeTab, setActiveTab] = useState<"active" | "trash">("active");
  const [assignmentSearch, setAssignmentSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("date_desc");
  const [isPending, startTransition] = useTransition();
  const [pendingAction, setPendingAction] = useState<{
    type: "trash" | "delete";
    id: string;
    title: string;
  } | null>(null);

  const handleCopyLink = (id: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/assignment/${id}`);
    toast.success("Assignment link copied to clipboard!");
  };

  const handleHide = (id: string, isHidden: boolean) => {
    startTransition(async () => {
      const result = await toggleHideAssignment({ assignmentId: id, isHidden });
      if (result.error) toast.error(result.error);
      else
        toast.success(
          isHidden ? "Assignment hidden from students." : "Assignment is now visible."
        );
    });
  };

  const handleRestore = (id: string) => {
    startTransition(async () => {
      const result = await restoreAssignment({ assignmentId: id });
      if (result.error) toast.error(result.error);
      else toast.success("Assignment restored.");
    });
  };

  const confirmPendingAction = () => {
    if (!pendingAction) return;
    const { type, id } = pendingAction;
    setPendingAction(null);

    startTransition(async () => {
      if (type === "trash") {
        const result = await moveToTrash({ assignmentId: id });
        if (result.error) toast.error(result.error);
        else toast.success("Assignment moved to trash.");
      } else {
        const result = await permanentlyDeleteAssignment({ assignmentId: id });
        if (result.error) toast.error(result.error);
        else toast.success("Assignment permanently deleted.");
      }
    });
  };

  const processedAssignments = assignments
    .filter((a) => {
      if (
        assignmentSearch &&
        !a.title.toLowerCase().includes(assignmentSearch.toLowerCase())
      ) {
        return false;
      }
      if (statusFilter !== "all" && getAssignmentState(a) !== statusFilter) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "date_desc")
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      if (sortBy === "date_asc")
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      if (sortBy === "title_asc") return a.title.localeCompare(b.title);
      if (sortBy === "title_desc") return b.title.localeCompare(a.title);
      return 0;
    });

  const processedTrashedAssignments = trashedAssignments
    .filter(
      (a) =>
        !assignmentSearch ||
        a.title.toLowerCase().includes(assignmentSearch.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === "date_desc") {
        return (
          new Date(b.deleted_at || 0).getTime() - new Date(a.deleted_at || 0).getTime()
        );
      }
      if (sortBy === "date_asc") {
        return (
          new Date(a.deleted_at || 0).getTime() - new Date(b.deleted_at || 0).getTime()
        );
      }
      if (sortBy === "title_asc") return a.title.localeCompare(b.title);
      if (sortBy === "title_desc") return b.title.localeCompare(a.title);
      return 0;
    });

  return (
    <>
      <Card>
        <CardHeader className="flex flex-col gap-3 pb-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="font-heading text-xl">All Assignments</CardTitle>
            <CardDescription>
              Review student work, copy share links, or manage scheduled lessons.
            </CardDescription>
          </div>
          <div className="inline-flex w-fit rounded-lg bg-muted p-1">
            <Button
              variant={activeTab === "active" ? "default" : "ghost"}
              size="sm"
              onClick={() => setActiveTab("active")}
              className="rounded-md"
            >
              Active ({assignments.length})
            </Button>
            <Button
              variant={activeTab === "trash" ? "default" : "ghost"}
              size="sm"
              onClick={() => setActiveTab("trash")}
              className="rounded-md"
            >
              Trash ({trashedAssignments.length})
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <MagnifyingGlass className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search assignments..."
                className="pl-9"
                value={assignmentSearch}
                onChange={(e) => setAssignmentSearch(e.target.value)}
              />
            </div>
            {activeTab === "active" && (
              <Select
                value={statusFilter}
                onValueChange={(v) => onStatusFilterChange(v as AssignmentStatusFilter)}
              >
                <SelectTrigger className="w-full sm:w-[170px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent position="popper" side="bottom" sideOffset={4}>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="needs_grading">Needs Grading</SelectItem>
                  <SelectItem value="waiting">Waiting</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            )}
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortBy)}>
              <SelectTrigger className="w-full sm:w-[160px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent position="popper" side="bottom" sideOffset={4}>
                <SelectItem value="date_desc">Newest First</SelectItem>
                <SelectItem value="date_asc">Oldest First</SelectItem>
                <SelectItem value="title_asc">Title (A-Z)</SelectItem>
                <SelectItem value="title_desc">Title (Z-A)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="mt-4 overflow-hidden rounded-xl border border-border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>Title</TableHead>
                  <TableHead>Created Date</TableHead>
                  <TableHead className="text-center">Submissions</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activeTab === "active" &&
                  processedAssignments.map((assignment) => {
                    const stateVal = getAssignmentState(assignment);
                    const subs = assignment.submissions_count || 0;
                    const total = assignment.assignees_count || 0;
                    const pct = total > 0 ? Math.min(100, Math.round((subs / total) * 100)) : 0;

                    return (
                      <TableRow key={assignment.id}>
                        <TableCell className="font-medium">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/40">
                              <FormatIcon format={assignment.submission_format} />
                            </span>
                            <span
                              className={
                                assignment.is_hidden
                                  ? "text-muted-foreground"
                                  : "text-foreground"
                              }
                            >
                              {assignment.title}
                            </span>
                            {assignment.is_hidden && (
                              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                                Hidden
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {new Date(assignment.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="inline-flex items-center gap-2">
                            <div className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-muted sm:block">
                              <div
                                className={`h-full rounded-full ${
                                  stateVal === "completed" ? "bg-success" : "bg-primary"
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-sm font-medium tabular-nums">
                              {subs} / {total}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          {stateVal === "scheduled" && assignment.publish_at ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-brand-sun-soft px-2.5 py-1 text-xs font-semibold text-brand-sun-ink">
                              <CalendarBlank className="h-3.5 w-3.5" weight="duotone" />
                              Scheduled:{" "}
                              {new Date(assignment.publish_at).toLocaleString([], {
                                dateStyle: "short",
                                timeStyle: "short",
                              })}
                            </span>
                          ) : stateVal === "needs_grading" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-brand-coral-soft px-2.5 py-1 text-xs font-semibold text-brand-coral-ink">
                              <Feather className="h-3.5 w-3.5" weight="duotone" />
                              Needs Grading ({assignment.ungraded_submissions_count})
                            </span>
                          ) : stateVal === "completed" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold text-success-ink">
                              <CheckCircle className="h-3.5 w-3.5" weight="duotone" />
                              Completed
                            </span>
                          ) : stateVal === "waiting" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                              <Clock className="h-3.5 w-3.5" weight="duotone" />
                              Waiting
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                              No Assignees
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button variant="secondary" size="sm" asChild className="gap-1">
                              <Link href={`/dashboard/assignment/${assignment.id}`}>
                                {stateVal === "needs_grading" ? "Review" : "View"}
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Link>
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0">
                                  <span className="sr-only">Open menu</span>
                                  <DotsThree className="h-5 w-5" weight="bold" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <DropdownMenuItem
                                  onClick={() => handleCopyLink(assignment.id)}
                                  className="cursor-pointer"
                                >
                                  <Copy className="mr-2 h-4 w-4" /> Copy Link
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() =>
                                    handleHide(assignment.id, !assignment.is_hidden)
                                  }
                                  disabled={isPending}
                                  className="cursor-pointer"
                                >
                                  {assignment.is_hidden ? (
                                    <>
                                      <Eye className="mr-2 h-4 w-4" /> Unhide
                                    </>
                                  ) : (
                                    <>
                                      <EyeSlash className="mr-2 h-4 w-4" /> Hide from students
                                    </>
                                  )}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() =>
                                    setPendingAction({
                                      type: "trash",
                                      id: assignment.id,
                                      title: assignment.title,
                                    })
                                  }
                                  disabled={isPending}
                                  className="cursor-pointer text-destructive focus:text-destructive"
                                >
                                  <Trash className="mr-2 h-4 w-4" /> Move to Trash
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}

                {activeTab === "trash" &&
                  processedTrashedAssignments.map((assignment) => (
                    <TableRow key={assignment.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2.5 text-muted-foreground">
                          <FormatIcon format={assignment.submission_format} />
                          <span className="line-through">{assignment.title}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        Deleted:{" "}
                        {assignment.deleted_at
                          ? new Date(assignment.deleted_at).toLocaleDateString()
                          : "-"}
                      </TableCell>
                      <TableCell className="text-center text-muted-foreground">
                        {assignment.submissions_count || 0}
                      </TableCell>
                      <TableCell className="text-center text-muted-foreground">-</TableCell>
                      <TableCell className="space-x-2 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRestore(assignment.id)}
                          disabled={isPending}
                        >
                          <ArrowCounterClockwise className="mr-1.5 h-4 w-4" /> Restore
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() =>
                            setPendingAction({
                              type: "delete",
                              id: assignment.id,
                              title: assignment.title,
                            })
                          }
                          disabled={isPending}
                        >
                          <Trash className="mr-1.5 h-4 w-4" /> Delete Permanently
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}

                {activeTab === "active" && processedAssignments.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="h-28 text-center text-muted-foreground"
                    >
                      No active assignments match your current filter.
                    </TableCell>
                  </TableRow>
                )}
                {activeTab === "trash" && processedTrashedAssignments.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="h-28 text-center text-muted-foreground"
                    >
                      Trash is empty.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <AlertDialog
        open={Boolean(pendingAction)}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingAction?.type === "trash"
                ? "Move assignment to trash?"
                : "Permanently delete assignment?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction?.type === "trash" ? (
                <>
                  <strong>{pendingAction.title}</strong> will be hidden from students. You
                  can restore it anytime from the Trash tab.
                </>
              ) : (
                <>
                  This will permanently delete <strong>{pendingAction?.title}</strong> and
                  all of its student submissions. This action cannot be undone.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmPendingAction}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {pendingAction?.type === "trash" ? "Move to Trash" : "Delete Permanently"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
