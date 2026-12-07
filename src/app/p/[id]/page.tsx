import { notFound } from "next/navigation";
import { CircleCheck, CircleAlert, Clock } from "lucide-react";
import { readReceipt } from "@/lib/receipt";
import { gameFor, sameTeam, teamsFromRules, type Game } from "@/lib/espn";
import { RULES_TEXT } from "@/lib/promo";
import { decodeDemoReceipt, type DemoReceipt } from "@/lib/demo";
import { clean, count, kickoffLabel, naira, short, usd } from "@/lib/format";
import { Badge, Card, Crest, ExternalLink, Kicker, Logo, Meter, Rows } from "@/components/ui";

// Public promo receipt: no wallet, phone-first. The id is the memo signature.
export const preferredRegion = "fra1";
export const revalidate = 60;
export const metadata = { title: "Promo receipt · Promo Cover" };

function Shell({ children, band }: { children: React.ReactNode; band: React.ReactNode }) {
  return (
    <>
      <header className="hero-band px-5 pb-16 pt-5">
        <div className="mx-auto max-w-md">
          <Logo />
          <div className="mt-8">{band}</div>
        </div>
      </header>
      <main className="mx-auto -mt-8 max-w-md space-y-4 px-4 pb-16">{children}</main>
    </>
  );
}

