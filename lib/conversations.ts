// True while the owner is handling the chat by hand and the bot must stay quiet.
export function isPaused(pausedUntil: string | null) {
  return pausedUntil !== null && Date.parse(pausedUntil) > Date.now();
}
