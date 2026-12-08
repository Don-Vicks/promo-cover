import Link from "next/link";
import { ArrowRight, BadgeCheck, CalendarCheck, ClipboardList, QrCode, ShieldCheck, Wallet } from "lucide-react";
import { loadMatches } from "@/lib/load";
import { coverAdvice, quote } from "@/lib/cover";
import { byInterest, featuredIndex, leagueName, outcomeName, sideChances, titleTeams, type MatchOption } from "@/lib/matches";
import { chance, clean, count, kickoffLabel, naira, nairaShort, outcomePhrase } from "@/lib/format";
import YourPromos from "@/components/YourPromos";
import { ButtonLink, Card, Crest, Kicker, Logo, Meter } from "@/components/ui";

export const dynamic = "force-dynamic";
// Jupiter refuses US IPs, and Vercel's default region is in the US.
export const preferredRegion = "fra1";

// The example promo used across the page: 100 orders at ₦5,000.
const EXAMPLE = { refundPerOrderNgn: 5000, maxOrders: 100 };

function sides(m: MatchOption) {
  const [h, a] = titleTeams(m.title);
  return {
    home: { name: m.game?.home.name ?? clean(h ?? ""), logo: m.game?.home.logo ?? null, form: m.game?.home.form ?? null },
    away: { name: m.game?.away.name ?? clean(a ?? ""), logo: m.game?.away.logo ?? null, form: m.game?.away.form ?? null },
  };
}

function coverNgn(buyYes: number, rate: number) {
  try {
    return quote(EXAMPLE, buyYes, rate).costNgn;
  } catch {
    return null;
  }
}

