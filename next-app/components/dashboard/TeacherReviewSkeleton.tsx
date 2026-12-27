import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function TeacherReviewSkeleton() {
  return (
    <div className="container mx-auto max-w-[1600px] space-y-5 px-4 py-5 animate-in fade-in md:px-6">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="h-8 w-64" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-28 rounded-lg" />
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
      </div>

      {/* Horizontal Student Strip Skeleton */}
      <div className="flex items-center gap-2.5 rounded-xl border bg-card px-4 py-3">
        <Skeleton className="h-5 w-24" />
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-8 w-36 rounded-full" />
        ))}
      </div>

      {/* Wide 8/4 Split Skeleton */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="h-[640px] lg:col-span-8">
          <CardContent className="flex h-full flex-col items-center justify-center p-6">
            <Skeleton className="mb-4 h-14 w-14 rounded-xl" />
            <Skeleton className="h-4 w-48" />
          </CardContent>
        </Card>

        <Card className="h-[480px] lg:col-span-4">
          <CardHeader className="border-b pb-3">
            <Skeleton className="h-6 w-28" />
          </CardHeader>
          <CardContent className="space-y-4 p-5">
            <Skeleton className="h-10 w-28" />
            <Skeleton className="h-40 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
