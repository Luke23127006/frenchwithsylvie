import { Suspense } from "react";
import TeacherDashboardData from "./TeacherDashboardData";
import TeacherDashboardSkeleton from "@/components/dashboard/TeacherDashboardSkeleton";

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  return (
    <div className="container mx-auto max-w-6xl space-y-6 p-4 md:p-8">
      <Suspense fallback={<TeacherDashboardSkeleton />}>
        <TeacherDashboardData />
      </Suspense>
    </div>
  );
}
