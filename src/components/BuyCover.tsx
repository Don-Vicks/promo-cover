"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL, VersionedTransaction } from "@solana/web3.js";
import { depositUsd } from "@/lib/cover";
import type { BuyEntry } from "@/lib/promo";

// The wallet button reads window; render it on the client only.
export const WalletMultiButton = dynamic(
  () => import("@solana/wallet-adapter-react-ui").then((m) => m.WalletMultiButton),
  { ssr: false },
);

/** Below this, a shop may not cover network fees and account rent. To verify on the first real buy. */
const MIN_SOL = 0.01;

/** Warns when the connected wallet has too little SOL to pay network fees. */
export function LowSolWarning() {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const [sol, setSol] = useState<number | null>(null);
  useEffect(() => {
    if (!publicKey) return setSol(null);
    let live = true;
    connection
      .getBalance(publicKey, "confirmed")
      .then((l) => live && setSol(l / LAMPORTS_PER_SOL))
      .catch(() => live && setSol(null)); // RPC unavailable: say nothing rather than guess.
    return () => {
      live = false;
    };
  }, [connection, publicKey]);
  if (sol === null || sol >= MIN_SOL) return null;
  return (
    <p className="mt-3 text-sm text-[var(--warn)]">
      This wallet has {sol.toFixed(4)} SOL. Add about {MIN_SOL} SOL to pay Solana&rsquo;s network fees, or the transaction will fail.
    </p>
  );
}

type Preview = {
  transaction: string;
  context: unknown;
  orderPubkey: string | null;
  positionPubkey: string;
  contracts: number;
  costUsd: number;
  feeUsd: number;
  payoutUsd: number;
};

type Step =
  | { kind: "idle" }
  | { kind: "building" }
  | { kind: "preview"; p: Preview }
  | { kind: "signing"; p: Preview }
  | { kind: "filling"; p: Preview; signature: string | null }
  | { kind: "done"; p: Preview; signature: string | null; status: BuyEntry["status"] }
  | { kind: "error"; message: string; signature?: string | null };

export type CoverTarget = {
  eventId: string;
  marketId: string;
  outcome: string;
  /** Contracts the whole promo needs (the guard checks the position against it). */
  neededContracts: number;
  /** Contracts to buy now: the whole cap, or a top-up. */
  buyContracts: number;
  priceUsd: number;
};

