"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icons";
import { NavPending } from "@/components/nav-pending";

type Item = { href: string; label: string; icon: IconName };

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: "General",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: "home" },
      { href: "/dashboard/conversaciones", label: "Conversaciones", icon: "chat" },
      { href: "/dashboard/contactos", label: "Contactos", icon: "users" },
      { href: "/dashboard/bots", label: "Mis bots", icon: "bot" },
    ],
  },
  { title: "Organización", items: [{ href: "/dashboard/etiquetas", label: "Etiquetas", icon: "tag" }] },
  { title: "Cuenta", items: [{ href: "/dashboard/cuenta", label: "Configuración", icon: "settings" }] },
];

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  if (href === "/dashboard/bots") return pathname.startsWith("/dashboard/bot");
  return pathname.startsWith(href);
}

export function SidebarNav({ pending = 0, horizontal = false }: { pending?: number; horizontal?: boolean }) {
  const pathname = usePathname();

  function link(item: Item) {
    const active = isActive(pathname, item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={`group flex shrink-0 items-center gap-3 rounded-2xl p-1.5 pr-3 text-sm transition ${
          active ? "bg-raised font-medium text-white" : "text-muted hover:bg-raised/60 hover:text-white"
        }`}
      >
        <span
          className={`grid size-9 shrink-0 place-items-center rounded-xl transition ${
            active ? "bg-lime text-onlime shadow-sm" : "text-muted group-hover:text-white"
          }`}
        >
          <Icon name={item.icon} className="size-[18px]" />
        </span>
        {item.label}
        <span className="ml-auto flex items-center gap-2">
          <NavPending to={item.href} />
          {item.href === "/dashboard/conversaciones" && pending > 0 && (
            <span
              className="min-w-5 rounded-full bg-lime px-1.5 py-0.5 text-center text-[11px] font-semibold leading-none text-onlime"
              title={`${pending} sin responder`}
            >
              {pending}
            </span>
          )}
        </span>
      </Link>
    );
  }

  if (horizontal) {
    return <nav className="flex gap-1 overflow-x-auto">{GROUPS.flatMap((g) => g.items).map(link)}</nav>;
  }

  return (
    <nav className="flex flex-col gap-5" aria-label="Principal">
      {GROUPS.map((g) => (
        <div key={g.title} className="flex flex-col gap-1">
          <p className="px-3 pb-1 text-xs font-medium text-muted">{g.title}</p>
          {g.items.map(link)}
        </div>
      ))}
    </nav>
  );
}
