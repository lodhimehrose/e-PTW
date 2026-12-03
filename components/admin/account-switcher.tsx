"use client";

import { useState } from "react";
import { openContractorAccount } from "@/app/actions/accounts";

export function AccountSwitcher({
  accounts,
}: {
  accounts: { id: string; email: string; name: string }[];
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onChange(id: string) {
    if (!id) return;
    setPending(true);
    setError("");
    const result = await openContractorAccount(id);
    if (result && !result.ok) {
      setError(result.error);
      setPending(false);
    }
  }

  return (
    <div className="px-4 pt-4">
      <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.16em] text-white/60">
        Contractor accounts
      </label>
      <select
        defaultValue=""
        disabled={pending || accounts.length === 0}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-white/20 bg-white/10 px-2.5 py-2 text-xs text-white backdrop-blur hover:border-sma-gold/60 focus:border-sma-gold focus:outline-none focus:ring-2 focus:ring-sma-gold/30 disabled:opacity-60 [&>option]:bg-white [&>option]:text-slate-900"
      >
        <option value="">
          {accounts.length ? "Open an account…" : "No accounts yet"}
        </option>
        {accounts.map((account) => (
          <option key={account.id} value={account.id}>
            {account.name} · {account.email}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-xs text-red-300">{error}</p>}
    </div>
  );
}
