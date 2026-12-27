import { Suspense } from "react";
import Link from "next/link";
import { CaretRight } from "@phosphor-icons/react/ssr";
import StudentDetailedData from "./StudentDetailedData";
import StudentAnalyticsSkeleton from "@/components/dashboard/StudentAnalyticsSkeleton";

export const dynamic = "force-dynamic";

export default async function StudentAnalyticsPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const resolvedParams = await params;
  const studentId = resolvedParams.studentId;

  return (
    <div className="container mx-auto max-w-6xl space-y-6 p-4 print:m-0 print:w-full print:max-w-none print:space-y-4 print:p-0 md:p-8">
      <div className="space-y-2 print:hidden">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-sm text-muted-foreground"
        >
          <Link href="/dashboard" className="transition-colors hover:text-primary">
            Assignments
          </Link>
          <CaretRight className="h-3.5 w-3.5" />
          <Link
            href="/dashboard/analytics"
            className="transition-colors hover:text-primary"
          >
            Class Analytics
          </Link>
          <CaretRight className="h-3.5 w-3.5" />
          <span className="font-medium text-foreground">Student Report</span>
        </nav>
        <div>
          <h1 className="font-heading text-3xl font-bold tracking-tight">
            Student Report
          </h1>
          <p className="text-sm text-muted-foreground">
            Detailed performance analysis and submission history.
          </p>
        </div>
      </div>

      <Suspense fallback={<StudentAnalyticsSkeleton />}>
        <StudentDetailedData studentId={studentId} />
      </Suspense>
    </div>
  );
}
