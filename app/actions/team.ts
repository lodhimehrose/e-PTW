"use server";

import { revalidatePath } from "next/cache";
import { createAuthServerClient, createServiceClient, requireAdmin } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email/send";
import { cleanPermissions, staffFor } from "@/lib/team";
import { isAdminEmail } from "@/lib/auth";

/** Called right after signing in on the admin login page. */
export async function checkAdminAccess() {
  const auth = await createAuthServerClient();
  const {
    data: { user },
  } = await auth.auth.getUser();
  const staff = await staffFor(user);
  return staff ? { ok: true as const } : { ok: false as const };
}

type MemberInput = {
  email: string;
  fullName: string;
  jobTitle?: string;
  role: string;
  permissions: string[];
};

async function sendSetupLink(email: string, fullName: string, role: string, invitedBy: string) {
  const supabase = createServiceClient();
  const { data, error } = await supabase.auth.admin.generateLink({ type: "recovery", email });
  const token = data?.properties?.hashed_token;
  if (error || !token) return { ok: false as const, error: "Could not create the sign-in link." };
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://sma-epermit.vercel.app";
  const link = `${site}/auth/confirm?token_hash=${encodeURIComponent(token)}&type=recovery&next=${encodeURIComponent("/reset-password")}`;
  const sent = await sendEmail({
    to: email,
    subject: "You have been added to the SMA e-Permit admin panel",
    html: `<p>Dear ${fullName || email},</p>
      <p>${invitedBy} has added you to the SMA e-Permit admin panel as <strong>${role}</strong>.</p>
      <p><a href="${link}">Set your password</a> — then sign in at <a href="${site}/admin/login">${site}/admin/login</a> with ${email}.</p>
      <p>This link works once. If it has expired, use "Forgot password?" on the sign-in page.</p>`,
  });
  return sent.ok ? { ok: true as const } : { ok: false as const, error: "The member was saved, but the invitation email was not sent." };
}

export async function addTeamMember(input: MemberInput) {
  const { staff } = await requireAdmin("team");
  const email = input.email.trim().toLowerCase();
  const fullName = input.fullName.trim();
  const role = input.role.trim() || "Viewer";
  if (!email.includes("@")) return { ok: false as const, error: "Enter a valid email address." };
  if (!fullName) return { ok: false as const, error: "Enter the person's name." };
  if (isAdminEmail(email)) return { ok: false as const, error: "That is the main EHS officer account, which already has full access." };

  const supabase = createServiceClient();
  const { data: existing } = await supabase.from("team_members").select("id").eq("email", email).maybeSingle();
  if (existing) return { ok: false as const, error: "This person is already on the team." };

  // Use their existing login if they have one; otherwise create one.
  let userId: string | null = null;
  const created = await supabase.auth.admin.createUser({
    email,
    email_confirm: true,
    password: crypto.randomUUID() + "Aa1!",
    user_metadata: { full_name: fullName, job_title: input.jobTitle || "", team_member: true },
  });
  if (created.data.user) {
    userId = created.data.user.id;
  } else {
    const { data: list } = await supabase.auth.admin.listUsers({ perPage: 1000 });
    userId = list.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
    if (!userId) return { ok: false as const, error: created.error?.message || "Could not create the login." };
  }

  const { error } = await supabase.from("team_members").insert({
    user_id: userId,
    email,
    full_name: fullName,
    job_title: input.jobTitle?.trim() || null,
    role,
    permissions: cleanPermissions(input.permissions),
    active: true,
    invited_by: staff.email,
  });
  if (error) return { ok: false as const, error: "Could not save the team member." };

  const invite = await sendSetupLink(email, fullName, role, staff.name);
  revalidatePath("/admin/team");
  return invite.ok ? { ok: true as const, notice: `${fullName} was added. An email to set their password was sent to ${email}.` } : { ok: true as const, notice: invite.error };
}

export async function updateTeamMember(id: string, input: Omit<MemberInput, "email"> & { active: boolean }) {
  const { staff } = await requireAdmin("team");
  const supabase = createServiceClient();
  const { data: member } = await supabase.from("team_members").select("email").eq("id", id).maybeSingle();
  if (!member) return { ok: false as const, error: "Team member not found." };
  if (member.email === staff.email.toLowerCase() && !cleanPermissions(input.permissions).includes("team")) {
    return { ok: false as const, error: "You cannot remove your own team access." };
  }
  const { error } = await supabase
    .from("team_members")
    .update({
      full_name: input.fullName.trim(),
      job_title: input.jobTitle?.trim() || null,
      role: input.role.trim() || "Viewer",
      permissions: cleanPermissions(input.permissions),
      active: input.active,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) return { ok: false as const, error: "Could not save the changes." };
  revalidatePath("/admin/team");
  return { ok: true as const, notice: "Saved." };
}

export async function removeTeamMember(id: string) {
  const { staff } = await requireAdmin("team");
  const supabase = createServiceClient();
  const { data: member } = await supabase.from("team_members").select("email").eq("id", id).maybeSingle();
  if (!member) return { ok: false as const, error: "Team member not found." };
  if (member.email === staff.email.toLowerCase()) return { ok: false as const, error: "You cannot remove yourself." };
  // Their login stays (they may also be a contractor); only admin-panel access is removed.
  await supabase.from("team_members").delete().eq("id", id);
  revalidatePath("/admin/team");
  return { ok: true as const, notice: "Removed from the team." };
}

export async function resendTeamInvite(id: string) {
  const { staff } = await requireAdmin("team");
  const supabase = createServiceClient();
  const { data: member } = await supabase.from("team_members").select("email, full_name, role").eq("id", id).maybeSingle();
  if (!member) return { ok: false as const, error: "Team member not found." };
  const sent = await sendSetupLink(member.email, member.full_name || "", member.role, staff.name);
  return sent.ok ? { ok: true as const, notice: `A new sign-in link was sent to ${member.email}.` } : sent;
}
