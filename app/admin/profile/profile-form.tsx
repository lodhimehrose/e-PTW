"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sendTestEmail, updateAdminPassword, updateAdminProfile } from "./actions";

function Message({ tone, text }: { tone: "ok" | "error"; text: string }) {
  return (
    <p
      className={`animate-in fade-in-0 slide-in-from-top-1 rounded-xl border px-3.5 py-2.5 text-sm font-medium ${
        tone === "ok" ? "border-green-600/30 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"
      }`}
    >
      {text}
    </p>
  );
}

export function AdminProfileForm({
  email,
  name,
  phone,
  jobTitle,
}: {
  email: string;
  name: string;
  phone: string;
  jobTitle: string;
}) {
  const [profile, setProfile] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [password, setPassword] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [testing, setTesting] = useState(false);
  const [test, setTest] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  return (
    <div className="stagger grid gap-6 lg:grid-cols-2">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSavingProfile(true);
          setProfile(null);
          const result = await updateAdminProfile(new FormData(e.currentTarget));
          setSavingProfile(false);
          setProfile(result.ok ? { tone: "ok", text: "Profile saved." } : { tone: "error", text: result.error });
        }}
        className="space-y-4 rounded-3xl bg-card p-6 shadow-md ring-1 ring-border sm:p-8"
      >
        <h2 className="text-lg font-bold text-foreground">Profile</h2>
        <div>
          <Label>Email</Label>
          <Input value={email} disabled />
        </div>
        <div>
          <Label htmlFor="full_name">Full name</Label>
          <Input id="full_name" name="full_name" defaultValue={name} required />
        </div>
        <div>
          <Label htmlFor="job_title">Job title</Label>
          <Input id="job_title" name="job_title" defaultValue={jobTitle} placeholder="EHS Officer" />
        </div>
        <div>
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" name="phone" defaultValue={phone} />
        </div>
        {profile && <Message tone={profile.tone} text={profile.text} />}
        <Button type="submit" disabled={savingProfile}>
          {savingProfile ? "Saving…" : "Save profile"}
        </Button>
      </form>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          setSavingPassword(true);
          setPassword(null);
          const result = await updateAdminPassword(new FormData(form));
          setSavingPassword(false);
          if (result.ok) form.reset();
          setPassword(result.ok ? { tone: "ok", text: "Password updated." } : { tone: "error", text: result.error });
        }}
        className="space-y-4 rounded-3xl bg-card p-6 shadow-md ring-1 ring-border sm:p-8"
      >
        <h2 className="text-lg font-bold text-foreground">Password</h2>
        <div>
          <Label htmlFor="password">New password</Label>
          <Input id="password" name="password" type="password" autoComplete="new-password" required />
        </div>
        <div>
          <Label htmlFor="confirm">Confirm password</Label>
          <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
        </div>
        {password && <Message tone={password.tone} text={password.text} />}
        <Button type="submit" disabled={savingPassword}>
          {savingPassword ? "Updating…" : "Update password"}
        </Button>
      </form>
      <div className="space-y-4 rounded-3xl bg-card p-6 shadow-md ring-1 ring-border sm:p-8 lg:col-span-2">
        <h2 className="text-lg font-bold text-foreground">Email</h2>
        <p className="text-sm text-muted-foreground">Send a test email to {email} to check that notifications are working.</p>
        {test && <Message tone={test.tone} text={test.text} />}
        <Button
          type="button"
          variant="outline"
          disabled={testing}
          onClick={async () => {
            setTesting(true);
            setTest(null);
            const result = await sendTestEmail();
            setTesting(false);
            setTest(result.ok ? { tone: "ok", text: `Test email sent to ${result.to} through ${result.service}. Check your inbox.` } : { tone: "error", text: result.error });
          }}
        >
          {testing ? "Sending…" : "Send test email"}
        </Button>
      </div>
    </div>
  );
}
