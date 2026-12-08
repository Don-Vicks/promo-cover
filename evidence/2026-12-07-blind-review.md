# Blind review, 7 Dec 2026

A fresh AI agent reviewed this repository the way a first-round AI judge would. It had no access to our notes or opinions, only the repo, the live app and the hackathon's public criteria. It:

- read the README, docs and source;
- ran the typecheck, lint and tests;
- probed the live API with curl, using an unfunded wallet. Nothing was signed.

Its findings are listed below with what we changed in response.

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
| 3 | The receipt check failed open when the position's owner or market was missing (and, found by the third review, when the rate feed was down); the shop name wasn't in the memo; one position could back many receipts; coverage used the shop-chosen ₦/$ rate | `63c44e1`: a pure, fail-closed `judgeReceipt`; memo `pc2` carries the shop name and a hash the page recomputes; coverage at today's rate; shared positions split pro rata; 18 tampered fixtures (`pnpm verify:receipts`) |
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

# Second blind review, 8 Dec 2026

A second fresh agent, with no access to the first review's notes, reviewed the repo after those fixes. Same rules: read everything, run `pnpm verify`, tsc and eslint, probe the live API with unfunded keys, sign nothing.

## Scores it gave (before the fixes below)

| Criterion | Score |
|---|---|
| Real user and problem | 5 |
| Working end-to-end demo | 4 |
| Why Solana | 4 |
| Execution quality | 6.5 |
| Wedge focus | 6 |
| Track fit | 6 |
| Overall | 5 |

## Findings and what we did

