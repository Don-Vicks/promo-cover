// Server-side guard for POST /api/cover/build. Pure and network-free: the route
// fetches the event and market from Jupiter, then hands them in here with the
// request body, the cap and the clock, so every rule is unit-tested.
//
// What the server enforces (from Jupiter's data, never from the client's):
// - a valid Solana wallet address is given;
// - the market is one of the event's three full-time result markets (home win,
//   draw, away win), matched by rule text the same way the match list is built;
// - that market is open on Jupiter;
// - the time is more than 30 minutes before that same event's kickoff;
// - one purchase deposits at least $5 (Jupiter's minimum) and at most the cap
//   ($100, or lower if MAX_DEPOSIT_USD is set lower; the env can't raise it);
// - neededContracts is a finite positive number, and buying that many contracts
//   at the market's current price costs no more than the cap (+5% for price
//   movement between quote and build);
// - after Jupiter previews the order, the position's total payout is at most
//   neededContracts plus one $5 minimum order's worth (or +5%, whichever is
//   larger), so Keeper never buys more cover than the promo can cost.
//
// What it cannot enforce: the server keeps no promo record, so neededContracts
// is still the client's claim of how many contracts the promo needs. The
// server can bound it (positive, and worth no more than the cap at today's
// price) but cannot check it against the promo's real terms (refund per order
// × most orders ÷ naira rate). Repeat purchases on one market add to one
// position, and the position check counts all of them, so one wallet can't
// grow a position past about one cap's worth of contracts at the current
// price. The server can't see across wallets or markets: a shop using several
// wallets, or several matches, gets a cap on each. It only builds orders; the
// wallet owner still has to sign, so nobody can spend another wallet's USDC.
// The receipt page (/p/) is where anyone checks a promo's terms against its
// position.

import { PublicKey } from "@solana/web3.js";
import { CUTOFF_MINUTES, findMatchResult, MICRO } from "./jupiter.ts";
import type { Market, PredictionEvent } from "./jupiter.ts";
import { MIN_ORDER_USD, withinCap } from "./cover.ts";

/** Room for the price moving between the shop's quote and the build. */
export const PRICE_SLACK = 0.05;

const ID_RE = /^[A-Za-z0-9-]{3,80}$/;

export type GuardCode =
  | "bad_request"
  | "wallet_missing"
  | "wallet_invalid"
  | "market_unknown"
  | "event_unknown"
  | "deposit_invalid"
  | "below_minimum"
  | "above_cap"
  | "needed_invalid"
  | "not_a_match"
  | "market_not_in_event"
  | "market_closed"
  | "past_cutoff"
  | "no_price"
  | "needed_too_large"
  | "preview_mismatch"
  | "over_hedge";

export type GuardFail = { ok: false; status: 400 | 409 | 422 | 502; code: GuardCode; error: string };

export type BuildRequest = {
  ownerPubkey: string;
  eventId: string;
  marketId: string;
  depositUsd: number;
  /** Contracts the whole promo needs (its cap), not just this buy. Client-supplied. */
  neededContracts: number;
};

export type CheckedBuild = BuildRequest & { priceUsd: number; kickoff: Date };

const fail = (status: GuardFail["status"], code: GuardCode, error: string): GuardFail => ({ ok: false, status, code, error });

export const capMessage = (capUsd: number): string =>
  capUsd < MIN_ORDER_USD
    ? "Buying cover is paused right now."
    : `Cover is limited to $${capUsd} per promo during the beta.`;

/**
 * Checks that need no Jupiter data. The route runs this first so malformed
 * requests never reach Jupiter; guardBuild runs it again.
 */
