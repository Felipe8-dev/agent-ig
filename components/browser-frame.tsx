import { Icon } from "./icons";

// The top of a browser window, for showing the panel on the landing page.
export function BrowserBar({ title, path }: { title: string; path: string }) {
  return (
    <div aria-hidden className="bg-[#161616]">
      <div className="flex items-end gap-3 px-4 pt-3">
        <span className="flex gap-2 self-center pb-2">
          <span className="size-3 rounded-full bg-[#ff5f57]" />
          <span className="size-3 rounded-full bg-[#febc2e]" />
          <span className="size-3 rounded-full bg-[#28c840]" />
        </span>
        <span className="ml-2 flex w-56 min-w-0 items-center gap-2 rounded-t-xl bg-panel px-3 py-2 text-xs text-white">
          <span className="size-3.5 shrink-0 rounded bg-lime" />
          <span className="truncate">AgentIG · {title}</span>
        </span>
        <Icon name="plus" className="mb-2 size-4 text-muted" />
      </div>
      <div className="flex items-center gap-3 border-b border-line bg-panel px-4 py-2.5 text-muted">
        <Icon name="arrowLeft" className="size-4" />
        <Icon name="arrowRight" className="hidden size-4 opacity-50 sm:block" />
        <svg viewBox="0 0 24 24" className="hidden size-4 sm:block" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9M19.5 4.5V9H15" />
        </svg>
        <span className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-raised px-3.5 py-1.5 text-xs">
          <Icon name="lock" className="size-3.5" />
          <span className="truncate">
            <span className="text-white">agent-ig-red.vercel.app</span>
            {path}
          </span>
        </span>
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-raised text-[11px] font-semibold text-limetext">D</span>
      </div>
    </div>
  );
}
