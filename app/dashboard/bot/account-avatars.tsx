import { IgAvatar } from "../ig-avatar";

// The photo of each connected Instagram account, framed in Instagram's gradient, keyed by account id.
export function accountAvatars(userId: string, accounts: { id: string; username: string }[]) {
  return Object.fromEntries(
    accounts.map((a) => [
      a.id,
      <span key={a.id} className="ig-bg shrink-0 rounded-full p-[1.5px]">
        <span className="block rounded-full bg-panel p-px">
          <IgAvatar userId={userId} accountId={a.id} username={a.username} size="size-8" />
        </span>
      </span>,
    ]),
  );
}
