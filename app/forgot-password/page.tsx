"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { requestPasswordReset } from "@/app/actions/password";
import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function ForgotPasswordForm() {
  const search = useSearchParams();
  const kind = search.get("for") === "admin" ? "admin" : "portal";
  const backHref = kind === "admin" ? "/admin/login" : "/portal/login";
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");
    const result = await requestPasswordReset({ email, kind });
    setLoading(false);
    if (result.ok) setNotice(result.notice);
    else setError(result.error);
  }

  return (
    <SiteShell title={kind === "admin" ? "Reset EHS officer password" : "Reset your password"}>
      <form onSubmit={onSubmit} className="mx-auto max-w-md space-y-4 rounded-3xl bg-card p-8 shadow-md ring-1 ring-border">
        <p className="text-sm text-muted-foreground">
          Enter the email you sign in with. We will send you a link to set a new password.
        </p>
        <div>
          <Label>Email</Label>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </div>
        {error && (
          <p className="animate-in fade-in-0 slide-in-from-top-1 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        {notice && (
          <p className="animate-in fade-in-0 slide-in-from-top-1 rounded-xl border border-green-600/30 bg-green-50 px-3.5 py-2.5 text-sm font-medium text-green-800">
            {notice}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Sending…" : "Send reset link"}
        </Button>
        <Link href={backHref} className="inline-block text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          Back to sign in
        </Link>
      </form>
    </SiteShell>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<p className="p-6 text-center text-sm text-muted-foreground">Loading…</p>}>
      <ForgotPasswordForm />
    </Suspense>
  );
}
