"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { ArrowLeft, Printer } from "lucide-react";
import { RULES_TEXT, termsHash, voucherDays, type PromoRecord } from "@/lib/promo";
import { loadPromo, savePromo } from "@/lib/store";
import { clean, count, kickoffLabel, naira, outcomePhrase } from "@/lib/format";
import { Button, ButtonLink, Card, Notice } from "./ui";
import { useReceiptUrl } from "./Receipt";

/**
 * A printable A4 poster for the shop's counter or window, in brand colours.
 * Fixed colours (not theme tokens) so it prints the same in any theme.
 */
export default function Poster({ id }: { id: string }) {
  const [promo, setPromo] = useState<PromoRecord | null | undefined>(undefined);
  const [qr, setQr] = useState("");
  const [hash, setHash] = useState("");

  useEffect(() => setPromo(loadPromo(id)), [id]);
  const url = useReceiptUrl(promo ?? null);

  useEffect(() => {
    if (!promo) return;
    termsHash(promo).then(setHash).catch(() => setHash(""));
    if (url)
      QRCode.toDataURL(url, { margin: 1, width: 520, errorCorrectionLevel: "M", color: { dark: "#1F3D2B", light: "#FFFFFF" } })
        .then(setQr)
        .catch(() => setQr(""));
  }, [promo, url]);

  if (promo === undefined) return null;
  if (promo === null) {
    return (
      <main className="mx-auto max-w-xl px-4 py-10">
        <Card>
          <p className="font-semibold">This promo isn&rsquo;t saved in this browser</p>
          <ButtonLink href="/new" className="mt-4">Set up a promo</ButtonLink>
        </Card>
      </main>
    );
  }

  return (
    <div className="min-h-dvh py-6 print:py-0">
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-3 px-4">
        <Link href={`/shop/${id}`} className="inline-flex items-center gap-1.5 text-sm font-medium">
          <ArrowLeft className="size-4" /> Back to the promo
        </Link>
        <Button
          onClick={() => {
            // Ticks "Poster" on the promo page's steps.
            if (!promo.posterAt) savePromo({ ...promo, posterAt: new Date().toISOString() });
            window.print();
          }}
        >
          <Printer className="size-4" /> Print poster
        </Button>
      </div>
      {!url && (
        <Notice className="no-print mx-auto mb-4 max-w-[210mm]" title="No receipt yet">
          The poster has no QR code. Create the receipt on your promo page first, so customers can check the cover.
        </Notice>
      )}

      <article
        className="poster mx-auto flex w-full max-w-[210mm] flex-col overflow-hidden bg-[#E8DCC4] text-[#1F3D2B] shadow-xl print:shadow-none"
        style={{ fontFeatureSettings: '"tnum"' }}
      >
        <div
          className="px-8 pb-10 pt-9 text-[#E8DCC4] sm:px-14 sm:pb-14 sm:pt-12"
          style={{
            background:
              "radial-gradient(rgb(232 220 196 / 0.12) 1px, transparent 1.2px) 0 0 / 8px 8px, linear-gradient(#1F3D2B, #162E20)",
            printColorAdjust: "exact",
            WebkitPrintColorAdjust: "exact",
          }}
        >
          <p className="text-lg font-bold uppercase tracking-[0.12em] text-[#E8DCC4]/80">{promo.shop}</p>
          <h1 className="mt-5 text-[56px] font-semibold leading-[0.98] tracking-[-0.035em] sm:text-[88px]">
            Free if
            <br />
            {outcomePhrase(promo.outcomeName ?? promo.outcome)}
          </h1>
          {promo.teams ? (
            <div className="mt-7 flex items-center gap-3 text-xl font-semibold sm:text-2xl">
              <PosterCrest logo={promo.teams.home.logo} />
              <span>{promo.teams.home.name}</span>
              <span className="text-[#E8DCC4]/70">v</span>
              <span>{promo.teams.away.name}</span>
              <PosterCrest logo={promo.teams.away.logo} />
            </div>
          ) : (
            <p className="mt-6 text-xl font-medium sm:text-2xl">{clean(promo.match)}</p>
          )}
          <p className="mt-1 text-lg text-[#E8DCC4]/80 sm:text-xl">{kickoffLabel(promo.kickoff, "long")}</p>
        </div>

        <div className="flex flex-1 flex-col px-8 py-8 sm:px-14 sm:py-10">
          <div className="rounded-[24px] border-[3px] border-[#1F3D2B] px-6 py-5">
            <p className="text-2xl font-bold leading-snug sm:text-3xl">{voucherDays(promo) > 0
                ? `Win a voucher worth up to ${naira(promo.refundPerOrderNgn)} for your next visit.`
                : `Your order is refunded, up to ${naira(promo.refundPerOrderNgn)}.`}</p>
            <p className="mt-2 text-lg">
              For the first {count(promo.maxOrders)} orders{promo.minSpendNgn ? ` from ${naira(promo.minSpendNgn)}` : ""} placed before kickoff.
            </p>
            <ul className="mt-4 flex flex-wrap gap-2 text-base font-semibold">
              {[
                "One per customer",
                promo.minSpendNgn ? `Orders from ${naira(promo.minSpendNgn)}` : "Any order size",
                voucherDays(promo) > 0 ? `Voucher for your next visit · ${voucherDays(promo)} days` : "Cash back",
              ].map((t) => (
                <li key={t} className="rounded-full border-2 border-[#1F3D2B] px-3.5 py-1">
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8 flex flex-col items-center gap-6 sm:flex-row">
            {qr ? (
              <img src={qr} alt="QR code: check this promo is covered" className="size-48 shrink-0 rounded-2xl bg-white p-2 sm:size-56" />
            ) : (
              <div className="grid size-48 shrink-0 place-items-center rounded-2xl border-2 border-dashed border-[#1F3D2B]/40 p-4 text-center text-sm text-[#4F5C4A] sm:size-56">
                QR code appears once the receipt is created
              </div>
            )}
            <div>
              {/* "Covered" only once the receipt exists; the customer's scan checks it against the live cover. */}
              {url ? (
                <p className="inline-flex items-center gap-2 rounded-full bg-[#8B5CF6] px-4 py-1.5 text-lg font-bold text-white" style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>
                  ✓ This promo is covered
                </p>
              ) : (
                <p className="inline-flex items-center gap-2 rounded-full border-2 border-[#1F3D2B]/40 px-4 py-1.5 text-lg font-bold text-[#4F5C4A]">
                  Cover pending
                </p>
              )}
              <p className="mt-3 text-lg leading-snug">
                {url ? "Scan to check the shop holds the cover. No app or wallet needed." : "The QR code to check the cover appears once the shop writes its receipt."}
              </p>
              {hash && (
                <p className="mt-3 text-base">
                  Receipt code <span className="font-mono font-semibold">{hash}</span>
                </p>
              )}
            </div>
          </div>

          <p className="mt-auto pt-8 text-sm leading-relaxed text-[#4F5C4A]">
            {RULES_TEXT} {voucherDays(promo) > 0
              ? `Vouchers are valid for ${voucherDays(promo)} days after the match and are honoured by ${promo.shop}.`
              : `Refunds are paid by ${promo.shop}, the way it usually pays customers.`}{" "}
            Keep your receipt.
          </p>
          <p className="mt-2 text-xs text-[#4F5C4A]">
            Cover by Keeper · keepercover.vercel.app{promo.demo && " · Demo poster: no real cover"}
          </p>
        </div>
      </article>
    </div>
  );
}

function PosterCrest({ logo }: { logo: string | null }) {
  if (!logo) return null;
  return (
    <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#E8DCC4] sm:size-14" style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logo} alt="" className="size-[78%] object-contain" />
    </span>
  );
}
