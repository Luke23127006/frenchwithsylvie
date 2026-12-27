import Link from "next/link";
import { Compass, House } from "@phosphor-icons/react/ssr";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/BrandLogo";

export default function NotFound() {
  return (
    <div className="flex min-h-[calc(100vh-65px)] items-center justify-center bg-background french-hero-surface p-6">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-md">
        <div className="mx-auto mb-4 flex items-center justify-center">
          <BrandLogo size={56} />
        </div>
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-sun-soft text-brand-sun-ink">
          <Compass className="h-7 w-7" weight="duotone" />
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          404 · Page Not Found
        </p>
        <h1 className="mt-1 font-heading text-2xl font-bold text-foreground">
          We couldn&apos;t find this page
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The assignment or link you followed may have been moved or removed.
        </p>
        <div className="mt-6 flex justify-center">
          <Button asChild className="gap-1.5 rounded-full px-6">
            <Link href="/">
              <House className="h-4 w-4" weight="duotone" />
              Back to Home
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
