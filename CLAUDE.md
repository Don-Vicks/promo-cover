# Keeper: guide for coding agents

A shop runs a match-day promo ("free if Arsenal win") and caps its worst case by buying the same outcome on Jupiter's prediction market from its own wallet. Built for the Solana Perps & Prediction Markets hackathon (closes **Tue 8 Dec 2026, 22:00 WAT**).

**Start here:** [README.md](README.md) (what it is and how to run it), [docs/PRD.md](docs/PRD.md) (product spec), [docs/RESEARCH-promos.md](docs/RESEARCH-promos.md) (sources), [docs/pitch-script.md](docs/pitch-script.md) (video).

**Status (5 Dec):** everything is built and live at https://promo-cover.vercel.app (mainnet):
- quote, worst case and make it cheaper;
- buy cover from the shop's wallet, upfront or as orders come in;
- order log with the kickoff cutoff;
- SPL Memo receipt and the public `/p/` check page;
- A4 poster with a QR code;
- claim, refund list and CSV, net cost;
- safety guards and 56 tests.

**Nothing has run with real money yet.** Demo mode (`/new?demo=1`) runs the whole flow on live mainnet prices with no wallet.

## Hard rules

- **No real money without Victor's explicit yes, each time.** That covers buying cover, writing a memo (SOL fee) and claiming on mainnet. D1 is open: "not yet". Never treat an earlier yes as standing.
- **Hedge only.** Never loosen `withinCap` in `src/lib/cover.ts` or the server guard in `/api/cover/build`. Cover must never pay more than the promo can cost, beyond what the $5 minimum forces.
- **Non-custodial.** The shop signs everything in its own wallet. Never add server-held keys or funds.
- **No customer data on-chain or on the server.** Names and phones stay in browser storage. The memo holds only the terms and a hash.
- **Claims must match reality.** The README, the video and the submission say only what has actually run. No real USDC has been spent yet.
- **Commits:** atomic (one change per commit; split shared files by hunk), conventional messages. **Never add a `Co-Authored-By: Claude` line** or any Claude attribution to commits or PRs. Commit and push only when asked (pushing to `main` on this private repo is the pattern).
- **Conserve data:** no online dependency installs on this machine. Use `pnpm add --offline`, or let Vercel do the downloading.
- **Victor submits forms himself** (hackathon, Superteam).

## Commands

```bash
pnpm dev                  # local dev (Turbopack)
pnpm test                 # node --test on src/lib/*.test.ts (56 tests)
npx tsc --noEmit          # typecheck
vercel deploy --prod --yes   # production deploy (functions pinned to fra1)
node --experimental-strip-types scripts/snapshot.ts   # refresh fallback match snapshot
```

Run `npx tsc --noEmit` and `pnpm test` before every commit.

## Stack

Next 15.5 App Router, React 19, `@solana/web3.js` 1.x, wallet-adapter (Wallet Standard), Tailwind 4, TanStack Query. Tests use Node's built-in runner with `--experimental-strip-types`, so files in `src/lib` must stay plain TS with no path aliases in tested code.

## Where things are

| Path | What |
|---|---|
| `src/lib/jupiter.ts` | Jupiter Prediction API client: matches, markets, orders, positions, claims |
| `src/lib/espn.ts` | ESPN public scoreboard (no key): crests, short names, form, venue, live score. Display only; joined to Jupiter matches by kickoff + team names |
| `src/lib/cover.ts` | Quote, fees, cheaper variants, break-even, top-ups, `withinCap` guard |
| `src/lib/promo.ts` | Promo record, phase, cutoff, memo format (`pc1|…`), `termsHash`, `RULES_TEXT` |
| `src/lib/result.ts` | Result states, refund list and CSV, net-cost summary |
| `src/lib/receipt.ts` | Reads a memo receipt over RPC and checks it against the position |
| `src/lib/store.ts` | Browser storage (`promo-cover:promos:v1`) |
| `src/lib/region.ts` | Blocked countries (US, KR, AU) |
| `src/app/api/cover/*` | build, execute, status, position, market, claim |
| `src/app/api/match` | Live status and score for one match (ESPN), polled by the promo page |
| `src/app/shop/[id]` | Shop's promo page; `/poster` is the printable A4 poster |
| `src/app/p/[id]` | Public receipt page (no wallet) |
| `src/components/` | BuyCover (+ LowSolWarning), PromoBuilder, PromoDashboard, Receipt, ResultPanel, Poster |

## Jupiter Prediction API notes

- Base `https://api.jup.ag/prediction/v1`, in beta. Keyless rate is 0.5 requests a second; set `JUP_API_KEY` to raise it. Calls can take about 4 s, and "fetch failed" happens. The UI shows "unavailable" and retries.
- Buy: `POST /orders` with `depositAmount` in USDC. Sign, `POST /execute {signedTransaction, context}`, then poll `GET /orders/status/{pubkey}`.
- Claim: `POST /positions/{pubkey}/claim {ownerPubkey}`, then sign and `sendRawTransaction` directly (not `/execute`). Unclaimed winnings auto-pay after 24 hours.
- Buys from US, KR and AU are refused. An unfunded wallet gets `simulation_failed_unknown` or `INSUFFICIENT_FUNDS`.
- Unverified until a real order: whether `payoutUsd` or `newPayoutUsd` describes this order alone (the guard uses `newPayoutUsd ?? payoutUsd`); whether the unfilled part of a deposit returns; the SOL needed for fees and rent (the low-SOL warning assumes 0.01); whether a cancelled market refunds fees; what the claim endpoint returns when no claim is needed; whether `totalCostUsd` includes fees.

## ESPN match data

- `https://site.api.espn.com/apis/site/v2/sports/soccer/{eng.1|uefa.champions}/scoreboard?dates=YYYYMMDD`: one day per request (ranges return 400). Cached in memory 5 min, 45 s while a game is live.
- Prices, results and settlement always come from Jupiter. ESPN only adds crests, short names (Spurs, Nottm Forest), form, venue and the live score. Any ESPN failure must degrade to plain text, never an error.
- Crests are club trademarks served from ESPN's CDN: fine for the demo, needs licensed assets for a real product.
- Same source as Touchline (`../football-prediction/apps/api/src/integrations/espn.ts`).

## UI conventions

- Brand and tokens are in [brand.md](brand.md): Forest `#1F3D2B`, Sand `#E8DCC4`, Electric Purple `#8B5CF6` (purple means "covered" only; it fails as text, so purple text uses `text-brand-ink`). Use the Tailwind token classes (`bg-page`, `bg-card`, `text-ink`, `text-muted`, `border-line`, `bg-primary text-on-primary`, `bg-brand-wash text-brand-ink`), never raw hex outside the poster.
- Build screens from `src/components/ui.tsx` (Button, Card, Stat, Meter, Badge, Notice, Field, Choice, Tabs, Sheet…). Don't invent new card, button or field styles. Formatting helpers are in `src/lib/format.ts`.
- Wireframes for every screen and state: `.design/wireframes.html` (local, not committed).
- Money: naira as `₦` + `toLocaleString("en-NG")`; USD to 2 decimals. Times in WAT (`Africa/Lagos`).
- Mobile first: check at 375px wide for no horizontal scroll.
- Plain, short UI copy for shop owners who don't use crypto.
