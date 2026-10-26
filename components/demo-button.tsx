import { startDemo } from "@/app/demo/actions";
import { SubmitButton } from "./submit-button";

// Starts the free demo with one click: no email, no password.
export function DemoButton({ className }: { className: string }) {
  return (
    <form action={startDemo}>
      <SubmitButton className={className}>Probar demo gratis</SubmitButton>
    </form>
  );
}
