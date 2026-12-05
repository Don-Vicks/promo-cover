# Promo Cover

**Run a match-day promo. Know your worst case before kickoff.**

A food spot puts up "free if Arsenal win". If Arsenal win, it refunds every order: 100 orders at ₦5,000 is ₦500,000 in one evening. Promo Cover buys that same outcome on a live prediction market from the shop's own wallet, so if it happens the payout funds the refunds. The terms go on Solana as a receipt, and the poster's QR code lets any customer check the promo is really covered, with no wallet.

**[Open the live app](https://promo-cover.vercel.app)** (Solana mainnet, no sign-up) · [Pitch script](docs/pitch-script.md) · [Product requirements](docs/PRD.md)

Built for the Solana **Perps & Prediction Markets** hackathon. Every line of code in this repo is new: the first commit is 4 Dec 2026, and nothing was carried over from an earlier project.

## In one minute

| The judges ask | Promo Cover's answer |
|---|---|
| **Real user and problem?** | A bar or food spot that wants to run "free if Arsenal win" on match day, and can't risk refunding every order if Arsenal do win. |
| **Working end-to-end demo?** | Live on mainnet: set up a promo, see the worst case, buy cover from your own wallet, log orders, publish a receipt customers can check, print the poster, claim the payout and get the refund list. |
| **Why Solana?** | Small covers ($5–$100) only make sense where fees are a fraction of a cent. The prediction market, the USDC payout and the public receipt are all on Solana, so the shop never hands its money to anyone. |
| **Quality of execution?** | Hedge-only guard on the server, spending cap, kickoff cutoff, region block, a fallback when the market API is down, and 23 tests on the money maths. |

## The user and the problem

On match day, "free if Arsenal win" fills a bar. If Arsenal do win, though, the owner refunds every order. A 100-order promo at ₦5,000 each is a ₦500,000 bill that lands on a single evening.

Big brands handle this by paying an underwriter for prize insurance. Nobody sells that to a suya spot. So small shops either take the risk blind or don't run the promo.

**Promo Cover lets any shop cap that risk.** It buys the promo's own outcome on a live prediction market. If the outcome happens, the payout funds the refunds. If it doesn't, the shop has paid a known, small price for a promo that filled the room. Customers never touch crypto: refunds go out the way the shop already pays people.

This isn't betting on football. The shop holds the opposite risk already, through the promo. The cover is sized to cancel it, and the server refuses to buy more than the promo can cost.

## Try it

1. Open https://promo-cover.vercel.app and pick a match.
2. Choose the outcome that makes orders free, the refund per order and the most orders that qualify. The quote shows the worst case **without** cover against **with** cover, and how many extra orders pay for it.
3. **Make it cheaper** lists the same promo priced every other way on that match (other outcomes, half refunds), cheapest first.
4. **Start this promo** opens the shop's promo page. From there the shop:
   - **buys cover** from its own wallet, all at once or **as orders come in**. Jupiter returns the exact contracts, fee and payout before the shop signs. Top-ups wait until the gap reaches the market's $5 minimum, and whatever is left is bought before the cutoff;
   - **logs orders** (name or phone, optional amount). The promo closes when it's full, or 30 minutes before kickoff;
   - **writes a receipt on Solana**: the promo terms as a memo, signed by the wallet that holds the cover;
   - **prints the poster**: an A4 sheet for the counter, with the offer, the rules and a QR code to the receipt.
5. A customer scans the QR code and lands on **`/p/[signature]`**. No wallet is needed. The page checks on-chain that the cover belongs to the same wallet, market and side as the receipt, then shows "This promo is covered", or a red warning if it doesn't match.
6. **After the match**, the result screen shows whether the outcome happened. If it did, the shop **claims the payout** (Jupiter also pays automatically after 24 hours) and downloads the **refund list** as a CSV. Either way, it shows the **net cost with cover against without**.

### What's proven, and what isn't yet

Everything up to signing runs on live mainnet data, and every screen has been checked in the browser. **No real USDC has been spent yet**, so a filled order, a written receipt and a claim haven't happened on mainnet. With an unfunded wallet, Jupiter builds the real order and then rejects it at simulation for lack of funds, which is where the flow stops today.

## Why Solana

- **Fees that fit a small shop.** A cover is $5 to $100. On Solana, the buy, the receipt and the claim together cost a fraction of a cent in network fees, so the shop's money goes to the cover itself.
- **The market is already there.** The Jupiter Prediction API brings Polymarket's football liquidity to Solana. Orders are Solana transactions and the cover is an on-chain position the shop owns. No new program, no new token, no liquidity to bootstrap.
- **The shop keeps custody.** The shop signs every buy and claim in its own wallet, and the USDC payout lands there. Promo Cover never holds funds or keys.
- **A promise anyone can check.** The receipt is an SPL Memo signed by the wallet that holds the cover. A customer's phone can confirm the promo is really covered, on Solscan or the receipt page, without trusting the shop or Promo Cover.

## Built during the hackathon

All of it, from the first commit on 4 Dec:

- Jupiter client: match list, full-time-result markets matched by rule text (not by title), order build, execute, fill status, positions, claims.
- Quote engine: worst case in naira, fee estimate, break-even orders, cheaper variants, top-ups, and the hedge-only guard.
- Promo page: order log, upfront or as-orders cover, server-side cutoff, live cover status.
- On-chain receipt (SPL Memo, with a terms hash) and the public `/p/[signature]` page that checks it against the position.
- Printable A4 poster with the QR code.
- Result screen: claim, refund list with CSV, net-cost summary.
- Safety: spending cap, region block, snapshot fallback, low-SOL warning.
- 23 tests.

### Open-source and services used

| What | Used for |
|---|---|
| [Jupiter Prediction API](https://developers.jup.ag) (beta) | Market data, order building and execution, positions, claims |
| `@solana/web3.js`, `@solana/wallet-adapter-*` | Wallet connection, signing, RPC |
| SPL Memo program | The promo receipt |
| `qrcode` | The QR code on the receipt and the poster |
| Next.js, React, Tailwind CSS, TanStack Query | The app |

## Status

| Part | State |
|---|---|
| Live match list with the full-time result markets | ✅ |
| Quote, worst case in naira, break-even line, make-it-cheaper panel | ✅ |
| Wallet connect and buying cover at Jupiter's exact price | ✅ built · first mainnet purchase pending |
| Promo page: order log, buy all at once or as orders come in, cutoff before kickoff | ✅ |
| On-chain receipt (SPL Memo) with QR code, and the public `/p/[signature]` page | ✅ built · covered view checked once a real receipt exists |
| Printable A4 poster | ✅ |
| Result screen: claim, refund list with CSV, net cost | ✅ built · claim checked once a real cover settles |
| Safety: hedge-only guard, $100 cap per purchase, server-side cutoff, server in Frankfurt, no buying from US/KR/AU, low-SOL warning | ✅ |
| Snapshot fallback when live prices are unavailable | ✅ |
| Tests: market matching on a real fixture, quote and fee maths, top-ups, guard, phase, receipt format, result states, refund CSV, fallback, region | ✅ 23/23 |

Product requirements: [docs/PRD.md](docs/PRD.md). Build plan: [docs/PLAN.md](docs/PLAN.md).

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
| `src/app/shop/[id]` | The shop's promo page, and `/poster` for the printable poster |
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
