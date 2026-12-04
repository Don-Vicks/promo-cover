import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { estimateFeeUsd, nextTopUp, quote } from "./cover.ts";
import { findMatchResult, type PredictionEvent } from "./jupiter.ts";

const fixture = JSON.parse(
  readFileSync(new URL("./fixture-che-liv.json", import.meta.url), "utf8"),
) as PredictionEvent;

test("fee estimate reproduces Jupiter's documented example", () => {
  assert.equal(estimateFeeUsd(100, 0.25), 1.32);
});

test("finds full-time win/draw/win markets, not same-titled spreads or half-time markets", () => {
  const m = findMatchResult(fixture);
  assert.ok(m);
  assert.equal(m.home.team, "Chelsea FC");
  assert.equal(m.home.market.marketId, "POLY-7390951");
  assert.equal(m.away.team, "Liverpool FC");
  assert.equal(m.away.market.marketId, "POLY-7390953");
  assert.equal(m.draw?.marketId, "POLY-7390952");
  assert.equal(m.kickoff.toISOString(), "2026-12-05T12:30:00.000Z");
});

test("quote: ₦500k cap on Chelsea at 28¢", () => {
  // 100 orders × ₦5,000 = ₦500,000 cap; at ₦1,450/$ that's 345 contracts.
  const q = quote({ refundPerOrderNgn: 5_000, maxOrders: 100 }, 280_000, 1_450);
  assert.equal(q.capNgn, 500_000);
  assert.equal(q.contracts, 345);
  assert.equal(q.premiumUsd, 96.6);
  assert.equal(q.feeUsd, estimateFeeUsd(345, 0.28));
  assert.equal(q.costNgn, Math.round(q.costUsd * 1_450));
  assert.ok(q.worstCaseCoveredNgn < q.worstCaseUncoveredNgn);
  assert.equal(q.belowMinimum, false);
});

test("quote flags covers under Jupiter's $5 minimum", () => {
  const q = quote({ refundPerOrderNgn: 2_000, maxOrders: 5 }, 280_000, 1_450);
  assert.equal(q.contracts, 7);
  assert.equal(q.belowMinimum, true);
});

test("top-up waits until the shortfall is worth $5, then buys it", () => {
  const base = { refundPerOrderNgn: 5_000, ngnPerUsd: 1_450, priceUsd: 0.28, atCutoff: false };
  // $5 at 28¢ = 18 contracts; 1 order needs 4.
  assert.equal(nextTopUp({ ...base, ordersSoFar: 1, contractsHeld: 0 }), null);
  assert.deepEqual(nextTopUp({ ...base, ordersSoFar: 6, contractsHeld: 0 }), { contracts: 21, reason: "threshold" });
  assert.equal(nextTopUp({ ...base, ordersSoFar: 6, contractsHeld: 21 }), null);
});

test("at the cutoff any shortfall is bought, rounded up to the minimum", () => {
  const t = nextTopUp({
    ordersSoFar: 7, contractsHeld: 21, refundPerOrderNgn: 5_000, ngnPerUsd: 1_450, priceUsd: 0.28, atCutoff: true,
  });
  assert.deepEqual(t, { contracts: 18, reason: "cutoff" });
});
