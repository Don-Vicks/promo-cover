"use client";

import { useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { Transaction, VersionedTransaction } from "@solana/web3.js";
import type { PromoRecord } from "@/lib/promo";
import { refundCsv, refundList, summary, type ResultState } from "@/lib/result";
import { Tx, WalletMultiButton } from "./BuyCover";

const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
const fromBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type PositionMoney = {
  claimable: boolean;
  claimed: boolean;
  claimedUsd: number;
  totalCostUsd: number;
  feesPaidUsd: number;
  payoutUsd: number;
};

type ClaimStep =
  | { kind: "idle" }
  | { kind: "building" }
  | { kind: "signing" }
  | { kind: "confirming"; sig: string }
  | { kind: "error"; message: string; sig?: string };

function kickoffLabel(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    weekday: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos",
  }) + " WAT";
}

export default function ResultPanel({
  promo,
  state,
  money,
  contracts,
  onRefresh,
  onClaimed,
}: {
  promo: PromoRecord;
  state: ResultState;
  money: PositionMoney;
  contracts: number;
  onRefresh: () => Promise<void>;
  onClaimed: (sig: string) => void;
}) {
  const { connection } = useConnection();
  const { publicKey, signTransaction, connected } = useWallet();
  const [step, setStep] = useState<ClaimStep>({ kind: "idle" });

  const rows = refundList(promo.orders, promo.refundPerOrderNgn, promo.maxOrders);
  const refundsNgn = rows.reduce((a, r) => a + r.refundNgn, 0);
  const payoutUsd = money.claimed ? money.claimedUsd : money.payoutUsd || contracts;
  const sum = summary({
    state,
    costUsd: money.totalCostUsd,
    feesUsd: money.feesPaidUsd,
    payoutUsd,
    refundsNgn,
    ngnPerUsd: promo.ngnPerUsd,
  });
  const pays = state === "happened" || state === "paid";
  const settled = pays || state === "didnt" || state === "cancelled";

  async function claim() {
    if (!publicKey || !signTransaction || !promo.positionPubkey) return;
    setStep({ kind: "building" });
    const res = await fetch("/api/cover/claim", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ positionPubkey: promo.positionPubkey, ownerPubkey: publicKey.toBase58() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (data.claimed) await onRefresh();
      return setStep({ kind: "error", message: data.error ?? "Couldn't build the claim." });
    }
    setStep({ kind: "signing" });
    let raw: Uint8Array;
    try {
      const bytes = fromBase64(data.transaction);
      let tx: VersionedTransaction | Transaction;
      try {
        tx = VersionedTransaction.deserialize(bytes);
      } catch {
        tx = Transaction.from(bytes);
      }
      const signed = await signTransaction(tx);
      raw = signed.serialize();
    } catch {
      return setStep({ kind: "idle" }); // Declined in the wallet: nothing sent.
    }
    let sig: string | undefined;
    try {
      // Jupiter's docs send claims straight to Solana, not through /execute.
      sig = await connection.sendRawTransaction(raw, { maxRetries: 2 });
      setStep({ kind: "confirming", sig });
      const conf = await connection.confirmTransaction({ signature: sig, ...data.txMeta }, "confirmed");
      if (conf.value.err) throw new Error("failed");
      onClaimed(sig);
      for (let i = 0; i < 12; i++) {
        await onRefresh();
        await sleep(5_000);
      }
      setStep({ kind: "idle" });
    } catch {
      setStep({ kind: "error", message: "Didn't go through. Try again; it's also paid automatically after 24 hours.", sig });
    }
  }

  function downloadCsv() {
    const blob = new Blob([refundCsv(rows)], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `refunds-${promo.id}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
      <h2 className="font-semibold">Result</h2>
      <div className="mt-2 text-sm">
        {state === "before" && <p>Kickoff {kickoffLabel(promo.kickoff)}. Cover: {contracts.toFixed(2)} contracts.</p>}
        {state === "live" && <p>Match on. The result comes after full time.</p>}
        {state === "awaiting" && (
          <p>
            Full time. Waiting for the market to confirm the result; this can take a while and isn&rsquo;t a fault.{" "}
            <button type="button" className="underline" onClick={() => onRefresh()}>Check now</button>
          </p>
        )}
        {state === "happened" && (
          <>
            <p className="text-lg font-semibold">It&rsquo;s &ldquo;{promo.outcome}&rdquo;. Your cover pays ${payoutUsd.toFixed(2)}.</p>
            {money.claimable ? (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <WalletMultiButton />
                {connected && (
                  <button
                    type="button"
                    onClick={claim}
                    disabled={step.kind !== "idle" && step.kind !== "error"}
                    className="rounded-md bg-[var(--accent)] px-4 py-2 font-medium text-[var(--accent-ink)] disabled:opacity-60"
                  >
                    {step.kind === "building" ? "Preparing…" : step.kind === "signing" ? "Waiting for your wallet…" : step.kind === "confirming" ? "Confirming…" : "Claim payout"}
                  </button>
                )}
              </div>
            ) : (
              <p className="mt-1 text-[var(--muted)]">The payout can be claimed once the market finishes settling.</p>
            )}
            <p className="mt-2 text-xs text-[var(--muted)]">If you don&rsquo;t claim, it is paid to your wallet automatically after 24 hours.</p>
            {step.kind === "confirming" && <p className="mt-2">Sent: <Tx sig={step.sig} /></p>}
            {step.kind === "error" && (
              <p className="mt-2 text-[var(--warn)]">{step.message}{step.sig && <> (<Tx sig={step.sig} />)</>}</p>
            )}
          </>
        )}
        {state === "paid" && (
          <p className="text-lg font-semibold">
            Paid: ${payoutUsd.toFixed(2)} to your wallet{promo.claimSig && <> · <Tx sig={promo.claimSig} /></>}.
          </p>
        )}
        {state === "didnt" && <p className="text-lg font-semibold">It wasn&rsquo;t &ldquo;{promo.outcome}&rdquo;. No refunds owed.</p>}
        {state === "cancelled" && (
          <p className="text-lg font-semibold">Match cancelled. The cover is refunded to your wallet. No refunds owed under the promo terms.</p>
        )}
      </div>

      {settled && (
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 rounded-lg border border-[var(--line)] p-4 text-sm">
          <dt className="text-[var(--muted)]">Cover cost</dt><dd>{naira(sum.coverCostNgn)}</dd>
          <dt className="text-[var(--muted)]">Payout</dt><dd>{naira(sum.payoutNgn)}</dd>
          <dt className="text-[var(--muted)]">Refunds owed</dt><dd>{naira(sum.refundsNgn)}</dd>
          <dt className="font-semibold">Net cost of the promo</dt><dd className="font-semibold">{naira(sum.netNgn)}</dd>
          <dt className="text-[var(--muted)]">Without cover it would have been</dt><dd>{naira(sum.withoutCoverNgn)}</dd>
        </dl>
      )}
      {pays && sum.surplusNgn > 0 && (
        <p className="mt-2 text-sm text-[var(--muted)]">
          Cover paid {naira(sum.surplusNgn)} more than your refunds because you took fewer orders than the cap.
        </p>
      )}
      {state === "cancelled" && (
        <p className="mt-2 text-xs text-[var(--muted)]">Whether fees are refunded on a cancelled market is still to be confirmed with Jupiter.</p>
      )}

      {pays && (
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <h3 className="font-medium">Refunds to pay ({rows.length})</h3>
            {rows.length > 0 && (
              <button type="button" onClick={downloadCsv} className="rounded border border-[var(--line)] px-2 py-1 text-xs">Download CSV</button>
            )}
          </div>
          <ul className="mt-2 divide-y divide-[var(--line)] text-sm">
            {rows.map((r, i) => (
              <li key={i} className="flex justify-between py-1">
                <span>{r.customer}</span>
                <span>{naira(r.refundNgn)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm font-semibold">Total {naira(refundsNgn)}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">Pay refunds the way you usually pay customers. Promo Cover doesn&rsquo;t pay them.</p>
        </div>
      )}
    </section>
  );
}
