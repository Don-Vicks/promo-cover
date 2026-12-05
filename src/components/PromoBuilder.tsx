"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { alternatives, breakEvenOrders, quote } from "@/lib/cover";
import { newId, savePromo } from "@/lib/store";

import type { MatchOption } from "@/lib/matches";
export type { MatchOption };

const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
const usd = (n: number) => "$" + n.toFixed(2);

function kickoffLabel(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos",
  }) + " WAT";
}

export default function PromoBuilder({
  matches,
  defaultRate,
  buyDisabledReason = null,
}: {
  matches: MatchOption[];
  defaultRate: number | null;
  buyDisabledReason?: string | null;
}) {
  const [eventId, setEventId] = useState(matches[0]?.eventId ?? "");
  const match = matches.find((m) => m.eventId === eventId);
  const [outcomeIdx, setOutcomeIdx] = useState(0);
  const outcome = match?.outcomes[Math.min(outcomeIdx, (match?.outcomes.length ?? 1) - 1)];
  const [refund, setRefund] = useState(5000);
  const [maxOrders, setMaxOrders] = useState(100);
  const [rate, setRate] = useState(defaultRate ? Math.round(defaultRate) : 1450);
  const [profit, setProfit] = useState(1500);
  const [shop, setShop] = useState("");
  const router = useRouter();

  const q = useMemo(() => {
    if (!outcome || !(refund > 0) || !(maxOrders > 0) || !(rate > 0)) return null;
    try {
      return quote({ refundPerOrderNgn: refund, maxOrders }, outcome.buyYes, rate);
    } catch {
      return null;
    }
  }, [outcome, refund, maxOrders, rate]);

  const alts = useMemo(() => {
    if (!match || !(refund > 0) || !(maxOrders > 0) || !(rate > 0)) return [];
    return alternatives({ refundPerOrderNgn: refund, maxOrders }, match.outcomes, rate);
  }, [match, refund, maxOrders, rate]);
  const breakEven = q ? breakEvenOrders(q.costNgn, profit) : null;

  if (matches.length === 0) {
    return <p className="mt-8 rounded-lg border border-[var(--line)] bg-[var(--card)] p-4">No upcoming matches could be loaded from the market right now. Try again in a minute.</p>;
  }

  const field = "mt-1 w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-base";

  return (
    <div className="mt-8 space-y-6">
      <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
        <h2 className="font-semibold">1. The promo</h2>
        <label className="mt-4 block text-sm text-[var(--muted)]">
          Match
          <select className={field} value={eventId} onChange={(e) => { setEventId(e.target.value); setOutcomeIdx(0); }}>
            {matches.map((m) => (
              <option key={m.eventId} value={m.eventId}>{m.title} · {kickoffLabel(m.kickoff)}{m.league ? ` · ${m.league}` : ""}</option>
            ))}
          </select>
        </label>
        {match && (
          <fieldset className="mt-4">
            <legend className="text-sm text-[var(--muted)]">Orders are free if…</legend>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {match.outcomes.map((o, i) => (
                <button
                  key={o.marketId}
                  type="button"
                  onClick={() => setOutcomeIdx(i)}
                  className={`rounded-md border px-3 py-2 text-left ${i === outcomeIdx ? "border-[var(--accent)] ring-2 ring-[var(--accent)]" : "border-[var(--line)]"}`}
                >
                  <span className="block font-medium">{o.label}</span>
                  <span className="text-sm text-[var(--muted)]">{Math.round((o.buyYes / 1_000_000) * 100)}% chance</span>
                </button>
              ))}
            </div>
          </fieldset>
        )}
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-sm text-[var(--muted)]">
            Refund per order (₦)
            <input className={field} type="number" min={1} value={refund} onChange={(e) => setRefund(Number(e.target.value))} />
          </label>
          <label className="block text-sm text-[var(--muted)]">
            Most orders in the promo
            <input className={field} type="number" min={1} value={maxOrders} onChange={(e) => setMaxOrders(Number(e.target.value))} />
          </label>
          <label className="block text-sm text-[var(--muted)]">
            Your ₦ per $1
            <input className={field} type="number" min={1} value={rate} onChange={(e) => setRate(Number(e.target.value))} />
          </label>
          <label className="block text-sm text-[var(--muted)]">
            Your profit on one extra order (₦)
            <input className={field} type="number" min={0} value={profit} onChange={(e) => setProfit(Number(e.target.value))} />
          </label>
        </div>
      </section>

      {q && outcome && (
        <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
          <h2 className="font-semibold">2. Your worst case</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-[var(--line)] p-4">
              <p className="text-sm text-[var(--muted)]">Without cover</p>
              <p className="mt-1 text-2xl font-semibold">{naira(q.worstCaseUncoveredNgn)}</p>
              <p className="mt-1 text-sm text-[var(--muted)]">if it’s “{outcome.label}” and every order is refunded</p>
            </div>
            <div className="rounded-lg border-2 border-[var(--accent)] p-4">
              <p className="text-sm text-[var(--muted)]">With cover</p>
              <p className="mt-1 text-2xl font-semibold">{naira(q.worstCaseCoveredNgn)}</p>
              <p className="mt-1 text-sm text-[var(--muted)]">whatever the score. Paid once, before kickoff</p>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <dt className="text-[var(--muted)]">Cover bought</dt><dd>{q.contracts} contracts × $1 payout = {usd(q.contracts)}</dd>
            <dt className="text-[var(--muted)]">Market price</dt><dd>{usd(q.priceUsd)} each ({Math.round(q.impliedChance * 100)}% chance)</dd>
            <dt className="text-[var(--muted)]">Premium + fee</dt><dd>{usd(q.premiumUsd)} + {usd(q.feeUsd)} = {usd(q.costUsd)}</dd>
          </dl>
          {breakEven !== null && (
            <p className="mt-3 rounded-md bg-[var(--bg)] px-3 py-2 text-sm">
              The promo pays for its cover if it brings in <strong>{breakEven.toLocaleString("en-NG")} extra orders</strong>.
            </p>
          )}
          {q.belowMinimum && (
            <p className="mt-3 text-sm text-[var(--warn)]">The market&rsquo;s minimum order is $5. Cover is bought once qualifying orders add up to that.</p>
          )}
          <p className="mt-4 text-xs text-[var(--muted)]">
            Prices are live from Jupiter&rsquo;s prediction markets (Polymarket liquidity) and move until kickoff.
            Fees are estimated; the exact fee is shown before you sign. Not financial advice. Promotions involving
            chance may need a permit where you trade.
          </p>
        </section>
      )}

      {q && alts.length > 0 && (
        <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
          <h2 className="font-semibold">3. Make it cheaper</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">The same {maxOrders.toLocaleString("en-NG")} orders, run other ways on this match.</p>
          <ul className="mt-3 divide-y divide-[var(--line)] text-sm">
            {alts.map((a) => {
              const current = a.marketId === outcome?.marketId && a.refundShare === 1;
              const pick = () => {
                setOutcomeIdx(match!.outcomes.findIndex((o) => o.marketId === a.marketId));
                if (a.refundShare === 0.5) setRefund(Math.round(refund / 2));
              };
              return (
                <li key={`${a.marketId}-${a.refundShare}`} className="flex items-center justify-between gap-3 py-2">
                  <span>
                    {a.refundShare === 1 ? "Free" : "Half price"} if &ldquo;{a.label}&rdquo;
                    {current && <span className="ml-2 text-[var(--muted)]">(current)</span>}
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="font-medium">{naira(a.quote.costNgn)}</span>
                    {!current && (
                      <button type="button" onClick={pick} className="rounded border border-[var(--line)] px-2 py-1 text-xs">
                        Use
                      </button>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {q && outcome && match && (
        <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
          <h2 className="font-semibold">4. Start the promo</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Saves these terms and opens your promo page: buy cover, log orders, and get a receipt customers can check.
          </p>
          <label className="mt-4 block text-sm text-[var(--muted)]">
            Shop name (shown on the receipt)
            <input className={field} value={shop} maxLength={40} onChange={(e) => setShop(e.target.value)} placeholder="e.g. Chinedu Suya, Yaba" />
          </label>
          {buyDisabledReason && <p className="mt-3 text-sm text-[var(--warn)]">{buyDisabledReason}</p>}
          <button
            type="button"
            disabled={!shop.trim() || !!buyDisabledReason}
            onClick={() => {
              const id = newId();
              savePromo({
                id,
                shop: shop.trim(),
                eventId: match.eventId,
                marketId: outcome.marketId,
                outcome: outcome.label,
                match: match.title,
                kickoff: match.kickoff,
                refundPerOrderNgn: refund,
                maxOrders,
                ngnPerUsd: rate,
                mode: "upfront",
                orders: [],
                buys: [],
                createdAt: new Date().toISOString(),
              });
              router.push(`/shop/${id}`);
            }}
            className="mt-4 rounded-md bg-[var(--accent)] px-4 py-2 font-medium text-[var(--accent-ink)] disabled:opacity-50"
          >
            Start this promo
          </button>
        </section>
      )}
    </div>
  );
}
