import { Suspense } from "react";
import { Avatar } from "@/components/ui";
import { getProfilePicture } from "@/lib/instagram";
import { createAdminClient } from "@/lib/supabase/admin";

type Props = { userId: string; accountId: string; username: string; size?: string };

// Streams in after the page renders, so a slow Instagram API never blocks the panel.
export function IgAvatar(props: Props) {
  return (
    <Suspense fallback={<Avatar name={props.username} size={props.size} />}>
      <IgAvatarImage {...props} />
    </Suspense>
  );
}

async function IgAvatarImage({ userId, accountId, username, size }: Props) {
  // access_token isn't readable by the user's own client, so read it with the admin client scoped to the owner.
  const db = createAdminClient();
  const { data } = await db
    .from("ig_accounts")
    .select("access_token, demo_source_id")
    .eq("id", accountId)
    .eq("user_id", userId)
    .maybeSingle();
  // A demo mirror holds no token of its own; it shows the photo of the account it mirrors.
  const token = data?.demo_source_id
    ? (await db.from("ig_accounts").select("access_token").eq("id", data.demo_source_id).maybeSingle()).data?.access_token
    : data?.access_token;
  const src = token ? await getProfilePicture(token) : null;
  return <Avatar src={src} name={username} size={size} />;
}
