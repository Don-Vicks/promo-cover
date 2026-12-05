import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { espnLeague, findGame, parseScoreboard, sameTeam, teamsFromRules } from "./espn.ts";
import { attachGames, featuredIndex, outcomeName, type MatchOption } from "./matches.ts";

// ESPN's real Premier League scoreboard for Sun 6 Dec 2026, read on 5 Dec.
const board = JSON.parse(readFileSync(new URL("./fixture-espn-eng1.json", import.meta.url), "utf8"));
const games = parseScoreboard(board, "eng.1");

test("parses crests, short names, form and record from a real scoreboard", () => {
  assert.equal(games.length, 3);
  const nld = games.find((g) => g.home.abbr === "TOT")!;
  assert.equal(nld.home.name, "Spurs");
  assert.equal(nld.away.name, "Arsenal");
  assert.equal(nld.kickoff, "2026-12-06T16:30:00.000Z");
  assert.equal(nld.state, "pre");
  assert.equal(nld.home.score, null); // no score before kickoff
  assert.match(nld.away.logo ?? "", /^https:\/\/.+\.png$/);
  assert.match(nld.away.form ?? "", /^[WDL]{5}$/);
  assert.match(nld.away.record ?? "", /^\d+-\d+-\d+$/);
  assert.equal(nld.venue, "Tottenham Hotspur Stadium");
});

test("malformed responses give no games, not an error", () => {
  for (const body of [null, {}, { events: "x" }, { events: [{ competitions: [{}] }] }]) {
    assert.deepEqual(parseScoreboard(body, "eng.1"), []);
  }
});

test("team names match across providers, but Manchester United is not Manchester City", () => {
  assert.equal(sameTeam("Tottenham Hotspur FC", "Tottenham Hotspur"), true);
  assert.equal(sameTeam("AFC Bournemouth", "Bournemouth"), true);
  assert.equal(sameTeam("Brighton & Hove Albion FC", "Brighton & Hove Albion"), true);
  assert.equal(sameTeam("Manchester United FC", "Manchester City"), false);
  assert.equal(sameTeam("Newcastle United FC", "Sunderland"), false);
});

test("finds the game by kickoff and team names; wrong time or teams find nothing", () => {
  const g = findGame(games, "2026-12-06T16:30:00.000Z", ["Tottenham Hotspur FC", "Arsenal FC"]);
  assert.equal(g?.home.abbr, "TOT");
  assert.equal(findGame(games, "2026-12-06T19:00:00.000Z", ["Tottenham Hotspur FC", "Arsenal FC"]), null);
  assert.equal(findGame(games, "2026-12-06T16:30:00.000Z", ["Chelsea FC"]), null);
  // Two games at 14:00: each finds its own.
  assert.equal(findGame(games, "2026-12-06T14:00:00.000Z", ["Everton FC", "Fulham FC"])?.home.abbr, "EVE");
  assert.equal(findGame(games, "2026-12-06T14:00:00.000Z", ["Newcastle United FC", "Sunderland AFC"])?.home.abbr, "NEW");
});

test("reads both teams from a market's rules text", () => {
  const rules = "In the upcoming Premier League game between Chelsea FC and Liverpool FC, originally scheduled for Saturday…";
  assert.deepEqual(teamsFromRules(rules), ["Chelsea FC", "Liverpool FC"]);
  assert.deepEqual(teamsFromRules("no teams here"), []);
});

test("league labels map to ESPN slugs", () => {
  assert.equal(espnLeague("Premier League 2025"), "eng.1");
  assert.equal(espnLeague("epl"), "eng.1");
  assert.equal(espnLeague("UEFA Champions League 2025"), "uefa.champions");
  assert.equal(espnLeague("ucl"), "uefa.champions");
});

const m = (title: string, kickoff: string): MatchOption => ({
  eventId: title, title, league: "Premier League 2025", kickoff,
  outcomes: [
    { label: `${title.split(" vs. ")[0]} win`, marketId: "h", buyYes: 300_000 },
    { label: "Draw", marketId: "d", buyYes: 250_000 },
    { label: `${title.split(" vs. ")[1]} win`, marketId: "a", buyYes: 450_000 },
  ],
});

test("attaches games and names outcomes with ESPN's short names", () => {
  const [nld, other] = attachGames(
    [m("Tottenham Hotspur FC vs. Arsenal FC", "2026-12-06T16:30:00.000Z"), m("Viking FK vs. Feyenoord Rotterdam", "2026-12-08T17:45:00.000Z")],
    games,
  );
  assert.equal(nld.game?.home.name, "Spurs");
  assert.equal(other.game, undefined);
  assert.equal(outcomeName(nld, "Tottenham Hotspur FC win"), "Spurs win");
  assert.equal(outcomeName(nld, "Arsenal FC win"), "Arsenal win");
  assert.equal(outcomeName(nld, "Draw"), "Draw");
  assert.equal(outcomeName(other, "Viking FK win"), "Viking win"); // no game: suffix stripped
});

test("features the soonest match between two big clubs this week", () => {
  const now = Date.parse("2026-12-05T09:00:00.000Z");
  const list = [
    m("Everton FC vs. Fulham FC", "2026-12-06T14:00:00.000Z"),
    m("Brentford FC vs. Manchester City FC", "2026-12-05T20:00:00.000Z"),
    m("Tottenham Hotspur FC vs. Arsenal FC", "2026-12-06T16:30:00.000Z"),
    m("Liverpool FC vs. Arsenal FC", "2026-12-20T16:30:00.000Z"), // more than a week out
  ];
  assert.equal(featuredIndex(list, now), 2);
  assert.equal(featuredIndex([list[0], list[1]], now), 1); // one big club beats none
  assert.equal(featuredIndex([], now), -1);
});
