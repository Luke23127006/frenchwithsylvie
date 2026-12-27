"use client";

import { useState } from "react";
import { Plus } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CreateAssignmentForm } from "@/components/dashboard/CreateAssignmentForm";
import {
  AssignmentsTable,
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

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground">
          Assignments
        </h1>
        <Button onClick={() => setIsCreateOpen(true)} className="gap-1.5 shadow-xs">
          <Plus className="h-4 w-4" weight="bold" />
          New Assignment
        </Button>
      </div>

      <AssignmentsTable
        assignments={assignments}
        trashedAssignments={trashedAssignments}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
      />

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">New Assignment</DialogTitle>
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
