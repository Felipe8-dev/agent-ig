export type Column<T> = {
  key: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  align?: "left" | "right";
  /** Hide the column on screens narrower than this breakpoint. */
  from?: "sm" | "md" | "lg";
  className?: string;
};

export type Selection = {
  selected: string[];
  /** Ticks or unticks one row. */
  onToggle: (id: string) => void;
  /** Ticks every shown row, or clears them when all are ticked. */
  onToggleAll: () => void;
};

const FROM = { sm: "hidden sm:table-cell", md: "hidden md:table-cell", lg: "hidden lg:table-cell" } as const;

// The table of every list in the panel: header row on a raised band, thin row rules, tick boxes when the rows can be
// selected, and a last column for the row's menu. It has no state of its own: the page decides the rows, the
// selection and the empty message.
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  rowLabel,
  selection,
  actions,
  rowClassName,
  empty,
  minWidth = 640,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  /** A short name for a row, read by screen readers on its tick box and menu. */
  rowLabel?: (row: T) => string;
  selection?: Selection;
  /** The row's menu (usually the three dots), shown in the last column. */
  actions?: (row: T) => React.ReactNode;
  rowClassName?: (row: T) => string;
  empty: React.ReactNode;
  minWidth?: number;
}) {
  const ids = rows.map(rowKey);
  const allOn = selection && rows.length > 0 && ids.every((id) => selection.selected.includes(id));
  const span = columns.length + (selection ? 1 : 0) + (actions ? 1 : 0);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm" style={{ minWidth }}>
        <thead>
          <tr className="border-b border-line text-muted">
            {selection && (
              <th className="w-14 py-3 pl-6">
                <input
                  type="checkbox"
                  checked={Boolean(allOn)}
                  onChange={selection.onToggleAll}
                  disabled={rows.length === 0}
                  aria-label="Seleccionar todo"
                  className="size-[18px] cursor-pointer accent-lime"
                />
              </th>
            )}
            {columns.map((c, i) => (
              <th
                key={c.key}
                className={`py-3 font-medium ${i === 0 && !selection ? "px-6" : "px-3"} ${
                  c.align === "right" ? "text-right" : ""
                } ${c.from ? FROM[c.from] : ""} ${c.className ?? ""}`}
              >
                {c.header}
              </th>
            ))}
            {actions && (
              <th className="w-14 py-3 pr-4">
                <span className="sr-only">Acciones</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const id = rowKey(row);
            const on = selection?.selected.includes(id);
            return (
              <tr
                key={id}
                className={`border-b border-line transition last:border-b-0 ${
                  on ? "bg-raised" : "hover:bg-raised/50"
                } ${rowClassName?.(row) ?? ""}`}
              >
                {selection && (
                  <td className="py-3 pl-6">
                    <input
                      type="checkbox"
                      checked={Boolean(on)}
                      onChange={() => selection.onToggle(id)}
                      aria-label={`Seleccionar ${rowLabel?.(row) ?? "fila"}`}
                      className="size-[18px] cursor-pointer accent-lime"
                    />
                  </td>
                )}
                {columns.map((c, i) => (
                  <td
                    key={c.key}
                    className={`py-3 ${i === 0 && !selection ? "px-6" : "px-3"} ${c.align === "right" ? "text-right" : ""} ${
                      c.from ? FROM[c.from] : ""
                    } ${c.className ?? ""}`}
                  >
                    {c.cell(row)}
                  </td>
                ))}
                {actions && <td className="py-3 pr-4 text-right">{actions(row)}</td>}
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={span} className="px-6 py-14 text-center">
                {empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// The title and hint of an empty table, in the same shape everywhere.
export function EmptyRows({
  title,
  hint,
  illustration,
  action,
}: {
  title: string;
  hint?: React.ReactNode;
  /** A drawing for a list that has nothing yet; a search with no matches goes without it. */
  illustration?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-4">
      {illustration}
      <div>
        <p className="font-medium">{title}</p>
        {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      </div>
      {action}
    </div>
  );
}
