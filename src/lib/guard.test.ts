import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkBuildBody, guardBuild, guardPreview } from "./guard.ts";
import { effectiveCapUsd, MAX_COVER_USD } from "./cover.ts";
import type { Market, PredictionEvent } from "./jupiter.ts";

// Real Jupiter event: Chelsea vs Liverpool, kickoff 2026-12-05T12:30Z.
const event = JSON.parse(
  readFileSync(new URL("./fixture-che-liv.json", import.meta.url), "utf8"),
) as PredictionEvent;
const byId = (id: string) => event.markets.find((m) => m.marketId === id)!;
const CHELSEA = "POLY-7390951"; // full-time "Chelsea wins", 28¢
const DECOY = "POLY-7393245"; // same "Chelsea FC" title, not the full-time result
const WALLET = "11111111111111111111111111111111";
const before = Date.parse("2026-12-05T09:00:00.000Z");
const cap = effectiveCapUsd(undefined);

const body = (over: Record<string, unknown> = {}) => ({
  ownerPubkey: WALLET,
  eventId: event.eventId,
  marketId: CHELSEA,
  depositUsd: 20,
  neededContracts: 345,
  ...over,
});
const run = (over: Record<string, unknown> = {}, extra: Partial<Parameters<typeof guardBuild>[0]> = {}) =>
  guardBuild({ body: body(over), capUsd: cap, event, market: byId(String(body(over).marketId)) ?? null, now: before, ...extra });
const code = (r: { ok: boolean; code?: string }) => (r.ok ? "ok" : r.code);

test("valid request passes, with the price and kickoff from Jupiter's event", () => {
  const r = run();
  assert.ok(r.ok);
  assert.equal(r.build.priceUsd, 0.28);
  assert.equal(r.build.kickoff.toISOString(), "2026-12-05T12:30:00.000Z");
});

test("missing or bad wallet is refused", () => {
  assert.equal(code(run({ ownerPubkey: undefined })), "wallet_missing");
  assert.equal(code(run({ ownerPubkey: "" })), "wallet_missing");
  assert.equal(code(run({ ownerPubkey: "not-a-wallet" })), "wallet_invalid");
  assert.equal(code(run({ ownerPubkey: 42 })), "wallet_missing");
  assert.equal(code(checkBuildBody(null, cap)), "bad_request");
  assert.equal(code(checkBuildBody([], cap)), "bad_request");
  assert.equal(code(checkBuildBody("x", cap)), "bad_request");
});

test("unknown market is refused", () => {
  assert.equal(code(run({ marketId: "x" })), "market_unknown"); // bad format, never fetched
  assert.equal(code(run({ marketId: "POLY-0000000" }, { market: null })), "market_unknown"); // Jupiter 404
  // Jupiter answered for a different id than asked
  assert.equal(code(run({}, { market: byId("POLY-7390953") })), "market_unknown");
});

test("unknown event is refused", () => {
  assert.equal(code(run({ eventId: "!" })), "event_unknown");
  assert.equal(code(run({}, { event: null })), "event_unknown");
});

test("a market that isn't one of the event's full-time result markets is refused", () => {
  const r = run({ marketId: DECOY });
  assert.equal(code(r), "market_not_in_event");
  assert.equal(r.ok ? 0 : r.status, 400);
});

test("a later match's eventId can't be used to skip the cutoff", () => {
  // Another event, kicking off a week later, that doesn't list the Chelsea market.
  const later: PredictionEvent = {
    ...event,
    eventId: "POLY-9999999",
    beginAt: String(Date.parse("2026-12-12T12:30:00.000Z") / 1000),
    markets: event.markets.map((m) => ({ ...m, marketId: `${m.marketId}-later` })),
  };
  const afterCutoff = Date.parse("2026-12-05T12:10:00.000Z");
  const r = run({ eventId: later.eventId }, { event: later, now: afterCutoff });
  assert.equal(code(r), "market_not_in_event");
});

test("closed market is refused", () => {
  const closed: Market = { ...byId(CHELSEA), status: "closed" };
  const r = run({}, { market: closed });
  assert.equal(code(r), "market_closed");
  assert.equal(r.ok ? 0 : r.status, 409);
});

