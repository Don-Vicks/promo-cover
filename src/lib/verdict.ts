// The receipt verdict: is this promo really backed by the cover its receipt
// points at? Pure and network-free: receipt.ts fetches the facts from Solana,
// Jupiter and the FX feed, and this decides. Every missing or unreadable fact
// fails closed: nothing here says "covered" on a guess.
// Attack fixtures: fixtures/receipts/*.json, run by src/lib/receipt.test.ts and
// scripts/verify-receipts.ts.

import { findMatchResult, MICRO, positionContractsMicro, positionOwner, type Position, type PredictionEvent } from "./jupiter.ts";
import { parseMemo, recomputeHash, type MemoTerms } from "./promo.ts";
import { decodeDemoReceipt } from "./demo.ts";

/**
 * Cover is sized at the shop's rate when it is bought; the check values it at
 * today's rate. Allow this much drift before calling it short, so ordinary FX
 * moves don't flip an honest promo. Far below any inflation worth faking.
 */
export const FX_TOLERANCE = 0.02;

export type Verdict =
  | "covered" // enough cover, checked against the position
  | "partial" // the right cover, but not enough of it for this promo
  | "mismatch" // the receipt and the cover don't agree
  | "not-covered-yet" // no position at that address yet
  | "unconfirmed" // a fact couldn't be read; neither covered nor not
  | "demo" // a demo link: nothing on Solana
  | "invalid"; // not a Keeper receipt

export type Reason =
  | "ok"
  | "ok-shared"
  | "short"
  | "inflated-rate"
  | "shared-short"
  | "hash-mismatch"
  | "not-result-market"
  | "wrong-kickoff"
  | "match-unavailable"
  | "wrong-owner"
  | "missing-owner"
  | "wrong-market"
  | "missing-market"
  | "wrong-side"
  | "no-position"
  | "position-unavailable"
  | "history-unavailable"
  | "rate-unavailable"
  | "demo"
  | "not-a-receipt";

/** One line per reason, for the CLI and tests. The page writes its own copy with the numbers. */
export const REASON_TEXT: Record<Reason, string> = {
  ok: "The cover is enough for this promo.",
  "ok-shared": "The cover backs other promos from this shop too, and is enough for all of them.",
  short: "The cover is smaller than the promo's refunds.",
  "inflated-rate": "Enough only at the shop's own ₦/$ rate, not at today's rate.",
  "shared-short": "The cover is shared with other promos from this shop and isn't enough for all of them.",
  "hash-mismatch": "The receipt code doesn't match the terms it was written with.",
  "not-result-market": "The receipt's market isn't a full-time result of a match (win or draw).",
  "wrong-kickoff": "The receipt's kickoff isn't the match's kickoff.",
  "match-unavailable": "Couldn't read the match from Jupiter.",
  "wrong-owner": "The cover belongs to a different wallet than the receipt.",
  "missing-owner": "Jupiter didn't say who owns the cover.",
  "wrong-market": "The cover is on a different market than the receipt.",
  "missing-market": "Jupiter didn't say which market the cover is on.",
  "wrong-side": "The cover isn't on the YES side of the market.",
  "no-position": "The shop hasn't bought cover for this promo yet.",
  "position-unavailable": "Couldn't read the cover from Jupiter.",
  "history-unavailable": "Couldn't read the shop's other receipts, so the cover can't be confirmed for this promo alone.",
  "rate-unavailable": "Couldn't read today's ₦/$ rate, so the cover can't be valued right now.",
  demo: "Demo link: nothing is on Solana and no cover was bought.",
  "not-a-receipt": "Not a Keeper receipt.",
};

/** The match a receipt's market belongs to: its full-time result markets and kickoff, from Jupiter. */
export type MatchFacts = { marketIds: string[]; kickoff: number };

/** The full-time result markets (home, away, draw) and kickoff of an event; null when it isn't a football match. */
export function matchFacts(ev: PredictionEvent): MatchFacts | null {
  const r = findMatchResult(ev);
  if (!r) return null;
  const ids = [r.home.market.marketId, r.away.market.marketId, ...(r.draw ? [r.draw.marketId] : [])];
  return { marketIds: ids, kickoff: Math.round(r.kickoff.getTime() / 1000) };
}

export type ReceiptFacts = {
  terms: MemoTerms;
  /** The receipt market's match; null when the market isn't a match result market; "unavailable" when Jupiter couldn't be read. */
  match: MatchFacts | null | "unavailable";
  /** The wallet that signed the receipt transaction. */
  signer: string;
  /** The position from Jupiter; null when none exists; "unavailable" when Jupiter couldn't be read. */
  position: Position | null | "unavailable";
  /** Other receipts this signer wrote in the recent window; null when the history couldn't be read in full. */
  others: MemoTerms[] | null;
  /** Live ₦ per $1, or null when the feed is down (then the memo's own rate is used, and the page says so). */
  liveRate: number | null;
};

