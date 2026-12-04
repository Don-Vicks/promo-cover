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

## Weak spots and the fix for each (4 Dec)
| Weak spot a judge could raise | Fix |
|---|---|
| "It's just a UI over Jupiter." | Ship our own logic that Jupiter doesn't have, and show it in the technical video: (1) **cover sizing** to the refund cap in naira, (2) **top-ups** as orders arrive, (3) the **cutoff** before kickoff, (4) the **on-chain promo receipt** (below), (5) the **refund list** after the match. |
| "Customers have to trust the shop." | **Promo receipt.** At purchase, write the promo terms (outcome, refund per order, most orders, kickoff, hash of the terms) to Solana with the SPL Memo program, in the same transaction as the cover or right after it. A public `/p/[id]` page and a QR code for the poster show "This promo is covered" with Solscan links to the cover position. The customer gets proof the refund is funded. Still no new program. |
| "Cover is too expensive on favourites." | **Make-it-cheaper panel.** For the same match, compare: each outcome (draw and underdog are cheaper), half refund instead of full, fewer qualifying orders. Plus a **break-even line**: "the promo pays for itself if it brings N extra orders". The shop chooses with numbers, not hope. |
| "Is this just betting?" | **Hedge-only guard.** The app never buys more contracts than the promo's cap needs, and it won't buy without a promo. Say it plainly in the pitch: the shop holds the opposite risk, so the result no longer changes its money (table in README). |
| "Why Jupiter, not World?" | No public World API was found on 4 Dec. Keep the market behind one small interface (`listMatches`, `buy`, `status`, `claim`) so another source plugs in later. In the pitch: World's positions are SPL tokens settled by Chainlink, a natural second source once it opens an API. Claim no integration. |
| "No real demand shown." | **Live run on Sunday with real customers.** Plan A: Victor runs the promo himself (sell 10–20 small items on WhatsApp/X, money back if the outcome happens). Plan B: a vendor he knows, with Victor paying the cover. Show real orders, the receipt, the cover on Solscan, and the payout or expiry. |
| "Shops don't have USDC." | Be honest: today the shop needs USDC on Solana (P2P, exchanges and on-ramps are common in Nigeria). Show a short "get USDC" step. A naira on-ramp is future work, not built. |
| "Promo law." | **Promo terms generator** that matches the market rules (90 minutes plus stoppage, cancelled match = no refunds and cover refunded) for the poster. The permit note stays. |

## Next
| Day | Work |
|---|---|
| Fri 4 | Wallet connect (Phantom or Solflare via Wallet Standard). Buy cover: `POST /orders` → sign → send → poll status. A $5 mainnet test on a real match (Victor's go-ahead). Promo record stored locally (JSON). Make-it-cheaper panel and break-even line (pure maths, tested). |
| Sat 5 | **Region pin + snapshot fallback (first, 1–2 h).** Order log: the merchant enters each qualifying order (amount, customer phone or name), and cover tops up when the shortfall reaches $5. Cutoff before kickoff. Promo receipt (memo) + public `/p/[id]` page with QR and terms. Line up the Sunday promo. Live score via `/events/{id}/score`. |
| Sun 6 | **Live run on Spurs v Arsenal (17:30 WAT)** with a real merchant if possible. After the result: claim the position, then produce a refund list in naira. Refunds are paid by the merchant's usual transfer. |
| Mon 7 | Settlement and claim on mainnet, with explorer links. Results screen. Polish. README. |
| Tue 8 | Pitch video (3 min) and technical video (5 min). Submit by 18:00 WAT. |

## Cut order if late
1. Live score.
2. Promo terms generator (keep the fixed rules text).
3. QR code (keep the `/p/[id]` link).
4. Incremental top-up (buy the whole cap once instead).
5. Customer list (show the refund total only).

The core is never cut: quote → buy → claim on mainnet.

## Open questions
- Is a `/execute` call needed after signing, or is `sendRawTransaction` enough? The docs show both.
- Is the USDC deposit mint accepted directly, or only JupUSD for some markets?
- Polymarket's terms behind Jupiter, for users in Nigeria.
- Nigerian promo law: a chance-based promo may need an NLRC or state permit, and the FCCPC draft 2026 rules are pending. The app states this; it doesn't claim compliance.
- **Spending real money (about $5–20 USDC on mainnet) needs Victor's go-ahead each time.**

## Region and the US block (added 4 Dec)
Jupiter Prediction refuses requests from US and South Korean IPs. Every Jupiter call in this app runs on the server: the page is a server component, and orders go through `/api/cover/*`. So Jupiter sees **our server's IP, never the visitor's**. A judge in the US can open the app and see live quotes.

1. **Pin the server outside the US.** Vercel runs functions in `iad1` (Washington DC) by default, so a default deploy would be blocked for everyone, Nigerian shops included.
   - Set `export const preferredRegion = "fra1"` on the page and on the `/api/cover/*` routes, or `"regions": ["fra1"]` in `vercel.json`.
   - Try `cpt1` (Cape Town), nearer Nigeria, if the plan allows it.
   - After deploy, check that the match list loads and that `/api/cover/build` doesn't return `unsupported_region`.
2. **Respect the block for buying.** Quotes are public market data; buying is not. `/api/cover/build` reads `x-vercel-ip-country` and refuses US and KR visitors with a plain message: "Buying cover isn't available in your country. Quotes are shown for reference." That keeps us inside Jupiter's terms instead of routing around them. Say so in the README.
3. **Snapshot fallback.** If Jupiter is down, rate-limited or refuses the region, the page loads a bundled `snapshot.json` (the 3 result markets for the next matches) with a visible "Snapshot from <time>, live prices unavailable" banner. The Buy button is disabled in snapshot mode. A test covers the fallback path.
4. **Proof anyone can open:** the video and the mainnet Solscan links for the cover purchase and the claim.
