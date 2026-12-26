"use client";

import { useState } from "react";
import { Search } from "lucide-react";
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
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search students..."
          className="pl-8"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>
      <ScrollArea className={`${heightClass} border rounded-md p-4`}>
        {filteredStudents.length > 0 ? (
          <div className="space-y-4">
            {filteredStudents.map((student) => (
              <div key={student.id} className="flex items-center space-x-2">
                <Checkbox
                  id={`${idPrefix}-${student.id}`}
                  checked={selectedIds.includes(student.id)}
                  onCheckedChange={() => toggleStudent(student.id)}
                />
                <label
                  htmlFor={`${idPrefix}-${student.id}`}
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                >
                  {student.full_name}{" "}
                  <span className="text-muted-foreground font-normal">(@{student.username})</span>
                </label>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center text-sm text-muted-foreground mt-8">No students found.</div>
        )}
      </ScrollArea>
      {footer ?? (
        <div className="text-sm text-muted-foreground text-right">{selectedIds.length} selected</div>
      )}
    </div>
  );
}
