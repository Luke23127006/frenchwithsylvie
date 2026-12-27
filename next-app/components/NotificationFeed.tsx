"use client";

import { useState, useEffect, useTransition } from "react";
import { ArrowRight, Bell, Check, Circle, GearSix } from "@phosphor-icons/react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import NotificationSettings, { NotificationSettingsData } from "./NotificationSettings";
import { getNotifications, markAsRead, markAllAsRead } from "@/lib/actions/in-app-notifications";
import type { InAppNotification } from "@/lib/types";
import { getBrowserSupabaseClient } from "@/lib/supabase-browser";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";

interface NotificationFeedProps {
  userId: string;
  isTeacher: boolean;
  initialSettings: NotificationSettingsData | null;
}

export default function NotificationFeed({
  userId,
  isTeacher,
  initialSettings,
}: NotificationFeedProps) {
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();
  const [, startTransition] = useTransition();

  useEffect(() => {
    const fetchInitial = async () => {
      try {
        const result = await getNotifications({});
        if (result.data) {
          setNotifications(result.data);
          setUnreadCount(result.data.filter((n) => !n.is_read).length);
        }
      } catch (err) {
        console.error("Failed to fetch initial notifications", err);
      }
    };
    fetchInitial();

    const supabase = getBrowserSupabaseClient();

    const channel = supabase
      .channel(`user_notifications_${userId}`)
      .on("broadcast", { event: "new_notification" }, (payload) => {
        const newNotif = payload.payload as InAppNotification;
        setNotifications((prev) => [newNotif, ...prev].slice(0, 20));
        setUnreadCount((prev) => prev + 1);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const handleMarkAsRead = (notification: InAppNotification) => {
    if (!notification.is_read) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === notification.id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      startTransition(() => {
        markAsRead({ notificationId: notification.id });
      });
    }

    if (notification.action_url) {
      setIsOpen(false);
      router.push(notification.action_url);
    }
  };

  const handleMarkAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);

    startTransition(() => {
      markAllAsRead({});
    });
  };

  return (
    <Popover
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (!open) setShowSettings(false);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Notifications"
          className="joyride-notif-bell relative h-9 w-9 rounded-full border border-border bg-muted/50 text-muted-foreground hover:bg-primary/10 hover:text-primary"
        >
          <Bell className="h-5 w-5" weight="duotone" />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-coral px-1 text-[10px] font-bold text-white shadow-xs ring-2 ring-card">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
          {unreadCount === 0 && !initialSettings?.email && (
            <span className="absolute right-2 top-2 h-2 w-2 animate-pulse rounded-full bg-brand-coral" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[380px] p-0" align="end" sideOffset={8}>
        {showSettings ? (
          <div className="flex h-[400px] flex-col">
            <div className="flex items-center justify-between border-b p-4">
              <h4 className="font-semibold leading-none">Settings</h4>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowSettings(false)}
                className="h-8 px-2 text-xs"
              >
                Back to Feed
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <NotificationSettings initialSettings={initialSettings} isTeacher={isTeacher} />
            </div>
          </div>
        ) : (
          <div className="flex max-h-[500px] flex-col">
            <div className="flex items-center justify-between border-b p-4">
              <div className="flex items-center gap-2">
                <h4 className="font-semibold leading-none">Notifications</h4>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleMarkAllAsRead}
                    className="h-8 w-8 text-muted-foreground"
                    title="Mark all as read"
                  >
                    <Check className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowSettings(true)}
                  className="h-8 w-8 text-muted-foreground"
                  title="Settings"
                >
                  <GearSix className="h-4 w-4" weight="duotone" />
                </Button>
              </div>
            </div>

            <ScrollArea className="max-h-[400px] flex-1 overflow-y-auto">
              {notifications.length > 0 ? (
                <div className="divide-y divide-border">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`flex cursor-pointer items-start gap-3 p-4 transition-colors hover:bg-accent/60 ${
                        !n.is_read ? "bg-primary/5" : ""
                      }`}
                      onClick={() => handleMarkAsRead(n)}
                    >
                      <div className="mt-1.5 shrink-0">
                        {!n.is_read ? (
                          <Circle className="h-2.5 w-2.5 text-primary" weight="fill" />
                        ) : (
                          <div className="h-2.5 w-2.5" />
                        )}
                      </div>
                      <div className="flex-1 space-y-1">
                        <p
                          className={`text-sm ${
                            !n.is_read ? "font-semibold text-foreground" : "text-muted-foreground"
                          }`}
                        >
                          {n.title}
                        </p>
                        <p className="line-clamp-2 text-sm text-muted-foreground">{n.message}</p>
                        <p className="mt-2 text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                        </p>
                      </div>
                      {n.action_url && (
                        <div className="mt-1 shrink-0 text-muted-foreground">
                          <ArrowRight className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-muted-foreground">
                  <Bell className="mx-auto mb-3 h-8 w-8 opacity-30" weight="duotone" />
                  <p className="text-sm">You have no notifications yet.</p>
                </div>
              )}
            </ScrollArea>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
