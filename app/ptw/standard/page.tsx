import { SiteShell } from "@/components/site-shell";
import { PtwStandardForm } from "@/components/forms/ptw-standard-form";
import { FORM_REFS } from "@/lib/constants";
import { createServiceClient } from "@/lib/supabase/server";
import { normalizeHolidays } from "@/lib/working-days";

export const dynamic = "force-dynamic";

export default async function PtwStandardPage() {
  const { data: settings } = await createServiceClient()
    .from("settings")
    .select("weekend_days, holidays")
    .limit(1)
    .maybeSingle();
  const weekendDays = Array.isArray(settings?.weekend_days) ? (settings.weekend_days as number[]) : [6, 0];
  return (
    <SiteShell title="Standard Permit to Work" formRef={FORM_REFS.ptw_standard}>
      <PtwStandardForm weekendDays={weekendDays} holidays={normalizeHolidays(settings?.holidays)} />
    </SiteShell>
  );
}
