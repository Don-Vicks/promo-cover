"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { RULES_TEXT, termsHash, type PromoRecord } from "@/lib/promo";
import { loadPromo } from "@/lib/store";

const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");

function kickoffLabel(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos",
  }) + " WAT";
}

/** "Tottenham Hotspur FC win" → "Tottenham Hotspur win"; "Draw" → "it's a draw". */
function headline(outcome: string): string {
  if (outcome === "Draw") return "it’s a draw";
  return outcome.replace(/\s+(FC|AFC|CF|SC)\b/g, "").trim();
}

/**
 * A printable A4 poster for the shop's counter or window. Always light, so it
 * prints the same in any theme. The QR opens the public receipt.
 */
export default function Poster({ id }: { id: string }) {
  const [promo, setPromo] = useState<PromoRecord | null | undefined>(undefined);
  const [qr, setQr] = useState("");
  const [hash, setHash] = useState("");

  useEffect(() => setPromo(loadPromo(id)), [id]);
  const url = promo?.memoSig ? `${window.location.origin}/p/${promo.memoSig}` : null;

  useEffect(() => {
    if (!promo) return;
    termsHash(promo).then(setHash).catch(() => setHash(""));
    if (url) QRCode.toDataURL(url, { margin: 1, width: 480, errorCorrectionLevel: "M" }).then(setQr).catch(() => setQr(""));
  }, [promo, url]);

  if (promo === undefined) return null;
  if (promo === null) {
    return (
      <p className="m-6 rounded-lg border border-[var(--line)] bg-[var(--card)] p-4">
        This promo isn&rsquo;t saved in this browser. <Link className="underline" href="/">Set up a promo</Link>.
      </p>
    );
  }

  return (
    <div className="poster-page min-h-screen bg-neutral-200 py-6 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-3 px-4">
        <Link href={`/shop/${id}`} className="text-sm underline text-neutral-800">← Back to the promo</Link>
        <button type="button" onClick={() => window.print()} className="rounded-md bg-[#0b6b3a] px-4 py-2 font-medium text-white">
          Print poster
        </button>
      </div>
      {!url && (
        <p className="no-print mx-auto mb-4 max-w-[210mm] px-4 text-sm text-[#9a5b00]">
          No receipt yet, so the poster has no QR code. Write the receipt on your promo page first so customers can check the cover.
        </p>
      )}

      <article className="poster mx-auto flex w-full max-w-[210mm] flex-col bg-white px-6 py-8 text-[#16181d] shadow-lg sm:px-12 sm:py-12 print:shadow-none">
        <p className="text-lg font-semibold uppercase tracking-wide text-[#0b6b3a]">{promo.shop}</p>
        <h1 className="mt-4 text-5xl font-black leading-[1.05] sm:text-7xl">
          FREE if {headline(promo.outcome)}
        </h1>
        <p className="mt-6 text-xl sm:text-2xl">{promo.match.replace(/\s+(FC|AFC|CF|SC)\b/g, "")}</p>
        <p className="mt-1 text-lg text-[#3d424a] sm:text-xl">{kickoffLabel(promo.kickoff)}</p>

        <div className="mt-8 rounded-xl border-4 border-[#0b6b3a] p-5 sm:p-6">
          <p className="text-2xl font-bold sm:text-3xl">
            Your order is refunded, up to {naira(promo.refundPerOrderNgn)}.
          </p>
          <p className="mt-2 text-lg">
            For the first {promo.maxOrders.toLocaleString("en-NG")} orders placed before kickoff.
          </p>
        </div>

        <div className="mt-8 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
          {qr ? (
            <img src={qr} alt="QR code: check this promo is covered" className="h-48 w-48 shrink-0 sm:h-56 sm:w-56" />
          ) : (
            <div className="flex h-48 w-48 shrink-0 items-center justify-center border-2 border-dashed border-neutral-400 text-center text-sm text-neutral-500 sm:h-56 sm:w-56">
              QR code appears once the receipt is written
            </div>
          )}
          <div>
            <p className="text-2xl font-bold">✔ This promo is covered</p>
            <p className="mt-2 text-lg">Scan to check the refunds are funded, on Solana. No app or wallet needed.</p>
            {hash && <p className="mt-3 text-base">Receipt code <span className="font-mono font-semibold">{hash}</span></p>}
          </div>
        </div>

        <p className="mt-8 text-sm leading-relaxed text-[#3d424a]">
          {RULES_TEXT} Refunds are paid by {promo.shop}, the way it usually pays customers. Keep your receipt.
        </p>
        <p className="mt-2 text-xs text-[#646a73]">Cover by Promo Cover · promo-cover.vercel.app</p>
      </article>
    </div>
  );
}
