import type { MatchResult } from "./jupiter.ts";

/** What the promo screen needs for one match. */
export type MatchOption = {
  eventId: string;
  title: string;
  league: string;
  kickoff: string;
  outcomes: { label: string; marketId: string; buyYes: number }[];
};

export type Snapshot = { takenAt: string; matches: MatchOption[] };

export function toOption(m: MatchResult): MatchOption {
  return {
    eventId: m.eventId,
    title: m.title,
    league: m.league,
    kickoff: m.kickoff.toISOString(),
    outcomes: [
      { label: `${m.home.team} win`, marketId: m.home.market.marketId, buyYes: m.home.market.pricing.buyYesPriceUsd },
      ...(m.draw ? [{ label: "Draw", marketId: m.draw.marketId, buyYes: m.draw.pricing.buyYesPriceUsd }] : []),
      { label: `${m.away.team} win`, marketId: m.away.market.marketId, buyYes: m.away.market.pricing.buyYesPriceUsd },
    ],
  };
}

/**
 * Live matches when Jupiter answers; otherwise the bundled snapshot, limited to
 * matches that haven't kicked off. Snapshot mode shows a banner and disables
 * buying, because its prices are stale.
 */
export function chooseMatches(
  live: MatchOption[] | null,
  snapshot: Snapshot,
  now = Date.now(),
): { matches: MatchOption[]; snapshotAt: string | null } {
  if (live && live.length > 0) return { matches: live, snapshotAt: null };
  return {
    matches: snapshot.matches.filter((m) => new Date(m.kickoff).getTime() > now),
    snapshotAt: snapshot.takenAt,
  };
}
