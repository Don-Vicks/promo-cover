# Promo Cover

**Run a match-day promo. Know your worst case before kickoff.**

"Free if Arsenal win" fills a bar or a food spot on match day. If Arsenal do win, though, the owner refunds every order. Big brands handle that by paying an underwriter or hedging on a prediction market. Small shops just take the risk or skip the promo.

Promo Cover lets any shop cap that risk:

1. **Set up the promo.** Pick the match and the outcome, the refund per order, and the most orders that can qualify.
2. **See the worst case.** For example: without cover, ₦500,000 if Arsenal win; with cover, ₦244,138 whatever the score. The cover price comes from the live market.
3. **Buy cover.** The app buys "Arsenal win" contracts on Jupiter's prediction markets (Polymarket liquidity, settled in USDC on Solana). Each winning contract pays $1.
4. **After the match:** if the outcome happened, the contracts pay out and the refunds are funded. If not, nobody is owed anything. Either way, the shop's loss was fixed before kickoff.

Customers never touch crypto. Refunds go out the way the shop already pays people.

Built for the Solana **Perps & Prediction Markets** hackathon, 3–8 Dec 2026.

## Status

| Part | State |
|---|---|
| Live match list (EPL and Champions League) with the full-time result markets | ✅ |
| Quote: cover size, premium, fee estimate, worst case in naira | ✅ |
| Make it cheaper (other outcomes, half refunds) and the break-even line | ✅ |
| Wallet connect and buying cover: exact price from Jupiter, signed in the shop's wallet | ✅ built, first mainnet purchase pending |
| Hedge-only guard, $100 beta cap, server in Frankfurt, no buying from US/KR/AU | ✅ |
| Snapshot fallback when live prices are unavailable | ✅ |
| Tests: market matching on a real fixture, quote maths, top-ups, guard, fallback, region | ✅ 13/13 |
| On-chain promo receipt and public `/p/[id]` page | planned |
| Order log with cover that tops up as orders come in | planned |
| Claim after the match and a refund list | planned |

Product requirements: [docs/PRD.md](docs/PRD.md). Build plan: [docs/PLAN.md](docs/PLAN.md).

## How it uses Solana

- **Jupiter Prediction API.** Market data, order building and claims. Orders are Solana transactions signed by the shop's own wallet, and positions are on-chain accounts the shop owns.
- **USDC on Solana.** Cover is bought, and payouts arrive, in USDC.
- No custom program. Everything runs on programs already live on mainnet.

## Run it

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # node --test on src/lib
```

Optional: `JUP_API_KEY` (from https://developers.jup.ag/portal) raises the rate limit. Without a key, the app makes 0.5 requests a second and caches match lists for 2 minutes.

## Limits, stated up front

- **Cover doesn't make a promo free.** The shop pays roughly the market's chance × the cap, plus a fee. What it gets is certainty. Cover is cheapest on less likely outcomes.
- **Market rules decide the result.** That means 90 minutes plus stoppage time, and voids if a match is cancelled. Promo terms should match them.
- **Permits.** A promotion that depends on chance may need a permit where the shop trades (in Nigeria, possibly the NLRC or a state lottery board). Promo Cover doesn't handle that.
- **Fees.** The fee in a quote is an estimate; the exact fee is shown before signing.
- **Jupiter's API is in beta** and isn't available from US or South Korean IPs.

## License

MIT
