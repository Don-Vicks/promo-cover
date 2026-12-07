// A promo the shop is running: its terms, order log, cover buys and receipt.
// Pure functions only, so the phase, memo and coverage rules are unit-tested.

import { MICRO } from "./jupiter.ts";
import type { DemoState } from "./demo.ts";
import { qualifyingCount } from "./qualify.ts";

export const CUTOFF_MS = 30 * 60_000;
export const MEMO_PROGRAM_ID = "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr";
/** Version of the fixed rules text shown on the receipt and poster. */
export const RULES_VERSION = "ft90";
export const RULES_TEXT =
  "Full time is 90 minutes plus stoppage time. No extra time or penalties. If the match is cancelled, the promo is void and no refunds are due.";

export type Payout = { kind: "cash" } | { kind: "voucher"; days: number };

export type OrderEntry = { id: string; at: string; customer: string; amountNgn: number; redeemedAt?: string };

export type BuyEntry = {
  orderPubkey: string | null;
  signature: string | null;
  depositUsd: number;
  at: string;
  status: "created" | "partiallyfilled" | "filled" | "failed" | "submitted" | "unknown";
};

export type PromoRecord = {
  id: string;
  memoSig?: string;
  claimSig?: string;
  shop: string;
  eventId: string;
  marketId: string;
  outcome: string;
  match: string;
  kickoff: string;
  refundPerOrderNgn: number;
  maxOrders: number;
  /** Orders from this amount qualify. 0 or missing = no minimum. Part of the terms when set. */
  minSpendNgn?: number;
  /** What winners get. Missing = cash back. A voucher is for the next visit and expires `days` after the match. */
  payout?: Payout;
  ngnPerUsd: number;
  mode: "upfront" | "as-orders-come";
  positionPubkey?: string;
  orders: OrderEntry[];
  buys: BuyEntry[];
  createdAt: string;
  /** Display only (crests, short names from ESPN). Not part of the terms or the receipt hash. */
  league?: string;
  outcomeName?: string;
  /** When the shop printed the poster (journey step 3). */
  posterAt?: string;
  teams?: { home: TeamFace; away: TeamFace };
  /** Demo mode: everything after pricing is simulated. Never mixed with a real promo. */
  demo?: DemoState;
};

export type TeamFace = { name: string; logo: string | null };

export type Phase = "open" | "locked";

/** Open until 30 minutes before kickoff or until the promo is full. */
export function promoPhase(now: number, kickoffIso: string, ordersSoFar: number, maxOrders: number): Phase {
  if (ordersSoFar >= maxOrders) return "locked";
  return now < new Date(kickoffIso).getTime() - CUTOFF_MS ? "open" : "locked";
}

export function pastCutoff(now: number, kickoffIso: string): boolean {
  return now >= new Date(kickoffIso).getTime() - CUTOFF_MS;
}

/** Refunds owed if the outcome happens: the promo pays per order, never above its cap. */
export function refundsOwedNgn(p: Pick<PromoRecord, "orders" | "refundPerOrderNgn" | "maxOrders" | "minSpendNgn">): number {
  return qualifyingCount(p.orders, p.minSpendNgn, p.maxOrders) * p.refundPerOrderNgn;
}

// ---- Receipt ---------------------------------------------------------------

export type MemoTerms = {
  m: string; // Jupiter marketId (YES side implied)
  p: string; // cover position pubkey
  r: number; // refund per order, whole naira
  n: number; // most orders
  x: number; // ₦ per $1 the cover was sized at
  k: number; // kickoff, Unix seconds
  q?: number; // minimum spend, whole naira (terms v2, only when set)
  y?: string; // payout type "v<days>" for a voucher (terms v2, only when set)
  h: string; // first 16 hex chars of SHA-256 of the canonical terms
};

