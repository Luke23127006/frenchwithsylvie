"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

const emptySubscribe = () => () => {};

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title="Toggle theme (D)"
      className="h-9 w-9 rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
    >
      {isDark ? (
        <Sun className="h-5 w-5 text-brand-sun" weight="duotone" />
      ) : (
        <Moon className="h-5 w-5" weight="duotone" />
      )}
    </Button>
  );
}
