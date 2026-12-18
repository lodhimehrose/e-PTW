"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient, requireAdmin } from "@/lib/supabase/server";
import { purgeSubmissions } from "@/lib/trash";

function refresh() {
  revalidatePath("/admin");
  revalidatePath("/admin/submissions");
  revalidatePath("/admin/deleted");
}

export async function moveToTrash(id: string) {
  const { user } = await requireAdmin("delete");
  const supabase = createServiceClient();
  const { error } = await supabase
    .from("submissions")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { ok: false as const, error: "Could not delete this submission." };
  await supabase.from("audit_log").insert({ submission_id: id, action: "deleted", note: "Moved to Deleted", actor: user.email });
  refresh();
  return { ok: true as const };
}

export async function restoreFromTrash(id: string) {
  const { user } = await requireAdmin("delete");
  const supabase = createServiceClient();
  const { error } = await supabase.from("submissions").update({ deleted_at: null }).eq("id", id);
  if (error) return { ok: false as const, error: "Could not restore this submission." };
  await supabase.from("audit_log").insert({ submission_id: id, action: "restored", note: "Restored from Deleted", actor: user.email });
  refresh();
  return { ok: true as const };
}

export async function deleteForever(id: string) {
  await requireAdmin("delete");
  const supabase = createServiceClient();
  const { data } = await supabase.from("submissions").select("id, deleted_at").eq("id", id).maybeSingle();
  if (!data?.deleted_at) return { ok: false as const, error: "Move it to Deleted first." };
  try {
    await purgeSubmissions(supabase, [id]);
  } catch {
    return { ok: false as const, error: "Could not delete this submission permanently." };
  }
  refresh();
  return { ok: true as const };
}

export async function emptyTrash() {
  await requireAdmin("delete");
  const supabase = createServiceClient();
  const { data } = await supabase.from("submissions").select("id").not("deleted_at", "is", null).limit(1000);
  try {
    const count = await purgeSubmissions(supabase, (data ?? []).map((row) => row.id as string));
    refresh();
    return { ok: true as const, count };
  } catch {
    return { ok: false as const, error: "Could not empty Deleted." };
  }
}
