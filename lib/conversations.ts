// True while the owner is handling the chat by hand and the bot must stay quiet.
export function isPaused(pausedUntil: string | null) {
  return pausedUntil !== null && Date.parse(pausedUntil) > Date.now();
}

export function customerName(c: { customer_name: string | null; customer_username: string | null; ig_sender_id: string }) {
  return c.customer_name || (c.customer_username ? `@${c.customer_username}` : `Cliente ${c.ig_sender_id.slice(-6)}`);
}

// "Pause indefinitely" is stored as a far-future date rather than 'infinity', which JS can't parse back.
export const PAUSE_FOREVER_YEAR = "9999";
export const PAUSE_FOREVER = `${PAUSE_FOREVER_YEAR}-12-31T00:00:00Z`;
