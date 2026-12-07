// Cover maths for a "free if <outcome> happens" promotion.
//
// One winning contract pays $1. To be able to refund up to `capNgn`, the
// merchant needs ceil(capNgn / ngnPerUsd) contracts on the promo outcome.
// Buying them costs about price × contracts plus Jupiter's trading fee.
//
// Outcome happens → contracts pay out, refunds are funded, merchant is out the premium.
// Outcome doesn't → no refunds owed, contracts expire, merchant is out the premium.
// Either way the merchant's worst case is the premium, known before kickoff.

import { MICRO } from "./jupiter.ts";

export const MIN_ORDER_USD = 5; // Jupiter rejects orders under $5.

/**
 * Estimated trading fee in USD. Jupiter charges more near 50¢ and rounds up to
 * the cent; its docs give 100 contracts at $0.25 → $1.32. Modelled as
 * k·n·p·(1−p) with k fitted to that example. The real fee comes back with the
 * order, so this is only used for quotes.
 */
export const FEE_K = 1.32 / (100 * 0.25 * 0.75);
export function estimateFeeUsd(contracts: number, price: number): number {
  const raw = FEE_K * contracts * price * (1 - price);
  return Math.ceil(raw * 100 - 1e-9) / 100;
}

export type Promo = {
  /** Naira refunded per qualifying order (e.g. the order value, or a fixed ₦5,000). */
  refundPerOrderNgn: number;
  /** Most orders that can qualify; the promo closes after this. */
  maxOrders: number;
};

export type Quote = {
  capNgn: number;
  contracts: number;
  priceUsd: number;
  premiumUsd: number;
  feeUsd: number;
  costUsd: number;
  costNgn: number;
  /** Merchant's worst case without cover vs with cover, in naira. */
  worstCaseUncoveredNgn: number;
  worstCaseCoveredNgn: number;
  /** Implied chance of the outcome, from the market price. */
  impliedChance: number;
  belowMinimum: boolean;
};

export function quote(promo: Promo, buyYesPriceMicro: number, ngnPerUsd: number): Quote {
  if (!(ngnPerUsd > 0)) throw new Error("ngnPerUsd must be positive");
  if (!(buyYesPriceMicro > 0 && buyYesPriceMicro < MICRO)) throw new Error("price must be between 0 and $1");
  const capNgn = promo.refundPerOrderNgn * promo.maxOrders;
  const priceUsd = buyYesPriceMicro / MICRO;
  const contracts = Math.ceil(capNgn / ngnPerUsd - 1e-9);
  const premiumUsd = round2(contracts * priceUsd);
  const feeUsd = estimateFeeUsd(contracts, priceUsd);
  const costUsd = round2(premiumUsd + feeUsd);
  const costNgn = Math.round(costUsd * ngnPerUsd);
  return {
    capNgn,
    contracts,
    priceUsd,
    premiumUsd,
    feeUsd,
    costUsd,
    costNgn,
    worstCaseUncoveredNgn: capNgn,
    worstCaseCoveredNgn: costNgn,
    impliedChance: priceUsd,
    belowMinimum: premiumUsd < MIN_ORDER_USD,
  };
}

export type TopUp = { contracts: number; reason: "threshold" | "cutoff" } | null;

/**
 * Incremental cover: buy as qualifying orders come in, so the merchant never
 * pays to cover orders that never happen. Jupiter's $5 minimum means small
 * shortfalls wait until they are worth $5, except at the cutoff before
 * kickoff, when everything still uncovered is bought (rounded up to $5).
 */
export function nextTopUp(args: {
  ordersSoFar: number;
  refundPerOrderNgn: number;
  ngnPerUsd: number;
  contractsHeld: number;
  priceUsd: number;
  atCutoff: boolean;
}): TopUp {
  const needed = Math.ceil((args.ordersSoFar * args.refundPerOrderNgn) / args.ngnPerUsd - 1e-9);
  const short = needed - args.contractsHeld;
  if (short <= 0) return null;
  const minContracts = Math.ceil(MIN_ORDER_USD / args.priceUsd - 1e-9);
  if (short >= minContracts) return { contracts: short, reason: "threshold" };
  if (args.atCutoff) return { contracts: minContracts, reason: "cutoff" };
  return null;
}

function round2(x: number): number {
  return Math.round(x * 100) / 100;
}

// ---- Make it cheaper -------------------------------------------------------

export type OutcomeOption = { label: string; marketId: string; buyYes: number };

export type Alternative = {
  label: string;
  marketId: string;
  /** Share of each order refunded: 1 = free, 0.5 = half price. */
  refundShare: 1 | 0.5;
  quote: Quote;
};

