"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { AdminSidebar, linksFor, type AdminMe } from "./sidebar";
import { AccountSwitcher } from "./account-switcher";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
export function AdminShell({
  children,
  accounts,
  me,
}: {
  children: React.ReactNode;
  accounts: { id: string; email: string; name: string }[];
  me: AdminMe;
}) {
  const path = usePathname();
  if (path === "/admin/login") {
    return <>{children}</>;
  }
  return (
    <div className="flex min-h-screen bg-background">
      <AdminSidebar accounts={accounts} me={me} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="navy-surface space-y-3 px-4 py-3 text-white shadow-md md:hidden">
          <div className="flex items-center justify-between gap-3">
            <p className="font-display text-sm font-extrabold tracking-wide text-white">SMA Admin</p>
            <ThemeToggle tone="onDark" />
            <SignOutButton redirectTo="/admin/login" className="border-white/25 text-white hover:bg-white/10" />
          </div>
          {me.isOwner && <AccountSwitcher accounts={accounts} />}
          <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 text-xs">
            {linksFor(me).map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold ${
                  path === l.href ? "bg-sma-gold text-sma-navy-deep" : "bg-white/10 text-white/85"
                }`}
              >
                <l.icon className="h-3.5 w-3.5" />
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex-1 animate-rise p-4 md:p-8 lg:p-10">{children}</div>
      </div>
    </div>
  );
}
