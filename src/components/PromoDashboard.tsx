"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, FastForward, Printer, RotateCcw, Send, Trash2, UserPlus } from "lucide-react";
import { depositUsd, estimateFeeUsd, nextTopUp, quote } from "@/lib/cover";
import { demoPosition, newDemo } from "@/lib/demo";
import { coverage, pastCutoff, promoPhase, refundsOwedNgn, voucherDays, type BuyEntry, type PromoRecord } from "@/lib/promo";
import { loadPromo, newId, savePromo } from "@/lib/store";
import { resultState } from "@/lib/result";
import { clean, clock, count, kickoffLabel, naira, outcomePhrase, short, until, usd } from "@/lib/format";
import { titleTeams } from "@/lib/matches";
import { MICRO } from "@/lib/jupiter";
import { encodeTicket } from "@/lib/ticket";
import { orderStatuses, qualifyingCount, ticketNumber } from "@/lib/qualify";
import type { Game } from "@/lib/espn";
import BuyCover, { LowSolWarning, WalletMultiButton, type CoverTarget } from "./BuyCover";
import Receipt from "./Receipt";
import ResultPanel, { type PositionMoney } from "./ResultPanel";
import { Badge, Button, ButtonLink, Card, Choice, Crest, Details, ExternalLink, Field, HeroBand, Kicker, Logo, Meter, Notice, Rows, Tabs, cn } from "./ui";

type PositionInfo = Partial<PositionMoney> & {
  exists: boolean;
  contractsMicro: number;
  market: { status: string; result: string | null; priceUsd: number } | null;
};

