"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/dashboard", label: "Inicio", icon: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  {
    href: "/dashboard/conversaciones",
    label: "Conversaciones",
    icon: "M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
  },
  {
    href: "/dashboard/bots",
    label: "Mis bots",
    icon: "M12 3v3M7 9h10a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3Zm2 5h.01M15 14h.01",
  },
  {
    href: "/dashboard/cuenta",
    label: "Mi cuenta",
    icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9a8 8 0 0 1 16 0",
  },
];

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  if (href === "/dashboard/bots") return pathname.startsWith("/dashboard/bot");
  return pathname.startsWith(href);
}

export function SidebarNav({ pending = 0, horizontal = false }: { pending?: number; horizontal?: boolean }) {
  const pathname = usePathname();
  return (
    <nav className={horizontal ? "flex gap-1 overflow-x-auto" : "flex flex-col gap-1"}>
      {ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${
              active ? "bg-lime/10 font-medium text-lime" : "text-muted hover:bg-raised hover:text-white"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="size-[18px] shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d={item.icon} />
            </svg>
            {item.label}
            {item.href === "/dashboard/conversaciones" && pending > 0 && (
              <span className="ml-auto rounded-full bg-lime px-1.5 py-0.5 text-[11px] font-semibold leading-none text-ink">
                {pending}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
