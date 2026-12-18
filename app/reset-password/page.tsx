"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { checkAdminAccess } from "@/app/actions/team";
import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const adminEmail = (process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? "lodhimehrose@gmail.com").toLowerCase();

export default function ResetPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data }) => {
        setEmail(data.user?.email?.toLowerCase() ?? null);
        setChecked(true);
      });
  }, []);

  const isAdmin = email === adminEmail;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 6) {
      setError("Use at least 6 characters for the password.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setLoading(true);
    const { error: err } = await createClient().auth.updateUser({ password });
    setLoading(false);
    if (err) {
      setError(err.message);
      return;
    }
    const staff = isAdmin || (await checkAdminAccess()).ok;
    router.push(staff ? "/admin" : "/portal");
    router.refresh();
  }

  return (
    <SiteShell title="Set a new password">
      <div className="mx-auto max-w-md rounded-3xl bg-card p-8 shadow-md ring-1 ring-border">
        {!checked && <p className="text-sm text-muted-foreground">Loading…</p>}
        {checked && !email && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              This reset link has expired or was already used. Ask for a new one.
            </p>
            <Link
              href="/forgot-password"
              className="inline-block text-sm font-semibold text-foreground underline-offset-4 hover:underline"
            >
              Send a new reset link
            </Link>
          </div>
        )}
        {checked && email && (
          <form onSubmit={onSubmit} className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Choose a new password for <span className="font-semibold text-foreground">{email}</span>.
            </p>
            <div>
              <Label>New password</Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" />
            </div>
            <div>
              <Label>Confirm new password</Label>
              <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required autoComplete="new-password" />
            </div>
            {error && (
              <p className="animate-in fade-in-0 slide-in-from-top-1 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Saving…" : "Save new password"}
            </Button>
          </form>
        )}
      </div>
    </SiteShell>
  );
}
