// After the match: what happened, what the shop can do, and what it cost.

import type { OrderEntry } from "./promo.ts";
import { qualifyingOrders } from "./qualify.ts";

export type ResultState = "before" | "live" | "awaiting" | "happened" | "paid" | "didnt" | "cancelled";

/** How long after kickoff a result-less market counts as "live" rather than "awaiting". */
export const LIVE_WINDOW_MS = 3 * 3_600_000;

export function resultState(
  s: { marketStatus: string | null; marketResult: string | null; claimed: boolean },
  now: number,
  kickoffIso: string,
): ResultState {
  if (s.marketStatus === "cancelled") return "cancelled";
  if (s.marketResult === "yes") return s.claimed ? "paid" : "happened";
  if (s.marketResult === "no") return "didnt";
  const kickoff = new Date(kickoffIso).getTime();
  if (now < kickoff) return "before";
  return now - kickoff < LIVE_WINDOW_MS ? "live" : "awaiting";
}

export type RefundRow = { time: string; customer: string; orderNgn: number; refundNgn: number };

/**
 * One row per qualifying order (at or over the minimum spend, the first `maxOrders`): the refund is the
 * promo's refund per order, or the order amount if it was smaller.
 */
export function refundList(orders: OrderEntry[], refundPerOrderNgn: number, maxOrders: number, minSpendNgn = 0): RefundRow[] {
  return qualifyingOrders(orders, minSpendNgn, maxOrders).map((o) => ({
    time: o.at,
    customer: o.customer,
    orderNgn: o.amountNgn,
    refundNgn: o.amountNgn > 0 ? Math.min(o.amountNgn, refundPerOrderNgn) : refundPerOrderNgn,
  }));
}

function csvCell(v: string | number): string {
  const s = String(v);
  // Quote anything with separators, and neutralise spreadsheet formulas.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function refundCsv(rows: RefundRow[], type: "cash" | "voucher" = "cash"): string {
  const lines = [
    "time,customer,order_ngn,refund_ngn,type",
    ...rows.map((r) => [r.time, r.customer, r.orderNgn, r.refundNgn, type].map(csvCell).join(",")),
  ];
  const total = rows.reduce((a, r) => a + r.refundNgn, 0);
  lines.push(["", "TOTAL", "", total, ""].join(","));
  return lines.join("\n") + "\n";
}

export type Summary = {
  coverCostNgn: number;
  payoutNgn: number;
  refundsNgn: number;
  netNgn: number;
  withoutCoverNgn: number;
  surplusNgn: number;
};

/** Net cost of the promo with cover, against what it would have cost without. */
export function summary(args: {
  state: ResultState;
  costUsd: number;
  feesUsd: number;
  payoutUsd: number;
  refundsNgn: number;
  ngnPerUsd: number;
}): Summary {
  const x = args.ngnPerUsd;
  const coverCostNgn = Math.round((args.costUsd + args.feesUsd) * x);
  const pays = args.state === "happened" || args.state === "paid";
  const payoutNgn = pays ? Math.round(args.payoutUsd * x) : 0;
  const refundsNgn = pays ? args.refundsNgn : 0;
  const netNgn = coverCostNgn - payoutNgn + refundsNgn;
  return {
    coverCostNgn,
    payoutNgn,
    refundsNgn,
    netNgn,
    withoutCoverNgn: refundsNgn,
    surplusNgn: Math.max(0, payoutNgn - refundsNgn),
  };
}
