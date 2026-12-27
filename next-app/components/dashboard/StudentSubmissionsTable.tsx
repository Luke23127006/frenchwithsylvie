"use client";

import { useState, useMemo } from "react";
import { format } from "date-fns";
import Link from "next/link";
import { MagnifyingGlass } from "@phosphor-icons/react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import type { SubmissionStatus } from "@/lib/submission-review";

interface TableRowData {
  id: string;
  assignment_id: string;
  title: string;
  submitted_at: string | null;
  status: SubmissionStatus;
  grade: number | null;
  isMissing: boolean;
  timestamp: number;
}

interface StudentSubmissionsTableProps {
  data: TableRowData[];
}

export default function StudentSubmissionsTable({ data }: StudentSubmissionsTableProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("date_desc");

  const processedData = useMemo(() => {
    const filtered = data.filter((item) => {
      if (search && !item.title.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      if (statusFilter !== "all" && item.status !== statusFilter) {
        return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (sortBy === "date_desc") return b.timestamp - a.timestamp;
      if (sortBy === "date_asc") return a.timestamp - b.timestamp;
      if (sortBy === "grade_desc") {
        const gradeA = a.grade !== null ? a.grade : -1;
        const gradeB = b.grade !== null ? b.grade : -1;
        return gradeB - gradeA;
      }
      if (sortBy === "grade_asc") {
        const gradeA = a.grade !== null ? a.grade : -1;
        const gradeB = b.grade !== null ? b.grade : -1;
        return gradeA - gradeB;
      }
      return 0;
    });

    return filtered;
  }, [data, search, statusFilter, sortBy]);

  return (
    <div className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs print:border-border print:shadow-none">
      <div className="border-b p-6 print:p-4">
        <h3 className="mb-4 font-heading text-lg font-semibold">Submission History</h3>

        <div className="flex flex-col gap-3 print:hidden sm:flex-row">
          <div className="relative max-w-sm flex-1">
            <MagnifyingGlass className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search assignments..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent position="popper" side="bottom" sideOffset={4}>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="graded">Graded</SelectItem>
              <SelectItem value="reviewed">Reviewed</SelectItem>
              <SelectItem value="pending">Pending Review</SelectItem>
              <SelectItem value="missing">Missing</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Sort By" />
            </SelectTrigger>
            <SelectContent position="popper" side="bottom" sideOffset={4}>
              <SelectItem value="date_desc">Newest First</SelectItem>
              <SelectItem value="date_asc">Oldest First</SelectItem>
              <SelectItem value="grade_desc">Highest Grade</SelectItem>
              <SelectItem value="grade_asc">Lowest Grade</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            <TableHead>Assignment</TableHead>
            <TableHead>Submitted On</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Grade</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {processedData.map((row) => (
            <TableRow
              key={row.id}
              className={row.isMissing ? "bg-destructive/5" : ""}
            >
              <TableCell
                className={`font-medium ${row.isMissing ? "text-destructive" : ""}`}
              >
                {row.title || "Unknown"}
              </TableCell>
              <TableCell className={row.isMissing ? "text-muted-foreground" : ""}>
                {row.submitted_at
                  ? format(new Date(row.submitted_at), "MMM dd, yyyy HH:mm")
                  : "-"}
              </TableCell>
              <TableCell>
                {row.status === "graded" && (
                  <Badge className="bg-success-soft text-success-ink hover:bg-success-soft">
                    Graded
                  </Badge>
                )}
                {row.status === "pending" && (
                  <Badge className="bg-brand-sun-soft text-brand-sun-ink hover:bg-brand-sun-soft">
                    Pending Review
                  </Badge>
                )}
                {row.status === "reviewed" && <Badge variant="outline">Reviewed</Badge>}
                {row.status === "missing" && (
                  <Badge variant="destructive">Missing</Badge>
                )}
              </TableCell>
              <TableCell
                className={`text-right font-medium ${
                  row.isMissing ? "text-muted-foreground" : ""
                }`}
              >
                {row.grade !== null ? `${row.grade}/100` : "-"}
              </TableCell>
              <TableCell className="text-right">
                <Button variant="secondary" size="sm" asChild>
                  <Link href={`/dashboard/assignment/${row.assignment_id}`}>View</Link>
                </Button>
              </TableCell>
            </TableRow>
          ))}
          {processedData.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">
                No assignments match your filters.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
