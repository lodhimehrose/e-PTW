"use server";

import { revalidatePath } from "next/cache";
import { isAdminEmail } from "@/lib/auth";
import { createAuthServerClient } from "@/lib/supabase/server";

async function adminUser() {
  const auth = await createAuthServerClient();
  const {
    data: { user },
  } = await auth.auth.getUser();
  if (!user || !isAdminEmail(user.email)) return { auth, user: null };
  return { auth, user };
}

export async function updateAdminProfile(formData: FormData) {
  const { auth, user } = await adminUser();
  if (!user) return { ok: false as const, error: "Sign in again to update your profile." };
  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const jobTitle = String(formData.get("job_title") ?? "").trim();
  if (!fullName) return { ok: false as const, error: "Full name is required." };
  const { error } = await auth.auth.updateUser({ data: { full_name: fullName, phone, job_title: jobTitle } });
  if (error) return { ok: false as const, error: error.message };
  revalidatePath("/admin/profile");
  return { ok: true as const };
}

export async function updateAdminPassword(formData: FormData) {
  const { auth, user } = await adminUser();
  if (!user) return { ok: false as const, error: "Sign in again to change your password." };
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 6) return { ok: false as const, error: "Use at least 6 characters." };
  if (password !== confirm) return { ok: false as const, error: "The two passwords do not match." };
  const { error } = await auth.auth.updateUser({ password });
  if (error) return { ok: false as const, error: error.message };
  return { ok: true as const };
}

export async function sendTestEmail() {
  const { user } = await adminUser();
  if (!user?.email) return { ok: false as const, error: "Sign in again to send a test email." };
  const { sendEmail, activeEmailService } = await import("@/lib/email/send");
  const sent = await sendEmail({
    to: user.email,
    subject: "SMA e-Permit: test email",
    html: "<p>Email sending from the SMA e-Permit Portal is working.</p>",
  });
  if (sent.ok) return { ok: true as const, to: user.email, service: activeEmailService() };
  if ("skipped" in sent && sent.skipped) {
    return { ok: false as const, error: "No email service is set up yet. Add the Microsoft 365 or Gmail settings in Vercel, then redeploy." };
  }
  return { ok: false as const, error: `Sending failed: ${"error" in sent ? sent.error : "unknown error"}` };
}
