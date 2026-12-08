import { NextResponse } from "next/server";
import { isNotFound, orderStatus } from "@/lib/jupiter";

export const preferredRegion = "fra1";

export async function GET(_req: Request, { params }: { params: Promise<{ order: string }> }) {
  const { order } = await params;
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(order)) {
    return NextResponse.json({ error: "Bad order id." }, { status: 400 });
  }
  try {
    const s = await orderStatus(order, process.env.JUP_API_KEY);
    return NextResponse.json({ status: s.status, signature: s.latestSignature ?? null });
  } catch (e) {
    // Straight after submission Jupiter may have no history for the order yet; any other failure is an error.
    if (isNotFound(e)) return NextResponse.json({ status: "pending", signature: null });
    return NextResponse.json({ error: "Couldn't read the order's status." }, { status: 502 });
  }
}
