"use client";

import { useEffect, useState } from "react";
import { Buffer } from "buffer";
import QRCode from "qrcode";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey, Transaction, TransactionInstruction } from "@solana/web3.js";
import { Copy, Printer, Share2 } from "lucide-react";
import { MEMO_PROGRAM_ID, memoText, RULES_TEXT, termsHash, voucherDays, type PromoRecord } from "@/lib/promo";
import { naira, outcomePhrase } from "@/lib/format";
import { titleTeams } from "@/lib/matches";
import { DEMO_RECEIPT_PREFIX, encodeDemoReceipt } from "@/lib/demo";
import { LowSolWarning, Tx, WalletMultiButton } from "./BuyCover";
import { Badge, Button, ButtonLink, Card, Kicker, Notice, useCopy } from "./ui";
import OpenInWallet, { SET_UP_IN_WALLET } from "./OpenInWallet";

type State =
  | { kind: "idle" }
  | { kind: "signing" }
  | { kind: "sent"; sig: string }
  | { kind: "error"; message: string; sig?: string };

/**
 * The promo receipt: the terms written to Solana with the Memo program,
 * signed by the wallet that owns the cover. Its signature is the id of the
 * public /p/ page customers open from the poster's QR code.
 */
/**
 * The link customers open from the QR code: the memo's signature, or for a
 * demo, a link carrying the demo terms (a scanning phone has no local data).
 */
export function useReceiptUrl(promo: PromoRecord | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!promo?.memoSig) return setUrl(null);
    const origin = window.location.origin;
    if (!promo.demo) return setUrl(`${origin}/p/${promo.memoSig}`);
    const [h, a] = titleTeams(promo.match);
    termsHash(promo)
      .then((hash) =>
        setUrl(
          `${origin}/p/demo?t=${encodeDemoReceipt({
            s: promo.shop,
            o: outcomePhrase(promo.outcomeName ?? promo.outcome),
            h: h ?? "",
            a: a ?? "",
            k: Math.floor(Date.parse(promo.kickoff) / 1000),
            r: Math.round(promo.refundPerOrderNgn),
            n: promo.maxOrders,
            ...(promo.minSpendNgn && promo.minSpendNgn > 0 ? { q: Math.round(promo.minSpendNgn) } : {}),
            ...(voucherDays(promo) > 0 ? { y: voucherDays(promo) } : {}),
            x: Math.round(promo.ngnPerUsd),
            c: promo.demo?.contracts ?? 0,
            hash,
          })}`,
        ),
      )
      .catch(() => setUrl(null));
  }, [promo]);
  return url;
}

