"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenText, ChartLineUp } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

interface HeaderNavProps {
  role: string;
}

export function HeaderNav({ role }: HeaderNavProps) {
  const pathname = usePathname();
  const isTeacher = role === "teacher" || role === "admin";

  if (!isTeacher) {
    const isActive = pathname === "/student" || pathname.startsWith("/assignment");
    return (
      <nav aria-label="Main navigation" className="hidden sm:flex items-center gap-1">
        <Link
          href="/student"
          className={cn(
            "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
            isActive
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:bg-accent hover:text-foreground"
          )}
        >
          <BookOpenText className="h-4 w-4" weight={isActive ? "duotone" : "regular"} />
          My Assignments
        </Link>
      </nav>
    );
  }

  const isAnalytics = pathname.startsWith("/dashboard/analytics");
  const isAssignments = pathname.startsWith("/dashboard") && !isAnalytics;

  return (
    <nav aria-label="Main navigation" className="hidden sm:flex items-center gap-1">
      <Link
        href="/dashboard"
        className={cn(
          "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
          isAssignments
            ? "bg-primary/10 text-primary"
            : "text-muted-foreground hover:bg-accent hover:text-foreground"
        )}
      >
        <BookOpenText className="h-4 w-4" weight={isAssignments ? "duotone" : "regular"} />
        Assignments
      </Link>
      <Link
        href="/dashboard/analytics"
        className={cn(
          "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
          isAnalytics
            ? "bg-primary/10 text-primary"
            : "text-muted-foreground hover:bg-accent hover:text-foreground"
        )}
      >
        <ChartLineUp className="h-4 w-4" weight={isAnalytics ? "duotone" : "regular"} />
        Analytics
      </Link>
    </nav>
  );
}
