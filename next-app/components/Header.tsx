import { cookies } from "next/headers";
import Link from "next/link";
import { SignOut } from "@phosphor-icons/react/ssr";
import { verifyToken } from "@/lib/auth";
import { logout } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/BrandLogo";
import { HeaderNav } from "@/components/HeaderNav";
import { ThemeToggle } from "@/components/ThemeToggle";
import ChangePasswordModal from "./ChangePasswordModal";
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
  const initial = (fullName || "U").trim().charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-50 border-b bg-card/90 backdrop-blur-md shadow-xs">
      <div className="container mx-auto flex h-16 items-center justify-between gap-3 px-4 md:px-8">
        <div className="flex items-center gap-5 min-w-0">
          <Link
            href={homeHref}
            className="flex items-center gap-2.5 transition-opacity hover:opacity-85 shrink-0"
          >
            <BrandLogo size={34} />
            <span className="font-heading text-lg font-bold tracking-tight text-foreground sm:text-xl">
              French with <span className="text-primary">Sylvie</span>
            </span>
          </Link>
          <HeaderNav role={role} />
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden lg:flex items-center gap-2.5 pr-1">
            <div className="text-right">
              <p className="text-sm font-semibold leading-none text-foreground">{fullName}</p>
              <p className="mt-1 text-xs capitalize text-muted-foreground">{role}</p>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/12 text-xs font-bold text-primary">
              {initial}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            <NotificationFeed
              userId={payload.id as string}
              isTeacher={role === "teacher" || role === "admin"}
              initialSettings={settings}
            />
            <ChangePasswordModal />
            <form action={logout}>
              <Button variant="outline" size="sm" type="submit" className="gap-1.5">
                <SignOut className="h-4 w-4" />
                <span>Logout</span>
              </Button>
            </form>
          </div>
        </div>
      </div>
      <FeatureTourProvider />
    </header>
  );
}
