import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function TeacherReviewSkeleton() {
  return (
    <div className="container mx-auto max-w-7xl space-y-6 p-4 animate-in fade-in md:p-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Skeleton className="h-10 w-10 rounded-md" />
          <div>
            <Skeleton className="mb-2 h-8 w-64" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 w-32 rounded-md" />
        </div>
      </div>

      <div className="grid h-auto grid-cols-1 gap-6 md:h-[calc(100vh-140px)] md:grid-cols-12">
        <Card className="flex h-[400px] flex-col md:col-span-3 md:h-full">
          <CardHeader className="shrink-0 border-b pb-3">
            <Skeleton className="mb-2 h-6 w-32" />
            <Skeleton className="h-9 w-full rounded-md" />
          </CardHeader>
          <CardContent className="flex-1 overflow-hidden p-0">
            <div className="space-y-4 p-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="flex h-[800px] flex-col gap-6 md:col-span-9 md:h-full">
          <Card className="flex h-[400px] flex-col bg-muted/35 md:flex-[3]">
            <CardContent className="flex flex-1 flex-col items-center justify-center p-6">
              <Skeleton className="mb-4 h-16 w-16 rounded-md" />
              <Skeleton className="h-4 w-48" />
            </CardContent>
          </Card>

          <Card className="flex h-[400px] flex-col md:flex-[2]">
            <CardHeader className="border-b bg-muted/35 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <Skeleton className="mb-2 h-6 w-48" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <Skeleton className="h-8 w-24 rounded-full" />
              </div>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col items-center justify-center p-6">
              <Skeleton className="mb-4 h-12 w-12 rounded-full" />
              <Skeleton className="h-5 w-64" />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
