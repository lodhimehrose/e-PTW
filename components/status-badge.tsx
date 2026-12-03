import { cn } from "@/lib/utils";

const styles: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700 ring-slate-300",
  pending: "bg-amber-50 text-amber-800 ring-amber-300",
  approved: "bg-emerald-50 text-emerald-800 ring-emerald-300",
  approved_with_conditions: "bg-teal-50 text-teal-800 ring-teal-300",
  rejected: "bg-red-50 text-red-700 ring-red-300",
  active: "bg-green-50 text-green-800 ring-green-300",
  expired: "bg-slate-100 text-slate-600 ring-slate-300",
  closed: "bg-slate-800 text-white ring-slate-800",
  suspended: "bg-orange-50 text-orange-800 ring-orange-300",
  cancelled: "bg-rose-100 text-rose-900 ring-rose-300",
};

export function StatusBadge({
  status,
  urgent,
}: {
  status: string;
  urgent?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {urgent && (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white shadow-[0_4px_12px_-4px_rgba(220,38,38,0.7)] animate-soft-pulse">
          Urgent
        </span>
      )}
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset before:h-1.5 before:w-1.5 before:rounded-full before:bg-current before:opacity-70 before:content-['']",
          styles[status] ?? "bg-gray-100 text-gray-700 ring-gray-300",
        )}
      >
        {status.replace(/_/g, " ")}
      </span>
    </span>
  );
}
