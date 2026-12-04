import { notFound } from "next/navigation";
import { readReceipt } from "@/lib/receipt";
import { RULES_TEXT } from "@/lib/promo";

// Public promo receipt: no wallet, phone-first. The id is the memo signature.
export const preferredRegion = "fra1";
export const revalidate = 60;
export const metadata = { title: "Promo receipt · Promo Cover" };

const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
const short = (s: string) => `${s.slice(0, 4)}…${s.slice(-4)}`;

function kickoffLabel(unix: number) {
  return new Date(unix * 1000).toLocaleString("en-GB", {
    weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos",
  }) + " WAT";
}

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const view = await readReceipt(id, process.env.JUP_API_KEY).catch(() => ({ kind: "confirming" as const }));
  if (view.kind === "not-found") notFound();

  if (view.kind === "confirming") {
    return (
      <main className="mx-auto max-w-md px-4 py-10">
        <p className="text-sm font-medium text-[var(--accent)]">Promo Cover</p>
        <h1 className="mt-2 text-xl font-semibold">Still confirming</h1>
        <p className="mt-2 text-[var(--muted)]">This receipt was just written to Solana. Refresh in a minute.</p>
      </main>
    );
  }

  const { terms, cover, market, signer } = view;
  const status = !market
    ? "Market status unavailable right now"
    : market.status === "cancelled"
      ? "Match cancelled: the promo is void, no refunds"
      : market.result === "yes"
        ? "It happened: the cover paid out, refunds are due"
        : market.result === "no"
          ? "It didn't happen: no refunds due"
          : Date.now() < terms.k * 1000
            ? `Kickoff ${kickoffLabel(terms.k)}`
            : "Match under way or awaiting the result";

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <p className="text-sm font-medium text-[var(--accent)]">Promo Cover</p>

      {cover.state === "covered" && (
        <h1 className="mt-2 text-2xl font-semibold">
          {cover.coverage.full ? "✔ This promo is covered" : `Covered up to ${naira(cover.coverage.coveredNgn)}`}
        </h1>
      )}
      {cover.state === "not-covered-yet" && <h1 className="mt-2 text-2xl font-semibold">Not covered yet</h1>}
      {cover.state === "unavailable" && <h1 className="mt-2 text-2xl font-semibold">Promo receipt</h1>}
      {cover.state === "mismatch" && (
        <p className="mt-2 rounded-md border border-red-500 px-3 py-2 font-semibold text-red-600">
          Receipt doesn&rsquo;t match its cover. {cover.reason}
        </p>
      )}

      <section className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--card)] p-5 text-sm">
        {market && <p className="font-medium">{market.title}</p>}
        <p className="mt-1">Refund {naira(terms.r)} per order, up to {terms.n.toLocaleString("en-NG")} orders.</p>
        {cover.state === "covered" && (
          <p className="mt-1">
            Cover: {cover.coverage.contracts.toFixed(2)} contracts pay ${cover.coverage.payoutUsd.toFixed(2)} (about{" "}
            {naira(cover.coverage.coveredNgn)}) if it happens, against refunds of up to {naira(cover.coverage.capNgn)}.
          </p>
        )}
        {cover.state === "not-covered-yet" && <p className="mt-1">The shop hasn&rsquo;t bought cover for this promo yet.</p>}
        {cover.state === "unavailable" && <p className="mt-1">Cover status is unavailable right now. The links below still work.</p>}
        <p className="mt-3 font-medium">{status}</p>
        <p className="mt-3 text-xs text-[var(--muted)]">{RULES_TEXT}</p>
      </section>

      <p className="mt-4 text-sm">
        Receipt code <code>{terms.h}</code> · match it to the poster.
      </p>
      <ul className="mt-2 space-y-1 text-sm">
        <li><a className="underline" href={`https://solscan.io/tx/${id}`} target="_blank" rel="noreferrer">Terms on Solana ↗</a></li>
        <li><a className="underline" href={`https://solscan.io/account/${terms.p}`} target="_blank" rel="noreferrer">Cover position ↗</a></li>
        <li className="text-[var(--muted)]">Signed by the shop&rsquo;s wallet {short(signer)}</li>
      </ul>
      <p className="mt-6 text-xs text-[var(--muted)]">
        Promo Cover doesn&rsquo;t pay refunds. The shop does, the way it usually pays. Not financial advice.
      </p>
    </main>
  );
}
