"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useWallet } from "@solana/wallet-adapter-react";
import { VersionedTransaction } from "@solana/web3.js";
import { depositUsd, type Quote } from "@/lib/cover";

// The wallet button reads window; render it on the client only.
const WalletMultiButton = dynamic(
  () => import("@solana/wallet-adapter-react-ui").then((m) => m.WalletMultiButton),
  { ssr: false },
);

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
  | { kind: "done"; p: Preview; signature: string | null; status: string }
  | { kind: "error"; message: string; signature?: string | null };

export type PromoSummary = {
  eventId: string;
  match: string;
  kickoff: string;
  outcome: string;
  marketId: string;
  refundPerOrderNgn: number;
  maxOrders: number;
  ngnPerUsd: number;
};

const usd = (n: number) => "$" + n.toFixed(2);
const short = (s: string) => `${s.slice(0, 4)}…${s.slice(-4)}`;
const toBase64 = (b: Uint8Array) => btoa(Array.from(b, (c) => String.fromCharCode(c)).join(""));
const fromBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Save the bought cover with its promo terms, in this browser. */
function saveRecord(promo: PromoSummary, p: Preview, signature: string | null) {
  try {
    const key = "promo-cover:records";
    const list = JSON.parse(localStorage.getItem(key) ?? "[]") as unknown[];
    list.push({ ...promo, ...p, transaction: undefined, context: undefined, signature, boughtAt: new Date().toISOString() });
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Storage blocked: the cover itself is still on-chain.
  }
}

export default function BuyCover({
  promo,
  q,
  disabledReason = null,
}: {
  promo: PromoSummary;
  q: Quote;
  disabledReason?: string | null;
}) {
  const { publicKey, signTransaction, connected } = useWallet();
  const [step, setStep] = useState<Step>({ kind: "idle" });
  const deposit = depositUsd(q.contracts, q.priceUsd);

  async function preview() {
    if (!publicKey) return;
    setStep({ kind: "building" });
    const res = await fetch("/api/cover/build", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ownerPubkey: publicKey.toBase58(),
        eventId: promo.eventId,
        marketId: promo.marketId,
        depositUsd: deposit,
        neededContracts: q.contracts,
      }),
    });
    const data = await res.json();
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
    const data = await res.json();
    if (!res.ok) return setStep({ kind: "error", message: data.error, signature: data.signature });
    const signature: string | null = data.signature ?? null;
    saveRecord(promo, p, signature);
    setStep({ kind: "filling", p, signature });

    if (!p.orderPubkey) return setStep({ kind: "done", p, signature, status: data.status ?? "submitted" });
    // Keepers fill the order against the market; poll for up to two minutes.
    for (let i = 0; i < 40; i++) {
      await sleep(3_000);
      const s = await fetch(`/api/cover/status/${p.orderPubkey}`).then((r) => r.json()).catch(() => null);
      if (s?.status === "filled" || s?.status === "failed") {
        return setStep({ kind: "done", p, signature, status: s.status });
      }
    }
    setStep({ kind: "done", p, signature, status: "still filling" });
  }

  return (
    <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
      <h2 className="font-semibold">4. Buy the cover</h2>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Pays {usd(q.contracts)} in USDC to your wallet if it&rsquo;s &ldquo;{promo.outcome}&rdquo;. You sign it in your
        own wallet; Promo Cover never holds your money.
      </p>
      {disabledReason && <p className="mt-4 text-sm text-[var(--warn)]">{disabledReason}</p>}
      <div className={`mt-4 flex flex-wrap items-center gap-3 ${disabledReason ? "hidden" : ""}`}>
        <WalletMultiButton />
        {connected && !disabledReason && (step.kind === "idle" || step.kind === "error") && (
          <button
            type="button"
            onClick={preview}
            className="rounded-md bg-[var(--accent)] px-4 py-2 font-medium text-white"
          >
            Get exact price for {usd(deposit)}
          </button>
        )}
      </div>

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
            className="mt-4 rounded-md bg-[var(--accent)] px-4 py-2 font-medium text-white disabled:opacity-60"
          >
            {step.kind === "signing" ? "Waiting for your wallet…" : `Sign and buy cover`}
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
            {step.status === "filled" ? "Covered." : step.status === "failed" ? "The order didn't fill." : `Order ${step.status}.`}
          </p>
          <p className="mt-1">
            Position <a className="underline" href={`https://solscan.io/account/${step.p.positionPubkey}`} target="_blank" rel="noreferrer">{short(step.p.positionPubkey)}</a>
            {step.signature && <> · transaction <Tx sig={step.signature} /></>}
          </p>
          {step.status === "failed" && <p className="mt-1 text-[var(--muted)]">Unfilled deposits are returned to your wallet.</p>}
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

function Tx({ sig }: { sig: string }) {
  return (
    <a className="underline" href={`https://solscan.io/tx/${sig}`} target="_blank" rel="noreferrer">
      {short(sig)}
    </a>
  );
}
