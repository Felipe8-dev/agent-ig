import Link from "next/link";
import { Icon } from "./icons";

// Page size and page buttons for a list. The links are built by the caller, so it works for any list.
export function Pager({
  sizes,
  size,
  page,
  total,
  shown,
  href,
}: {
  sizes: readonly number[];
  size: number;
  page: number;
  total: number;
  shown: number;
  href: (size: number, page: number) => string;
}) {
  const pages = Math.max(1, Math.ceil(total / size));
  const from = (page - 1) * size;
  const step = (to: number, label: string, icon: "arrowLeft" | "arrowRight", disabled: boolean, end?: boolean) => {
    const cls = "inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-3 transition";
    const body = (
      <>
        {!end && <Icon name={icon} className="size-3.5" />}
        {label}
        {end && <Icon name={icon} className="size-3.5" />}
      </>
    );
    return disabled ? (
      <span aria-disabled className={`${cls} cursor-not-allowed text-zinc-600`}>
        {body}
      </span>
    ) : (
      <Link href={href(size, to)} className={`${cls} text-white hover:bg-raised`}>
        {body}
      </Link>
    );
  };

  return (
    <nav aria-label="Paginación" className="flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3 text-muted">
        <span>Mostrar</span>
        <div role="group" aria-label="Por página" className="flex gap-1">
          {sizes.map((s) => (
            <Link
              key={s}
              href={href(s, 1)}
              aria-current={s === size ? "true" : undefined}
              className={`grid h-8 min-w-10 place-items-center rounded-lg px-2.5 tabular-nums transition ${
                s === size ? "bg-raised font-medium text-white" : "hover:bg-raised/60 hover:text-white"
              }`}
            >
              {s}
            </Link>
          ))}
        </div>
        <span className="tabular-nums">
          {shown ? `${from + 1}–${from + shown}` : "0"} de {total}
        </span>
      </div>
      {pages > 1 && (
        <div className="flex items-center gap-2">
          {step(page - 1, "Anterior", "arrowLeft", page <= 1)}
          <span className="px-2 tabular-nums text-muted">
            Página {page} de {pages}
          </span>
          {step(page + 1, "Siguiente", "arrowRight", page >= pages, true)}
        </div>
      )}
    </nav>
  );
}
