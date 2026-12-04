"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2, RotateCcw } from "lucide-react";
import { deleteForever, emptyTrash, moveToTrash, restoreFromTrash } from "@/app/actions/trash";

type Result = { ok: true } | { ok: false; error: string };

function useAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  function run(fn: () => Promise<Result | { ok: true; count: number }>, after?: () => void) {
    setError("");
    start(async () => {
      const result = await fn();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      after?.();
      router.refresh();
    });
  }
  return { pending, error, run };
}

/** Two-step button: first click asks, second click confirms. */
function ConfirmButton({
  label,
  confirmLabel,
  onConfirm,
  pending,
  tone = "danger",
  size = "sm",
  icon,
}: {
  label: string;
  confirmLabel: string;
  onConfirm: () => void;
  pending: boolean;
  tone?: "danger" | "neutral";
  size?: "sm" | "md";
  icon?: React.ReactNode;
}) {
  const [asking, setAsking] = useState(false);
  const base =
    size === "sm"
      ? "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold"
      : "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold";
  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className={`${base} ${
          tone === "danger"
            ? "bg-red-50 text-red-700 hover:bg-red-600 hover:text-white"
            : "bg-muted text-foreground hover:bg-sma-navy hover:text-white"
        }`}
      >
        {icon}
        {label}
      </button>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 animate-in fade-in-0 zoom-in-95">
      <button
        type="button"
        disabled={pending}
        onClick={onConfirm}
        className={`${base} bg-red-600 text-white hover:bg-red-700 disabled:opacity-60`}
      >
        {pending ? "Working…" : confirmLabel}
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => setAsking(false)}
        className={`${base} bg-muted text-foreground hover:bg-border`}
      >
        Cancel
      </button>
    </span>
  );
}

export function MoveToTrashButton({ id, size = "sm", redirectTo }: { id: string; size?: "sm" | "md"; redirectTo?: string }) {
  const router = useRouter();
  const { pending, error, run } = useAction();
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <ConfirmButton
        label="Delete"
        confirmLabel="Move to Deleted"
        size={size}
        pending={pending}
        icon={<Trash2 className={size === "sm" ? "h-3 w-3" : "h-4 w-4"} />}
        onConfirm={() => run(() => moveToTrash(id), redirectTo ? () => router.push(redirectTo) : undefined)}
      />
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}

export function TrashRowActions({ id }: { id: string }) {
  const restore = useAction();
  const remove = useAction();
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={restore.pending}
        onClick={() => restore.run(() => restoreFromTrash(id))}
        className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-600 hover:text-white disabled:opacity-60"
      >
        <RotateCcw className="h-3 w-3" />
        {restore.pending ? "Restoring…" : "Restore"}
      </button>
      <ConfirmButton
        label="Delete forever"
        confirmLabel="Delete permanently"
        pending={remove.pending}
        icon={<Trash2 className="h-3 w-3" />}
        onConfirm={() => remove.run(() => deleteForever(id))}
      />
      {(restore.error || remove.error) && <span className="text-xs text-red-600">{restore.error || remove.error}</span>}
    </span>
  );
}

export function EmptyTrashButton({ count }: { count: number }) {
  const { pending, error, run } = useAction();
  if (!count) return null;
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <ConfirmButton
        label={`Empty Deleted (${count})`}
        confirmLabel={`Delete all ${count} permanently`}
        size="md"
        pending={pending}
        icon={<Trash2 className="h-4 w-4" />}
        onConfirm={() => run(() => emptyTrash())}
      />
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}
