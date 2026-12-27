"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { CaretDown, Key } from "@phosphor-icons/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ChangePasswordModal from "@/components/ChangePasswordModal";

interface HeaderAccountMenuProps {
  fullName: string;
  role: string;
}

export function HeaderAccountMenu({ fullName, role }: HeaderAccountMenuProps) {
  const pathname = usePathname();
  const [passwordOpen, setPasswordOpen] = useState(false);

  const initial = (fullName || "U").trim().charAt(0).toUpperCase();
  const isOnboarding = pathname === "/onboarding";

  return (
    <>
      {isOnboarding && <ChangePasswordModal />}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-muted/40 py-1 pl-1 pr-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              {initial}
            </span>
            <span className="hidden max-w-[140px] truncate md:inline">{fullName}</span>
            <CaretDown className="h-3.5 w-3.5 text-muted-foreground" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-0.5">
              <p className="truncate text-sm font-semibold text-foreground">{fullName}</p>
              <p className="text-xs capitalize text-muted-foreground">{role}</p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => setPasswordOpen(true)}
            className="cursor-pointer gap-2"
          >
            <Key className="h-4 w-4 text-muted-foreground" weight="duotone" />
            Change Password
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {!isOnboarding && (
        <ChangePasswordModal
          open={passwordOpen}
          onOpenChange={setPasswordOpen}
          hideTrigger
        />
      )}
    </>
  );
}
