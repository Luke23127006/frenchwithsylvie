"use client";

import { useState, useTransition, useOptimistic } from "react";
import { EnvelopeSimple } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  updateNotificationPreferences,
  unlinkEmail,
  generateOAuthState,
} from "@/lib/actions/notifications";
import type { NotificationSettingsData } from "@/lib/types";
import toast from "react-hot-toast";

export type { NotificationSettingsData };

interface NotificationSettingsProps {
  initialSettings: NotificationSettingsData | null;
  isTeacher?: boolean;
}

export default function NotificationSettings({
  initialSettings,
  isTeacher,
}: NotificationSettingsProps) {
  const [isPending, startTransition] = useTransition();
  const [confirmUnlinkOpen, setConfirmUnlinkOpen] = useState(false);

  const [optimisticSettings, setOptimisticSettings] = useOptimistic(
    initialSettings || {
      email: null,
      notify_new_assignment: true,
      notify_assignment_graded: true,
      notify_deadline_reminder: true,
      notify_submission_received: true,
    },
    (state, newSettings: Partial<NotificationSettingsData>) => ({
      ...state,
      ...newSettings,
    })
  );

  const handleLinkGoogle = () => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    const redirectUri = `${window.location.origin}/api/auth/google/callback`;

    if (!clientId) {
      toast.error("Google Client ID is missing in environment variables.");
      return;
    }

    startTransition(async () => {
      const stateResult = await generateOAuthState({});
      const stateToken = stateResult.data;

      if (!stateToken) {
        toast.error("Failed to generate secure OAuth state.");
        return;
      }

      const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(
        redirectUri
      )}&response_type=code&scope=email profile&state=${encodeURIComponent(stateToken)}`;

      window.location.href = authUrl;
    });
  };

  const handleToggle = (key: keyof NotificationSettingsData, checked: boolean) => {
    startTransition(async () => {
      setOptimisticSettings({ [key]: checked });

      const result = await updateNotificationPreferences({ [key]: checked });
      if (result.error) {
        toast.error(result.error);
      }
    });
  };

  const confirmUnlink = () => {
    setConfirmUnlinkOpen(false);
    startTransition(async () => {
      setOptimisticSettings({ email: null });

      const result = await unlinkEmail({});
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Email unlinked successfully");
      }
    });
  };

  const hasEmailLinked = !!optimisticSettings.email;

  return (
    <div className="w-full">
      <div className="space-y-4">
        <div className="flex items-center gap-2.5 border-b pb-3">
          <EnvelopeSimple className="h-5 w-5 text-primary" weight="duotone" />
          <div>
            <h4 className="font-semibold leading-none">Email Notifications</h4>
            <p className="mt-1 text-sm text-muted-foreground">Manage your email alerts.</p>
          </div>
        </div>

        {!hasEmailLinked ? (
          <div className="flex flex-col items-center justify-center space-y-3 py-4 text-center">
            <p className="text-sm text-muted-foreground">
              You haven&apos;t linked an email address yet. Connect your Google account to receive important alerts.
            </p>
            <Button onClick={handleLinkGoogle} className="w-full">
              Link with Google
            </Button>
          </div>
        ) : (
          <div className="space-y-4 pt-1">
            <div className="flex items-center justify-between rounded-lg border bg-muted/50 px-3 py-2">
              <span
                className="mr-2 truncate text-sm font-medium text-foreground"
                title={optimisticSettings.email!}
              >
                {optimisticSettings.email}
              </span>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-success-soft px-2 py-0.5 text-xs font-semibold uppercase text-success-ink">
                  Linked
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmUnlinkOpen(true)}
                  disabled={isPending}
                  className="h-6 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  Unlink
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              {isTeacher ? (
                <div className="flex items-center justify-between space-x-2">
                  <Label
                    htmlFor="notify-submissions"
                    className="flex flex-col items-start space-y-1 text-left"
                  >
                    <span>Student Submissions</span>
                    <span className="text-xs font-normal text-muted-foreground">
                      When a student completes an assignment.
                    </span>
                  </Label>
                  <Switch
                    id="notify-submissions"
                    checked={optimisticSettings.notify_submission_received}
                    onCheckedChange={(checked) =>
                      handleToggle("notify_submission_received", checked)
                    }
                    disabled={isPending}
                  />
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between space-x-2">
                    <Label
                      htmlFor="notify-new"
                      className="flex flex-col items-start space-y-1 text-left"
                    >
                      <span>New Assignments</span>
                      <span className="text-xs font-normal text-muted-foreground">
                        When you receive new homework.
                      </span>
                    </Label>
                    <Switch
                      id="notify-new"
                      checked={optimisticSettings.notify_new_assignment}
                      onCheckedChange={(checked) =>
                        handleToggle("notify_new_assignment", checked)
                      }
                      disabled={isPending}
                    />
                  </div>

                  <div className="flex items-center justify-between space-x-2">
                    <Label
                      htmlFor="notify-graded"
                      className="flex flex-col items-start space-y-1 text-left"
                    >
                      <span>Grades &amp; Feedback</span>
                      <span className="text-xs font-normal text-muted-foreground">
                        When your teacher grades your work.
                      </span>
                    </Label>
                    <Switch
                      id="notify-graded"
                      checked={optimisticSettings.notify_assignment_graded}
                      onCheckedChange={(checked) =>
                        handleToggle("notify_assignment_graded", checked)
                      }
                      disabled={isPending}
                    />
                  </div>

                  <div className="flex items-center justify-between space-x-2">
                    <Label
                      htmlFor="notify-deadline"
                      className="flex flex-col items-start space-y-1 text-left text-muted-foreground"
                    >
                      <span>Deadline Reminders</span>
                      <span className="text-xs font-normal text-muted-foreground">
                        Coming soon.
                      </span>
                    </Label>
                    <Switch id="notify-deadline" checked={false} disabled={true} />
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <AlertDialog open={confirmUnlinkOpen} onOpenChange={setConfirmUnlinkOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unlink notification email?</AlertDialogTitle>
            <AlertDialogDescription>
              You will stop receiving email alerts until you link a Google account again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmUnlink}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Unlink Email
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
