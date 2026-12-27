import { getClassOverviewData } from "@/lib/queries/analytics";
import { redirect } from "next/navigation";
import Link from "next/link";
import { CheckCircle, GraduationCap, Users } from "@phosphor-icons/react/ssr";
import { getAverageGrade } from "@/lib/analytics";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";

export default async function AnalyticsData() {
  const result = await getClassOverviewData({});

  if (result.authError) {
    redirect("/login");
  }

  if (result.error) {
    return (
      <div className="p-8 text-center text-destructive">
        <h2 className="mb-2 font-heading text-2xl font-bold">
          Error Loading Dashboard
        </h2>
        <p>{result.error}</p>
      </div>
    );
  }

  const overviewData = result.data || [];
  const classAvg = getAverageGrade(overviewData.map((row) => row.average_grade));
  const avgCompletion = (
    overviewData.reduce((acc, row) => acc + row.completion_rate, 0) /
    (overviewData.length || 1)
  ).toFixed(1);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="flex items-center justify-between rounded-xl border bg-card p-5 text-card-foreground shadow-xs">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Total Students
            </h3>
            <p className="mt-1.5 font-heading text-3xl font-bold">{overviewData.length}</p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Users className="h-6 w-6" weight="duotone" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border bg-card p-5 text-card-foreground shadow-xs">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Class Average
            </h3>
            <p className="mt-1.5 font-heading text-3xl font-bold text-primary">
              {classAvg !== null ? classAvg.toFixed(2) : "N/A"}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-sun-soft text-brand-sun-ink">
            <GraduationCap className="h-6 w-6" weight="duotone" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border bg-card p-5 text-card-foreground shadow-xs">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Completion Rate Avg
            </h3>
            <p className="mt-1.5 font-heading text-3xl font-bold text-success-ink">
              {avgCompletion}%
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-success-soft text-success-ink">
            <CheckCircle className="h-6 w-6" weight="duotone" />
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead>Student Name</TableHead>
              <TableHead>Assigned</TableHead>
              <TableHead>Submitted</TableHead>
              <TableHead>Completion Rate</TableHead>
              <TableHead>Average Grade</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {overviewData.map((student) => (
              <TableRow key={student.student_id}>
                <TableCell className="font-medium">{student.student_name}</TableCell>
                <TableCell>{student.total_assigned}</TableCell>
                <TableCell>{student.total_submitted}</TableCell>
                <TableCell>
                  {student.completion_rate
                    ? Number(student.completion_rate).toFixed(1)
                    : 0}
                  %
                </TableCell>
                <TableCell>
                  {student.average_grade !== null
                    ? student.average_grade.toFixed(2)
                    : "N/A"}
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="secondary" size="sm" asChild>
                    <Link href={`/dashboard/analytics/${student.student_id}`}>
                      View Report
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {overviewData.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  No students found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
