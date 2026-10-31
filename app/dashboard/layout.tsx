import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { ContentShell } from "@/components/nav-pending";
import { SubmitButton } from "@/components/submit-button";
import { Logo } from "@/components/ui";
import { TimeZoneCookie } from "@/components/timezone-cookie";
import { demoHoursLeft, isDemoUser } from "@/lib/demo";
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
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-6 overflow-y-auto bg-panel p-4 lg:flex">
        <div className="px-2 pt-1">
          <Logo href="/dashboard" />
        </div>
        <Suspense fallback={<div className="h-[72px] rounded-2xl bg-raised/60" />}>
          <BotStatus />
        </Suspense>
        <Suspense fallback={<NavSkeleton />}>
          <NavWithCounts />
        </Suspense>
        <div className="mt-auto">
          <Suspense fallback={<div className="h-16 rounded-2xl bg-raised/60" />}>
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
        <Suspense>
          <DemoNotice />
        </Suspense>
        <ContentShell>{children}</ContentShell>
      </div>
    </div>
  );
}

function NavSkeleton({ horizontal }: { horizontal?: boolean }) {
  return (
    <div className={horizontal ? "flex gap-1" : "flex flex-col gap-1"}>
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={`h-12 rounded-2xl bg-raised/50 ${horizontal ? "w-28" : ""}`} />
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

// The state of the thing the panel is for: is a bot answering right now?
async function BotStatus() {
  const { supabase, user } = await requireUser();
  if (isDemoUser(user)) {
    return (
      <Link
        href="/dashboard/bots"
        className="flex items-center gap-3 rounded-2xl bg-raised p-3.5 transition hover:ring-1 hover:ring-line"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lime text-ink">
          <Icon name="bot" className="size-5" />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold">Modo prueba</span>
          <span className="truncate text-xs text-muted">Pruebas tus bots en el panel</span>
        </span>
      </Link>
    );
  }
  const { data: bots } = await supabase.from("bots").select("id, name, active");
  const active = bots?.filter((b) => b.active) ?? [];
  const on = active.length > 0;
  return (
    <Link
      href={on ? "/dashboard/bots" : "/dashboard/empezar"}
      className="group flex items-center gap-3 rounded-2xl bg-raised p-3.5 transition hover:ring-1 hover:ring-line"
    >
      <span className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-panel">
        <Icon name="bot" className={`size-5 ${on ? "text-limetext" : "text-muted"}`} />
        <span
          className={`absolute -right-0.5 -top-0.5 size-3 rounded-full ring-2 ring-raised ${on ? "bg-lime" : "bg-zinc-600"}`}
          aria-hidden
        />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-semibold">
          {on ? (active.length === 1 ? active[0].name : `${active.length} bots activos`) : "Sin bot activo"}
        </span>
        <span className="truncate text-xs text-muted">{on ? "Respondiendo tus DMs" : "Actívalo para responder"}</span>
      </span>
    </Link>
  );
}

// Stays in view while scrolling, so nobody builds something here thinking it will stay.
async function DemoNotice() {
  const { user } = await requireUser();
  if (!isDemoUser(user)) return null;
  const hours = demoHoursLeft(user);
  return (
    <div className="z-10 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-raised px-4 py-2.5 text-sm lg:sticky lg:top-0 lg:px-8">
      <span className="rounded-md bg-lime px-2 py-0.5 text-xs font-semibold text-ink">Modo prueba</span>
      <span className="text-muted">
        {hours > 1 ? `Esta cuenta se elimina con todos sus datos en ${hours} horas.` : "Esta cuenta se elimina con todos sus datos muy pronto."}
      </span>
      <Link href="/dashboard/quedarme" className="font-medium text-limetext hover:underline">
        Crear mi cuenta definitiva
      </Link>
    </div>
  );
}

async function UserCard() {
  const { user } = await requireUser();
  const email = user.email ?? (isDemoUser(user) ? "Cuenta de demostración" : "");
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-raised p-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-panel font-display text-lg font-semibold uppercase text-limetext ring-1 ring-line">
        {(isDemoUser(user) ? "P" : email).slice(0, 1)}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold">{isDemoUser(user) ? "Modo prueba" : email.split("@")[0]}</span>
        <span className="truncate text-xs text-muted">{email}</span>
      </span>
      <form action={signOut}>
        <SubmitButton
          className="grid size-9 place-items-center rounded-xl text-muted transition hover:bg-panel hover:text-white"
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
        >
          <Icon name="logout" className="size-4" />
        </SubmitButton>
      </form>
    </div>
  );
}
