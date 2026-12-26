"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

interface OnboardingSpotlightProps {
  isActive: boolean;
  onNextStep: () => void;
}

function subscribeLayout(callback: () => void) {
  window.addEventListener("resize", callback);
  window.addEventListener("scroll", callback, true);
  return () => {
    window.removeEventListener("resize", callback);
    window.removeEventListener("scroll", callback, true);
  };
}

function getTargetRectKey(): string {
  const element = document.getElementById("change-password-btn");
  if (!element) return "";
  const rect = element.getBoundingClientRect();
  return `${rect.bottom + 16}:${rect.left}`;
}

function getServerRectKey(): string {
  return "";
}

export default function OnboardingSpotlight({
  isActive,
  onNextStep,
}: OnboardingSpotlightProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const rectKey = useSyncExternalStore(subscribeLayout, getTargetRectKey, getServerRectKey);

  useEffect(() => {
    if (!isActive || isUpdating) return;

    const element = document.getElementById("change-password-btn");
    if (!element) return;

    const originalZIndex = element.style.zIndex;
    const originalPosition = element.style.position;
    const originalPointerEvents = element.style.pointerEvents;

    element.style.zIndex = "61";
    element.style.position = "relative";
    element.style.pointerEvents = "auto";

    return () => {
      element.style.zIndex = originalZIndex;
      element.style.position = originalPosition;
      element.style.pointerEvents = originalPointerEvents;
    };
  }, [isActive, isUpdating]);

  if (!isActive || isUpdating) return null;

  const [topStr, leftStr] = rectKey ? rectKey.split(":") : ["0", "0"];
  const hasTarget = rectKey.length > 0;

  return (
    <>
      <div
        data-testid="spotlight-backdrop"
        className="fixed inset-0 bg-black/70 z-[60]"
      />

      {hasTarget && (
        <div
          data-testid="spotlight-tooltip"
          className="fixed z-[61] bg-white rounded-lg shadow-lg p-4 w-72 flex flex-col gap-3"
          style={{
            top: `${topStr}px`,
            left: `min(${leftStr}px, calc(100vw - 300px))`,
          }}
        >
          <div className="absolute -top-2 left-4 w-4 h-4 bg-white rotate-45" />
          <p className="text-sm text-gray-700 font-medium relative z-10">
            Secure your account! Please update your default password.
          </p>
          <div className="flex gap-2 justify-end relative z-10">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                localStorage.setItem("password_status", "skipped");
                onNextStep();
              }}
            >
              I&apos;ll change later
            </Button>
            <Button
              size="sm"
              onClick={() => {
                const element = document.getElementById("change-password-btn");
                element?.click();
                setIsUpdating(true);
              }}
            >
              Update Now
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
