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
import { Card } from "@/components/ui/card";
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

  const counts = assignments.reduce(
    (acc, a) => {
      const state = getAssignmentState(a);
      if (state === "needs_grading") acc.needs_grading += 1;
      else if (state === "waiting") acc.waiting += 1;
      else if (state === "scheduled") acc.scheduled += 1;
      else if (state === "completed") acc.completed += 1;
      return acc;
    },
    { needs_grading: 0, waiting: 0, scheduled: 0, completed: 0 }
  );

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

  const filterPills: Array<{
    key: AssignmentStatusFilter;
    label: string;
    count: number;
    urgent?: boolean;
  }> = [
    { key: "all", label: "All", count: assignments.length },
    {
      key: "needs_grading",
      label: "Needs Grading",
      count: counts.needs_grading,
      urgent: counts.needs_grading > 0,
    },
    { key: "waiting", label: "Waiting", count: counts.waiting },
    { key: "scheduled", label: "Scheduled", count: counts.scheduled },
    { key: "completed", label: "Completed", count: counts.completed },
  ];

  return (
    <>
      <Card className="overflow-hidden py-0">
        {/* Compact Toolbar: Inline Status Pills + Active/Trash + Search/Sort */}
        <div className="space-y-3 border-b border-border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {activeTab === "active" ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {filterPills.map((pill) => {
                  const isActive = statusFilter === pill.key;
                  return (
                    <button
                      key={pill.key}
                      type="button"
                      onClick={() => onStatusFilterChange(pill.key)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                        isActive
                          ? "border-primary bg-primary text-primary-foreground"
                          : pill.urgent
                            ? "border-brand-coral/40 bg-brand-coral-soft text-brand-coral-ink hover:border-brand-coral/70"
                            : "border-border bg-card text-muted-foreground hover:border-border hover:bg-accent hover:text-foreground"
                      }`}
                    >
                      {pill.key === "needs_grading" && (
                        <Feather className="h-3.5 w-3.5" weight="duotone" />
                      )}
                      <span>{pill.label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none ${
                          isActive
                            ? "bg-primary-foreground/20 text-primary-foreground"
                            : pill.urgent
                              ? "bg-brand-coral text-white"
                              : "bg-muted text-foreground"
                        }`}
                      >
                        {pill.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm font-medium text-muted-foreground">
                Deleted assignments ({trashedAssignments.length})
              </p>
            )}

            <div className="inline-flex w-fit rounded-lg bg-muted p-0.5">
              <Button
                variant={activeTab === "active" ? "default" : "ghost"}
                size="xs"
                onClick={() => setActiveTab("active")}
                className="rounded-md px-2.5"
              >
                Active
              </Button>
              <Button
                variant={activeTab === "trash" ? "default" : "ghost"}
                size="xs"
                onClick={() => setActiveTab("trash")}
                className="rounded-md px-2.5"
              >
                Trash{trashedAssignments.length > 0 ? ` (${trashedAssignments.length})` : ""}
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1 sm:max-w-xs">
              <MagnifyingGlass className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search..."
                className="h-9 pl-9"
                value={assignmentSearch}
                onChange={(e) => setAssignmentSearch(e.target.value)}
              />
            </div>
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortBy)}>
              <SelectTrigger className="h-9 w-full sm:w-[148px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent position="popper" side="bottom" sideOffset={4}>
                <SelectItem value="date_desc">Newest</SelectItem>
                <SelectItem value="date_asc">Oldest</SelectItem>
                <SelectItem value="title_asc">Title (A–Z)</SelectItem>
                <SelectItem value="title_desc">Title (Z–A)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow className="bg-muted/35 hover:bg-muted/35">
              <TableHead>Title</TableHead>
              <TableHead className="text-center">Submitted</TableHead>
              <TableHead className="text-center">Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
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
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/40">
                          <FormatIcon format={assignment.submission_format} />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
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
                          <p className="text-xs text-muted-foreground">
                            {new Date(assignment.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="inline-flex items-center gap-2">
                        <div className="hidden h-1.5 w-12 overflow-hidden rounded-full bg-muted sm:block">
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
                          {new Date(assignment.publish_at).toLocaleString([], {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </span>
                      ) : stateVal === "needs_grading" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-coral-soft px-2.5 py-1 text-xs font-semibold text-brand-coral-ink">
                          <Feather className="h-3.5 w-3.5" weight="duotone" />
                          {assignment.ungraded_submissions_count} to grade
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
                        <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                          No Assignees
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant={stateVal === "needs_grading" ? "default" : "secondary"}
                          size="sm"
                          asChild
                          className="gap-1"
                        >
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
                      <div>
                        <span className="line-through">{assignment.title}</span>
                        <p className="text-xs text-muted-foreground">
                          Deleted{" "}
                          {assignment.deleted_at
                            ? new Date(assignment.deleted_at).toLocaleDateString()
                            : "-"}
                        </p>
                      </div>
                    </div>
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
                      <Trash className="mr-1.5 h-4 w-4" /> Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}

            {activeTab === "active" && processedAssignments.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                  No assignments found.
                </TableCell>
              </TableRow>
            )}
            {activeTab === "trash" && processedTrashedAssignments.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                  Trash is empty.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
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
                  can restore it anytime from Trash.
                </>
              ) : (
                <>
                  This will permanently delete <strong>{pendingAction?.title}</strong> and
                  all student submissions. This cannot be undone.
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
