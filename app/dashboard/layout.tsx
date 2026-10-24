import { Suspense } from "react";
import { Logo } from "@/components/ui";
import { TimeZoneCookie } from "@/components/timezone-cookie";
import { requireUser } from "@/lib/supabase/server";
import { signOut } from "./actions";
import { SidebarNav } from "./sidebar-nav";

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="flex flex-1">
      <TimeZoneCookie />
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-8 border-r border-line bg-panel/50 p-4 lg:flex">
        <div className="px-2 pt-1">
          <Logo href="/dashboard" />
        </div>
        <Suspense fallback={<NavSkeleton />}>
          <NavWithCounts />
        </Suspense>
        <div className="mt-auto">
          <Suspense fallback={<div className="h-14 rounded-xl bg-raised" />}>
            <UserCard />
          </Suspense>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex flex-col gap-3 border-b border-line bg-ink/90 px-4 py-3 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between">
            <Logo href="/dashboard" />
            <form action={signOut}>
              <button className="text-sm text-muted hover:text-white">Salir</button>
            </form>
          </div>
          <Suspense fallback={<NavSkeleton horizontal />}>
            <NavWithCounts horizontal />
          </Suspense>
        </header>
        {children}
      </div>
    </div>
  );
}

function NavSkeleton({ horizontal }: { horizontal?: boolean }) {
  return (
    <div className={horizontal ? "flex gap-1" : "flex flex-col gap-1"}>
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={`h-9 rounded-xl bg-raised/50 ${horizontal ? "w-24" : ""}`} />
      ))}
    </div>
  );
}

async function NavWithCounts({ horizontal }: { horizontal?: boolean }) {
  const { supabase } = await requireUser();
  const { count } = await supabase
    .from("conversations")
    .select("id", { count: "exact", head: true })
    .eq("last_sender", "customer");
  return <SidebarNav pending={count ?? 0} horizontal={horizontal} />;
}

async function UserCard() {
  const { user } = await requireUser();
  const email = user.email ?? "";
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-ink p-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-lime text-sm font-semibold uppercase text-ink">
        {email.slice(0, 1)}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm">{email.split("@")[0]}</span>
        <form action={signOut}>
          <button className="text-xs text-muted hover:text-lime">Cerrar sesión</button>
        </form>
      </div>
    </div>
  );
}
