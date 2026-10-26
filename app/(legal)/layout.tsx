import Link from "next/link";
import { Logo } from "@/components/ui";

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-12 text-zinc-300 [&_h1]:text-3xl [&_h1]:font-semibold [&_h1]:tracking-tight [&_h1]:text-white [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-white [&_p_a]:text-limetext [&_li_a]:text-limetext [&_p_a]:underline [&_li_a]:underline [&_li]:ml-5 [&_li]:list-disc [&_ol_li]:list-decimal">
      <Logo />
      {children}
      <nav className="mt-8 flex gap-4 border-t border-line pt-6 text-sm text-muted">
        <Link href="/privacidad">Privacidad</Link>
        <Link href="/terminos">Términos</Link>
        <Link href="/eliminar-datos">Eliminar datos</Link>
      </nav>
    </main>
  );
}
