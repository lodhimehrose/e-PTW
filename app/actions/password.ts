"use server";

import { createServiceClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email/send";

const GENERIC_NOTICE =
  "If an account exists for this email, a password reset link has been sent. Check your inbox and spam folder.";

export async function requestPasswordReset(input: { email: string; kind: "admin" | "portal" }) {
  const email = input.email.trim().toLowerCase();
  if (!email || !email.includes("@")) {
    return { ok: false as const, error: "Enter a valid email address." };
  }

  const adminEmail = (process.env.ADMIN_EMAIL || process.env.NEXT_PUBLIC_ADMIN_EMAIL || "").toLowerCase();
  const isAdmin = !!adminEmail && email === adminEmail;

  // The admin page resets the EHS officer and team accounts; the portal page resets contractor accounts.
  const { data: teamRow } = await createServiceClient().from("team_members").select("id").eq("email", email).eq("active", true).maybeSingle();
  const isTeam = Boolean(teamRow);
  if ((input.kind === "admin" && !isAdmin && !isTeam) || (input.kind === "portal" && isAdmin)) {
    return { ok: true as const, notice: GENERIC_NOTICE };
  }

  const admin = createServiceClient();
  const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email });
  const token = data?.properties?.hashed_token;
  if (error || !token) {
    // Do not reveal whether the email has an account.
    return { ok: true as const, notice: GENERIC_NOTICE };
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://sma-epermit.vercel.app";
  const link = `${site}/auth/confirm?token_hash=${encodeURIComponent(token)}&type=recovery&next=${encodeURIComponent("/reset-password")}`;
  const sent = await sendEmail({
    to: email,
    subject: "Reset your SMA e-Permit password",
    html: `<p>We received a request to reset the password for your SMA e-Permit ${isAdmin ? "EHS officer" : isTeam ? "SMA team" : "contractor"} account.</p>
      <p><a href="${link}">Set a new password</a></p>
      <p>If you did not ask for this, you can ignore this email. Your password will not change.</p>`,
  });

  if (!sent.ok && "skipped" in sent && sent.skipped) {
    return {
      ok: false as const,
      error: "Email delivery is not configured yet, so the reset link could not be sent. Contact the EHS officer.",
    };
  }
  if (!sent.ok) {
    return { ok: false as const, error: "The reset email could not be sent. Try again in a few minutes." };
  }
  return { ok: true as const, notice: GENERIC_NOTICE };
}
