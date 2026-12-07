import { test } from "node:test";
import assert from "node:assert/strict";
import { refundCsv, refundList, resultState, summary } from "./result.ts";

const kickoff = "2026-12-06T16:30:00.000Z";
const k = Date.parse(kickoff);
const s = (marketStatus: string | null, marketResult: string | null, claimed = false) => ({ marketStatus, marketResult, claimed });

test("result state, row by row", () => {
  assert.equal(resultState(s("open", null), k - 60_000, kickoff), "before");
  assert.equal(resultState(s("open", null), k + 60 * 60_000, kickoff), "live");
  assert.equal(resultState(s("closed", null), k + 4 * 3_600_000, kickoff), "awaiting");
  assert.equal(resultState(s("closed", "yes"), k + 4 * 3_600_000, kickoff), "happened");
  assert.equal(resultState(s("closed", "yes", true), k + 30 * 3_600_000, kickoff), "paid");
  assert.equal(resultState(s("closed", "no"), k + 4 * 3_600_000, kickoff), "didnt");
  assert.equal(resultState(s("cancelled", null), k + 4 * 3_600_000, kickoff), "cancelled");
  assert.equal(resultState(s(null, null), k - 60_000, kickoff), "before"); // market unreachable
});

const orders = [
  { id: "1", at: "2026-12-06T12:00:00.000Z", customer: "Ada", amountNgn: 4_500 },
  { id: "2", at: "2026-12-06T12:05:00.000Z", customer: "=HYPERLINK(\"x\")", amountNgn: 0 },
  { id: "3", at: "2026-12-06T12:10:00.000Z", customer: "Tunde, Yaba", amountNgn: 9_000 },
  { id: "4", at: "2026-12-06T12:15:00.000Z", customer: "Over the cap", amountNgn: 9_000 },
];

test("refund list: smaller of order and refund, only up to the cap", () => {
  const rows = refundList(orders, 5_000, 3);
  assert.deepEqual(rows.map((r) => r.refundNgn), [4_500, 5_000, 5_000]);
});

test("refund CSV quotes separators, neutralises formulas and totals", () => {
  const csv = refundCsv(refundList(orders, 5_000, 3));
  const lines = csv.trim().split("\n");
  assert.equal(lines[0], "time,customer,order_ngn,refund_ngn,type");
  assert.ok(lines[1].endsWith(",cash"));
  assert.ok(refundCsv(refundList(orders, 5_000, 1), "voucher").split("\n")[1].endsWith(",voucher"));
  assert.ok(lines[2].includes(`"'=HYPERLINK(""x"")"`));
  assert.ok(lines[3].includes('"Tunde, Yaba"'));
  assert.equal(lines.at(-1), ",TOTAL,,14500,");
});

test("summary: net cost with cover against without", () => {
  // Outcome happened: cover cost $12 + $0.40 fees, paid $25, refunds ₦30,000 at ₦1,450.
  const yes = summary({ state: "paid", costUsd: 12, feesUsd: 0.4, payoutUsd: 25, refundsNgn: 30_000, ngnPerUsd: 1_450 });
  assert.equal(yes.coverCostNgn, 17_980);
  assert.equal(yes.payoutNgn, 36_250);
  assert.equal(yes.netNgn, 17_980 - 36_250 + 30_000);
  assert.equal(yes.withoutCoverNgn, 30_000);
  assert.equal(yes.surplusNgn, 6_250);
  // Didn't happen: only the cover cost, no refunds, no payout.
  const no = summary({ state: "didnt", costUsd: 12, feesUsd: 0.4, payoutUsd: 25, refundsNgn: 30_000, ngnPerUsd: 1_450 });
  assert.deepEqual([no.payoutNgn, no.refundsNgn, no.netNgn], [0, 0, 17_980]);
});
