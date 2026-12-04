import Link from "next/link";
import Image from "next/image";
import { LayoutDashboard, FileText, Search, QrCode, Settings, UserCircle, Trash2 } from "lucide-react";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { AccountSwitcher } from "./account-switcher";

export const adminLinks = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/submissions", label: "Submissions", icon: FileText },
  { href: "/admin/status", label: "Track status", icon: Search },
  { href: "/admin/qr", label: "QR Codes", icon: QrCode },
  { href: "/admin/deleted", label: "Deleted", icon: Trash2 },
  { href: "/admin/settings", label: "Settings", icon: Settings },
  { href: "/admin/profile", label: "My profile", icon: UserCircle },
];

export function AdminSidebar({
  accounts,
}: {
  accounts: { id: string; email: string; name: string }[];
}) {
  return (
    <aside className="navy-surface sticky top-0 hidden h-screen w-60 shrink-0 flex-col text-white shadow-[8px_0_30px_-20px_rgba(11,27,51,0.8)] md:flex">
      <div className="flex items-center gap-3 border-b border-white/10 p-5">
        <Image src="/sma-logo.jpg" alt="SMA" width={40} height={40} className="h-11 w-11 rounded-full bg-[#f7f3ea] object-cover shadow-gold ring-2 ring-sma-gold ring-offset-2 ring-offset-sma-navy" />
        <div>
          <p className="font-display font-extrabold tracking-wide text-white">SMA Admin</p>
          <p className="text-xs font-medium text-sma-gold-light/90">EHS Officer</p>
        </div>
      </div>
      <div className="px-4 pt-4"><ThemeToggle tone="onDark" /></div>
      <AccountSwitcher accounts={accounts} />
      <nav className="stagger flex-1 space-y-1 p-3">
        {adminLinks.map((l) => (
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
