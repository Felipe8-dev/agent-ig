import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/ui";
import { requireUser } from "@/lib/supabase/server";
import { signOut } from "./actions";

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-ink/80 backdrop-blur">
        <nav className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-8">
            <Logo href="/dashboard" />
            <div className="hidden items-center gap-1 text-sm sm:flex">
              <Link href="/dashboard" className="rounded-lg px-3 py-1.5 text-muted hover:bg-panel hover:text-white">
                Panel
              </Link>
              <Link href="/dashboard/cuenta" className="rounded-lg px-3 py-1.5 text-muted hover:bg-panel hover:text-white">
                Mi cuenta
              </Link>
            </div>
          </div>
          <Suspense fallback={<span className="size-8 rounded-full bg-panel" />}>
            <UserMenu />
          </Suspense>
        </nav>
      </header>
      {children}
    </div>
  );
}

async function UserMenu() {
  const { user } = await requireUser();
  const email = user.email ?? "";
  return (
    <div className="flex items-center gap-3">
      <Link href="/dashboard/cuenta" className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-3 hover:bg-panel">
        <span className="grid size-8 place-items-center rounded-full bg-lime text-sm font-semibold uppercase text-ink">
          {email.slice(0, 1)}
        </span>
        <span className="hidden max-w-48 truncate text-sm text-muted md:inline">{email}</span>
      </Link>
      <form action={signOut}>
        <button className="rounded-lg px-3 py-1.5 text-sm text-muted hover:bg-panel hover:text-white">Salir</button>
      </form>
    </div>
  );
}
