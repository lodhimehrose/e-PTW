import Link from "next/link";
import { format } from "date-fns";
import { createServiceClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { DateRangeFilter } from "@/components/admin/date-range-filter";
import { createdAtBounds } from "@/lib/date-range";
import { MoveToTrashButton } from "@/components/admin/trash-buttons";
import { createAuthServerClient } from "@/lib/supabase/server";
import { can, staffFor } from "@/lib/team";

/** Status filters. "approved" also covers "approved with conditions". */
const STATUS_FILTERS: { key: string; label: string; statuses: string[] }[] = [
  { key: "pending", label: "Pending", statuses: ["pending"] },
  { key: "approved", label: "Approved", statuses: ["approved", "approved_with_conditions"] },
  { key: "active", label: "Active", statuses: ["active"] },
  { key: "rejected", label: "Rejected", statuses: ["rejected"] },
  { key: "expired", label: "Expired", statuses: ["expired"] },
  { key: "closed", label: "Closed", statuses: ["closed"] },
  { key: "suspended", label: "Suspended", statuses: ["suspended"] },
  { key: "cancelled", label: "Cancelled", statuses: ["cancelled"] },
  { key: "draft", label: "Draft", statuses: ["draft"] },
];

const chipBase =
  "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-medium shadow-sm hover:-translate-y-px";
const chipOff = "border-border bg-card text-foreground hover:border-sma-gold/60 hover:bg-accent";
const chipOn = "border-sma-navy bg-sma-navy text-white dark:border-sma-gold dark:bg-sma-gold dark:text-sma-navy-deep";

function listHref(params: Record<string, string | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  const query = search.toString();
  return query ? `/admin/submissions?${query}` : "/admin/submissions";
}

export default async function SubmissionsPage({
  searchParams,
}: {
  searchParams: { type?: string; status?: string; q?: string; from?: string; to?: string };
}) {
  const auth = await createAuthServerClient();
  const { data: { user: me } } = await auth.auth.getUser();
  const mayDelete = can(await staffFor(me), "delete");
  const supabase = createServiceClient();
  const { start, end } = createdAtBounds(searchParams.from, searchParams.to);
  const statusFilter = STATUS_FILTERS.find((f) => f.key === searchParams.status);
  const statusList = statusFilter?.statuses ?? (searchParams.status ? [searchParams.status] : null);

  let q = supabase
    .from("submissions")
    .select("id, ref_no, type, company_name, status, building, created_at")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(200);
  // Same filters without the status, to count each status.
  let counts = supabase.from("submissions").select("status").is("deleted_at", null).limit(10000);

  if (searchParams.type) {
    q = q.eq("type", searchParams.type);
    counts = counts.eq("type", searchParams.type);
  }
  if (statusList) q = q.in("status", statusList);
  if (searchParams.q) {
    const term = `ref_no.ilike.%${searchParams.q}%,company_name.ilike.%${searchParams.q}%`;
    q = q.or(term);
    counts = counts.or(term);
  }
  if (start) {
    q = q.gte("created_at", start);
    counts = counts.gte("created_at", start);
  }
  if (end) {
    q = q.lte("created_at", end);
    counts = counts.lte("created_at", end);
  }

  const [{ data: rows }, { data: statusRows }] = await Promise.all([q, counts]);
  const tally = new Map<string, number>();
  for (const row of statusRows ?? []) tally.set(row.status, (tally.get(row.status) ?? 0) + 1);
  const countFor = (statuses: string[]) => statuses.reduce((sum, s) => sum + (tally.get(s) ?? 0), 0);
  const totalCount = (statusRows ?? []).length;
  const exportHref = listHref({
    type: searchParams.type,
    status: searchParams.status,
    q: searchParams.q,
    from: searchParams.from,
    to: searchParams.to,
  }).replace("/admin/submissions", "/api/admin/export");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-foreground">Submissions</h1>
        <Button asChild variant="outline" size="sm">
          <a href={exportHref}>Export Excel</a>
        </Button>
      </div>
      <DateRangeFilter
        from={searchParams.from}
        to={searchParams.to}
        clearHref={listHref({ type: searchParams.type, status: searchParams.status, q: searchParams.q })}
        hidden={[
          { name: "type", value: searchParams.type ?? "" },
          { name: "status", value: searchParams.status ?? "" },
          { name: "q", value: searchParams.q ?? "" },
        ]}
      />
      <div className="flex flex-wrap gap-2 text-sm">
        {[
          ["", "All"],
          ["gate_pass", "Gate Pass"],
          ["ptw_standard", "Standard PTW"],
          ["ptw_emergency", "Emergency"],
        ].map(([t, label]) => (
          <Link
            key={t || "all"}
            href={listHref({
              type: t,
              status: searchParams.status,
              q: searchParams.q,
              from: searchParams.from,
              to: searchParams.to,
            })}
            className={`${chipBase} ${(searchParams.type ?? "") === t ? chipOn : chipOff}`}
          >
            {label}
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="mr-1 text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">Status</span>
        <Link
          href={listHref({ type: searchParams.type, q: searchParams.q, from: searchParams.from, to: searchParams.to })}
          className={`${chipBase} ${!searchParams.status ? chipOn : chipOff}`}
        >
          All
          <span className="rounded-full bg-black/10 px-1.5 text-xs font-bold dark:bg-white/15">{totalCount}</span>
        </Link>
        {STATUS_FILTERS.map((f) => {
          const n = countFor(f.statuses);
          if (!n && searchParams.status !== f.key) return null;
          return (
            <Link
              key={f.key}
              href={listHref({ type: searchParams.type, status: f.key, q: searchParams.q, from: searchParams.from, to: searchParams.to })}
              className={`${chipBase} ${searchParams.status === f.key ? chipOn : chipOff}`}
            >
              {f.label}
              <span className="rounded-full bg-black/10 px-1.5 text-xs font-bold dark:bg-white/15">{n}</span>
            </Link>
          );
        })}
      </div>
      <div className="overflow-x-auto rounded-2xl border border-border/80 bg-card shadow-md">
        <table className="w-full text-sm">
          <thead className="bg-muted/70 text-left text-xs uppercase tracking-[0.1em] text-muted-foreground">
            <tr>
              <th className="p-3">Ref</th>
              <th className="p-3">Company</th>
              <th className="p-3">Building</th>
              <th className="p-3">Submitted</th>
              <th className="p-3">Status</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {(rows ?? []).map((s) => (
              <tr key={s.id} className="border-t border-border/70 hover:bg-accent/40">
                <td className="p-3 font-semibold text-foreground">{s.ref_no}</td>
                <td className="p-3">{s.company_name}</td>
                <td className="p-3">{s.building}</td>
                <td className="p-3">{format(new Date(s.created_at), "dd MMM yyyy")}</td>
                <td className="p-3">
                  <StatusBadge status={s.status} urgent={s.type === "ptw_emergency"} />
                </td>
                <td className="p-3">
                  <Link href={`/admin/submissions/${s.id}`} className="font-semibold text-sma-navy underline-offset-4 hover:text-sma-gold hover:underline dark:text-sma-gold-light">
                    Open
                  </Link>
                  <a href={`/api/pdf/${s.ref_no}`} className="ml-3 rounded-md bg-muted px-2 py-0.5 text-xs font-semibold text-foreground hover:bg-sma-navy hover:text-white">PDF</a>
                  {mayDelete && (
                    <span className="ml-3 inline-block align-middle">
                      <MoveToTrashButton id={s.id} />
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows?.length && <p className="p-4 text-sm text-muted-foreground">No submissions match these filters.</p>}
      </div>
    </div>
  );
}
