import Link from "next/link";
import { format } from "date-fns";
import { HardHat, Siren } from "lucide-react";
import { PortalFrame } from "@/components/portal-frame";
import { StatusBadge } from "@/components/status-badge";
import { requirePortalUser, submissionTypeLabel } from "@/lib/portal";
import { createServiceClient } from "@/lib/supabase/server";
import { createdAtBounds } from "@/lib/date-range";
import { DateRangeFilter } from "@/components/admin/date-range-filter";

const forms = [
  { href: "/ptw/standard", title: "Standard PTW", ref: "Form-07", icon: HardHat },
  { href: "/ptw/emergency", title: "Emergency breakdown PTW", ref: "Form-07A", icon: Siren },
];

export default async function PortalPage({
  searchParams,
}: {
  searchParams: { from?: string; to?: string; status?: string };
}) {
  const user = await requirePortalUser();
  const supabase = createServiceClient();
  const { start, end } = createdAtBounds(searchParams.from, searchParams.to);
  let query = supabase
    .from("submissions")
    .select("id, ref_no, type, company_name, status, created_at")
    .is("deleted_at", null)
    .or(`owner_id.eq.${user.id},contact_email.ilike.${user.email}`)
    .order("created_at", { ascending: false });
  if (start) query = query.gte("created_at", start);
  if (end) query = query.lte("created_at", end);
  const { data: rows, error } = await query;

  const list = rows ?? [];
  const STATUS_GROUPS: { key: string; label: string; statuses: string[] }[] = [
    { key: "pending", label: "Pending", statuses: ["pending"] },
    { key: "approved", label: "Approved", statuses: ["approved", "approved_with_conditions"] },
    { key: "active", label: "Active", statuses: ["active"] },
    { key: "rejected", label: "Rejected", statuses: ["rejected"] },
    { key: "expired", label: "Expired", statuses: ["expired"] },
    { key: "closed", label: "Closed", statuses: ["closed"] },
    { key: "draft", label: "Draft", statuses: ["draft"] },
  ];
  const activeGroup = STATUS_GROUPS.find((g) => g.key === searchParams.status);
  const shown = activeGroup ? list.filter((row) => activeGroup.statuses.includes(row.status)) : list;
  const statusHref = (key?: string) => {
    const params = new URLSearchParams();
    if (searchParams.from) params.set("from", searchParams.from);
    if (searchParams.to) params.set("to", searchParams.to);
    if (key) params.set("status", key);
    const query = params.toString();
    return query ? `/portal?${query}` : "/portal";
  };
  const chip = (on: boolean) =>
    `inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium shadow-sm hover:-translate-y-px ${
      on
        ? "border-sma-navy bg-sma-navy text-white dark:border-sma-gold dark:bg-sma-gold dark:text-sma-navy-deep"
        : "border-border bg-card text-foreground hover:border-sma-gold/60 hover:bg-accent"
    }`;
  const pending = list.filter((row) => row.status === "pending").length;
  const approved = list.filter((row) =>
    ["approved", "approved_with_conditions", "active"].includes(row.status),
  ).length;

  return (
    <PortalFrame user={user} title="Your submissions">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-card p-4 ring-1 ring-border">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">All</p>
          <p className="mt-1 text-2xl font-bold text-foreground">{list.length}</p>
        </div>
        <div className="rounded-2xl bg-card p-4 ring-1 ring-border">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Waiting</p>
          <p className="mt-1 text-2xl font-bold text-foreground">{pending}</p>
        </div>
        <div className="rounded-2xl bg-card p-4 ring-1 ring-border">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Approved / active</p>
          <p className="mt-1 text-2xl font-bold text-foreground">{approved}</p>
        </div>
      </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
        {forms.map((form) => (
          <Link
            key={form.href}
            href={form.href}
            className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border hover:ring-sma-gold/60"
          >
            <form.icon className="h-5 w-5 text-sma-gold" />
            <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-sma-gold">{form.ref}</p>
            <p className="mt-1 font-semibold text-foreground">{form.title}</p>
          </Link>
        ))}
      </div>

      <section className="mt-8 rounded-3xl bg-card p-6 shadow-sm ring-1 ring-border">
        <h2 className="text-lg font-semibold text-foreground">Track a request</h2>
        <div className="mt-4">
          <DateRangeFilter from={searchParams.from} to={searchParams.to} clearHref="/portal" />
        </div>
        {error && (
          <p className="mt-4 rounded-lg bg-muted px-3 py-2 text-sm text-foreground">
            The portal needs one database update. In Supabase, open SQL Editor and run
            supabase/migrations/003_submitter_portal.sql, then refresh this page.
          </p>
        )}
        {!error && !list.length && (
          <p className="mt-4 text-sm text-muted-foreground">
            No submissions yet. Open a form above while you are signed in, and it will appear here.
          </p>
        )}
        {list.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={statusHref()} className={chip(!activeGroup)}>
              All
              <span className="rounded-full bg-black/10 px-1.5 text-xs font-bold dark:bg-white/15">{list.length}</span>
            </Link>
            {STATUS_GROUPS.map((g) => {
              const n = list.filter((row) => g.statuses.includes(row.status)).length;
              if (!n && activeGroup?.key !== g.key) return null;
              return (
                <Link key={g.key} href={statusHref(g.key)} className={chip(activeGroup?.key === g.key)}>
                  {g.label}
                  <span className="rounded-full bg-black/10 px-1.5 text-xs font-bold dark:bg-white/15">{n}</span>
                </Link>
              );
            })}
          </div>
        )}
        {list.length > 0 && !shown.length && (
          <p className="mt-4 text-sm text-muted-foreground">No submissions with this status.</p>
        )}
        <div className="mt-4 space-y-2">
          {shown.map((row) => (
            <Link
              key={row.id}
              href={`/portal/track/${encodeURIComponent(row.ref_no)}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border px-4 py-3 hover:bg-muted"
            >
              <div>
                <p className="font-medium text-foreground">{row.ref_no}</p>
                <p className="text-xs text-muted-foreground">
                  {submissionTypeLabel(row.type)}
                  {row.company_name ? ` · ${row.company_name}` : ""} ·{" "}
                  {format(new Date(row.created_at), "d MMM yyyy")}
                </p>
              </div>
              <StatusBadge status={row.status} urgent={row.type === "ptw_emergency"} />
            </Link>
          ))}
        </div>
      </section>
    </PortalFrame>
  );
}
