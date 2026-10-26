import { requireUser } from "@/lib/supabase/server";
import { loadTagLibrary } from "@/lib/tags";
import { TagsBoard } from "./tags-board";

export default async function TagsPage() {
  const { supabase } = await requireUser();
  const library = await loadTagLibrary(supabase);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 lg:px-8 lg:py-10">
      <TagsBoard tags={library.tags} folders={library.folders} foldersReady={library.folders_ready} />
    </main>
  );
}
