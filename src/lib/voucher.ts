// Voucher rules: when a voucher expires and whether the shop may redeem it.
// Expiry comes from the match kickoff in the ticket plus the voucher days
// (and about 2 hours for full time), never from the phone's clock alone. The
// clock is only compared against that fixed date. Pure and tested.

export const FULL_TIME_MS = 2 * 3_600_000;
const DAY_MS = 86_400_000;
const WAT_MS = 3_600_000; // Lagos is UTC+1, no daylight saving

/** The moment a voucher stops working: the end of the Lagos day that is `days` after full time. */
export function voucherExpiryMs(kickoffSec: number, days: number): number {
  const t = kickoffSec * 1000 + FULL_TIME_MS + days * DAY_MS;
  const dayStart = Math.floor((t + WAT_MS) / DAY_MS) * DAY_MS - WAT_MS;
  return dayStart + DAY_MS;
}

export function isVoucherExpired(nowMs: number, kickoffSec: number, days: number): boolean {
  return nowMs >= voucherExpiryMs(kickoffSec, days);
}

/** "6 Jan": the last day the voucher works, in Lagos time. */
export function expiryLabel(kickoffSec: number, days: number): string {
  return new Date(voucherExpiryMs(kickoffSec, days) - 1).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" });
}

export type RedeemCheck = { ok: true } | { ok: false; reason: "not-qualifying" | "already" | "expired" };

/** May the shop redeem this order now? One use only; vouchers also expire. */
export function redeemCheck(args: {
  qualifies: boolean;
  redeemedAt?: string;
  voucherDays?: number;
  kickoffSec: number;
  nowMs: number;
}): RedeemCheck {
  if (!args.qualifies) return { ok: false, reason: "not-qualifying" };
  if (args.redeemedAt) return { ok: false, reason: "already" };
  if (args.voucherDays && args.voucherDays > 0 && isVoucherExpired(args.nowMs, args.kickoffSec, args.voucherDays)) return { ok: false, reason: "expired" };
  return { ok: true };
}
