import Link from "next/link";
import Image from "next/image";
import { LayoutDashboard, FileText, Search, QrCode, Settings, UserCircle, Trash2, Users } from "lucide-react";
import type { Permission } from "@/lib/team-permissions";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { AccountSwitcher } from "./account-switcher";

export const adminLinks: { href: string; label: string; icon: typeof LayoutDashboard; permission: Permission }[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, permission: "view" },
  { href: "/admin/submissions", label: "Submissions", icon: FileText, permission: "view" },
  { href: "/admin/status", label: "Track status", icon: Search, permission: "view" },
  { href: "/admin/qr", label: "QR Codes", icon: QrCode, permission: "view" },
  { href: "/admin/deleted", label: "Deleted", icon: Trash2, permission: "delete" },
  { href: "/admin/team", label: "Team", icon: Users, permission: "team" },
  { href: "/admin/settings", label: "Settings", icon: Settings, permission: "settings" },
  { href: "/admin/profile", label: "My profile", icon: UserCircle, permission: "view" },
];

export type AdminMe = { name: string; role: string; isOwner: boolean; permissions: Permission[] };

export function linksFor(me: AdminMe) {
  return adminLinks.filter((link) => me.isOwner || me.permissions.includes(link.permission));
}

export function AdminSidebar({
  accounts,
  me,
}: {
  accounts: { id: string; email: string; name: string }[];
  me: AdminMe;
}) {
  return (
    <aside className="navy-surface sticky top-0 hidden h-screen w-60 shrink-0 flex-col text-white shadow-[8px_0_30px_-20px_rgba(11,27,51,0.8)] md:flex">
      <div className="flex items-center gap-3 border-b border-white/10 p-5">
        <Image src="/sma-emblem.png" alt="SMA" width={56} height={56} className="h-14 w-14 object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.35)]" />
        <div>
          <p className="font-display font-extrabold tracking-wide text-white">SMA Admin</p>
          <p className="max-w-[9.5rem] truncate text-xs font-medium text-sma-gold-light/90">{me.name}</p>
          <p className="text-[10px] uppercase tracking-[0.14em] text-white/55">{me.role}</p>
        </div>
      </div>
      <div className="px-4 pt-4"><ThemeToggle tone="onDark" /></div>
      {me.isOwner && <AccountSwitcher accounts={accounts} />}
      <nav className="stagger flex-1 space-y-1 p-3">
        {linksFor(me).map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/80 hover:translate-x-0.5 hover:bg-white/10 hover:text-white"
          >
            <l.icon className="h-4 w-4 text-sma-gold-light transition-transform duration-200 group-hover:scale-110" />
            {l.label}
          </Link>
        ))}
      </nav>
      <div className="border-t border-white/10 px-3 pb-5 pt-4">
        <SignOutButton redirectTo="/admin/login" className="border-white/25 text-white hover:bg-white/10" />
      </div>
    </aside>
  );
}
