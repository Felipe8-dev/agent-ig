import "server-only";
import { cookies } from "next/headers";

const DEFAULT_TZ = "America/Bogota";

// The browser stores its time zone in a cookie (see TimeZoneCookie), so "hoy" and "ayer" match the user's day.
export async function getTimeZone() {
  const tz = (await cookies()).get("tz")?.value;
  if (!tz) return DEFAULT_TZ;
  try {
    new Intl.DateTimeFormat("es", { timeZone: tz });
    return tz;
  } catch {
    return DEFAULT_TZ;
  }
}

function offsetMs(tz: string, date: Date) {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "longOffset" })
    .formatToParts(date)
    .find((p) => p.type === "timeZoneName")?.value;
  const m = name?.match(/GMT([+-])(\d{2}):(\d{2})/);
  if (!m) return 0;
  const ms = (Number(m[2]) * 60 + Number(m[3])) * 60_000;
  return m[1] === "+" ? ms : -ms;
}

export function startOfDay(tz: string, daysAgo = 0) {
  const now = new Date();
  const offset = offsetMs(tz, now);
  const local = new Date(now.getTime() + offset);
  local.setUTCHours(0, 0, 0, 0);
  local.setUTCDate(local.getUTCDate() - daysAgo);
  return new Date(local.getTime() - offset);
}

export function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 3_600_000);
}

export function formatDateTime(iso: string, tz: string) {
  return new Date(iso).toLocaleString("es", { timeZone: tz, dateStyle: "medium", timeStyle: "short" });
}

export function formatTime(iso: string, tz: string) {
  return new Date(iso).toLocaleTimeString("es", { timeZone: tz, hour: "2-digit", minute: "2-digit" });
}

// Compact inbox timestamp: "ahora", "hace 5 min", "14:32", "Ayer", "lun", "12/10/26".
export function formatRelative(iso: string, tz: string) {
  const t = Date.parse(iso);
  const diff = Date.now() - t;
  if (diff < 60_000) return "ahora";
  if (diff < 3_600_000) return `hace ${Math.floor(diff / 60_000)} min`;
  if (t >= startOfDay(tz).getTime()) return formatTime(iso, tz);
  if (t >= startOfDay(tz, 1).getTime()) return "Ayer";
  if (t >= startOfDay(tz, 6).getTime()) return new Date(iso).toLocaleDateString("es", { timeZone: tz, weekday: "short" });
  return new Date(iso).toLocaleDateString("es", { timeZone: tz, day: "2-digit", month: "2-digit", year: "2-digit" });
}
