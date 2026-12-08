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

// Memo format pc2: `pc2|m=…|p=…|r=…|n=…|x=…|k=…[|q=…][|y=v…]|s=<shop>|h=…`.
// Every term the hash covers is in the memo, so anyone can recompute `h` from
// the memo alone (see canonicalOf). The tag pc2 also fixes the rules text to
// RULES_VERSION. pc1 (no shop name, hash not recomputable) is no longer read:
// none was ever written on mainnet.
export const MEMO_TAG = "pc2";

export type MemoTerms = {
  m: string; // Jupiter marketId (YES side implied)
  p: string; // cover position pubkey
  r: number; // refund per order, whole naira
  n: number; // most orders
  x: number; // ₦ per $1 the shop sized the cover at (display only; the check page values cover at a live rate)
  k: number; // kickoff, Unix seconds
  q?: number; // minimum spend, whole naira (only when set)
  y?: string; // payout type "v<days>" for a voucher (only when set)
  s: string; // shop name, as normalised by receiptShop
  h: string; // first 16 hex chars of SHA-256 of canonicalOf(terms)
};

/** The terms the hash covers: everything in the memo except the position and the hash itself. */
export type HashedTerms = Omit<MemoTerms, "p" | "h">;

/** Most bytes of shop name in a memo, so the memo stays under 200 bytes. */
export const SHOP_MAX_BYTES = 48;

/** The shop name as written in the memo: one line, no `|`, at most SHOP_MAX_BYTES of UTF-8. */
export function receiptShop(name: string): string {
  const enc = new TextEncoder();
  let s = name.normalize("NFC").replace(/[|\p{Cc}]/gu, " ").replace(/\s+/g, " ").trim();
  while (enc.encode(s).length > SHOP_MAX_BYTES) s = Array.from(s).slice(0, -1).join("");
  return s.trim();
}

/** Voucher days for a promo, or 0 for cash back. */
export const voucherDays = (p: Pick<PromoRecord, "payout">): number =>
  p.payout?.kind === "voucher" && p.payout.days > 0 ? Math.round(p.payout.days) : 0;

const minSpend = (p: Pick<PromoRecord, "minSpendNgn">) => (p.minSpendNgn && p.minSpendNgn > 0 ? Math.round(p.minSpendNgn) : 0);

/** A promo's hashed terms, exactly as they go into the memo. */
export function termsOf(p: PromoRecord): HashedTerms {
  const q = minSpend(p);
  const vd = voucherDays(p);
  return {
    m: p.marketId,
    r: Math.round(p.refundPerOrderNgn),
    n: p.maxOrders,
    x: Math.round(p.ngnPerUsd),
    k: Math.floor(new Date(p.kickoff).getTime() / 1000),
    ...(q > 0 ? { q } : {}),
    ...(vd > 0 ? { y: `v${vd}` } : {}),
    s: receiptShop(p.shop),
  };
}

/**
 * Canonical terms JSON: sorted keys, no spaces, built only from fields the
 * memo carries, so the check page can recompute the hash from the memo.
 * The outcome and event follow from the market id.
 */
export function canonicalOf(t: HashedTerms): string {
  const terms = {
    k: t.k,
    m: t.m,
    n: t.n,
    ...(t.q !== undefined ? { q: t.q } : {}),
    r: t.r,
    rules: RULES_VERSION,
    s: t.s,
    v: 3,
    x: t.x,
    ...(t.y !== undefined ? { y: t.y } : {}),
  };
  return JSON.stringify(terms, Object.keys(terms).sort());
}

/** Canonical terms of a promo. The poster prints their hash. */
export function canonicalTerms(p: PromoRecord): string {
  return canonicalOf(termsOf(p));
}

async function sha16(text: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
}

export function termsHash(p: PromoRecord): Promise<string> {
  return sha16(canonicalTerms(p));
}

/** The hash recomputed from a memo's own fields. Equal to `t.h` for an honest memo. */
export function recomputeHash(t: HashedTerms): Promise<string> {
  return sha16(canonicalOf(t));
}

