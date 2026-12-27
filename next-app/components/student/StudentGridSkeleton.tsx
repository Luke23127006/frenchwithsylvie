import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";

export default function StudentGridSkeleton() {
  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="p-5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-2 h-8 w-16" />
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="flex h-full flex-col overflow-hidden border">
            <CardHeader className="space-y-3 border-b bg-muted/35 pb-4">
              <Skeleton className="h-6 w-3/4" />
              <div className="flex gap-2">
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-5 w-24 rounded-full" />
              </div>
            </CardHeader>
            <CardContent className="flex flex-grow flex-col items-center justify-center space-y-3 p-6">
              <Skeleton className="h-4 w-40" />
            </CardContent>
            <CardFooter className="mt-auto border-t bg-muted/35 p-4">
              <Skeleton className="h-10 w-full rounded-lg" />
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
