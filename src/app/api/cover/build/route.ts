import { NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { buildBuy, getMarket, MICRO } from "@/lib/jupiter";
import { MIN_ORDER_USD, withinCap } from "@/lib/cover";
import { BLOCKED_MESSAGE, buyingBlocked } from "@/lib/region";

export const preferredRegion = "fra1";

/** Safety ceiling for one cover purchase while the app is in beta. */
const MAX_DEPOSIT_USD = Number(process.env.MAX_DEPOSIT_USD ?? 100);

type Body = { ownerPubkey?: string; marketId?: string; depositUsd?: number; neededContracts?: number };

/** Build (not sign) a cover purchase and return Jupiter's exact preview. */
export async function POST(req: Request) {
  const body = ((await req.json().catch(() => null)) ?? {}) as Body;
  const { ownerPubkey, marketId, depositUsd, neededContracts } = body;
  const bad = (error: string) => NextResponse.json({ error }, { status: 400 });
  if (buyingBlocked(req.headers)) return NextResponse.json({ error: BLOCKED_MESSAGE }, { status: 451 });

  if (!ownerPubkey) return bad("Connect a wallet first.");
  try {
    new PublicKey(ownerPubkey);
  } catch {
    return bad("That wallet address isn't valid.");
  }
  if (!marketId || !/^[A-Za-z0-9-]{3,80}$/.test(marketId)) return bad("Unknown market.");
  if (!(typeof depositUsd === "number" && depositUsd >= MIN_ORDER_USD)) return bad("The minimum cover is $5.");
  if (depositUsd > MAX_DEPOSIT_USD) return bad(`Cover is limited to $${MAX_DEPOSIT_USD} per purchase during the beta.`);
  if (!(typeof neededContracts === "number" && neededContracts > 0)) return bad("Set up the promo first.");

  const apiKey = process.env.JUP_API_KEY;
  try {
    const market = await getMarket(marketId, apiKey);
    if (market.status !== "open") return NextResponse.json({ error: "This market is closed." }, { status: 409 });

    const built = await buildBuy(
      { ownerPubkey, marketId, depositMicro: String(Math.round(depositUsd * MICRO)) },
      apiKey,
    );
    const payoutUsd = Number(built.order.payoutUsd ?? 0) / MICRO;
    const priceUsd = market.pricing.buyYesPriceUsd / MICRO;
    // Hedge-only: never buy more than the promo can cost.
    if (payoutUsd > 0 && !withinCap({ payoutUsd, neededContracts, priceUsd })) {
      return NextResponse.json(
        { error: "This would cover more than the promo can cost. Promo Cover only buys cover, never extra." },
        { status: 422 },
      );
    }
    return NextResponse.json({
      transaction: built.transaction,
      context: built.execution?.context ?? null,
      orderPubkey: built.order.orderPubkey,
      positionPubkey: built.order.positionPubkey,
      contracts: Number(built.order.contractsDecimal ?? 0),
      costUsd: Number(built.order.orderCostUsd ?? 0) / MICRO,
      feeUsd: Number(built.order.estimatedTotalFeeUsd ?? 0) / MICRO,
      payoutUsd,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[cover/build]", msg);
    return NextResponse.json({ error: friendly(msg) }, { status: 502 });
  }
}

function friendly(msg: string): string {
  if (/unsupported_region/i.test(msg)) return "Jupiter doesn't accept orders from this region.";
  if (/insufficient|balance/i.test(msg)) return "Not enough USDC in this wallet.";
  if (/Minimum order/i.test(msg)) return "The minimum cover is $5.";
  if (/ 429 |rate limit/i.test(msg)) return "The market is busy. Try again in a few seconds.";
  return "Jupiter couldn't build the order. Try again shortly.";
}
