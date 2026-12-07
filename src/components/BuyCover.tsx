"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL, VersionedTransaction } from "@solana/web3.js";
import { Check, CircleCheck } from "lucide-react";
import { depositUsd, estimateFeeUsd } from "@/lib/cover";
import type { BuyEntry } from "@/lib/promo";
import { count, naira, outcomePhrase, short, usd } from "@/lib/format";
import { Button, Details, ExternalLink, Notice, Rows, Sheet, Spinner, cn } from "./ui";
import OpenInWallet, { SET_UP_IN_WALLET } from "./OpenInWallet";

export { short };

// The wallet button reads window; render it on the client only.
export const WalletMultiButton = dynamic(
  () => import("@solana/wallet-adapter-react-ui").then((m) => m.WalletMultiButton),
  { ssr: false },
);

/** Below this, a shop may not cover network fees and account rent. To verify on the first real buy. */
const MIN_SOL = 0.01;
/** A built order's price is only good for a short while. */
const PRICE_TTL_MS = 60_000;

/** Warns when the connected wallet has too little SOL to pay network fees. */
export function LowSolWarning({ className }: { className?: string }) {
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
    <Notice title="Add a little SOL for network fees" className={className}>
      This wallet has {sol.toFixed(4)} SOL. Add about {MIN_SOL} SOL, or the transaction will fail.
    </Notice>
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
  /** Where the figures came from. Real orders are always Jupiter's; the demo falls back to an estimate. */
  source?: "jupiter" | "estimate";
};

/** The System Program address: Jupiter quotes an order for it but returns no transaction to sign. */
const DEMO_OWNER = "11111111111111111111111111111111";

type Step =
  | { kind: "idle" }
  | { kind: "building" }
  | { kind: "preview"; p: Preview; at: number }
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
  ngnPerUsd: number;
};

