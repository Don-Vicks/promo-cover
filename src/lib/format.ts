// Display formatting shared by every screen. Naira as ₦ + en-NG, USD to 2 dp, times in WAT.

export const naira = (n: number) => (Math.round(n) < 0 ? "−₦" : "₦") + Math.abs(Math.round(n)).toLocaleString("en-NG");
export const usd = (n: number) => "$" + n.toFixed(2);
/** Compact naira for tight spaces: ₦259k, ₦1.2m, ₦8,500. */
export function nairaShort(n: number): string {
  if (n >= 1_000_000) return "₦" + (n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, "") + "m";
  if (n >= 10_000) return "₦" + Math.round(n / 1000) + "k";
  return naira(n);
}
export const count = (n: number) => n.toLocaleString("en-NG");
export const short = (s: string) => `${s.slice(0, 4)}…${s.slice(-4)}`;

const TZ = "Africa/Lagos";

/** "Sun 6 Dec, 17:30 WAT" */
export function kickoffLabel(iso: string | number, style: "short" | "long" = "short"): string {
  const d = typeof iso === "number" ? new Date(iso) : new Date(iso);
  const opts: Intl.DateTimeFormatOptions =
    style === "long"
      ? { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: TZ }
      : { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: TZ };
  return d.toLocaleString("en-GB", opts) + " WAT";
}

/** "13:42" in WAT */
export const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: TZ });

/** "in 3 h", "in 25 min", "now" */
export function until(ms: number): string {
  if (ms <= 0) return "now";
  const min = Math.round(ms / 60_000);
  if (min < 60) return `in ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 48) return `in ${h} h${min % 60 && h < 6 ? ` ${min % 60} min` : ""}`;
  return `in ${Math.round(h / 24)} days`;
}

/** Strips club suffixes: "Tottenham Hotspur FC" → "Tottenham Hotspur". */
export const clean = (s: string) => s.replace(/\s+(FC|AFC|CF|SC)\b/g, "").trim();

/** "Arsenal FC win" → "Arsenal win"; "Draw" → "it's a draw". For "Free if …". */
export function outcomePhrase(outcome: string): string {
  if (outcome === "Draw") return "it’s a draw";
  return clean(outcome);
}

/** Chance from a micro-USD YES price: 280000 → 28. */
export const chance = (buyYesMicro: number) => Math.round((buyYesMicro / 1_000_000) * 100);
