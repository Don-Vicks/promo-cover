// Jupiter Prediction Markets API (beta). Docs: https://developers.jup.ag/docs/prediction
// Prices are in native units: 1_000_000 = $1.

export const JUP_BASE = "https://api.jup.ag/prediction/v1";
export const MICRO = 1_000_000;

export type Pricing = {
  buyYesPriceUsd: number;
  sellYesPriceUsd: number;
  buyNoPriceUsd: number;
  sellNoPriceUsd: number;
  volume: number;
};

export type Market = {
  marketId: string;
  title: string;
  status: "open" | "closed" | "cancelled";
  result: null | "yes" | "no";
  closeTime: number;
  outcomes: string[];
  rulesPrimary: string;
  pricing: Pricing;
  /** The match (event) this market belongs to. */
  eventId?: string;
};

export type PredictionEvent = {
  eventId: string;
  isActive: boolean;
  isLive: boolean;
  category: string;
  subcategory: string;
  metadata: { title: string; closeTime: string; league?: string; slug: string };
  beginAt: string;
  markets: Market[];
};

/** The three full-time result markets of a football match. */
export type MatchResult = {
  eventId: string;
  title: string;
  league: string;
  kickoff: Date;
  home: { team: string; market: Market };
  away: { team: string; market: Market };
  draw: Market | null;
};

// A full-time win market reads: `If Chelsea FC wins, this market will resolve to "Yes".`
// Same-titled decoys (spreads, half-time, "wins within the first 45 minutes")
// have different wording, so the title alone is not enough.
const WIN_RULE = /\bIf (.+?) wins, this market will resolve to "Yes"/;
/** Cover is bought before this many minutes to kickoff; later matches are hidden. */
export const CUTOFF_MINUTES = 30;

const DRAW_RULE = /\bIf the game ends in a draw, this market will resolve to "Yes"/;

export function isYesNo(m: Market): boolean {
  return m.outcomes.length === 2 && m.outcomes[0] === "Yes" && m.outcomes[1] === "No";
}

/** Pick the full-time win/draw/win markets out of an event's market list. */
export function findMatchResult(ev: PredictionEvent): MatchResult | null {
  const [homeName, awayName] = ev.metadata.title.split(/\s+vs\.?\s+/);
  if (!homeName || !awayName) return null;
  let home: Market | undefined;
  let away: Market | undefined;
  let draw: Market | null = null;
  for (const m of ev.markets) {
    if (!isYesNo(m)) continue;
    const win = WIN_RULE.exec(m.rulesPrimary);
    if (win) {
      if (win[1] === homeName && !home) home = m;
      else if (win[1] === awayName && !away) away = m;
      continue;
    }
    if (DRAW_RULE.test(m.rulesPrimary) && !draw) draw = m;
  }
  if (!home || !away) return null;
  return {
    eventId: ev.eventId,
    title: ev.metadata.title,
    league: ev.metadata.league ?? ev.subcategory ?? "",
    kickoff: new Date(Number(ev.beginAt) * 1000),
    home: { team: homeName, market: home },
    away: { team: awayName, market: away },
    draw,
  };
}

