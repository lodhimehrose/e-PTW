import { createServiceClient } from "@/lib/supabase/server";
import { TeamManager, type TeamRow } from "./team-manager";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("team_members")
    .select("id, email, full_name, job_title, role, permissions, active, created_at, invited_by")
    .order("created_at", { ascending: true });
  return (
    <div className="space-y-6">
      <div>
        <h1 className="border-l-4 border-sma-gold pl-4 text-3xl font-extrabold tracking-tight text-foreground">Team</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Add SMA team users to the admin panel, give each a role and choose exactly what they can do. They get an email to
          set their password, then sign in on the admin login page.
        </p>
      </div>
      <TeamManager members={(data ?? []) as TeamRow[]} />
    </div>
  );
}
