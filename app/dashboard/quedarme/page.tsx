import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { btnSecondary, card } from "@/components/ui";
import { isDemoUser } from "@/lib/demo";
import { requireUser } from "@/lib/supabase/server";
import { ConvertForm } from "./convert-form";

export const metadata: Metadata = { title: "Crear mi cuenta · AgentIG" };

const changes = [
  "Tu cuenta deja de ser temporal y no se elimina.",
  "Conservas los bots y la información que ya configuraste.",
  "La cuenta de Instagram de prueba se quita y conectas la tuya en la guía.",
];

export default async function KeepAccountPage() {
  const { user } = await requireUser();
  if (!isDemoUser(user)) redirect("/dashboard/cuenta");
  // Trials from before email confirmation have no address to keep.
  if (user.is_anonymous) redirect("/login?modo=registro");

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-8 lg:py-10">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-semibold">¿Quieres crear tu cuenta definitiva?</h1>
        <p className="text-muted">
          Será con el correo <span className="text-white">{user.email}</span>. Primero crea tu contraseña y luego te
          guiamos paso a paso para configurarla.
        </p>
      </header>

      <ul className="flex flex-col gap-3">
        {changes.map((text) => (
          <li key={text} className="flex items-start gap-3 text-sm text-muted">
            <Icon name="check" className="mt-0.5 size-4 text-limetext" />
            {text}
          </li>
        ))}
      </ul>

      <section className={`${card} flex flex-col gap-4 p-6`}>
        <h2 className="text-lg font-semibold">Crea tu contraseña</h2>
        <ConvertForm />
      </section>

      <Link href="/dashboard" className={`${btnSecondary} w-fit`}>
        Seguir en modo prueba
      </Link>
    </main>
  );
}
