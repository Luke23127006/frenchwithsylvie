import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";

export default function TeacherDashboardSkeleton() {
  return (
    <div className="space-y-5 animate-in fade-in">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-9 w-44" />
        <Skeleton className="h-9 w-36 rounded-lg" />
      </div>

      <Card className="overflow-hidden py-0">
        <div className="space-y-3 border-b p-4">
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-7 w-24 rounded-full" />
            ))}
          </div>
          <div className="flex gap-2.5">
            <Skeleton className="h-9 w-64" />
            <Skeleton className="h-9 w-32" />
          </div>
        </div>
        <div className="space-y-3 p-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </Card>
    </div>
  );
}
