import Link from "next/link";
import Image from "next/image";
import { ThemeToggle } from "@/components/theme-toggle";
export function SiteShell({
  children,
  title,
  formRef,
}: {
  children: React.ReactNode;
  title?: string;
  formRef?: string;
}) {
  return (
    <div className="min-h-screen bg-background">
      <header className="navy-surface relative text-white shadow-[0_10px_30px_-18px_rgba(11,27,51,0.9)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:gap-4">
          <Link href="/" className="group flex min-w-0 items-center gap-3">
            <Image
              src="/sma-logo.jpg"
              alt="Sharjah Maritime Academy"
              width={56}
              height={56}
              priority
              className="h-12 w-12 shrink-0 rounded-full bg-[#f7f3ea] object-cover shadow-gold ring-2 ring-sma-gold ring-offset-2 ring-offset-sma-navy transition-transform duration-300 group-hover:scale-105"
            />
            <div className="min-w-0">
              <p className="truncate font-display text-[15px] font-bold tracking-wide">Sharjah Maritime Academy</p>
              <p className="truncate text-xs font-medium tracking-wide text-sma-gold-light/90">e-Permit Portal · Khorfakkan</p>
            </div>
          </Link>
          <nav className="flex shrink-0 items-center gap-2 text-sm">
            <Link href="/portal" className="hidden rounded-full px-3.5 py-1.5 font-medium text-white/85 hover:bg-white/10 hover:text-white sm:inline">
              My portal
            </Link>
            <ThemeToggle />
            <Link href="/admin/login" className="rounded-full bg-gradient-to-b from-sma-gold-light to-sma-gold px-3 py-1.5 sm:px-4 font-semibold text-sma-navy-deep shadow-gold ring-1 ring-inset ring-white/30 hover:-translate-y-px hover:brightness-105">
              EHS login
            </Link>
          </nav>
        </div>
        <div className="gold-rule h-[3px] animate-shimmer" />
      </header>
      <main className="mx-auto max-w-5xl animate-rise px-4 py-8 pb-24 sm:py-10">
        {title && (
          <div className="mb-8 border-l-4 border-sma-gold pl-4">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{title}</h1>
            {formRef && <p className="mt-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-sma-gold">Ref {formRef}</p>}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