export default async function ReceiptPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { id } = await params;
  if (id === "demo") {
    const demo = decodeDemoReceipt((await searchParams).t);
    if (!demo) notFound();
    return <DemoReceiptPage d={demo} />;
  }
  const view = await readReceipt(id, process.env.JUP_API_KEY).catch(() => ({ kind: "confirming" as const }));
  if (view.kind === "not-found") notFound();

  if (view.kind === "confirming") {
    return (
      <Shell
        band={
          <>
            <Clock aria-hidden className="size-10 text-on-hero-muted" strokeWidth={1.75} />
            <h1 className="mt-3 text-[34px] font-semibold leading-tight tracking-[-0.03em]">Still confirming</h1>
          </>
        }
      >
        <Card>
          <p className="text-sm">This receipt was just written to Solana. Refresh in a minute.</p>
        </Card>
      </Shell>
    );
  }

  const { terms, cover, market, signer } = view;
  // Teams, crests and live score from ESPN. Display only.
  const names = teamsFromRules(market?.rulesPrimary ?? "");
  const game: Game | null = names.length ? await gameFor(terms.k * 1000, names).catch(() => null) : null;
  const outcome = !market
    ? null
    : market.title === "Draw"
      ? "it’s a draw"
      : `${game ? (sameTeam(market.title, game.home.fullName) ? game.home.name : sameTeam(market.title, game.away.fullName) ? game.away.name : clean(market.title)) : clean(market.title)} win`;
  const before = !market || (market.status !== "cancelled" && market.result === null && Date.now() < terms.k * 1000);
  const status = !market
    ? "Match status unavailable right now"
    : market.status === "cancelled"
      ? "Match cancelled: the promo is void, no refunds"
      : market.result === "yes"
        ? "It happened: the cover paid out, refunds are due"
        : market.result === "no"
          ? "It didn’t happen: no refunds due"
          : before
            ? `Kickoff ${kickoffLabel(terms.k * 1000)}`
            : "Match under way or awaiting the result";

  const full = cover.state === "covered" && cover.coverage.full;
  const band =
    cover.state === "mismatch" ? (
      <>
        <CircleAlert aria-hidden className="size-11 text-[#ff8a7a]" strokeWidth={1.75} />
        <h1 className="mt-3 text-[34px] font-semibold leading-tight tracking-[-0.03em]">Receipt doesn&rsquo;t match its cover</h1>
        <p className="mt-2 text-sm text-on-hero-muted">{cover.reason}</p>
      </>
    ) : cover.state === "covered" ? (
      <>
        <CircleCheck aria-hidden className="size-11 text-sand" strokeWidth={1.75} />
        <h1 className="mt-3 text-[38px] font-semibold leading-[1.02] tracking-[-0.03em]">
          {full ? "This promo is covered" : `Covered up to ${naira(cover.coverage.coveredNgn)}`}
        </h1>
        <Meter onHero className="mt-5" value={cover.coverage.capNgn ? cover.coverage.coveredNgn / cover.coverage.capNgn : 0} />
        <p className="mt-2 text-sm text-on-hero-muted">
          {naira(cover.coverage.coveredNgn)} of {naira(cover.coverage.capNgn)} in refunds
        </p>
      </>
    ) : cover.state === "not-covered-yet" ? (
      <>
        <Clock aria-hidden className="size-10 text-on-hero-muted" strokeWidth={1.75} />
        <h1 className="mt-3 text-[34px] font-semibold leading-tight tracking-[-0.03em]">Not covered yet</h1>
        <p className="mt-2 text-sm text-on-hero-muted">The shop hasn&rsquo;t bought cover for this promo yet.</p>
      </>
    ) : (
      <>
        <h1 className="text-[34px] font-semibold leading-tight tracking-[-0.03em]">Promo receipt</h1>
        <p className="mt-2 text-sm text-on-hero-muted">Cover status is unavailable right now. The links below still work.</p>
      </>
    );

  return (
    <Shell band={band}>
      <Card>
        <Kicker>The promo</Kicker>
        {outcome && <p className="mt-1 text-xl font-bold tracking-tight">Free if {outcome}</p>}
        {game ? (
          <div className="mt-3 flex items-center gap-2.5 text-[15px] font-semibold">
            <Crest logo={game.home.logo} name={game.home.name} size={28} />
            <span className="truncate">{game.home.name}</span>
            {game.state !== "pre" ? (
              <span className="rounded-lg bg-primary px-2 py-0.5 font-bold tabular-nums text-on-primary">
                {game.home.score ?? 0}–{game.away.score ?? 0}
              </span>
            ) : (
              <span className="text-muted">v</span>
            )}
            <span className="truncate">{game.away.name}</span>
            <Crest logo={game.away.logo} name={game.away.name} size={28} />
          </div>
        ) : (
          names.length === 2 && <p className="mt-1 text-sm text-muted">{clean(names[0])} v {clean(names[1])}</p>
        )}
        {game && <p className="mt-1.5 text-[13px] text-muted">{game.state === "in" ? `Live ${game.clock ?? ""}` : game.state === "post" ? game.detail : kickoffLabel(terms.k * 1000)}{game.venue ? ` · ${game.venue}` : ""}</p>}
        <p className="mt-3 text-sm">
          {terms.y ? "Voucher" : "Refund"} up to {naira(terms.r)} per order, for up to {count(terms.n)} orders{terms.q ? `. Orders from ${naira(terms.q)} qualify` : ""}.
          {terms.y ? ` Winners get a voucher for their next visit, valid ${terms.y.slice(1)} days.` : ""}
        </p>
        <div className="mt-4">
          <Badge tone={before ? "neutral" : market?.result === "yes" ? "covered" : "neutral"}>{status}</Badge>
        </div>
        {cover.state === "covered" && (
          <p className="mt-4 text-sm text-muted">
            If it happens, the cover pays {usd(cover.coverage.payoutUsd)} (about {naira(cover.coverage.coveredNgn)}) to the shop for refunds.
          </p>
        )}
      </Card>

      <Card>
        <Kicker>Check it yourself</Kicker>
        <Rows
          className="mt-1"
          rows={[
            ["Receipt code", <span key="h" className="font-mono">{terms.h}</span>],
            ["Promo terms", <ExternalLink key="t" href={`https://solscan.io/tx/${id}`}>On Solana</ExternalLink>],
            ["Cover", <ExternalLink key="c" href={`https://solscan.io/account/${terms.p}`}>Position</ExternalLink>],
            ["Signed by shop wallet", <span key="s" className="font-mono">{short(signer)}</span>],
          ]}
        />
        <p className="mt-3 text-[13px] text-muted">Match the receipt code with the one on the shop&rsquo;s poster.</p>
      </Card>

      <p className="px-1 text-xs leading-relaxed text-muted">
        {RULES_TEXT} Promo Cover doesn&rsquo;t pay refunds. The shop does, the way it usually pays. Not financial advice.
      </p>
    </Shell>
  );
}

