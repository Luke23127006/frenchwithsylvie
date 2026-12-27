"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  ArrowRight,
  GraduationCap,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { StudentAssignmentSummary } from "@/lib/types";

type StudentFilter = "all" | "unsubmitted" | "submitted" | "graded";

interface StudentDashboardClientProps {
  assignments: StudentAssignmentSummary[];
}

function AssignmentCard({ assignment }: { assignment: StudentAssignmentSummary }) {
  const isSubmitted = assignment.has_submitted;
  const isGraded = isSubmitted && assignment.grade !== null;

  return (
    <Card
      className={`flex flex-col border-t-4 transition-all hover:-translate-y-0.5 hover:shadow-md ${
        isGraded
          ? "border-t-primary"
          : isSubmitted
            ? "border-t-success"
            : "border-t-brand-coral"
      }`}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="font-heading text-lg leading-snug text-foreground">
            {assignment.title}
          </CardTitle>
          {isGraded ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
              <GraduationCap className="h-3.5 w-3.5" weight="duotone" />
              {assignment.grade}/100
            </span>
          ) : isSubmitted ? (
            <span className="inline-flex shrink-0 items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
              Awaiting grade
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center rounded-full bg-brand-coral-soft px-2.5 py-0.5 text-xs font-semibold text-brand-coral-ink">
              To Do
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {new Date(assignment.created_at).toLocaleDateString()}
          {isGraded ? " · Feedback ready" : ""}
        </p>
      </CardHeader>
      <CardContent className="flex flex-1 items-end pt-2">
        <Button
          asChild
          variant={isGraded ? "secondary" : isSubmitted ? "outline" : "default"}
          className="w-full gap-1.5"
        >
          <Link href={`/assignment/${assignment.id}`}>
            {isGraded ? "View Feedback" : isSubmitted ? "View" : "Start"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

export default function StudentDashboardClient({
  assignments,
}: StudentDashboardClientProps) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<StudentFilter>("all");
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
  const gradedCount = assignments.filter(
    (a) => a.has_submitted && a.grade !== null
  ).length;
  const numericGrades = assignments
    .map((a) => (a.grade !== null ? Number(a.grade) : NaN))
    .filter((n) => !Number.isNaN(n));
  const avgScore =
    numericGrades.length > 0
      ? (numericGrades.reduce((sum, n) => sum + n, 0) / numericGrades.length).toFixed(1)
      : null;

  const sortAssignments = (list: StudentAssignmentSummary[]) =>
    [...list].sort((a, b) => {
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

  const filteredAndSorted = sortAssignments(
    assignments.filter((assignment) => {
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
  );

  const showGrouped = filterStatus === "all" && !searchQuery.trim();
  const todoItems = showGrouped
    ? filteredAndSorted.filter((a) => !a.has_submitted)
    : [];
  const completedItems = showGrouped
    ? filteredAndSorted.filter((a) => a.has_submitted)
    : [];

  const filterPills: Array<{
    key: StudentFilter;
    label: string;
    count: number;
    urgent?: boolean;
  }> = [
    { key: "all", label: "All", count: assignments.length },
    { key: "unsubmitted", label: "To Do", count: toDoCount, urgent: toDoCount > 0 },
    { key: "submitted", label: "Submitted", count: submittedCount },
    { key: "graded", label: "Graded", count: gradedCount },
  ];

  return (
    <div className="space-y-6">
      {/* Single Clean Header Row + Inline Stat Readout */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground">
          Assignments
        </h1>
        {(toDoCount > 0 || avgScore !== null) && (
          <p className="text-sm font-medium text-muted-foreground">
            {toDoCount > 0 && (
              <span className="font-semibold text-brand-coral-ink">
                {toDoCount} to do
              </span>
            )}
            {toDoCount > 0 && avgScore !== null && " · "}
            {avgScore !== null && (
              <span>
                Avg <span className="font-semibold text-primary">{avgScore}/100</span>
              </span>
            )}
          </p>
        )}
      </div>

      {/* Single Filter Pill Bar + Compact Search & Sort */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterPills.map((pill) => {
            const isActive = filterStatus === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setFilterStatus(pill.key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  isActive
                    ? "border-primary bg-primary text-primary-foreground"
                    : pill.urgent
                      ? "border-brand-coral/40 bg-brand-coral-soft text-brand-coral-ink hover:border-brand-coral/70"
                      : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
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

        <div className="flex gap-2">
          <div className="relative flex-1 sm:w-52">
            <MagnifyingGlass className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search..."
              className="h-9 pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={sortOrder} onValueChange={setSortOrder}>
            <SelectTrigger className="h-9 w-[124px]">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent position="popper" side="bottom" sideOffset={4}>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="oldest">Oldest</SelectItem>
              <SelectItem value="a-z">A–Z</SelectItem>
              <SelectItem value="z-a">Z–A</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Action-First Grouped Layout when viewing All */}
      {filteredAndSorted.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/25 p-12 text-center text-sm text-muted-foreground">
          {assignments.length === 0
            ? "No assignments yet."
            : "No assignments match your filter."}
        </div>
      ) : showGrouped ? (
        <div className="space-y-7">
          {todoItems.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-sans text-xs font-bold uppercase tracking-wider text-muted-foreground">
                To Do
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {todoItems.map((assignment) => (
                  <AssignmentCard key={assignment.id} assignment={assignment} />
                ))}
              </div>
            </section>
          )}

          {completedItems.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-sans text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Completed
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {completedItems.map((assignment) => (
                  <AssignmentCard key={assignment.id} assignment={assignment} />
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredAndSorted.map((assignment) => (
            <AssignmentCard key={assignment.id} assignment={assignment} />
          ))}
        </div>
      )}
    </div>
  );
}
