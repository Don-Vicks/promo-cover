import { NextResponse } from "next/server";
import { buildBuy, getMarket, JUP_BASE, MICRO } from "@/lib/jupiter";
import type { Market, PredictionEvent } from "@/lib/jupiter";
import { effectiveCapUsd } from "@/lib/cover";
import { checkBuildBody, guardBuild, guardPreview } from "@/lib/guard";
import type { GuardFail } from "@/lib/guard";
import { BLOCKED_MESSAGE, buyingBlocked } from "@/lib/region";

export const preferredRegion = "fra1";

/**
 * Build (not sign) a cover purchase and return Jupiter's exact preview.
 * Every rule lives in src/lib/guard.ts; this route only fetches Jupiter's data
 * for it. The cap is $100 (MAX_COVER_USD); MAX_DEPOSIT_USD can only lower it.
 */
export async function POST(req: Request) {
  if (buyingBlocked(req.headers)) return NextResponse.json({ error: BLOCKED_MESSAGE }, { status: 451 });
  const body: unknown = await req.json().catch(() => null);
  const capUsd = effectiveCapUsd(process.env.MAX_DEPOSIT_USD);
  const refuse = (f: GuardFail) => NextResponse.json({ error: f.error, code: f.code }, { status: f.status });

  // Malformed requests never reach Jupiter.
  const pre = checkBuildBody(body, capUsd);
  if (!pre.ok) return refuse(pre);
  const { ownerPubkey, eventId, marketId, depositUsd } = pre.req;

  const apiKey = process.env.JUP_API_KEY;
  try {
    const [event, market] = await Promise.all([fetchEvent(eventId, apiKey), orNull(getMarket(marketId, apiKey))]);
    const g = guardBuild({ body, capUsd, event, market, now: Date.now() });
    if (!g.ok) return refuse(g);

    const built = await buildBuy(
      { ownerPubkey, marketId, depositMicro: String(Math.round(depositUsd * MICRO)) },
      apiKey,
    );
    const payoutUsd = Number(built.order.payoutUsd ?? 0) / MICRO;
    // Every buy on a market adds to one position: check the position after this order.
    const positionPayoutUsd = Number(built.order.newPayoutUsd ?? built.order.payoutUsd ?? NaN) / MICRO;
    const p = guardPreview({ build: g.build, previewMarketId: built.order.marketId, positionPayoutUsd });
    if (!p.ok) return refuse(p);

    return NextResponse.json({
      transaction: built.transaction,
      context: built.execution?.context ?? null,
      orderPubkey: built.order.orderPubkey,
      positionPubkey: built.order.positionPubkey,
      contracts: Number(built.order.contractsDecimal ?? 0),
      costUsd: Number(built.order.orderCostUsd ?? 0) / MICRO,
      feeUsd: Number(built.order.estimatedTotalFeeUsd ?? 0) / MICRO,
      payoutUsd,
      positionPayoutUsd,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[cover/build]", msg);
    return NextResponse.json({ error: friendly(msg) }, { status: 502 });
  }
}

/** Null when Jupiter says the id doesn't exist (400/404); other errors still throw. */
async function orNull<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch (e) {
    if (e instanceof Error && /: (400|404) /.test(e.message)) return null;
    throw e;
  }
}

/** The event with all its markets, re-read from Jupiter; null when it doesn't exist. */
async function fetchEvent(eventId: string, apiKey?: string): Promise<PredictionEvent | null> {
  const res = await fetch(`${JUP_BASE}/events/${encodeURIComponent(eventId)}`, {
    headers: apiKey ? { "x-api-key": apiKey } : {},
    cache: "no-store",
  });
  if (res.status === 400 || res.status === 404) return null;
  if (!res.ok) throw new Error(`Jupiter /events: ${res.status} ${await res.text()}`);
  const r = (await res.json()) as PredictionEvent | { data: PredictionEvent };
  const ev = "data" in r ? r.data : r;
  return Array.isArray(ev?.markets) ? ev : { ...ev, markets: [] as Market[] };
}

function friendly(msg: string): string {
  if (/unsupported_region/i.test(msg)) return "Jupiter doesn't accept orders from this region.";
  if (/insufficient|balance/i.test(msg)) return "Not enough USDC in this wallet.";
  if (/simulation_failed/i.test(msg)) return "The order failed a test run. Check the wallet holds enough USDC and a little SOL for fees.";
  if (/Minimum order/i.test(msg)) return "The minimum cover is $5.";
  if (/ 429 |rate limit/i.test(msg)) return "The market is busy. Try again in a few seconds.";
  return "Jupiter couldn't build the order. Try again shortly.";
}
