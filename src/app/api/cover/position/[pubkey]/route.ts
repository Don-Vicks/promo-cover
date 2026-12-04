import { NextResponse } from "next/server";
import { getMarket, getPosition, MICRO, positionContractsMicro, positionOwner } from "@/lib/jupiter";

export const preferredRegion = "fra1";

/**
 * Cover held by a position, read from Jupiter (never summed from our own
 * buys, since partial fills and price moves make that wrong), plus the
 * market's current price and status for top-ups.
 */
export async function GET(req: Request, { params }: { params: Promise<{ pubkey: string }> }) {
  const { pubkey } = await params;
  const marketId = new URL(req.url).searchParams.get("marketId");
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(pubkey)) return NextResponse.json({ error: "Bad position." }, { status: 400 });
  if (marketId && !/^[A-Za-z0-9-]{3,80}$/.test(marketId)) return NextResponse.json({ error: "Bad market." }, { status: 400 });
  const apiKey = process.env.JUP_API_KEY;
  try {
    const [pos, market] = await Promise.all([
      getPosition(pubkey, apiKey),
      marketId ? getMarket(marketId, apiKey) : Promise.resolve(null),
    ]);
    return NextResponse.json({
      exists: pos !== null,
      owner: pos ? positionOwner(pos) ?? null : null,
      contractsMicro: pos ? positionContractsMicro(pos) : 0,
      claimable: pos?.claimable ?? false,
      claimed: pos?.claimed ?? false,
      claimedUsd: Number(pos?.claimedUsd ?? 0) / MICRO,
      totalCostUsd: Number(pos?.totalCostUsd ?? 0) / MICRO,
      feesPaidUsd: Number(pos?.feesPaidUsd ?? 0) / MICRO,
      payoutUsd: Number(pos?.payoutUsd ?? 0) / MICRO,
      market: market
        ? { status: market.status, result: market.result, priceUsd: market.pricing.buyYesPriceUsd / MICRO }
        : null,
    });
  } catch (e) {
    console.error("[cover/position]", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Cover status is unavailable right now." }, { status: 502 });
  }
}
