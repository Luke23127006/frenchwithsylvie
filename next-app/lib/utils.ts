import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getRatingInfo(gradeStr: string | null | undefined) {
  if (!gradeStr) return null;
  const grade = parseInt(gradeStr, 10);
  if (isNaN(grade)) return null;

  if (grade >= 90)
    return {
      label: "Excellent",
      color: "bg-success-soft text-success-ink hover:bg-success-soft",
    };
  if (grade >= 80)
    return {
      label: "Good",
      color: "bg-primary/15 text-primary hover:bg-primary/15",
    };
  if (grade >= 70)
    return {
      label: "Average",
      color: "bg-brand-sun-soft text-brand-sun-ink hover:bg-brand-sun-soft",
    };
  if (grade >= 60)
    return {
      label: "Poor",
      color: "bg-brand-coral-soft text-brand-coral-ink hover:bg-brand-coral-soft",
    };
  return {
    label: "Fail",
    color: "bg-destructive/15 text-destructive hover:bg-destructive/15",
  };
}
