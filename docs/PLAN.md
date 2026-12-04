# Promo Cover: build plan (3–8 Dec 2026)

Entry: Solana Perps & Prediction Markets hackathon, main track. Submit by **Tue 8 Dec 18:00 WAT**; the hard close is 22:00 WAT. Requirements and specs: [PRD.md](PRD.md).

Updated Fri 4 Dec, late evening.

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
- **Reaching the API:** `api.jup.ag/prediction/v1` answers from Nigeria without a key. The keyless limit is 0.5 requests/s. Jupiter blocks only US and South Korea IPs. *(Superseded 4 Dec: the docs now list Australia too. See below.)*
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

## Checked in Jupiter's docs and OpenAPI spec (4 Dec)
Read from developers.jup.ag on 4 Dec. These are documented, not yet seen in a real response from our wallet.
- **Region:** buy orders from **US, South Korea and Australia** IPs get `unsupported_region` ("Trading is not available in your region"). The code already blocks AU (`region.ts`).
- **Deposit mint:** JupUSD or USDC. The spec's default `depositMint` is the USDC mint we use. *Resolves the old "USDC or only JupUSD?" question on paper; the first buy confirms it.*
- **Submitting:** the spec says sign the order and send it to `POST /execute` with `execution.context` unchanged; the guides also show sending it over your own RPC. We use `/execute`. *Resolves the old "/execute or sendRawTransaction?" question.* **Claim transactions are different:** they are signed and sent to Solana directly, with no `/execute`.
- **Order status:** `created`, `partiallyfilled`, `filled`, `failed`. Polling straight after submitting can return `pending` or "no order history found". `GET /orders/{pubkey}` returns 400 once a filled order's account closes; use `/orders/status` or `/history`.
- **Positions are PDAs of owner + market + side.** Two promos by one wallet on one outcome share one position. (PRD § 7.5 says how we handle it.)
- **Contracts are fractional.** Use `contractsMicro` (string, `BigInt`) for maths and `contractsDecimal` for display; the legacy `contracts` is floored. Fills round down to 0.01 contracts.
- **Order build response** includes `slippageBps`, `maxSlippageBps`, `maxBuyPriceUsd` (nullable), `payoutUsd` and `newPayoutUsd`. The request schema has no max-price field.
- **Market states:** `open`, `closed`, `cancelled`; `result` is `null`, `yes` or `no`. A resolved market stays `closed` with `result` set.
- **Claim:** `400 Market not settled yet` before resolution; some markets settle automatically and the endpoint says no claim is needed; no claim fee.
- **Live score:** `GET /events/{eventId}/score` returns `score`, `period`, `elapsed`, `live`, `ended`, or `null`.
- **Fee table:** our fee model matches the docs' table within a cent (100 contracts: $0.34 at 5¢, $0.63 docs vs $0.64 ours at 10¢, $1.32 at 25¢, $1.68 docs vs $1.69 ours at 40¢). It errs high, which is the safe side for a quote.

**Still to verify on a real order** (needs D1): which of `payoutUsd` / `newPayoutUsd` is this order alone; whether the unfilled part of a deposit returns when the order closes; the SOL needed for fees and account rent; how long Polymarket takes to resolve a football market; whether a cancelled market refunds fees too; the exact "no claim needed" response.

## Done (3 Dec)
- Repo, with dependencies installed offline from the pnpm store.
- `src/lib/jupiter.ts`: lists EPL and UCL matches and picks the result markets.
- `src/lib/cover.ts`: quote, fee estimate, incremental top-up and the $5 minimum.
- 6/6 tests passing (`pnpm test`).
- Promo setup screen with live prices: match, outcome, refund per order, most orders, and ₦ per $1 from CoinGecko USDT/NGN. It shows the worst case without cover against the worst case with cover.

## Done (4 Dec)
- Make-it-cheaper panel and break-even line (Q5, Q6).
- Hedge-only guard (B4) and per-purchase cap (B5).
- Server routes `/api/cover/build`, `/execute`, `/status/[order]`.
- Wallet connect and the buy flow: exact price → sign → execute → poll (B1–B3). **Not run with money.**
- Region pin to `fra1` and buy refusal for US, KR, AU (B6).
- Snapshot fallback with buying off (B7).
- 13/13 tests passing. (README still says 6/6: fix before submitting.)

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

Note (4 Dec, late): the receipt goes in a separate transaction after the cover, not inside Jupiter's order transaction (PRD § 7.2). The "live run" row depends on D2, and "the cover on Solscan" depends on D1.

