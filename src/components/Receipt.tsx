"use client";

import { useEffect, useState } from "react";
import { Buffer } from "buffer";
import QRCode from "qrcode";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey, Transaction, TransactionInstruction } from "@solana/web3.js";
import { MEMO_PROGRAM_ID, memoText, RULES_TEXT, termsHash, type PromoRecord } from "@/lib/promo";
import { LowSolWarning, Tx, WalletMultiButton } from "./BuyCover";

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
export default function Receipt({ promo, onWritten }: { promo: PromoRecord; onWritten: (sig: string) => void }) {
  const { connection } = useConnection();
  const { publicKey, sendTransaction, connected } = useWallet();
  const [state, setState] = useState<State>({ kind: "idle" });
  const [hash, setHash] = useState<string>("");
  const [qr, setQr] = useState<string>("");
  const url = promo.memoSig && typeof window !== "undefined" ? `${window.location.origin}/p/${promo.memoSig}` : null;

  useEffect(() => {
    termsHash(promo).then(setHash).catch(() => setHash(""));
  }, [promo]);

  useEffect(() => {
    if (!url) return;
    QRCode.toDataURL(url, { margin: 1, width: 240 }).then(setQr).catch(() => setQr(""));
  }, [url]);

  async function write() {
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

  return (
    <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
      <h2 className="font-semibold">Receipt for customers</h2>
      {promo.memoSig && url ? (
        <div className="mt-3 grid gap-4 sm:grid-cols-[auto_1fr] sm:items-start">
          {qr && <img src={qr} alt="QR code for the promo receipt" width={160} height={160} className="rounded-md bg-white p-1" />}
          <div className="text-sm">
            <p>Put this QR code on your poster. Customers can check the promo is covered, with no wallet.</p>
            <p className="mt-2 break-all"><a className="underline" href={url} target="_blank" rel="noreferrer">{url}</a></p>
            <p className="mt-2">Receipt code <code>{hash}</code> · on Solana: <Tx sig={promo.memoSig} /></p>
            <p className="mt-2 text-xs text-[var(--muted)]">{RULES_TEXT}</p>
            <a
              href={`/shop/${promo.id}/poster`}
              className="mt-3 inline-block rounded-md bg-[var(--accent)] px-4 py-2 font-medium text-[var(--accent-ink)]"
            >
              Print the poster
            </a>
          </div>
        </div>
      ) : !promo.positionPubkey ? (
        <p className="mt-2 text-sm text-[var(--muted)]">Buy cover first. The receipt points customers to it.</p>
      ) : (
        <div className="mt-2 text-sm">
          <p>
            Writes the promo terms to Solana, signed by the wallet that holds the cover. Costs a small network fee in SOL,
            no USDC. No customer details go on-chain.
          </p>
          <p className="mt-1 text-[var(--muted)]">Receipt code {hash || "…"}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <WalletMultiButton />
            {connected && (
              <button
                type="button"
                disabled={state.kind === "signing" || state.kind === "sent"}
                onClick={write}
                className="rounded-md bg-[var(--accent)] px-4 py-2 font-medium text-[var(--accent-ink)] disabled:opacity-60"
              >
                {state.kind === "signing" ? "Waiting for your wallet…" : state.kind === "sent" ? "Confirming…" : "Write receipt on Solana"}
              </button>
            )}
          </div>
          {connected && <LowSolWarning />}
          {state.kind === "error" && (
            <p className="mt-2 text-[var(--warn)]">
              {state.message}
              {state.sig && <> (<Tx sig={state.sig} />)</>}
            </p>
          )}
          {connected && <LowSolWarning />}
        </div>
      )}
    </section>
  );
}
