"use client";

import { usePathname } from "next/navigation";
import { AdminSidebar } from "./sidebar";
import { AccountSwitcher } from "./account-switcher";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
export function AdminShell({
  children,
  accounts,
}: {
  children: React.ReactNode;
  accounts: { id: string; email: string; name: string }[];
}) {
  const path = usePathname();
  if (path === "/admin/login") {
    return <>{children}</>;
  }
  return (
    <div className="flex min-h-screen bg-background">
      <AdminSidebar accounts={accounts} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="navy-surface space-y-3 px-4 py-3 text-white shadow-md md:hidden">
          <div className="flex items-center justify-between gap-3">
            <p className="font-display text-sm font-extrabold tracking-wide text-white">SMA Admin</p>
            <ThemeToggle tone="onDark" />
            <SignOutButton redirectTo="/admin/login" className="border-white/25 text-white hover:bg-white/10" />
          </div>
          <AccountSwitcher accounts={accounts} />
        </div>
        <div className="flex-1 animate-rise p-4 md:p-8 lg:p-10">{children}</div>
      </div>
    </div>
  );
}
