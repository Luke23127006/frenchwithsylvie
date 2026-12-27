import { getAssignmentById } from "@/lib/actions/assignments";
import { getStudentSubmission } from "@/lib/actions/submissions";
import StudentPortalClient from "./StudentPortalClient";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { WarningCircle } from "@phosphor-icons/react/ssr";
import { Button } from "@/components/ui/button";

export default async function StudentSubmissionData({ id }: { id: string }) {
  const [result, submissionResult] = await Promise.all([
    getAssignmentById({ id }),
    getStudentSubmission({ assignmentId: id }),
  ]);

  if (result?.error || result?.authError) {
    if (result.authError) {
      redirect("/student");
    }
    return (
      <div className="flex min-h-[calc(100vh-65px)] items-center justify-center bg-background p-4">
        <div className="max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <WarningCircle className="h-9 w-9" weight="duotone" />
          </div>
          <h1 className="mb-2 font-heading text-2xl font-bold text-foreground">
            Access Denied
          </h1>
          <p className="mb-6 text-sm text-muted-foreground">{result.error}</p>
          <Button asChild>
            <Link href="/student">Return to Dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  const assignment = result?.data;
  if (!assignment) {
    notFound();
  }

  const existingSubmission = submissionResult?.data ?? null;

  return (
    <StudentPortalClient
      assignment={assignment}
      existingSubmission={existingSubmission}
    />
  );
}
