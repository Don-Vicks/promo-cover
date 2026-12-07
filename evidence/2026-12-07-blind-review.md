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
| 1 | No mainnet transaction, while the README's first table said "Live on mainnet: … buy cover … claim" | FIXES_1 |
| 2 | The live server allowed $250 per purchase while the README said $100 (a production env value) | FIXES_2 |
| 3 | The receipt check failed open when the position's owner or market was missing; the shop name wasn't in the memo; one position could back many receipts; coverage used the shop-chosen ₦/$ rate | FIXES_3 |
| 4 | The demo receipt (`/p/demo?t=…`) showed "This promo is covered" for any shop name | FIXES_4 |
| 5 | The build route trusted the client's `neededContracts`, didn't tie `eventId` to `marketId` (cutoff bypass), and accepted any market | FIXES_5 |
| 6 | The pitch script's wording on demo labels could read as hiding demo mode | Reworded: the film discloses demo mode once, on its end card, and nothing else in the recordings is changed |
| 7 | The `fra1` region pin was unexplained | FIXES_7 |
| 8 | CLAUDE.md held stale, personal lines (private repo, 5 Dec status, a path to another project) | Trimmed to a neutral agent guide |
| 9 | The README was long, with no screenshots or film | FIXES_9 |
| 10 | No CI, no route tests; tickets used ESPN's final score while the promo follows the 90-minute result | FIXES_10 |