## Hour-by-hour plan, Sat 5 → Tue 8
All times WAT. Kickoffs are from the 4 Dec snapshot (`src/lib/snapshot.json`); recheck the live list each morning. **No step below spends money.** Every step that would is marked ⛔ D1 and only happens if Victor approves it.

### Sat 5 Dec: finish the build
| Time | Work | Output |
|---|---|---|
| 09:00–09:45 | Deploy to Vercel (`fra1`). Run the no-spend checklist A1–A6 below. | Deployed URL that lists live matches and returns a real build preview. |
| 09:45–11:30 | **S1 + S2:** `resultState()` with tests; `/api/cover/position/[pubkey]`; `/api/cover/claim`; results card with Claim button. | Tests for every state row in PRD § 7.1. |
| 11:30–12:00 | **D1 checkpoint 1.** Ask Victor once, with the list in "First real purchase". No answer = no spend. | Decision noted in PRD § 13. |
| 12:00–13:30 | **O1:** order log (add, edit, delete, close at most orders or cutoff); `promoPhase()` with tests. | Order log in localStorage. |
| 13:30–14:00 | Break. | |
| 14:00–16:00 | **R1 + R2:** memo encode/decode with tests; "Write receipt" step; `/p/[id]` page with all states, including "not covered yet". | `/p/` renders from a fixture transaction in tests; on mainnet only after ⛔ D1. |
| 16:00–17:00 | **S3 + S4:** refund list, CSV, result summary, with tests. | |
| 17:00–18:00 | Edge cases from PRD § 7.5: keep polling past `partiallyfilled`, read the position after a fill, same-market check, slippage display, SOL balance check. | |
| 18:00 | **D2 deadline:** who runs Sunday's promo. | Name of the shop and the wallet that would hold cover. |
| 18:00–19:00 | Promo terms text and poster copy for Sunday. Victor posts it himself, or gives it to the vendor. (We don't contact anyone.) | Text ready to paste. |
| 19:00–20:00 | **O2 + O3** UI: top-up card and the final cutoff card. First to cut if late. | |
| 20:00–21:30 | Full dry run on the deployed app up to the wallet prompt, then decline. Screen-record it for the videos. | Clean b-roll with no spend. |
| 21:30–22:30 | Update README status table and test count. Buffer. | |
| (optional) | ⛔ D1: if Victor approved a Saturday test, a $5 cover on Brentford v Man City (21:00 kickoff, cutoff 20:30) shows buy → result → claim or expiry before Sunday. | Only if approved. |

### Sun 6 Dec: live promo
| Time | Work | Output |
|---|---|---|
| 09:00–10:30 | Fix what the dry run found. If ahead: R3 QR code and poster. | |
| 10:30–11:00 | **D1 checkpoint 2** (last useful one for a result before Tuesday). | |
| 11:00 | Promo opens (Victor or the vendor posts it). | |
| 11:00–17:00 | Log real orders as they come in. ⛔ D1: buy cover (`upfront`) by about 15:00; write the memo; put the `/p/` link on the post. Without D1: log orders, show the uncovered worst case, record the decline-at-wallet step. | Real order log. |
| 17:00 | Cutoff (kickoff 17:30). ⛔ D1: final top-up if one is offered. Promo locks. | |
| 17:30–19:30 | Match. Record the `/p/` page and results card live. | Video clips. |
| 19:30–23:00 | Full time. Results screen: `awaiting`, then `happened` / `didnt`. ⛔ D1: claim if claimable, otherwise record "No refunds owed". Refund list. | Result clips, Solscan links if any. |

### Mon 7 Dec: settle, polish, record
| Time | Work | Output |
|---|---|---|
| 09:00–10:00 | ⛔ D1: if not claimed yet, claim, or confirm the keeper auto-claim (24 h after settlement). Record the summary. | |
| 10:00–13:00 | Polish: copy, empty states, mobile layout, error messages. Fix flaky bits. | |
| 13:00–15:00 | README rewrite (status, how it works, how to verify on Solscan, limits, what ran with real money). | |
| 15:00–18:00 | Record the technical video (5 min). | Draft cut. |
| 18:00–20:00 | Record the pitch video (3 min). | Draft cut. |
| 20:00–22:00 | Buffer. Repo hygiene check (no keys, no `.env`). | |

### Tue 8 Dec: submit
| Time | Work |
|---|---|
| 09:00–12:00 | Final video edits and upload. Check the links play logged out. |
| 12:00–14:00 | Submission checklist below. Repo public. |
| 14:00–16:00 | Fill the submission form; check every link in a private window. |
| 16:00–18:00 | Buffer. **Submit by 18:00.** |
| 18:00–22:00 | Hard-close buffer only. No new features. |

## Cut order if late
1. Live score.
2. Promo terms generator (keep the fixed rules text).
3. QR code (keep the `/p/[id]` link).
4. Incremental top-up (buy the whole cap once instead).
5. Customer list (show the refund total only).

The core is never cut: quote → buy → claim on mainnet. If D1 stays "not yet", the core shown is quote → exact price → wallet prompt, plus the claim and result paths tested against Jupiter's documented shapes, and the video says so.

## Test plan
### Unit tests to add (`node --test`, no network)
| File | Test |
|---|---|
| `result.test.ts` | `resultState` returns each of the 7 states in PRD § 7.1 from fixture market + position objects; `position_lost` event without a position still gives `didnt`; `cancelled` wins over everything. |
| `result.test.ts` | Summary: net cost = cover − payout + refunds for `happened`, `didnt`, `cancelled`; surplus case (fewer orders than cap). |
| `memo.test.ts` | Encode → decode round trip; output under 200 bytes with a 44-char position; rejects wrong prefix, wrong version, missing keys, non-numeric `r`/`n`/`x`/`k`. |
| `memo.test.ts` | Terms hash is stable for the same terms in any key order and changes when any term changes. |
| `memo.test.ts` | `/p/` check: mismatch when position owner ≠ memo signer, or marketId differs, or `isYes` is false. |
| `orders.test.ts` | `promoPhase`: open → locked at kickoff − 30 min; locked at most orders; kickoff moved later re-opens a promo not yet at its cutoff. |
| `orders.test.ts` | Refund owed = smaller of order amount and refund per order; total; CSV escapes commas, quotes and newlines. |
| `cover.test.ts` | `nextTopUp` with fractional `contractsHeld` from `contractsMicro` (e.g. `"20990000"`); BigInt parsing of a micro string above 2^53. |
| `cover.test.ts` | Top-up guard uses the position total after the order (`newPayoutUsd`) and doesn't refuse a valid top-up when contracts are already held. |
| `cover.test.ts` | Same-market check: an existing position on the market blocks a new promo unless it is the same promo. |
| `matches.test.ts` | `listMatches` cutoff: a match 29 min away is hidden, 31 min away is shown (inject the fetcher). |
| `status.test.ts` | Status mapping: `created` and `partiallyfilled` keep polling; `filled` and `failed` stop; errors count as `pending`. |
| `build.test.ts` | Build validation pulled into a pure function: blocked country → 451; over the cap → 400; after the cutoff → 409; non-open market → 409. |

### Manual checklist on mainnet
**A. No spend: run on the deployed app any time**
| # | Check | Pass |
|---|---|---|
| A1 | Home page lists live matches from `fra1` | Matches load; no snapshot banner. |
| A2 | Quote for 100 × ₦5,000 on Spurs v Arsenal | Numbers match the quote maths. |
| A3 | Connect Phantom, then Solflare | Address shows. |
| A4 | "Get exact price" with Victor's wallet | Jupiter's preview shows contracts, fee and payout. A build creates nothing on-chain. |
| A5 | "Sign and buy" → **decline in the wallet** | Back to the preview; nothing in the wallet's history. |
| A6 | Region: request `/api/cover/build` with `x-vercel-ip-country: US` on `pnpm dev` (on Vercel the edge sets this header; whether a client value is overwritten is to verify) | 451 with the plain message. |
| A7 | Over-cap: raise deposit above `MAX_DEPOSIT_USD` | 400 with the cap. |
| A8 | Snapshot: run `pnpm dev` with the network off (`JUP_BASE` is a constant, not an env var) | Banner shows; buying off. |
| A9 | Results card against a public resolved position found via `GET /trades` (test only, never presented as ours) | Correct state shown; Claim hidden for a wallet that doesn't own it. |
| A10 | `/p/` with a memo transaction from a fixture | All page states render. |
| A11 | Phone width (375 px) for home, results and `/p/` | No horizontal scroll. |

**B. ⛔ Only after Victor approves (D1)**
| # | Check | Pass |
|---|---|---|
| B1 | $5 cover on a match that ends before Tuesday | `filled` (or `failed` with deposit returned); position on Solscan. |
| B2 | Note `payoutUsd`, `newPayoutUsd`, `estimatedTotalFeeUsd`, actual fee, SOL spent | Values written into PRD § 7 "to verify" items. |
| B3 | Write the memo receipt | Memo on Solscan; `/p/` shows "covered". |
| B4 | Open `/p/` on a phone in a private window | No wallet asked for. |
| B5 | After full time: result state | Matches the market's `result`. |
| B6 | Claim if it won; otherwise `didnt` | `claimed: true` or "No refunds owed", with signatures. |

## First real purchase: what it would prove
Victor owns this decision (D1). Nothing in this plan spends money until he says yes. One $5 purchase on a match that ends by Sunday night would prove, on mainnet:
1. Jupiter accepts a USDC deposit for an EPL result market from our `fra1` server, and `/execute` with the context works.
2. The order goes `created` → `filled` (or `failed`), and how long that takes.
3. Whether a partial fill happens at $5 size and whether the unfilled deposit comes back.
4. The real fee against our estimate, and the SOL spent on fees and rent.
5. Which of `payoutUsd` / `newPayoutUsd` describes this order (needed for the top-up guard).
6. That the position appears under the shop's wallet and on Solscan.
7. That the memo receipt and `/p/` page work against a real position.
8. How long the market takes to resolve after full time.
9. The claim transaction (if the outcome happens) or the `position_lost` path (if not).
10. That the whole loop runs without us holding anything: every transaction signed by the shop's wallet.

Cost: $5 USDC plus network fees. If the outcome happens it pays back about $5 ÷ price. Pick a match that ends by Sunday night, or the result can't be shown before submission (Tuesday's UCL games kick off at 18:45 WAT).

