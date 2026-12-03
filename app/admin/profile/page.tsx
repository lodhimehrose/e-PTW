import { redirect } from "next/navigation";
import { createAuthServerClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/auth";
import { AdminProfileForm } from "./profile-form";

export default async function AdminProfilePage() {
  const auth = await createAuthServerClient();
  const {
    data: { user },
  } = await auth.auth.getUser();
  if (!user || !isAdminEmail(user.email)) redirect("/admin/login");
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  return (
    <div className="space-y-6">
      <h1 className="border-l-4 border-sma-gold pl-4 text-3xl font-extrabold tracking-tight text-foreground">My profile</h1>
      <AdminProfileForm
        email={user.email ?? ""}
        name={String(meta.full_name ?? "")}
        phone={String(meta.phone ?? "")}
        jobTitle={String(meta.job_title ?? "")}
      />
    </div>
  );
}
