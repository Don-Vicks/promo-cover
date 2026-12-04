# Promo Cover: build plan (3–8 Dec 2026)

Entry: Solana Perps & Prediction Markets hackathon, main track. Submit by **Tue 8 Dec 18:00 WAT**; the hard close is 22:00 WAT.

## The product in one line
A shop runs "free if Arsenal win". Promo Cover shows the most it can lose, then caps that by buying the result on a live prediction market through Jupiter. The shop's customers never touch crypto.

## Why it's real
- **Brands already pay for this off-chain.**
  - Forme hedged a World Cup cashback promo on Kalshi through PlayAbly.
  - EGOHOME covered a possible $55k payout for $2.5k.
  - Kalshi says about 500 small businesses use it as "microinsurance".
- **Promo Cover is the self-serve version** for shops outside the US. It runs on Solana and uses Polymarket liquidity through Jupiter.
- **The honest economics:** cover costs about price × cap, so it doesn't save money on average. It turns an open-ended risk into a fixed cost paid before kickoff. Cover is cheapest on less likely outcomes (a draw, an underdog win, "win by 2+").

## Verified facts (3 Dec)
- **Reaching the API:** `api.jup.ag/prediction/v1` answers from Nigeria without a key. The keyless limit is 0.5 requests/s. Jupiter blocks only US and South Korea IPs.
- **Football markets:** a match is one event with about 230 binary markets. The full-time result is three Yes/No markets: home win, draw, away win.
  - Spread and half-time markets reuse the team names as titles.
  - The app therefore matches on the rule text `If <team> wins, this market will resolve to "Yes"`. This is tested against a real fixture.
- **Prices** are in micro-USD (1,000,000 = $1). A winning contract pays $1. The minimum order is $5.
- **Fees** are charged on fills and are highest near 50¢. The docs' example is 100 contracts at $0.25 for $1.32; the quote uses a model fitted to it.
- **Order flow:**
  1. `POST /orders` with ownerPubkey, marketId, isYes, isBuy, depositAmount and depositMint returns a base64 transaction.
  2. The wallet signs it, and the app sends it.
  3. Keepers fill the order; the app polls `GET /orders/status/{orderPubkey}`.
- **After the match:** `POST /positions/{pubkey}/claim`. Keepers auto-claim after 24 h, and a cancelled market is refunded automatically.

## Done (3 Dec)
- Repo, with dependencies installed offline from the pnpm store.
- `src/lib/jupiter.ts`: lists EPL and UCL matches and picks the result markets.
- `src/lib/cover.ts`: quote, fee estimate, incremental top-up and the $5 minimum.
- 6/6 tests passing (`pnpm test`).
- Promo setup screen with live prices: match, outcome, refund per order, most orders, and ₦ per $1 from CoinGecko USDT/NGN. It shows the worst case without cover against the worst case with cover.

## Next
| Day | Work |
|---|---|
| Fri 4 | Wallet connect (Phantom or Solflare via Wallet Standard). Buy cover: `POST /orders` → sign → send → poll status. A $5 mainnet test on a real match. Promo record stored locally (JSON). |
| Sat 5 | Order log: the merchant enters each qualifying order (amount, customer phone or name), and cover tops up when the shortfall reaches $5. Cutoff before kickoff. Live score via `/events/{id}/score`. |
| Sun 6 | **Live run on Spurs v Arsenal (17:30 WAT)** with a real merchant if possible. After the result: claim the position, then produce a refund list in naira. Refunds are paid by the merchant's usual transfer. |
| Mon 7 | Settlement and claim on mainnet, with explorer links. Results screen. Polish. README. |
| Tue 8 | Pitch video (3 min) and technical video (5 min). Submit by 18:00 WAT. |

## Cut order if late
1. Live score.
2. Incremental top-up (buy the whole cap once instead).
3. Customer list (show the refund total only).

The core is never cut: quote → buy → claim on mainnet.

## Open questions
- Is a `/execute` call needed after signing, or is `sendRawTransaction` enough? The docs show both.
- Is the USDC deposit mint accepted directly, or only JupUSD for some markets?
- Polymarket's terms behind Jupiter, for users in Nigeria.
- Nigerian promo law: a chance-based promo may need an NLRC or state permit, and the FCCPC draft 2026 rules are pending. The app states this; it doesn't claim compliance.
- **Spending real money (about $5–20 USDC on mainnet) needs Victor's go-ahead each time.**
