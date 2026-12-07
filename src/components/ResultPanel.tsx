"use client";

import { useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { Transaction, VersionedTransaction } from "@solana/web3.js";
import { Download } from "lucide-react";
import type { PromoRecord } from "@/lib/promo";
import { voucherDays } from "@/lib/promo";
import { refundCsv, refundList, summary, type ResultState } from "@/lib/result";
import { kickoffLabel, naira, outcomePhrase, usd } from "@/lib/format";
import { Tx, WalletMultiButton } from "./BuyCover";
import { Badge, Button, Card, Kicker, Notice, Rows } from "./ui";
import OpenInWallet, { SET_UP_IN_WALLET } from "./OpenInWallet";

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

export default function ResultPanel({
  promo,
  state,
  money,
  contracts,
  onRefresh,
  onClaimed,
  score = null,
}: {
  promo: PromoRecord;
  state: ResultState;
  money: PositionMoney;
  contracts: number;
  onRefresh: () => Promise<void>;
  onClaimed: (sig: string) => void;
  /** "Spurs 1–2 Arsenal" from ESPN, when known. */
  score?: string | null;
}) {
  const { connection } = useConnection();
  const { publicKey, signTransaction, connected } = useWallet();
  const [step, setStep] = useState<ClaimStep>({ kind: "idle" });

  const rows = refundList(promo.orders, promo.refundPerOrderNgn, promo.maxOrders, promo.minSpendNgn ?? 0);
  const vd = voucherDays(promo);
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
  const what = outcomePhrase(promo.outcomeName ?? promo.outcome);

  async function claim() {
    if (promo.demo) {
      setStep({ kind: "signing" });
      await sleep(1400);
      onClaimed("demo-claim");
      return setStep({ kind: "idle" });
    }
    if (!publicKey || !signTransaction || !promo.positionPubkey) return;
    setStep({ kind: "building" });
    const res = await fetch("/api/cover/claim", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ positionPubkey: promo.positionPubkey, ownerPubkey: publicKey.toBase58() }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) {
      if (data.claimed) await onRefresh();
      return setStep({ kind: "error", message: data.error ?? "Couldn't prepare the claim." });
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
    const blob = new Blob([refundCsv(rows, vd > 0 ? "voucher" : "cash")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `refunds-${promo.id}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="space-y-4">
      <Card tone={state === "happened" ? "brand" : "default"}>
        {score && state !== "before" && <p className="mb-3 text-[13px] font-semibold tabular-nums text-muted">{score}</p>}
        {state === "before" && <p className="font-semibold">Kickoff {kickoffLabel(promo.kickoff)}.</p>}
        {state === "live" && (
          <>
            <Badge tone="covered">Match on</Badge>
            <p className="mt-3 text-xl font-bold tracking-tight">The result comes after full time.</p>
            <p className="mt-1 text-sm text-muted">Full time is 90 minutes plus stoppage. No extra time or penalties.</p>
          </>
        )}
        {state === "awaiting" && (
          <>
            <Badge>Full time</Badge>
            <p className="mt-3 text-xl font-bold tracking-tight">Waiting for the market to confirm the result</p>
            <p className="mt-1 text-sm text-muted">This can take a while after the final whistle. Nothing is wrong.</p>
            <Button variant="secondary" size="sm" className="mt-4" onClick={() => onRefresh()}>
              Check now
            </Button>
          </>
        )}
        {state === "happened" && (
          <>
            <Kicker className="text-brand-ink">{what.startsWith("it’s") ? "It’s" + what.slice(4) : `Result: ${what}`}</Kicker>
            <p className="mt-1 text-[34px] font-bold leading-tight tracking-[-0.03em] tabular-nums">Your cover pays {usd(payoutUsd)}</p>
            <p className="mt-1 text-sm text-muted">About {naira(payoutUsd * promo.ngnPerUsd)}, for {naira(refundsNgn)} of {vd > 0 ? "vouchers" : "refunds"}.</p>
            {money.claimable ? (
              <div className="mt-5 space-y-3">
                {connected || promo.demo ? (
                  <Button
                    size="lg"
                    block
                    onClick={claim}
                    loading={step.kind === "building" || step.kind === "signing" || step.kind === "confirming"}
                  >
                    {step.kind === "building"
                      ? "Preparing…"
                      : step.kind === "signing"
                        ? promo.demo
                          ? "Claiming (demo)…"
                          : "Approve in your wallet…"
                        : step.kind === "confirming"
                          ? "Confirming…"
                          : `Claim payout to my wallet${promo.demo ? " (demo)" : ""}`}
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
            ) : (
              <p className="mt-4 text-sm text-muted">You can claim once the market finishes settling.</p>
            )}
            <p className="mt-3 text-xs text-muted">If you don&rsquo;t claim, it&rsquo;s paid to your wallet automatically after 24 hours.</p>
            {step.kind === "confirming" && <p className="mt-2 text-sm">Sent: <Tx sig={step.sig} /></p>}
            {step.kind === "error" && (
              <Notice tone="danger" className="mt-3">
                {step.message}
                {step.sig && <> <Tx sig={step.sig} /></>}
              </Notice>
            )}
          </>
        )}
        {state === "paid" && (
          <>
            <Badge tone="covered">Paid</Badge>
            <p className="mt-3 text-[30px] font-bold leading-tight tracking-[-0.03em] tabular-nums">{usd(payoutUsd)} is in your wallet</p>
            <p className="mt-1 text-sm text-muted">
              Now pay your customers back the usual way.{promo.claimSig && !promo.demo && <> <Tx sig={promo.claimSig} /></>}
            </p>
          </>
        )}
        {state === "didnt" && (
          <>
            <Kicker>Final result</Kicker>
            <p className="mt-1 text-[30px] font-bold leading-tight tracking-[-0.03em]">It wasn&rsquo;t {what}.</p>
            <p className="mt-1 text-sm text-muted">No refunds owed. The cover did its job: your worst case was fixed.</p>
          </>
        )}
        {state === "cancelled" && (
          <>
            <Kicker>Match cancelled</Kicker>
            <p className="mt-1 text-[26px] font-bold leading-tight tracking-[-0.03em]">The promo is void</p>
            <p className="mt-1 text-sm text-muted">The cover is refunded to your wallet. No refunds owed under the promo terms.</p>
            <p className="mt-2 text-xs text-muted">Whether fees come back on a cancelled market is still to be confirmed with Jupiter.</p>
          </>
        )}
      </Card>

      {settled && (
        <Card>
          <Kicker>What the promo cost</Kicker>
          <Rows
            className="mt-2"
            rows={[
              ["Cover cost", naira(sum.coverCostNgn)],
              ["Payout", naira(sum.payoutNgn)],
              [vd > 0 ? "Vouchers due" : "Refunds owed", naira(sum.refundsNgn)],
              [
                <span key="n" className="font-semibold text-ink">{sum.netNgn < 0 ? "Left over after refunds" : "Net cost"}</span>,
                <span key="v" className="text-lg">{naira(Math.abs(sum.netNgn))}</span>,
              ],
              ["Without cover it would be", naira(sum.withoutCoverNgn)],
            ]}
          />
          {pays && sum.surplusNgn > 0 && (
            <p className="mt-3 text-[13px] text-muted">
              Cover paid {naira(sum.surplusNgn)} more than your {vd > 0 ? "vouchers" : "refunds"}{" "}
              {rows.length < promo.maxOrders
                ? "because you took fewer orders than the cap."
                : "because cover is bought in whole $1 shares, rounded up."}
            </p>
          )}
        </Card>
      )}

      {pays && (
        <Card>
          <div className="flex items-center justify-between gap-3">
            <div>
              <Kicker>{vd > 0 ? "Vouchers due" : "Refunds to pay"}</Kicker>
              <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight">{naira(refundsNgn)}</p>
            </div>
            {rows.length > 0 && (
              <Button variant="secondary" size="sm" onClick={downloadCsv}>
                <Download className="size-4" /> CSV
              </Button>
            )}
          </div>
          <ul className="mt-3 divide-y divide-line text-sm">
            {rows.map((r, i) => (
              <li key={i} className="flex justify-between gap-3 py-2.5">
                <span className="min-w-0 truncate">{r.customer}</span>
                <span className="font-semibold tabular-nums">{naira(r.refundNgn)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">{vd > 0
              ? `Give each winner their voucher for their next visit. They expire ${vd} days after the match. Keeper doesn’t pay them.`
              : "Pay refunds the way you usually pay customers. Keeper doesn’t pay them."}</p>
        </Card>
      )}
    </div>
  );
}