export function checkBuildBody(body: unknown, capUsd: number): { ok: true; req: BuildRequest } | GuardFail {
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail(400, "bad_request", "That request isn't valid.");
  const b = body as Record<string, unknown>;
  const { ownerPubkey, eventId, marketId, depositUsd, neededContracts } = b;

  if (typeof ownerPubkey !== "string" || ownerPubkey === "") return fail(400, "wallet_missing", "Connect a wallet first.");
  try {
    new PublicKey(ownerPubkey);
  } catch {
    return fail(400, "wallet_invalid", "That wallet address isn't valid.");
  }
  if (typeof marketId !== "string" || !ID_RE.test(marketId)) return fail(400, "market_unknown", "Unknown market.");
  if (typeof eventId !== "string" || !ID_RE.test(eventId)) return fail(400, "event_unknown", "Unknown match.");
  if (typeof depositUsd !== "number" || !Number.isFinite(depositUsd)) {
    return fail(400, "deposit_invalid", "The cover amount must be a number of dollars.");
  }
  if (depositUsd < MIN_ORDER_USD) return fail(400, "below_minimum", "The minimum cover is $5.");
  if (depositUsd > capUsd) return fail(400, "above_cap", capMessage(capUsd));
  if (typeof neededContracts !== "number" || !Number.isFinite(neededContracts) || neededContracts <= 0) {
    return fail(400, "needed_invalid", "Set up the promo first.");
  }
  return { ok: true, req: { ownerPubkey, eventId, marketId, depositUsd, neededContracts } };
}

/**
 * Every pre-build rule. `event` is Jupiter's event for body.eventId (with its
 * markets) and `market` is Jupiter's live market for body.marketId; pass null
 * for either when Jupiter doesn't know it.
 */
export function guardBuild(args: {
  body: unknown;
  capUsd: number;
  event: PredictionEvent | null;
  market: Market | null;
  now: number;
}): { ok: true; build: CheckedBuild } | GuardFail {
  const checked = checkBuildBody(args.body, args.capUsd);
  if (!checked.ok) return checked;
  const req = checked.req;
  const { event, market } = args;

  if (!event || event.eventId !== req.eventId) return fail(400, "event_unknown", "Unknown match.");
  if (!market || market.marketId !== req.marketId) return fail(400, "market_unknown", "Unknown market.");

  // The same matching the match list uses: only the full-time home/draw/away markets.
  const result = findMatchResult(event);
  if (!result) return fail(409, "not_a_match", "This event has no full-time result markets to cover.");
  const allowed = [result.home.market.marketId, result.away.market.marketId, result.draw?.marketId].filter(Boolean);
  if (!allowed.includes(req.marketId)) {
    return fail(400, "market_not_in_event", "That market isn't a full-time result of this match.");
  }

  if (market.status !== "open") return fail(409, "market_closed", "This market is closed.");

  // Cutoff from the same event the market belongs to, never from the client.
  const kickoffMs = result.kickoff.getTime();
  if (!Number.isFinite(kickoffMs) || args.now >= kickoffMs - CUTOFF_MINUTES * 60_000) {
    return fail(409, "past_cutoff", "Cover closes 30 minutes before kickoff.");
  }

  const priceUsd = (market.pricing?.buyYesPriceUsd ?? NaN) / MICRO;
  if (!(priceUsd > 0 && priceUsd < 1)) return fail(409, "no_price", "This market has no live price right now.");

  // neededContracts is the client's word; bound it to one cap's worth at today's price.
  if (req.neededContracts * priceUsd > args.capUsd * (1 + PRICE_SLACK) + 1e-9) {
    return fail(422, "needed_too_large", `This promo needs more cover than one purchase allows. ${capMessage(args.capUsd)}`);
  }

  return { ok: true, build: { ...req, priceUsd, kickoff: result.kickoff } };
}

/**
 * Post-build check on Jupiter's order preview. Every buy on a market adds to
 * one position, so the position's payout after this order is checked against
 * the whole promo's need. A preview without a payout can't be checked, so it
 * is refused rather than passed.
 */
export function guardPreview(args: {
  build: CheckedBuild;
  previewMarketId: string | undefined;
  positionPayoutUsd: number;
}): { ok: true } | GuardFail {
  if (args.previewMarketId !== undefined && args.previewMarketId !== args.build.marketId) {
    return fail(502, "preview_mismatch", "Jupiter returned an order for a different market. Nothing was built.");
  }
  if (!(Number.isFinite(args.positionPayoutUsd) && args.positionPayoutUsd > 0)) {
    return fail(502, "preview_mismatch", "Jupiter's preview didn't include the payout. Try again shortly.");
  }
  if (!withinCap({ payoutUsd: args.positionPayoutUsd, neededContracts: args.build.neededContracts, priceUsd: args.build.priceUsd })) {
    return fail(422, "over_hedge", "This would cover more than the promo can cost. Keeper only buys cover, never extra.");
  }
  return { ok: true };
}