export type CoverValue = {
  /** This promo's most refunds, naira. */
  capNgn: number;
  /** Contracts in the position ($1 each if the outcome happens). */
  contracts: number;
  /** This promo's pro-rata share of them when the position backs several promos. */
  shareContracts: number;
  /** That share in naira at `rate`. */
  coveredNgn: number;
  rate: number;
  /** Always today's rate: without it the cover isn't valued (the shop's own rate is never trusted). */
  rateSource: "live";
  /** How many other promos from this signer point at the same position. */
  sharedWith: number;
  full: boolean;
};

export type Judgement = { verdict: Verdict; reason: Reason; hashOk: boolean; value?: CoverValue };

const enough = (coveredNgn: number, capNgn: number, live: boolean) => coveredNgn >= capNgn * (live ? 1 - FX_TOLERANCE : 1);

/** Decide a real receipt. Order matters: integrity, then identity, then amount. */
export async function judgeReceipt(f: ReceiptFacts): Promise<Judgement> {
  const t = f.terms;
  const hashOk = (await recomputeHash(t)) === t.h;
  const no = (verdict: Verdict, reason: Reason): Judgement => ({ verdict, reason, hashOk });

  if (!hashOk) return no("mismatch", "hash-mismatch");
  // The hash only proves the memo wasn't edited after signing; the terms themselves must match Jupiter.
  if (f.match === "unavailable") return no("unconfirmed", "match-unavailable");
  if (f.match === null || !f.match.marketIds.includes(t.m)) return no("mismatch", "not-result-market");
  if (f.match.kickoff !== t.k) return no("mismatch", "wrong-kickoff");
  const pos = f.position;
  if (pos === "unavailable") return no("unconfirmed", "position-unavailable");
  if (pos === null) return no("not-covered-yet", "no-position");
  const owner = positionOwner(pos);
  if (!owner) return no("mismatch", "missing-owner");
  if (owner !== f.signer) return no("mismatch", "wrong-owner");
  if (!pos.marketId) return no("mismatch", "missing-market");
  if (pos.marketId !== t.m) return no("mismatch", "wrong-market");
  if (pos.isYes !== true) return no("mismatch", "wrong-side");
  if (f.others === null) return no("unconfirmed", "history-unavailable");

  // Every other receipt this wallet wrote for the same position claims the same
  // contracts. Count each set of terms once (a rewritten identical receipt is one promo).
  const shared = new Map<string, MemoTerms>();
  for (const o of f.others) if (o.p === t.p && o.h !== t.h) shared.set(o.h, o);
  const capNgn = t.r * t.n;
  const totalCap = capNgn + [...shared.values()].reduce((s, o) => s + o.r * o.n, 0);

  // Value the cover at today's rate only. The memo's rate is the shop's own claim, so using it when the
  // feed is down would let an inflated rate pass: an unreadable rate fails closed like any other fact.
  if (f.liveRate === null || !Number.isFinite(f.liveRate) || f.liveRate <= 0) return no("unconfirmed", "rate-unavailable");
  const live = true;
  const rate = f.liveRate;
  const micro = positionContractsMicro(pos);
  const contracts = Number.isFinite(micro) && micro > 0 ? micro / MICRO : 0;
  const shareContracts = contracts * (capNgn / totalCap);
  const full = enough(contracts * rate, totalCap, live);
  const value: CoverValue = {
    capNgn,
    contracts,
    shareContracts,
    coveredNgn: Math.round(shareContracts * rate),
    rate,
    rateSource: "live",
    sharedWith: shared.size,
    full,
  };

  if (full) return { verdict: "covered", reason: shared.size ? "ok-shared" : "ok", hashOk, value };
  const reason: Reason =
    shared.size > 0 && enough(contracts * rate, capNgn, live)
      ? "shared-short"
      : live && enough(shareContracts * t.x, capNgn, false)
        ? "inflated-rate"
        : "short";
  return { verdict: "partial", reason, hashOk, value };
}

/** A /p/demo link: never covered, whatever it carries. */
export function judgeDemo(token: string | null | undefined): Judgement {
  return decodeDemoReceipt(token)
    ? { verdict: "demo", reason: "demo", hashOk: false }
    : { verdict: "invalid", reason: "not-a-receipt", hashOk: false };
}

// ---- Fixtures --------------------------------------------------------------

/** What an attack fixture feeds the verdict: the memo text as signed, and what Jupiter and the FX feed said. */
export type FixtureInput =
  | { demoToken: string }
  | {
      memo: string;
      signer: string;
      match: MatchFacts | null | "unavailable";
      position: Position | null | "unavailable";
      /** Memos of the signer's other receipts, or null for "history unavailable". */
      otherMemos: string[] | null;
      liveRate: number | null;
    };

export type Fixture = { name: string; about: string; input: FixtureInput; expect: { verdict: Verdict; reason: Reason } };

export async function judgeFixture(input: FixtureInput): Promise<Judgement> {
  if ("demoToken" in input) return judgeDemo(input.demoToken);
  const terms = parseMemo(input.memo);
  if (!terms) return { verdict: "invalid", reason: "not-a-receipt", hashOk: false };
  const others = input.otherMemos === null ? null : input.otherMemos.map(parseMemo).filter((o): o is MemoTerms => o !== null);
  return judgeReceipt({ terms, signer: input.signer, match: input.match, position: input.position, others, liveRate: input.liveRate });
}
