import Link from "next/link";

// The free trial has its own page, so nobody mistakes it for signing up or logging in.
export function DemoButton({ className }: { className: string }) {
  return (
    <Link href="/prueba" className={className}>
      Probar gratis 48 horas
    </Link>
  );
}
