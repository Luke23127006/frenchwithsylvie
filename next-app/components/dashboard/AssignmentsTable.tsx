"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  Copy,
  Eye,
  EyeOff,
  FileAudio,
  FileText,
  Mic,
  MoreHorizontal,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  moveToTrash,
  permanentlyDeleteAssignment,
  restoreAssignment,
  toggleHideAssignment,
} from "@/lib/actions/assignments";
import type { TeacherAssignmentSummary, TrashedAssignmentSummary } from "@/lib/types";

type StatusFilter = "all" | "needs_grading" | "waiting" | "completed" | "scheduled";
type SortBy = "date_desc" | "date_asc" | "title_asc" | "title_desc";

interface AssignmentsTableProps {
  assignments: TeacherAssignmentSummary[];
  trashedAssignments: TrashedAssignmentSummary[];
}

function getAssignmentState(assignment: TeacherAssignmentSummary) {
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
  if (format === "AUDIO") return <Mic className="mr-2 h-4 w-4 text-muted-foreground" />;
  if (format === "BOTH") return <FileAudio className="mr-2 h-4 w-4 text-muted-foreground" />;
  return <FileText className="mr-2 h-4 w-4 text-muted-foreground" />;
}

export function AssignmentsTable({ assignments, trashedAssignments }: AssignmentsTableProps) {
  const [activeTab, setActiveTab] = useState<"active" | "trash">("active");
  const [assignmentSearch, setAssignmentSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortBy, setSortBy] = useState<SortBy>("date_desc");
  const [isPending, startTransition] = useTransition();

  const handleCopyLink = (id: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/assignment/${id}`);
    toast.success("Assignment link copied to clipboard!");
  };

  const handleHide = (id: string, isHidden: boolean) => {
    startTransition(async () => {
      const result = await toggleHideAssignment({ assignmentId: id, isHidden });
      if (result.error) toast.error(result.error);
      else toast.success(isHidden ? "Assignment hidden from students." : "Assignment is now visible.");
    });
  };

  const handleTrash = (id: string) => {
    if (!window.confirm("Move this assignment to the trash? It will be hidden from students.")) return;
    startTransition(async () => {
      const result = await moveToTrash({ assignmentId: id });
      if (result.error) toast.error(result.error);
      else toast.success("Assignment moved to trash.");
    });
  };

  const handleRestore = (id: string) => {
    startTransition(async () => {
      const result = await restoreAssignment({ assignmentId: id });
      if (result.error) toast.error(result.error);
      else toast.success("Assignment restored.");
    });
  };

  const handleDelete = (id: string) => {
    if (
      !window.confirm(
        "Are you sure you want to completely delete this assignment and all its student submissions? This action cannot be undone."
      )
    ) {
      return;
    }
    startTransition(async () => {
      const result = await permanentlyDeleteAssignment({ assignmentId: id });
      if (result.error) toast.error(result.error);
      else toast.success("Assignment permanently deleted.");
    });
  };

  const processedAssignments = assignments
    .filter((a) => {
      if (assignmentSearch && !a.title.toLowerCase().includes(assignmentSearch.toLowerCase())) {
        return false;
      }
      if (statusFilter !== "all" && getAssignmentState(a) !== statusFilter) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "date_desc") return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      if (sortBy === "date_asc") return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      if (sortBy === "title_asc") return a.title.localeCompare(b.title);
      if (sortBy === "title_desc") return b.title.localeCompare(a.title);
      return 0;
    });

  const processedTrashedAssignments = trashedAssignments
    .filter((a) => !assignmentSearch || a.title.toLowerCase().includes(assignmentSearch.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === "date_desc") {
        return new Date(b.deleted_at || 0).getTime() - new Date(a.deleted_at || 0).getTime();
      }
      if (sortBy === "date_asc") {
        return new Date(a.deleted_at || 0).getTime() - new Date(b.deleted_at || 0).getTime();
      }
      if (sortBy === "title_asc") return a.title.localeCompare(b.title);
      if (sortBy === "title_desc") return b.title.localeCompare(a.title);
      return 0;
    });

  return (
    <Card className="md:col-span-2">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle>Assignments</CardTitle>
          <CardDescription>Manage your created assignments.</CardDescription>
        </div>
        <div className="flex space-x-2">
          <Button
            variant={activeTab === "active" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("active")}
          >
            Active
          </Button>
          <Button
            variant={activeTab === "trash" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("trash")}
          >
            Trash
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row gap-4 mt-4">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search assignments..."
              className="pl-8"
              value={assignmentSearch}
              onChange={(e) => setAssignmentSearch(e.target.value)}
            />
          </div>
          {activeTab === "active" && (
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent position="popper" side="bottom" sideOffset={4}>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="needs_grading">Needs Grading</SelectItem>
                <SelectItem value="waiting">Waiting</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
          )}
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortBy)}>
            <SelectTrigger className="w-[160px]">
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

        <div className="rounded-md border mt-4">
          <Table>
            <TableHeader>
              <TableRow>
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
                  let label = "No Assignees";
                  let color = "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300";

                  if (stateVal === "scheduled" && assignment.publish_at) {
                    const timeStr = new Date(assignment.publish_at).toLocaleString([], {
                      dateStyle: "short",
                      timeStyle: "short",
                    });
                    label = `Scheduled: ${timeStr}`;
                    color = "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300";
                  } else if (stateVal === "needs_grading") {
                    label = "Needs Grading";
                    color = "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300";
                  } else if (stateVal === "completed") {
                    label = "Completed";
                    color = "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300";
                  } else if (stateVal === "waiting") {
                    label = "Waiting";
                    color = "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300";
                  }

                  return (
                    <TableRow key={assignment.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center flex-wrap gap-2">
                          <div className="flex items-center">
                            <FormatIcon format={assignment.submission_format} />
                            <span className={assignment.is_hidden ? "text-muted-foreground" : ""}>
                              {assignment.title}
                            </span>
                          </div>
                          {assignment.is_hidden && (
                            <span className="text-[10px] bg-secondary text-secondary-foreground px-2 py-0.5 rounded-full font-semibold">
                              Hidden
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{new Date(assignment.created_at).toLocaleDateString()}</TableCell>
                      <TableCell className="text-center">
                        {assignment.submissions_count || 0} / {assignment.assignees_count || 0}
                      </TableCell>
                      <TableCell className="text-center">
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${color}`}>
                          {label}
                        </span>
                      </TableCell>
                      <TableCell className="text-right flex justify-end gap-2 items-center">
                        <Button variant="secondary" size="sm" asChild>
                          <Link href={`/dashboard/assignment/${assignment.id}`}>View</Link>
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4" />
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
                              onClick={() => handleHide(assignment.id, !assignment.is_hidden)}
                              disabled={isPending}
                              className="cursor-pointer"
                            >
                              {assignment.is_hidden ? (
                                <>
                                  <Eye className="mr-2 h-4 w-4" /> Unhide
                                </>
                              ) : (
                                <>
                                  <EyeOff className="mr-2 h-4 w-4" /> Hide from students
                                </>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleTrash(assignment.id)}
                              disabled={isPending}
                              className="text-destructive focus:text-destructive cursor-pointer"
                            >
                              <Trash2 className="mr-2 h-4 w-4" /> Move to Trash
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}

              {activeTab === "trash" &&
                processedTrashedAssignments.map((assignment) => (
                  <TableRow key={assignment.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center text-muted-foreground">
                        <FormatIcon format={assignment.submission_format} />
                        <span className="line-through">{assignment.title}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      Deleted:{" "}
                      {assignment.deleted_at ? new Date(assignment.deleted_at).toLocaleDateString() : "-"}
                    </TableCell>
                    <TableCell className="text-center text-muted-foreground">
                      {assignment.submissions_count || 0}
                    </TableCell>
                    <TableCell className="text-center text-muted-foreground">-</TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRestore(assignment.id)}
                        disabled={isPending}
                      >
                        <RefreshCw className="mr-2 h-4 w-4" /> Restore
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(assignment.id)}
                        disabled={isPending}
                      >
                        <Trash2 className="mr-2 h-4 w-4" /> Delete Permanently
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}

              {activeTab === "active" && processedAssignments.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    No active assignments found.
                  </TableCell>
                </TableRow>
              )}
              {activeTab === "trash" && processedTrashedAssignments.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    Trash is empty.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
