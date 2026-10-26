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

// Instagram only lets a business message a customer within 24 hours of the customer's last message.
export const REPLY_WINDOW_MS = 24 * 60 * 60 * 1000;
// After the owner answers, the bot stays quiet in that chat for this long.
export const TAKEOVER_MS = 12 * 60 * 60 * 1000;

// When replies stop being allowed, or null if the customer never wrote or the window already closed.
export function replyDeadline(lastCustomerAt: string | null | undefined) {
  if (!lastCustomerAt) return null;
  const end = Date.parse(lastCustomerAt) + REPLY_WINDOW_MS;
  return end > Date.now() ? new Date(end).toISOString() : null;
}
