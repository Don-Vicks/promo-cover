// Match facts from ESPN's public soccer scoreboard (no key): crests, short names,
// form, record, venue, and live status/score. Prices never come from here; this
// only dresses Jupiter's matches. Every failure degrades to "no data", never an error.

const BASE = "https://site.api.espn.com/apis/site/v2/sports/soccer";
const TIMEOUT_MS = 6_000;
const CACHE_MS = 5 * 60_000;
const LIVE_CACHE_MS = 45_000;

export type GameTeam = {
  /** ESPN's short name: "Spurs", "Man Utd", "Nottm Forest". */
  name: string;
  /** Full name: "Tottenham Hotspur". Used for matching. */
  fullName: string;
  abbr: string;
  logo: string | null;
  /** Last five results, oldest first: "DWWLW". */
  form: string | null;
  /** Season record W-D-L: "9-3-1". */
  record: string | null;
  color: string | null;
  score: number | null;
};

export type Game = {
  id: string;
  league: EspnLeague;
  kickoff: string;
  home: GameTeam;
  away: GameTeam;
  venue: string | null;
  /** pre = not started, in = live, post = finished. */
  state: "pre" | "in" | "post";
  /** "Second Half", "FT", "Postponed"… */
  detail: string;
  /** "67'" while live. */
  clock: string | null;
};

export type EspnLeague = "eng.1" | "uefa.champions";

/** Jupiter's league label ("Premier League 2025", "epl", "UEFA Champions League 2025") → ESPN slug. */
export function espnLeague(league: string): EspnLeague {
  return /champions|ucl/i.test(league) ? "uefa.champions" : "eng.1";
}

type Json = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);
const num = (v: unknown) => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};
const obj = (v: unknown) => (v && typeof v === "object" ? (v as Json) : {});
const arr = (v: unknown) => (Array.isArray(v) ? (v as Json[]) : []);

function team(c: Json, started: boolean): GameTeam {
  const t = obj(c.team);
  const logo = str(t.logo) ?? str(arr(t.logos)[0]?.href);
  const color = str(t.color);
  return {
    name: str(t.shortDisplayName) ?? str(t.displayName) ?? "",
    fullName: str(t.displayName) ?? str(t.shortDisplayName) ?? "",
    abbr: str(t.abbreviation) ?? "",
    logo: logo ? logo.replace(/^http:/, "https:") : null,
    form: str(c.form),
    record: str(arr(c.records)[0]?.summary),
    color: color ? `#${color.replace(/^#/, "")}` : null,
    score: started ? num(c.score) : null,
  };
}

/** Parses one scoreboard response. Skips anything malformed. */
export function parseScoreboard(body: unknown, league: EspnLeague): Game[] {
  const out: Game[] = [];
  for (const e of arr(obj(body).events)) {
    const c = arr(e.competitions)[0];
    if (!c) continue;
    const sides = arr(c.competitors);
    const h = sides.find((s) => s.homeAway === "home");
    const a = sides.find((s) => s.homeAway === "away");
    const kickoff = str(e.date) ?? str(c.date);
    if (!h || !a || !kickoff) continue;
    const status = obj(c.status);
    const type = obj(status.type);
    const state = type.state === "in" || type.state === "post" ? type.state : "pre";
    out.push({
      id: String(e.id ?? c.id ?? ""),
      league,
      kickoff: new Date(kickoff).toISOString(),
      home: team(h, state !== "pre"),
      away: team(a, state !== "pre"),
      venue: str(obj(c.venue).fullName),
      state,
      detail: str(type.shortDetail) ?? str(type.description) ?? "",
      clock: state === "in" ? str(status.displayClock) : null,
    });
  }
  return out;
}

/** "Manchester United FC" → "manchesterunited"; "AFC Bournemouth" → "bournemouth". */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\b(fc|afc|cf|sc|fk|ac|ssc|sv|vfb|rb|club|de|the)\b/g, "")
    .replace(/[^a-z]/g, "");
}

/** Same club under two providers' spellings. */
export function sameTeam(a: string, b: string): boolean {
  const x = norm(a);
  const y = norm(b);
  if (!x || !y) return false;
  // Containment only: a prefix rule would equate Manchester United and Manchester City.
  return x === y || (Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x)));
}

const sideMatches = (name: string, t: GameTeam) => sameTeam(name, t.fullName) || sameTeam(name, t.name);

/**
 * The ESPN game for a kickoff and team names. Kickoffs must be within 15 minutes;
 * the game matching the most names wins (both teams beats one).
 */
export function findGame(games: Game[], kickoff: string | number, names: string[]): Game | null {
  const t = typeof kickoff === "number" ? kickoff : Date.parse(kickoff);
  let best: Game | null = null;
  let bestScore = 0;
  for (const g of games) {
    if (Math.abs(Date.parse(g.kickoff) - t) > 15 * 60_000) continue;
    const score = names.filter((n) => n && (sideMatches(n, g.home) || sideMatches(n, g.away))).length;
    if (score > bestScore) [best, bestScore] = [g, score];
  }
  return best;
}

/** "In the upcoming Premier League game between Chelsea FC and Liverpool FC, …" → both names. */
export function teamsFromRules(rules: string): string[] {
  const m = /game between (.+?) and (.+?),/i.exec(rules);
  return m ? [m[1].trim(), m[2].trim()] : [];
}

const ymd = (t: number) => new Date(t).toISOString().slice(0, 10).replace(/-/g, "");

const boards = new Map<string, { at: number; games: Game[] }>();

/** One league's games on one (UTC) day, cached in memory. */
export async function scoreboard(league: EspnLeague, day: string, now = Date.now()): Promise<Game[]> {
  const key = `${league}:${day}`;
  const hit = boards.get(key);
  const live = hit?.games.some((g) => g.state === "in");
  if (hit && now - hit.at < (live ? LIVE_CACHE_MS : CACHE_MS)) return hit.games;
  try {
    const res = await fetch(`${BASE}/${league}/scoreboard?dates=${day}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`ESPN ${res.status}`);
    const games = parseScoreboard(await res.json(), league);
    boards.set(key, { at: now, games });
    return games;
  } catch (e) {
    console.warn("[espn]", league, day, e instanceof Error ? e.message : e);
    return hit?.games ?? []; // stale beats nothing
  }
}

/** All games for a set of (league, kickoff) pairs, one request per league-day. */
export async function gamesFor(items: { league: string; kickoff: string | number }[]): Promise<Game[]> {
  const keys = new Set<string>();
  for (const i of items) {
    const t = typeof i.kickoff === "number" ? i.kickoff : Date.parse(i.kickoff);
    if (Number.isFinite(t)) keys.add(`${espnLeague(i.league)}|${ymd(t)}`);
  }
  const lists = await Promise.all(
    [...keys].map((k) => {
      const [league, day] = k.split("|") as [EspnLeague, string];
      return scoreboard(league, day);
    }),
  );
  return lists.flat();
}

/** One game by kickoff and team names, trying both leagues when the league is unknown. */
export async function gameFor(kickoff: string | number, names: string[], league?: string): Promise<Game | null> {
  const leagues = league ? [league] : ["eng.1", "uefa.champions"];
  const games = await gamesFor(leagues.map((l) => ({ league: l === "eng.1" ? "epl" : l === "uefa.champions" ? "ucl" : l, kickoff })));
  return findGame(games, kickoff, names);
}
