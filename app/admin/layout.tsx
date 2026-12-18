import { AdminShell } from "@/components/admin/admin-shell";
import { createAuthServerClient, createServiceClient } from "@/lib/supabase/server";
import { staffFor, ALL_PERMISSIONS, type Permission } from "@/lib/team";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let accounts: { id: string; email: string; name: string }[] = [];
  let me: { name: string; role: string; isOwner: boolean; permissions: Permission[] } = { name: "EHS Officer", role: "EHS Officer", isOwner: false, permissions: ["view"] };
  try {
    const auth = await createAuthServerClient();
    const { data: { user } } = await auth.auth.getUser();
    const staff = await staffFor(user);
    if (staff) me = { name: staff.name, role: staff.isOwner ? "EHS Officer" : staff.role, isOwner: staff.isOwner, permissions: staff.isOwner ? ALL_PERMISSIONS : staff.permissions };
  } catch {
    // Signed out (login page).
  }
  try {
    const supabase = createServiceClient();
    const { data } = await supabase.auth.admin.listUsers({ perPage: 200 });
    const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase();
    accounts = (data.users ?? [])
      .filter((user) => user.email && user.email.toLowerCase() !== adminEmail)
      .map((user) => ({
        id: user.id,
        email: user.email as string,
        name: (user.user_metadata?.full_name as string | undefined) || (user.email as string),
      }))
      .sort((a, b) => a.email.localeCompare(b.email));
  } catch {
    accounts = [];
  }

  return <AdminShell accounts={me.isOwner ? accounts : []} me={me}>{children}</AdminShell>;
}
