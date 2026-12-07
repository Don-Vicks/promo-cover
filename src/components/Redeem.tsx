"use client";

import { useEffect, useState } from "react";
import { CircleCheck, CircleAlert } from "lucide-react";
import { loadPromo, savePromo } from "@/lib/store";
import { voucherDays, type PromoRecord } from "@/lib/promo";
import { expiryLabel, redeemCheck } from "@/lib/voucher";
import { orderStatuses, ticketNumber } from "@/lib/qualify";
import { clock, count, naira, outcomePhrase } from "@/lib/format";
import { Button, ButtonLink, Card, HeroBand, Kicker, Logo, Notice } from "./ui";

/** The shop scans a customer's ticket QR and lands here, on its own device. */
export default function Redeem({ id, code }: { id: string; code: string }) {
  const [promo, setPromo] = useState<PromoRecord | null | undefined>(undefined);
  useEffect(() => setPromo(loadPromo(id)), [id]);

  if (promo === undefined) return null;
  const idx = promo ? promo.orders.findIndex((o) => o.id === code) : -1;
  const order = promo && idx >= 0 ? promo.orders[idx] : null;
  const status = promo && idx >= 0 ? orderStatuses(promo.orders, promo.minSpendNgn, promo.maxOrders)[idx] : null;
  const number = promo && order ? ticketNumber(promo.orders, order.id, promo.minSpendNgn, promo.maxOrders) : null;

  const vd = promo ? voucherDays(promo) : 0;
  const kickoffSec = promo ? Math.floor(Date.parse(promo.kickoff) / 1000) : 0;
  // A demo can jump ahead in time; use its clock.
  const nowMs = Date.now() + (promo?.demo?.shiftMs ?? 0);
  const check = promo && order ? redeemCheck({ qualifies: status === "counts", redeemedAt: order.redeemedAt, voucherDays: vd, kickoffSec, nowMs }) : null;

  const redeem = () => {
    if (!promo || !order || !check?.ok) return;
    const next = { ...promo, orders: promo.orders.map((o) => (o.id === code ? { ...o, redeemedAt: new Date().toISOString() } : o)) };
    savePromo(next);
    setPromo(next);
  };

  return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-6">
      <Logo />
      {!promo || !order ? (
        <Notice tone="warn">
          This ticket can only be redeemed on the shop&rsquo;s own phone, the one that runs the promo. If that&rsquo;s this phone,
          the ticket isn&rsquo;t in this promo&rsquo;s order list.
        </Notice>
      ) : (
        <>
          <HeroBand>
            <Kicker className="text-on-hero-muted">Ticket {number ? `#${count(number)}` : "(doesn’t qualify)"}</Kicker>
            <p className="mt-2 text-3xl font-semibold tracking-tight">{order.customer}</p>
            <p className="mt-1 text-sm text-on-hero-muted">
              {vd > 0 ? "Voucher if" : "Free if"} {outcomePhrase(promo.outcomeName ?? promo.outcome)} · {vd > 0 ? "worth" : "gets back"}{" "}
              {naira(order.amountNgn > 0 ? Math.min(order.amountNgn, promo.refundPerOrderNgn) : promo.refundPerOrderNgn)}
            </p>
          </HeroBand>
          {status === "under-minimum" ? (
            <Notice tone="warn">This order was under the {naira(promo.minSpendNgn ?? 0)} minimum, so it doesn&rsquo;t qualify.</Notice>
          ) : status === "over-cap" ? (
            <Notice tone="warn">This order came after the promo was full, so it doesn&rsquo;t qualify.</Notice>
          ) : check && !check.ok && check.reason === "expired" ? (
            <Card className="flex items-start gap-3">
              <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-warn" />
              <p className="text-sm">
                <span className="font-bold">Expired on {expiryLabel(kickoffSec, vd)}.</span> Don&rsquo;t accept this voucher.
              </p>
            </Card>
          ) : order.redeemedAt ? (
            <Card className="flex items-start gap-3">
              <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-warn" />
              <p className="text-sm">
                <span className="font-bold">Already redeemed</span> at {clock(order.redeemedAt)}. Don&rsquo;t pay it twice.
              </p>
            </Card>
          ) : (
            <Card>
              <p className="text-sm text-muted">
                Only redeem once the match is over and the promo&rsquo;s result happened.
                {vd > 0 && <> Valid until {expiryLabel(kickoffSec, vd)}. Take it off the customer&rsquo;s order, then mark it used.</>}
              </p>
              <Button block className="mt-3" onClick={redeem}>
                <CircleCheck className="size-4" /> {vd > 0 ? "Mark voucher as used" : "Mark as redeemed"}
              </Button>
            </Card>
          )}
          <ButtonLink href={`/shop/${promo.id}`} variant="secondary" block>
            Back to the promo
          </ButtonLink>
        </>
      )}
    </main>
  );
}
