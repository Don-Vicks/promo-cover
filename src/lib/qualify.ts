// Which orders count in a promo. Pure and tested: the order log, the refund
// list, the tickets and the "promo is full" check all use this one rule.
//
// With no minimum spend, the first `maxOrders` orders count (as in terms v1).
// With a minimum, an order counts only if its amount is at least the minimum,
// and only the first `maxOrders` such orders count. An order with no amount
// never meets a minimum.

export type OrderStatus = "counts" | "under-minimum" | "over-cap";

/** Status of every order, in the order they were logged. */
export function orderStatuses(orders: { amountNgn: number }[], minSpendNgn: number | undefined, maxOrders: number): OrderStatus[] {
  const min = minSpendNgn && minSpendNgn > 0 ? minSpendNgn : 0;
  let counted = 0;
  return orders.map((o) => {
    if (min > 0 && !(o.amountNgn >= min)) return "under-minimum";
    if (counted >= maxOrders) return "over-cap";
    counted++;
    return "counts";
  });
}

/** The orders that count, in order. */
export function qualifyingOrders<T extends { amountNgn: number }>(orders: T[], minSpendNgn: number | undefined, maxOrders: number): T[] {
  const st = orderStatuses(orders, minSpendNgn, maxOrders);
  return orders.filter((_, i) => st[i] === "counts");
}

export function qualifyingCount(orders: { amountNgn: number }[], minSpendNgn: number | undefined, maxOrders: number): number {
  return orderStatuses(orders, minSpendNgn, maxOrders).filter((s) => s === "counts").length;
}

/** 1-based ticket number among the counting orders, or null if this order doesn't count. */
export function ticketNumber(orders: { id: string; amountNgn: number }[], id: string, minSpendNgn: number | undefined, maxOrders: number): number | null {
  const st = orderStatuses(orders, minSpendNgn, maxOrders);
  let n = 0;
  for (let i = 0; i < orders.length; i++) {
    if (st[i] === "counts") n++;
    if (orders[i].id === id) return st[i] === "counts" ? n : null;
  }
  return null;
}
