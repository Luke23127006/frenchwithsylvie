import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowRight, Feather } from "@phosphor-icons/react/ssr";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { verifyToken } from "@/lib/auth";

export default async function Page() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;

  let destination: string | null = null;
  if (token) {
    const payload = await verifyToken(token);
    if (payload) {
      destination = payload.role === "student" ? "/student" : "/dashboard";
    }
  }

  return (
    <main className="relative flex min-h-svh flex-col bg-background french-hero-surface">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>

      <div className="flex flex-1 items-center justify-center p-6 pb-24">
        <div className="flex w-full max-w-2xl flex-col items-center text-center space-y-6">
          <div className="p-2">
            <BrandLogo size={136} priority className="border-2 shadow-lg" />
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-coral-soft px-3.5 py-1 text-xs font-semibold tracking-wide text-brand-coral-ink">
            <Feather className="h-3.5 w-3.5" weight="duotone" />
            Portail de Français
          </span>

          <h1 className="font-heading text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Welcome to French with Sylvie
          </h1>

          <p className="mx-auto max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Your personal portal for mastering the French language. Access your assignments, record your speaking practice, and review teacher feedback all in one place.
          </p>

          <div className="pt-3">
            {destination ? (
              <Button asChild size="lg" className="h-12 rounded-full px-8 text-base shadow-sm">
                <Link href={destination}>
                  {destination === "/student" ? "Go to My Portal" : "Go to Dashboard"}
                  <ArrowRight className="ml-2 h-4 w-4" weight="bold" />
                </Link>
              </Button>
            ) : (
              <Button asChild size="lg" className="h-12 rounded-full px-8 text-base shadow-sm">
                <Link href="/login">
                  Log In to Your Account
                  <ArrowRight className="ml-2 h-4 w-4" weight="bold" />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