function formatMemo(t: MemoTerms): string {
  return `${MEMO_TAG}|m=${t.m}|p=${t.p}|r=${t.r}|n=${t.n}|x=${t.x}|k=${t.k}${t.q !== undefined ? `|q=${t.q}` : ""}${t.y !== undefined ? `|y=${t.y}` : ""}|s=${t.s}|h=${t.h}`;
}

/** The memo for a promo with cover. No customer data, ever. */
export async function memoText(p: PromoRecord): Promise<string> {
  if (!p.positionPubkey) throw new Error("The promo has no cover position yet.");
  const terms = termsOf(p);
  if (!terms.s) throw new Error("The promo needs a shop name.");
  const text = formatMemo({ ...terms, p: p.positionPubkey, h: await termsHash(p) });
  if (new TextEncoder().encode(text).length > 200) throw new Error("Receipt text too long.");
  return text;
}

const B58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const KEYS = new Set(["m", "p", "r", "n", "x", "k", "q", "y", "s", "h"]);

/**
 * Parse a Keeper memo; null for anything else. Strict: unknown or repeated
 * keys, or any text that doesn't re-serialise byte for byte, is rejected.
 */
export function parseMemo(text: string): MemoTerms | null {
  const raw = text.trim();
  const parts = raw.split("|");
  if (parts[0] !== MEMO_TAG) return null;
  const kv: Record<string, string> = {};
  for (const part of parts.slice(1)) {
    const i = part.indexOf("=");
    if (i < 1) return null;
    const key = part.slice(0, i);
    if (!KEYS.has(key) || key in kv) return null;
    kv[key] = part.slice(i + 1);
  }
  const num = (k: string) => (/^[1-9]\d{0,14}$/.test(kv[k] ?? "") ? Number(kv[k]) : NaN);
  const t: MemoTerms = { m: kv.m, p: kv.p, r: num("r"), n: num("n"), x: num("x"), k: num("k"), s: kv.s, h: kv.h };
  if (!t.m || !/^[A-Za-z0-9-]{3,80}$/.test(t.m)) return null;
  if (!t.p || !B58.test(t.p)) return null;
  if (![t.r, t.n, t.x, t.k].every((v) => Number.isFinite(v) && v > 0)) return null;
  if (!/^[0-9a-f]{16}$/.test(t.h ?? "")) return null;
  if (!t.s || receiptShop(t.s) !== t.s) return null;
  if (kv.q !== undefined) {
    const q = num("q");
    if (!Number.isFinite(q)) return null;
    t.q = q;
  }
  if (kv.y !== undefined) {
    if (!/^v[1-9]\d{0,2}$/.test(kv.y)) return null;
    t.y = kv.y;
  }
  return formatMemo(t) === raw ? t : null;
}

// ---- Coverage --------------------------------------------------------------

export type Coverage = {
  capNgn: number;
  coveredNgn: number;
  contracts: number;
  payoutUsd: number;
  full: boolean;
};

/**
 * How much of the promo's cap the position covers, in naira at the promo's own
 * rate. For the shop's dashboard only: the public check page values cover at a
 * live rate in verdict.ts, so a shop can't inflate it with its own rate.
 */
export function coverage(terms: { r: number; n: number; x: number }, contractsMicro: number): Coverage {
  const contracts = contractsMicro / MICRO;
  const capNgn = terms.r * terms.n;
  const coveredNgn = Math.round(contracts * terms.x);
  return { capNgn, coveredNgn, contracts, payoutUsd: contracts, full: coveredNgn >= capNgn };
}

const SIG = /^[1-9A-HJ-NP-Za-km-z]{80,90}$/;
const B58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

/** A transaction signature: base58 that decodes to exactly 64 bytes. */
export function isSignature(id: string): boolean {
  if (!SIG.test(id)) return false;
  const [zero, base, byte] = [BigInt(0), BigInt(58), BigInt(8)];
  let n = zero;
  for (const c of id) n = n * base + BigInt(B58_ALPHABET.indexOf(c));
  let bytes = 0;
  for (; n > zero; n >>= byte) bytes++;
  const zeros = id.length - id.replace(/^1+/, "").length; // each leading "1" is a zero byte
  return bytes + zeros === 64;
}
