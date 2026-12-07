# Blind review, 7 Dec 2026

A fresh AI agent reviewed this repository the way a first-round AI judge would. It had no access to our notes or opinions, only the repo, the live app and the hackathon's public criteria. It:

- read the README, docs and source;
- ran the typecheck, lint and tests;
- probed the live API with curl, using an unfunded wallet. Nothing was signed.

Its findings are listed below with what we changed in response. The prompt is in [judge-prompt.md](judge-prompt.md), so anyone can re-run it.

## Scores it gave (before the fixes)

| Criterion | Score |
|---|---|
| Real user and problem | 6 |
| Working end-to-end demo | 4 |
| Why Solana | 5 |
| Execution quality | 6.5 |
| Wedge focus | 5 |
| Track fit | 7 |
| Overall | 5.5 |

## Findings and what we did

| # | Finding | What we changed |
|---|---|---|
| 1 | No mainnet transaction, while the README's first table said "Live on mainnet: … buy cover … claim" | The README now says plainly that no USDC has been spent and what runs with and without a wallet (`45e660a`). A real purchase is still open |
| 2 | The live server allowed $250 per purchase while the README said $100 (a production env value) | The cap is $100 in code; the env value can only lower it (`1c6788e`, `effectiveCapUsd` in `src/lib/cover.ts`) |
| 3 | The receipt check failed open when the position's owner or market was missing; the shop name wasn't in the memo; one position could back many receipts; coverage used the shop-chosen ₦/$ rate | `63c44e1`: a pure, fail-closed `judgeReceipt`; memo `pc2` carries the shop name and a hash the page recomputes; coverage at today's rate; shared positions split pro rata; 18 tampered fixtures (`pnpm verify:receipts`) |
| 4 | The demo receipt (`/p/demo?t=…`) showed "This promo is covered" for any shop name | `63c44e1`: the demo receipt has a DEMO banner and watermark and never shows a check mark |
| 5 | The build route trusted the client's `neededContracts`, didn't tie `eventId` to `marketId` (cutoff bypass), and accepted any market | `1c6788e`: the market must be the event's full-time result market, the cutoff uses that event's kickoff, client contracts are bounded by the cap; `b19c9f6`: claims fail closed on a missing owner; `2b51517`: the builder warns about the cap in both modes |
| 6 | The pitch script's wording on demo labels could read as hiding demo mode | Reworded: the film discloses demo mode once, on its end card, and nothing else in the recordings is changed |
| 7 | The `fra1` region pin was unexplained | The README explains it: Jupiter refuses every order from Vercel's default US region, so routes run in Frankfurt and the region rule applies to the shop's own country |
| 8 | CLAUDE.md held stale, personal lines (private repo, 5 Dec status, a path to another project) | Trimmed to a neutral agent guide |
| 9 | The README was long, with no screenshots or film | The README now opens with the film, four frames and a claims table checked by `pnpm verify` |
| 10 | No CI, no route tests; tickets used ESPN's final score while the promo follows the 90-minute result | `378587e`: CI and `pnpm verify`; `1c6788e`: 15 guard tests; `30d2bde`: tickets wait for the 90-minute result after extra time |

## Not fixed

- **No mainnet purchase yet.** The README's "What's proven" section says so.
- **No outside users yet.**
- **The shared-cover check only looks at the signer's last 100 transactions.** This is stated in the README's Limits section.
