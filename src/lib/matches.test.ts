import { test } from "node:test";
import assert from "node:assert/strict";
import { byInterest, chooseMatches, sideChances, type MatchOption, type Snapshot } from "./matches.ts";
import { buyingBlocked } from "./region.ts";

const match = (eventId: string, kickoff: string): MatchOption => ({
  eventId, title: eventId, league: "epl", kickoff, outcomes: [],
});
const snap: Snapshot = {
  takenAt: "2026-12-04T21:00:00.000Z",
  matches: [match("old", "2026-12-04T12:00:00.000Z"), match("next", "2026-12-06T16:30:00.000Z")],
};
const now = Date.parse("2026-12-05T09:00:00.000Z");

test("live matches win when Jupiter answers", () => {
  const r = chooseMatches([match("live", "2026-12-06T16:30:00.000Z")], snap, now);
  assert.equal(r.snapshotAt, null);
  assert.deepEqual(r.matches.map((m) => m.eventId), ["live"]);
});

test("falls back to the snapshot, without matches that already kicked off", () => {
  for (const live of [null, []]) {
    const r = chooseMatches(live, snap, now);
    assert.equal(r.snapshotAt, snap.takenAt);
    assert.deepEqual(r.matches.map((m) => m.eventId), ["next"]);
  }
});

test("buying is refused for Jupiter's blocked countries only", () => {
  const h = (c?: string) => new Headers(c ? { "x-vercel-ip-country": c } : {});
  assert.equal(buyingBlocked(h("US")), true);
  assert.equal(buyingBlocked(h("GB")), true);
  assert.equal(buyingBlocked(h("kr")), true);
  assert.equal(buyingBlocked(h("NG")), false);
  assert.equal(buyingBlocked(h()), false); // local dev: no header
});

const fx = (title: string, league: string, kickoff: string, p = [500_000, 250_000, 250_000]): MatchOption => ({
  eventId: title,
  title,
  league,
  kickoff,
  outcomes: [
    { label: `${title.split(" vs. ")[0]} win`, marketId: "h", buyYes: p[0] },
    { label: "Draw", marketId: "d", buyYes: p[1] },
    { label: `${title.split(" vs. ")[1]} win`, marketId: "a", buyYes: p[2] },
  ],
});

test("matches a bar cares about come first: big clubs, then the Premier League, then the soonest", () => {
  const order = byInterest([
    fx("Villarreal CF vs. Sabah FK", "UEFA Champions League 2025", "2026-12-08T17:45:00Z"),
    fx("Fulham FC vs. Brentford FC", "Premier League 2025", "2026-12-12T15:00:00Z"),
    fx("Manchester City FC vs. Chelsea FC", "Premier League 2025", "2026-12-12T17:30:00Z"),
    fx("Aston Villa FC vs. Paris Saint-Germain", "UEFA Champions League 2025", "2026-12-08T20:00:00Z"),
    fx("Leeds United vs. Wolves", "Premier League 2025", "2026-12-11T20:00:00Z"),
  ]).map((m) => m.title.split(" vs. ")[0]);
  assert.deepEqual(order, ["Manchester City FC", "Aston Villa FC", "Leeds United", "Fulham FC", "Villarreal CF"]);
});

test("each side's chance is read from its own market, with the draw apart", () => {
  const c = sideChances(fx("Villarreal CF vs. Sabah FK", "UCL", "2026-12-08T17:45:00Z", [840_000, 110_000, 60_000]));
  assert.deepEqual(c, { home: 84, draw: 11, away: 6 });
});