test("cover closes 30 minutes before kickoff", () => {
  assert.ok(run({}, { now: Date.parse("2026-12-05T11:59:00.000Z") }).ok);
  assert.equal(code(run({}, { now: Date.parse("2026-12-05T12:00:00.000Z") })), "past_cutoff");
  assert.equal(code(run({}, { now: Date.parse("2026-12-05T13:00:00.000Z") })), "past_cutoff");
  // No kickoff from Jupiter: refused, not waved through.
  assert.equal(code(run({}, { event: { ...event, beginAt: "" } })), "past_cutoff");
});

test("below Jupiter's $5 minimum is refused", () => {
  assert.equal(code(run({ depositUsd: 4.99 })), "below_minimum");
  assert.equal(code(run({ depositUsd: 0 })), "below_minimum");
  assert.ok(run({ depositUsd: 5 }).ok);
  assert.equal(code(run({ depositUsd: "20" })), "deposit_invalid");
  assert.equal(code(run({ depositUsd: NaN })), "deposit_invalid");
});

test("above the cap is refused: $100 passes, $101 doesn't", () => {
  assert.ok(run({ depositUsd: 100 }).ok);
  const r = run({ depositUsd: 101 });
  assert.equal(code(r), "above_cap");
  assert.match(r.ok ? "" : r.error, /\$100\b/);
  assert.equal(code(run({ depositUsd: Infinity })), "deposit_invalid");
});

test("the env can only lower the cap", () => {
  assert.equal(effectiveCapUsd(undefined), MAX_COVER_USD);
  assert.equal(effectiveCapUsd("250"), 100);
  assert.equal(effectiveCapUsd("50"), 50);
  assert.equal(effectiveCapUsd(""), 100);
  assert.equal(effectiveCapUsd("abc"), 100);
  assert.equal(effectiveCapUsd("-5"), 100);
  assert.equal(effectiveCapUsd("0"), 0);
  // Production's MAX_DEPOSIT_USD=250 still refuses $101.
  const r = guardBuild({ body: body({ depositUsd: 101 }), capUsd: effectiveCapUsd("250"), event, market: byId(CHELSEA), now: before });
  assert.equal(code(r), "above_cap");
  // A lower env cap is enforced.
  const low = guardBuild({ body: body({ depositUsd: 60 }), capUsd: effectiveCapUsd("50"), event, market: byId(CHELSEA), now: before });
  assert.equal(code(low), "above_cap");
});

test("neededContracts must be a finite positive number", () => {
  for (const n of [undefined, null, NaN, Infinity, -1, 0, "345"]) {
    assert.equal(code(run({ neededContracts: n })), "needed_invalid", String(n));
  }
});

test("neededContracts can't be worth more than the cap at the current price", () => {
  // 28¢: cap $100 + 5% price slack = $105 → 375 contracts.
  assert.ok(run({ neededContracts: 375 }).ok);
  const r = run({ neededContracts: 376 });
  assert.equal(code(r), "needed_too_large");
  assert.equal(r.ok ? 0 : r.status, 422);
  assert.equal(code(run({ neededContracts: 1e9 })), "needed_too_large");
});

test("a market without a live price is refused", () => {
  const m = byId(CHELSEA);
  assert.equal(code(run({}, { market: { ...m, pricing: { ...m.pricing, buyYesPriceUsd: 0 } } })), "no_price");
});

test("preview: position payout is held to the promo's need", () => {
  const r = run();
  assert.ok(r.ok);
  assert.ok(guardPreview({ build: r.build, previewMarketId: CHELSEA, positionPayoutUsd: 350 }).ok);
  assert.equal(code(guardPreview({ build: r.build, previewMarketId: CHELSEA, positionPayoutUsd: 500 })), "over_hedge");
  // No payout in the preview, or an order for another market: refused, not waved through.
  assert.equal(code(guardPreview({ build: r.build, previewMarketId: CHELSEA, positionPayoutUsd: NaN })), "preview_mismatch");
  assert.equal(code(guardPreview({ build: r.build, previewMarketId: CHELSEA, positionPayoutUsd: 0 })), "preview_mismatch");
  assert.equal(code(guardPreview({ build: r.build, previewMarketId: DECOY, positionPayoutUsd: 350 })), "preview_mismatch");
});
