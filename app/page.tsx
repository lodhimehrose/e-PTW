import Link from "next/link";
import { SiteShell } from "@/components/site-shell";
import { HardHat, Siren, ArrowRight, ShieldCheck } from "lucide-react";

const permits = [
  {
    href: "/ptw/standard",
    title: "Standard PTW",
    ref: "Form-07",
    desc: "Planned work. Submit at least 3 working days before the job starts. The contractor gate pass is created from this form.",
    icon: HardHat,
  },
  {
    href: "/ptw/emergency",
    title: "Emergency breakdown PTW",
    ref: "Form-07A",
    desc: "Unplanned breakdowns that cannot wait for the standard notice period. The emergency gate pass is created from this form.",
    icon: Siren,
  },
];

export default function HomePage() {
  return (
    <SiteShell>
      <section className="relative overflow-hidden rounded-3xl bg-card shadow-md ring-1 ring-border">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sma-gold/10 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-sma-navy/10 blur-3xl" />
        <div aria-hidden className="gold-rule absolute inset-x-0 top-0 h-1 animate-shimmer" />
        <div className="stagger relative grid gap-8 p-6 sm:p-10 md:grid-cols-[1.4fr_0.8fr] md:items-center">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-sma-gold">
              <span className="h-px w-8 bg-sma-gold" />
              Health, Safety & Environment
            </p>
            <h1 className="mt-4 bg-gradient-to-br from-sma-navy-deep via-sma-navy to-sma-navy-soft bg-clip-text text-4xl font-extrabold tracking-tight text-transparent dark:from-white dark:via-white dark:to-sma-gold-light sm:text-5xl">
              SMA e-Permit Portal
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">
              Choose a permit, complete the company and worker details, and sign. EHS receives the application at ehs@sma.ac.ae.
            </p>
            <div className="mt-7 flex flex-wrap gap-3 text-sm">
              <Link href="/portal/signup" className="rounded-full bg-gradient-to-b from-sma-navy-soft to-sma-navy px-5 py-2.5 font-semibold text-white shadow-navy ring-1 ring-inset ring-white/10 hover:-translate-y-0.5 hover:shadow-lg">
                Create an account
              </Link>
              <Link href="/portal" className="rounded-full border border-border bg-card px-5 py-2.5 font-semibold text-foreground shadow-sm hover:-translate-y-0.5 hover:border-sma-gold/60 hover:shadow">
                My portal
              </Link>
            </div>
          </div>
          <ol className="relative space-y-4 rounded-2xl border border-border/70 bg-muted/70 p-6 text-sm font-medium text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] backdrop-blur">
            {["Open the Permit card", "Choose standard or emergency", "Your gate pass is created with the permit"].map((step, i) => (
              <li key={step} className="group flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-sma-navy-soft to-sma-navy text-xs font-bold text-sma-gold-light shadow-navy ring-2 ring-card transition-transform duration-300 group-hover:scale-110">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="permit" className="mt-8 animate-rise rounded-3xl bg-card p-6 shadow-md ring-1 ring-border [animation-delay:150ms] sm:p-8">
        <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-sma-gold">
          <span className="h-px w-8 bg-sma-gold" />
          Permit
        </p>
        <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Choose the permit for this job</h2>
        <div className="stagger mt-6 grid gap-5 md:grid-cols-2">
          {permits.map((permit) => (
            <Link
              key={permit.href}
              href={permit.href}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-sma-gold/50 hover:shadow-lg"
            >
              <span aria-hidden className="gold-rule absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100" />
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-sma-navy-soft to-sma-navy-deep text-sma-gold-light shadow-navy ring-1 ring-inset ring-white/10 transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105">
                <permit.icon className="h-5 w-5" />
              </span>
              <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-sma-gold">{permit.ref}</p>
              <h3 className="mt-1 text-xl font-bold tracking-tight text-foreground">{permit.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">{permit.desc}</p>
              <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-sma-navy transition-colors group-hover:text-sma-gold dark:text-foreground">
                Open form
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <p className="mt-10 flex animate-fade-in items-center justify-center gap-2 text-center text-xs font-medium tracking-wide text-muted-foreground [animation-delay:400ms]">
        <ShieldCheck className="h-4 w-4 text-sma-gold" />
        Sharjah Maritime Academy · Khorfakkan
      </p>
    </SiteShell>
  );
}
