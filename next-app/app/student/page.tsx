import { Suspense } from "react";
import StudentDashboardData from "./StudentDashboardData";
import StudentGridSkeleton from "@/components/student/StudentGridSkeleton";

export const dynamic = "force-dynamic";

export default function StudentDashboardPage() {
  return (
    <div className="container mx-auto max-w-4xl p-4 md:p-8">
      <Suspense fallback={<StudentGridSkeleton />}>
        <StudentDashboardData />
      </Suspense>
    </div>
  );
}
