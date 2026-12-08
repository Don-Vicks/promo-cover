import { notFound } from "next/navigation";
import { CircleCheck, CircleAlert, Clock } from "lucide-react";
import { readReceipt } from "@/lib/receipt";
import { REASON_TEXT } from "@/lib/verdict";
import { gameFor, sameTeam, teamsFromRules, type Game } from "@/lib/espn";
import { RULES_TEXT } from "@/lib/promo";
import { decodeDemoReceipt, type DemoReceipt } from "@/lib/demo";
import { clean, count, kickoffLabel, naira, short, usd } from "@/lib/format";
import { Badge, Card, Crest, ExternalLink, Kicker, Logo, Meter, Rows } from "@/components/ui";

// Public promo receipt: no wallet, phone-first. The id is the memo signature.
export const preferredRegion = "fra1";
export const revalidate = 60;
export const metadata = { title: "Promo receipt · Keeper" };

function Shell({ children, band, top }: { children: React.ReactNode; band: React.ReactNode; top?: React.ReactNode }) {
  return (
    <>
      {top}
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
  const view = await readReceipt(id, process.env.JUP_API_KEY).catch(() => ({ kind: "unavailable" as const }));
  if (view.kind === "not-found") notFound();

  if (view.kind === "unavailable") {
    return (
      <Shell
        band={
          <>
            <CircleAlert aria-hidden className="size-10 text-on-hero-muted" strokeWidth={1.75} />
            <h1 className="mt-3 text-[34px] font-semibold leading-tight tracking-[-0.03em]">Couldn’t check right now</h1>
          </>
        }
      >
        <Card>
          <p className="text-sm">Solana didn’t answer, so this receipt can’t be checked yet. It isn’t confirmed as covered. Refresh in a minute.</p>
        </Card>
      </Shell>
    );
  }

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

  const { terms, judgement: j, market, signer } = view;
  const v = j.value;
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
        ? j.verdict === "covered" || j.verdict === "partial"
          ? "It happened: the cover paid out, refunds are due"
          : "It happened: refunds are due"
        : market.result === "no"
          ? "It didn’t happen: no refunds due"
          : before
            ? `Kickoff ${kickoffLabel(terms.k * 1000)}`
            : "Match under way or awaiting the result";

  // The verdict comes from judgeReceipt (src/lib/verdict.ts). Only "covered" gets the check mark.
  const others = v?.sharedWith ?? 0;
  const rateNote = v ? `At today’s rate, ${naira(v.rate)} per $1.` : null;
  const amount = v && (
    <>
      <Meter onHero className="mt-5" value={v.capNgn ? v.coveredNgn / v.capNgn : 0} />
      <p className="mt-2 text-sm text-on-hero-muted">
        {naira(Math.min(v.coveredNgn, v.capNgn))} of {naira(v.capNgn)} in refunds. {rateNote}
      </p>
    </>
  );
  const shopLine = (
    <>
      <p className="text-sm text-on-hero-muted">Promo at</p>
      <p className="break-words text-[26px] font-bold leading-tight tracking-[-0.02em]">{terms.s}</p>
    </>
  );
  const verdictBand =
    j.verdict === "covered" && v ? (
      <>
        <CircleCheck aria-hidden className="size-11 text-sand" strokeWidth={1.75} />
        <h1 className="mt-3 text-[38px] font-semibold leading-[1.02] tracking-[-0.03em]">This promo is covered</h1>
        {amount}
        {others > 0 && (
          <p className="mt-2 text-sm text-on-hero-muted">
            This cover also backs {count(others)} other promo{others === 1 ? "" : "s"} from this shop, with enough for all.
          </p>
        )}
      </>
    ) : j.verdict === "partial" && v ? (
      <>
        <CircleAlert aria-hidden className="size-11 text-sand" strokeWidth={1.75} />
        <h1 className="mt-3 text-[34px] font-semibold leading-tight tracking-[-0.03em]">Covered up to {naira(v.coveredNgn)}</h1>
        {amount}
        <p className="mt-2 text-sm text-on-hero-muted">
          {j.reason === "shared-short"
            ? `This cover is shared by ${count(others + 1)} promos from this shop and isn’t enough for all of them. This is this promo’s share.`
            : j.reason === "inflated-rate"
              ? `The shop valued the cover at ${naira(terms.x)} per $1, more than today’s rate.`
              : "The cover is smaller than the promo’s refunds."}
        </p>
      </>
    ) : j.verdict === "mismatch" ? (
      <>
        <CircleAlert aria-hidden className="size-11 text-[#ff8a7a]" strokeWidth={1.75} />
        <h1 className="mt-3 text-[34px] font-semibold leading-tight tracking-[-0.03em]">Receipt doesn&rsquo;t match its cover</h1>
        <p className="mt-2 text-sm text-on-hero-muted">{REASON_TEXT[j.reason]}</p>
      </>
    ) : j.verdict === "not-covered-yet" ? (
      <>
        <Clock aria-hidden className="size-10 text-on-hero-muted" strokeWidth={1.75} />
        <h1 className="mt-3 text-[34px] font-semibold leading-tight tracking-[-0.03em]">Not covered yet</h1>
        <p className="mt-2 text-sm text-on-hero-muted">The shop hasn&rsquo;t bought cover for this promo yet.</p>
      </>
    ) : (
      <>
        <Clock aria-hidden className="size-10 text-on-hero-muted" strokeWidth={1.75} />
        <h1 className="mt-3 text-[34px] font-semibold leading-tight tracking-[-0.03em]">Couldn&rsquo;t confirm the cover</h1>
        <p className="mt-2 text-sm text-on-hero-muted">{REASON_TEXT[j.reason]} Refresh in a minute.</p>
      </>
    );
  const band = (
    <>
      {shopLine}
      <div className="mt-6">{verdictBand}</div>
    </>
  );

  return (
    <Shell band={band}>
      <Card>
        <Kicker>The promo</Kicker>
        {outcome && <p className="mt-1 text-xl font-bold tracking-tight">Free if {outcome}</p>}
        <p className="mt-0.5 text-sm text-muted">at {terms.s}</p>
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
          <Badge tone={!before && market?.result === "yes" && j.verdict === "covered" ? "covered" : "neutral"}>{status}</Badge>
        </div>
        {v && (j.verdict === "covered" || j.verdict === "partial") && (
          <p className="mt-4 text-sm text-muted">
            {others > 0
              ? `If it happens, the cover pays ${usd(v.contracts)} to the shop, shared by ${count(others + 1)} promos. This promo’s share is about ${naira(v.coveredNgn)}.`
              : `If it happens, the cover pays ${usd(v.contracts)} (about ${naira(v.coveredNgn)}) to the shop for refunds.`}
          </p>
        )}
      </Card>

      <Card>
        <Kicker>Check it yourself</Kicker>
        <Rows
          className="mt-1"
          rows={[
            ["Shop", <span key="n" className="font-semibold">{terms.s}</span>],
            [
              "Receipt code",
              <span key="h">
                <span className="font-mono">{terms.h}</span>{" "}
                <span className={j.hashOk ? "text-muted" : "font-semibold text-danger"}>{j.hashOk ? "· matches the terms" : "· doesn’t match the terms"}</span>
              </span>,
            ],
            ["Promo terms", <ExternalLink key="t" href={`https://solscan.io/tx/${id}`}>On Solana</ExternalLink>],
            ["Cover", <ExternalLink key="c" href={`https://solscan.io/account/${terms.p}`}>Position</ExternalLink>],
            ["Signed by shop wallet", <span key="s" className="font-mono">{short(signer)}</span>],
            ...(v ? [["₦ per $1 used", `${naira(v.rate)} (today’s rate)`] as [string, string]] : []),
          ]}
        />
        <p className="mt-3 text-[13px] text-muted">
          The receipt code is recomputed here from the terms on Solana. Match it and the shop name with the shop&rsquo;s poster.
        </p>
      </Card>

      <p className="px-1 text-xs leading-relaxed text-muted">
        {RULES_TEXT} Keeper doesn&rsquo;t pay refunds. The shop does, the way it usually pays. Not financial advice.
      </p>
    </Shell>
  );
}

/**
 * A demo promo's check page. Its terms come from the link and nothing is on
 * Solana, so nothing is checked: no "covered" check mark, a DEMO banner and
 * watermark that show in any screenshot, and the copy says so. The match and
 * live score are real (ESPN).
 */
async function DemoReceiptPage({ d }: { d: DemoReceipt }) {
  const game: Game | null = await gameFor(d.k * 1000, [d.h, d.a]).catch(() => null);
  const capNgn = d.r * d.n;
  const coveredNgn = Math.round(d.c * d.x);
  return (
    <Shell
      top={
        <>
          <div role="note" className="sticky top-0 z-50 bg-danger px-4 py-2.5 text-center text-sm font-bold uppercase tracking-[0.08em] text-page">
            Demo · not a real receipt
          </div>
          <div aria-hidden className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center overflow-hidden">
            <span className="-rotate-[28deg] select-none whitespace-nowrap text-[length:min(40vw,260px)] font-black leading-none tracking-[-0.04em] text-danger opacity-20">
              DEMO
            </span>
          </div>
        </>
      }
      band={
        <>
          <Badge tone="on-hero">Demo · no money moves</Badge>
          <h1 className="mt-4 text-[38px] font-semibold leading-[1.02] tracking-[-0.03em]">Demo receipt</h1>
          <p className="mt-2 text-sm text-on-hero-muted">
            This is a demo. Nothing is on Solana and no cover was bought, so nothing here is checked.
          </p>
          <p className="mt-3 text-sm text-on-hero-muted">
            Simulated cover: {naira(Math.min(coveredNgn, capNgn))} of {naira(capNgn)} in refunds
          </p>
        </>
      }
    >
      <Card>
        <Kicker>The demo promo</Kicker>
        <p className="mt-1 text-xl font-bold tracking-tight">Free if {d.o}</p>
        <p className="mt-0.5 text-sm text-muted">at {d.s} (demo)</p>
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
          In the demo, the simulated cover would pay {usd(d.c)} (about {naira(coveredNgn)}) to the shop for refunds.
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
        {RULES_TEXT} Keeper doesn&rsquo;t pay refunds. The shop does, the way it usually pays. Not financial advice.
      </p>
    </Shell>
  );
}
