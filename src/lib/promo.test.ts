import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canonicalTerms, coverage, memoText, parseMemo, promoPhase, receiptShop, recomputeHash, refundsOwedNgn, termsHash, type PromoRecord,
} from "./promo.ts";

const promo: PromoRecord = {
  id: "local-1",
  shop: "Chinedu Suya",
  eventId: "POLY-1473808",
  marketId: "POLY-7400001",
  outcome: "Arsenal FC win",
  match: "Tottenham Hotspur FC vs. Arsenal FC",
  kickoff: "2026-12-06T16:30:00.000Z",
  refundPerOrderNgn: 5_000,
  maxOrders: 100,
  ngnPerUsd: 1_450,
  mode: "upfront",
  positionPubkey: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
  orders: [],
  buys: [],
  createdAt: "2026-12-05T08:00:00.000Z",
};
const kickoff = Date.parse(promo.kickoff);

test("phase: open until 30 minutes before kickoff, or until full", () => {
  assert.equal(promoPhase(kickoff - 31 * 60_000, promo.kickoff, 10, 100), "open");
  assert.equal(promoPhase(kickoff - 30 * 60_000, promo.kickoff, 10, 100), "locked");
  assert.equal(promoPhase(kickoff - 5 * 3_600_000, promo.kickoff, 100, 100), "locked");
});

test("refunds owed never exceed the promo's cap", () => {
  const orders = Array.from({ length: 120 }, (_, i) => ({ id: String(i), at: "", customer: "", amountNgn: 3_000 }));
  assert.equal(refundsOwedNgn({ ...promo, orders: orders.slice(0, 7) }), 35_000);
  assert.equal(refundsOwedNgn({ ...promo, orders }), 500_000);
});

test("canonical terms are sorted and carry no customer data", () => {
  const c = canonicalTerms({ ...promo, orders: [{ id: "a", at: "", customer: "Ada 0803", amountNgn: 1 }] });
  assert.equal(c, '{"k":1796574600,"m":"POLY-7400001","n":100,"r":5000,"rules":"ft90","s":"Chinedu Suya","v":3,"x":1450}');
  assert.ok(!c.includes("Ada"));
});

test("pc2: pinned hash and memo; the shop name is in both", async () => {
  assert.equal(await termsHash(promo), "56c97df9d4f225bc");
  assert.equal(await termsHash({ ...promo, minSpendNgn: 0 }), "56c97df9d4f225bc");
  assert.equal(
    await memoText(promo),
    "pc2|m=POLY-7400001|p=7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU|r=5000|n=100|x=1450|k=1796574600|s=Chinedu Suya|h=56c97df9d4f225bc",
  );
  assert.notEqual(await termsHash({ ...promo, shop: "Mama Put Lekki" }), await termsHash(promo));
});

test("the hash is recomputed from the memo alone", async () => {
  for (const p of [promo, { ...promo, minSpendNgn: 3_000 }, { ...promo, payout: { kind: "voucher" as const, days: 30 } }]) {
    const t = parseMemo(await memoText(p));
    assert.ok(t);
    assert.equal(await recomputeHash(t), await termsHash(p));
    assert.notEqual(await recomputeHash({ ...t, r: t.r + 1 }), t.h);
  }
});

test("the shop name is one line with no separator, and at most 48 bytes", async () => {
  assert.equal(receiptShop("  Amaka’s \n Suya | Bar = 1 "), "Amaka’s Suya Bar = 1");
  assert.ok(new TextEncoder().encode(receiptShop("😀".repeat(40))).length <= 48);
  const t = parseMemo(await memoText({ ...promo, shop: "Amaka’s | Suya = Bar" }));
  assert.equal(t?.s, "Amaka’s Suya = Bar");
  await assert.rejects(memoText({ ...promo, shop: " | " }));
});

test("minimum spend adds q and changes the hash", async () => {
  const c = canonicalTerms({ ...promo, minSpendNgn: 3_000 });
  assert.equal(c, '{"k":1796574600,"m":"POLY-7400001","n":100,"q":3000,"r":5000,"rules":"ft90","s":"Chinedu Suya","v":3,"x":1450}');
  assert.notEqual(await termsHash({ ...promo, minSpendNgn: 3_000 }), await termsHash(promo));
  assert.notEqual(await termsHash({ ...promo, minSpendNgn: 2_000 }), await termsHash({ ...promo, minSpendNgn: 3_000 }));
});

test("memo with a minimum spend round-trips; without one it has no q", async () => {
  const plain = await memoText(promo);
  assert.ok(!plain.includes("|q="));
  assert.equal(parseMemo(plain)?.q, undefined);
  const text = await memoText({ ...promo, minSpendNgn: 3_000 });
  assert.ok(text.includes("|q=3000|s=Chinedu Suya|h="));
  assert.ok(new TextEncoder().encode(text).length < 200);
  const t = parseMemo(text);
  assert.equal(t?.q, 3_000);
  assert.equal(t?.h, (await termsHash({ ...promo, minSpendNgn: 3_000 })));
  assert.equal(parseMemo(text.replace("q=3000", "q=0")), null);
  assert.equal(parseMemo(text.replace("q=3000", "q=abc")), null);
});

