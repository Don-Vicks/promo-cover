import { NextResponse } from "next/server";
import { getMarket, MICRO } from "@/lib/jupiter";

export const preferredRegion = "fra1";

/** A market's current YES price and status, for the first cover buy. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[A-Za-z0-9-]{3,80}$/.test(id)) return NextResponse.json({ error: "Bad market." }, { status: 400 });
  try {
    const m = await getMarket(id, process.env.JUP_API_KEY);
    return NextResponse.json({
      market: { status: m.status, result: m.result, priceUsd: m.pricing.buyYesPriceUsd / MICRO },
    });
  } catch (e) {
    console.error("[cover/market]", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Live prices are unavailable right now." }, { status: 502 });
  }
}
