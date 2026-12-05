import { headers } from "next/headers";
import { listMatches } from "@/lib/jupiter";
import { ngnPerUsd } from "@/lib/fx";
import { attachGames, chooseMatches, toOption, type Snapshot } from "@/lib/matches";
import { gamesFor } from "@/lib/espn";
import { buyingBlocked, BLOCKED_MESSAGE } from "@/lib/region";
import snapshot from "@/lib/snapshot.json";
import PromoBuilder from "@/components/PromoBuilder";
import { Logo, Notice } from "@/components/ui";

export const dynamic = "force-dynamic";
// Jupiter refuses US IPs, and Vercel's default region is in the US.
export const preferredRegion = "fra1";

export default async function Home() {
  const [live, rate] = await Promise.all([
    listMatches(process.env.JUP_API_KEY)
      .then((ms) => ms.slice(0, 40).map(toOption))
      .catch((e) => {
        console.error("[matches]", e instanceof Error ? e.message : e);
        return null;
      }),
    ngnPerUsd(),
  ]);
  const chosen = chooseMatches(live, snapshot as Snapshot);
  const { snapshotAt } = chosen;
  // Crests, short names and form from ESPN. Display only; any failure leaves plain matches.
  const matches = await gamesFor(chosen.matches)
    .then((games) => attachGames(chosen.matches, games))
    .catch(() => chosen.matches);
  const blocked = buyingBlocked(await headers());

  return (
    <main>
      <section className="hero-band hero-fog pb-24 sm:pb-36">
        <div className="mx-auto max-w-5xl px-5 pt-5">
          <nav className="flex items-center justify-between">
            <Logo />
            <a href="#start" className="rounded-full border border-hero-line px-3.5 py-1.5 text-[13px] font-medium text-on-hero hover:bg-sand/10">
              Price my promo
            </a>
          </nav>
          <ul className="mx-auto mt-10 hidden max-w-xl justify-center gap-6 text-[13px] text-on-hero-muted sm:flex">
            <li>→ Live match prices</li>
            <li>→ Paid from your own wallet</li>
            <li>→ Receipt customers can check</li>
          </ul>
          <h1 className="mx-auto mt-7 max-w-3xl text-center text-[36px] font-semibold leading-[1.04] tracking-[-0.03em] min-[400px]:text-[40px] sm:mt-6 sm:text-[68px]">
            Free if Arsenal win.
            <br />
            Your worst case,{" "}
            <span className="bg-[linear-gradient(transparent_62%,rgb(139_92_246/0.6)_62%)] px-[0.04em]">fixed</span>.
          </h1>
          <p className="mx-auto mt-4 max-w-md text-center text-[14px] leading-relaxed text-on-hero-muted sm:text-base">
            Run a match-day promo and know the most it can cost you before kickoff. If the result goes against you, the
            cover pays the refunds.
          </p>
        </div>
      </section>

      <section id="start" className="relative z-10 -mt-16 scroll-mt-6 px-4 pb-16 sm:-mt-20">
        {snapshotAt && (
          <Notice title="Live prices are unavailable right now" className="mx-auto mb-4 max-w-xl">
            Showing prices from{" "}
            {new Date(snapshotAt).toLocaleString("en-GB", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" })} WAT.
            Buying is off until live prices return.
          </Notice>
        )}
        <div className="mx-auto max-w-xl rounded-[28px] bg-page px-4 pt-6 sm:px-7 sm:pb-7 sm:shadow-[0_30px_80px_-40px_rgb(22_46_32/0.5)]">
          <PromoBuilder
            matches={matches}
            defaultRate={rate}
            buyDisabledReason={snapshotAt ? "Buying is off while prices are from a snapshot." : blocked ? BLOCKED_MESSAGE : null}
          />
        </div>
      </section>

      <footer className="border-t border-line px-5 py-8 text-center text-xs text-muted">
        Promo Cover is non-custodial: your wallet signs everything. Not financial advice.
      </footer>
    </main>
  );
}
