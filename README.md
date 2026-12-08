# Keeper

**Prediction markets as cover for match-day promos.** A bar hedges its "free if Chelsea win" promo on a Solana prediction market, so a win can't sink it.

Track wedge: new, non-speculative demand for prediction markets. Real businesses hedging a real, capped cost, from the wallet the owner already uses.

[![CI](https://github.com/Don-Vicks/promo-cover/actions/workflows/ci.yml/badge.svg)](https://github.com/Don-Vicks/promo-cover/actions/workflows/ci.yml) · **Film (1:26):** [docs/media/keeper-demo-720p.mp4](docs/media/keeper-demo-720p.mp4) · **Check every claim:** `pnpm verify`

| The exact price from Jupiter | What a customer sees | What the promo cost | Why a small shop can do this now |
|---|---|---|---|
| ![The exact cover price](docs/media/price.jpg) | ![The customer check](docs/media/check.jpg) | ![The result](docs/media/result.jpg) | ![Insurance against cover](docs/media/why-now.jpg) |

On match night, a suya spot in Yaba puts up a board: "If Chelsea win, your food is free." Pubs in London do the same with "free pint if England win". It's how they fill the room. Big businesses cover promos like this: Jordan's Furniture insured its Red Sox refund promo, and Mattress Mack hedged his Astros refund promo with a $516,000 prediction-market trade. The spot in Yaba can't: prize insurance starts at hundreds of dollars a policy, so if Chelsea win, 100 orders at ₦5,000 is ₦500,000 owed in one night. Keeper gives that bar the same safety net: before kickoff, the owner buys cover on that same result, from their own wallet, on a prediction market on Solana. If Chelsea win, the cover pays for the free meals. If they lose, the room was full anyway. Either way, the cost was fixed before kickoff. The terms go on Solana as a receipt, and the poster's QR code lets any customer check the promo is really covered.

**Customers never need a wallet, crypto or SOL.** Only the shop owner uses a wallet.

**[Try the demo, no wallet needed](https://keepercover.vercel.app/new?demo=1)** (live mainnet prices, no money moves) · [Test steps](#test-it-in-five-minutes) · [Open the live app](https://keepercover.vercel.app) (Solana mainnet, no sign-up) · [Pitch script](docs/pitch-script.md) · [Product requirements](docs/PRD.md)

Built for the Solana **Perps & Prediction Markets** hackathon. Every line of code in this repo is new: the first commit is 4 Dec 2026, and nothing was carried over from an earlier project.

## In one minute

| The judges ask | Keeper's answer |
|---|---|
| **Real user and problem?** | A neighbourhood bar or viewing centre that already runs informal "if Chelsea win" promos with no insurance, and can't afford to pay out if Chelsea do win. |
| **Working end-to-end demo?** | The whole flow runs in the browser with no wallet, on live mainnet prices: set up a promo, see the worst case, get Jupiter's exact price, cover, receipt, poster, tickets, full time, payout and refund list. With a wallet, the app builds the real Jupiter order on mainnet. **No real USDC has been spent yet**: see [What's proven](#whats-proven-and-what-isnt-yet). |
| **Why Solana?** | The shop keeps its own money: the order, the position, the USDC payout and the public receipt are all on Solana, signed by the shop's wallet, and any phone can check the receipt. What isn't on Solana: the liquidity is Polymarket's, routed by Jupiter, and Polymarket decides the result. World, the Solana-native market inside Phantom, is the venue we'd add next. |
| **Quality of execution?** | A server guard on every order Keeper builds: the match's result market, the kickoff cutoff and a $100 cap. A receipt check that fails closed on any unreadable fact, today's ₦/$ rate included, tested against 22 receipt cases; an honest "Should you cover?" verdict; "Open in Phantom / Solflare" on phones; 105 tests, CI, and `pnpm verify` to check every claim. |

## Test it in five minutes

### 1. In the browser, no wallet (about 3 minutes)

Demo mode uses live mainnet prices and simulates the wallet, the cover, the receipt and the result. Nothing is bought.

| Do | You should see |
|---|---|
| Open https://keepercover.vercel.app/new?demo=1 | The featured match with each result's chance and its cover price |
| Tap **Draw** (or any result), then **Next** | **The most you can lose**, the worst case without cover, a verdict on whether cover is worth it, and **Make it cheaper** |
| Type a shop name, then **Start the demo** | The promo page, with five steps: Cover, Receipt, Poster, Orders, Result |
| **Buy cover** → **Get the exact price** → **Approve** | Jupiter's real quote in dollars and naira (Details → **Quoted by: Jupiter**), then **Your promo is covered (demo)** |
| **Next: give customers a receipt** → **Create the receipt** | A QR code. **See what customers see** opens the customer's check page, marked **Demo receipt** (a real receipt is read from Solana) |
| **Print the poster** | The A4 counter poster with the QR code |
| In **Demo controls**: **Add 5 orders** | Five orders, each with a send arrow that shares the customer's ticket link on WhatsApp |
| **Jump to kickoff**, then **Full time: …** for your result | The payout, **What the promo cost** (cover, payout, refunds, net cost) and the refund list with a CSV |

On a phone, open the same link: every page is built for a phone first.

### 2. With a real wallet (optional, spends real USDC)

Open https://keepercover.vercel.app in a browser with Phantom or Solflare, or tap **Open in Phantom / Solflare** on a phone. Cover is bought from your own wallet with USDC on Solana (Jupiter's minimum is $5; Keeper's cap is $100 per promo). A wallet without enough USDC stops at the price step: Jupiter refuses to build the order. The no-wallet demo still shows Jupiter's real quote. Buying is blocked from the US, South Korea, Australia and the UK.

### 3. Locally (Node 22.6+ and pnpm)

```bash
git clone https://github.com/Don-Vicks/promo-cover && cd promo-cover
pnpm install
pnpm verify    # typecheck, 105 tests, 22 receipt cases, then the live claim checks below
pnpm dev       # http://localhost:3000, no keys needed
```

### 4. Claims you can check from a terminal

`pnpm verify` runs every row below and prints ✔ or ✘ for each (`pnpm verify --offline` skips the live ones). No wallet, keys or money needed.

| Claim | Check | Expected |
|---|---|---|
| A forged or tampered receipt never shows "covered" | `pnpm verify:receipts`: 22 cases in `fixtures/receipts/`. 2 honest receipts must show covered; 20 must not: wrong or missing owner, market or side, a side market, a wrong kickoff, too little cover, an inflated ₦/$ rate (with the rate feed up or down), a shared cover, an edited memo, a demo link, and every unreadable fact | `22/22 fixtures match.` |
| The server builds no order without a wallet | `curl -s -X POST https://keepercover.vercel.app/api/cover/build -H 'content-type: application/json' -d '{}'` | `"Connect a wallet first."` |
| One promo's cover is capped at $100 | the same, with `{"ownerPubkey":"11111111111111111111111111111111","eventId":"x-event","marketId":"x-market","depositUsd":101,"neededContracts":100}` | `"Cover is limited to $100 per promo during the beta."` |
| Only the match's own result market can be bought | `pnpm test` (`src/lib/guard.test.ts`: decoy market, another match's eventId, cutoff, client-sent contracts) | `ℹ fail 0` |
| Cover never pays more than the promo can cost, as the shop's browser describes the promo | `pnpm test` (`withinCap` in `src/lib/cover.test.ts`, `guardPreview` in `guard.test.ts`) | `ℹ fail 0` |
| The no-wallet demo shows Jupiter's real quote, not an estimate | `pnpm verify` (picks a live Premier League result market and asks the build route to quote it for the System Program address, as the demo does) | contracts and fee from Jupiter, `"transaction":null` |
| Inputs are validated before Jupiter is called | `curl -s https://keepercover.vercel.app/api/cover/position/bad` | `"Bad position."` |
| The demo receipt can't pass as a real one | `pnpm verify` opens a complete demo receipt link (the film's promo) | `200`, "Demo receipt", and no "This promo is covered" |

## How cover works, in plain words

Buying cover is paying the market a fixed amount now, for one promise: **"If Chelsea win, you get ₦500,000."**

- The other side is people on the prediction market who think Chelsea *won't* win.
- **If Chelsea win,** the market pays the shop about ₦500,000, which pays for the promo. The shop is out only what it paid for cover.
- **If Chelsea lose,** the market keeps the payment, and the shop owes its customers nothing. The shop is out only what it paid for cover.
- **Either way, the shop is out the cover price, never ₦500,000.** That price is set by the chance the market gives the result: for Chelsea away at Man City (12 Dec) the market gave about an 18% chance, so cover costs about ₦95,000 (about $70) for ₦500,000 of refunds, plus a small fee.

Under the hood: each "Chelsea win · Yes" share on Jupiter's prediction market pays $1 if Chelsea win. Keeper turns the shop's worst case into dollars (₦500,000 ≈ $367), buys that many shares at Jupiter's exact price from the shop's own wallet, and refuses to buy more than the promo can cost. The shares stay in the shop's wallet; the winnings land there too.

**Where it works:** wherever Jupiter's prediction markets take buyers. Polymarket, whose liquidity Jupiter routes to, lists the UK and several EU countries (Germany and France among them) as close-only and does not list Nigeria ([geoblock list](https://docs.polymarket.com/api-reference/geoblock), checked 8 Dec 2026). Keeper blocks buying from the US, South Korea, Australia and the UK, so the live example is Lagos.

**When cover is worth it, and when it isn't.** Cover never lowers the expected cost; it removes the swing. It fits rare results with a big headline (the underdog, a draw). For the favourite, cover costs about as much as giving the promo away, and Keeper says so: "Cover isn't worth it here. Pick a less likely result, or run a plain discount." During the beta, cover is capped at $100 a promo (about ₦135,000 at today's rate), so a ₦500,000 promo fits only on results the market gives under about a 27% chance; for a favourite, the shop covers fewer orders.

## The user and the problem

**The spot.** Mama Tee runs a small viewing centre in Yaba. On big match nights her board says "If Chelsea win, your food is free." Neighbourhood spots everywhere do some version of it: free food, a discount, a free drink, money back.

**The behaviour is real.** Jordan's Furniture refunded customers if the Red Sox won, and insured it. Mattress Mack hedged his Astros refund promo on Kalshi. In 2026, bars in DC, San Francisco and New York (TallBoy, The Blue Light, The Jeffrey) hedged their "free if they win" promos on Kalshi. Keeper brings the same cover to a neighbourhood spot in Lagos, bought from the shop's own wallet and sized in naira, and runs the promo around it: poster, receipt, tickets and refunds. Sources: [Jordan's, WBUR](https://www.wbur.org/news/2007/10/24/sofas-beds-rest-on-red-sox); [Mattress Mack on Kalshi, Covers](https://www.covers.com/industry/mattress-mack-places-516k-kalshi-trade-on-astros-to-win-world-series-sept-30-2026); [The Jeffrey, Kalshi News](https://news.kalshi.com/p/kalshi-jeffrey-bar-hedge-knicks-nba-finals-small-business); [The Blue Light, SF Standard](https://sfstandard.com/2026/07/06/san-francisco-world-cup-kalshi-promotion/); [free-pint promos, Stonegate](https://www.stonegategroup.co.uk/?p=8387).

**The problem.** It's informal. Big brands that run prize promos pay an insurer to cover them, but only a handful of insurers write prize insurance, through brokers, with minimum premiums in the hundreds of dollars (AIG Programs won't write one under $500, per [Business Insurance](https://www.businessinsurance.com/contests-popularity-increases-demand-for-prize-indemnity-cover/)); nobody writes it for a ₦500,000 promo at a neighbourhood spot on a Sunday. If Chelsea win and 100 people ate at ₦5,000, she owes ₦500,000 in one night. So she keeps the promo tiny, or quietly drops it, and the customers who believed her feel cheated.

**Keeper.** Before kickoff she enters the promo, sees her worst case, and buys cover on that same result from her own wallet, on a prediction market on Solana. The cover is sized to the promo and can never be bigger. She prints the poster; anyone can scan its QR code and see she holds the cover.

| | Chelsea win | Chelsea don't win |
|---|---|---|
| Customers | Eat free, and trust her next time | Pay as normal, and had a full room to watch in |
| The cover | Pays out, and that pays for the free meals | Expires |
| Mama Tee | Her real cost is the price of the cover | Keeps her sales; her real cost is the price of the cover |

**Either way, her cost is fixed before kickoff.** A risk she couldn't afford becomes a marketing cost she chose. Customers never touch crypto: the shop pays them the way it already does.

The shop already carries the risk through its promo. Cover only cancels it, and the server refuses to buy more than the promo can cost.

## Try it

1. Open https://keepercover.vercel.app and pick a match.
2. Choose the outcome that makes orders free, the refund per order and the most orders that qualify. The quote shows the worst case **without** cover against **with** cover, and how many extra orders pay for it.
3. **Make it cheaper** lists the same promo priced every other way on that match (other outcomes, half refunds), cheapest first.
4. **Start this promo** opens the shop's promo page. From there the shop:
   - **buys cover** from its own wallet, all at once or **as orders come in**. Jupiter returns the exact contracts, fee and payout before the shop signs. Top-ups wait until the gap reaches the market's $5 minimum, and whatever is left is bought before the cutoff;
   - **logs orders** (name or phone, optional amount). The promo closes when it's full, or 30 minutes before kickoff;
   - **writes a receipt on Solana**: the promo terms as a memo, signed by the wallet that holds the cover;
   - **prints the poster**: an A4 sheet for the counter, with the offer, the rules and a QR code to the receipt.
5. A customer scans the QR code and lands on **`/p/[signature]`**. No wallet is needed. The page reads the receipt from Solana and checks it against Jupiter's record of the cover: same wallet, market and side, and enough of it at today's rate, then shows "This promo is covered", or a red warning if it doesn't match.
6. **After the match**, the result screen shows whether the outcome happened. If it did, the shop **claims the payout** (Jupiter also pays automatically after 24 hours) and downloads the **refund list** as a CSV. Either way, it shows the **net cost with cover against without**.

### What's proven, and what isn't yet

Everything up to signing runs on live mainnet data: the matches, the prices and Jupiter's quote for the exact order (`pnpm verify` checks the quote live). **No real USDC has been spent yet**, so a filled order, a written receipt and a claim haven't happened on mainnet. A wallet without enough USDC stops when Jupiter refuses to build the order, which is where the flow stops today.

## Why Solana

- **Fees that fit a small shop.** A cover is $5 to $100. Solana's network fees for the buy, the receipt and the claim come to a fraction of a cent, so even a $5 cover is worth buying. The market's own trading fee is separate and shown in Jupiter's quote before signing (for example $1.53 on a $29.28 cover).
- **The market is already there.** The Jupiter Prediction API brings Polymarket's football liquidity to Solana. Orders are Solana transactions and the cover is an on-chain position the shop owns. No new program, no new token, no liquidity to bootstrap.
- **The shop keeps custody.** The shop signs every buy and claim in its own wallet, and the USDC payout lands there. Keeper never holds funds or keys.
- **A promise anyone can check.** The receipt is an SPL Memo signed by the wallet that holds the cover. The receipt page shows a customer that the shop holds that cover right now, read from Solana (the receipt) and Jupiter (the cover). The memo text is public on Solscan, and the page links the position account, so the receipt itself doesn't depend on Keeper; the cover check uses Jupiter's API.

## Built during the hackathon

All of it, from the first commit on 4 Dec:

- Jupiter client: match list, full-time-result markets matched by rule text (not by title), order build, execute, fill status, positions, claims.
- Quote engine: worst case in naira, fee estimate, break-even orders, cheaper variants, top-ups, and the hedge-only guard.
- Promo page: order log, upfront or as-orders cover, server-side cutoff, live cover status.
- On-chain receipt (SPL Memo, with a terms hash) and the public `/p/[signature]` page that checks it. The hash only shows the memo wasn't edited after signing; anyone can compute one. What makes a receipt pass is the check against Jupiter: the market is the match's full-time result market, the kickoff is the match's, and the cover belongs to the signer, is on the YES side and is big enough at today's rate.
- Printable A4 poster with the QR code.
- Result screen: claim, refund list with CSV, net-cost summary.
- Safety: spending cap, region block, snapshot fallback, low-SOL warning.
- 105 tests, 22 receipt fixtures, CI, and `pnpm verify`.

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
| Safety: hedge-only guard tied to the match's market, $100 cap, server-side cutoff, no buying from US/KR/AU/UK, low-SOL warning | ✅ |
| Snapshot fallback when live prices are unavailable | ✅ |
| Receipt check: fail-closed verdict; market and kickoff checked against the match; shop name and hash on the page; today's rate; shared covers; 22 receipt cases | ✅ `pnpm verify:receipts` |
| Tests: market matching on a real fixture, quote and fee maths, top-ups, server guard, phase, receipt format and verdicts, result states, refund CSV, fallback, region, cover verdict, tickets, wallet links | ✅ 105/105, in CI |

Product requirements: [docs/PRD.md](docs/PRD.md). Research on real promos: [docs/RESEARCH-promos.md](docs/RESEARCH-promos.md).

## Safety rules

- **Hedge only.** Cover is sized to the promo's cap. The server ([`src/lib/guard.ts`](src/lib/guard.ts)) refuses an order unless the market is one of that match's full-time result markets and is open; refuses below $5 or above $100; refuses when the promo's contracts at the live price exceed the cap; and after Jupiter's preview, refuses if the position would pay more than the promo can cost (beyond what the $5 minimum forces). What it can't check: the server keeps no promo record, so the contract count comes from the shop's browser and is bounded, not verified.
- **Non-custodial.** The shop signs every transaction. Keeper never holds keys or funds.
- **Cutoff on the server.** No cover within 30 minutes of kickoff, using the kickoff of the market's own match from Jupiter, not the browser.
- **Why the server runs in Frankfurt (`fra1`).** Keeper's server asks Jupiter for quotes and builds the shop's order; Vercel's default region is in the US, where Jupiter refuses every request. So the routes run in Frankfurt, and Keeper applies the region rule to the shop's own country (Vercel's `x-vercel-ip-country`, which a client can't override): buying is blocked from the US, South Korea, Australia and the UK. The server never holds funds or positions; the shop's own wallet signs and owns the cover. Germany is on Polymarket's close-only list, so whether Jupiter treats server-built orders by the server's country or the buyer's is an open question for Jupiter; we haven't had an answer yet.
- **The guard covers orders Keeper builds.** `/api/cover/execute` sends a signed order to Jupiter without re-checking it against the build, and anyone can call Jupiter directly. The guard protects shops that use Keeper; it doesn't police the market.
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
| `MAX_DEPOSIT_USD` | Can only lower the $100 cap per promo (`0` pauses buying). |
| `RPC_URL` | Server RPC for reading receipts. Defaults to the public mainnet endpoint. |
| `NEXT_PUBLIC_RPC_URL` | Browser RPC for wallet transactions. Defaults to the public mainnet endpoint. |

Refresh the bundled fallback snapshot with `node --experimental-strip-types scripts/snapshot.ts`.

### Layout

| Path | What |
|---|---|
| `src/lib/jupiter.ts` | Jupiter client: matches, markets, orders, positions, claims |
| `src/lib/cover.ts` | Quote, fee estimate, cheaper variants, break-even, top-ups, hedge guard |
| `src/lib/guard.ts` | Every server rule for building an order, as a pure function |
| `src/lib/promo.ts` | Promo record, phase, receipt memo format (`pc2`), terms hash |
| `src/lib/verdict.ts`, `src/lib/receipt.ts` | The receipt verdict (pure, fail-closed) and the reader that gathers its facts from Solana and Jupiter |
| `src/lib/ticket.ts`, `src/lib/voucher.ts` | Customer tickets and vouchers |
| `fixtures/receipts/` | Honest and forged receipts with their expected verdicts |
| `scripts/verify.mjs`, `scripts/verify-receipts.ts` | `pnpm verify` and `pnpm verify:receipts` |
| `src/lib/result.ts` | Result states, refund list and CSV, net-cost summary |
| `src/app/api/cover/*` | Server routes: build, execute, status, position, market, claim |
| `src/app/shop/[id]` | The shop's promo page, and `/poster` for the printable poster |
| `src/app/p/[id]` | The public receipt page |
| `src/app/t/[token]`, `src/app/shop/[id]/redeem` | A customer's ticket, and the shop's redeem screen |

## Limits, stated up front

- **Cover doesn't make a promo free.** The shop pays roughly the market's chance × the cap, plus a fee. What it gets is certainty. Cover is cheapest on less likely outcomes and partial refunds.
- **Market rules decide the result.** 90 minutes plus stoppage time, no extra time or penalties; a cancelled match voids the promo. The receipt and poster state these rules.
- **Pick a promo the shop can afford to cover.** At even chances, covering a free ₦5,000 meal costs about half of it. A free drink or "20% off" is far cheaper to cover, and the quote shows how many extra orders pay for the cover.
- **The shop needs USDC and a little SOL** on Solana for now, bought through a P2P desk or an exchange. A naira on-ramp is future work.
- **Orders live in one browser** for the hackathon. The cover and the receipt are on-chain; a server-side order log is future work.
- **Permits.** A promotion that depends on chance may need a permit where the shop trades (in Lagos, the Lagos State Lotteries and Gaming Authority; since the Supreme Court's November 2024 judgment, lotteries and gaming are regulated by each state). Keeper doesn't handle that.
- **Where cover can be bought.** Cover comes from Polymarket liquidity through Jupiter. Polymarket's geoblock list doesn't include Nigeria (checked 8 Dec 2026), but Jupiter hasn't confirmed its terms for buyers there.
- **Jupiter's API is in beta** and doesn't take buy orders from the US, South Korea or Australia; Keeper also blocks the UK.
- **What the receipt check can't see.** It reads the signer's last 100 transactions for other receipts on the same cover, so a shop that pads its history could hide a shared cover; and the shop name on a receipt is whatever the shop typed (the page shows it so a customer can match it to the poster).
- **Spam can stall a receipt, not fake one.** Anyone can send the shop's wallet 100 tiny transactions (about 0.0005 SOL in fees) and push the receipt out of that window; the page then says it can't confirm the cover, never "covered".
- **A shop can sell its cover after writing the receipt.** The page reads the position live, so it then shows the cover as short.
- **The payout comes after the market settles.** Jupiter pays it to the shop's wallet in USDC (automatically within 24 hours if the shop doesn't claim it), and the shop changes it to naira itself. Vouchers for the next visit fit that timing; cash refunds on the night still need the shop's own cash first.
- **A rescheduled match breaks the receipt.** The receipt's kickoff must equal the match's, so after a reschedule the page shows "doesn't match" and the shop writes a new receipt.
- **The server doesn't know the promo.** Promos live in the shop's browser; the server only checks that an order is on a match's result market, before the cutoff, within $100 and no bigger than the size the browser asks for. So Keeper can't stop someone buying up to $100 of a match result with no promo behind it.
- Not financial advice.

## License

MIT
