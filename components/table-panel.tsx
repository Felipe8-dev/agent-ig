import { Icon } from "./icons";
import { field } from "./ui";

// The frame every list in the panel shares: a small search box on top, then one panel with the title on the left and
// the main action in the top corner. Below the header go an optional toolbar (folders, filters, selection) and the
// table itself; under the panel, an optional footer (paging).
export function TablePanel({
  title,
  subtitle,
  action,
  search,
  toolbar,
  footer,
  children,
}: {
  title: string;
  subtitle?: React.ReactNode;
  /** The main action, shown in the panel's top corner (usually a "New ..." button). */
  action?: React.ReactNode;
  /** A <SearchField/>, shown above the panel. */
  search?: React.ReactNode;
  /** Anything between the header and the table. */
  toolbar?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4">
      {search}
      <section className="overflow-hidden rounded-2xl border border-line bg-panel">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-6 py-4">
          <div className="flex min-w-0 flex-col gap-0.5">
            <h1 className="text-2xl font-semibold">{title}</h1>
            {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
          </div>
          {action}
        </header>
        {toolbar}
        {children}
      </section>
      {footer}
    </div>
  );
}

// The small search box above a table. Works inside a GET form (give the input a name) or as a controlled field.
export function SearchField({
  className = "",
  ...input
}: React.InputHTMLAttributes<HTMLInputElement> & { "aria-label": string }) {
  return (
    <span className="relative block w-full max-w-[17rem]">
      <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input {...input} className={`${field} truncate py-2 pl-9 ${className}`} />
    </span>
  );
}
