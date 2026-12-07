// Attack fixtures for the public receipt check: every case in fixtures/receipts
// must get its expected verdict, and only honest, fully backed receipts may be "covered".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { judgeFixture, judgeReceipt, REASON_TEXT, type Fixture } from "./verdict.ts";
import { parseMemo } from "./promo.ts";

const dir = new URL("../../fixtures/receipts/", import.meta.url);
const fixtures: Fixture[] = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .sort()
  .map((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8")));

test("the attack fixture set is all there", () => {
  assert.ok(fixtures.length >= 11, `only ${fixtures.length} fixtures`);
  for (const f of fixtures) assert.ok(f.expect.reason in REASON_TEXT, `${f.name}: unknown reason ${f.expect.reason}`);
});

for (const f of fixtures) {
  test(`fixture ${f.name}: ${f.expect.verdict} (${f.expect.reason})`, async () => {
    const j = await judgeFixture(f.input);
    assert.deepEqual({ verdict: j.verdict, reason: j.reason }, f.expect, f.about);
    if (j.verdict === "covered") assert.ok(j.value?.full && j.hashOk);
  });
}

const valid = fixtures.find((f) => f.name === "01-valid-covered");

test("an honest receipt's hash is recomputed from the memo alone", async () => {
  assert.ok(valid && "memo" in valid.input);
  const j = await judgeFixture(valid.input);
  assert.equal(j.hashOk, true);
  assert.equal(j.value?.rateSource, "live");
});

test("the live rate, not the shop's, values the cover; the shop's is used only when live is down", async () => {
  assert.ok(valid && "memo" in valid.input);
  const terms = parseMemo(valid.input.memo)!;
  const base = { terms, signer: valid.input.signer, position: valid.input.position, others: [] };
  // A slightly stronger naira is within the FX tolerance; a much stronger one is short.
  assert.equal((await judgeReceipt({ ...base, liveRate: 1_430 })).verdict, "covered");
  assert.equal((await judgeReceipt({ ...base, liveRate: 1_300 })).verdict, "partial");
  const down = await judgeReceipt({ ...base, liveRate: null });
  assert.equal(down.value?.rateSource, "shop");
  assert.equal(down.value?.rate, terms.x);
});

test("a shared position splits pro rata, and a rewritten identical receipt counts once", async () => {
  const shared = fixtures.find((f) => f.name === "10-shared-position");
  assert.ok(shared && "memo" in shared.input && shared.input.otherMemos);
  const j = await judgeFixture(shared.input);
  assert.equal(j.value?.sharedWith, 1);
  assert.equal(j.value?.shareContracts, 172.5);
  assert.equal(j.value?.coveredNgn, 250_125);
  const again = await judgeFixture({ ...shared.input, otherMemos: [shared.input.memo, shared.input.memo] });
  assert.deepEqual([again.verdict, again.reason], ["covered", "ok"]);
});

test("receipts for other positions don't count against this one", async () => {
  assert.ok(valid && "memo" in valid.input);
  const elsewhere = valid.input.memo.replace(/\|p=[^|]+\|/, "|p=7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU|").replace("Chinedu Suya", "Other Bar");
  assert.ok(parseMemo(elsewhere));
  const j = await judgeFixture({ ...valid.input, otherMemos: [elsewhere] });
  assert.deepEqual([j.verdict, j.reason], ["covered", "ok"]);
});
