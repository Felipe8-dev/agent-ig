import { redirect } from "next/navigation";

// Conversations now live in the shared inbox.
export default async function ConversationPage(props: PageProps<"/dashboard/bot/[id]/c/[cid]">) {
  const { cid } = await props.params;
  redirect(`/dashboard/conversaciones?c=${cid}`);
}