test("refunds owed count only qualifying orders", () => {
  const orders = [1_000, 4_000, 4_000, 0, 6_000].map((amountNgn, i) => ({ id: String(i), at: "", customer: "", amountNgn }));
  assert.equal(refundsOwedNgn({ ...promo, orders }), 25_000);
  assert.equal(refundsOwedNgn({ ...promo, orders, minSpendNgn: 3_000 }), 15_000);
  assert.equal(refundsOwedNgn({ ...promo, orders, minSpendNgn: 3_000, maxOrders: 2 }), 10_000);
});

test("memo round-trips, stays small, and changes hash when terms change", async () => {
  const text = await memoText(promo);
  assert.ok(new TextEncoder().encode(text).length < 160, `memo is ${text.length} bytes`);
  const t = parseMemo(text);
  assert.ok(t);
  assert.deepEqual([t.m, t.p, t.r, t.n, t.x, t.k, t.s], [promo.marketId, promo.positionPubkey, 5_000, 100, 1_450, 1796574600, "Chinedu Suya"]);
  const other = parseMemo(await memoText({ ...promo, refundPerOrderNgn: 4_000 }));
  assert.notEqual(other?.h, t.h);
});

test("parseMemo rejects anything that isn't a well-formed pc2 memo", async () => {
  const ok = `pc2|m=POLY-1|p=${promo.positionPubkey}|r=5|n=1|x=1|k=1|s=Bar|h=0123456789abcdef`;
  assert.ok(parseMemo(ok));
  assert.equal(parseMemo("hello"), null);
  assert.equal(parseMemo(ok.replace("pc2", "pc1")), null);
  assert.equal(parseMemo(`pc1|m=POLY-1|p=${promo.positionPubkey}|r=5|n=1|x=1|k=1|h=0123456789abcdef`), null);
  assert.equal(parseMemo(ok.replace(`p=${promo.positionPubkey}`, "p=notakey")), null);
  assert.equal(parseMemo(ok.replace("r=5", "r=-5")), null);
  assert.equal(parseMemo(ok.replace("h=0123456789abcdef", "h=XYZ")), null);
  assert.equal(parseMemo(ok.replace("|s=Bar", "")), null);
  assert.equal(parseMemo(ok.replace("s=Bar", "s= Bar")), null);
  // Repeated or unknown keys, or fields out of order, don't parse.
  assert.equal(parseMemo(ok.replace("|s=Bar", "|s=Bar|s=Other")), null);
  assert.equal(parseMemo(ok.replace("|s=Bar", "|z=1|s=Bar")), null);
  assert.equal(parseMemo(ok.replace("|r=5|n=1", "|n=1|r=5")), null);
});

test("coverage in naira against the cap", () => {
  const full = coverage({ r: 5_000, n: 100, x: 1_450 }, 345_000_000);
  assert.equal(full.capNgn, 500_000);
  assert.equal(full.coveredNgn, 500_250);
  assert.equal(full.full, true);
  const part = coverage({ r: 5_000, n: 100, x: 1_450 }, 100_500_000);
  assert.equal(part.coveredNgn, 145_725);
  assert.equal(part.full, false);
});

test("a voucher payout adds y, changes the hash, and round-trips in the memo", async () => {
  const v = { ...promo, payout: { kind: "voucher" as const, days: 30 } };
  assert.equal(
    canonicalTerms(v),
    '{"k":1796574600,"m":"POLY-7400001","n":100,"r":5000,"rules":"ft90","s":"Chinedu Suya","v":3,"x":1450,"y":"v30"}',
  );
  assert.notEqual(await termsHash(v), await termsHash(promo));
  assert.notEqual(await termsHash(v), await termsHash({ ...v, payout: { kind: "voucher", days: 14 } }));
  // An explicit cash payout hashes like no payout.
  assert.equal(await termsHash({ ...promo, payout: { kind: "cash" } }), "56c97df9d4f225bc");
  const both = { ...v, minSpendNgn: 3_000 };
  assert.ok(canonicalTerms(both).includes('"q":3000') && canonicalTerms(both).includes('"y":"v30"'));
  const text = await memoText(both);
  assert.ok(text.includes("|q=3000|y=v30|s=Chinedu Suya|h="));
  assert.ok(new TextEncoder().encode(text).length < 200);
  const t = parseMemo(text);
  assert.deepEqual([t?.q, t?.y], [3_000, "v30"]);
  assert.equal(parseMemo(text.replace("y=v30", "y=cash")), null);
  assert.equal(parseMemo(await memoText(promo))?.y, undefined);
});
