import Link from "next/link";
import { Icon } from "@/components/icons";
import { ensureDemoAccount, isDemoUser } from "@/lib/demo";
import { requireUser } from "@/lib/supabase/server";
import { PROVIDERS } from "@/lib/providers";
import { accountAvatars } from "../account-avatars";
import { BotWorkspace } from "../[id]/bot-workspace";

// A new bot is only created when its configuration is complete, so nothing half-made ever lands in the list.
// The phone is here from the start: it tests what is on the form, even before the bot exists.
export default async function NewBotPage() {
  const { supabase, user } = await requireUser();
  if (isDemoUser(user)) await ensureDemoAccount(user.id);
  const { data: accounts } = await supabase.from("ig_accounts").select("id, username, is_demo").order("created_at");

  const blank = {
    id: "",
    name: "",
    context: "",
    tone: "",
    rules: "",
    reply_length: "short",
    provider: "groq",
    model: PROVIDERS.groq.models[0],
    has_api_key: false,
    active: false,
    // A demo visitor starts with the showcase account already picked: the point is seeing it connected.
    ig_account_id: accounts?.find((a) => a.is_demo)?.id ?? null,
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 lg:px-8 lg:py-10">
      <header className="flex flex-col gap-4">
        <Link
          href="/dashboard/bots"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted transition hover:text-white"
        >
          <Icon name="arrowLeft" className="size-4" /> Mis bots
        </Link>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-semibold">Crear bot</h1>
          <p className="text-muted">
            Tres pasos: entrenamiento, modelo de IA y la cuenta de Instagram. El bot se crea cuando todo está completo, y
            mientras tanto puedes probarlo en el celular.
          </p>
        </div>
      </header>
      <BotWorkspace
        mode="create"
        bot={blank}
        accounts={accounts ?? []}
        documents={[]}
        avatars={accountAvatars(user.id, accounts ?? [])}
      />
    </main>
  );
}
