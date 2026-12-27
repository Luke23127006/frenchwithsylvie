import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowRight } from "@phosphor-icons/react/ssr";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AmbientSurface } from "@/components/AmbientSurface";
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
    <main className="relative flex min-h-svh flex-col overflow-hidden">
      <AmbientSurface />

      <div className="absolute right-4 top-4 z-10 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>

      <div className="relative z-10 flex flex-1 items-center justify-center p-6 pb-20">
        <div className="flex w-full max-w-xl flex-col items-center space-y-5 text-center animate-in fade-in slide-in-from-bottom-2 duration-300">
          <BrandLogo size={120} priority className="border-2 shadow-warm-md" />

          <h1 className="font-heading text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            French with Sylvie
          </h1>

          <p className="mx-auto max-w-md text-base leading-relaxed text-muted-foreground">
            Your workspace for French assignments, speaking practice, and teacher feedback.
          </p>

          <div className="pt-2">
            {destination ? (
              <Button
                asChild
                size="lg"
                className="group h-11 rounded-full px-8 text-base shadow-warm-sm"
              >
                <Link href={destination}>
                  {destination === "/student" ? "Open My Assignments" : "Open Dashboard"}
                  <ArrowRight
                    className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    weight="bold"
                  />
                </Link>
              </Button>
            ) : (
              <Button
                asChild
                size="lg"
                className="group h-11 rounded-full px-8 text-base shadow-warm-sm"
              >
                <Link href="/login">
                  Log In
                  <ArrowRight
                    className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    weight="bold"
                  />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
