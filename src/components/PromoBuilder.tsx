"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronDown } from "lucide-react";
import { MAX_COVER_USD, alternatives, breakEvenOrders, coverAdvice, quote } from "@/lib/cover";
import OpenInWallet from "./OpenInWallet";
import { listPromos, newId, savePromo } from "@/lib/store";
import { newDemo } from "@/lib/demo";
import { MICRO } from "@/lib/jupiter";
import { featuredIndex, outcomeName, sideChances, titleTeams } from "@/lib/matches";
import type { PromoRecord } from "@/lib/promo";
import { chance, clean, count, kickoffLabel, naira, nairaShort, outcomePhrase, until, usd } from "@/lib/format";
import {
  Badge, Button, Card, Choice, Crest, Details, Field, Form, Kicker, Meter, Notice, Pills, Rows, Stat, StickyBar, cn,
} from "./ui";

import type { MatchOption } from "@/lib/matches";
export type { MatchOption };

type Step = 1 | 2;
type League = "all" | "epl" | "ucl";
type Pick = { eventId: string; idx: number };

const leagueOf = (m: MatchOption): Exclude<League, "all"> => (/champions|ucl/i.test(m.league) ? "ucl" : "epl");
const dayLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short", timeZone: "Africa/Lagos" });
const timeLabel = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" });

/** Both sides of a match for display: ESPN's short name and crest when we have them. */
function sides(m: MatchOption) {
  const [h, a] = titleTeams(m.title);
  return {
    home: { name: m.game?.home.name ?? clean(h ?? ""), logo: m.game?.home.logo ?? null, form: m.game?.home.form ?? null },
    away: { name: m.game?.away.name ?? clean(a ?? ""), logo: m.game?.away.logo ?? null, form: m.game?.away.form ?? null },
  };
}

