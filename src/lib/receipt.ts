// Server-side reading of a promo receipt: find the pc2 memo in a transaction,
// gather what Solana, Jupiter and the FX feed say about its cover, and hand
// the facts to judgeReceipt (verdict.ts), which decides. Every call here is
// bounded and time-limited; a failed read becomes "unavailable", never "covered".

import { Connection, PublicKey, type ParsedTransactionWithMeta } from "@solana/web3.js";
import { getEvent, getMarket, getPosition, isNotFound, type Market } from "./jupiter";
import { ngnPerUsd } from "./fx";
import { MEMO_PROGRAM_ID, MEMO_TAG, parseMemo, type MemoTerms } from "./promo";
import { judgeReceipt, matchFacts, type Judgement, type MatchFacts } from "./verdict";

export type ReceiptView =
  | { kind: "not-found" }
  | { kind: "confirming" }
  | { kind: "unavailable" }
  | {
      kind: "ok";
      terms: MemoTerms;
      signer: string;
      blockTime: number | null;
      judgement: Judgement;
      market: Pick<Market, "title" | "status" | "result" | "rulesPrimary"> | null;
    };

const SIG = /^[1-9A-HJ-NP-Za-km-z]{80,90}$/;
/** How many of the signer's latest transactions are searched for other receipts on the same cover. */
export const HISTORY_WINDOW = 100;
/** Most candidate receipts fetched in full; more than this and the cover can't be confirmed. */
const MAX_CANDIDATES = 20;
const TIMEOUT_MS = 8_000;

export function isSignature(id: string): boolean {
  return SIG.test(id);
}

function within<T>(p: Promise<T>, ms = TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), ms);
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

const feePayer = (tx: ParsedTransactionWithMeta) => tx.transaction.message.accountKeys[0]?.pubkey.toBase58();

/** Keeper memos in a transaction, in order. The parsed form of a memo instruction is its text. */
function memosOf(tx: ParsedTransactionWithMeta): MemoTerms[] {
  const out: MemoTerms[] = [];
  for (const ix of tx.transaction.message.instructions) {
    if (ix.programId.toBase58() !== MEMO_PROGRAM_ID) continue;
    const text = "parsed" in ix && typeof ix.parsed === "string" ? ix.parsed : null;
    const t = text ? parseMemo(text) : null;
    if (t) out.push(t);
  }
  return out;
}

/**
 * Other receipts the signer wrote for the same position, from its latest
 * HISTORY_WINDOW transactions. Null when that can't be read in full: the RPC
 * failed, this receipt is older than the window, or there are too many to check.
 */
async function otherReceipts(rpc: Connection, signer: string, sig: string, position: string): Promise<MemoTerms[] | null> {
  try {
    const infos = await within(rpc.getSignaturesForAddress(new PublicKey(signer), { limit: HISTORY_WINDOW }, "confirmed"));
    if (!infos.some((i) => i.signature === sig)) return null;
    // The RPC returns each transaction's memo text, so only likely receipts are fetched in full.
    const candidates = infos
      .filter((i) => i.signature !== sig && !i.err && i.memo?.includes(`${MEMO_TAG}|`) && i.memo.includes(`|p=${position}|`))
      .map((i) => i.signature);
    if (candidates.length === 0) return [];
    if (candidates.length > MAX_CANDIDATES) return null;
    const txs = await within(rpc.getParsedTransactions(candidates, { maxSupportedTransactionVersion: 0, commitment: "confirmed" }));
    const out: MemoTerms[] = [];
    for (const tx of txs) {
      if (!tx) return null;
      // Only receipts this wallet paid for and signed count; anyone can mention a wallet in their own transaction.
      if (tx.meta?.err || feePayer(tx) !== signer) continue;
      for (const t of memosOf(tx)) if (t.p === position) out.push(t);
    }
    return out;
  } catch {
    return null;
  }
}

/** The match behind a receipt's market: its result markets and kickoff, re-read from Jupiter. */
async function matchOf(m: Market | null | "unavailable", apiKey?: string): Promise<MatchFacts | null | "unavailable"> {
  if (m === "unavailable") return "unavailable";
  if (!m?.eventId) return null;
  try {
    const ev = await within(getEvent(m.eventId, apiKey));
    return ev ? matchFacts(ev) : null;
  } catch {
    return "unavailable";
  }
}

export async function readReceipt(sig: string, apiKey?: string): Promise<ReceiptView> {
  if (!isSignature(sig)) return { kind: "not-found" };
  const rpc = new Connection(process.env.RPC_URL || "https://api.mainnet-beta.solana.com", "confirmed");
  const tx = await within(rpc.getParsedTransaction(sig, { maxSupportedTransactionVersion: 0, commitment: "confirmed" }));
  if (!tx) {
    // Not readable yet: it's confirming only if Solana knows the signature at all. A made-up one is not found.
    const st = await within(rpc.getSignatureStatuses([sig], { searchTransactionHistory: true }));
    return st.value[0] ? { kind: "confirming" } : { kind: "not-found" };
  }

  const signer = feePayer(tx);
  const terms = memosOf(tx)[0] ?? null;
  if (!terms || !signer || tx.meta?.err) return { kind: "not-found" };

  const marketRead = within(getMarket(terms.m, apiKey)).catch((e) => (isNotFound(e) ? null : ("unavailable" as const)));
  const [position, market, match, others, liveRate] = await Promise.all([
    within(getPosition(terms.p, apiKey)).catch(() => "unavailable" as const),
    marketRead.then((m) => (m === "unavailable" ? null : m)),
    marketRead.then((m) => matchOf(m, apiKey)),
    otherReceipts(rpc, signer, sig, terms.p),
    within(ngnPerUsd(), 5_000).catch(() => null),
  ]);
  const judgement = await judgeReceipt({ terms, signer, match, position, others, liveRate });

  return {
    kind: "ok",
    terms,
    signer,
    blockTime: tx.blockTime ?? null,
    judgement,
    market: market ? { title: market.title, status: market.status, result: market.result, rulesPrimary: market.rulesPrimary ?? "" } : null,
  };
}
