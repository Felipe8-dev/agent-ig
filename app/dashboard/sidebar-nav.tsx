"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icons";
import { NavPending } from "@/components/nav-pending";

const ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard", label: "Dashboard", icon: "home" },
  { href: "/dashboard/conversaciones", label: "Conversaciones", icon: "chat" },
  { href: "/dashboard/bots", label: "Mis bots", icon: "bot" },
  { href: "/dashboard/etiquetas", label: "Etiquetas", icon: "tag" },
  { href: "/dashboard/cuenta", label: "Configuración", icon: "settings" },
];

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  if (href === "/dashboard/bots") return pathname.startsWith("/dashboard/bot");
  return pathname.startsWith(href);
}

export function SidebarNav({ pending = 0, horizontal = false }: { pending?: number; horizontal?: boolean }) {
  const pathname = usePathname();
  return (
    <nav className={horizontal ? "flex gap-1 overflow-x-auto" : "flex flex-col gap-0.5"}>
      {ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
              active ? "bg-raised font-medium text-white" : "text-muted hover:bg-raised/60 hover:text-white"
            }`}
          >
            <Icon name={item.icon} className={`size-[18px] ${active ? "text-limetext" : ""}`} />
            {item.label}
            <span className="ml-auto flex items-center gap-2">
              <NavPending to={item.href} />
              {item.href === "/dashboard/conversaciones" && pending > 0 && (
                <span
                  className="rounded-full bg-lime px-1.5 py-0.5 text-[11px] font-semibold leading-none text-onlime"
                  title={`${pending} sin responder`}
                >
                  {pending}
                </span>
              )}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