export default function PromoBuilder({
  matches,
  defaultRate,
  buyDisabledReason = null,
  initial = null,
  demo = false,
}: {
  /** Demo mode: everything after pricing is simulated, and the promo says so. */
  demo?: boolean;
  /** Pre-selection from the landing page: a match, and optionally an outcome. */
  initial?: { eventId: string; idx: number | null } | null;
  matches: MatchOption[];
  defaultRate: number | null;
  buyDisabledReason?: string | null;
}) {
  const router = useRouter();
  const top = useRef<HTMLDivElement>(null);
  const start0 = initial && matches.some((m) => m.eventId === initial.eventId) ? initial : null;
  const [step, setStep] = useState<Step>(start0?.idx != null ? 2 : 1);
  const [pick, setPick] = useState<Pick | null>(start0?.idx != null ? { eventId: start0.eventId, idx: start0.idx } : null);
  const [openId, setOpenId] = useState<string | null>(start0?.eventId ?? null);
  const [league, setLeague] = useState<League>("all");
  const [refund, setRefund] = useState(5000);
  // 25 × ₦5,000 = ₦125,000: under the $100 cap at any price, so the first promo a shop sees can be bought.
  const [maxOrders, setMaxOrders] = useState(25);
  const [minSpend, setMinSpend] = useState(0);
  const [voucher, setVoucher] = useState(false);
  const VOUCHER_DAYS = 30;
  const [rate, setRate] = useState(defaultRate ? Math.round(defaultRate) : 1450);
  const [profit, setProfit] = useState(1500);
  const [mode, setMode] = useState<PromoRecord["mode"]>("upfront");
  const [shop, setShop] = useState(demo ? "Mama Amaka’s Suya" : "");
  const [mine, setMine] = useState<PromoRecord[]>([]);
  const [now, setNow] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(!!start0); // a pre-selected match must be visible

  useEffect(() => {
    setMine(listPromos().slice(-3).reverse());
    setNow(Date.now());
  }, []);

  const featured = useMemo(() => matches[featuredIndex(matches)], [matches]);
  const match = pick ? matches.find((m) => m.eventId === pick.eventId) : undefined;
  const outcome = match?.outcomes[pick!.idx];
  const valid = refund > 0 && maxOrders > 0 && rate > 0;

  /** Cover cost for an outcome at the current promo size (estimate). */
  const coverCost = (buyYes: number) => {
    if (!valid) return null;
    try {
      return quote({ refundPerOrderNgn: refund, maxOrders }, buyYes, rate).costNgn;
    } catch {
      return null;
    }
  };

  const q = useMemo(() => {
    if (!outcome || !valid) return null;
    try {
      return quote({ refundPerOrderNgn: refund, maxOrders }, outcome.buyYes, rate);
    } catch {
      return null;
    }
  }, [outcome, refund, maxOrders, rate, valid]);
  const alts = useMemo(
    () => (match && valid ? alternatives({ refundPerOrderNgn: refund, maxOrders }, match.outcomes, rate) : []),
    [match, refund, maxOrders, rate, valid],
  );
  const breakEven = q ? breakEvenOrders(q.costNgn, profit) : null;
  const advice = q ? coverAdvice(q.impliedChance, q.costNgn, profit, maxOrders) : null;
  // The server caps a promo's whole cover at the beta limit, however it's bought.
  const overCap = !!q && q.costUsd > MAX_COVER_USD;

  const leagues = useMemo(() => new Set(matches.map(leagueOf)), [matches]);
  const restAll = matches.filter((m) => m !== featured && (league === "all" || leagueOf(m) === league));
  const rest = showAll ? restAll : restAll.slice(0, 10);
  const days = [...new Set(rest.map((m) => dayLabel(m.kickoff)))];

  if (matches.length === 0) {
    return (
      <Card>
        <p className="font-semibold">No upcoming matches right now</p>
        <p className="mt-1 text-sm text-muted">The market didn&rsquo;t return any matches. Try again in a minute.</p>
      </Card>
    );
  }

  const go = (s: Step) => {
    setStep(s);
    requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const choose = (m: MatchOption, idx: number) => setPick({ eventId: m.eventId, idx });

  function start() {
    if (!match || !outcome) return;
    const id = newId();
    const s = sides(match);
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
      ...(minSpend > 0 ? { minSpendNgn: Math.round(minSpend) } : {}),
      ...(voucher ? { payout: { kind: "voucher" as const, days: VOUCHER_DAYS } } : {}),
      ngnPerUsd: rate,
      mode,
      orders: [],
      buys: [],
      createdAt: new Date().toISOString(),
      league: match.league,
      outcomeName: outcomeName(match, outcome.label),
      teams: { home: { name: s.home.name, logo: s.home.logo }, away: { name: s.away.name, logo: s.away.logo } },
      ...(demo ? { demo: newDemo(outcome.buyYes / MICRO) } : {}),
    });
    router.push(`/shop/${id}`);
  }

  return (
    <div ref={top} className="scroll-mt-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <Kicker>Step {step} of 2</Kicker>
          <h2 className="mt-0.5 text-2xl font-bold tracking-tight">{step === 1 ? "What makes orders free?" : "Your worst case"}</h2>
        </div>
        {step === 2 && (
          <Button variant="secondary" size="sm" onClick={() => go(1)}>
            <ArrowLeft className="size-4" /> Back
          </Button>
        )}
      </div>

      {step === 1 && (
        <div className="space-y-4">
          {mine.length > 0 && <MyPromos promos={mine} />}

          {featured && (
            <FeaturedMatch
              m={featured}
              now={now}
              pick={pick}
              onPick={(i) => choose(featured, i)}
              cost={coverCost}
              promoLine={valid ? `Cover for ${count(maxOrders)} orders × ${naira(refund)}. You can change this next.` : ""}
            />
          )}

          {leagues.size > 1 && (
            <Pills<League>
              value={league}
              onChange={setLeague}
              options={[
                { id: "all", label: "All matches" },
                ...(leagues.has("epl") ? [{ id: "epl" as const, label: "Premier League" }] : []),
                ...(leagues.has("ucl") ? [{ id: "ucl" as const, label: "Champions League" }] : []),
              ]}
            />
          )}

          {days.map((d) => (
            <div key={d}>
              <Kicker className="mb-2 px-1">{d}</Kicker>
              <ul className="overflow-hidden rounded-card border border-line bg-card">
                {rest
                  .filter((m) => dayLabel(m.kickoff) === d)
                  .map((m) => (
                    <FixtureRow
                      key={m.eventId}
                      m={m}
                      open={openId === m.eventId || pick?.eventId === m.eventId}
                      onToggle={() => setOpenId(openId === m.eventId ? null : m.eventId)}
                      pick={pick}
                      onPick={(i) => choose(m, i)}
                      cost={coverCost}
                    />
                  ))}
              </ul>
            </div>
          ))}

          {!showAll && restAll.length > rest.length && (
            <Button variant="secondary" block onClick={() => setShowAll(true)}>
              Show {restAll.length - rest.length} more matches
            </Button>
          )}

          {/* Only once an outcome is picked, so it never covers the choices. */}
          {match && outcome && (
            <StickyBar>
              <Button size="lg" block onClick={() => go(2)}>
                Free if {outcomePhrase(outcomeName(match, outcome.label))} <span className="font-normal opacity-70">·</span> Next
                <ArrowRight className="size-4" />
              </Button>
            </StickyBar>
          )}
        </div>
      )}

      {step === 2 && match && outcome && (
        <div className="space-y-4">
          <SelectedMatch m={match} label={outcomeName(match, outcome.label)} onChange={() => go(1)} />

          <Card>
            <div className="grid grid-cols-2 gap-3">
              <Field
                label={voucher ? "Voucher value" : "Each customer gets back"}
                prefix="₦"
                inputMode="numeric"
                type="number"
                min={1}
                value={refund || ""}
                onChange={(e) => setRefund(Number(e.target.value))}
              />
              <Field
                label="Most orders"
                inputMode="numeric"
                type="number"
                min={1}
                value={maxOrders || ""}
                onChange={(e) => setMaxOrders(Number(e.target.value))}
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-[12.5px]">
              {[
                ["Free meal", 5000],
                ["Free drink", 1500],
                ["20% off a ₦5,000 order", 1000],
              ].map(([label, ngn]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setRefund(ngn as number)}
                  className={cn(
                    "rounded-full border px-3 py-1",
                    refund === ngn ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]" : "border-line text-muted",
                  )}
                >
                  {label} · {naira(ngn as number)}
                </button>
              ))}
            </div>
            <div className="mt-5">
              <Field
                label="Orders from ₦… qualify (optional)"
                prefix="₦"
                inputMode="numeric"
                type="number"
                min={0}
                value={minSpend || ""}
                placeholder="No minimum"
                onChange={(e) => setMinSpend(Math.max(0, Number(e.target.value)))}
                hint="Smaller orders aren't in the promo, so a free drink can't be won on a ₦500 order."
              />
              <div className="mt-3 flex flex-wrap gap-2 text-[12.5px]">
                {[0, 2000, 3000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setMinSpend(v)}
                    className={cn(
                      "rounded-full border px-3 py-1",
                      minSpend === v ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]" : "border-line text-muted",
                    )}
                  >
                    {v === 0 ? "No minimum" : naira(v)}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          <Card>
            <p className="font-semibold">Pay winners</p>
            <div role="radiogroup" className="mt-2.5 grid gap-2">
              <Choice selected={!voucher} onSelect={() => setVoucher(false)} title="Cash back" detail="You pay winners back the way you usually do." />
              <Choice
                selected={voucher}
                onSelect={() => setVoucher(true)}
                title={`Voucher for the next visit (${VOUCHER_DAYS} days)`}
                detail="Winners come back and spend it. Expires after 30 days."
              />
            </div>
          </Card>

          {q ? (
            <>
              <Card tone="forest" className="p-6">
                <Stat
                  onHero
                  size="xl"
                  label="The most you can lose"
                  value={naira(q.worstCaseCoveredNgn)}
                  caption={`Without cover, it could cost you ${naira(q.capNgn)} if ${outcomePhrase(outcomeName(match, outcome.label))}. With cover, it's ${naira(q.worstCaseCoveredNgn)}, whatever the score.`}
                />
                <p className="mt-2 text-[13px] text-on-hero-muted">
                  {mode === "upfront"
                    ? `Paid once, before kickoff. It covers up to ${naira(q.capNgn)} of payouts.`
                    : `You pay as orders arrive. It covers up to ${naira(q.capNgn)} of payouts.`}
                </p>
                <Meter onHero value={1} className="mt-5" />
                <div className="mt-3">
                  <Badge tone="covered">Covers all {count(maxOrders)} orders</Badge>
                </div>
              </Card>

              <div className="grid grid-cols-2 gap-3">
                <Card className="p-4">
                  <Stat size="md" struck label="Without cover" value={naira(q.worstCaseUncoveredNgn)} caption={`if ${outcomePhrase(outcomeName(match, outcome.label))}`} />
                </Card>
                <Card className="p-4">
                  <Stat
                    size="md"
                    label="Pays for itself at"
                    value={breakEven !== null ? count(breakEven) : "—"}
                    caption={breakEven !== null ? `extra orders at ${naira(profit)} profit each` : "Set your profit below"}
                  />
                </Card>
              </div>

              {advice && (
                <Notice tone={advice.verdict === "good" ? "covered" : advice.verdict === "skip" ? "warn" : "info"} title={advice.title}>
                  {advice.line}
                </Notice>
              )}

              {overCap && (
                <Notice tone="danger" title={`Over the $${MAX_COVER_USD} limit per promo`}>
                  This cover costs about ${q.costUsd.toFixed(2)}. During the beta a promo&rsquo;s cover is capped at ${MAX_COVER_USD}: take fewer
                  orders, lower the refund, or pick a less likely result.
                </Notice>
              )}

              {voucher && (
                <Notice tone="info">Vouchers often go unused, so your real cost is usually lower. Cover still pays the full amount.</Notice>
              )}

              {q.belowMinimum && <Notice title="Below the market’s $5 minimum">Cover is bought once qualifying orders add up to $5.</Notice>}

              {alts.length > 1 && (
                <Card>
                  <p className="font-semibold">Make it cheaper</p>
                  <p className="mt-0.5 text-[13px] text-muted">The same {count(maxOrders)} orders, run another way on this match.</p>
                  <ul className="mt-3 divide-y divide-line">
                    {alts.map((a) => {
                      const current = a.marketId === outcome.marketId && a.refundShare === 1;
                      const saving = q.costNgn - a.quote.costNgn;
                      return (
                        <li key={`${a.marketId}-${a.refundShare}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                          <span className="min-w-0">
                            <span className="block">
                              {a.refundShare === 1 ? "Free" : "Half price"} if {outcomePhrase(outcomeName(match, a.label))}
                            </span>
                            <span className="block text-[12.5px] text-muted">
                              {current ? "Your choice now" : saving > 0 ? `${naira(saving)} cheaper` : `${naira(-saving)} more`}
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-3">
                            <span className="font-bold tabular-nums">{naira(a.quote.costNgn)}</span>
                            {!current && (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                  setPick({ eventId: match.eventId, idx: match.outcomes.findIndex((o) => o.marketId === a.marketId) });
                                  if (a.refundShare === 0.5) setRefund(Math.round(refund / 2));
                                }}
                              >
                                Use
                              </Button>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </Card>
              )}
            </>
          ) : (
            <Notice tone="info">Enter a refund and a number of orders to see your worst case.</Notice>
          )}

          <Card>
            <p className="font-semibold">How do you want to buy cover?</p>
            <div role="radiogroup" className="mt-2.5 grid gap-2">
              <Choice selected={mode === "upfront"} onSelect={() => setMode("upfront")} title="All at once, now" detail={`Covers all ${count(maxOrders || 0)} orders before you start.`} />
              <Choice selected={mode === "as-orders-come"} onSelect={() => setMode("as-orders-come")} title="As orders come in" detail="Pay only for the orders you get. Top up as you go." />
            </div>
          </Card>

          <Card>
            <Field label="Shop name (shown to customers)" value={shop} maxLength={40} onChange={(e) => setShop(e.target.value)} placeholder="e.g. Mama Tee’s, Yaba" />
            <Details summary="Advanced: exchange rate and profit" className="mt-4">
              <div className="grid grid-cols-2 gap-3">
                <Field
                  label="Your ₦ per $1"
                  prefix="₦"
                  inputMode="numeric"
                  type="number"
                  min={1}
                  value={rate || ""}
                  onChange={(e) => setRate(Number(e.target.value))}
                  hint={defaultRate ? "Live rate; edit if yours differs" : "Live rate unavailable"}
                />
                <Field
                  label="Profit per extra order"
                  prefix="₦"
                  inputMode="numeric"
                  type="number"
                  min={0}
                  value={profit || ""}
                  onChange={(e) => setProfit(Number(e.target.value))}
                  hint="Used for break-even"
                />
              </div>
            </Details>
            {q && (
              <Details summary="Details in dollars" className="mt-3">
                <Rows
                  rows={[
                    ["Cover bought", `${count(q.contracts)} × $1 payout`],
                    ["Market price", `${usd(q.priceUsd)} each (${Math.round(q.impliedChance * 100)}% chance)`],
                    ["Cost + fee", `${usd(q.premiumUsd)} + ${usd(q.feeUsd)} = ${usd(q.costUsd)}`],
                  ]}
                />
              </Details>
            )}
          </Card>

          {buyDisabledReason && !demo && <Notice title="Buying is off">{buyDisabledReason}</Notice>}

          {!demo && (
            <OpenInWallet note="On a phone? Set up your promo inside your wallet app, so you can buy cover there." />
          )}

          <p className="px-1 text-xs leading-relaxed text-muted">
            Prices are live from Jupiter&rsquo;s prediction markets and move until kickoff. The exact price is shown before you sign. Match
            details from ESPN. Not financial advice. Promotions involving chance may need a permit where you trade.
          </p>

          <StickyBar>
            <Button size="lg" block disabled={!shop.trim() || !q || (!demo && (!!buyDisabledReason || overCap))} onClick={start}>
              {demo ? "Start the demo" : mode === "upfront" ? "Start and buy cover" : "Start the promo"}
              <ArrowRight className="size-4" />
            </Button>
            {!shop.trim() && <p className="mt-2 text-center text-xs text-muted">Add your shop name to start.</p>}
          </StickyBar>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------- Pieces */

function MyPromos({ promos }: { promos: PromoRecord[] }) {
  return (
    <Card className="py-4">
      <Kicker>Your promos</Kicker>
      <ul className="mt-2 divide-y divide-line">
        {promos.map((p) => (
          <li key={p.id}>
            <Link href={`/shop/${p.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span className="flex min-w-0 items-center gap-2.5">
                {p.teams && (
                  <span className="flex -space-x-1.5">
                    <Crest logo={p.teams.home.logo} name={p.teams.home.name} size={24} className="ring-2 ring-card" />
                    <Crest logo={p.teams.away.logo} name={p.teams.away.name} size={24} className="ring-2 ring-card" />
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block truncate font-semibold">Free if {outcomePhrase(p.outcomeName ?? p.outcome)}</span>
                  <span className="block truncate text-muted">{p.shop} · {kickoffLabel(p.kickoff)}</span>
                </span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Outcome tiles: name, chance and the cover price at the current promo size. */
function OutcomeTiles({
  m,
  pick,
  onPick,
  cost,
  onHero,
}: {
  m: MatchOption;
  pick: Pick | null;
  onPick: (i: number) => void;
  cost: (buyYes: number) => number | null;
  onHero?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={`Outcomes for ${m.title}`} className="grid grid-cols-3 gap-2">
      {m.outcomes.map((o, i) => {
        const on = pick?.eventId === m.eventId && pick.idx === i;
        const c = cost(o.buyYes);
        return (
          <button
            key={o.marketId}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onPick(i)}
            className={cn(
              "min-w-0 rounded-2xl border p-2.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
              on
                ? "border-2 border-brand p-[9px] " + (onHero ? "bg-sand text-forest" : "bg-brand-wash text-brand-ink")
                : onHero
                  ? "border-hero-line bg-sand/7 text-on-hero hover:bg-sand/12"
                  : "border-line bg-page text-ink hover:border-muted/50",
            )}
          >
            <span className="block text-[13px] font-bold leading-tight [overflow-wrap:anywhere]">{outcomeName(m, o.label)}</span>
            <span className={cn("mt-0.5 block text-[11.5px]", on ? "" : onHero ? "text-on-hero-muted" : "text-muted")}>{chance(o.buyYes)}% chance</span>
            {c !== null && (
              <span className={cn("mt-1.5 block text-[13px] font-bold tabular-nums", !on && (onHero ? "text-on-hero-muted" : "text-muted"))}>
                cover {nairaShort(c)}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function FeaturedMatch({
  m,
  now,
  pick,
  onPick,
  cost,
  promoLine,
}: {
  m: MatchOption;
  now: number | null;
  pick: Pick | null;
  onPick: (i: number) => void;
  cost: (buyYes: number) => number | null;
  promoLine: string;
}) {
  const s = sides(m);
  const t = Date.parse(m.kickoff);
  return (
    <section className="hero-band on-hero overflow-hidden rounded-card p-4 pt-5">
      <p className="text-center text-[12px] text-on-hero-muted">
        Featured match · {dayLabel(m.kickoff)}, {timeLabel(m.kickoff)}
      </p>
      <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-start gap-2">
        <Side team={s.home} />
        <div className="pt-5 text-center">
          <span className="text-sm text-on-hero-muted">v</span>
          {now !== null && t > now && <span className="mt-1 block max-w-[5.5rem] text-[11px] leading-tight text-on-hero-muted">kickoff {until(t - now)}</span>}
        </div>
        <Side team={s.away} />
      </div>
      {m.game?.venue && <p className="mt-3 text-center text-[11.5px] text-on-hero-muted">{m.game.venue}</p>}
      <p className="mb-2 mt-4 text-[13px] font-semibold">Orders are free if…</p>
      <OutcomeTiles m={m} pick={pick} onPick={onPick} cost={cost} onHero />
      {promoLine && <p className="mt-2.5 text-center text-[11px] text-on-hero-muted">{promoLine}</p>}
    </section>
  );
}

function Side({ team }: { team: { name: string; logo: string | null; form: string | null } }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-1.5 text-center">
      <Crest logo={team.logo} name={team.name} size={60} className="shadow-[0_6px_18px_rgb(0_0_0/0.25)]" />
      <b className="mt-1 text-xl leading-tight tracking-[-0.02em]">{team.name}</b>
      <Form form={team.form} onHero />
    </div>
  );
}

function FixtureRow({
  m,
  open,
  onToggle,
  pick,
  onPick,
  cost,
}: {
  m: MatchOption;
  open: boolean;
  onToggle: () => void;
  pick: Pick | null;
  onPick: (i: number) => void;
  cost: (buyYes: number) => number | null;
}) {
  const s = sides(m);
  const c = sideChances(m);
  const fav = Math.max(c.home, c.away);
  const picked = pick?.eventId === m.eventId;
  return (
    <li className={cn("border-t border-line first:border-t-0", picked && "shadow-[inset_3px_0_0_var(--brand)]", open && "bg-fill/35")}>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="grid w-full grid-cols-[2.75rem_1fr_1rem] items-center gap-2.5 px-3.5 py-3 text-left"
      >
        <span className="self-start pt-0.5 text-[13px] font-bold tabular-nums">{timeLabel(m.kickoff)}</span>
        <span className="min-w-0 space-y-1.5">
          {[
            { t: s.home, p: c.home },
            { t: s.away, p: c.away },
          ].map(({ t, p }) => (
            <span key={t.name} className="flex items-center gap-2 text-[14.5px] font-semibold">
              <Crest logo={t.logo} name={t.name} size={22} />
              <span className="flex-1 truncate">{t.name}</span>
              <span className={cn("tabular-nums", p !== fav && "font-medium text-muted")}>{p}%</span>
            </span>
          ))}
          {c.draw !== null && (
            <span className="flex items-center gap-2 text-[13px] text-muted">
              <span aria-hidden className="w-[22px]" />
              <span className="flex-1">Draw</span>
              <span className="tabular-nums">{c.draw}%</span>
            </span>
          )}
        </span>
        <ChevronDown aria-hidden className={cn("size-4 shrink-0 text-muted transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="animate-fade px-3.5 pb-3.5">
          <OutcomeTiles m={m} pick={pick} onPick={onPick} cost={cost} />
        </div>
      )}
    </li>
  );
}

function SelectedMatch({ m, label, onChange }: { m: MatchOption; label: string; onChange: () => void }) {
  const s = sides(m);
  return (
    <Card className="flex items-center justify-between gap-3 py-3.5">
      <span className="flex min-w-0 items-center gap-3">
        <span className="flex -space-x-2">
          <Crest logo={s.home.logo} name={s.home.name} size={34} className="ring-2 ring-card" />
          <Crest logo={s.away.logo} name={s.away.name} size={34} className="ring-2 ring-card" />
        </span>
        <span className="min-w-0">
          <span className="block font-bold leading-snug text-brand-ink">Free if {outcomePhrase(label)}</span>
          <span className="mt-0.5 block text-[13px] leading-snug text-muted">
            {s.home.name} v {s.away.name} · {kickoffLabel(m.kickoff)}
          </span>
        </span>
      </span>
      <Button variant="secondary" size="sm" onClick={onChange}>
        Change
      </Button>
    </Card>
  );
}
