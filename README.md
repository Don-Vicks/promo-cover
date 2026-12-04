# Promo Cover

**Run a match-day promo. Know your worst case before kickoff.**

"Free if Arsenal win" fills a bar or a food spot on match day. If Arsenal do win, though, the owner refunds every order. Big brands handle that by paying an underwriter or hedging on a prediction market. Small shops just take the risk or skip the promo.

Promo Cover lets any shop cap that risk. It buys the promo's outcome on a live prediction market, so if the outcome happens the payout funds the refunds. Customers never touch crypto; refunds go out the way the shop already pays people.

Built for the Solana **Perps & Prediction Markets** hackathon, 3–8 Dec 2026.

## How it works

1. **Set up the promo.** Pick the match (Premier League and Champions League, from live markets), the outcome that makes orders free, the refund per order, and the most orders that can qualify.
2. **See the worst case.** For example, 100 orders × ₦5,000: without cover the shop owes ₦500,000 if the outcome happens; with cover the most it can lose is the cover price, whatever the score. The app also shows the **break-even**: how many extra orders pay for the cover.
3. **Make it cheaper.** The same promo priced every other way on that match (each outcome, full or half refund), cheapest first, with one tap to switch.
4. **Start the promo.** Opens the shop's promo page, where it:
   - **buys cover**, all at once or **as orders come in**. Jupiter returns the exact contracts, fee and payout before the shop signs in its own wallet. Top-ups wait until the gap is worth $5 (the market's minimum), and the rest is bought before the cutoff;
   - **logs orders** (name or phone, optional amount). The promo closes when full or 30 minutes before kickoff;
   - **writes a receipt on Solana**: the promo terms as a small memo, signed by the wallet that holds the cover. A QR code for the poster opens the public receipt page.
5. **Public receipt** at `/p/[signature]`. No wallet needed. It checks the cover belongs to the same wallet, market and side as the receipt, then shows "This promo is covered" (or "not covered yet", or a red mismatch warning), the match status, the rules and Solscan links.
6. **After the match.** The result screen shows whether it happened. If it did, the shop **claims the payout** to its wallet (Jupiter also pays out automatically after 24 hours) and gets a **refund list** with a CSV download. Either way it shows the promo's **net cost with cover against without**.

## Status

| Part | State |
|---|---|
| Live match list with the full-time result markets (matched by rule text, not title) | ✅ |
| Quote, worst case in naira, break-even line, make-it-cheaper panel | ✅ |
| Wallet connect and buying cover with Jupiter's exact price | ✅ built · first mainnet purchase pending |
| Promo page: order log, buy all at once or as orders come in, cutoff before kickoff | ✅ |
| On-chain receipt (SPL Memo) with QR code, and the public `/p/[signature]` page | ✅ built · covered view checked once a real receipt exists |
| Result screen: claim, refund list with CSV, net cost | ✅ built · claim checked once a real cover settles |
| Safety: hedge-only guard, $100 cap per purchase, server-side cutoff, server in Frankfurt, no buying from US/KR/AU | ✅ |
| Snapshot fallback when live prices are unavailable | ✅ |
| Tests: market matching on a real fixture, quote and fee maths, top-ups, guard, phase, receipt format, result states, refund CSV, fallback, region | ✅ 23/23 |

No real USDC has been spent yet. Everything up to signing runs on live mainnet data.

Product requirements: [docs/PRD.md](docs/PRD.md). Build plan: [docs/PLAN.md](docs/PLAN.md).

## How it uses Solana

- **Jupiter Prediction API** (Polymarket liquidity). Market data, order building, fill status and claims. Orders are Solana transactions signed by the shop's own wallet, and the cover is an on-chain position account the shop owns.
- **USDC on Solana.** Cover is bought, and payouts arrive, in USDC.
- **SPL Memo.** The promo receipt: terms, cover position and a hash of the terms, signed by the shop. Anyone can verify it on Solscan.
- **No custom program.** The money moves through programs already live on mainnet. Promo Cover is the product layer that turns a prediction market into promo insurance.

## Safety rules

- **Hedge only.** Cover is sized to the promo's cap. The server refuses any purchase that would leave the position paying more than the promo can cost (beyond what the $5 minimum forces), and never buys without a promo.
- **Non-custodial.** The shop signs every transaction. Promo Cover never holds keys or funds.
- **Cutoff on the server.** No cover within 30 minutes of kickoff, using the kickoff time from Jupiter, not the browser.
- **Private by default.** Customer names and phone numbers stay in the shop's browser. They are never written on-chain or sent to a server.

## Run it

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # node --test on src/lib
```

| Variable | Use |
|---|---|
| `JUP_API_KEY` | Optional, from https://developers.jup.ag/portal. Raises Jupiter's rate limit; without it the app makes 0.5 requests a second and caches match lists for 2 minutes. |
| `MAX_DEPOSIT_USD` | Most USDC one cover purchase may spend. Default 100. |
| `RPC_URL` | Server RPC for reading receipts. Defaults to the public mainnet endpoint. |
| `NEXT_PUBLIC_RPC_URL` | Browser RPC for wallet transactions. Defaults to the public mainnet endpoint. |

Refresh the bundled fallback snapshot with `node --experimental-strip-types scripts/snapshot.ts`.

### Layout

| Path | What |
|---|---|
| `src/lib/jupiter.ts` | Jupiter client: matches, markets, orders, positions, claims |
| `src/lib/cover.ts` | Quote, fee estimate, cheaper variants, break-even, top-ups, hedge guard |
| `src/lib/promo.ts` | Promo record, phase, receipt memo format, coverage |
| `src/lib/result.ts` | Result states, refund list and CSV, net-cost summary |
| `src/app/api/cover/*` | Server routes: build, execute, status, position, market, claim |
| `src/app/shop/[id]` | The shop's promo page |
| `src/app/p/[id]` | The public receipt page |

## Limits, stated up front

- **Cover doesn't make a promo free.** The shop pays roughly the market's chance × the cap, plus a fee. What it gets is certainty. Cover is cheapest on less likely outcomes and partial refunds.
- **Market rules decide the result.** 90 minutes plus stoppage time, no extra time or penalties; a cancelled match voids the promo. The receipt and poster state these rules.
- **The shop needs USDC and a little SOL** on Solana for now. A naira on-ramp is future work.
- **Orders live in one browser** for the hackathon. The cover and the receipt are on-chain; a server-side order log is future work.
- **Permits.** A promotion that depends on chance may need a permit where the shop trades (in Nigeria, possibly the NLRC or a state lottery board). Promo Cover doesn't handle that.
- **Jupiter's API is in beta** and doesn't take buy orders from the US, South Korea or Australia.
- Not financial advice.

## License

MIT
