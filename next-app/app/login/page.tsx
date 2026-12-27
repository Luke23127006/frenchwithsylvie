"use client";

import { useState, useTransition } from "react";
import { motion } from "motion/react";
import { CircleNotch, Eye, EyeSlash } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AmbientSurface } from "@/components/AmbientSurface";
import { handleLogin } from "@/lib/actions/auth";
import { sanitizeRedirectUrl } from "@/lib/redirect";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isPending, startTransition] = useTransition();

  const onSubmit = (formData: FormData) => {
    startTransition(async () => {
      setError(null);

      const params = new URLSearchParams(window.location.search);
      const redirectUrl = params.get("redirect");
      if (redirectUrl) {
        formData.append("redirectUrl", redirectUrl);
      }

      const username = formData.get("username") as string;
      const password = formData.get("password") as string;
      const redirectUrlStr = redirectUrl || undefined;

      const result = await handleLogin({
        username,
        password,
        redirectUrl: redirectUrlStr,
      });

      if (result?.error) {
        setError(result.error);
      } else {
        window.location.href = sanitizeRedirectUrl(result?.data?.redirectUrl, "/student");
        await new Promise(() => {});
      }
    });
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      <AmbientSurface />

      <div className="absolute right-4 top-4 z-10 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
        className="relative z-10 w-full max-w-sm"
      >
        <Card className="glass-surface w-full border border-border/75 border-t-4 border-t-primary">
          <CardHeader className="space-y-2 pb-2 text-center">
            <div className="mx-auto">
              <BrandLogo size={56} priority />
            </div>
            <CardTitle className="font-heading text-2xl font-bold">Welcome Back</CardTitle>
          </CardHeader>
          <CardContent className="pt-3">
            <form action={onSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  name="username"
                  autoComplete="username"
                  className="bg-card/80"
                  required
                  disabled={isPending}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    className="bg-card/80 pr-10"
                    required
                    disabled={isPending}
                  />
                  <div className="absolute inset-y-0 right-1 flex items-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setShowPassword((prev) => !prev)}
                      disabled={isPending}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="h-7 w-7 text-muted-foreground hover:text-foreground active:scale-100"
                    >
                      {showPassword ? (
                        <EyeSlash className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg bg-destructive/10 p-3 text-center text-sm font-medium text-destructive"
                >
                  {error}
                </div>
              )}

              <Button type="submit" className="mt-1 h-10 w-full text-sm" disabled={isPending}>
                {isPending ? (
                  <>
                    <CircleNotch className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </main>
  );
}
