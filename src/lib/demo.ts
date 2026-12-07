// Demo mode: the whole promo journey with live prices and nothing real.
// No wallet, no USDC, no transactions. Signing, fills, the receipt and the
// result are simulated in the browser, and every demo screen says so.

import { MICRO } from "./jupiter.ts";

export type DemoState = {
  /** Added to the clock, so the demo can jump to kickoff and full time. */
  shiftMs: number;
  /** Simulated cover held, and what it cost. */
  contracts: number;
  costUsd: number;
  feesUsd: number;
  /** Simulated market result: null until "full time". */
  result: "yes" | "no" | null;
  claimed: boolean;
  /** Price when the demo started, used if live prices are unavailable. */
  price: number;
};

export const DEMO_RECEIPT_PREFIX = "demo-";

export function newDemo(priceUsd: number): DemoState {
  return { shiftMs: 0, contracts: 0, costUsd: 0, feesUsd: 0, result: null, claimed: false, price: priceUsd };
}

/** The demo's position, shaped like the live /api/cover/position response. */
export function demoPosition(d: DemoState, livePrice: number | null) {
  const settled = d.result !== null;
  return {
    exists: d.contracts > 0,
    contractsMicro: Math.round(d.contracts * MICRO),
    market: { status: settled ? "closed" : "open", result: d.result, priceUsd: livePrice ?? d.price },
    claimable: d.result === "yes" && !d.claimed,
    claimed: d.claimed,
    claimedUsd: d.claimed ? d.contracts : 0,
    totalCostUsd: d.costUsd,
    feesPaidUsd: d.feesUsd,
    payoutUsd: d.contracts,
  };
}

/** What the demo's public check page needs, carried in its URL (a phone scanning the poster has no local data). */
export type DemoReceipt = {
  s: string; // shop
  o: string; // outcome, e.g. "Arsenal win"
  h: string; // home team (Jupiter name, for the ESPN lookup)
  a: string; // away team
  k: number; // kickoff, Unix seconds
  r: number; // refund per order
  n: number; // most orders
  q?: number; // minimum spend, when the promo has one
  y?: number; // voucher days, when winners get a voucher
  x: number; // ₦ per $1
  c: number; // contracts held
  hash: string;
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

export function encodeDemoReceipt(r: DemoReceipt): string {
  return b64url(JSON.stringify(r));
}

export function decodeDemoReceipt(t: string | undefined | null): DemoReceipt | null {
  if (!t || t.length > 1200) return null;
  try {
    const r = JSON.parse(unb64url(t)) as DemoReceipt;
    const nums = [r.k, r.r, r.n, r.x, r.c];
    if (typeof r.s !== "string" || typeof r.o !== "string" || typeof r.h !== "string" || typeof r.a !== "string") return null;
    if (!nums.every((v) => typeof v === "number" && Number.isFinite(v) && v >= 0)) return null;
    if (r.q !== undefined && !(typeof r.q === "number" && Number.isFinite(r.q) && r.q > 0)) return null;
    if (r.y !== undefined && !(Number.isInteger(r.y) && r.y >= 1 && r.y <= 365)) return null;
    if (typeof r.hash !== "string" || !/^[0-9a-f]{16}$/.test(r.hash)) return null;
    return { ...r, s: r.s.slice(0, 60), o: r.o.slice(0, 60), h: r.h.slice(0, 60), a: r.a.slice(0, 60) };
  } catch {
    return null;
  }
}
