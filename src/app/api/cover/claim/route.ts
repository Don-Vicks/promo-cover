import { NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { buildClaim, getPosition, MICRO, positionOwner } from "@/lib/jupiter";

export const preferredRegion = "fra1";

/**
 * Build (not sign) the claim for a winning cover position. Only the wallet
 * that owns the position can claim it; the payout goes to that wallet.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { positionPubkey?: string; ownerPubkey?: string } | null;
  const { positionPubkey, ownerPubkey } = body ?? {};
  try {
    new PublicKey(positionPubkey ?? "");
    new PublicKey(ownerPubkey ?? "");
  } catch {
    return NextResponse.json({ error: "Connect the wallet that holds the cover." }, { status: 400 });
  }
  const apiKey = process.env.JUP_API_KEY;
  try {
    const pos = await getPosition(positionPubkey!, apiKey);
    if (!pos) return NextResponse.json({ error: "Cover position not found." }, { status: 404 });
    // Fail closed: a position whose owner Jupiter doesn't report can't be claimed here.
    const owner = positionOwner(pos);
    if (!owner || owner !== ownerPubkey) {
      return NextResponse.json({ error: "Connect the wallet that holds the cover to claim it." }, { status: 403 });
    }
    if (pos.claimed) return NextResponse.json({ error: "Already paid.", claimed: true }, { status: 409 });
    if (pos.claimable === false) return NextResponse.json({ error: "The result isn't confirmed yet." }, { status: 409 });

    const c = await buildClaim(positionPubkey!, ownerPubkey!, apiKey);
    return NextResponse.json({
      transaction: c.transaction,
      txMeta: c.txMeta,
      payoutUsd: Number(c.position?.payoutAmountUsd ?? pos.payoutUsd ?? 0) / MICRO,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[cover/claim]", msg);
    if (/not settled/i.test(msg)) return NextResponse.json({ error: "The result isn't confirmed yet." }, { status: 409 });
    if (/no claim|not required|auto/i.test(msg)) {
      return NextResponse.json({ error: "No claim needed. The payout goes to your wallet automatically." }, { status: 409 });
    }
    return NextResponse.json({ error: "Jupiter couldn't build the claim. Try again shortly; it is also paid automatically after 24 hours." }, { status: 502 });
  }
}
