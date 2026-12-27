import { Suspense } from "react";
import StudentDashboardData from "./StudentDashboardData";
import StudentGridSkeleton from "@/components/student/StudentGridSkeleton";

export const dynamic = "force-dynamic";

export default function StudentDashboardPage() {
  return (
    <div className="container mx-auto max-w-4xl space-y-6 p-4 md:p-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-primary">
          Student Portal
        </p>
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          Student Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          View your lessons, record audio, and track teacher feedback.
        </p>
      </div>

      <Suspense fallback={<StudentGridSkeleton />}>
        <StudentDashboardData />
      </Suspense>
    </div>
  );
}
