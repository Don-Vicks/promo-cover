import { listMatches } from "@/lib/jupiter";
import { ngnPerUsd } from "@/lib/fx";
import PromoBuilder, { type MatchOption } from "@/components/PromoBuilder";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [matches, rate] = await Promise.all([
    listMatches(process.env.JUP_API_KEY).catch(() => []),
    ngnPerUsd(),
  ]);
  const options: MatchOption[] = matches.slice(0, 40).map((m) => ({
    eventId: m.eventId,
    title: m.title,
    league: m.league,
    kickoff: m.kickoff.toISOString(),
    outcomes: [
      { label: `${m.home.team} win`, marketId: m.home.market.marketId, buyYes: m.home.market.pricing.buyYesPriceUsd },
      ...(m.draw ? [{ label: "Draw", marketId: m.draw.marketId, buyYes: m.draw.pricing.buyYesPriceUsd }] : []),
      { label: `${m.away.team} win`, marketId: m.away.market.marketId, buyYes: m.away.market.pricing.buyYesPriceUsd },
    ],
  }));

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <p className="text-sm font-medium text-[var(--accent)]">Promo Cover</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">Run a match-day promo. Know your worst case before kickoff.</h1>
      <p className="mt-3 text-[var(--muted)]">
        &ldquo;Free if Arsenal win&rdquo; brings people in, but if Arsenal win you pay for every order. Promo Cover
        buys the result on a live prediction market, so a win pays for the refunds. The most you can lose is
        the cover price, fixed before the match.
      </p>
      <PromoBuilder matches={options} defaultRate={rate} />
    </main>
  );
}