export default async function Landing() {
  const { matches, rate: liveRate } = await loadMatches();
  const rate = liveRate ? Math.round(liveRate) : 1450;
  const featured = matches[featuredIndex(matches)];
  // The example: the featured match's underdog to win. Cover fits rare results with a
  // big headline; for the favourite it costs about as much as the giveaway itself.
  const fav = featured?.outcomes.filter((o) => o.label !== "Draw").sort((a, b) => a.buyYes - b.buyYes)[0];
  const favIdx = featured && fav ? featured.outcomes.indexOf(fav) : -1;
  const favName = featured && fav ? outcomeName(featured, fav.label) : "Arsenal win";
  const favCost = fav ? coverNgn(fav.buyYes, rate) : null;
  const favQuote = fav ? (() => { try { return quote(EXAMPLE, fav.buyYes, rate); } catch { return null; } })() : null;
  const favTeam = favName.replace(/ win$/, "");
  // The favourite's crest for the headline: whichever side the outcome names.
  const favCrest = featured && fav
    ? fav.label.startsWith(titleTeams(featured.title)[0] ?? "~") ? sides(featured).home.logo : sides(featured).away.logo
    : null;
  const payoutNgn = favQuote ? Math.round(favQuote.contracts * rate) : null;
  const advice = fav && favCost ? coverAdvice(fav.buyYes / 1_000_000, favCost, 1500, EXAMPLE.maxOrders) : null;
  const favChance = fav ? chance(fav.buyYes) : null;
  const cap = EXAMPLE.refundPerOrderNgn * EXAMPLE.maxOrders;
  // The six a bar is most likely to run a promo on, not just the next six to kick off.
  const upcoming = byInterest(matches.filter((m) => m !== featured)).slice(0, 6);

  return (
    <main>
      {/* ---------------------------------------------------------------- Hero */}
      <section className="hero-band hero-fog pb-28 sm:pb-36">
        <div className="mx-auto max-w-5xl px-5 pt-5">
          <nav className="flex items-center justify-between gap-3">
            <Logo />
            <div className="flex items-center gap-1 text-[13px] font-medium">
              <a href="#how" className="hidden rounded-full px-3 py-1.5 text-on-hero-muted hover:text-on-hero sm:inline">How it works</a>
              <a href="#faq" className="hidden rounded-full px-3 py-1.5 text-on-hero-muted hover:text-on-hero sm:inline">Questions</a>
              <Link href="/new" className="rounded-full border border-hero-line px-3.5 py-1.5 text-on-hero hover:bg-sand/10">
                Price my promo
              </Link>
            </div>
          </nav>

          <div className="mx-auto mt-12 max-w-3xl text-center sm:mt-16">
            <p className="text-[13px] text-on-hero-muted">Prediction-market cover for match-day promos, on Solana.</p>
            <h1 className="mt-4 text-[40px] font-semibold leading-[1.02] tracking-[-0.03em] sm:text-[64px]">
              Big brands cover their promos.
              <br />
              Now your bar{" "}
              <span className="bg-[linear-gradient(transparent_62%,rgb(139_92_246/0.6)_62%)] px-[0.04em]">can too</span>.
            </h1>
            <p className="mx-auto mt-5 max-w-lg text-[15px] leading-relaxed text-on-hero-muted sm:text-base">
              &ldquo;Free if {favTeam} win&rdquo; fills the room on match night. If they win, you owe every customer. Keeper buys cover
              on the same result from a prediction market, so your cost is fixed before kickoff.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/new" variant="sand" size="lg">
                Price my promo <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink href="/new?demo=1" variant="on-hero" size="lg">
                Try the demo
              </ButtonLink>
            </div>
            <p className="mt-3 text-[13px] text-on-hero-muted">The demo needs no wallet and moves no money.</p>
          </div>
        </div>
      </section>

      <div className="relative z-10 mx-auto -mt-16 max-w-5xl space-y-20 px-4 pb-20 sm:-mt-20 sm:space-y-28">
        {/* ------------------------------------------------------ The story */}
        <section aria-labelledby="story-title" className="mx-auto max-w-5xl">
          <YourPromos className="mb-6" />
          <h2 id="story-title" className="sr-only">The story</h2>
          <ol className="grid gap-3 sm:grid-cols-3">
            {[
              {
                k: "1 · The promo",
                t: (
                  <>
                    &ldquo;If{" "}
                    {favCrest && <Crest logo={favCrest} name={favTeam} size={22} className="inline-grid translate-y-[3px]" />}{" "}
                    {favTeam} win, your food is free.&rdquo;
                  </>
                ),
                d: "A spot in Yaba says this on match night. Pubs in London say “free pint if England win”. It's how they fill the room.",
              },
              {
                k: "2 · The risk",
                t: <>If they win, you owe {naira(cap)}.</>,
                d: `${count(EXAMPLE.maxOrders)} orders at ${naira(EXAMPLE.refundPerOrderNgn)}, all free, in one night. Jordan's Furniture insured a promo like this; Mattress Mack hedged one on a prediction market. Nobody covers the bar down the street.`,
              },
              {
                k: "3 · The cover",
                t: <>Your cost is fixed before kickoff.</>,
                d: `Buy cover on the same result${favCost ? ` (about ${naira(favCost)} today)` : ""}. If they win, it pays for the free meals. If they lose, you had a full room. The less likely the result, the cheaper the cover.`,
              },
            ].map((c, i) => (
              <li key={c.k}>
                <Card className={i === 2 ? "hero-band h-full" : "h-full shadow-[0_30px_80px_-40px_rgb(22_46_32/0.5)]"}>
                  <Kicker className={i === 2 ? "text-on-hero-muted" : undefined}>{c.k}</Kicker>
                  <p className="mt-2 text-xl font-bold leading-snug tracking-tight">{c.t}</p>
                  <p className={i === 2 ? "mt-2 text-sm leading-relaxed text-on-hero-muted" : "mt-2 text-sm leading-relaxed text-muted"}>{c.d}</p>
                </Card>
              </li>
            ))}
          </ol>
        </section>

        {/* ------------------------------------------------------ The example */}
        <section aria-labelledby="example" className="mx-auto max-w-3xl">
          <Kicker className="mb-3">Today&rsquo;s live example</Kicker>
          <Card className="overflow-hidden p-0 shadow-[0_30px_80px_-40px_rgb(22_46_32/0.5)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                {featured && (
                  <span className="flex -space-x-2">
                    <Crest logo={sides(featured).home.logo} name={sides(featured).home.name} size={32} className="ring-2 ring-card" />
                    <Crest logo={sides(featured).away.logo} name={sides(featured).away.name} size={32} className="ring-2 ring-card" />
                  </span>
                )}
                <div>
                  <p id="example" className="font-bold">Free if {outcomePhrase(favName)}</p>
                  <p className="text-[13px] text-muted">
                    {featured ? `${sides(featured).home.name} v ${sides(featured).away.name} · ${kickoffLabel(featured.kickoff)}` : "Example promo"}
                  </p>
                </div>
              </div>
              <span className="text-[13px] text-muted">
                {count(EXAMPLE.maxOrders)} orders × {naira(EXAMPLE.refundPerOrderNgn)}
              </span>
            </div>
            <div className="grid sm:grid-cols-2">
              <div className="border-b border-line p-5 sm:border-b-0 sm:border-r sm:p-6">
                <Kicker>Without cover</Kicker>
                <p className="mt-1 text-[38px] font-bold leading-tight tracking-[-0.03em] tabular-nums">{naira(cap)}</p>
                <p className="mt-1 text-sm text-muted">
                  If {outcomePhrase(favName).replace(/ win$/, "")} win, every order is free. That&rsquo;s the whole bill in one match.
                </p>
              </div>
              <div className="hero-band p-5 sm:p-6">
                <Kicker className="text-on-hero-muted">With Keeper</Kicker>
                <p className="mt-1 text-[38px] font-bold leading-tight tracking-[-0.03em] tabular-nums">{favCost ? naira(favCost) : "—"}</p>
                <p className="mt-1 text-sm text-on-hero-muted">Your most, whatever the score. Paid once, before kickoff.</p>
                <Meter onHero value={1} className="mt-4" />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 bg-fill/40 px-5 py-4 sm:px-6">
              <p className="text-[13px] text-muted">
                Live price from the market for this match. Cheaper ways exist: a draw, or half price instead of free.
              </p>
              {featured && favIdx >= 0 && (
                <ButtonLink href={`/new?event=${encodeURIComponent(featured.eventId)}&o=${favIdx}`} size="sm">
                  Price this promo <ArrowRight className="size-4" />
                </ButtonLink>
              )}
            </div>
          </Card>
        </section>

        {/* ------------------------------------------------------ What cover is */}
        {favCost && payoutNgn && (
          <section aria-labelledby="cover-title" className="mx-auto max-w-3xl">
            <Kicker>What &ldquo;cover&rdquo; means</Kicker>
            <h2 id="cover-title" className="mt-2 text-[32px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[40px]">
              You pay {naira(favCost)} up front. Whatever happens, that&rsquo;s the most you lose.
            </h2>
            <p className="mt-4 max-w-2xl leading-relaxed text-muted">
              Cover is a promise you pay for now: if {favTeam} win, the market pays you {naira(payoutNgn)}. If they lose, it keeps
              what you paid, and you owe your customers nothing. Either way, you&rsquo;re out the cover price, never {naira(cap)}.
            </p>

            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {[
                {
                  title: `If ${favTeam} win`,
                  tone: "brand" as const,
                  rows: [
                    ["You refund 100 orders", `−${naira(cap)}`],
                    ["The cover pays you", `+${naira(payoutNgn)}`],
                    ["You paid for the cover", `−${naira(favCost)}`],
                  ],
                  note: "The payout covers the refunds.",
                },
                {
                  title: `If ${favTeam} don’t win`,
                  tone: "default" as const,
                  rows: [
                    ["You refund nobody", naira(0)],
                    ["The cover pays nothing", naira(0)],
                    ["You paid for the cover", `−${naira(favCost)}`],
                  ],
                  note: "No refunds are owed. You still had a packed shop.",
                },
              ].map((c) => (
                <Card key={c.title} tone={c.tone} className="flex flex-col">
                  <p className={c.tone === "brand" ? "font-bold text-brand-ink" : "font-bold"}>{c.title}</p>
                  <dl className="mt-3 divide-y divide-line text-sm">
                    {c.rows.map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-3 py-2">
                        <dt className="text-muted">{k}</dt>
                        <dd className="font-semibold tabular-nums">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-auto flex items-baseline justify-between gap-3 border-t-2 border-ink pt-3">
                    <span className="font-bold">Your cost</span>
                    <span className="text-xl font-bold tabular-nums">about {naira(favCost)}</span>
                  </div>
                  <p className="mt-2 text-[13px] text-muted">{c.note}</p>
                </Card>
              ))}
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Card className="bg-fill/40">
                <p className="font-semibold">Why does it cost {nairaShort(favCost)}?</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  The market gives {favTeam} a {favChance}% chance, so covering a {naira(cap)} bill costs about {favChance}% of it, plus a
                  small fee. The favourite costs far more: at 60%, cover is about 60% of the bill, so a plain discount is cheaper.
                </p>
              </Card>
              <Card className="bg-fill/40">
                <p className="font-semibold">Is it worth it?</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {advice ? `${advice.line} ` : ""}
                  Cover doesn&rsquo;t make a promo cheaper; it makes the cost certain. Keeper tells you when a promo isn&rsquo;t worth
                  covering.
                </p>
              </Card>
            </div>
          </section>
        )}

        {/* ------------------------------------------------------ How it works */}
        <section id="how" aria-labelledby="how-title" className="scroll-mt-8">
          <div className="max-w-xl">
            <Kicker>How it works</Kicker>
            <h2 id="how-title" className="mt-2 text-[32px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[40px]">
              From pricing to payout, in five steps.
            </h2>
          </div>
          <p className="mt-3 max-w-xl text-muted">
            First you price the promo (two minutes, nothing bought). Then your promo page walks you through the rest, one step at a
            time, and shows where you are.
          </p>
          <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { icon: CalendarCheck, t: "Price it", d: "Pick the match and what makes orders free. See your worst case in naira, and cheaper options." },
              { icon: Wallet, t: "Cover it", d: "Buy cover from your own wallet. You see the exact price before you approve." },
              { icon: QrCode, t: "Show customers", d: "Save a public receipt and print a poster with a QR code they can scan." },
              { icon: ClipboardList, t: "Take orders", d: "Log each order on the promo. It closes 30 minutes before kickoff." },
              { icon: ShieldCheck, t: "Settle up", d: "If it's a win, claim the payout and get your refund list. If not, nobody's owed." },
            ].map((s, i) => (
              <li key={s.t}>
                <Card className="h-full">
                  <span className="flex items-center justify-between">
                    <s.icon aria-hidden className="size-6 text-ink" strokeWidth={1.75} />
                    <span className="text-[13px] font-bold tabular-nums text-muted">0{i + 1}</span>
                  </span>
                  <p className="mt-6 text-lg font-bold tracking-tight">{s.t}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{s.d}</p>
                </Card>
              </li>
            ))}
          </ol>
        </section>

        {/* ------------------------------------------------------ Customers */}
        <section aria-labelledby="trust-title" className="grid items-center gap-8 lg:grid-cols-2">
          <div>
            <Kicker>For your customers</Kicker>
            <h2 id="trust-title" className="mt-2 text-[32px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[40px]">
              A promo they can check for themselves.
            </h2>
            <p className="mt-4 max-w-md leading-relaxed text-muted">
              Your poster carries a QR code. Customers scan it and see the promo&rsquo;s terms and the cover behind them: no app, no
              wallet, no crypto. You pay refunds the way you always do.
            </p>
            <ul className="mt-5 space-y-2 text-sm">
              {["Terms saved publicly on Solana, signed by your wallet", "Customer names and numbers never leave your phone", "Live score on the check page during the match"].map((t) => (
                <li key={t} className="flex gap-2.5">
                  <BadgeCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-ink" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          {/* A miniature of the real A4 poster. */}
          <div className="mx-auto w-full max-w-sm rotate-[-1.5deg] overflow-hidden rounded-[22px] bg-[#E8DCC4] text-[#1F3D2B] shadow-[0_30px_80px_-30px_rgb(22_46_32/0.6)]">
            <div className="hero-band px-6 pb-6 pt-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-on-hero-muted">Mama Tee&rsquo;s, Yaba</p>
              <p className="mt-3 text-[34px] font-semibold leading-[0.98] tracking-[-0.03em]">
                Free if
                <br />
                {outcomePhrase(favName)}
              </p>
            </div>
            <div className="flex items-center gap-4 px-6 py-5">
              <div aria-hidden className="grid size-20 shrink-0 grid-cols-5 gap-0.5 rounded-lg bg-white p-1.5">
                {Array.from({ length: 25 }, (_, i) => (
                  <span key={i} className={(i * 7 + 3) % 3 === 0 || [0, 4, 20].includes(i) ? "bg-[#1F3D2B]" : ""} />
                ))}
              </div>
              <div>
                <p className="inline-flex rounded-full bg-[#8B5CF6] px-3 py-1 text-[13px] font-bold text-white">✓ This promo is covered</p>
                <p className="mt-2 text-[13px] leading-snug">Scan to check the shop holds the cover.</p>
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------ Matches */}
        {upcoming.length > 0 && (
          <section aria-labelledby="matches-title">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <Kicker>Coming up</Kicker>
                <h2 id="matches-title" className="mt-2 text-[32px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[40px]">
                  Pick a match to price.
                </h2>
              </div>
              <ButtonLink href="/new" variant="secondary">
                All matches <ArrowRight className="size-4" />
              </ButtonLink>
            </div>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {upcoming.map((m) => {
                const s = sides(m);
                const c = sideChances(m);
                const fav = Math.max(c.home, c.away);
                const cheap = m.outcomes
                  .map((o) => ({ label: o.label, ngn: coverNgn(o.buyYes, rate) }))
                  .filter((o): o is { label: string; ngn: number } => o.ngn !== null)
                  .sort((a, b) => a.ngn - b.ngn)[0];
                return (
                  <li key={m.eventId}>
                    <Link
                      href={`/new?event=${encodeURIComponent(m.eventId)}`}
                      className="flex h-full flex-col rounded-card border border-line bg-card p-4 transition hover:border-muted/50 hover:shadow-[0_12px_30px_-18px_rgb(22_46_32/0.45)]"
                    >
                      <p className="flex items-center justify-between gap-2 text-[12px] font-semibold text-muted">
                        <span>{leagueName(m)}</span>
                        <span>{kickoffLabel(m.kickoff)}</span>
                      </p>
                      <div className="mt-3 mb-4 space-y-2">
                        {[
                          { t: s.home, p: c.home },
                          { t: s.away, p: c.away },
                        ].map(({ t, p }) => (
                          <p key={t.name} className="flex items-center gap-2.5 font-semibold">
                            <Crest logo={t.logo} name={t.name} size={26} />
                            <span className="flex-1 truncate">{t.name}</span>
                            <span className={p === fav ? "tabular-nums" : "tabular-nums font-medium text-muted"}>{p}%</span>
                          </p>
                        ))}
                        {c.draw !== null && (
                          <p className="flex items-center gap-2.5 text-[13px] text-muted">
                            <span aria-hidden className="w-[26px]" />
                            <span className="flex-1">Draw</span>
                            <span className="tabular-nums">{c.draw}%</span>
                          </p>
                        )}
                      </div>
                      {cheap && (
                        <p className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3 text-[13px]">
                          <span className="truncate text-muted">Cheapest: free if {outcomePhrase(outcomeName(m, cheap.label))}</span>
                          <span className="shrink-0 font-bold">{nairaShort(cheap.ngn)}</span>
                        </p>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-xs text-muted">
              Chances from live market prices. Cover for {count(EXAMPLE.maxOrders)} orders × {naira(EXAMPLE.refundPerOrderNgn)} at ₦{count(rate)} per $1.
            </p>
          </section>
        )}

        {/* ------------------------------------------------------ FAQ */}
        <section id="faq" aria-labelledby="faq-title" className="mx-auto max-w-3xl scroll-mt-8">
          <Kicker>Questions</Kicker>
          <h2 id="faq-title" className="mt-2 text-[32px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[40px]">
            What shop owners ask.
          </h2>
          <div className="mt-8 divide-y divide-line rounded-card border border-line bg-card">
            {[
              {
                q: "Why is this cover, not a gamble?",
                a: "Your promo already carries the risk. Keeper only buys what your promo can cost you, never more, and only for a promo you've set up. It's a hedge: you pay a fixed amount now so a bad result can't hurt you. It isn't insurance, and it can't pay out more than your promo costs.",
              },
              {
                q: "Do my customers need crypto?",
                a: "No. Customers just buy as usual and get refunded the usual way, by transfer or cash. Only your wallet is involved.",
              },
              {
                q: "What do I need?",
                a: "A Solana wallet like Phantom or Solflare, with USDC for the cover and a little SOL for network fees.",
              },
              {
                q: "Where does the price come from?",
                a: "Live prediction markets on Jupiter, with Polymarket prices, settled in USDC on Solana. You see the exact price before you approve anything.",
              },
              {
                q: "What if the match is cancelled?",
                a: "The promo follows the market's rules: full time is 90 minutes plus stoppage, no extra time or penalties. If the match is cancelled, the promo is void and the market refunds your cover.",
              },
              {
                q: "Who pays the refunds?",
                a: "You do, the way you usually pay customers. If the result goes against you, the cover pays out to your wallet to fund them. Keeper never holds your money.",
              },
            ].map((f) => (
              <details key={f.q} className="group px-5 py-4 sm:px-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden className="text-xl text-muted transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* ------------------------------------------------------ Final CTA */}
        <section className="hero-band overflow-hidden rounded-[28px] px-6 py-12 text-center sm:py-16">
          <h2 className="mx-auto max-w-xl text-[32px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[44px]">
            Run the promo. Know the bill before kickoff.
          </h2>
          <p className="mx-auto mt-3 max-w-md text-[15px] text-on-hero-muted">Two minutes to price it. Nothing is bought until you approve it.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/new" variant="sand" size="lg">
              Price my promo <ArrowRight className="size-4" />
            </ButtonLink>
            <ButtonLink href="/new?demo=1" variant="on-hero" size="lg">
              Try the demo
            </ButtonLink>
          </div>
        </section>
      </div>

      <footer className="border-t border-line px-5 py-8 text-center text-xs leading-relaxed text-muted">
        Keeper is non-custodial: your wallet signs everything. Match details from ESPN; prices from Jupiter. Not financial
        advice. Promotions involving chance may need a permit where you trade.
      </footer>
    </main>
  );
}
