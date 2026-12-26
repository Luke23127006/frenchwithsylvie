"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import { Joyride, EventData, STATUS, Step } from "react-joyride";
import { getSeenFeatures, markFeatureAsSeen } from "@/lib/actions/features";

function subscribeViewport(callback: () => void) {
  window.addEventListener("resize", callback);
  return () => window.removeEventListener("resize", callback);
}

function getIsDesktopSnapshot() {
  return window.innerWidth >= 768;
}

function getServerSnapshot() {
  return false;
}

export default function FeatureTourProvider() {
  const [run, setRun] = useState(false);
  const [steps, setSteps] = useState<Step[]>([]);
  const isDesktop = useSyncExternalStore(subscribeViewport, getIsDesktopSnapshot, getServerSnapshot);

  useEffect(() => {
    if (!isDesktop) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = true;

    const fetchFeatures = async () => {
      try {
        const result = await getSeenFeatures({});
        if (!active) return;
        const seenFeatures = result.data || [];

        if (!seenFeatures.includes("notif_center_v1")) {
          setSteps([
            {
              target: ".joyride-notif-bell",
              content: "New: Notification Center! Click the gear icon to customize your email notifications.",
              skipBeacon: true,
              placement: "bottom-end",
              hideOverlay: true,
            },
          ]);
          timer = setTimeout(() => setRun(true), 500);
        }
      } catch (error) {
        console.error("Failed to check feature tours:", error);
      }
    };

    fetchFeatures();

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [isDesktop]);

  const handleJoyrideCallback = async (data: EventData) => {
    const { status } = data;
    const finishedStatuses: string[] = [STATUS.FINISHED, STATUS.SKIPPED];

    if (finishedStatuses.includes(status)) {
      setRun(false);
      try {
        await markFeatureAsSeen({ featureKey: "notif_center_v1" });
      } catch (error) {
        console.error("Failed to mark feature as seen:", error);
      }
    }
  };

  if (!isDesktop) return null;

  return (
    <Joyride
      onEvent={handleJoyrideCallback}
      continuous={false}
      run={run}
      steps={steps}
      scrollToFirstStep={false}
      locale={{
        last: "Got it",
      }}
      options={{
        primaryColor: "oklch(0.65 0.14 230)",
        backgroundColor: "oklch(1 0 0)",
        textColor: "oklch(0.25 0.04 230)",
        arrowColor: "oklch(1 0 0)",
        zIndex: 10000,
        skipScroll: true,
        overlayClickAction: false,
        width: 320,
      }}
      styles={{
        tooltip: {
          borderRadius: "0.625rem",
          border: "1px solid oklch(0.90 0.03 230)",
          padding: "0.75rem",
        },
        tooltipContent: {
          fontSize: "0.875rem",
          padding: "0.25rem 0 0.75rem 0",
          textAlign: "left",
        },
        buttonClose: {
          color: "oklch(0.55 0.04 230)",
          marginTop: "-0.25rem",
          marginRight: "-0.25rem",
          transform: "scale(0.8)",
        },
        buttonPrimary: {
          borderRadius: "calc(0.625rem * 0.8)",
          fontWeight: 500,
          fontSize: "0.75rem",
          padding: "0.4rem 0.75rem",
        },
      }}
    />
  );
}
