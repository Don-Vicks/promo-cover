import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeDemoReceipt, demoPosition, encodeDemoReceipt, newDemo, type DemoReceipt } from "./demo.ts";

const r: DemoReceipt = { s: "Amaka’s Suya", o: "Arsenal win", h: "Tottenham Hotspur", a: "Arsenal", k: 1765042200, r: 5000, n: 100, x: 1450, c: 345, hash: "0123456789abcdef" };

test("a demo receipt survives the URL round trip, including non-ASCII", () => {
  assert.deepEqual(decodeDemoReceipt(encodeDemoReceipt(r)), r);
});

test("bad demo receipts are rejected", () => {
  assert.equal(decodeDemoReceipt("not-base64!"), null);
  assert.equal(decodeDemoReceipt(encodeDemoReceipt({ ...r, hash: "xyz" })), null);
  assert.equal(decodeDemoReceipt(encodeDemoReceipt({ ...r, n: -1 })), null);
  assert.equal(decodeDemoReceipt(""), null);
});

test("the demo position follows the simulated result", () => {
  const d = { ...newDemo(0.6), contracts: 345, costUsd: 207, feesUsd: 2 };
  assert.equal(demoPosition(d, null).market.status, "open");
  assert.equal(demoPosition(d, 0.62).market.priceUsd, 0.62);
  const won = demoPosition({ ...d, result: "yes" }, null);
  assert.equal(won.claimable, true);
  assert.equal(won.payoutUsd, 345);
  assert.equal(demoPosition({ ...d, result: "yes", claimed: true }, null).claimedUsd, 345);
});
