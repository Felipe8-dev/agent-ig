import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/ui";
import { TrialForm } from "./trial-form";

export const metadata: Metadata = { title: "Prueba gratis · AgentIG" };

const included = [
  "Todos los módulos del panel: bots, conversaciones, contactos y etiquetas",
  "Crea y configura tus bots como quieras, y chatea con ellos en el celular de prueba",
  "Una cuenta de Instagram de prueba para que veas cómo queda todo; tus bots se prueban en el panel, no responden por ella",
];

const differences = [
  ["Instagram", "Cuenta de prueba asignada", "Tu propia cuenta"],
  ["Conectar o desconectar", "No disponible", "Disponible"],
  ["Responder DMs reales", "No, se prueba en el panel", "Sí"],
  ["Duración", "48 horas", "Sin vencimiento"],
  ["Tus datos", "Se eliminan al terminar", "Se conservan"],
];

export default function TrialPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="order-2 flex flex-col gap-10 border-t border-line bg-panel px-4 py-10 lg:order-1 lg:justify-between lg:border-r lg:border-t-0 lg:p-12">
        <div className="hidden lg:block">
          <Logo />
        </div>
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-3">
            <h2 className="text-2xl font-semibold tracking-tight lg:text-3xl">Qué incluye la prueba</h2>
            <ul className="flex flex-col gap-3">
              {included.map((item) => (
                <li key={item} className="flex gap-3 text-sm text-muted">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-lime" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-line">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-xs text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium"><span className="sr-only">Característica</span></th>
                  <th className="px-4 py-3 font-medium text-amber-300">Prueba gratis</th>
                  <th className="px-4 py-3 font-medium text-limetext">Cuenta definitiva</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {differences.map(([label, trial, full]) => (
                  <tr key={label}>
                    <th scope="row" className="px-4 py-3 font-medium">{label}</th>
                    <td className="px-4 py-3 text-muted">{trial}</td>
                    <td className="px-4 py-3 text-muted">{full}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="hidden text-sm text-zinc-600 lg:block">© AgentIG</p>
      </aside>

      <main className="order-1 flex flex-col items-center justify-center px-4 py-12 lg:order-2">
        <div className="mb-10 lg:hidden">
          <Logo />
        </div>
        <Suspense>
          <TrialForm />
        </Suspense>
      </main>
    </div>
  );
}