/** Canonical terms JSON: sorted keys, no spaces. The poster prints its hash. */
export function canonicalTerms(p: PromoRecord): string {
  const q = minSpend(p);
  const vd = voucherDays(p);
  // Terms v1 (no minimum spend) stay byte-identical; new fields appear only when set, and then v is 2.
  const terms = {
    ...(q > 0 ? { q } : {}),
    ...(vd > 0 ? { y: `v${vd}` } : {}),
    eventId: p.eventId,
    k: Math.floor(new Date(p.kickoff).getTime() / 1000),
    m: p.marketId,
    n: p.maxOrders,
    outcome: p.outcome,
    r: Math.round(p.refundPerOrderNgn),
    rules: RULES_VERSION,
    shop: p.shop,
    v: q > 0 || vd > 0 ? 2 : 1,
    x: Math.round(p.ngnPerUsd),
  };
  return JSON.stringify(terms, Object.keys(terms).sort());
}

/** Voucher days for a promo, or 0 for cash back. */
export const voucherDays = (p: Pick<PromoRecord, "payout">): number =>
  p.payout?.kind === "voucher" && p.payout.days > 0 ? Math.round(p.payout.days) : 0;

const minSpend = (p: Pick<PromoRecord, "minSpendNgn">) => (p.minSpendNgn && p.minSpendNgn > 0 ? Math.round(p.minSpendNgn) : 0);

export async function termsHash(p: PromoRecord): Promise<string> {
  const bytes = new TextEncoder().encode(canonicalTerms(p));
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
}

/** `pc1|m=…|p=…|r=…|n=…|x=…|k=…|h=…`. No customer data, ever. */
export async function memoText(p: PromoRecord): Promise<string> {
  if (!p.positionPubkey) throw new Error("The promo has no cover position yet.");
  const t: MemoTerms = {
    m: p.marketId,
    p: p.positionPubkey,
    r: Math.round(p.refundPerOrderNgn),
    n: p.maxOrders,
    x: Math.round(p.ngnPerUsd),
    k: Math.floor(new Date(p.kickoff).getTime() / 1000),
    h: await termsHash(p),
  };
  const q = minSpend(p);
  const vd = voucherDays(p);
  const text = `pc1|m=${t.m}|p=${t.p}|r=${t.r}|n=${t.n}|x=${t.x}|k=${t.k}${q > 0 ? `|q=${q}` : ""}${vd > 0 ? `|y=v${vd}` : ""}|h=${t.h}`;
  if (new TextEncoder().encode(text).length > 200) throw new Error("Receipt text too long.");
  return text;
}

const B58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/** Parse a Promo Cover memo; null for anything else. */
export function parseMemo(text: string): MemoTerms | null {
  const parts = text.trim().split("|");
  if (parts[0] !== "pc1") return null;
  const kv = Object.fromEntries(parts.slice(1).map((s) => {
    const i = s.indexOf("=");
    return [s.slice(0, i), s.slice(i + 1)];
  }));
  const num = (k: string) => (/^\d+$/.test(kv[k] ?? "") ? Number(kv[k]) : NaN);
  const t: MemoTerms = { m: kv.m, p: kv.p, r: num("r"), n: num("n"), x: num("x"), k: num("k"), h: kv.h };
  if (!t.m || !/^[A-Za-z0-9-]{3,80}$/.test(t.m)) return null;
  if (!t.p || !B58.test(t.p)) return null;
  if (![t.r, t.n, t.x, t.k].every((v) => Number.isFinite(v) && v > 0)) return null;
  if (!/^[0-9a-f]{16}$/.test(t.h ?? "")) return null;
  if (kv.q !== undefined) {
    const q = num("q");
    if (!Number.isFinite(q) || q <= 0) return null;
    t.q = q;
  }
  if (kv.y !== undefined) {
    if (!/^v[1-9]\d{0,2}$/.test(kv.y)) return null;
    t.y = kv.y;
  }
  return t;
}

// ---- Coverage --------------------------------------------------------------

export type Coverage = {
  capNgn: number;
  coveredNgn: number;
  contracts: number;
  payoutUsd: number;
  full: boolean;
};

/** How much of the promo's cap the position covers, in naira at the promo's rate. */
export function coverage(terms: { r: number; n: number; x: number }, contractsMicro: number): Coverage {
  const contracts = contractsMicro / MICRO;
  const capNgn = terms.r * terms.n;
  const coveredNgn = Math.round(contracts * terms.x);
  return { capNgn, coveredNgn, contracts, payoutUsd: contracts, full: coveredNgn >= capNgn };
}
