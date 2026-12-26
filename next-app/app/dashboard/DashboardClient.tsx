"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AssigneePicker } from "@/components/dashboard/AssigneePicker";
import { CreateAssignmentForm } from "@/components/dashboard/CreateAssignmentForm";
import { AssignmentsTable } from "@/components/dashboard/AssignmentsTable";
import type { StudentSummary, TeacherAssignmentSummary, TrashedAssignmentSummary } from "@/lib/types";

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

  const handleSelectAll = () => {
    if (selectedStudents.length === students.length) {
      setSelectedStudents([]);
    } else {
      setSelectedStudents(students.map((s) => s.id));
    }
  };

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_350px]">
      <CreateAssignmentForm
        selectedStudents={selectedStudents}
        onCreated={() => setSelectedStudents([])}
      />

      <Card className="md:col-span-1">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Assign Students</CardTitle>
            <Button variant="ghost" size="sm" onClick={handleSelectAll}>
              {selectedStudents.length === students.length ? "Deselect All" : "Select All"}
            </Button>
          </div>
          <CardDescription>Select who should receive this assignment.</CardDescription>
        </CardHeader>
        <CardContent>
          <AssigneePicker
            students={students}
            selectedIds={selectedStudents}
            onChange={setSelectedStudents}
            idPrefix="student"
            heightClass="h-[200px]"
          />
        </CardContent>
      </Card>

      <AssignmentsTable assignments={assignments} trashedAssignments={trashedAssignments} />
    </div>
  );
}