| # | Finding | What we changed |
|---|---|---|
| 1 | The film's customer-check scene shows the demo receipt reading "This promo is covered"; the recorder hid the demo receipt's label and can't re-record now that demo receipts never say covered | `ddabe23`: the recorder never touches the receipt page and waits for "Demo receipt" (or "This promo is covered" for a real `/p/<signature>`). 8 Dec: the film no longer shows the demo receipt page; the customer scene shows the demo poster instead. The third review points out the poster's own small "Demo poster: no real cover" line is also left out of the recording, so the scene is still a demo shown without its label; the film's end card is its only demo notice |
| 2 | No on-chain evidence | Not fixed: see below |
| 3 | The default promo (100 × ₦5,000 on a favourite) cost about $116, over the $100 cap | `3ee9aca`: the default is 25 orders (₦125,000), under the cap at any price |
| 4 | The demo's "exact price" was Keeper's estimate, not Jupiter's | `4e60fbd`: the demo asks the same build route for Jupiter's real quote, with the System Program address as owner, so no transaction comes back to sign; the sheet says "Quoted by: Jupiter" (or labels an estimate if Jupiter didn't answer). `97deb3f`: `pnpm verify` checks this live |
| 5 | Dust spam can push a receipt out of the 100-transaction window; a shop can sell its cover after writing the receipt | Both are now in the README's Limits. Spam can stall a receipt (the page says it can't confirm), never make it pass |
| 6 | "18 tampered receipts" overstated the attacks; the memo hash can be recomputed by anyone | `98d1595`, `bfce9c9`: the README and `pnpm verify` say "21 receipt cases: 3 honest ones pass, 18 must not", and the README says the hash only proves the memo wasn't edited; the checks against Jupiter decide |
| 7 | The receipt never checked that its market is the match's result market, or its kickoff | `d35ec15`: the reader re-reads the market's event from Jupiter; a side market, a wrong kickoff or an unreadable match fail closed. Three new fixtures (19–21) and a test on the real Chelsea–Liverpool event |
| 8 | Region: the server runs in Frankfurt and Keeper applies its own country rule | Unchanged; the README explains why (Jupiter refuses every order from Vercel's US region) |
| 9 | Public RPC by default; snapshot ran out on 12 Dec | `fb8dff9`: snapshot refreshed through 14 Dec (as far as Jupiter lists). A private RPC needs a key: see Not fixed |
| 10 | Leftovers: the review prompt in `evidence/`, another project named in the film docs, dead `eventKickoff` | `f9469e7`, `a696bbc`: removed |
| — | README claims: "Kalshi is US-only" (out of date), fees "a fraction of a cent" (Jupiter's trading fee is separate), "$100 per purchase" (it bounds the promo), "an unfunded wallet gets as far as the exact price" (Jupiter refuses some) | `98d1595`, `fd49469`, `3b18324`: corrected |

## Not fixed

- **No mainnet purchase, receipt or claim yet.**
- **No outside users yet.**
- **Public RPC and keyless Jupiter** until keys are set.

# Third blind review, 8 Dec 2026

A third fresh agent reviewed the repo after the second round of fixes, with the same rules: read everything (the evidence folder last), run `pnpm verify` and eslint, probe the live API with unfunded addresses, sign nothing.

## Scores it gave (before the fixes below)

| Criterion | Score |
|---|---|
| Real user and problem | 5 |
| Working end-to-end demo | 4 |
| Why Solana | 4 |
| Execution quality | 7 |
| Wedge focus | 6.5 |
| Track fit | 6 |
| Overall | 5 |

## Findings and what we did

| # | Finding | What we changed |
|---|---|---|
| 1 | No mainnet transaction | Not fixed: see below |
| 2 | The film shows the app in demo mode with its demo labels left out, and its captions describe a purchase in the present tense; the only notice is the end card | Not changed: see below |
| 3 | The region rule cites Polymarket's list, which also lists Germany as close-only, while the server runs in Frankfurt | The README states this and why the server is there, and no longer lists Frankfurt as a safety feature (`f8e23b4`). Whether Jupiter judges server-built orders by the server's country is an open question for Jupiter |
| 4 | With the rate feed down, the receipt check valued the cover at the shop's own ₦/$ rate, so an inflated rate passed | `0739175`: an unreadable rate is "unconfirmed"; fixture 22 covers an inflated rate with the feed down. `32ab1db`: a second rate source |
| 5 | The poster printed "This promo is covered" before any receipt | `dd4024c`: "Cover pending" until the receipt exists |
| 6 | The guard only covers orders Keeper builds; `/execute` relays any signed transaction | Stated in the README (`f8e23b4`) |
| 7 | "Without trusting Keeper" and "refunds are funded" overclaimed | `edf3e61`, `f8e23b4`: the app and README now say the scan checks the shop holds the cover right now. The film, rendered before this change, still shows the old poster line "Scan to check the refunds are funded" |
| 8 | A well-formed made-up signature got a 200 "Still confirming" page | `c00e58f`: 404 unless Solana knows the signature; read errors say "Couldn't check right now"; `pnpm verify` tests a fake signature live |
| 9 | Weak "why Solana": no program, the receipt is a memo judged off-chain | Not fixed |
| 10 | No evidence of a real user | Not fixed |
| 11 | Hiding a shared cover costs about 100 dust transactions | Already in Limits; not fixed |
| 12 | README too long | Not changed |
| 13 | Malformed build bodies got "Connect a wallet first"; the demo check could be fooled by a shop name | `d251fdf`, `b3d3c62` |

## Not fixed

- **No mainnet purchase, receipt or claim yet.**
- **The film shows the app in demo mode without its in-app demo labels**; its end card says the app is shown in demo mode.
- **No outside users yet.**
- **No Solana program**: the receipt is an SPL memo checked against Jupiter's API.

# Fourth blind review, 8 Dec 2026

A fourth fresh agent reviewed the repo after the third round of fixes, same rules. The film was left as it is by the owner's choice.

## Scores it gave (before the fixes below)

| Criterion | Score |
|---|---|
| Real user and problem | 5 |
| Working end-to-end demo | 4 |
| Why Solana | 4 |
| Execution quality | 7 |
| Wedge focus | 5.5 |
| Track fit | 6 |
| Overall | 5 |

## Findings and what we did

| # | Finding | What we changed |
|---|---|---|
| 1 | No mainnet transaction | Not fixed |
| 2 | The film's customer scene shows a demo poster as covered, with the retracted "refunds are funded" line | Not changed (owner's choice); stated above |
| 3 | The README's lead example ("If Arsenal win", a 62% favourite, ₦500,000) is a cover the server refuses over the $100 cap | `3b12adb`: the README uses the film's example, Chelsea away at Man City (about 18%), and states what the cap allows |
| 4 | "Checks on-chain", "check by hand on Solscan" and the hash's "verified" label were stronger than the code | `092e112`: checked against Jupiter's record of the cover; the hash "matches the terms" |
| 5 | The README said 3 honest fixtures; 2 expect covered | `86dbafa` |
| 6 | The region list blocks the UK but not other countries on Polymarket's close-only list | Not changed; the README states the list and the open question |
| 7 | `/execute` accepted a number as the transaction | `d1be881`; the server not knowing the promo is now in Limits (`c7f6efa`) |
| 8 | The demo hid the saved-prices notice | `902f8c5` |
| 9 | Payout timing, rescheduled matches | In Limits (`c7f6efa`) |
| 10 | Keyless Jupiter and public RPC | 8 Dec: a Jupiter API key is set in production. The RPC is still the public endpoint |
| 11 | Internal notes in the PRD, stale pointers, an unused component; an 88-character run of 1s got "Couldn't check"; `/status` hid errors | `a7359f5`, `f3cfb58`, `8bfdcf3`, `b0d01f4` |

## Not fixed

- **No mainnet purchase, receipt or claim yet.**
- **The film shows the app in demo mode without its in-app demo labels**, and its poster shows the old "refunds are funded" line; its end card says the app is shown in demo mode.
- **No outside users yet.**
- **No Solana program**: the receipt is an SPL memo checked against Jupiter's API.
- **Public RPC** (a Jupiter API key is set in production since 8 Dec).

