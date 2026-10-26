import { requireUser } from "@/lib/supabase/server";
import { loadTagLibrary } from "@/lib/tags";
import { TagsBoard } from "./tags-board";

export default async function TagsPage() {
  const { supabase } = await requireUser();
  const library = await loadTagLibrary(supabase);
  const used = library.tags.reduce((n, t) => n + t.count, 0);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 lg:px-8 lg:py-10">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-semibold">Etiquetas</h1>
        <p className="text-muted">
          {library.tags.length > 0
            ? `${library.tags.length} ${library.tags.length === 1 ? "etiqueta" : "etiquetas"} puestas ${used.toLocaleString("es")} ${used === 1 ? "vez" : "veces"} en tus conversaciones.`
            : "Marca tus conversaciones para encontrarlas y filtrarlas rápido."}
        </p>
      </header>

      <TagsBoard tags={library.tags} folders={library.folders} foldersReady={library.folders_ready} />
    </main>
  );
}
