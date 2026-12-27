import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function StudentSubmissionSkeleton() {
  return (
    <div className="flex min-h-[calc(100vh-65px)] flex-col bg-background animate-in fade-in md:flex-row">
      <div className="relative flex h-[50vh] w-full flex-col overflow-hidden bg-card p-4 md:h-[calc(100vh-65px)] md:w-[60%] md:border-r md:p-8">
        <div className="mb-4 flex shrink-0 flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-2">
            <Skeleton className="-ml-2 h-8 w-8 shrink-0 rounded-md" />
            <Skeleton className="h-8 w-64" />
          </div>
        </div>

        <div className="mb-3 mt-2 flex shrink-0 items-center justify-between">
          <Skeleton className="h-5 w-32" />
        </div>

        <div className="relative mb-4 flex min-h-[40vh] flex-1 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted md:min-h-[400px]">
          <Skeleton className="absolute inset-0 h-full w-full rounded-xl" />
        </div>
      </div>

      <div className="h-auto w-full p-4 md:h-full md:w-[40%] md:p-8">
        <div className="mx-auto max-w-md space-y-6">
          <Card className="border-t-4 border-t-border shadow-sm">
            <CardHeader>
              <Skeleton className="mb-2 h-8 w-48" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="mt-1 h-4 w-3/4" />
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Skeleton className="h-40 w-full rounded-xl" />
                <Skeleton className="h-40 w-full rounded-xl" />
              </div>
              <Skeleton className="mt-4 h-14 w-full rounded-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
