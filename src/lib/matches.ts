import type { MatchResult } from "./jupiter.ts";
import { findGame, type Game } from "./espn.ts";

/** What the promo screen needs for one match. */
export type MatchOption = {
  eventId: string;
  title: string;
  league: string;
  kickoff: string;
  outcomes: { label: string; marketId: string; buyYes: number }[];
  /** ESPN's facts for the same match (crests, short names, form), when found. */
  game?: Game;
};

/** "Chelsea FC vs. Liverpool FC" → ["Chelsea FC", "Liverpool FC"]. */
export const titleTeams = (title: string) => title.split(/\s+vs\.?\s+/);

/** Attaches each match's ESPN game. Matches without one are left as they are. */
export function attachGames(matches: MatchOption[], games: Game[]): MatchOption[] {
  return matches.map((m) => {
    const game = findGame(games, m.kickoff, titleTeams(m.title));
    return game ? { ...m, game } : m;
  });
}

/**
 * Short outcome name: "Spurs win", "Draw", "Arsenal win". Uses ESPN's short
 * names when the match has a game, otherwise strips club suffixes.
 */
export function outcomeName(m: Pick<MatchOption, "title" | "game">, label: string): string {
  if (label === "Draw") return "Draw";
  const team = label.replace(/\s+win$/, "");
  const [home] = titleTeams(m.title);
  if (m.game) return `${team === home ? m.game.home.name : m.game.away.name} win`;
  return `${team.replace(/\s+(FC|AFC|CF|SC|FK)\b/g, "").replace(/^(FC|AFC)\s+/, "").trim()} win`;
}

const BIG = /arsenal|chelsea|liverpool|manchester|tottenham|real madrid|barcelona|bayern|paris|juventus|inter|milan|atletico|dortmund/i;

/** Short league name for a match: "Premier League" or "Champions League". */
export const leagueName = (m: Pick<MatchOption, "league">) => (/champions|ucl/i.test(m.league) ? "Champions League" : "Premier League");

/**
 * Matches in the order a bar would care about them: two big clubs first, then one, then the
 * Premier League before the Champions League, and the soonest first within each.
 */
export function byInterest(matches: MatchOption[]): MatchOption[] {
  const bigs = (m: MatchOption) => titleTeams(m.title).filter((t) => BIG.test(t)).length;
  const epl = (m: MatchOption) => (leagueName(m) === "Premier League" ? 1 : 0);
  return [...matches].sort((a, b) => bigs(b) - bigs(a) || epl(b) - epl(a) || Date.parse(a.kickoff) - Date.parse(b.kickoff));
}

/** Each side's chance and the draw's, in whole percent, from the market prices. */
export function sideChances(m: Pick<MatchOption, "outcomes">): { home: number; draw: number | null; away: number } {
  const pct = (o: { buyYes: number }) => Math.round((o.buyYes / 1_000_000) * 100);
  const draw = m.outcomes.find((o) => o.label === "Draw");
  const sides = m.outcomes.filter((o) => o !== draw);
  return { home: pct(sides[0]), draw: draw ? pct(draw) : null, away: pct(sides[sides.length - 1]) };
}

/**
 * The match to feature: the soonest with two big clubs, else the soonest with
 * one, else the soonest. Only looks a week ahead.
 */
export function featuredIndex(matches: MatchOption[], now = Date.now()): number {
  if (matches.length === 0) return -1;
  const week = now + 7 * 86_400_000;
  const bigs = (m: MatchOption) => titleTeams(m.title).filter((t) => BIG.test(t)).length;
  const order = matches
    .map((m, i) => ({ i, t: Date.parse(m.kickoff), b: bigs(m) }))
    .filter((x) => x.t <= week)
    .sort((a, b) => b.b - a.b || a.t - b.t);
  return order[0]?.i ?? 0;
}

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
