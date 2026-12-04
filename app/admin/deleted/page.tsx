import Link from "next/link";
import { differenceInCalendarDays, addDays, format } from "date-fns";
import { createServiceClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/status-badge";
import { EmptyTrashButton, TrashRowActions } from "@/components/admin/trash-buttons";
import { TRASH_DAYS, purgeExpiredTrash } from "@/lib/trash";

export const dynamic = "force-dynamic";

function typeLabel(type: string) {
  if (type === "gate_pass") return "Gate Pass";
  if (type === "ptw_emergency") return "Emergency PTW";
  return "Standard PTW";
}

export default async function DeletedPage() {
  const supabase = createServiceClient();
  // Clear anything past 30 days now, in case the daily job has not run yet.
  await purgeExpiredTrash(supabase).catch(() => 0);
  const { data: rows } = await supabase
    .from("submissions")
    .select("id, ref_no, type, company_name, status, created_at, deleted_at")
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false })
    .limit(500);
  const list = rows ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="border-l-4 border-sma-gold pl-4 text-3xl font-extrabold tracking-tight text-foreground">Deleted</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Deleted submissions stay here for {TRASH_DAYS} days, then they are removed permanently with their files.
            Restore one to put it back in Submissions.
          </p>
        </div>
        <EmptyTrashButton count={list.length} />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border/80 bg-card shadow-md">
        <table className="w-full text-sm">
          <thead className="bg-muted/70 text-left text-xs uppercase tracking-[0.1em] text-muted-foreground">
            <tr>
              <th className="p-3">Ref</th>
              <th className="p-3">Type</th>
              <th className="p-3">Company</th>
              <th className="p-3">Status</th>
              <th className="p-3">Deleted</th>
              <th className="p-3">Removed in</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {list.map((s) => {
              const deletedAt = new Date(s.deleted_at as string);
              const left = Math.max(0, differenceInCalendarDays(addDays(deletedAt, TRASH_DAYS), new Date()));
              return (
                <tr key={s.id} className="border-t border-border/70 hover:bg-accent/40">
                  <td className="p-3 font-semibold text-foreground">
                    <Link href={`/admin/submissions/${s.id}`} className="underline-offset-4 hover:underline">
                      {s.ref_no}
                    </Link>
                  </td>
                  <td className="p-3">{typeLabel(s.type)}</td>
                  <td className="p-3">{s.company_name}</td>
                  <td className="p-3">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="p-3">{format(deletedAt, "dd MMM yyyy")}</td>
                  <td className="p-3">
                    <span className={`font-semibold ${left <= 3 ? "text-red-700" : "text-foreground"}`}>
                      {left} {left === 1 ? "day" : "days"}
                    </span>
                  </td>
                  <td className="p-3">
                    <TrashRowActions id={s.id} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!list.length && <p className="p-6 text-center text-sm text-muted-foreground">Nothing in Deleted.</p>}
      </div>
    </div>
  );
}
