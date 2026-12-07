import { test } from "node:test";
import assert from "node:assert/strict";
import { expiryLabel, isVoucherExpired, redeemCheck, voucherExpiryMs } from "./voucher.ts";

// Sun 6 Dec 2026, 16:30 UTC = 17:30 Lagos.
const k = Date.parse("2026-12-06T16:30:00.000Z") / 1000;

test("expiry is the end of the Lagos day, days after full time", () => {
  // Full time ~18:30 UTC on 6 Dec; +30 days = 5 Jan 18:30 UTC = 19:30 Lagos; the Lagos day ends 5 Jan 23:00 UTC.
  assert.equal(new Date(voucherExpiryMs(k, 30)).toISOString(), "2027-01-05T23:00:00.000Z");
  assert.equal(expiryLabel(k, 30), "5 Jan");
  assert.equal(new Date(voucherExpiryMs(k, 1)).toISOString(), "2026-12-07T23:00:00.000Z");
});

test("a late-night match does not lose a day", () => {
  const late = Date.parse("2026-12-06T22:30:00.000Z") / 1000; // 23:30 Lagos, full time 01:30 on the 7th
  assert.equal(expiryLabel(late, 7), "14 Dec");
});

test("expired exactly at the end of the last day", () => {
  const end = voucherExpiryMs(k, 30);
  assert.equal(isVoucherExpired(end - 1, k, 30), false);
  assert.equal(isVoucherExpired(end, k, 30), true);
});

test("redeem: refuses expired vouchers, double redeems and non-qualifying orders", () => {
  const base = { qualifies: true, kickoffSec: k, nowMs: k * 1000 + 3 * 3_600_000 };
  assert.deepEqual(redeemCheck({ ...base, voucherDays: 30 }), { ok: true });
  assert.deepEqual(redeemCheck(base), { ok: true });
  assert.deepEqual(redeemCheck({ ...base, voucherDays: 30, nowMs: voucherExpiryMs(k, 30) }), { ok: false, reason: "expired" });
  assert.deepEqual(redeemCheck({ ...base, voucherDays: 30, redeemedAt: "2026-12-06T20:00:00Z" }), { ok: false, reason: "already" });
  assert.deepEqual(redeemCheck({ ...base, qualifies: false }), { ok: false, reason: "not-qualifying" });
  // Cash never expires here.
  assert.deepEqual(redeemCheck({ ...base, nowMs: voucherExpiryMs(k, 400) }), { ok: true });
});