## Pitch video (3 minutes)
| Time | Screen | Words (approximate) |
|---|---|---|
| 0:00–0:20 | A suya spot / WhatsApp promo post: "Free if Arsenal win" | "Match-day promos fill shops in Lagos. 'Free if Arsenal win.' But if Arsenal do win, the owner refunds every order. A hundred orders at five thousand naira is half a million naira on one afternoon." |
| 0:20–0:40 | Simple outcome table | "Big brands cover this risk with underwriters or prediction markets. A suya spot can't. Promo Cover lets any shop do it from its own wallet." |
| 0:40–1:20 | App: pick the match, outcome, refund, most orders | "The shop sets the promo. Promo Cover shows the worst case: ₦500,000 without cover. With cover, a fixed cost, whatever the score. And the break-even: how many extra orders pay for it." |
| 1:20–1:45 | Make-it-cheaper panel | "Cover on the favourite is expensive. A draw or half-price promo costs much less. The shop picks with numbers." |
| 1:45–2:15 | Exact price → wallet prompt (→ fill, if D1) | "Cover buys the outcome's YES contracts on Jupiter's prediction market, Polymarket liquidity, settled in USDC on Solana. The shop signs in its own wallet. We never hold money." Say plainly whether this run used real money. |
| 2:15–2:40 | `/p/` page on a phone; result card | "Customers see the promo is covered on a public page with Solana links. No wallet, no crypto. After the match: claim the payout and get the refund list, or nobody is owed anything." |
| 2:40–3:00 | Sunday's real orders (D2) | "We ran it on Spurs v Arsenal with real customers. Promo Cover: run the promo, know your worst case before kickoff." |