export default function Receipt({ promo, onWritten }: { promo: PromoRecord; onWritten: (sig: string) => void }) {
  const { connection } = useConnection();
  const { publicKey, sendTransaction, connected } = useWallet();
  const [state, setState] = useState<State>({ kind: "idle" });
  const [hash, setHash] = useState<string>("");
  const [qr, setQr] = useState<string>("");
  const { copied, copy } = useCopy();
  const url = useReceiptUrl(promo);

  useEffect(() => {
    termsHash(promo).then(setHash).catch(() => setHash(""));
  }, [promo]);

  useEffect(() => {
    if (!url) return;
    QRCode.toDataURL(url, { margin: 1, width: 360, color: { dark: "#1F3D2B", light: "#FFFFFF" } }).then(setQr).catch(() => setQr(""));
  }, [url]);

  async function write() {
    if (promo.demo) {
      setState({ kind: "signing" });
      await new Promise((r) => setTimeout(r, 1300));
      onWritten(`${DEMO_RECEIPT_PREFIX}${promo.id}`);
      return setState({ kind: "idle" });
    }
    if (!publicKey) return;
    setState({ kind: "signing" });
    let sig: string | undefined;
    try {
      const text = await memoText(promo);
      const ix = new TransactionInstruction({
        programId: new PublicKey(MEMO_PROGRAM_ID),
        keys: [{ pubkey: publicKey, isSigner: true, isWritable: false }],
        data: Buffer.from(text, "utf8"),
      });
      const latest = await connection.getLatestBlockhash("confirmed");
      const tx = new Transaction({ feePayer: publicKey, ...latest }).add(ix);
      sig = await sendTransaction(tx, connection);
      setState({ kind: "sent", sig });
      const conf = await connection.confirmTransaction({ signature: sig, ...latest }, "confirmed");
      if (conf.value.err) throw new Error("The receipt transaction failed.");
      onWritten(sig);
      setState({ kind: "idle" });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (/reject|declin|cancel/i.test(msg)) return setState({ kind: "idle" });
      setState({ kind: "error", message: msg.slice(0, 160), sig });
    }
  }

  const share = () => {
    if (!url) return;
    const text = `Free if ${outcomePhrase(promo.outcomeName ?? promo.outcome)} at ${promo.shop}. Check the promo is covered: ${url}`;
    if (navigator.share) navigator.share({ title: "Promo receipt", text, url }).catch(() => {});
    else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };

  if (promo.memoSig && url) {
    return (
      <div className="space-y-4">
        <Card>
          <div className="flex items-center justify-between gap-3">
            <Kicker>Receipt for customers</Kicker>
            <Badge tone="covered">{promo.demo ? "Demo" : "On Solana"}</Badge>
          </div>
          <div className="mt-4 flex flex-col items-center text-center">
            {qr ? (
              <img src={qr} alt="QR code for the promo receipt" width={180} height={180} className="rounded-2xl border border-line bg-white p-2" />
            ) : (
              <div className="size-[180px] rounded-2xl bg-fill" />
            )}
            <p className="mt-4 max-w-xs text-sm">Customers scan this to check your promo is covered. No app or wallet needed.</p>
            <p className="mt-3 font-mono text-[13px] text-muted">Receipt code {hash}</p>
            <a href={url} target="_blank" rel="noopener" className="mt-2 text-sm font-semibold text-brand-ink underline underline-offset-4">
              See what customers see
            </a>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <Button variant="secondary" onClick={share}>
              <Share2 className="size-4" /> Share
            </Button>
            <Button variant="secondary" onClick={() => copy(url)}>
              <Copy className="size-4" /> {copied ? "Copied" : "Copy link"}
            </Button>
            <ButtonLink href={`/shop/${promo.id}/poster`} className="col-span-2">
              <Printer className="size-4" /> Print the poster
            </ButtonLink>
          </div>
        </Card>
        <p className="px-1 text-xs leading-relaxed text-muted">
          {RULES_TEXT} {promo.demo ? "Demo receipt: nothing was written to Solana." : <>Written on Solana: <Tx sig={promo.memoSig} /></>}
        </p>
      </div>
    );
  }

  if (!promo.positionPubkey) {
    return (
      <Card>
        <Kicker>Receipt for customers</Kicker>
        <p className="mt-1 text-xl font-bold tracking-tight">Buy cover first</p>
        <p className="mt-1 text-sm text-muted">The receipt shows customers the cover behind your promo, so it comes after the cover.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <Kicker>Receipt for customers</Kicker>
        <p className="mt-1 text-xl font-bold tracking-tight">Show customers the promo is real</p>
        <ol className="mt-4 space-y-3 text-sm">
          {[
            `Your terms (free if ${outcomePhrase(promo.outcomeName ?? promo.outcome)}, ${voucherDays(promo) > 0 ? `a voucher worth up to ${naira(promo.refundPerOrderNgn)} per order, for the next visit` : `up to ${naira(promo.refundPerOrderNgn)} per order`}${promo.minSpendNgn ? `, orders from ${naira(promo.minSpendNgn)}` : ""}) are saved publicly on Solana, signed by your wallet.`,
            "You get a link and a QR code for your poster.",
            "Anyone can open it and see the cover that pays the refunds.",
          ].map((t, i) => (
            <li key={i} className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-fill text-xs font-bold">{i + 1}</span>
              <span className="leading-relaxed">{t}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 rounded-2xl bg-fill/60 px-4 py-3 text-[13px] text-muted">
          Costs a tiny network fee in SOL, no USDC. Customer names and phone numbers are never included.
        </p>
        <div className="mt-5">
          {connected || promo.demo ? (
            <Button size="lg" block loading={state.kind === "signing" || state.kind === "sent"} onClick={write}>
              {state.kind === "signing"
                ? promo.demo
                  ? "Writing the receipt (demo)…"
                  : "Approve in your wallet…"
                : state.kind === "sent"
                  ? "Confirming…"
                  : `Create the receipt${promo.demo ? " (demo)" : ""}`}
            </Button>
          ) : (
            <>
              <div className="flex justify-center">
                <WalletMultiButton />
              </div>
              <OpenInWallet path="/new" note={SET_UP_IN_WALLET} className="mt-3" />
            </>
          )}
        </div>
        <p className="mt-3 text-center font-mono text-xs text-muted">Receipt code {hash || "…"}</p>
      </Card>
      {connected && !promo.demo && <LowSolWarning />}
      {state.kind === "error" && (
        <Notice tone="danger" title="The receipt wasn’t written">
          {state.message}
          {state.sig && <> <Tx sig={state.sig} /></>} Your cover is unaffected; try again.
        </Notice>
      )}
    </div>
  );
}
