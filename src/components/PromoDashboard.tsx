"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { nextTopUp } from "@/lib/cover";
import { coverage, pastCutoff, promoPhase, refundsOwedNgn, type BuyEntry, type PromoRecord } from "@/lib/promo";
import { loadPromo, newId, savePromo } from "@/lib/store";
import BuyCover, { short, Tx } from "./BuyCover";
import Receipt from "./Receipt";
import ResultPanel, { type PositionMoney } from "./ResultPanel";
import { resultState } from "@/lib/result";

const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");

type PositionInfo = Partial<PositionMoney> & {
  exists: boolean;
  contractsMicro: number;
  market: { status: string; result: string | null; priceUsd: number } | null;
};

function kickoffLabel(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos",
  }) + " WAT";
}

function useNow(ms = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

export default function PromoDashboard({ id }: { id: string }) {
  const [promo, setPromo] = useState<PromoRecord | null | undefined>(undefined);
  const [pos, setPos] = useState<PositionInfo | null>(null);
  const [posError, setPosError] = useState<string | null>(null);
  const now = useNow();

  useEffect(() => setPromo(loadPromo(id)), [id]);

  const update = useCallback((fn: (p: PromoRecord) => PromoRecord) => {
    setPromo((cur) => {
      if (!cur) return cur;
      const next = fn(cur);
      savePromo(next);
      return next;
    });
  }, []);

  const refresh = useCallback(async () => {
    if (!promo) return;
    const url = promo.positionPubkey
      ? `/api/cover/position/${promo.positionPubkey}?marketId=${encodeURIComponent(promo.marketId)}`
      : null;
    if (!url) {
      // No position yet: still read the market price for the first buy.
      const r = await fetch(`/api/cover/market/${encodeURIComponent(promo.marketId)}`).then((x) => x.json()).catch(() => null);
      if (r?.market) {
        setPosError(null);
        setPos({ exists: false, contractsMicro: 0, market: r.market });
      } else setPosError("Live prices are unavailable right now.");
      return;
    }
    const res = await fetch(url).catch(() => null);
    const r = res ? await res.json().catch(() => null) : null;
    if (!res?.ok || !r) return setPosError(r?.error ?? "Cover status is unavailable right now.");
    setPosError(null);
    setPos(r as PositionInfo);
  }, [promo]);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 30_000);
    return () => clearInterval(t);
  }, [refresh]);

  if (promo === undefined) return <p className="mt-8 text-sm text-[var(--muted)]">Loading…</p>;
  if (promo === null) {
    return (
      <p className="mt-8 rounded-lg border border-[var(--line)] bg-[var(--card)] p-4">
        This promo isn&rsquo;t saved in this browser. <Link className="underline" href="/">Set up a promo</Link>.
      </p>
    );
  }

  const phase = promoPhase(now, promo.kickoff, promo.orders.length, promo.maxOrders);
  const cutoff = pastCutoff(now, promo.kickoff);
  const terms = { r: promo.refundPerOrderNgn, n: promo.maxOrders, x: promo.ngnPerUsd };
  const held = pos?.contractsMicro ?? 0;
  const cov = coverage(terms, held);
  const needed = Math.ceil((promo.refundPerOrderNgn * promo.maxOrders) / promo.ngnPerUsd - 1e-9);
  const price = pos?.market?.priceUsd ?? null;
  const marketOpen = pos?.market?.status === "open";

  // What to buy next: the whole shortfall up front, or as orders come in.
  let buyContracts: number | null = null;
  let buyReason: "upfront" | "threshold" | "cutoff" | null = null;
  if (price && marketOpen && !cutoff) {
    if (promo.mode === "upfront") {
      const short = needed - Math.floor(cov.contracts);
      if (short > 0) {
        buyContracts = Math.max(short, Math.ceil(5 / price));
        buyReason = "upfront";
      }
    } else {
      const atCutoff = now >= new Date(promo.kickoff).getTime() - 40 * 60_000; // last 10 min before the cutoff
      const t = nextTopUp({
        ordersSoFar: Math.min(promo.orders.length, promo.maxOrders),
        refundPerOrderNgn: promo.refundPerOrderNgn,
        ngnPerUsd: promo.ngnPerUsd,
        contractsHeld: Math.floor(cov.contracts),
        priceUsd: price,
        atCutoff,
      });
      if (t) {
        buyContracts = t.contracts;
        buyReason = t.reason;
      }
    }
  }
  const neededNow = promo.mode === "upfront" ? needed : Math.ceil((Math.min(promo.orders.length, promo.maxOrders) * promo.refundPerOrderNgn) / promo.ngnPerUsd - 1e-9);

  const onBought = (positionPubkey: string, buy: BuyEntry) => {
    update((p) => {
      // Replace the entry for the same order when its fill status arrives.
      const buys = buy.orderPubkey ? p.buys.filter((b) => b.orderPubkey !== buy.orderPubkey) : p.buys;
      return { ...p, positionPubkey, buys: [...buys, buy] };
    });
    setTimeout(refresh, 2_000);
  };

  return (
    <div className="mt-6 space-y-6">
      <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-sm text-[var(--muted)]">{promo.shop}</p>
            <h1 className="text-xl font-semibold">Free if &ldquo;{promo.outcome}&rdquo;</h1>
            <p className="text-sm">{promo.match} · {kickoffLabel(promo.kickoff)}</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${phase === "open" ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "border border-[var(--line)]"}`}>
            {phase === "open" ? "Taking orders" : cutoff ? "Closed: kickoff soon" : "Full"}
          </span>
        </div>
        <p className="mt-3 text-sm">
          Refund {naira(promo.refundPerOrderNgn)} per order, up to {promo.maxOrders.toLocaleString("en-NG")} orders
          (most it can cost: {naira(promo.refundPerOrderNgn * promo.maxOrders)}).
        </p>
        <p className="mt-2 text-sm">
          <Link className="underline" href={`/shop/${promo.id}/poster`}>Poster for your counter</Link>
          {promo.memoSig && <> · <a className="underline" href={`/p/${promo.memoSig}`}>Public receipt</a></>}
        </p>
      </section>

      <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
        <h2 className="font-semibold">Cover</h2>
        {posError && <p className="mt-2 text-sm text-[var(--warn)]">{posError}</p>}
        {!promo.positionPubkey ? (
          <p className="mt-2 text-sm text-[var(--muted)]">No cover bought yet.</p>
        ) : !pos && !posError ? (
          <p className="mt-2 text-sm text-[var(--muted)]">Checking cover with the market…</p>
        ) : (
          <div className="mt-2 text-sm">
            <p className="text-lg font-semibold">
              {cov.full ? "Fully covered" : `Covered up to ${naira(cov.coveredNgn)} of ${naira(cov.capNgn)}`}
            </p>
            <p className="text-[var(--muted)]">
              {cov.contracts.toFixed(2)} contracts pay ${cov.payoutUsd.toFixed(2)} if it&rsquo;s &ldquo;{promo.outcome}&rdquo;.
              Position <a className="underline" href={`https://solscan.io/account/${promo.positionPubkey}`} target="_blank" rel="noreferrer">{short(promo.positionPubkey)}</a>
            </p>
            {promo.buys.length > 0 && (
              <ul className="mt-2 space-y-1">
                {promo.buys.map((b, i) => (
                  <li key={i}>
                    ${b.depositUsd.toFixed(2)} · {b.status}
                    {b.signature && <> · <Tx sig={b.signature} /></>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {promo.buys.length === 0 && (
          <fieldset className="mt-4 text-sm">
            <legend className="text-[var(--muted)]">How to buy cover</legend>
            <label className="mt-1 flex items-center gap-2">
              <input type="radio" checked={promo.mode === "upfront"} onChange={() => update((p) => ({ ...p, mode: "upfront" }))} />
              All at once now, for the whole promo
            </label>
            <label className="mt-1 flex items-center gap-2">
              <input type="radio" checked={promo.mode === "as-orders-come"} onChange={() => update((p) => ({ ...p, mode: "as-orders-come" }))} />
              As orders come in (pay only for orders you get)
            </label>
          </fieldset>
        )}
        {cutoff && <p className="mt-3 text-sm text-[var(--muted)]">Cover closed 30 minutes before kickoff.</p>}
        {pos?.market && !marketOpen && <p className="mt-3 text-sm text-[var(--muted)]">The market is {pos.market.status}.</p>}
      </section>

      {buyContracts !== null && buyReason && (
        <BuyCover
          key={`${buyReason}-${buyContracts}`}
          title={
            buyReason === "cutoff"
              ? "Buy the rest before cutoff"
              : !promo.positionPubkey
                ? buyReason === "upfront" ? "Buy cover" : "Buy cover for these orders"
                : buyReason === "upfront" ? "Top up cover" : "Top up cover for new orders"
          }
          target={{
            eventId: promo.eventId,
            marketId: promo.marketId,
            outcome: promo.outcome,
            neededContracts: Math.max(neededNow, 1),
            buyContracts,
            priceUsd: price!,
          }}
          onBought={onBought}
        />
      )}
      {promo.mode === "as-orders-come" && buyContracts === null && !cutoff && promo.orders.length > 0 && cov.coveredNgn < refundsOwedNgn(promo) && (
        <p className="text-sm text-[var(--muted)]">
          The next top-up appears once uncovered orders are worth $5 (the market&rsquo;s minimum), or 40 minutes before kickoff.
        </p>
      )}

      {promo.positionPubkey && pos && (
        <ResultPanel
          promo={promo}
          state={resultState(
            { marketStatus: pos.market?.status ?? null, marketResult: pos.market?.result ?? null, claimed: pos.claimed ?? false },
            now,
            promo.kickoff,
          )}
          money={{
            claimable: pos.claimable ?? false,
            claimed: pos.claimed ?? false,
            claimedUsd: pos.claimedUsd ?? 0,
            totalCostUsd: pos.totalCostUsd ?? 0,
            feesPaidUsd: pos.feesPaidUsd ?? 0,
            payoutUsd: pos.payoutUsd ?? 0,
          }}
          contracts={cov.contracts}
          onRefresh={refresh}
          onClaimed={(claimSig) => update((p) => ({ ...p, claimSig }))}
        />
      )}

      <OrderLog promo={promo} locked={phase !== "open"} update={update} coveredNgn={cov.coveredNgn} />

      <Receipt promo={promo} onWritten={(memoSig) => update((p) => ({ ...p, memoSig }))} />
    </div>
  );
}

function OrderLog({
  promo,
  locked,
  update,
  coveredNgn,
}: {
  promo: PromoRecord;
  locked: boolean;
  update: (fn: (p: PromoRecord) => PromoRecord) => void;
  coveredNgn: number;
}) {
  const [customer, setCustomer] = useState("");
  const [amount, setAmount] = useState<number | "">("");
  const owed = refundsOwedNgn(promo);
  const field = "mt-1 w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-base";

  return (
    <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
      <h2 className="font-semibold">Orders in the promo</h2>
      <p className="mt-1 text-sm text-[var(--muted)]">
        {promo.orders.length} of {promo.maxOrders} · refunds owed if it&rsquo;s &ldquo;{promo.outcome}&rdquo;: <strong>{naira(owed)}</strong>
        {promo.positionPubkey && <> · covered: {naira(Math.min(coveredNgn, owed || coveredNgn))}</>}
      </p>
      {!locked && (
        <form
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_10rem_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            if (!customer.trim()) return;
            update((p) => ({
              ...p,
              orders: [...p.orders, { id: newId(), at: new Date().toISOString(), customer: customer.trim(), amountNgn: Number(amount) || 0 }],
            }));
            setCustomer("");
            setAmount("");
          }}
        >
          <label className="block text-sm text-[var(--muted)]">
            Customer (name or phone)
            <input className={field} value={customer} maxLength={60} onChange={(e) => setCustomer(e.target.value)} />
          </label>
          <label className="block text-sm text-[var(--muted)]">
            Order (₦, optional)
            <input className={field} type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value === "" ? "" : Number(e.target.value))} />
          </label>
          <button type="submit" className="rounded-md bg-[var(--accent)] px-4 py-2 font-medium text-[var(--accent-ink)]">Add order</button>
        </form>
      )}
      {locked && <p className="mt-3 text-sm text-[var(--muted)]">The promo is closed to new orders.</p>}
      {promo.orders.length > 0 && (
        <ul className="mt-4 divide-y divide-[var(--line)] text-sm">
          {promo.orders.map((o, i) => (
            <li key={o.id} className="flex items-center justify-between gap-3 py-2">
              <span>{i + 1}. {o.customer}{o.amountNgn ? ` · ${naira(o.amountNgn)}` : ""}</span>
              <span className="flex items-center gap-3 text-[var(--muted)]">
                {new Date(o.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" })}
                {!locked && (
                  <button type="button" className="text-xs underline" onClick={() => update((p) => ({ ...p, orders: p.orders.filter((x) => x.id !== o.id) }))}>
                    Remove
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-[var(--muted)]">Customer details stay in this browser. They are never written on-chain.</p>
    </section>
  );
}