## Technical video (5 minutes)
1. **0:00–0:30 Architecture.** Next.js on Vercel `fra1`; server routes; Jupiter Prediction API; Solana mainnet; no custom program. Why server-side: API key and the region rule.
2. **0:30–1:15 Picking the right markets.** ~230 markets per match; titles reused by spreads and half-time; match on rule text. Show the fixture test.
3. **1:15–2:00 Cover maths.** Contracts = ⌈cap ÷ rate⌉; fee model against the docs' table; $5 minimum; deposit sizing; make-it-cheaper and break-even. Run `pnpm test`.
4. **2:00–2:45 Buying.** Build → preview from Jupiter → hedge-only guard (422) → beta cap → wallet signs → `/execute` with context → status polling (`created`, `partiallyfilled`, `filled`, `failed`).
5. **2:45–3:30 Receipt.** Memo format, terms hash, why it's a separate transaction, `/p/` with no database: signature → memo → position owner check.
6. **3:30–4:15 Orders, top-ups, cutoff, same-market rule.** Position is a PDA of owner + market + side; one promo per wallet per market.
7. **4:15–4:45 Settlement.** Result states, claim transaction sent straight to Solana, 24 h auto-claim fallback, refund list.
8. **4:45–5:00 What's real.** Which steps ran on mainnet with money, which are tested against documented shapes, and what's next.

