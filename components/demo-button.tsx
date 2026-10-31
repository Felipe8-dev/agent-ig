import Link from "next/link";

// The free trial has its own page, so nobody mistakes it for signing up or logging in.
// A spark runs around its edge (Magic UI's Shimmer Button, in plain CSS), so it is the one thing on the page that moves
// without being asked.
export function DemoButton({ className }: { className: string }) {
  return (
    <Link href="/prueba" className={`btn-spark ${className}`}>
      <span className="btn-spark-trail" aria-hidden>
        <span />
      </span>
      Probar gratis 48 horas
    </Link>
  );
}
