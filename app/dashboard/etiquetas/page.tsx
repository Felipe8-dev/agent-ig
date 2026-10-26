import { Icon } from "@/components/icons";
import { requireUser } from "@/lib/supabase/server";
import { loadTagLibrary } from "@/lib/tags";
import { TagsBoard } from "./tags-board";

export default async function TagsPage() {
  const { supabase } = await requireUser();
  const library = await loadTagLibrary(supabase);
  const used = library.tags.reduce((n, t) => n + t.count, 0);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 lg:px-8 lg:py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold">Etiquetas</h1>
        <p className="text-muted">
          {library.tags.length > 0
            ? `${library.tags.length} ${library.tags.length === 1 ? "etiqueta" : "etiquetas"} puestas ${used.toLocaleString("es")} ${used === 1 ? "vez" : "veces"} en tus conversaciones.`
            : "Marca tus conversaciones para encontrarlas y filtrarlas rápido."}
        </p>
      </header>

      <ol className="grid gap-3 text-sm sm:grid-cols-3">
        {[
          { icon: "tag", title: "Crea tus etiquetas", text: "Aquí o desde la ficha de cualquier chat." },
          { icon: "folder", title: "Ordénalas en carpetas", text: "Arrastra una etiqueta hasta la carpeta que quieras." },
          { icon: "chat", title: "Úsalas donde quieras", text: "La misma etiqueta sirve para todos los chats." },
        ].map((s, i) => (
          <li key={s.title} className="flex items-start gap-3 rounded-2xl bg-panel p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-raised font-display text-base font-semibold text-limetext">
              {i + 1}
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="flex items-center gap-1.5 font-medium">
                <Icon name={s.icon as "tag"} className="size-4 text-muted" /> {s.title}
              </span>
              <span className="text-muted">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>

      <TagsBoard tags={library.tags} folders={library.folders} foldersReady={library.folders_ready} />
    </main>
  );
}
