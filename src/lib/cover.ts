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
