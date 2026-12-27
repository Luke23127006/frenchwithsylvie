"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  ArrowRight,
  BookOpenText,
  CheckCircle,
  FileText,
  GraduationCap,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { StudentAssignmentSummary } from "@/lib/types";

interface StudentDashboardClientProps {
  assignments: StudentAssignmentSummary[];
}

export default function StudentDashboardClient({
  assignments,
}: StudentDashboardClientProps) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all"); // all, unsubmitted, submitted, graded
  const [sortOrder, setSortOrder] = useState("newest");

  useEffect(() => {
    if (searchParams.get("error") === "not_assigned") {
      toast.error("You do not have access to this assignment.", {
        id: "not_assigned_error",
      });
      router.replace("/student");
    }
  }, [searchParams, router]);

  const toDoCount = assignments.filter((a) => !a.has_submitted).length;
  const submittedCount = assignments.filter((a) => a.has_submitted).length;
  const numericGrades = assignments
    .map((a) => (a.grade !== null ? Number(a.grade) : NaN))
    .filter((n) => !Number.isNaN(n));
  const avgScore =
    numericGrades.length > 0
      ? (numericGrades.reduce((sum, n) => sum + n, 0) / numericGrades.length).toFixed(1)
      : null;

  const filteredAndSortedAssignments = assignments
    .filter((assignment) => {
      const matchesSearch = assignment.title
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      if (!matchesSearch) return false;

      if (filterStatus === "submitted") return assignment.has_submitted;
      if (filterStatus === "unsubmitted") return !assignment.has_submitted;
      if (filterStatus === "graded")
        return assignment.has_submitted && assignment.grade !== null;
      return true;
    })
    .sort((a, b) => {
      switch (sortOrder) {
        case "newest":
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case "oldest":
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        case "a-z":
          return a.title.localeCompare(b.title);
        case "z-a":
          return b.title.localeCompare(a.title);
        default:
          return 0;
      }
    });

  return (
    <div className="space-y-6">
      {/* Progress Summary Strip */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <button
          type="button"
          onClick={() =>
            setFilterStatus((prev) => (prev === "unsubmitted" ? "all" : "unsubmitted"))
          }
          className="text-left"
        >
          <Card
            className={`flex flex-row items-center justify-between p-4 transition-all hover:border-brand-coral/50 ${
              filterStatus === "unsubmitted" ? "ring-2 ring-brand-coral" : ""
            }`}
          >
            <div>
              <p className="text-xs font-semibold text-muted-foreground">To Do</p>
              <p className="mt-1 font-heading text-2xl font-bold text-brand-coral-ink">
                {toDoCount}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-coral-soft text-brand-coral-ink">
              <BookOpenText className="h-5 w-5" weight="duotone" />
            </div>
          </Card>
        </button>

        <button
          type="button"
          onClick={() =>
            setFilterStatus((prev) => (prev === "submitted" ? "all" : "submitted"))
          }
          className="text-left"
        >
          <Card
            className={`flex flex-row items-center justify-between p-4 transition-all hover:border-success/50 ${
              filterStatus === "submitted" ? "ring-2 ring-success" : ""
            }`}
          >
            <div>
              <p className="text-xs font-semibold text-muted-foreground">Submitted</p>
              <p className="mt-1 font-heading text-2xl font-bold text-success-ink">
                {submittedCount}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-success-soft text-success-ink">
              <CheckCircle className="h-5 w-5" weight="duotone" />
            </div>
          </Card>
        </button>

        <button
          type="button"
          onClick={() =>
            setFilterStatus((prev) => (prev === "graded" ? "all" : "graded"))
          }
          className="text-left"
        >
          <Card
            className={`flex flex-row items-center justify-between p-4 transition-all hover:border-primary/50 ${
              filterStatus === "graded" ? "ring-2 ring-primary" : ""
            }`}
          >
            <div>
              <p className="text-xs font-semibold text-muted-foreground">Average Score</p>
              <p className="mt-1 font-heading text-2xl font-bold text-primary">
                {avgScore ?? "—"}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <GraduationCap className="h-5 w-5" weight="duotone" />
            </div>
          </Card>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <MagnifyingGlass className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search assignments..."
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex gap-3">
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent position="popper" side="bottom" sideOffset={4}>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="unsubmitted">To Do</SelectItem>
              <SelectItem value="submitted">Submitted</SelectItem>
              <SelectItem value="graded">Graded</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sortOrder} onValueChange={setSortOrder}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent position="popper" side="bottom" sideOffset={4}>
              <SelectItem value="newest">Newest First</SelectItem>
              <SelectItem value="oldest">Oldest First</SelectItem>
              <SelectItem value="a-z">Title (A-Z)</SelectItem>
              <SelectItem value="z-a">Title (Z-A)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Assignments Grid */}
      <div className="grid gap-5 sm:grid-cols-2">
        {filteredAndSortedAssignments.map((assignment) => {
          const isSubmitted = assignment.has_submitted;
          const isGraded = isSubmitted && assignment.grade !== null;

          return (
            <Card
              key={assignment.id}
              className={`flex flex-col border-t-4 transition-all hover:-translate-y-0.5 hover:shadow-md ${
                isGraded
                  ? "border-t-primary"
                  : isSubmitted
                    ? "border-t-success"
                    : "border-t-brand-coral"
              }`}
            >
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <CardTitle className="flex items-start gap-2.5 font-heading text-lg leading-snug">
                    <FileText
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        isGraded
                          ? "text-primary"
                          : isSubmitted
                            ? "text-success"
                            : "text-brand-coral"
                      }`}
                      weight="duotone"
                    />
                    <span>{assignment.title}</span>
                  </CardTitle>
                  {isGraded ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                      <GraduationCap className="h-3.5 w-3.5" weight="duotone" />
                      {assignment.grade}/100
                    </span>
                  ) : isSubmitted ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold text-success-ink">
                      <CheckCircle className="h-3.5 w-3.5" weight="duotone" />
                      Submitted
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center rounded-full bg-brand-coral-soft px-2.5 py-1 text-xs font-semibold text-brand-coral-ink">
                      To Do
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <CardDescription>
                    Posted on {new Date(assignment.created_at).toLocaleDateString()}
                  </CardDescription>
                  {isSubmitted && !isGraded && (
                    <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                      Awaiting grade
                    </span>
                  )}
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 items-end">
                <Button
                  asChild
                  variant={isSubmitted ? "secondary" : "default"}
                  className="mt-2 w-full gap-2"
                >
                  <Link href={`/assignment/${assignment.id}`}>
                    {isGraded
                      ? "View Feedback & Submission"
                      : isSubmitted
                        ? "View Submission"
                        : "Start Assignment"}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}

        {filteredAndSortedAssignments.length === 0 && (
          <div className="col-span-full rounded-xl border border-dashed border-border bg-muted/30 p-12 text-center text-muted-foreground">
            {assignments.length === 0
              ? "No assignments available yet."
              : "No assignments match your search/filter criteria."}
          </div>
        )}
      </div>
    </div>
  );
}