/**
 * The same promo priced every way the shop could run it on this match:
 * each outcome, with a full or a half refund. Cheapest first.
 */
export function alternatives(promo: Promo, outcomes: OutcomeOption[], ngnPerUsd: number): Alternative[] {
  const out: Alternative[] = [];
  for (const o of outcomes) {
    if (!(o.buyYes > 0 && o.buyYes < MICRO)) continue;
    for (const refundShare of [1, 0.5] as const) {
      out.push({
        label: o.label,
        marketId: o.marketId,
        refundShare,
        quote: quote({ ...promo, refundPerOrderNgn: promo.refundPerOrderNgn * refundShare }, o.buyYes, ngnPerUsd),
      });
    }
  }
  return out.sort((a, b) => a.quote.costNgn - b.quote.costNgn);
}

/** Extra orders the promo has to bring in for its cover to pay for itself. */
export function breakEvenOrders(costNgn: number, profitPerOrderNgn: number): number | null {
  if (!(profitPerOrderNgn > 0)) return null;
  return Math.ceil(costNgn / profitPerOrderNgn - 1e-9);
}

export type Advice = { verdict: "good" | "maybe" | "skip"; title: string; line: string };

/**
 * Should the shop cover this promo at all? Cover never lowers the expected
 * cost; it only removes the swing. It fits rare results with a big headline.
 * For a likely result, cover costs about as much as giving the promo away, so
 * Keeper says so and points to a cheaper shape.
 */
export function coverAdvice(chance: number, costNgn: number, profitPerOrderNgn: number, maxOrders: number): Advice {
  const pct = Math.round(chance * 100);
  const extra = breakEvenOrders(costNgn, profitPerOrderNgn);
  if (chance >= 0.5 || (extra !== null && extra > 2 * maxOrders)) {
    return {
      verdict: "skip",
      title: "Cover isn't worth it here",
      line: `The market gives this a ${pct}% chance, so cover costs about as much as giving the promo away. Pick a less likely result, or run a plain discount instead.`,
    };
  }
  if (chance <= 0.3 && (extra === null || extra <= maxOrders)) {
    return {
      verdict: "good",
      title: "A good fit for cover",
      line: `A ${pct}% result with a big headline: cheap to cover, and the result can't sink you.${extra !== null ? ` It pays for itself at ${extra} extra orders.` : ""}`,
    };
  }
  return {
    verdict: "maybe",
    title: "Worth it only if the room fills",
    line: `At ${pct}%, cover is a real cost.${extra !== null ? ` The promo has to bring in ${extra} extra orders to pay for it.` : ""} A less likely result is cheaper.`,
  };
}

/** Largest single purchase the app allows during the beta; the server enforces it too. */
export const MAX_COVER_USD = 100;

/**
 * The cap the server enforces: MAX_COVER_USD, or the MAX_DEPOSIT_USD env value
 * when it is a valid lower number. The env can only lower the cap, never raise
 * it, so the code (and the README) stay the source of truth. A blank, non-numeric
 * or negative env value is ignored; "0" pauses buying.
 */
export function effectiveCapUsd(env: string | undefined): number {
  if (env === undefined || env.trim() === "") return MAX_COVER_USD;
  const n = Number(env);
  if (!Number.isFinite(n) || n < 0) return MAX_COVER_USD;
  return Math.min(n, MAX_COVER_USD);
}

// ---- Buying ----------------------------------------------------------------

/**
 * USDC to deposit for `contracts` at `priceUsd`: premium plus estimated fee,
 * rounded up to the cent, never under Jupiter's $5 minimum. Jupiter sizes buys
 * by deposit, and its order preview returns the exact contracts and fee.
 */
export function depositUsd(contracts: number, priceUsd: number): number {
  const raw = contracts * priceUsd + estimateFeeUsd(contracts, priceUsd);
  return Math.max(MIN_ORDER_USD, Math.ceil(raw * 100 - 1e-9) / 100);
}

/**
 * Hedge-only guard: the position's payout must never exceed what the promo
 * can cost. The only allowed excess is what Jupiter's $5 minimum can force
 * (one minimum order's worth of contracts, e.g. the last top-up at the
 * cutoff), or 5% for price movement between quote and fill, whichever is larger.
 */
export function withinCap(args: { payoutUsd: number; neededContracts: number; priceUsd: number }): boolean {
  const minContracts = Math.ceil(MIN_ORDER_USD / args.priceUsd - 1e-9);
  const allowed = Math.max(args.neededContracts * 1.05, args.neededContracts + minContracts);
  return args.payoutUsd <= allowed;
}
