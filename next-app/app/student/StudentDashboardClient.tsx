"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "motion/react";
import toast from "react-hot-toast";
import { ArrowRight, GraduationCap, MagnifyingGlass } from "@phosphor-icons/react";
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
import { SlidingPills, type SlidingPillItem } from "@/components/ui/sliding-pills";
import type { StudentAssignmentSummary } from "@/lib/types";

type StudentFilter = "all" | "unsubmitted" | "submitted" | "graded";

interface StudentDashboardClientProps {
  assignments: StudentAssignmentSummary[];
}

function AssignmentCard({
  assignment,
  index,
}: {
  assignment: StudentAssignmentSummary;
  index: number;
}) {
  const isSubmitted = assignment.has_submitted;
  const isGraded = isSubmitted && assignment.grade !== null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        type: "spring",
        stiffness: 420,
        damping: 32,
        delay: Math.min(index * 0.035, 0.18),
      }}
      className="h-full"
    >
      <Card
        className={`group/card shadow-warm-sm flex h-full flex-col border-t-4 ${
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
          {!isSubmitted ? (
            <Button
              asChild
              variant="default"
              className="w-full origin-center gap-1.5 transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/card:scale-[1.03] group-hover/card:-translate-y-0.5 group-hover/card:shadow-warm-sm hover:bg-primary hover:brightness-[1.15] hover:shadow-[0_8px_22px_-4px_color-mix(in_oklch,var(--primary)_55%,transparent)] active:scale-[0.985] active:duration-100 active:brightness-95"
            >
              <Link href={`/assignment/${assignment.id}`}>
                Enter
                <ArrowRight className="h-4 w-4 transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/card:translate-x-1" />
              </Link>
            </Button>
          ) : (
            <Button
              asChild
              variant={isGraded ? "secondary" : "outline"}
              className="w-full gap-1.5"
            >
              <Link href={`/assignment/${assignment.id}`}>
                {isGraded ? "View Feedback" : "View"}
                <ArrowRight className="h-4 w-4 transition-transform duration-200 ease-out group-hover/card:translate-x-0.5" />
              </Link>
            </Button>
          )}
        </CardContent>
      </Card>
    </motion.div>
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

  const filterPills: SlidingPillItem<StudentFilter>[] = [
    { key: "all", label: "All", count: assignments.length },
    { key: "unsubmitted", label: "To Do", count: toDoCount, urgent: toDoCount > 0 },
    { key: "submitted", label: "Submitted", count: submittedCount },
    { key: "graded", label: "Graded", count: gradedCount },
  ];

  return (
    <div className="space-y-6">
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

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SlidingPills
          items={filterPills}
          value={filterStatus}
          onChange={setFilterStatus}
          layoutId="student-status-pills"
          size="sm"
        />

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
                {todoItems.map((assignment, idx) => (
                  <AssignmentCard key={assignment.id} assignment={assignment} index={idx} />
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
                {completedItems.map((assignment, idx) => (
                  <AssignmentCard
                    key={assignment.id}
                    assignment={assignment}
                    index={idx + todoItems.length}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredAndSorted.map((assignment, idx) => (
            <AssignmentCard key={assignment.id} assignment={assignment} index={idx} />
          ))}
        </div>
      )}
    </div>
  );
}