async function get<T>(path: string, apiKey?: string): Promise<T> {
  const res = await fetch(`${JUP_BASE}${path}`, {
    headers: apiKey ? { "x-api-key": apiKey } : {},
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Jupiter ${path}: ${res.status} ${await res.text()}`);
  return res.json() as Promise<T>;
}

/** The event with all its markets, re-read from Jupiter; null when it doesn't exist (400/404). */
export async function getEvent(eventId: string, apiKey?: string): Promise<PredictionEvent | null> {
  const res = await fetch(`${JUP_BASE}/events/${encodeURIComponent(eventId)}`, {
    headers: apiKey ? { "x-api-key": apiKey } : {},
    cache: "no-store",
  });
  if (res.status === 400 || res.status === 404) return null;
  if (!res.ok) throw new Error(`Jupiter /events: ${res.status} ${await res.text()}`);
  const r = (await res.json()) as PredictionEvent | { data: PredictionEvent };
  const ev = "data" in r ? r.data : r;
  return Array.isArray(ev?.markets) ? ev : { ...ev, markets: [] as Market[] };
}

/** True when Jupiter said the id doesn't exist, as opposed to failing. */
export function isNotFound(e: unknown): boolean {
  return e instanceof Error && /: (400|404) /.test(e.message);
}

/** Leagues listed for merchants; subcategory ids from the Jupiter API. */
export const LEAGUES = ["epl", "ucl"] as const;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let cache: { at: number; matches: MatchResult[] } | null = null;
const CACHE_MS = 120_000;

/**
 * Upcoming matches with a usable win/draw/win set, earliest first.
 * Each league response carries every side market (~10 MB), so results are
 * trimmed to the three result markets and cached in memory. Requests are
 * spaced out to stay under the keyless limit of 0.5 requests a second.
 */
export async function listMatches(apiKey?: string, now = Date.now()): Promise<MatchResult[]> {
  if (!cache || now - cache.at > CACHE_MS) {
    const all: MatchResult[] = [];
    for (const [i, league] of LEAGUES.entries()) {
      if (i > 0 && !apiKey) await sleep(2_100);
      const { data } = await get<{ data: PredictionEvent[] }>(
        `/events?category=sports&subcategory=${league}&includeMarkets=true&start=0&end=60`,
        apiKey,
      );
      for (const ev of data) {
        const m = findMatchResult(ev);
        if (m) all.push(m);
      }
    }
    cache = { at: now, matches: all };
  }
  return cache.matches
    .filter((m) => m.kickoff.getTime() - now > CUTOFF_MINUTES * 60_000)
    .sort((a, b) => a.kickoff.getTime() - b.kickoff.getTime());
}

export async function getMarket(marketId: string, apiKey?: string): Promise<Market> {
  const r = await get<Market | { data: Market }>(`/markets/${marketId}`, apiKey);
  return "data" in r ? r.data : r;
}

// ---- Buying cover ----------------------------------------------------------

export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

async function post<T>(path: string, body: unknown, apiKey?: string): Promise<T> {
  const res = await fetch(`${JUP_BASE}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...(apiKey ? { "x-api-key": apiKey } : {}) },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Jupiter ${path}: ${res.status} ${text}`);
  return JSON.parse(text) as T;
}

export type BuildOrderResponse = {
  transaction: string;
  txMeta?: { blockhash: string; lastValidBlockHeight: number };
  execution?: { context: unknown };
  order: {
    orderPubkey: string | null;
    positionPubkey: string;
    marketId: string;
    contractsDecimal?: string;
    orderCostUsd?: string;
    estimatedTotalFeeUsd?: string;
    payoutUsd?: string;
    newPayoutUsd?: string;
    maxBuyPriceUsd?: string | null;
  };
};

/** Unsigned USDC buy of YES contracts, sized by deposit (micro-USDC as a string). */
export function buildBuy(
  args: { ownerPubkey: string; marketId: string; depositMicro: string },
  apiKey?: string,
): Promise<BuildOrderResponse> {
  return post("/orders", {
    ownerPubkey: args.ownerPubkey,
    marketId: args.marketId,
    isYes: true,
    isBuy: true,
    depositAmount: args.depositMicro,
    depositMint: USDC_MINT,
  }, apiKey);
}

export type ExecuteResponse = { status: string; signature?: string | null; error?: string | null };

/** Submit a signed order with the build's execution context, unchanged. */
export function executeSigned(args: { signedTransaction: string; context?: unknown }, apiKey?: string): Promise<ExecuteResponse> {
  return post("/execute", args, apiKey);
}

export type OrderStatus = { status: string; latestEventType?: string; latestSignature?: string };

export function orderStatus(orderPubkey: string, apiKey?: string): Promise<OrderStatus> {
  return get(`/orders/status/${orderPubkey}`, apiKey);
}

// ---- Positions and events --------------------------------------------------

export type Position = {
  pubkey?: string;
  owner?: string;
  ownerPubkey?: string;
  marketId: string;
  isYes: boolean;
  contractsMicro?: string;
  contractsDecimal?: string;
  contracts?: string;
  claimable?: boolean;
  claimed?: boolean;
  /** Micro USD, as strings. */
  claimedUsd?: string;
  totalCostUsd?: string;
  feesPaidUsd?: string;
  payoutUsd?: string;
};

export type ClaimResponse = {
  transaction: string;
  txMeta: { blockhash: string; lastValidBlockHeight: number };
  position?: { positionPubkey: string; payoutAmountUsd?: string };
};

/** Unsigned transaction that claims a winning position's payout. */
export function buildClaim(positionPubkey: string, ownerPubkey: string, apiKey?: string): Promise<ClaimResponse> {
  return post(`/positions/${positionPubkey}/claim`, { ownerPubkey }, apiKey);
}

/** The position, or null when it doesn't exist yet (no cover bought). */
export async function getPosition(pubkey: string, apiKey?: string): Promise<Position | null> {
  const res = await fetch(`${JUP_BASE}/positions/${pubkey}`, {
    headers: apiKey ? { "x-api-key": apiKey } : {},
    cache: "no-store",
  });
  if (res.status === 404 || res.status === 400) return null;
  if (!res.ok) throw new Error(`Jupiter /positions: ${res.status} ${await res.text()}`);
  const r = (await res.json()) as Position | { data: Position };
  return "data" in r ? r.data : r;
}

export function positionOwner(p: Position): string | undefined {
  return p.ownerPubkey ?? p.owner;
}

export function positionContractsMicro(p: Position): number {
  if (p.contractsMicro) return Number(p.contractsMicro);
  if (p.contractsDecimal) return Math.round(Number(p.contractsDecimal) * MICRO);
  return Number(p.contracts ?? 0) * MICRO;
}
