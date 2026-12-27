"use client";

import * as React from "react";
import { MotionConfig } from "motion/react";

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ type: "spring", stiffness: 440, damping: 34 }}
    >
      {children}
    </MotionConfig>
  );
}
