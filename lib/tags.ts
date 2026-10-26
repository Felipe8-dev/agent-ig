import type { SupabaseClient } from "@supabase/supabase-js";

export type TagItem = { id: string; name: string; folder_id: string | null; count: number };
export type TagFolder = { id: string; name: string };

// Everything the tag screens need: the tags (with how many chats use each), and the folders they are filed in.
// Folders live in migration 0005; until it is applied the tags still load, just without folders.
export async function loadTagLibrary(supabase: SupabaseClient): Promise<{ tags: TagItem[]; folders: TagFolder[]; folders_ready: boolean }> {
  const withFolders = await supabase
    .from("tags")
    .select("id, name, folder_id, conversation_tags(count)")
    .order("name");

  let rows: { id: string; name: string; folder_id?: string | null; conversation_tags: unknown }[];
  let foldersReady = true;
  if (withFolders.error) {
    foldersReady = false;
    const plain = await supabase.from("tags").select("id, name, conversation_tags(count)").order("name");
    rows = plain.data ?? [];
  } else {
    rows = withFolders.data ?? [];
  }

  const folders = foldersReady
    ? ((await supabase.from("tag_folders").select("id, name").order("name")).data ?? [])
    : [];

  return {
    folders,
    folders_ready: foldersReady,
    tags: rows.map((t) => ({
      id: t.id,
      name: t.name,
      folder_id: t.folder_id ?? null,
      count: (t.conversation_tags as { count: number }[])[0]?.count ?? 0,
    })),
  };
}