type Tab = "orders" | "cover" | "receipt";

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
  const [livePos, setPos] = useState<PositionInfo | null>(null);
  const [livePrice, setLivePrice] = useState<number | null>(null);
  const [posError, setPosError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("orders");
  const [buyOpen, setBuyOpen] = useState(false);
  const [game, setGame] = useState<Game | null>(null);
  const orderInput = useRef<HTMLInputElement>(null);
  // The buy sheet keeps its target while open, so "You're covered" stays up after the fill.
  const lastBuy = useRef<{ key: string; title: string; target: CoverTarget } | null>(null);
  const clockNow = useNow();
  // A demo can jump ahead to kickoff and full time.
  const now = clockNow + (promo?.demo?.shiftMs ?? 0);

  useEffect(() => {
    setPromo(loadPromo(id));
  }, [id]);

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
    if (promo.demo) {
      // Demo: the price is live; the position is simulated.
      const r = await fetch(`/api/cover/market/${encodeURIComponent(promo.marketId)}`).then((x) => x.json()).catch(() => null);
      if (r?.market?.priceUsd) setLivePrice(r.market.priceUsd);
      return;
    }
    if (!promo.positionPubkey) {
      // No position yet: still read the market price for the first buy.
      const r = await fetch(`/api/cover/market/${encodeURIComponent(promo.marketId)}`).then((x) => x.json()).catch(() => null);
      if (r?.market) {
        setPosError(null);
        setPos({ exists: false, contractsMicro: 0, market: r.market });
      } else setPosError("Live prices are unavailable right now. Retrying…");
      return;
    }
    const url = `/api/cover/position/${promo.positionPubkey}?marketId=${encodeURIComponent(promo.marketId)}`;
    const res = await fetch(url).catch(() => null);
    const r = res ? await res.json().catch(() => null) : null;
    if (!res?.ok || !r) return setPosError(r?.error ?? "Cover status is unavailable right now. Retrying…");
    setPosError(null);
    setPos(r as PositionInfo);
  }, [promo]);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 30_000);
    return () => clearInterval(t);
  }, [refresh]);

  // Live score from ESPN, from shortly before kickoff until the result is in.
  const kickoffAt = promo ? Date.parse(promo.kickoff) : 0;
  const scoreWindow = !!promo && now > kickoffAt - 20 * 60_000 && now < kickoffAt + 4 * 3_600_000;
  useEffect(() => {
    if (!promo || !scoreWindow) return;
    const q = new URLSearchParams({ kickoff: promo.kickoff, teams: titleTeams(promo.match).join("|"), league: promo.league ?? "" });
    const load = () =>
      fetch(`/api/match?${q}`)
        .then((r) => r.json())
        .then((r) => r?.game && setGame(r.game as Game))
        .catch(() => {});
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, [promo, scoreWindow]);

  if (promo === undefined) return <div className="hero-band h-64" />;
  if (promo === null) {
    return (
      <>
        <HeroBand className="px-5 pb-10 pt-5">
          <Logo />
        </HeroBand>
        <main className="mx-auto max-w-xl px-4 py-8">
          <Card>
            <p className="font-semibold">This promo isn&rsquo;t saved in this browser</p>
            <p className="mt-1 text-sm text-muted">Promos are kept on the device that set them up. Open it there, or set up a new one.</p>
            <ButtonLink href="/new" className="mt-4">Set up a promo</ButtonLink>
          </Card>
        </main>
      </>
    );
  }

  const demo = promo.demo;
  const pos: PositionInfo | null = demo ? demoPosition(demo, livePrice) : livePos;
  const kickoffMs = new Date(promo.kickoff).getTime();
  const what = outcomePhrase(promo.outcomeName ?? promo.outcome);
  const phase = promoPhase(now, promo.kickoff, qualifyingCount(promo.orders, promo.minSpendNgn, promo.maxOrders), promo.maxOrders);
  const cutoff = pastCutoff(now, promo.kickoff);
  const terms = { r: promo.refundPerOrderNgn, n: promo.maxOrders, x: promo.ngnPerUsd };
  const cov = coverage(terms, pos?.contractsMicro ?? 0);
  const needed = Math.ceil((promo.refundPerOrderNgn * promo.maxOrders) / promo.ngnPerUsd - 1e-9);
  const price = pos?.market?.priceUsd ?? null;
  const marketOpen = pos?.market?.status === "open";
  const owed = refundsOwedNgn(promo);
  const qualifying = qualifyingCount(promo.orders, promo.minSpendNgn, promo.maxOrders);
  // The most the promo can cost: what the cover costs, whatever the score.
  const spentNgn = pos?.totalCostUsd ? Math.round(((pos.totalCostUsd ?? 0) + (pos.feesPaidUsd ?? 0)) * promo.ngnPerUsd) : 0;
  let worstNgn: number | null = null;
  if (cov.full && spentNgn > 0) worstNgn = spentNgn;
  else if (price && price < 1) {
    try {
      worstNgn = quote({ refundPerOrderNgn: promo.refundPerOrderNgn, maxOrders: promo.maxOrders }, Math.round(price * MICRO), promo.ngnPerUsd).costNgn;
    } catch {
      worstNgn = null;
    }
  }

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
      const atCutoff = now >= kickoffMs - 40 * 60_000; // last 10 min before the cutoff
      const t = nextTopUp({
        ordersSoFar: qualifying,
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
  const neededNow =
    promo.mode === "upfront"
      ? needed
      : Math.ceil((qualifying * promo.refundPerOrderNgn) / promo.ngnPerUsd - 1e-9);

  const buyTitle =
    buyReason === "cutoff"
      ? "Buy the rest before cutoff"
      : !promo.positionPubkey
        ? "Buy cover"
        : "Top up cover";

  const onBought = (positionPubkey: string, buy: BuyEntry, fill?: { contracts: number; feeUsd: number }) => {
    if (demo && buy.status === "filled" && buyContracts !== null && price) {
      // The demo position holds what Jupiter quoted (or the labelled estimate when Jupiter was unreachable).
      const fee = fill?.feeUsd ?? estimateFeeUsd(buyContracts, price);
      const paid = depositUsd(buyContracts, price);
      const n = fill?.contracts ?? buyContracts;
      update((p) => ({
        ...p,
        positionPubkey,
        buys: [...p.buys.filter((b) => b.status !== "submitted"), buy],
        demo: p.demo && { ...p.demo, contracts: p.demo.contracts + n, costUsd: p.demo.costUsd + paid - fee, feesUsd: p.demo.feesUsd + fee },
      }));
      return;
    }
    update((p) => {
      // Replace the entry for the same order when its fill status arrives.
      const buys = buy.orderPubkey ? p.buys.filter((b) => b.orderPubkey !== buy.orderPubkey) : p.buys;
      return { ...p, positionPubkey, buys: [...buys, buy] };
    });
    setTimeout(refresh, 2_000);
  };

  const currentBuy =
    buyContracts !== null && price
      ? {
          key: `${buyReason}-${buyContracts}`,
          title: buyTitle,
          target: {
            eventId: promo.eventId,
            marketId: promo.marketId,
            outcome: promo.outcomeName ?? promo.outcome, // display only
            neededContracts: Math.max(neededNow, 1),
            buyContracts,
            priceUsd: price,
            ngnPerUsd: promo.ngnPerUsd,
          },
        }
      : null;
  if (!buyOpen) lastBuy.current = currentBuy;
  const sheet = buyOpen ? (lastBuy.current ?? currentBuy) : currentBuy;

  const state =
    promo.positionPubkey && pos
      ? resultState(
          { marketStatus: pos.market?.status ?? null, marketResult: pos.market?.result ?? null, claimed: pos.claimed ?? false },
          now,
          promo.kickoff,
        )
      : null;
  const afterKickoff = state !== null && state !== "before";

  // The one next action in the hero.
  const covered = !!promo.positionPubkey && cov.coveredNgn > 0;
  let action: { label: string; onClick?: () => void; href?: string } | null = null;
  if (!afterKickoff) {
    if (buyContracts !== null) action = { label: buyTitle, onClick: () => setBuyOpen(true) };
    else if (covered && !promo.memoSig) action = { label: "Give customers a receipt", onClick: () => setTab("receipt") };
    else if (phase === "open")
      action = {
        label: "Log an order",
        onClick: () => {
          setTab("orders");
          setTimeout(() => orderInput.current?.focus(), 50);
        },
      };
    else if (promo.memoSig) action = { label: "Print the poster", href: `/shop/${promo.id}/poster` };
  }

  // The journey: where this promo is, and the one thing to do now.
  const settled = state === "paid" || state === "didnt" || state === "cancelled";
  // Taking orders means the poster is up, printed from here or not.
  const posterDone = !!promo.posterAt || promo.orders.length > 0;
  const now_: StepId = afterKickoff
    ? "result"
    : buyContracts !== null
      ? "cover"
      : promo.positionPubkey && !promo.memoSig
        ? "receipt"
        : promo.memoSig && !posterDone
          ? "poster"
          : "orders";
  const done: Record<StepId, boolean> = {
    cover: !!promo.positionPubkey && buyContracts === null,
    receipt: !!promo.memoSig,
    poster: posterDone,
    orders: phase !== "open" || afterKickoff,
    result: settled,
  };
  const goTo = (s: StepId) => {
    if (s === "cover") return buyContracts !== null ? setBuyOpen(true) : setTab("cover");
    if (s === "receipt") return setTab("receipt");
    if (s === "orders") {
      setTab("orders");
      return setTimeout(() => orderInput.current?.focus(), 50);
    }
    if (s === "result") return window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const guide = guideText(now_, {
    what,
    cap: naira(cov.capNgn),
    asOrders: promo.mode === "as-orders-come" && !promo.positionPubkey,
    open: phase === "open",
    settled,
    claim: state === "happened",
    topUp: !!promo.positionPubkey,
  });

  const phaseBadge = afterKickoff ? (
    <Badge tone="live">{state === "live" ? "Match on" : "Full time"}</Badge>
  ) : phase === "open" ? (
    <Badge tone="live">Taking orders</Badge>
  ) : (
    <Badge tone="on-hero">{cutoff ? "Closed · kickoff soon" : "Full"}</Badge>
  );

  return (
    <>
      <HeroBand className="px-5 pb-16 pt-5">
        <div className="mx-auto max-w-xl">
          <nav className="flex items-center justify-between gap-3">
            <Logo />
            {demo ? <Badge tone="on-hero">Demo · no money moves</Badge> : <WalletMultiButton />}
          </nav>
          <div className="mt-8 flex items-center justify-between gap-3">
            <p className="truncate text-[13px] text-on-hero-muted">{promo.shop}</p>
            {phaseBadge}
          </div>
          <h1 className="mt-1.5 text-[38px] font-semibold leading-[1.02] tracking-[-0.03em]">Free if {what}</h1>
          <MatchLine promo={promo} game={game} now={now} />

          <div className="mt-6">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-semibold">
                {!promo.positionPubkey
                  ? "Not covered yet"
                  : cov.full
                    ? "Fully covered"
                    : `Covered ${naira(cov.coveredNgn)}`}
              </span>
              <span className="tabular-nums text-on-hero-muted">of {naira(cov.capNgn)}</span>
            </div>
            <Meter onHero value={cov.capNgn ? cov.coveredNgn / cov.capNgn : 0} className="mt-2" />
            {worstNgn !== null && (
              <p className="mt-3 text-sm">
                <span className="text-on-hero-muted">The most you can lose: </span>
                <span className="font-semibold tabular-nums">{naira(worstNgn)}</span>
                <span className="text-on-hero-muted">, whatever the score.</span>
              </p>
            )}
          </div>

          {action && (
            <div className="mt-6">
              {action.href ? (
                <ButtonLink href={action.href} variant="sand" size="lg" block>
                  {action.label}
                </ButtonLink>
              ) : (
                <Button variant="sand" size="lg" block onClick={action.onClick}>
                  {action.label}
                </Button>
              )}
            </div>
          )}
        </div>
      </HeroBand>

      <main className="mx-auto -mt-8 max-w-xl space-y-4 px-4 pb-16">
        <Journey current={now_} done={done} onGo={goTo} posterHref={`/shop/${promo.id}/poster`} guide={guide} asOrders={promo.mode === "as-orders-come"} />
        {demo && (
          <DemoControls
            what={what}
            now={now}
            kickoffMs={kickoffMs}
            result={demo.result}
            canAddOrders={phase === "open"}
            onShift={(to) => update((p) => ({ ...p, demo: p.demo && { ...p.demo, shiftMs: Math.max(0, to - clockNow) } }))}
            onResult={(result) =>
              update((p) => ({
                ...p,
                demo: p.demo && { ...p.demo, result, shiftMs: Math.max(p.demo.shiftMs, kickoffMs + 2 * 3_600_000 - clockNow) },
              }))
            }
            onSampleOrders={(all) =>
              update((p) => {
                const room = p.maxOrders - qualifyingCount(p.orders, p.minSpendNgn, p.maxOrders);
                const amount = Math.max(5000, p.minSpendNgn ?? 0);
                const pool = ["Amaka", "Tunde", "Chidi", "Halima", "Emeka", "Bisi", "Musa", "Ngozi", "Femi", "Zainab"];
                const want = all ? room : Math.min(5, room);
                const names = Array.from({ length: Math.max(0, want) }, (_, i) => {
                  const k = p.orders.length + i;
                  return k < pool.length ? pool[k] : `Customer ${k + 1}`;
                });
                const at = new Date().toISOString();
                const added = names.map((customer) => ({ id: newId(), at, customer, amountNgn: amount }));
                // With a minimum, show one order that falls short of it.
                if (p.minSpendNgn && !all && added.length > 1) added[1] = { ...added[1], customer: `${added[1].customer} (small order)`, amountNgn: Math.round(p.minSpendNgn / 2) };
                return { ...p, orders: [...p.orders, ...added] };
              })
            }
            onReset={() =>
              update((p) => ({
                ...p,
                orders: [],
                buys: [],
                positionPubkey: undefined,
                memoSig: undefined,
                claimSig: undefined,
                posterAt: undefined,
                demo: newDemo(p.demo?.price ?? 0.5),
              }))
            }
          />
        )}
        {posError && <Notice>{posError}</Notice>}

        {state && afterKickoff && (
          <ResultPanel
            promo={promo}
            state={state}
            money={{
              claimable: pos?.claimable ?? false,
              claimed: pos?.claimed ?? false,
              claimedUsd: pos?.claimedUsd ?? 0,
              totalCostUsd: pos?.totalCostUsd ?? 0,
              feesPaidUsd: pos?.feesPaidUsd ?? 0,
              payoutUsd: pos?.payoutUsd ?? 0,
            }}
            contracts={cov.contracts}
            onRefresh={refresh}
            onClaimed={(claimSig) => update((p) => ({ ...p, claimSig, demo: p.demo && { ...p.demo, claimed: true } }))}
            score={game && game.state !== "pre" ? `${game.home.name} ${game.home.score ?? 0}–${game.away.score ?? 0} ${game.away.name}` : null}
          />
        )}

        <Tabs
          tabs={[
            { id: "orders", label: "Orders", count: qualifying },
            { id: "cover", label: "Cover" },
            { id: "receipt", label: "Receipt" },
          ]}
          value={tab}
          onChange={setTab}
          className="shadow-[0_10px_30px_-18px_rgb(22_46_32/0.5)]"
        />

        {tab === "orders" && <OrdersTab promo={promo} locked={phase !== "open"} update={update} coveredNgn={cov.coveredNgn} inputRef={orderInput} />}

        {tab === "cover" && (
          <div className="space-y-4">
            <Card>
              <Kicker>Cover</Kicker>
              {!promo.positionPubkey ? (
                <p className="mt-1 text-2xl font-bold tracking-tight">Not bought yet</p>
              ) : !pos ? (
                <p className="mt-1 text-sm text-muted">Checking cover with the market…</p>
              ) : (
                <>
                  <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">
                    {cov.full ? "Fully covered" : `${naira(cov.coveredNgn)} of ${naira(cov.capNgn)}`}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    If {what}, {usd(cov.payoutUsd)} (about {naira(cov.coveredNgn)}) comes to your wallet.
                  </p>
                  <Meter value={cov.capNgn ? cov.coveredNgn / cov.capNgn : 0} className="mt-4" />
                </>
              )}

              {promo.buys.length === 0 && !cutoff && (
                <div className="mt-5">
                  <p className="text-sm font-semibold">How to buy cover</p>
                  <div role="radiogroup" className="mt-2 grid gap-2">
                    <Choice
                      selected={promo.mode === "upfront"}
                      onSelect={() => update((p) => ({ ...p, mode: "upfront" }))}
                      title="All at once, now"
                      detail={`Covers all ${count(promo.maxOrders)} orders.`}
                    />
                    <Choice
                      selected={promo.mode === "as-orders-come"}
                      onSelect={() => update((p) => ({ ...p, mode: "as-orders-come" }))}
                      title="As orders come in"
                      detail="Pay only for orders you get."
                    />
                  </div>
                </div>
              )}

              {buyContracts !== null && (
                <Button className="mt-5" block onClick={() => setBuyOpen(true)}>
                  {buyTitle}
                </Button>
              )}
              {promo.mode === "as-orders-come" && buyContracts === null && !cutoff && qualifying > 0 && cov.coveredNgn < owed && (
                <p className="mt-4 text-sm text-muted">
                  The next top-up appears once uncovered orders reach $5 (the market&rsquo;s minimum), or 40 minutes before kickoff.
                </p>
              )}
              {cutoff && <p className="mt-4 text-sm text-muted">Cover closed 30 minutes before kickoff.</p>}
              {pos?.market && !marketOpen && <p className="mt-2 text-sm text-muted">The market is {pos.market.status}.</p>}
            </Card>

            {!demo && <LowSolWarning />}

            {promo.buys.length > 0 && (
              <Card>
                <Kicker>Purchases</Kicker>
                <ul className="mt-2 divide-y divide-line text-sm">
                  {promo.buys.map((b, i) => (
                    <li key={i} className="flex items-center justify-between gap-3 py-2.5">
                      <span>
                        <span className="font-semibold tabular-nums">{usd(b.depositUsd)}</span>
                        <span className="text-muted"> · {clock(b.at)}</span>
                      </span>
                      <span className="flex items-center gap-3">
                        <Badge tone={b.status === "filled" ? "covered" : b.status === "failed" ? "danger" : "neutral"}>
                          {b.status === "filled" ? "Filled" : b.status === "failed" ? "Didn’t fill" : "Confirming"}
                        </Badge>
                        {b.signature && <ExternalLink href={`https://solscan.io/tx/${b.signature}`}>Tx</ExternalLink>}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {promo.positionPubkey && !demo && (
              <Details summary="Details on Solana" className="px-1">
                <Rows
                  rows={[
                    ["Contracts held", cov.contracts.toFixed(2)],
                    ["Market price now", price ? usd(price) : "—"],
                    ["Your rate", `₦${count(promo.ngnPerUsd)} per $1`],
                    ["Position", <ExternalLink key="p" href={`https://solscan.io/account/${promo.positionPubkey}`}>{short(promo.positionPubkey)}</ExternalLink>],
                  ]}
                />
              </Details>
            )}
          </div>
        )}

        {tab === "receipt" && <Receipt promo={promo} onWritten={(memoSig) => update((p) => ({ ...p, memoSig }))} />}

        <p className="px-1 pt-2 text-center text-xs text-muted">
          {demo && "Demo: prices are live from Jupiter; the wallet, cover, receipt and result are simulated. "}
          This promo and its customer list are saved in this browser only. Don&rsquo;t clear your browser data until the promo is
          settled.
        </p>
      </main>

      {sheet && (
        <BuyCover
          key={sheet.key}
          open={buyOpen}
          onClose={() => setBuyOpen(false)}
          title={sheet.title}
          target={sheet.target}
          onBought={onBought}
          onCovered={() => setTab("receipt")}
          demo={!!demo}
        />
      )}
    </>
  );
}

/** The WhatsApp message carrying a customer's ticket link. */
function ticketMessage(promo: PromoRecord, orderId: string, n: number): string {
  const [h, a] = titleTeams(promo.match);
  const order = promo.orders.find((o) => o.id === orderId);
  const g = order && order.amountNgn > 0 ? Math.min(order.amountNgn, promo.refundPerOrderNgn) : promo.refundPerOrderNgn;
  const token = encodeTicket({
    v: 1,
    p: promo.id,
    c: orderId,
    s: promo.shop || "The shop",
    o: promo.outcomeName ?? promo.outcome,
    h: promo.teams?.home.name ?? clean(h ?? "Home"),
    a: promo.teams?.away.name ?? clean(a ?? "Away"),
    k: Math.round(new Date(promo.kickoff).getTime() / 1000),
    n,
    of: promo.maxOrders,
    g,
    ...(voucherDays(promo) > 0 ? { y: "v" as const, d: voucherDays(promo) } : {}),
    ...(promo.memoSig && !promo.demo ? { rc: promo.memoSig } : {}),
    ...(promo.demo ? { dm: promo.demo.result === "yes" ? ("w" as const) : promo.demo.result === "no" ? ("l" as const) : ("p" as const) } : {}),
  });
  const what = outcomePhrase(promo.outcomeName ?? promo.outcome);
  const head = voucherDays(promo) > 0 ? `a ${naira(g)} voucher for your next visit if ${what}` : `free if ${what}`;
  return `Your ticket #${n} for ${promo.shop || "the promo"}: ${head}. Keep this link: ${location.origin}/t/${token}`;
}

function OrdersTab({
  promo,
  locked,
  update,
  coveredNgn,
  inputRef,
}: {
  promo: PromoRecord;
  locked: boolean;
  update: (fn: (p: PromoRecord) => PromoRecord) => void;
  coveredNgn: number;
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const [customer, setCustomer] = useState("");
  const [amount, setAmount] = useState<number | "">("");
  const owed = refundsOwedNgn(promo);
  const minSpend = promo.minSpendNgn ?? 0;
  const qualifying = qualifyingCount(promo.orders, minSpend, promo.maxOrders);
  const statuses = orderStatuses(promo.orders, minSpend, promo.maxOrders);
  const uncovered = promo.positionPubkey ? Math.max(0, owed - coveredNgn) : owed;

  return (
    <div className="space-y-4">
      <Card>
        <Kicker>Orders in the promo</Kicker>
        <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight">
          {count(qualifying)}
          <span className="text-base font-medium text-muted"> of {count(promo.maxOrders)}</span>
        </p>
        {minSpend > 0 && <p className="mt-1 text-[13px] text-muted">Orders from {naira(minSpend)} qualify.</p>}
        <div className="mt-3 flex items-baseline justify-between gap-3 rounded-2xl bg-fill/60 px-4 py-2.5 text-sm">
          <span className="text-muted">{voucherDays(promo) > 0 ? "Vouchers" : "Refunds"} if {outcomePhrase(promo.outcomeName ?? promo.outcome)}</span>
          <span className="shrink-0 font-bold tabular-nums">{naira(owed)}</span>
        </div>
        {owed > 0 && uncovered > 0 && promo.positionPubkey && (
          <p className="mt-3 text-[13px] text-warn">{naira(uncovered)} of that isn&rsquo;t covered yet.</p>
        )}

        {!locked ? (
          <form
            className="mt-5 grid grid-cols-[1fr_7.5rem] gap-2.5"
            onSubmit={(e) => {
              e.preventDefault();
              if (!customer.trim() || (minSpend > 0 && !(Number(amount) > 0))) return;
              update((p) => ({
                ...p,
                orders: [...p.orders, { id: newId(), at: new Date().toISOString(), customer: customer.trim(), amountNgn: Number(amount) || 0 }],
              }));
              setCustomer("");
              setAmount("");
              inputRef.current?.focus();
            }}
          >
            <OrderInput inputRef={inputRef} value={customer} onChange={setCustomer} />
            <Field
              label={minSpend > 0 ? "Order ₦ (needed)" : "Order ₦"}
              type="number"
              inputMode="numeric"
              min={0}
              required={minSpend > 0}
              placeholder={minSpend > 0 ? `From ${naira(minSpend)}` : "Optional"}
              value={amount}
              onChange={(e) => setAmount(e.target.value === "" ? "" : Number(e.target.value))}
            />
            <Button type="submit" block className="col-span-2" disabled={!customer.trim() || (minSpend > 0 && !(Number(amount) > 0))}>
              Add order
            </Button>
          </form>
        ) : (
          <Notice tone="info" className="mt-4">
            The promo is closed to new orders.
          </Notice>
        )}
      </Card>

      {promo.orders.length > 0 && (
        <Card className="py-2">
          <ul className="divide-y divide-line">
            {[...promo.orders].reverse().map((o, i) => {
              const idx = promo.orders.length - 1 - i;
              const st = statuses[idx];
              const num = ticketNumber(promo.orders, o.id, minSpend, promo.maxOrders);
              return (
              <li key={o.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span className="min-w-0">
                  <span className="mr-2 tabular-nums text-muted">{idx + 1}.</span>
                  <span className="font-semibold">{o.customer}</span>
                  {o.amountNgn ? <span className="text-muted"> · {naira(o.amountNgn)}</span> : null}
                  {st === "under-minimum" && <span className="block text-[12.5px] text-warn">Under {naira(minSpend)} · doesn&rsquo;t qualify</span>}
                  {st === "over-cap" && <span className="block text-[12.5px] text-warn">After the promo was full · doesn&rsquo;t qualify</span>}
                </span>
                <span className="flex shrink-0 items-center gap-2 text-muted">
                  {o.redeemedAt ? <Badge tone="covered">Redeemed</Badge> : <span className="tabular-nums">{clock(o.at)}</span>}
                  {num !== null && (
                    <a
                      aria-label={`Send ticket to ${o.customer}`}
                      title="Send ticket"
                      target="_blank"
                      rel="noreferrer"
                      className="grid size-8 place-items-center rounded-full hover:bg-fill hover:text-ink"
                      href={`https://wa.me/?text=${encodeURIComponent(ticketMessage(promo, o.id, num))}`}
                    >
                      <Send className="size-4" />
                    </a>
                  )}
                  {!locked && (
                    <button
                      type="button"
                      aria-label={`Remove order from ${o.customer}`}
                      className="grid size-8 place-items-center rounded-full hover:bg-fill hover:text-danger"
                      onClick={() => update((p) => ({ ...p, orders: p.orders.filter((x) => x.id !== o.id) }))}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </span>
              </li>
              );
            })}
          </ul>
        </Card>
      )}

      {promo.memoSig && (
        <ButtonLink href={`/shop/${promo.id}/poster`} variant="secondary" block>
          <Printer className="size-4" /> Poster for your counter
        </ButtonLink>
      )}
      <p className="px-1 text-xs text-muted">Customer details stay in this browser. They never go on-chain.</p>
    </div>
  );
}

function OrderInput({
  inputRef,
  value,
  onChange,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label htmlFor="order-customer" className="block text-[13px] font-medium text-muted">
        Customer name or phone
      </label>
      <input
        id="order-customer"
        ref={inputRef}
        value={value}
        maxLength={60}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
        className={cn(
          "mt-1.5 h-12 w-full rounded-field border border-line bg-card px-3.5 text-base text-ink placeholder:text-muted/80",
          "focus:border-brand focus:outline-2 focus:outline-offset-1 focus:outline-brand/40",
        )}
      />
    </div>
  );
}

/** Crests and teams under the promo title; the live score once the match is on. */
function MatchLine({ promo, game, now }: { promo: PromoRecord; game: Game | null; now: number }) {
  const [h, a] = titleTeams(promo.match);
  const home = promo.teams?.home ?? { name: clean(h ?? ""), logo: null };
  const away = promo.teams?.away ?? { name: clean(a ?? ""), logo: null };
  const t = Date.parse(promo.kickoff);
  const live = game && game.state !== "pre";
  return (
    <div className="mt-3">
      <div className="flex items-center gap-2.5 text-[15px] font-semibold">
        <Crest logo={home.logo} name={home.name} size={26} />
        <span className="truncate">{home.name}</span>
        {live ? (
          <span className="rounded-lg bg-sand px-2 py-0.5 text-[15px] font-bold tabular-nums text-forest">
            {game.home.score ?? 0}–{game.away.score ?? 0}
          </span>
        ) : (
          <span className="text-on-hero-muted">v</span>
        )}
        <span className="truncate">{away.name}</span>
        <Crest logo={away.logo} name={away.name} size={26} />
      </div>
      <p className="mt-1.5 text-[13px] text-on-hero-muted">
        {live ? (
          <>
            {game.state === "in" ? <span className="font-bold text-on-hero">Live {game.clock ?? ""}</span> : game.detail} · {kickoffLabel(promo.kickoff)}
          </>
        ) : (
          <>
            {kickoffLabel(promo.kickoff)}
            {now < t && <> · kickoff {until(t - now)}</>}
          </>
        )}
      </p>
    </div>
  );
}

type StepId = "cover" | "receipt" | "poster" | "orders" | "result";

const STEPS: { id: StepId; label: string }[] = [
  { id: "cover", label: "Cover" },
  { id: "receipt", label: "Receipt" },
  { id: "poster", label: "Poster" },
  { id: "orders", label: "Orders" },
  { id: "result", label: "Result" },
];

function guideText(
  step: StepId,
  o: { what: string; cap: string; asOrders: boolean; open: boolean; settled: boolean; topUp: boolean; claim: boolean },
): { title: string; body: string } {
  switch (step) {
    case "cover":
      return o.topUp
        ? { title: "Top up your cover", body: "New orders aren’t covered yet. Top up from your wallet so every refund is funded." }
        : {
            title: "Buy cover from your wallet",
            body: `Until you do, if ${o.what} you could owe up to ${o.cap} in refunds. You’ll see the exact price before you approve.`,
          };
    case "receipt":
      return {
        title: "Give customers a receipt",
        body: "Save the promo’s terms publicly on Solana, so anyone can check the shop holds the cover. It costs a tiny network fee.",
      };
    case "poster":
      return { title: "Print your poster", body: "It has the promo terms and a QR code customers scan to check the cover. Put it on your counter." };
    case "orders":
      return o.open
        ? {
            title: "Log orders as they come in",
            body: o.asOrders
              ? "Add each order on the promo. Cover is bought in step 1 once orders add up to the market’s $5 minimum."
              : "Add each order on the promo with the customer’s name or phone. Orders close 30 minutes before kickoff.",
          }
        : { title: "Orders are closed", body: "No more orders join the promo. The result comes after full time." };
    case "result":
      return o.claim
        ? { title: `${o.what.charAt(0).toUpperCase()}${o.what.slice(1)}: claim your payout`, body: "Claim the payout to your wallet below, then pay back each customer on the refund list." }
        : o.settled
        ? { title: "All settled", body: "See what the promo cost you below. If refunds are due, pay customers the way you usually do." }
        : { title: "The match is on", body: `Nothing to do until full time. If ${o.what}, you’ll claim the payout here and get the refund list.` };
  }
}

/** Where the promo is in its journey, and what to do now. Each step jumps to its place. */
function Journey({
  current,
  done,
  onGo,
  posterHref,
  guide,
  asOrders,
}: {
  current: StepId;
  done: Record<StepId, boolean>;
  onGo: (s: StepId) => void;
  posterHref: string;
  guide: { title: string; body: string };
  asOrders: boolean;
}) {
  const idx = STEPS.findIndex((s) => s.id === current);
  return (
    <Card className="p-4 shadow-[0_14px_36px_-22px_rgb(22_46_32/0.55)]">
      <ol className="grid grid-cols-5 gap-1.5" aria-label="Promo steps">
        {STEPS.map((s, i) => {
          const isNow = s.id === current;
          const isDone = done[s.id] && !isNow;
          const cls = cn(
            "flex w-full flex-col items-center gap-1.5 rounded-xl px-1 py-2 text-center text-[11.5px] font-semibold transition",
            isNow ? "bg-brand-wash text-brand-ink" : isDone ? "text-ink hover:bg-fill/60" : "text-muted hover:bg-fill/60",
          );
          const dot = (
            <span
              className={cn(
                "grid size-7 place-items-center rounded-full text-[12px] font-bold",
                isNow ? "bg-brand text-white" : isDone ? "bg-primary text-on-primary" : "border border-line bg-card",
              )}
            >
              {isDone ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
            </span>
          );
          const label = (
            <>
              {dot}
              <span>{s.label}</span>
            </>
          );
          return (
            <li key={s.id} aria-current={isNow ? "step" : undefined}>
              {s.id === "poster" ? (
                <Link href={posterHref} className={cls}>
                  {label}
                </Link>
              ) : (
                <button type="button" onClick={() => onGo(s.id)} className={cls}>
                  {label}
                </button>
              )}
            </li>
          );
        })}
      </ol>
      <div className="mt-3 rounded-2xl bg-fill/45 px-4 py-3">
        <p className="text-[13px] font-bold">
          Step {idx + 1} of 5 · {guide.title}
        </p>
        <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{guide.body}</p>
        {asOrders && current === "orders" && !done.cover && (
          <p className="mt-1 text-[12px] text-muted">You chose to buy cover as orders come in.</p>
        )}
      </div>
    </Card>
  );
}

/** Demo only: jump the clock and pick the result, so the whole journey fits in a few minutes. */
function DemoControls({
  what,
  now,
  kickoffMs,
  result,
  canAddOrders,
  onShift,
  onResult,
  onSampleOrders,
  onReset,
}: {
  what: string;
  now: number;
  kickoffMs: number;
  result: "yes" | "no" | null;
  canAddOrders: boolean;
  onShift: (to: number) => void;
  onResult: (r: "yes" | "no") => void;
  onSampleOrders: (all: boolean) => void;
  onReset: () => void;
}) {
  return (
    <Card tone="warn" className="p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] font-bold">Demo controls</p>
        <button type="button" onClick={onReset} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-muted hover:text-ink">
          <RotateCcw className="size-3.5" /> Start over
        </button>
      </div>
      <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">No money moves. Live prices; the wallet and the result are simulated.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {canAddOrders && (
          <>
            <Button size="sm" variant="secondary" onClick={() => onSampleOrders(false)}>
              <UserPlus className="size-3.5" /> Add 5 orders
            </Button>
            <Button size="sm" variant="secondary" onClick={() => onSampleOrders(true)}>
              <UserPlus className="size-3.5" /> Fill the promo
            </Button>
          </>
        )}
        {now < kickoffMs && (
          <Button size="sm" variant="secondary" onClick={() => onShift(kickoffMs + 10 * 60_000)}>
            <FastForward className="size-3.5" /> Jump to kickoff
          </Button>
        )}
        {result === null && (
          <>
            <Button size="sm" variant="secondary" onClick={() => onResult("yes")}>
              <FastForward className="size-3.5" /> Full time: {what}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => onResult("no")}>
              <FastForward className="size-3.5" /> Full time: it doesn&rsquo;t happen
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}
