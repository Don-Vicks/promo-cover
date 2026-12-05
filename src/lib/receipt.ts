// Server-side reading of a promo receipt from Solana: find the pc1 memo in a
// transaction and check it against the cover position on Jupiter.

import { Connection } from "@solana/web3.js";
import { getMarket, getPosition, positionContractsMicro, positionOwner, type Market } from "./jupiter";
import { coverage, MEMO_PROGRAM_ID, parseMemo, type Coverage, type MemoTerms } from "./promo";

export type ReceiptView =
  | { kind: "not-found" }
  | { kind: "confirming" }
  | {
      kind: "ok";
      terms: MemoTerms;
      signer: string;
      blockTime: number | null;
      cover:
        | { state: "covered"; coverage: Coverage }
        | { state: "not-covered-yet" }
        | { state: "mismatch"; reason: string }
        | { state: "unavailable" };
      market: Pick<Market, "title" | "status" | "result" | "rulesPrimary"> | null;
    };

const SIG = /^[1-9A-HJ-NP-Za-km-z]{80,90}$/;

export function isSignature(id: string): boolean {
  return SIG.test(id);
}

export async function readReceipt(sig: string, apiKey?: string): Promise<ReceiptView> {
  if (!isSignature(sig)) return { kind: "not-found" };
  const rpc = new Connection(process.env.RPC_URL || "https://api.mainnet-beta.solana.com", "confirmed");
  const tx = await rpc.getParsedTransaction(sig, { maxSupportedTransactionVersion: 0, commitment: "confirmed" });
  if (!tx) return { kind: "confirming" };

  const signer = tx.transaction.message.accountKeys[0]?.pubkey.toBase58();
  let terms: MemoTerms | null = null;
  for (const ix of tx.transaction.message.instructions) {
    if (ix.programId.toBase58() !== MEMO_PROGRAM_ID) continue;
    // The parsed form of a memo instruction is its text.
    const text = "parsed" in ix && typeof ix.parsed === "string" ? ix.parsed : null;
    if (text) terms = parseMemo(text);
    if (terms) break;
  }
  if (!terms || !signer || tx.meta?.err) return { kind: "not-found" };

  const [pos, market] = await Promise.all([
    getPosition(terms.p, apiKey).then((p) => ({ ok: true as const, p })).catch(() => ({ ok: false as const, p: null })),
    getMarket(terms.m, apiKey).catch(() => null),
  ]);

  let cover: Extract<ReceiptView, { kind: "ok" }>["cover"];
  if (!pos.ok) cover = { state: "unavailable" };
  else if (!pos.p) cover = { state: "not-covered-yet" };
  else if (positionOwner(pos.p) && positionOwner(pos.p) !== signer) cover = { state: "mismatch", reason: "The cover belongs to a different wallet than the receipt." };
  else if (pos.p.marketId && pos.p.marketId !== terms.m) cover = { state: "mismatch", reason: "The cover is on a different market than the receipt." };
  else if (pos.p.isYes === false) cover = { state: "mismatch", reason: "The cover is on the wrong side of the market." };
  else cover = { state: "covered", coverage: coverage(terms, positionContractsMicro(pos.p)) };

  return {
    kind: "ok",
    terms,
    signer,
    blockTime: tx.blockTime ?? null,
    cover,
    market: market ? { title: market.title, status: market.status, result: market.result, rulesPrimary: market.rulesPrimary ?? "" } : null,
  };
}
