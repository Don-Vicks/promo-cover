import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { alternatives, breakEvenOrders, coverAdvice, depositUsd, estimateFeeUsd, nextTopUp, quote, withinCap } from "./cover.ts";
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

test("alternatives price every outcome with full and half refunds, cheapest first", () => {
  const outcomes = [
    { label: "Spurs win", marketId: "A", buyYes: 260_000 },
    { label: "Draw", marketId: "D", buyYes: 280_000 },
    { label: "Arsenal win", marketId: "B", buyYes: 470_000 },
  ];
  const alts = alternatives({ refundPerOrderNgn: 5_000, maxOrders: 100 }, outcomes, 1_450);
  assert.equal(alts.length, 6);
  assert.deepEqual([alts[0].label, alts[0].refundShare], ["Spurs win", 0.5]);
  assert.deepEqual([alts.at(-1)!.label, alts.at(-1)!.refundShare], ["Arsenal win", 1]);
  for (let i = 1; i < alts.length; i++) assert.ok(alts[i - 1].quote.costNgn <= alts[i].quote.costNgn);
  // Half refund halves the cap.
  const half = alts.find((a) => a.label === "Draw" && a.refundShare === 0.5)!;
  assert.equal(half.quote.capNgn, 250_000);
});

test("break-even: extra orders needed to pay for the cover", () => {
  assert.equal(breakEvenOrders(100_000, 1_500), 67);
  assert.equal(breakEvenOrders(90_000, 1_500), 60);
  assert.equal(breakEvenOrders(100_000, 0), null);
});

test("deposit covers premium plus fee, never under $5", () => {
  assert.equal(depositUsd(100, 0.25), 26.32);
  assert.equal(depositUsd(4, 0.28), 5);
});

test("hedge-only guard rejects cover bigger than the promo", () => {
  // Needs 345 contracts at 28¢.
  assert.equal(withinCap({ payoutUsd: 350, neededContracts: 345, priceUsd: 0.28 }), true);
  assert.equal(withinCap({ payoutUsd: 500, neededContracts: 345, priceUsd: 0.28 }), false);
  // Small promo: the $5 minimum (18 contracts at 28¢) is allowed even though only 4 are needed.
  assert.equal(withinCap({ payoutUsd: 18, neededContracts: 4, priceUsd: 0.28 }), true);
  // Cutoff top-up: held 21, need 35, the last buy is rounded up to 18 → 39 in the position.
  assert.equal(withinCap({ payoutUsd: 39, neededContracts: 35, priceUsd: 0.28 }), true);
  // But never two minimum orders' worth over.
  assert.equal(withinCap({ payoutUsd: 35 + 2 * 18, neededContracts: 35, priceUsd: 0.28 }), false);
});

test("advice: says skip when the result is likely or can't earn back its cover", () => {
  assert.equal(coverAdvice(0.65, 341_000, 1_500, 100).verdict, "skip");
  // Under 50%, but it needs more than twice the order cap in extra orders: skip.
  assert.equal(coverAdvice(0.45, 350_000, 1_500, 100).verdict, "skip");
});

test("advice: rare results are a good fit; middling ones are a maybe", () => {
  const good = coverAdvice(0.18, 95_386, 1_500, 100);
  assert.equal(good.verdict, "good");
  assert.match(good.line, /64 extra orders/);
  assert.equal(coverAdvice(0.4, 100_000, 1_500, 100).verdict, "maybe");
  // Rare, but it needs more extra orders than the promo has: a maybe, not a good fit.
  assert.equal(coverAdvice(0.3, 157_440, 1_500, 100).verdict, "maybe");
});
