"use client";

import * as React from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export interface SlidingPillItem<T extends string> {
  key: T;
  label: string;
  count?: number;
  icon?: React.ReactNode;
  urgent?: boolean;
}

interface SlidingPillsProps<T extends string> {
  items: SlidingPillItem<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  size?: "sm" | "md";
  fullWidth?: boolean;
  className?: string;
}

export function SlidingPills<T extends string>({
  items,
  value,
  onChange,
  layoutId,
  size = "md",
  fullWidth = false,
  className,
}: SlidingPillsProps<T>) {
  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex flex-wrap items-center gap-1 rounded-full border border-border bg-muted/75 p-1",
        fullWidth && "grid w-full grid-cols-2 rounded-xl",
        className
      )}
    >
      {items.map((item) => {
        const isActive = item.key === value;
        const isUrgentInactive = Boolean(item.urgent) && !isActive;

        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.key)}
            className={cn(
              "relative inline-flex cursor-pointer items-center justify-center gap-1.5 font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              fullWidth ? "rounded-lg py-2 text-sm" : "rounded-full",
              !fullWidth && (size === "sm" ? "px-3 py-1 text-xs" : "px-3 py-1.5 text-xs"),
              isActive
                ? "text-primary-foreground"
                : isUrgentInactive
                  ? "text-brand-coral-ink hover:text-brand-coral-ink"
                  : "text-muted-foreground hover:text-foreground"
            )}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 480, damping: 34 }}
                className={cn(
                  "absolute inset-0 z-0 bg-primary shadow-xs",
                  fullWidth ? "rounded-lg" : "rounded-full"
                )}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {item.icon}
              <span>{item.label}</span>
              {item.count !== undefined && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none tabular-nums",
                    isActive
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : isUrgentInactive
                        ? "bg-brand-coral text-white"
                        : "bg-card/80 text-foreground"
                  )}
                >
                  {item.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
