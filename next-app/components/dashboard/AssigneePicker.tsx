"use client";

import { useState } from "react";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { StudentSummary } from "@/lib/types";

interface AssigneePickerProps {
  students: StudentSummary[];
  selectedIds: string[];
  onChange: (nextIds: string[]) => void;
  idPrefix?: string;
  heightClass?: string;
  footer?: React.ReactNode;
}

export function AssigneePicker({
  students,
  selectedIds,
  onChange,
  idPrefix = "student",
  heightClass = "h-[200px]",
  footer,
}: AssigneePickerProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredStudents = students.filter(
    (s) =>
      s.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleStudent = (studentId: string) => {
    const nextIds = selectedIds.includes(studentId)
      ? selectedIds.filter((id) => id !== studentId)
      : [...selectedIds, studentId];
    onChange(nextIds);
  };

  return (
    <div className="space-y-3">
      <div className="relative">
        <MagnifyingGlass className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search students..."
          className="pl-9"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>
      <ScrollArea className={`${heightClass} rounded-lg border border-border bg-muted/20 p-3.5`}>
        {filteredStudents.length > 0 ? (
          <div className="space-y-3">
            {filteredStudents.map((student) => (
              <div key={student.id} className="flex items-center space-x-2.5">
                <Checkbox
                  id={`${idPrefix}-${student.id}`}
                  checked={selectedIds.includes(student.id)}
                  onCheckedChange={() => toggleStudent(student.id)}
                />
                <label
                  htmlFor={`${idPrefix}-${student.id}`}
                  className="cursor-pointer text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  {student.full_name}{" "}
                  <span className="font-normal text-muted-foreground">
                    (@{student.username})
                  </span>
                </label>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-8 text-center text-sm text-muted-foreground">
            No students found.
          </div>
        )}
      </ScrollArea>
      {footer ?? (
        <div className="text-right text-sm text-muted-foreground">
          {selectedIds.length} selected
        </div>
      )}
    </div>
  );
}
