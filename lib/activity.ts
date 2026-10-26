export type MessageRow = { created_at: string; role: string; from_owner: boolean | null };

// The trend can show 7, 14 or 30 days and compares each with the equal stretch before it, so 60 days are read.
export const TREND_DAYS = 30;
export const ACTIVITY_DAYS = TREND_DAYS * 2;

// Turns two months of messages into what the Inicio charts draw, in the person's own time zone: per day (all 60),
// and per hour, weekday and answerer over the most recent 30 days.
export function buildActivity(rows: MessageRow[], tz: string) {
  const days = ACTIVITY_DAYS;
  const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: tz });
  const dayLabel = new Intl.DateTimeFormat("es", { timeZone: tz, day: "numeric", month: "short" });
  const hourOf = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" });
  const weekdayOf = new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short" });
  const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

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
  const byWeekday = new Array<number>(7).fill(0);
  let bot = 0;
  let owner = 0;

  for (const r of rows) {
    const d = new Date(r.created_at);
    const i = index.get(dayKey.format(d));
    if (i === undefined) continue;
    const recent = i >= days - TREND_DAYS;
    if (r.role === "user") {
      received[i]++;
      if (recent) {
        byHour[Number(hourOf.format(d)) % 24]++;
        byWeekday[Math.max(0, WEEKDAYS.indexOf(weekdayOf.format(d)))]++;
      }
    } else {
      sent[i]++;
      if (recent) {
        if (r.from_owner) owner++;
        else bot++;
      }
    }
  }

  return { labels, received, sent, byHour, byWeekday, bot, owner };
}
