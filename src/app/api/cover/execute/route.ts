import { NextResponse } from "next/server";
import { executeSigned } from "@/lib/jupiter";
import { BLOCKED_MESSAGE, buyingBlocked } from "@/lib/region";

export const preferredRegion = "fra1";

/** Submit a wallet-signed cover purchase to Jupiter. */
export async function POST(req: Request) {
  if (buyingBlocked(req.headers)) return NextResponse.json({ error: BLOCKED_MESSAGE }, { status: 451 });
  const body = (await req.json().catch(() => null)) as { signedTransaction?: string; context?: unknown } | null;
  const tx = body?.signedTransaction;
  // A signed Solana transaction is at most 1,232 bytes: about 1,650 characters of base64.
  if (typeof tx !== "string" || tx.length > 2_000 || !/^[A-Za-z0-9+/=]+$/.test(tx)) {
    return NextResponse.json({ error: "Missing signed transaction." }, { status: 400 });
  }
  try {
    const r = await executeSigned(
      { signedTransaction: tx, ...(body?.context ? { context: body.context } : {}) },
      process.env.JUP_API_KEY,
    );
    if (r.error) return NextResponse.json({ error: r.error, signature: r.signature ?? null }, { status: 502 });
    return NextResponse.json({ status: r.status, signature: r.signature ?? null });
  } catch (e) {
    console.error("[cover/execute]", e instanceof Error ? e.message : e);
    return NextResponse.json(
      { error: "The purchase couldn't be submitted. Check your wallet history before trying again." },
      { status: 502 },
    );
  }
}