/**
 * A demo promo's check page. Its terms come from the link, nothing is on
 * Solana, and the page says so. The match and live score are real (ESPN).
 */
async function DemoReceiptPage({ d }: { d: DemoReceipt }) {
  const game: Game | null = await gameFor(d.k * 1000, [d.h, d.a]).catch(() => null);
  const capNgn = d.r * d.n;
  const coveredNgn = Math.round(d.c * d.x);
  const full = coveredNgn >= capNgn;
  return (
    <Shell
      band={
        <>
          <Badge tone="on-hero">Demo · no money moves</Badge>
          <CircleCheck aria-hidden className="mt-4 size-11 text-sand" strokeWidth={1.75} />
          <h1 className="mt-3 text-[38px] font-semibold leading-[1.02] tracking-[-0.03em]">
            {full ? "This promo is covered" : `Covered up to ${naira(coveredNgn)}`}
          </h1>
          <Meter onHero className="mt-5" value={capNgn ? Math.min(1, coveredNgn / capNgn) : 0} />
          <p className="mt-2 text-sm text-on-hero-muted">
            {naira(Math.min(coveredNgn, capNgn))} of {naira(capNgn)} in refunds
          </p>
        </>
      }
    >
      <Card>
        <Kicker>The promo</Kicker>
        <p className="mt-1 text-xl font-bold tracking-tight">Free if {d.o}</p>
        <p className="mt-0.5 text-sm text-muted">at {d.s}</p>
        {game ? (
          <div className="mt-3 flex items-center gap-2.5 text-[15px] font-semibold">
            <Crest logo={game.home.logo} name={game.home.name} size={28} />
            <span className="truncate">{game.home.name}</span>
            {game.state !== "pre" ? (
              <span className="rounded-lg bg-primary px-2 py-0.5 font-bold tabular-nums text-on-primary">
                {game.home.score ?? 0}–{game.away.score ?? 0}
              </span>
            ) : (
              <span className="text-muted">v</span>
            )}
            <span className="truncate">{game.away.name}</span>
            <Crest logo={game.away.logo} name={game.away.name} size={28} />
          </div>
        ) : (
          <p className="mt-1 text-sm text-muted">
            {clean(d.h)} v {clean(d.a)}
          </p>
        )}
        <p className="mt-1.5 text-[13px] text-muted">
          {game?.state === "in" ? `Live ${game.clock ?? ""}` : game?.state === "post" ? game.detail : kickoffLabel(d.k * 1000)}
          {game?.venue ? ` · ${game.venue}` : ""}
        </p>
        <p className="mt-3 text-sm">
          {d.y ? "Voucher" : "Refund"} up to {naira(d.r)} per order, for up to {count(d.n)} orders{d.q ? `. Orders from ${naira(d.q)} qualify` : ""}.
          {d.y ? ` Winners get a voucher for their next visit, valid ${d.y} days.` : ""}
        </p>
        <p className="mt-4 text-sm text-muted">
          If it happens, the cover pays {usd(d.c)} (about {naira(coveredNgn)}) to the shop for refunds.
        </p>
      </Card>

      <Card tone="warn">
        <Kicker>This is a demo</Kicker>
        <p className="mt-1 text-sm leading-relaxed">
          Nothing here is on Solana. On a real promo this page reads the receipt from Solana and checks it against the shop&rsquo;s cover
          on Jupiter, with links to both.
        </p>
        <Rows className="mt-2" rows={[["Receipt code", <span key="h" className="font-mono">{d.hash}</span>]]} />
      </Card>

      <p className="px-1 text-xs leading-relaxed text-muted">
        {RULES_TEXT} Promo Cover doesn&rsquo;t pay refunds. The shop does, the way it usually pays. Not financial advice.
      </p>
    </Shell>
  );
}
