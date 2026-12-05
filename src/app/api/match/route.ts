import { NextResponse } from "next/server";
import { gameFor } from "@/lib/espn";

export const preferredRegion = "fra1";

/**
 * Live status and score for one match, from ESPN. Display only: a missing game
 * is `{ game: null }`, never an error.
 * GET /api/match?kickoff=2026-12-06T16:30:00Z&teams=Tottenham Hotspur FC|Arsenal FC&league=epl
 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const kickoff = Date.parse(q.get("kickoff") ?? "");
  const teams = (q.get("teams") ?? "").split("|").map((t) => t.trim()).filter(Boolean).slice(0, 2);
  if (!Number.isFinite(kickoff) || teams.length === 0 || teams.some((t) => t.length > 80)) {
    return NextResponse.json({ error: "Bad match." }, { status: 400 });
  }
  const league = q.get("league") ?? undefined;
  const game = await gameFor(kickoff, teams, league).catch(() => null);
  return NextResponse.json({ game }, { headers: { "cache-control": "public, s-maxage=30, stale-while-revalidate=60" } });
}
