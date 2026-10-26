import Link from "next/link";
import { Icon } from "@/components/icons";
import { requireUser } from "@/lib/supabase/server";
import { PROVIDERS } from "@/lib/providers";
import { accountAvatars } from "../account-avatars";
import { BotForm } from "../[id]/bot-form";

// A new bot is only created when its configuration is complete, so nothing half-made ever lands in the list.
export default async function NewBotPage() {
  const { supabase, user } = await requireUser();
  const { data: accounts } = await supabase.from("ig_accounts").select("id, username").order("created_at");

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
    ig_account_id: null,
  };

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-8 lg:px-8 lg:py-10">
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
            Completa las tres secciones. El bot se crea cuando todo está configurado; después podrás subir documentos y
            probarlo.
          </p>
        </div>
      </header>
      <BotForm
        mode="create"
        bot={blank}
        accounts={accounts ?? []}
        documents={[]}
        avatars={accountAvatars(user.id, accounts ?? [])}
      />
    </main>
  );
}
