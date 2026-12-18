import { createServiceClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/auth";

import { ALL_PERMISSIONS, cleanPermissions, type Permission } from "@/lib/team-permissions";
export * from "@/lib/team-permissions";

export type Staff = {
  isOwner: boolean;
  email: string;
  name: string;
  role: string;
  permissions: Permission[];
};

/** The main EHS officer account has every permission; team users have what the admin gave them. */
export async function staffFor(user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> } | null): Promise<Staff | null> {
  if (!user?.email) return null;
  if (isAdminEmail(user.email)) {
    return {
      isOwner: true,
      email: user.email,
      name: String(user.user_metadata?.full_name || "EHS Officer"),
      role: "Owner",
      permissions: ALL_PERMISSIONS,
    };
  }
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("team_members")
    .select("email, full_name, role, permissions, active, user_id")
    .or(`user_id.eq.${user.id},email.eq.${user.email.toLowerCase()}`)
    .limit(1)
    .maybeSingle();
  if (!data || !data.active) return null;
  if (!data.user_id) await supabase.from("team_members").update({ user_id: user.id }).eq("email", data.email);
  return {
    isOwner: false,
    email: data.email,
    name: String(data.full_name || data.email),
    role: String(data.role || "Viewer"),
    permissions: cleanPermissions(data.permissions),
  };
}

export function can(staff: Staff | null, permission: Permission) {
  return Boolean(staff && (staff.isOwner || staff.permissions.includes(permission)));
}
