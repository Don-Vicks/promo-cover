import Link from "next/link";
import { headers } from "next/headers";
import { buyingBlocked, BLOCKED_MESSAGE } from "@/lib/region";
import { loadMatches } from "@/lib/load";
import PromoBuilder from "@/components/PromoBuilder";
import { HeroBand, Logo, Notice } from "@/components/ui";

export const dynamic = "force-dynamic";
// Jupiter refuses US IPs, and Vercel's default region is in the US.
export const preferredRegion = "fra1";
export const metadata = { title: "Price my promo · Keeper" };

export default async function NewPromo({ searchParams }: { searchParams: Promise<{ event?: string; o?: string; demo?: string }> }) {
  const [{ matches, snapshotAt, rate }, sp] = await Promise.all([loadMatches(), searchParams]);
  const blocked = buyingBlocked(await headers());
  const idx = sp.o !== undefined && /^[0-2]$/.test(sp.o) ? Number(sp.o) : null;
  const initial = sp.event ? { eventId: sp.event, idx } : null;
  const demo = sp.demo === "1";

  return (
    <main>
      <HeroBand className="px-5 pb-20 pt-5">
        <div className="mx-auto max-w-xl">
          <nav className="flex items-center justify-between">
            <Logo />
            <Link href="/#how" className="text-[13px] font-medium text-on-hero-muted hover:text-on-hero">
              How it works
            </Link>
          </nav>
          <h1 className="mt-8 text-[32px] font-semibold leading-[1.05] tracking-[-0.03em]">{demo ? "Try the demo" : "Price your promo"}</h1>
          <p className="mt-2 text-[14px] text-on-hero-muted">
            {demo
              ? (snapshotAt ? "Saved prices, nothing real." : "Live prices, nothing real.") + " No wallet needed: buying cover, the receipt and the match result are simulated, so you can see every step."
              : "Two steps, and nothing is bought yet. Then your promo page takes you through cover, receipt, poster and orders."}
          </p>
        </div>
      </HeroBand>

      <section className="relative z-10 -mt-12 px-4 pb-16">
        <div className="mx-auto max-w-xl">
          {snapshotAt && (
            <Notice title="Live prices are unavailable right now" className="mb-4">
              Showing prices from{" "}
              {new Date(snapshotAt).toLocaleString("en-GB", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" })} WAT.
              {demo ? " The demo uses them until live prices return." : " Buying is off until live prices return."}
            </Notice>
          )}
          <div className="rounded-[28px] bg-page px-4 pt-6 sm:px-7 sm:pb-7 sm:shadow-[0_30px_80px_-40px_rgb(22_46_32/0.5)]">
            <PromoBuilder
              matches={matches}
              defaultRate={rate}
              initial={initial}
              demo={demo}
              buyDisabledReason={snapshotAt ? "Buying is off while prices are from a snapshot." : blocked ? BLOCKED_MESSAGE : null}
            />
          </div>
        </div>
      </section>
    </main>
  );
}