const toBase64 = (b: Uint8Array) => btoa(Array.from(b, (c) => String.fromCharCode(c)).join(""));
const fromBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The buy flow in a sheet: connect → exact price → sign → fill → covered. */
export default function BuyCover({
  open,
  onClose,
  target,
  title,
  onBought,
  onCovered,
  demo = false,
}: {
  open: boolean;
  onClose: () => void;
  target: CoverTarget;
  title: string;
  /** Called once the order is submitted, and again when its fill status is known. */
  /** `fill` is the quoted order a demo pretends was filled, so its position matches the quote. */
  onBought?: (positionPubkey: string, buy: BuyEntry, fill?: { contracts: number; feeUsd: number }) => void;
  /** "Next: write the receipt" after a fill. */
  onCovered?: () => void;
  /** Demo mode: no wallet, nothing signed or sent; the steps are simulated. */
  demo?: boolean;
}) {
  const wallet = useWallet();
  const { publicKey, signTransaction } = wallet;
  const connected = demo || wallet.connected;
  const [step, setStep] = useState<Step>({ kind: "idle" });
  const [now, setNow] = useState(() => Date.now());
  const deposit = depositUsd(target.buyContracts, target.priceUsd);
  const ngn = (u: number) => naira(u * target.ngnPerUsd);
  const busy = step.kind === "building" || step.kind === "signing" || step.kind === "filling";

  useEffect(() => {
    if (step.kind !== "preview") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [step.kind]);

  async function preview() {
    if (demo) {
      setStep({ kind: "building" });
      // The same server route a wallet uses, with the system address as owner: Jupiter quotes the order
      // (contracts, fee, payout) but builds no transaction, so nothing can be signed or spent.
      const res = await fetch("/api/cover/build", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ownerPubkey: DEMO_OWNER,
          eventId: target.eventId,
          marketId: target.marketId,
          depositUsd: deposit,
          neededContracts: target.neededContracts,
        }),
      }).catch(() => null);
      const data = res?.ok ? await res.json().catch(() => null) : null;
      const positionPubkey = `demo-position-${target.marketId}`;
      let p: Preview;
      if (data && Number(data.contracts) > 0) {
        p = { ...(data as Preview), transaction: "", context: null, orderPubkey: null, positionPubkey, source: "jupiter" };
      } else {
        // Jupiter unreachable (or a blocked region): our own estimate, labelled as one.
        const feeUsd = estimateFeeUsd(target.buyContracts, target.priceUsd);
        p = { transaction: "", context: null, orderPubkey: null, positionPubkey, contracts: target.buyContracts, costUsd: deposit - feeUsd, feeUsd, payoutUsd: target.buyContracts, source: "estimate" };
      }
      setNow(Date.now());
      return setStep({ kind: "preview", p, at: Date.now() });
    }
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
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) return setStep({ kind: "error", message: data.error ?? "The market is busy. Try again in a minute." });
    setNow(Date.now());
    setStep({ kind: "preview", p: data as Preview, at: Date.now() });
  }

  async function buy(p: Preview) {
    if (demo) {
      setStep({ kind: "signing", p });
      await sleep(1400);
      const entry: BuyEntry = { orderPubkey: null, signature: null, depositUsd: deposit, at: new Date().toISOString(), status: "submitted" };
      onBought?.(p.positionPubkey, entry);
      setStep({ kind: "filling", p, signature: null });
      await sleep(2200);
      onBought?.(p.positionPubkey, { ...entry, status: "filled" }, { contracts: p.contracts, feeUsd: p.feeUsd });
      return setStep({ kind: "done", p, signature: null, status: "filled" });
    }
    if (!signTransaction) return setStep({ kind: "error", message: "This wallet can't sign transactions." });
    setStep({ kind: "signing", p });
    let signed: VersionedTransaction;
    try {
      signed = await signTransaction(VersionedTransaction.deserialize(fromBase64(p.transaction)));
    } catch {
      return setStep({ kind: "preview", p, at: Date.now() - PRICE_TTL_MS }); // Declined: nothing sent; ask for a fresh price.
    }
    const res = await fetch("/api/cover/execute", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ signedTransaction: toBase64(signed.serialize()), context: p.context }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) return setStep({ kind: "error", message: data.error ?? "Submission failed. Check your wallet history before trying again.", signature: data.signature });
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

  const close = () => {
    if (busy) return;
    if (step.kind === "done" || step.kind === "error") setStep({ kind: "idle" });
    onClose();
  };

  const expired = step.kind === "preview" && now - step.at >= PRICE_TTL_MS;
  const secondsLeft = step.kind === "preview" ? Math.max(0, Math.ceil((PRICE_TTL_MS - (now - step.at)) / 1000)) : 0;

  return (
    <Sheet open={open} onClose={close} title={step.kind === "done" && step.status === "filled" ? "You’re covered" : title} dismissible={!busy}>
      {/* 1. Connect */}
      {!connected && (
        <div className="space-y-4">
          <p className="text-[15px] leading-relaxed">
            Cover is bought from <strong>your own wallet</strong> with USDC. You approve it there; Keeper never holds your
            money.
          </p>
          <Summary target={target} deposit={deposit} />
          <div className="flex justify-center pt-1">
            <WalletMultiButton />
          </div>
          <OpenInWallet path="/new" note={SET_UP_IN_WALLET} />
          <Details summary="Don’t have USDC on Solana?">
            <p className="text-sm leading-relaxed text-muted">
              Buy USDC on an exchange you already use and withdraw it to your Solana wallet (Phantom or Solflare) on the Solana
              network. Keep a little SOL in the wallet too, for network fees.
            </p>
          </Details>
        </div>
      )}

      {/* 2. Connected, before a price */}
      {connected && (step.kind === "idle" || step.kind === "building") && (
        <div className="space-y-4">
          <Summary target={target} deposit={deposit} />
          {!demo && <LowSolWarning />}
          <Button size="lg" block loading={step.kind === "building"} onClick={preview}>
            {step.kind === "building" ? "Asking the market for an exact price…" : "Get the exact price"}
          </Button>
          <p className="text-center text-xs text-muted">
            {demo ? "Demo: Jupiter quotes the real order, nothing is bought." : "Nothing is spent until you approve it in your wallet."}
          </p>
        </div>
      )}

      {/* 3. Exact price */}
      {connected && (step.kind === "preview" || step.kind === "signing") && (
        <div className="space-y-4">
          <div className="rounded-card bg-card p-5">
            <p className="text-[13px] text-muted">You pay now</p>
            <p className="mt-0.5 text-[40px] font-bold leading-none tracking-[-0.03em] tabular-nums">{usd(deposit)}</p>
            <p className="mt-1 text-sm text-muted">about {ngn(deposit)}, fee included</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border-2 border-brand bg-brand-wash p-4">
              <p className="text-[13px] font-semibold text-brand-ink">If {outcomePhrase(target.outcome)}</p>
              <p className="mt-1 text-xl font-bold tabular-nums">{usd(step.p.payoutUsd)}</p>
              <p className="text-[12.5px] text-brand-ink">about {ngn(step.p.payoutUsd)}, to your wallet for the refunds</p>
            </div>
            <div className="rounded-2xl border border-line bg-card p-4">
              <p className="text-[13px] font-semibold text-muted">If not</p>
              <p className="mt-1 text-xl font-bold">₦0 owed</p>
              <p className="text-[12.5px] text-muted">no refunds to pay</p>
            </div>
          </div>
          <Details summary="Details">
            <Rows
              rows={[
                ["Contracts", step.p.contracts.toFixed(2)],
                ["Fee (included)", usd(step.p.feeUsd)],
                ["Quoted by", step.p.source === "estimate" ? "Keeper’s estimate (Jupiter didn’t answer)" : "Jupiter"],
                ["Pays out if it happens", usd(step.p.payoutUsd)],
                ["Position", short(step.p.positionPubkey)],
              ]}
            />
          </Details>
          {!demo && <LowSolWarning />}
          {expired ? (
            <Button size="lg" block variant="secondary" onClick={preview}>
              Get a new price
            </Button>
          ) : (
            <Button size="lg" block loading={step.kind === "signing"} onClick={() => step.kind === "preview" && buy(step.p)}>
              {step.kind === "signing" ? (demo ? "Approving (demo)…" : "Approve in your wallet…") : `Approve ${usd(deposit)} in wallet${demo ? " (demo)" : ""}`}
            </Button>
          )}
          <p className="text-center text-xs text-muted">
            {expired ? "Prices move, so this one has expired." : step.kind === "preview" ? `Price held for ${secondsLeft}s. ` : ""}
            {demo ? (step.p.source === "estimate" ? "Demo: an estimate, Jupiter didn’t answer. No money moves." : "Demo: Jupiter’s real quote. No money moves.") : "Real USDC on Solana. Not financial advice."}
          </p>
        </div>
      )}

      {/* 4. Tracking */}
      {step.kind === "filling" && (
        <div className="space-y-5">
          <ol className="space-y-3">
            <TimelineItem done>Approved in your wallet{demo && " (demo)"}</TimelineItem>
            <TimelineItem done>
              Sent to the market{step.signature && <> · <ExternalLink href={`https://solscan.io/tx/${step.signature}`}>view</ExternalLink></>}
            </TimelineItem>
            <TimelineItem active>Filling your order… usually under a minute</TimelineItem>
          </ol>
          <p className="text-sm text-muted">Keep this open. You can close it once the order fills.</p>
        </div>
      )}

      {/* 5. Result */}
      {step.kind === "done" && (
        <div className="space-y-4">
          {step.status === "filled" ? (
            <>
              <div className="flex flex-col items-center rounded-card bg-brand-wash px-5 py-6 text-center">
                <CircleCheck aria-hidden className="size-12 text-brand-ink" strokeWidth={1.75} />
                <p className="mt-3 text-lg font-bold">Your promo is covered{demo && " (demo)"}</p>
                <p className="mt-1 text-sm text-brand-ink">
                  If {outcomePhrase(target.outcome)}, about {count(Math.floor(step.p.payoutUsd))} USDC ({ngn(step.p.payoutUsd)}) comes to your wallet for the refunds.
                </p>
              </div>
              <Button size="lg" block onClick={() => { setStep({ kind: "idle" }); onClose(); onCovered?.(); }}>
                Next: give customers a receipt
              </Button>
            </>
          ) : step.status === "failed" ? (
            <Notice tone="danger" title="The order didn’t fill">
              Your deposit should be back in your wallet. Check it before trying again.
            </Notice>
          ) : (
            <Notice tone="info" title="Sent. The fill is still being confirmed">
              Your cover status updates on the promo page in a moment.
            </Notice>
          )}
          {step.signature && (
            <p className="text-center text-sm">
              <ExternalLink href={`https://solscan.io/tx/${step.signature}`}>See the purchase on Solana</ExternalLink>
            </p>
          )}
          {step.status !== "filled" && (
            <Button size="lg" block variant="secondary" onClick={close}>
              Back to the promo
            </Button>
          )}
        </div>
      )}

      {step.kind === "error" && (
        <div className="space-y-4">
          <Notice tone="danger" title="That didn’t work">
            {step.message}
            {step.signature && <> <ExternalLink href={`https://solscan.io/tx/${step.signature}`}>Transaction</ExternalLink></>}
          </Notice>
          <Button size="lg" block variant="secondary" onClick={() => setStep({ kind: "idle" })}>
            Try again
          </Button>
        </div>
      )}
    </Sheet>
  );
}

function Summary({ target, deposit }: { target: CoverTarget; deposit: number }) {
  return (
    <div className="rounded-card bg-card p-4 text-sm">
      <Rows
        rows={[
          ["Pays your refunds if", outcomePhrase(target.outcome)],
          ["Covers up to", naira(target.buyContracts * target.ngnPerUsd)],
          ["Estimated cost", `${usd(deposit)} · about ${naira(deposit * target.ngnPerUsd)}`],
        ]}
      />
    </div>
  );
}

function TimelineItem({ done, active, children }: { done?: boolean; active?: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 text-[15px]">
      <span
        className={cn(
          "grid size-7 shrink-0 place-items-center rounded-full",
          done ? "bg-brand text-white" : active ? "bg-brand-wash text-brand-ink" : "bg-fill text-muted",
        )}
      >
        {done ? <Check className="size-4" strokeWidth={3} /> : active ? <Spinner className="size-3.5" /> : null}
      </span>
      <span className={cn(!done && !active && "text-muted")}>{children}</span>
    </li>
  );
}

export function Tx({ sig }: { sig: string }) {
  return <ExternalLink href={`https://solscan.io/tx/${sig}`}>{short(sig)}</ExternalLink>;
}
