import { test } from "node:test";
import assert from "node:assert/strict";
import { orderStatuses, qualifyingCount, qualifyingOrders, ticketNumber } from "./qualify.ts";

const o = (id: string, amountNgn: number) => ({ id, amountNgn });

test("no minimum: the first maxOrders orders count, amount or not", () => {
  const orders = [o("a", 0), o("b", 1_000), o("c", 0), o("d", 500)];
  assert.deepEqual(orderStatuses(orders, undefined, 3), ["counts", "counts", "counts", "over-cap"]);
  assert.deepEqual(orderStatuses(orders, 0, 3), ["counts", "counts", "counts", "over-cap"]);
});

test("minimum spend: under-minimum and missing amounts never count", () => {
  const orders = [o("a", 2_999), o("b", 3_000), o("c", 0), o("d", 5_000)];
  assert.deepEqual(orderStatuses(orders, 3_000, 10), ["under-minimum", "counts", "under-minimum", "counts"]);
  assert.equal(qualifyingCount(orders, 3_000, 10), 2);
});

test("the cap counts qualifying orders only", () => {
  const orders = [o("a", 1_000), o("b", 4_000), o("c", 4_000), o("d", 1_000), o("e", 4_000)];
  assert.deepEqual(orderStatuses(orders, 3_000, 2), ["under-minimum", "counts", "counts", "under-minimum", "over-cap"]);
  assert.deepEqual(qualifyingOrders(orders, 3_000, 2).map((x) => x.id), ["b", "c"]);
});

test("ticket numbers follow the qualifying order", () => {
  const orders = [o("a", 1_000), o("b", 4_000), o("c", 4_000), o("d", 4_000)];
  assert.equal(ticketNumber(orders, "a", 3_000, 2), null);
  assert.equal(ticketNumber(orders, "b", 3_000, 2), 1);
  assert.equal(ticketNumber(orders, "c", 3_000, 2), 2);
  assert.equal(ticketNumber(orders, "d", 3_000, 2), null);
  assert.equal(ticketNumber(orders, "a", undefined, 2), 1);
  assert.equal(ticketNumber(orders, "zzz", undefined, 2), null);
});
