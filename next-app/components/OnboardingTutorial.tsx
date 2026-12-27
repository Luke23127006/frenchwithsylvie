"use client";

import { useState, useEffect } from "react";
import confetti from "canvas-confetti";
import { CheckCircle, FileText } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import MockAssignmentCard from "./MockAssignmentCard";
import OnboardingChecklist from "./OnboardingChecklist";
import OnboardingSpotlight from "./OnboardingSpotlight";
import { Input } from "@/components/ui/input";
import { updateOnboardingState } from "@/lib/actions/auth";
import { useRouter } from "next/navigation";

export default function OnboardingTutorial() {
  const router = useRouter();
  const [step, setStep] = useState<"VIEW" | "SUBMIT" | "COMPLETED">("VIEW");
  const [passwordStatus, setPasswordStatus] = useState<"completed" | "skipped" | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSpotlight, setShowSpotlight] = useState(true);

  useEffect(() => {
    localStorage.removeItem("password_status");

    const checkStatus = () => {
      const status = localStorage.getItem("password_status");
      if (status === "completed" || status === "skipped") {
        setPasswordStatus(status);
        setShowSpotlight(false);
      } else {
        setShowSpotlight(true);
      }
    };

    window.addEventListener("password_status_changed", checkStatus);
    return () => window.removeEventListener("password_status_changed", checkStatus);
  }, []);

  const handleCardClick = () => {
    if (step === "VIEW") setStep("SUBMIT");
  };

  const handleSubmit = () => {
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setStep("COMPLETED");
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });
      updateOnboardingState({}).catch(console.error);
    }, 500);
  };

  const handleEnterClassroom = () => {
    router.push("/student");
  };

  return (
    <div data-testid="onboarding-tutorial" className="relative">
      <OnboardingSpotlight
        isActive={showSpotlight}
        onNextStep={() => {
          setShowSpotlight(false);
          const status = localStorage.getItem("password_status") as
            | "completed"
            | "skipped"
            | null;
          setPasswordStatus(status || "skipped");
        }}
      />

      {step === "VIEW" && (
        <div className="container relative mx-auto max-w-4xl space-y-8 p-4 md:p-8">
          <div className="mb-6">
            <h1 className="font-heading text-3xl font-bold tracking-tight">
              Student Dashboard
            </h1>
            <p className="text-muted-foreground">View and submit your assignments.</p>
          </div>

          <div className="relative grid gap-6 sm:grid-cols-2">
            <div className="relative">
              <MockAssignmentCard onClick={handleCardClick} />

              <div className="absolute -top-12 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-lg animate-bounce">
                Click here to view your first assignment!
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 border-8 border-transparent border-t-primary" />
              </div>
            </div>
          </div>
        </div>
      )}

      {step === "SUBMIT" && (
        <div
          className="flex min-h-[calc(100vh-64px)] flex-col bg-background md:flex-row"
          data-testid="mock-detail-view"
        >
          <div className="flex h-[50vh] w-full flex-col border-b bg-card p-4 md:h-[calc(100vh-64px)] md:w-[60%] md:border-b-0 md:border-r md:p-8">
            <div className="mb-4 flex items-start justify-between">
              <div className="flex flex-col gap-3">
                <h1 className="font-heading text-2xl font-bold">
                  Mission 0: Getting Started
                </h1>
              </div>
            </div>
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/40 p-8 text-center">
              <FileText
                className="mb-3 h-12 w-12 text-primary/40"
                weight="duotone"
              />
              <h3 className="mb-1 font-heading text-xl font-bold text-foreground">
                Tutorial Document
              </h3>
              <p className="text-sm text-muted-foreground">
                Try uploading any file to get familiar with the process!
              </p>
            </div>
          </div>

          <div className="h-auto w-full p-4 md:h-[calc(100vh-64px)] md:w-[40%] md:overflow-y-auto md:p-8">
            <div className="sticky top-8 mx-auto max-w-md space-y-6">
              <div className="rounded-xl border border-t-4 border-t-primary bg-card p-6 shadow-md">
                <div className="mb-6">
                  <h2 className="font-heading text-2xl font-bold">Submit Your Work</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Please attach your completed assignment file below.
                  </p>
                </div>
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label
                      htmlFor="mockSolutionFile"
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      Your Solution (Any File)
                    </label>
                    <Input
                      id="mockSolutionFile"
                      type="file"
                      disabled={isSubmitting}
                      className="cursor-pointer"
                    />
                  </div>
                  <Button
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className="h-12 w-full rounded-full text-base"
                  >
                    {isSubmitting ? "Processing..." : "Submit"}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {step === "COMPLETED" && (
        <div className="container relative mx-auto mt-12 max-w-2xl px-4 py-12">
          <div className="rounded-2xl border border-success/30 bg-success-soft p-10 text-center shadow-sm">
            <CheckCircle
              className="mx-auto mb-4 h-14 w-14 text-success"
              weight="duotone"
            />
            <h2 className="mb-3 font-heading text-3xl font-bold text-success-ink">
              You&apos;re all set!
            </h2>
            <p className="mb-8 text-base text-muted-foreground">
              You&apos;ve successfully completed the onboarding tutorial.
            </p>
            <Button
              onClick={handleEnterClassroom}
              size="lg"
              className="h-12 rounded-full px-8 text-base"
            >
              Enter Classroom
            </Button>
          </div>
        </div>
      )}

      <OnboardingChecklist
        passwordStatus={passwordStatus}
        assignmentViewed={step === "SUBMIT" || step === "COMPLETED"}
        assignmentSubmitted={step === "COMPLETED"}
      />
    </div>
  );
}
