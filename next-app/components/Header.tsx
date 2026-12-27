import { cookies } from "next/headers";
import Link from "next/link";
import { SignOut } from "@phosphor-icons/react/ssr";
import { verifyToken } from "@/lib/auth";
import { logout } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/BrandLogo";
import { HeaderNav } from "@/components/HeaderNav";
import { HeaderAccountMenu } from "@/components/HeaderAccountMenu";
import { ThemeToggle } from "@/components/ThemeToggle";
import NotificationFeed from "./NotificationFeed";
import FeatureTourProvider from "./FeatureTourProvider";
import { getNotificationSettings } from "@/lib/actions/notifications";

export default async function Header() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;

  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload) return null;

  const settingsRes = await getNotificationSettings({});
  const settings = settingsRes.data ?? null;

  const fullName = payload.full_name as string;
  const role = payload.role as string;
  const homeHref = role === "student" ? "/student" : "/dashboard";

  return (
    <header className="glass-header sticky top-0 z-50 border-b border-border/80">
      <div className="container mx-auto flex h-16 items-center justify-between gap-3 px-4 md:px-8">
        <div className="flex min-w-0 items-center gap-5">
          <Link
            href={homeHref}
            className="flex shrink-0 items-center gap-2.5 transition-opacity hover:opacity-85"
          >
            <BrandLogo size={34} />
            <span className="font-heading text-lg font-bold tracking-tight text-foreground sm:text-xl">
              French with <span className="text-primary">Sylvie</span>
            </span>
          </Link>
          <HeaderNav role={role} />
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <NotificationFeed
            userId={payload.id as string}
            isTeacher={role === "teacher" || role === "admin"}
            initialSettings={settings}
          />
          <HeaderAccountMenu fullName={fullName} role={role} />
          <form action={logout}>
            <Button
              variant="ghost"
              size="sm"
              type="submit"
              className="gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <SignOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
              <span className="sr-only sm:hidden">Logout</span>
            </Button>
          </form>
        </div>
      </div>
      <FeatureTourProvider />
    </header>
  );
}
