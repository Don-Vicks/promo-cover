import { headers } from "next/headers";
import { listMatches } from "@/lib/jupiter";
import { ngnPerUsd } from "@/lib/fx";
import { chooseMatches, toOption, type Snapshot } from "@/lib/matches";
import { buyingBlocked, BLOCKED_MESSAGE } from "@/lib/region";
import snapshot from "@/lib/snapshot.json";
import PromoBuilder from "@/components/PromoBuilder";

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
  const { matches, snapshotAt } = chooseMatches(live, snapshot as Snapshot);
  const blocked = buyingBlocked(await headers());

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <p className="text-sm font-medium text-[var(--accent)]">Promo Cover</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">Run a match-day promo. Know your worst case before kickoff.</h1>
      <p className="mt-3 text-[var(--muted)]">
        &ldquo;Free if Arsenal win&rdquo; brings people in, but if Arsenal win you pay for every order. Promo Cover
        buys the result on a live prediction market, so a win pays for the refunds. The most you can lose is
        the cover price, fixed before the match.
      </p>
      {snapshotAt && (
        <p className="mt-6 rounded-md border border-[var(--warn)] px-3 py-2 text-sm text-[var(--warn)]">
          Live prices are unavailable right now. Showing a snapshot from{" "}
          {new Date(snapshotAt).toLocaleString("en-GB", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" })} WAT.
          Buying is off until live prices return.
        </p>
      )}
      <PromoBuilder
        matches={matches}
        defaultRate={rate}
        buyDisabledReason={snapshotAt ? "Buying is off while prices are from a snapshot." : blocked ? BLOCKED_MESSAGE : null}
      />
    </main>
  );
}
