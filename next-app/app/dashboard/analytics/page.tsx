import { Suspense } from "react";
import Link from "next/link";
import { CaretRight } from "@phosphor-icons/react/ssr";
import AnalyticsData from "./AnalyticsData";
import AnalyticsSkeleton from "@/components/dashboard/AnalyticsSkeleton";

export const dynamic = "force-dynamic";

export default function AnalyticsPage() {
  return (
    <div className="container mx-auto max-w-6xl space-y-6 p-4 md:p-8">
      <div className="space-y-2">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-sm text-muted-foreground"
        >
          <Link href="/dashboard" className="transition-colors hover:text-primary">
            Assignments
          </Link>
          <CaretRight className="h-3.5 w-3.5" />
          <span className="font-medium text-foreground">Class Analytics</span>
        </nav>
        <div>
          <h1 className="font-heading text-3xl font-bold tracking-tight">
            Class Analytics
          </h1>
          <p className="text-sm text-muted-foreground">
            Monitor student performance and completion rates.
          </p>
        </div>
      </div>

      <Suspense fallback={<AnalyticsSkeleton />}>
        <AnalyticsData />
      </Suspense>
    </div>
  );
}
