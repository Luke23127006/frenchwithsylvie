import { CheckCircle, Circle } from "@phosphor-icons/react";

interface ChecklistProps {
  passwordStatus: "completed" | "skipped" | null;
  assignmentViewed: boolean;
  assignmentSubmitted: boolean;
}

export default function OnboardingChecklist({
  passwordStatus,
  assignmentViewed,
  assignmentSubmitted,
}: ChecklistProps) {
  return (
    <div className="glass-surface fixed bottom-6 right-6 z-40 w-80 rounded-2xl border border-border/80 p-5 text-card-foreground">
      <h3 className="mb-4 font-heading text-lg font-semibold">Onboarding Progress</h3>
      <ul className="space-y-3 text-sm">
        <li className="flex items-center gap-3">
          {passwordStatus === "completed" ? (
            <CheckCircle className="h-5 w-5 text-success" weight="duotone" />
          ) : (
            <Circle className="h-5 w-5 text-muted-foreground/50" />
          )}
          <span
            className={
              passwordStatus === "completed"
                ? "font-medium text-foreground"
                : "text-muted-foreground"
            }
          >
            {passwordStatus === "skipped"
              ? "Change Password (Skipped)"
              : "Change Password"}
          </span>
        </li>
        <li className="flex items-center gap-3">
          {assignmentViewed ? (
            <CheckCircle
              className="h-5 w-5 text-success"
              weight="duotone"
              data-testid="check-viewed"
            />
          ) : (
            <Circle
              className="h-5 w-5 text-muted-foreground/50"
              data-testid="uncheck-viewed"
            />
          )}
          <span
            className={
              assignmentViewed ? "font-medium text-foreground" : "text-muted-foreground"
            }
          >
            View Assignment
          </span>
        </li>
        <li className="flex items-center gap-3">
          {assignmentSubmitted ? (
            <CheckCircle
              className="h-5 w-5 text-success"
              weight="duotone"
              data-testid="check-submitted"
            />
          ) : (
            <Circle
              className="h-5 w-5 text-muted-foreground/50"
              data-testid="uncheck-submitted"
            />
          )}
          <span
            className={
              assignmentSubmitted
                ? "font-medium text-foreground"
                : "text-muted-foreground"
            }
          >
            Submit Assignment
          </span>
        </li>
      </ul>
    </div>
  );
}
