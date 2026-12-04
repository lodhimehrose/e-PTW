import type { SupabaseClient } from "@supabase/supabase-js";

export const TRASH_DAYS = 30;

/** Remove the files a submission left in storage (signature, PDFs, uploaded documents). */
async function removeStoredFiles(supabase: SupabaseClient, id: string) {
  const bucket = supabase.storage.from("submissions");
  const paths: string[] = [];
  const walk = async (prefix: string, depth: number) => {
    const { data } = await bucket.list(prefix, { limit: 1000 });
    for (const item of data ?? []) {
      const full = `${prefix}/${item.name}`;
      if (item.id === null && depth < 3) await walk(full, depth + 1);
      else paths.push(full);
    }
  };
  try {
    await walk(id, 0);
    for (let i = 0; i < paths.length; i += 100) {
      await bucket.remove(paths.slice(i, i + 100));
    }
  } catch (error) {
    console.error("Could not remove stored files for", id, error);
  }
}

/** Permanently delete submissions. Workers, documents, vehicles, tools and logs cascade. */
export async function purgeSubmissions(supabase: SupabaseClient, ids: string[]) {
  for (const id of ids) {
    await removeStoredFiles(supabase, id);
  }
  if (ids.length) {
    const { error } = await supabase.from("submissions").delete().in("id", ids);
    if (error) throw error;
  }
  return ids.length;
}

/** Permanently delete everything that has been in Deleted for more than 30 days. */
export async function purgeExpiredTrash(supabase: SupabaseClient) {
  const cutoff = new Date(Date.now() - TRASH_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const { data } = await supabase
    .from("submissions")
    .select("id")
    .not("deleted_at", "is", null)
    .lt("deleted_at", cutoff)
    .limit(500);
  return purgeSubmissions(
    supabase,
    (data ?? []).map((row) => row.id as string),
  );
}
