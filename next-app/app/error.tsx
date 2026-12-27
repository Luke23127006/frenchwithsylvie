"use client";

import { useEffect } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowCounterClockwise, House, WarningCircle } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/BrandLogo";
import { AmbientSurface } from "@/components/AmbientSurface";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error boundary:", error);
  }, [error]);

  return (
    <div className="relative flex min-h-[calc(100vh-65px)] items-center justify-center overflow-hidden p-6">
      <AmbientSurface />
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="glass-surface relative z-10 w-full max-w-md rounded-2xl border border-border/80 p-8 text-center"
      >
        <div className="mx-auto mb-4 flex items-center justify-center">
          <BrandLogo size={56} />
        </div>
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <WarningCircle className="h-7 w-7" weight="duotone" />
        </div>
        <h1 className="font-heading text-2xl font-bold text-foreground">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          An unexpected error occurred while loading this page. Please try again or return
          home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <Button onClick={reset} className="gap-1.5">
            <ArrowCounterClockwise className="h-4 w-4" />
            Try Again
          </Button>
          <Button variant="outline" asChild className="gap-1.5">
            <Link href="/">
              <House className="h-4 w-4" />
              Go Home
            </Link>
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
