export type ContactMessage = { role: string; from_owner: boolean | null; created_at: string; content: string };

// What a contact's activity adds up to, from its messages in time order.
export function summarizeMessages(rows: ContactMessage[]) {
  let fromCustomer = 0;
  let fromBot = 0;
  let fromOwner = 0;
  const waits: number[] = [];
  let waitingSince: number | null = null;

  for (const m of rows) {
    const at = Date.parse(m.created_at);
    if (m.role === "user") {
      fromCustomer++;
      // The wait starts at the first customer message nobody has answered yet.
      if (waitingSince === null) waitingSince = at;
    } else {
      if (m.from_owner) fromOwner++;
      else fromBot++;
      if (waitingSince !== null) {
        waits.push(at - waitingSince);
        waitingSince = null;
      }
    }
  }

  return {
    total: rows.length,
    fromCustomer,
    fromBot,
    fromOwner,
    firstAt: rows[0]?.created_at ?? null,
    lastAt: rows[rows.length - 1]?.created_at ?? null,
    avgReplyMs: waits.length ? waits.reduce((a, b) => a + b, 0) / waits.length : null,
  };
}

// "45 s", "12 min", "2 h 5 min".
export function formatDuration(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h} h ${m % 60} min` : `${h} h`;
}
