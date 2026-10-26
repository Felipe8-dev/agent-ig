export type MessageRow = { created_at: string; role: string; from_owner: boolean | null };

export const ACTIVITY_DAYS = 14;

// Turns the last two weeks of messages into what the Inicio charts draw, in the person's own time zone:
// per day, per hour, and who answered.
export function buildActivity(rows: MessageRow[], tz: string, days = ACTIVITY_DAYS) {
  const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: tz });
  const dayLabel = new Intl.DateTimeFormat("es", { timeZone: tz, day: "numeric", month: "short" });
  const hourOf = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" });

  const keys: string[] = [];
  const labels: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000);
    keys.push(dayKey.format(d));
    labels.push(dayLabel.format(d).replace(".", ""));
  }
  const index = new Map(keys.map((k, i) => [k, i]));

  const received = new Array<number>(days).fill(0);
  const sent = new Array<number>(days).fill(0);
  const byHour = new Array<number>(24).fill(0);
  let bot = 0;
  let owner = 0;

  for (const r of rows) {
    const d = new Date(r.created_at);
    const i = index.get(dayKey.format(d));
    if (i === undefined) continue;
    if (r.role === "user") {
      received[i]++;
      byHour[Number(hourOf.format(d)) % 24]++;
    } else if (r.from_owner) {
      sent[i]++;
      owner++;
    } else {
      sent[i]++;
      bot++;
    }
  }

  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  return { labels, received, sent, byHour, bot, owner, totalReceived: sum(received), totalSent: sum(sent) };
}
