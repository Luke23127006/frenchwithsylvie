import Image from "next/image";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  size?: number;
  className?: string;
  priority?: boolean;
}

export function BrandLogo({ size = 36, className, priority = false }: BrandLogoProps) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 overflow-hidden rounded-full border border-border/80 bg-[oklch(0.985_0.011_88)] shadow-xs",
        className
      )}
      style={{ width: size, height: size }}
    >
      <Image
        src="/logo.jpg"
        alt="French with Sylvie"
        width={size}
        height={size}
        priority={priority}
        className="h-full w-full scale-110 object-cover"
      />
    </span>
  );
}
