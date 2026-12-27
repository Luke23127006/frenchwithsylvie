"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CalendarBlank,
  ChartLineUp,
  CheckCircle,
  Clock,
  Feather,
  Plus,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CreateAssignmentForm } from "@/components/dashboard/CreateAssignmentForm";
import {
  AssignmentsTable,
  getAssignmentState,
  type AssignmentStatusFilter,
} from "@/components/dashboard/AssignmentsTable";
import type {
  StudentSummary,
  TeacherAssignmentSummary,
  TrashedAssignmentSummary,
} from "@/lib/types";

interface DashboardClientProps {
  assignments: TeacherAssignmentSummary[];
  students: StudentSummary[];
  trashedAssignments?: TrashedAssignmentSummary[];
}

export default function DashboardClient({
  assignments,
  students,
  trashedAssignments = [],
}: DashboardClientProps) {
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<AssignmentStatusFilter>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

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

  const toggleKpiFilter = (target: AssignmentStatusFilter) => {
    setStatusFilter((prev) => (prev === target ? "all" : target));
  };

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            Teacher Workspace
          </p>
          <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground">
            Teacher Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Review submissions, schedule upcoming lessons, and track class progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" asChild className="gap-2">
            <Link href="/dashboard/analytics">
              <ChartLineUp className="h-4 w-4 text-primary" weight="duotone" />
              Class Analytics
            </Link>
          </Button>
          <Button onClick={() => setIsCreateOpen(true)} className="gap-1.5 shadow-xs">
            <Plus className="h-4 w-4" weight="bold" />
            New Assignment
          </Button>
        </div>
      </div>

      {/* Interactive KPI Strip */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => toggleKpiFilter("needs_grading")}
          className="text-left"
        >
          <Card
            className={`flex flex-row items-center justify-between gap-3 p-4 transition-all hover:border-brand-coral/50 ${
              statusFilter === "needs_grading"
                ? "ring-2 ring-brand-coral"
                : ""
            }`}
          >
            <div>
              <p className="text-xs font-semibold text-muted-foreground">Needs Grading</p>
              <p className="mt-1 font-heading text-2xl font-bold text-brand-coral-ink">
                {counts.needs_grading}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-coral-soft text-brand-coral-ink">
              <Feather className="h-5 w-5" weight="duotone" />
            </div>
          </Card>
        </button>

        <button
          type="button"
          onClick={() => toggleKpiFilter("waiting")}
          className="text-left"
        >
          <Card
            className={`flex flex-row items-center justify-between gap-3 p-4 transition-all hover:border-primary/50 ${
              statusFilter === "waiting" ? "ring-2 ring-primary" : ""
            }`}
          >
            <div>
              <p className="text-xs font-semibold text-muted-foreground">Waiting</p>
              <p className="mt-1 font-heading text-2xl font-bold text-foreground">
                {counts.waiting}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Clock className="h-5 w-5" weight="duotone" />
            </div>
          </Card>
        </button>

        <button
          type="button"
          onClick={() => toggleKpiFilter("scheduled")}
          className="text-left"
        >
          <Card
            className={`flex flex-row items-center justify-between gap-3 p-4 transition-all hover:border-brand-sun/70 ${
              statusFilter === "scheduled" ? "ring-2 ring-brand-sun" : ""
            }`}
          >
            <div>
              <p className="text-xs font-semibold text-muted-foreground">Scheduled</p>
              <p className="mt-1 font-heading text-2xl font-bold text-foreground">
                {counts.scheduled}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-sun-soft text-brand-sun-ink">
              <CalendarBlank className="h-5 w-5" weight="duotone" />
            </div>
          </Card>
        </button>

        <button
          type="button"
          onClick={() => toggleKpiFilter("completed")}
          className="text-left"
        >
          <Card
            className={`flex flex-row items-center justify-between gap-3 p-4 transition-all hover:border-success/60 ${
              statusFilter === "completed" ? "ring-2 ring-success" : ""
            }`}
          >
            <div>
              <p className="text-xs font-semibold text-muted-foreground">Completed</p>
              <p className="mt-1 font-heading text-2xl font-bold text-success-ink">
                {counts.completed}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success-ink">
              <CheckCircle className="h-5 w-5" weight="duotone" />
            </div>
          </Card>
        </button>
      </div>

      {/* Primary Focus: Assignments Table Above the Fold */}
      <AssignmentsTable
        assignments={assignments}
        trashedAssignments={trashedAssignments}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
      />

      {/* Unified Create Assignment Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">
              Create New Assignment
            </DialogTitle>
            <DialogDescription>
              Upload PDFs, images, or audio materials and assign them to students in one step.
            </DialogDescription>
          </DialogHeader>
          <CreateAssignmentForm
            students={students}
            selectedStudents={selectedStudents}
            onSelectedStudentsChange={setSelectedStudents}
            onCreated={() => {
              setSelectedStudents([]);
              setIsCreateOpen(false);
            }}
            onCancel={() => setIsCreateOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
