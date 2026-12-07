import { notFound } from "next/navigation";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { CircleCheck, Clock, Radio, XCircle, Ban } from "lucide-react";
import { gameFor, type Game } from "@/lib/espn";
import { decodeTicket, ticketState } from "@/lib/ticket";
import { RULES_TEXT } from "@/lib/promo";
import { expiryLabel, isVoucherExpired } from "@/lib/voucher";
import { clean, count, kickoffLabel, naira, outcomePhrase } from "@/lib/format";
import { Badge, ButtonLink, Card, Kicker, Logo } from "@/components/ui";

// A customer's ticket: phone-first, no wallet, no sign-in.
export const preferredRegion = "fra1";
export const revalidate = 30;
export const metadata = { title: "Your ticket · Keeper" };

export default async function TicketPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const t = decodeTicket(token);
  if (!t) notFound();

  const game: Game | null = t.dm ? null : await gameFor(t.k * 1000, [t.h, t.a]).catch(() => null);
  // A demo ticket carries its simulated result instead of the real match.
  const state = t.dm ? ({ p: "before", w: "won", l: "lost" } as const)[t.dm] : ticketState(t.o, game);
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const redeemUrl = `${origin}/shop/${t.p}/redeem/${t.c}`;
  const qr = await QRCode.toDataURL(redeemUrl, { margin: 1, width: 360, color: { dark: "#1F3D2B", light: "#FFFFFF" } });
  const phrase = outcomePhrase(t.o);
  const score = game && game.state !== "pre" ? `${game.home.name} ${game.home.score ?? 0}–${game.away.score ?? 0} ${game.away.name}` : null;

  const voucher = t.y === "v" && t.d ? t.d : 0;
  const until = voucher ? expiryLabel(t.k, voucher) : "";
  const expired = voucher > 0 && state === "won" && !t.dm && isVoucherExpired(Date.now(), t.k, voucher);
  const wonBand = voucher
    ? expired
      ? { icon: Ban, title: "Voucher expired", line: `This ${naira(t.g)} voucher ran out on ${until}.` }
      : { icon: CircleCheck, title: "You won a voucher", line: `Your ${naira(t.g)} voucher · valid until ${until} · show this on your next visit.` }
    : { icon: CircleCheck, title: "You won", line: `Show this ticket at ${t.s} to get ${naira(t.g)} back.` };

  const band = {
    before: { icon: Clock, title: "You’re in", line: voucher ? `If ${phrase}, you win a ${naira(t.g)} voucher for your next visit.` : `If ${phrase}, you get ${naira(t.g)} back.` },
    live: { icon: Radio, title: "Match on", line: score ? `${score}${game?.clock ? ` · ${game.clock}` : ""}` : "The match has started." },
    won: wonBand,
    lost: { icon: XCircle, title: "Not this time", line: `${score ?? "Full time"}. Thanks for coming to ${t.s}.` },
    void: { icon: Ban, title: "Promo void", line: "The match was postponed or cancelled, so no refunds are due." },
    pending: { icon: Clock, title: "Waiting for the result", line: "The match went past 90 minutes. The promo follows the 90-minute score; check back once the shop confirms." },
  }[state];

  return (
    <>
      <header className={state === "won" && !expired ? "bg-[#8B5CF6] px-5 pb-16 pt-5 text-white" : "hero-band px-5 pb-16 pt-5"}>
        <div className="mx-auto max-w-md">
          <Logo />
          <div className="mt-8">
            <Badge tone="on-hero">
              Ticket #{count(t.n)} of {count(t.of)}
            </Badge>
            {t.dm && (
              <Badge tone="on-hero" className="ml-2">
                Demo · no money moves
              </Badge>
            )}
            <band.icon aria-hidden className="mt-4 size-11" strokeWidth={1.75} />
            <h1 className="mt-3 text-[40px] font-semibold leading-[1.02] tracking-[-0.03em]">{band.title}</h1>
            <p className="mt-2 text-[15px] opacity-85">{band.line}</p>
          </div>
        </div>
      </header>
      <main className="mx-auto -mt-8 max-w-md space-y-4 px-4 pb-16">
        <Card>
          <Kicker>{t.s}</Kicker>
          <p className="mt-1 text-xl font-bold tracking-tight">{voucher ? `Voucher if ${phrase}` : `Free if ${phrase}`}</p>
          <p className="mt-1 text-sm text-muted">
            {clean(t.h)} v {clean(t.a)} · {kickoffLabel(t.k * 1000, "long")}
          </p>
          <p className="mt-3 text-sm">
            {voucher ? (
              <>
                This ticket is a <span className="font-bold">{naira(t.g)}</span> voucher for your next visit if {phrase}. It&rsquo;s valid until {until}.
              </>
            ) : (
              <>
                This ticket gets back <span className="font-bold">{naira(t.g)}</span> if {phrase}.
              </>
            )}
          </p>
        </Card>

        {state !== "lost" && state !== "void" && !expired && (
          <Card className="text-center">
            <Kicker>{state === "won" ? "Show this at the counter" : "Your ticket code"}</Kicker>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="Ticket QR code for the shop to scan" className="mx-auto mt-3 size-48 rounded-lg" />
            <p className="mt-2 font-mono text-sm tracking-widest">{t.c.slice(0, 6).toUpperCase()}</p>
            <p className="mt-2 text-[13px] text-muted">The shop scans this to mark your {voucher ? "voucher" : "ticket"} used. It works once.</p>
          </Card>
        )}

        {t.rc && (
          <ButtonLink href={`/p/${t.rc}`} variant="secondary" block>
            Check the promo is covered
          </ButtonLink>
        )}
        <p className="px-1 text-xs leading-relaxed text-muted">
          One per customer. {RULES_TEXT} {voucher ? `The shop takes ${naira(t.g)} off your next order.` : "The shop pays you, the way it usually does."} Keep this link: it&rsquo;s your ticket.
        </p>
      </main>
    </>
  );
}
