// A customer's ticket for one order. It travels as a link (no server, no
// database): the shop sends it by WhatsApp, the customer keeps it on their
// phone, and its QR code opens the redeem screen on the shop's own device.
// Names and phone numbers are never in it.

import { sameTeam } from "./espn.ts";

export type Ticket = {
  v: 1;
  p: string; // promo id (the shop's device looks it up locally)
  c: string; // order id: the redeem code
  s: string; // shop name
  o: string; // outcome, e.g. "Arsenal FC win" or "Draw"
  h: string; // home team
  a: string; // away team
  k: number; // kickoff, Unix seconds
  n: number; // ticket number
  of: number; // most orders in the promo
  g: number; // what this customer gets back, whole naira
  y?: "c" | "v"; // payout: cash back (default) or a voucher for the next visit
  d?: number; // voucher days after the match
  rc?: string; // receipt (memo signature), when the shop has one
  dm?: "p" | "w" | "l"; // demo only: simulated result (pending, won, lost); the page says it is a demo
};

const b64url = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const unb64url = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

export function encodeTicket(t: Ticket): string {
  return b64url(JSON.stringify(t));
}

export function decodeTicket(raw: string | undefined | null): Ticket | null {
  if (!raw || raw.length > 1500) return null;
  try {
    const t = JSON.parse(unb64url(raw)) as Ticket;
    if (t.v !== 1) return null;
    const strs = [t.p, t.c, t.s, t.o, t.h, t.a];
    if (!strs.every((x) => typeof x === "string" && x.length > 0 && x.length <= 80)) return null;
    if (!/^[0-9a-f]{6,32}$/.test(t.c) || !/^[0-9a-zA-Z_-]{1,40}$/.test(t.p)) return null;
    if (![t.k, t.n, t.of, t.g].every((x) => typeof x === "number" && Number.isFinite(x) && x >= 0)) return null;
    if (t.rc !== undefined && (typeof t.rc !== "string" || !/^[1-9A-HJ-NP-Za-km-z]{32,90}$/.test(t.rc))) return null;
    if (t.y !== undefined && t.y !== "c" && t.y !== "v") return null;
    if (t.y === "v" && !(Number.isInteger(t.d) && (t.d as number) >= 1 && (t.d as number) <= 365)) return null;
    if (t.y !== "v" && t.d !== undefined) return null;
    if (t.dm !== undefined && t.dm !== "p" && t.dm !== "w" && t.dm !== "l") return null;
    return t;
  } catch {
    return null;
  }
}

export type TicketState = "before" | "live" | "won" | "lost" | "void" | "pending";

/** What the ticket shows, from the match state and score. */
export function ticketState(
  outcome: string,
  game: { state: "pre" | "in" | "post"; detail: string; home: { name: string; fullName?: string; score: number | null }; away: { name: string; fullName?: string; score: number | null } } | null,
): TicketState {
  if (!game) return "before";
  if (/postpon|cancel|abandon/i.test(game.detail)) return "void";
  if (game.state === "pre") return "before";
  if (game.state === "in") return "live";
  // The promo follows the 90-minute result, but ESPN's final score includes extra time,
  // so after extra time or penalties the ticket waits for the official result.
  if (/\bAET\b|extra time|\bFT-Pens\b|\bpens?\b|penalt/i.test(game.detail)) return "pending";
  const hs = game.home.score ?? 0;
  const as = game.away.score ?? 0;
  if (outcome === "Draw") return hs === as ? "won" : "lost";
  const team = outcome.replace(/ win$/, "");
  const is = (side: { name: string; fullName?: string }) => sameTeam(team, side.fullName ?? side.name) || sameTeam(team, side.name);
  if (is(game.home)) return hs > as ? "won" : "lost";
  if (is(game.away)) return as > hs ? "won" : "lost";
  return "before";
}