## Judge Q&A
| # | Question | Honest answer |
|---|---|---|
| 1 | "Isn't this just betting?" | The shop already holds the risk: if Arsenal win, it owes refunds. Cover holds the opposite side, so the result stops changing the shop's money. The app won't buy without a promo or beyond its cap (hedge-only guard, tested). |
| 2 | "Cover costs about the expected refunds. Why pay?" | It doesn't save money on average, and we say so on every quote. It turns an unknown bill of up to ₦500k into a known one before kickoff. Small shops can't absorb the worst case; that's why they skip the promo. The break-even line shows how many extra orders pay for it. |
| 3 | "What does this add beyond Jupiter?" | Sizing cover to a naira refund cap, the cheaper-promo comparison, the hedge guard, top-ups as orders come in, the cutoff, the on-chain promo receipt with a public page, and the refund list. Jupiter supplies the market; we turn it into insurance a shop can use. |
| 4 | "Why Solana?" | Jupiter's prediction markets run on Solana with USDC settlement. Positions are accounts the shop's own wallet owns. Fees are small enough that a $5 cover and a memo receipt make sense. The shop can use a wallet it may already have, like Phantom or Solflare. |
| 5 | "Did you buy cover with real money?" | Answer with what's true on the day. If D1 stayed "not yet": "Not yet. Everything up to the signature runs on mainnet with Jupiter's real order build; the purchase step is built and tested but hasn't been run with money." |
| 6 | "Small shops don't hold USDC." | True today, and it's the main adoption barrier. The shop needs USDC and a little SOL. A naira on-ramp is future work, not built. The first users are shops already doing P2P or exchange trades. |
| 7 | "What if the customer thinks Arsenal won but the market says otherwise?" | The promo uses the market's rules word for word: 90 minutes plus stoppage, no extra time or penalties; cancelled match means no refunds. The poster and `/p/` page print those rules. |
| 8 | "Is this legal in Nigeria?" | A chance-based promo may need an NLRC or state permit, and FCCPC draft rules are pending. We state it in the app and README and claim no compliance. Polymarket's terms for Nigerian users behind Jupiter are an open question too. |
| 9 | "How do customers know the shop will refund?" | The `/p/` page proves the refunds are funded: terms signed by the shop's wallet, and a cover position owned by that wallet. It can't force the shop to pay; that is still the shop's promise. |
| 10 | "Jupiter's API is beta and blocks some countries. What if it changes?" | The client is one thin file with tests on real fixtures, and the market sits behind a small interface so another source can plug in. Buying is refused from US, KR and AU as Jupiter requires; quotes stay visible everywhere. If Jupiter is down, quotes fall back to a dated snapshot with buying off. |

## Submission checklist
- [ ] Repo **public** at submit time; no keys or `.env` files in history (`git log -p | grep -i key` check); MIT `LICENSE` present.
- [ ] README: one-line pitch, how it works, status table (true on the day, tests 13+/13+), how it uses Solana, run steps, limits, and **what ran with real money and what didn't**.
- [ ] README links: deployed app, PRD, PLAN, both videos, Solscan links (only if D1 happened).
- [ ] Deployed app loads live matches from `fra1` and a fresh private window can reach "Get exact price".
- [ ] Pitch video (≤ 3 min) and technical video (≤ 5 min) play logged out.
- [ ] Customer data: no real customer names or phone numbers in any screenshot or video.
- [ ] Every claim in the videos and README matches what was actually done (D1, D2).
- [ ] Submission form filled and every link checked in a private window. **Submitted by 18:00 WAT Tue 8 Dec.**

## Open decisions
| # | Decision | Owner | Status |
|---|---|---|---|
| D1 | Spend real USDC on a first mainnet cover? Victor has said **not yet**. The plan shows everything up to signing without spending. "First real purchase" above lists what one $5 buy would prove. A result before Tuesday needs a match that ends by Sunday night. Writing a memo also needs a small SOL fee, so it is part of this decision. | Victor | **Open. No spend scheduled.** |
| D2 | Sunday's live promo (Spurs v Arsenal, 6 Dec, 17:30 WAT): Victor himself, or a vendor he knows? | Victor | **Open.** Needed by Sat 18:00 WAT. |
| D3 | Database or browser + memo for the hackathon? | Us | Browser + memo (proposal). |
| D6 | Polymarket's terms behind Jupiter for Nigerian users. | Us | Open. |
| D7 | Jupiter API key and a dedicated RPC endpoint (accounts in Victor's name). | Victor | Open. Not needed for the demo. |

## Open questions
- Nigerian promo law: a chance-based promo may need an NLRC or state permit, and the FCCPC draft 2026 rules are pending. The app states this; it doesn't claim compliance.
- The "to verify" items under "Checked in Jupiter's docs" above; all need a real order.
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

Note (4 Dec, late): Jupiter's docs now list Australia as blocked as well, and the code refuses AU buyers too.
