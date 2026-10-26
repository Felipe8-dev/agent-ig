import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { ContentShell } from "@/components/nav-pending";
import { SubmitButton } from "@/components/submit-button";
import { Logo } from "@/components/ui";
import { TimeZoneCookie } from "@/components/timezone-cookie";
import { requireUser } from "@/lib/supabase/server";
import { signOut } from "./actions";
import { SidebarNav } from "./sidebar-nav";

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="app-shell flex flex-1 bg-ink text-white">
      {/* Applies the saved theme before the first paint so a light panel never flashes dark. */}
      <script
        dangerouslySetInnerHTML={{
          __html: `try{var t=localStorage.getItem("theme");if(t==="light"||t==="system")document.currentScript.parentElement.setAttribute("data-theme",t)}catch(e){}`,
        }}
      />
      <TimeZoneCookie />
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-8 border-r border-line bg-panel p-4 lg:flex">
        <div className="px-2 pt-1">
          <Logo href="/dashboard" />
        </div>
        <Suspense fallback={<NavSkeleton />}>
          <NavWithCounts />
        </Suspense>
        <div className="mt-auto">
          <Suspense fallback={<div className="h-10 rounded-lg bg-raised" />}>
            <UserCard />
          </Suspense>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex flex-col gap-3 border-b border-line bg-ink px-4 py-3 lg:hidden">
          <div className="flex items-center justify-between">
            <Logo href="/dashboard" />
            <form action={signOut}>
              <SubmitButton className="text-sm text-muted hover:text-white">Salir</SubmitButton>
            </form>
          </div>
          <Suspense fallback={<NavSkeleton horizontal />}>
            <NavWithCounts horizontal />
          </Suspense>
        </header>
        <ContentShell>{children}</ContentShell>
      </div>
    </div>
  );
}

function NavSkeleton({ horizontal }: { horizontal?: boolean }) {
  return (
    <div className={horizontal ? "flex gap-1" : "flex flex-col gap-1"}>
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={`h-9 rounded-lg bg-raised/50 ${horizontal ? "w-24" : ""}`} />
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
    <div className="flex items-center gap-3 border-t border-line px-2 pt-4">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-raised text-sm font-semibold uppercase text-limetext ring-1 ring-line">
        {email.slice(0, 1)}
      </span>
      <span className="min-w-0 flex-1 truncate text-sm">{email.split("@")[0]}</span>
      <form action={signOut}>
        <SubmitButton className="grid size-8 place-items-center rounded-lg text-muted transition hover:bg-raised hover:text-white" aria-label="Cerrar sesión" title="Cerrar sesión">
          <Icon name="logout" className="size-4" />
        </SubmitButton>
      </form>
    </div>
  );
}
