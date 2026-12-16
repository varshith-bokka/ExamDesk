import { format } from "date-fns";

export const fmtDateTime = (iso: string) => format(new Date(iso), "d MMM yyyy, h:mm a");
export const fmtDate = (iso: string) => format(new Date(iso), "d MMM yyyy");
export const fmtPct = (n: number) => `${Math.round(n * 10) / 10}%`;
export const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();

/** ISO string -> value for <input type="datetime-local"> in the visitor's time zone. */
export const toLocalInput = (iso: string) => format(new Date(iso), "yyyy-MM-dd'T'HH:mm");
export const fromLocalInput = (v: string) => new Date(v).toISOString();

export function fmtClock(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}
