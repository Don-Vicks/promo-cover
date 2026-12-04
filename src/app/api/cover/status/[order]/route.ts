import { NextResponse } from "next/server";
import { orderStatus } from "@/lib/jupiter";

export const preferredRegion = "fra1";

export async function GET(_req: Request, { params }: { params: Promise<{ order: string }> }) {
  const { order } = await params;
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(order)) {
    return NextResponse.json({ error: "Bad order id." }, { status: 400 });
  }
  try {
    const s = await orderStatus(order, process.env.JUP_API_KEY);
    return NextResponse.json({ status: s.status, signature: s.latestSignature ?? null });
  } catch {
    // Straight after submission Jupiter may have no history for the order yet.
    return NextResponse.json({ status: "pending", signature: null });
  }
}
