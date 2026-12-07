import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseMatches, type MatchOption, type Snapshot } from "./matches.ts";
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