const usd = (n: number) => "$" + n.toFixed(2);
export const short = (s: string) => `${s.slice(0, 4)}…${s.slice(-4)}`;
const toBase64 = (b: Uint8Array) => btoa(Array.from(b, (c) => String.fromCharCode(c)).join(""));
const fromBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function BuyCover({
  target,
  title,
  disabledReason = null,
  onBought,
}: {
  target: CoverTarget;
  title: string;
  disabledReason?: string | null;
  /** Called once the order is submitted, and again when its fill status is known. */
  onBought?: (positionPubkey: string, buy: BuyEntry) => void;
}) {
  const { publicKey, signTransaction, connected } = useWallet();
  const [step, setStep] = useState<Step>({ kind: "idle" });
  const deposit = depositUsd(target.buyContracts, target.priceUsd);

  async function preview() {
    if (!publicKey) return;
    setStep({ kind: "building" });
    const res = await fetch("/api/cover/build", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ownerPubkey: publicKey.toBase58(),
        eventId: target.eventId,
        marketId: target.marketId,
        depositUsd: deposit,
        neededContracts: target.neededContracts,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setStep({ kind: "error", message: data.error ?? "Couldn't build the order." });
    setStep({ kind: "preview", p: data as Preview });
  }

  async function buy(p: Preview) {
    if (!signTransaction) return setStep({ kind: "error", message: "This wallet can't sign transactions." });
    setStep({ kind: "signing", p });
    let signed: VersionedTransaction;
    try {
      signed = await signTransaction(VersionedTransaction.deserialize(fromBase64(p.transaction)));
    } catch {
      return setStep({ kind: "preview", p }); // Declined in the wallet: nothing sent.
    }
    const res = await fetch("/api/cover/execute", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ signedTransaction: toBase64(signed.serialize()), context: p.context }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setStep({ kind: "error", message: data.error ?? "Submission failed.", signature: data.signature });
    const signature: string | null = data.signature ?? null;
    const entry: BuyEntry = { orderPubkey: p.orderPubkey, signature, depositUsd: deposit, at: new Date().toISOString(), status: "submitted" };
    onBought?.(p.positionPubkey, entry);
    setStep({ kind: "filling", p, signature });

    if (!p.orderPubkey) return setStep({ kind: "done", p, signature, status: "submitted" });
    // Keepers fill the order against the market; poll for up to two minutes.
    for (let i = 0; i < 40; i++) {
      await sleep(3_000);
      const s = await fetch(`/api/cover/status/${p.orderPubkey}`).then((r) => r.json()).catch(() => null);
      if (s?.status === "filled" || s?.status === "failed") {
        onBought?.(p.positionPubkey, { ...entry, status: s.status });
        return setStep({ kind: "done", p, signature, status: s.status });
      }
    }
    setStep({ kind: "done", p, signature, status: "unknown" });
  }

  return (
    <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-[var(--muted)]">
        About {target.buyContracts} contracts. Each pays $1 in USDC to your wallet if it&rsquo;s &ldquo;{target.outcome}&rdquo;.
        You sign in your own wallet; Promo Cover never holds your money.
      </p>
      {disabledReason && <p className="mt-4 text-sm text-[var(--warn)]">{disabledReason}</p>}
      <div className={`mt-4 flex flex-wrap items-center gap-3 ${disabledReason ? "hidden" : ""}`}>
        <WalletMultiButton />
        {connected && !disabledReason && (step.kind === "idle" || step.kind === "error" || step.kind === "done") && (
          <button type="button" onClick={preview} className="rounded-md bg-[var(--accent)] px-4 py-2 font-medium text-[var(--accent-ink)]">
            Get exact price for {usd(deposit)}
          </button>
        )}
      </div>

      {connected && !disabledReason && <LowSolWarning />}
      {step.kind === "building" && <p className="mt-4 text-sm">Asking the market for an exact price…</p>}

      {(step.kind === "preview" || step.kind === "signing") && (
        <div className="mt-4 rounded-lg border border-[var(--line)] p-4">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <dt className="text-[var(--muted)]">You pay</dt><dd>{usd(deposit)} USDC</dd>
            <dt className="text-[var(--muted)]">Contracts</dt><dd>{step.p.contracts.toFixed(2)}</dd>
            <dt className="text-[var(--muted)]">Fee (included)</dt><dd>{usd(step.p.feeUsd)}</dd>
            <dt className="text-[var(--muted)]">Pays out if it happens</dt><dd>{usd(step.p.payoutUsd)}</dd>
          </dl>
          <button
            type="button"
            disabled={step.kind === "signing"}
            onClick={() => buy(step.p)}
            className="mt-4 rounded-md bg-[var(--accent)] px-4 py-2 font-medium text-[var(--accent-ink)] disabled:opacity-60"
          >
            {step.kind === "signing" ? "Waiting for your wallet…" : "Sign and buy cover"}
          </button>
          <p className="mt-2 text-xs text-[var(--muted)]">Real USDC on Solana mainnet. Not financial advice.</p>
        </div>
      )}

      {step.kind === "filling" && (
        <p className="mt-4 text-sm">
          Submitted{step.signature ? <> (<Tx sig={step.signature} />)</> : null}. Waiting for the market to fill it…
        </p>
      )}

      {step.kind === "done" && (
        <div className="mt-4 rounded-lg border-2 border-[var(--accent)] p-4 text-sm">
          <p className="font-semibold">
            {step.status === "filled" ? "Covered." : step.status === "failed" ? "The order didn't fill." : "Submitted. The fill is still being confirmed."}
          </p>
          <p className="mt-1">
            Position <a className="underline" href={`https://solscan.io/account/${step.p.positionPubkey}`} target="_blank" rel="noreferrer">{short(step.p.positionPubkey)}</a>
            {step.signature && <> · transaction <Tx sig={step.signature} /></>}
          </p>
          {step.status === "failed" && <p className="mt-1 text-[var(--muted)]">Check your wallet for the returned deposit before trying again.</p>}
        </div>
      )}

      {step.kind === "error" && (
        <p className="mt-4 text-sm text-[var(--warn)]">
          {step.message}
          {step.signature && <> (<Tx sig={step.signature} />)</>}
        </p>
      )}
    </section>
  );
}

export function Tx({ sig }: { sig: string }) {
  return (
    <a className="underline" href={`https://solscan.io/tx/${sig}`} target="_blank" rel="noreferrer">
      {short(sig)}
    </a>
  );
}
