# Keeper: product requirements

Status: draft, 4 Dec 2026 (late evening) · Owner: Victor Shallangwa

## 1. Summary
Keeper lets a small business run a "free if <team> win" promo without risking a loss it can't afford. It works out the most the promo can cost and offers to cap that by buying the outcome on a live prediction market (Jupiter, with Polymarket liquidity, settled in USDC on Solana). If the outcome happens, the payout funds the refunds. If not, nobody is owed anything. Either way, the shop knows its cost before kickoff.

Customers never touch crypto. Only the shop's wallet does.

## 2. Problem
- **Match-day promos work.** "Free if Arsenal win" fills a bar, a suya spot or an online store on a big match day, especially in football-heavy markets like Nigeria.
- **The tail risk stops small shops.** With 100 orders at ₦5,000, a win costs ₦500,000 in refunds on one afternoon. That can wipe out a month's profit, so most shops never run the promo, or run it and hope.
- **Big brands already solve this off-chain.** They pay prize-indemnity underwriters, or hedge on prediction markets. Forme hedged a World Cup cashback promo on Kalshi. EGOHOME covered a possible $55k payout for $2.5k. Kalshi says about 500 small businesses use it as "microinsurance".
- **Small shops have no access.** Underwriters don't write ₦500k policies, and there's no tool that turns a shop's promo into a market position and a poster customers can check.

## 3. Users
| User | Who | What they need |
|---|---|---|
| **Primary: the shop owner** | Bar, restaurant, suya spot, or an online seller on WhatsApp or Instagram. Runs promos already, or would. Comfortable with mobile money. May or may not hold crypto. | Know the worst case before agreeing to a promo, pay a fixed cost, and know who to refund afterwards. |
| **Secondary: the customer** | Buys during the promo. Doesn't know or care about crypto. | Trust that the refund is real, and receive it the usual way (transfer or cash). |
| **Tertiary: a promo partner** | A brand, agency or club fan page funding a promo for several outlets. | Cover across outlets, one report. (Later.) |

**Persona.** Chinedu runs a suya spot in Lagos. On Sunday Arsenal play Spurs and half his regulars support Arsenal. He wants a packed Sunday, but can't risk ₦500k. He has a Phantom wallet from a past P2P trade and buys USDC on an exchange when he needs it.

## 4. Goals and non-goals
**Goals**
1. A shop sees its worst case, with and without cover, in naira, in under a minute.
2. A shop can buy cover from its own wallet in a few taps, at the exact market price shown before signing.
3. Cover tracks the promo: it never exceeds what the promo can cost (hedge only).
4. After the match the shop has a clear result: cover paid out or expired, and a refund list in naira.
5. A customer can check that a promo is covered, without a wallet.

**Non-goals (for now)**
- Holding customer or shop funds. The app is non-custodial.
- Paying refunds. The shop pays them the usual way; the app gives the list.
- Naira on-ramp. The shop needs USDC on Solana today.
- Our own prediction market, oracle or program.
- Speculative trading. The app won't buy without a promo, or more than the promo needs.
- Legal compliance for chance-based promos. The app states the permit risk; it doesn't solve it.

## 5. How it works (user flow)
1. **Set up the promo.** The shop picks:
   - the match (EPL and Champions League, from live markets);
   - the outcome that makes orders free (home win, draw, away win);
   - the refund per order (₦);
   - the most orders that can qualify.
2. **See the worst case.** Without cover, the full refund bill. With cover, the cover cost, whatever the score. Plus the break-even: "the promo pays for its cover if it brings N extra orders".
3. **Make it cheaper (optional).** The same promo priced every other way on this match: each outcome, full or half refund. Cheapest first, one tap to switch.
4. **Buy cover.** Connect a wallet and get the exact price from Jupiter (contracts, fee, payout). Sign in the shop's wallet, and the app tracks the fill until it shows "Covered" with Solscan links.
5. **Promo receipt.** The promo's terms are written on-chain with a memo, linked to the cover position. A public page and a QR code for the poster show "This promo is covered".
6. **Take orders.** The shop logs each qualifying order (amount, customer name or phone). Cover tops up as orders come in once the shortfall is worth $5 (Jupiter's minimum). At the cutoff before kickoff, any remaining shortfall is bought and the promo closes.
7. **After the match.**
   - If the outcome happened: claim the payout to the shop's wallet. The app shows the refund list in naira.
   - If not: the cover expires and nobody is owed anything.
   - If the match is cancelled: Jupiter refunds the cover automatically, and the promo terms say there are no refunds.

## 6. Requirements
Priority: **P0** must be in the hackathon demo · **P1** should be · **P2** later.

"Done when" is the acceptance criterion. A requirement is done only when its criterion passes: by a unit test where one is named, otherwise by a manual check on the live app.

### Quote and promo setup
| ID | Requirement | P | State | Done when |
|---|---|---|---|---|
| Q1 | List upcoming EPL and UCL matches with their full-time result markets (home win, draw, away win). Hide matches less than 30 minutes from kickoff. | P0 | Done | The home page lists every EPL/UCL event Jupiter returns that has both win markets, earliest first. A match 29 minutes from kickoff is not listed (unit test to add on the cutoff filter with a fixed `now`). |
| Q2 | Match the right markets by rule text, not title (titles are reused by spread and half-time markets). | P0 | Done, tested on a real fixture | On the Chelsea v Liverpool fixture the picker returns POLY-7390951, 7390952 and 7390953, and none of the same-titled decoys (existing test). |
| Q3 | Quote: cap, contracts, premium, estimated fee, worst case with and without cover, in ₦ and $. | P0 | Done | 100 × ₦5,000 at ₦1,450/$ and 28¢ gives cap ₦500,000, 345 contracts, premium $96.60, and a covered worst case below the uncovered one (existing test). |
| Q4 | Live ₦/$ rate (CoinGecko USDT/NGN), editable by the shop. | P0 | Done | The rate field is pre-filled from CoinGecko when it answers and falls back to 1,450 when it doesn't. Every naira figure updates when the shop edits it. |
| Q5 | Break-even extra orders, from the shop's profit per order. | P1 | Done | ₦100,000 cover at ₦1,500 profit per order shows 67 extra orders; profit 0 hides the line (existing test). |
| Q6 | Make-it-cheaper panel: each outcome × full or half refund, cheapest first. | P1 | Done | Three outcomes give six rows sorted by naira cost. "Use" switches outcome and refund, and the quote updates (existing test for the sort). |
| Q7 | Warn when cover is under Jupiter's $5 minimum. | P0 | Done | 5 × ₦2,000 at 28¢ (7 contracts) shows the minimum warning (existing test). |
| Q8 | More promo outcomes: "win by 2+", both teams score, first-half result. | P2 | Not started | Each new outcome is picked by rule text and has a fixture test, as for Q2. |

### Buying cover
| ID | Requirement | P | State | Done when |
|---|---|---|---|---|
| B1 | Connect Phantom, Solflare or any Wallet Standard wallet on mainnet. | P0 | Done | On the deployed app, Phantom and Solflare both connect and the button shows the shortened address. |
| B2 | Exact price before signing: Jupiter's build returns contracts, fee and payout. | P0 | Done | "Get exact price" calls `/api/cover/build`, which calls `POST /orders`. The preview shows Jupiter's `contractsDecimal`, `estimatedTotalFeeUsd` and `payoutUsd`, not our estimate. Checked on mainnet without signing (no spend). |
| B3 | Sign in the shop's wallet, submit, and poll the fill to "filled" or "failed". | P0 | Done, **not yet run on mainnet** | One real purchase reaches `filled` (or `failed` with the deposit back in the wallet), and the screen shows the position and transaction on Solscan. **Blocked on D1.** Without D1: the wallet prompt opens with Jupiter's transaction and declining it returns to the preview with nothing sent. |
| B4 | Hedge-only guard: refuse any cover whose payout exceeds what the promo can cost, beyond the $5 minimum and 5% price movement. | P0 | Done, tested | A build whose payout is over the allowance returns 422 and nothing is offered for signing (existing test on `withinCap`; route test to add). |
| B5 | Beta spending cap per promo ($100; `MAX_DEPOSIT_USD` can only lower it). | P0 | Done | A request above the cap returns 400 with the cap in the message. |
| B6 | Refuse buying from countries Jupiter blocks (US, KR, AU); quotes stay visible. Server pinned to Frankfurt. | P0 | Done | A request with `x-vercel-ip-country: US` gets 451 from `/build` and `/execute`, and the page still shows quotes (existing test on `buyingBlocked`). |
| B7 | If live prices fail, show a dated snapshot with buying switched off. | P1 | Done | With Jupiter unreachable, the page shows the snapshot banner and the Buy section shows the reason instead of the button (existing test on `chooseMatches`). |
| B8 | Keep a record of each purchase with its promo terms. | P0 | In the browser now; server storage is P1 | After a purchase, `localStorage["promo-cover:records"]` holds the promo terms, position, order and signature. With storage blocked, the purchase still completes. |

### Promo receipt and customer trust
| ID | Requirement | P | State | Done when |
|---|---|---|---|---|
| R1 | Write promo terms (match, outcome, refund per order, most orders, kickoff, cover position, hash of the terms) on-chain with the SPL Memo program. | P1 | Done, **not yet run on mainnet** | After a filled cover, the shop signs one memo transaction. The memo decodes back to the same terms (round-trip test), is under 200 bytes, and its link opens on Solscan. Spec in § 7.2. |
| R2 | Public page `/p/[id]` showing the promo terms, the cover status and Solscan links. No wallet needed. | P1 | Done | `/p/<memo signature>` opened in a private window with no wallet shows the terms, the cover state and three working Solscan links. A memo whose position isn't owned by the memo's signer shows "Receipt doesn't match its cover". Spec in § 7.3. |
| R3 | QR code and a printable poster with the terms, matched to the market's rules (90 minutes plus stoppage; cancelled match means no refunds). | P2 | Not started | The poster prints on A4, the QR opens the `/p/` page, and the rules text matches the market's `rulesPrimary`. |

### Orders and top-ups
| ID | Requirement | P | State | Done when |
|---|---|---|---|---|
| O1 | Order log: amount, customer name or phone, time. The promo closes at its most-orders limit or the cutoff. | P1 | Done | The shop can add, edit and delete orders until close. Adding an order past "most orders" is refused. After the cutoff the log is read-only. Spec in § 7.4. |
| O2 | Top-up: when the uncovered amount is worth $5, offer to buy it (rule done and tested; UI not started). | P1 | Logic done | With orders logged past a $5 shortfall, a "Top up cover" card shows the contracts and price. Buying it raises the position to at least the need (existing `nextTopUp` tests; UI by manual check). |
| O3 | Cutoff 30 minutes before kickoff: buy any remaining shortfall (rounded up to $5), then lock the promo. | P1 | Logic done | At kickoff − 30 min the app offers the final top-up once, then marks the promo locked, and `/api/cover/build` refuses later builds (existing `nextTopUp` cutoff test; unit test to add on `promoPhase`). |
| O4 | Live score on the promo page (`/events/{id}/score`). | P2 | Done (ESPN live score on the promo page) | During the match `/p/[id]` shows the score and minute from `GET /events/{eventId}/score`, refreshed at most every 60 s. |

### After the match
| ID | Requirement | P | State | Done when |
|---|---|---|---|---|
| S1 | Show the result: outcome happened, didn't, or cancelled. | P0 | Done | `resultState()` maps every market and position combination in § 7.1 to one state (a unit test per row), and the results screen shows it for a real market. |
| S2 | Claim the payout from the shop's wallet (`POST /positions/{id}/claim`). Keepers auto-claim after 24 h as a fallback. | P0 | Done, **not yet run on mainnet** | For a claimable position, "Claim" builds, the wallet signs, the transaction confirms, and `GET /positions/{pubkey}` then shows `claimed: true`. A position already auto-claimed shows "Paid automatically" with the `payout_claimed` signature. Needs a winning position, so **blocked on D1 and on the result**. |
| S3 | Refund list in naira: each customer and amount, with a total; export as CSV. | P1 | Done | The list total equals the sum of logged refunds (unit test). The CSV opens in a spreadsheet with names containing commas and quotes intact. |
| S4 | Result summary: cover cost, payout, refunds owed, net cost of the promo. | P1 | Done | For both outcomes, net cost = cover cost − payout + refunds owed, in ₦ at the promo's rate (unit test). A cancelled market shows the cover refunded and no refunds owed. |

## 7. Specs for the open P0 and P1 items
All Jupiter calls go through our server routes (region `fra1`, API key server-side). Base URL `https://api.jup.ag/prediction/v1`.

Jupiter's USD amounts are micro-USD strings (1,000,000 = $1). Contract quantities come in three forms: `contractsMicro` (a string; parse with `BigInt`), `contractsDecimal` (for display) and a legacy `contracts` that is floored and must not be used for maths. Fields below come from Jupiter's docs and OpenAPI spec, read on 4 Dec. Anything we haven't seen in a real response is marked **to verify**.

### 7.1 Result and claim (S1–S4)
**New server routes**
| Route | Calls | Returns |
|---|---|---|
| `GET /api/cover/position/[pubkey]` | `GET /positions/{positionPubkey}`, then `GET /markets/{marketId}` | `{ position, market: { status, result, closeTime }, state }` |
| `POST /api/cover/claim`, body `{ positionPubkey, ownerPubkey }` | `POST /positions/{positionPubkey}/claim` with `{ ownerPubkey }` | `{ transaction, txMeta, payoutUsd }` or a plain error |

No region block on these routes: Jupiter's documented block covers buy orders. **To verify** that claims work from every country.

**Data used**
- Market: `status` (`open`, `closed` or `cancelled`) and `result` (`null`, `yes` or `no`). A resolved market stays `closed` with `result` set; there is no separate "settled" status.
- Position: `pubkey`, `ownerPubkey`, `marketId`, `isYes`, `contractsMicro`, `totalCostUsd`, `feesPaidUsd`, `payoutUsd`, `claimable`, `claimed`, `claimedUsd`, `claimableAt`, `settlementDate`, `marketMetadata.result`.
- History: `GET /history?positionPubkey=…` for `order_filled`, `position_lost` and `payout_claimed` events with their `signature`.
- Claim response: `transaction` (base64), `txMeta { blockhash, lastValidBlockHeight }`, `position { positionPubkey, contractsMicro, payoutAmountUsd }`.

**States.** A pure function `resultState(market, position, now, kickoff)`, unit-tested row by row:
| State | Rule | Shop sees | Action |
|---|---|---|---|
| `before` | market `open`, now < kickoff | "Kickoff Sun 17:30 WAT. Cover: N contracts." | none |
| `live` | result `null`, now ≥ kickoff, under 3 h since kickoff | "Match on. Result after full time." | none |
| `awaiting` | market `closed`, result `null`, 3 h or more since kickoff | "Waiting for the market to confirm the result." | refresh |
| `happened` | result `yes`, `claimable` and not `claimed` | "Arsenal won. Your cover pays $345." | **Claim** |
| `paid` | result `yes` and `claimed` | "Paid: $345 to your wallet", with the `payout_claimed` signature | refund list |
| `didnt` | result `no`, or a `position_lost` event | "Arsenal didn't win. No refunds owed. Cover cost ₦X." | summary |
| `cancelled` | market `cancelled` | "Match cancelled. Jupiter refunded the cover. No refunds owed under the promo terms." | summary |

How long `awaiting` lasts after full time depends on Polymarket's resolution: **to verify** on the first settled market. The screen must not present it as a fault.

**Claim flow**
1. The shop taps **Claim**, which calls `POST /api/cover/claim`.
2. The server checks that the position's owner is the connected wallet, then calls Jupiter.
3. The wallet signs the returned transaction. Jupiter's docs send claim transactions straight to Solana, not to `/execute`, so the client sends it over the wallet adapter's connection (`sendRawTransaction`, then `confirmTransaction` with the returned `txMeta`).
4. Poll `GET /api/cover/position/[pubkey]` every 5 s for up to 60 s until `claimed: true`, then show "Paid" with the signature.

**Claim edge cases**
| Case | Jupiter's behaviour | We show |
|---|---|---|
| Called before resolution | `400 Market not settled yet` | "The result isn't confirmed yet." The button stays off until `claimable`. |
| Market settles automatically | A message saying no claim is required (exact shape **to verify**) | "No claim needed. The payout goes to your wallet automatically." |
| Shop waits more than 24 h | Keepers auto-claim; the position shows `claimed: true` | "Paid automatically", with the `payout_claimed` signature. |
| Wallet declines | Nothing sent | Back to "Claim". |
| Transaction expires before landing | Confirmation fails | "Didn't go through. Try again." Rebuild for a new blockhash. |
| RPC down or rate-limited | Send fails | Same as above. Auto-claim is the fallback, so the payout is never stuck. |

**Refund list (S3).** Built from the order log (§ 7.4): one row per order with time, name or phone, order amount and refund owed (the smaller of the order amount and the promo's refund per order), and a total at the bottom. Shown only in the `happened` and `paid` states. "Download CSV" builds the file in the browser; nothing leaves the device. Columns: `time,customer,order_ngn,refund_ngn`.

**Result summary (S4)**
| Line | Source |
|---|---|
| Cover cost | Position `totalCostUsd` + `feesPaidUsd`, in ₦ at the promo's rate (whether `totalCostUsd` already includes fees is **to verify**) |
| Payout | `claimedUsd`, or `payoutUsd` while claimable; otherwise 0 |
| Refunds owed | Refund list total; 0 for `didnt` and `cancelled` |
| **Net cost of the promo** | cover cost − payout + refunds owed |
| For comparison: without cover | refunds owed |

If the shop sold fewer orders than the cap, `happened` leaves a surplus (payout above refunds). Say so plainly: "Cover paid more than your refunds because you sold fewer orders than the cap." Top-ups (§ 7.4) exist to avoid this.

### 7.2 Memo receipt (R1)
**What it proves.** A shop-signed, time-stamped statement of the promo terms that points at a cover position the same wallet owns. A customer, or a judge, can check both on Solscan.

**When.** After the first cover purchase reaches `filled`, so the position exists. It is a separate transaction signed by the shop.

The position pubkey is a PDA that `POST /orders` returns in the build response, before anything is signed. So the memo can also be written before any cover is bought, and `/p/` then shows "Not covered yet". That costs only the network fee in SOL, no USDC, but it is still a mainnet transaction, so it is part of Victor's D1 decision. It doesn't go inside Jupiter's order transaction: changing that transaction could break the `/execute` context. (Putting it there is **to verify** and not planned.)

**Program.** SPL Memo v2, `MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr` (address from memory; **to verify** on Solscan before shipping). One memo instruction, no extra accounts. The only cost is the network fee, so the shop wallet needs a little SOL.

**Memo text.** ASCII, `|`-separated, target under 160 bytes, hard limit 200:
```
pc2|m=POLY-7390953|p=<positionPubkey>|r=5000|n=100|x=1450|k=1796574600|s=Mama Tee's, Yaba|h=<16 hex>
```
| Key | Meaning |
|---|---|
| `pc2` | Format and version (pc1, which had no shop name, is no longer read; none was written on mainnet) |
| `m` | Jupiter `marketId` (the outcome; the YES side is implied) |
| `p` | Cover position pubkey |
| `r` | Refund per order, whole naira |
| `n` | Most orders |
| `x` | ₦ per $1 the cover was sized at |
| `k` | Kickoff, Unix seconds |
| `q`, `y` | Optional: minimum spend in naira; `v<days>` for a voucher payout |
| `s` | Shop name, one line, `\|` removed, at most 48 bytes |
| `h` | First 16 hex characters of SHA-256 of the canonical terms JSON |

The canonical terms JSON has sorted keys and no spaces: `k`, `m`, `n`, `q` (if set), `r`, `rules` (the version of the fixed rules text, `"ft90"`), `s`, `v` (3), `x` and `y` (if set). Every field is in the memo, so the public page recomputes `h` from the memo alone and shows the code as verified only when it matches. The poster prints `h`, so a customer can match the poster to the chain. Parsing is strict: unknown or repeated keys, or text that doesn't re-serialise byte for byte, are refused.

**Never on-chain:** customer names, phone numbers, order amounts.

**States:** `not written` → `signing` → `sent` → `confirmed` (link shown), or `declined` / `failed`, in which case the cover still stands and "Write receipt" stays available. The local record stores the memo signature.

**Top-ups** don't write a new memo in v0.1. The `/p/` page reads the position's live total instead.

### 7.3 Public promo page `/p/[id]` (R2)
**No database.** `id` is the memo transaction's signature (base58, 87–88 characters). The page is a server component in `fra1`, cached for 60 s.

**How it loads**
1. Validate `id` against the base58 pattern. A bad id is a 404.
2. `getTransaction(id, { maxSupportedTransactionVersion: 0, commitment: "confirmed" })` on a server RPC (`RPC_URL`, falling back to the public mainnet endpoint).
3. Find the memo instruction (program above) and parse `pc2|…`. The signer is the fee payer (account key 0).
4. `GET /positions/{p}`: check `ownerPubkey` = signer, `marketId` = `m` and `isYes` = true, and that `m` is a full-time result market of its event with kickoff `k` (`GET /markets/{m}`, then `GET /events/{eventId}`). A missing field fails closed. Any mismatch shows a red banner, "Receipt doesn't match its cover", with the terms still visible. The verdict is a pure function, `judgeReceipt` in `src/lib/verdict.ts`, tested against 22 receipt cases in `fixtures/receipts/` (`pnpm verify:receipts`).
5. `GET /markets/{m}` for status, result and title. Optionally `GET /events/{eventId}/score` (O4, P2).
6. Cover shown = position contracts × $1 × today's ₦/$ rate (CoinGecko, then open.er-api.com; with neither, the verdict is "unconfirmed", never the shop's own `x`), against the cap `r × n`, with 2% allowed for rate drift. Other receipts by the same signer on the same position (from its last 100 transactions) share it pro rata. "Fully covered" if this promo's share reaches the cap; otherwise "Covered up to ₦Y of ₦Z", or "Couldn't confirm" when any lookup fails.

**Discovery without the link (optional, P2).** `getSignaturesForAddress(shopWallet)` returns each transaction's memo, so a `/s/[wallet]` page could list a shop's `pc2` promos. The demo doesn't need it: the QR carries the full `/p/` link.

**What a customer sees** (no wallet, phone-first):
```
✔ This promo is covered
Free if Arsenal win · Spurs v Arsenal · Sun 6 Dec, 17:30 WAT
Refund ₦5,000 per order, up to 100 orders.
Cover: 345 contracts pay $345 (about ₦500,250) if Arsenal win.
Status: Kickoff in 3 h | Live 1–1, 67' | Arsenal won: cover paid | Arsenal didn't win | Match cancelled: no refunds
Rules: full time is 90 minutes plus stoppage. No extra time or penalties. If the match is cancelled, the promo is void.
Receipt code 3f9a12c0b7e4d851 · Terms on Solana ↗ · Cover position ↗ · Purchase ↗
Keeper doesn't pay refunds. The shop does.
```
**Page states:** loading · ok · not covered yet (`GET /positions/{p}` returns 404: "The shop hasn't bought cover yet") · mismatch (red) · memo not found yet (a fresh signature: "Still confirming. Refresh in a minute.") · Jupiter down (terms from the memo, cover status "unavailable right now", Solscan links still work) · not a Keeper memo (404).

**Rate limits.** Keyless Jupiter allows 0.5 requests a second. Each uncached page view costs two Jupiter calls; with a 60 s cache a busy poster is fine. A Jupiter API key removes the concern (D7).

### 7.4 Order log and top-ups (O1–O3)
**Storage.** Browser `localStorage`, keyed by promo: a local id until the memo exists, then the memo signature. Server storage is D3.

**Data shapes**
```ts
type PromoRecord = {
  id: string; memoSig?: string;
  eventId: string; marketId: string; outcome: string; match: string;
  kickoff: string;                       // ISO, refreshed from Jupiter on every load
  refundPerOrderNgn: number; maxOrders: number; ngnPerUsd: number; // fixed at creation
  mode: "upfront" | "as-orders-come";
  positionPubkey?: string;
  orders: OrderEntry[]; buys: BuyEntry[];
  phase: "open" | "locked" | "settled";
};
type OrderEntry = { id: string; at: string; customer: string; amountNgn: number };
type BuyEntry = {
  orderPubkey: string | null; signature: string | null; depositUsd: number; at: string;
  status: "created" | "partiallyfilled" | "filled" | "failed" | "unknown";
};
```
**Two modes.** `upfront` (today's flow: buy the whole cap once) or `as-orders-come` (buy as the log grows). The demo defaults to `upfront`: it is simpler, and incremental top-up is item 4 in the cut order.

**Phase.** A pure `promoPhase(now, kickoff, orders, maxOrders)`, unit-tested: `open` until kickoff − 30 min or until the log reaches "most orders"; then `locked`; `settled` once the result state is `paid`, `didnt` or `cancelled`.

**Held contracts.** Always read from `GET /positions/{positionPubkey}` (`contractsMicro`), never from our own sum of buys: partial fills and price moves make our sum wrong.

**Top-up rule.** The existing `nextTopUp({ ordersSoFar, refundPerOrderNgn, ngnPerUsd, contractsHeld, priceUsd, atCutoff })`, with `priceUsd` re-read from `GET /markets/{marketId}` and `contractsHeld` from the position. The top-up card appears when it returns non-null, and reuses the B2/B3 path (build, sign, poll).

**Hedge guard on top-ups.** Every buy on the same market adds to one position, so the guard must compare the position total after the order with the promo's total need: `newPayoutUsd ≤ max(need, $5 minimum in contracts) × 1.05`. Jupiter's spec lists both `payoutUsd` ("position max payout for this order") and `newPayoutUsd` ("position max payout after the order"). Which one equals this order alone is **to verify** on the first real buy. Until then, the build route must not reject a valid top-up just because the position already holds contracts.

**Cutoff.** At kickoff − 30 min, if `nextTopUp(…, atCutoff: true)` is non-null, show one final "Buy the rest and close" card. After kickoff − 30 min, `/api/cover/build` refuses. The server re-reads the kickoff from Jupiter and doesn't trust the client's.

### 7.5 Edge cases
| Case | What happens | How we handle it |
|---|---|---|
| **Partial fill** | Order status goes `partiallyfilled`, then `filled` or `failed`. Fills round down to 0.01 contracts. | Keep polling past `partiallyfilled`. After a final status, read the position and show "Covered N of M contracts". If the shortfall is worth $5, offer a top-up; if not, buy it at the cutoff. Whether the unfilled part of the deposit comes back when the order account closes is **to verify** (the docs say the order is closed "filled or not"). |
| **Market cancelled** | Market `cancelled`; Jupiter refunds positions automatically. | State `cancelled`. The promo terms already say a cancelled match means no refunds. The summary shows the cover returned (whether fees come back too is **to verify**). |
| **Price moves past the guard** | Buys are sized by deposit, so a price rise buys fewer contracts (under-covered) and a fall buys more (may trip the 5% guard). Our request can't set a max price: `maxBuyPriceUsd` comes back from the build but isn't in the request schema (**to verify**). | Re-read the price at build time (done). Show Jupiter's `slippageBps` in the preview and refuse above 300 bps (proposal). An under-cover is fixed by a top-up; an over-cover gets a 422 and the shop re-quotes. The preview expires after 60 s; rebuild before signing. |
| **Kickoff moved** | The event's `beginAt` and the market's `closeTime` change. Postponement rules are in the market's `rulesSecondary` (**to verify** per market). | Re-read the kickoff from Jupiter on every load and in `/build`; the cutoff follows the live kickoff. The memo keeps the original kickoff, and `/p/` shows "Kickoff moved to …". The promo follows the market: if the market stays open for the rescheduled match, so does the promo; if the market is cancelled, the promo is void. |
| **Wallet declines** | Nothing is sent. | Back to the preview (done for buys). The same for memo and claim: the step stays available and nothing else changes. |
| **Jupiter down** | Errors or 429s. | Quotes: snapshot with buying off (done). Buy: a plain error, no retry loop. Status polling: errors count as `pending` for 2 minutes, then "Check your wallet history before trying again" (done). Results: the last known state, marked "unavailable right now". Auto-claim after 24 h means a payout is never lost. |
| **Second promo on the same market** | A position is a PDA of owner + market + side, so a second promo by the same wallet on the same outcome adds to the same position. Two memos would point at one position, and each would look fully covered. | v0.1 rule: **one active promo per wallet per market.** Before building, check local records and `GET /positions?ownerPubkey=…&marketId=…`. If contracts are already held, offer three choices: raise "most orders" on the existing promo and top up; pick another outcome or match; or use another wallet. The `/p/` page also shows the position total, so double-counting is visible. v0.2: each memo records its own contracts, and `/p/` checks that the position covers the sum of active promos. |
| **Wallet already holds the outcome** (the shop's own trade) | Same merge. | Same check. Size the new buy against need − held, and ask the shop to confirm before calling the existing contracts "cover". |
| **Shop has USDC but no SOL** | Order, memo and claim transactions need SOL for fees, and the order may create accounts that need rent (amount **to verify**). | Check the SOL balance before building and show "Add a little SOL for network fees", with the figure measured on the first real buy. |
| **Rate limit** (keyless 0.5 req/s) | 429. | Server caching (matches 2 min, `/p/` 60 s) and a friendly "the market is busy". An API key (D7) for launch. |
| **Region** | US, KR and AU IPs get `unsupported_region` on buys. | Done (B6). |

## 8. Product rules
- **Hedge only.** Cover is sized to the promo's cap in naira at the shop's rate: contracts = ⌈cap ÷ rate⌉. Nothing beyond that, except Jupiter's $5 minimum.
- **Same rules as the market.** A promo resolves exactly as its market does: full time is 90 minutes plus stoppage, with no extra time or penalties. If the market is cancelled, the promo is void.
- **Cutoff.** No new cover within 30 minutes of kickoff; the promo locks at the cutoff.
- **One active promo per wallet per market** (v0.1), because positions merge.
- **Non-custodial.** The shop signs every transaction. The app never holds keys or funds.
- **Honest economics.** Every quote states that cover costs about the market's chance × the cap plus a fee. It buys certainty, not savings.
- **No personal data on-chain.** Customer names and phone numbers stay in the shop's browser.
- **Not advice.** Quotes are market prices, not recommendations.

## 9. Architecture
| Layer | What | Who runs it |
|---|---|---|
| Web app | Next.js 15: promo setup, quote, buy, receipt, orders, results | Us (Vercel, region `fra1`) |
| Server routes | `/api/cover/build`, `/execute`, `/status` (done); `/position`, `/claim` (to build): validation, guard, caps, region rule. The API key stays server-side. | Us |
| Public page | `/p/[memoSignature]`: reads the memo over RPC and the position from Jupiter | Us |
| Market data and orders | Jupiter Prediction API (beta): events, markets, order build, execute, status, positions, history, claim | Jupiter |
| On-chain | Jupiter's prediction program (escrow, position accounts, payouts); SPL Memo for receipts; USDC | Solana mainnet |
| Liquidity and results | Polymarket order books and resolution, through Jupiter | Polymarket |
| Wallet | The shop's own wallet signs everything | The shop |

No program of our own: the money moves through code already live on mainnet. Our work is the product layer that turns a prediction market into promo insurance.

## 10. Economics
| Example: 100 orders × ₦5,000 (cap ₦500,000) at ₦1,450/$ | Market chance | Cover cost |
|---|---|---|
| Free if the underdog wins | 26–28% | ≈ ₦147k |
| Free if it's a draw | 25% | ≈ ₦132k |
| Half price if it's a draw | 25% | ≈ ₦66k |
| Free if the favourite wins | 47–48% | ≈ ₦249k |

- The cover rarely pays for itself directly. The promo's value has to come from extra customers, which is why the break-even line matters.
- Cover makes most sense on less likely outcomes and partial refunds.
- **Our revenue (later, not in the hackathon):** a small service fee per cover bought, or a monthly plan for multi-outlet promos.

## 11. Success metrics
**Hackathon (by 8 Dec)**
- The flow up to signing works on the deployed app with live mainnet prices and a real Jupiter order build: quote → exact price → wallet prompt. No spend needed.
- **If Victor approves a purchase (D1):** at least one cover bought and settled on mainnet, with Solscan links (claimed if the outcome happened).
- At least one real promo with real customers (D2: Victor's own, or a vendor's).
- The demo video shows quote → buy → receipt → result, and says plainly which steps ran with real money.

**Product (after)**
- Activation: share of shops who get a quote and then buy cover.
- Repeat use: shops running a second promo.
- Promo uplift reported by shops (extra orders against break-even).
- Zero cover purchases larger than their promo's cap (guard works).

## 12. Risks
| Risk | Impact | Mitigation |
|---|---|---|
| Promo law: a chance-based promo may need a state permit (in Lagos, the Lagos State Lotteries and Gaming Authority); FCCPC draft rules pending. | High | State it in the app and README; promo terms generator; no compliance claim. |
| "It's just betting." | Medium | Hedge-only guard, no buying without a promo, the outcome table in the pitch. |
| Jupiter's API is in beta and may change. | Medium | Thin client in `jupiter.ts`, snapshot fallback, tests on real fixtures. |
| Region blocks (Jupiter: US, KR, AU; Keeper also blocks GB). | Medium | Server in `fra1`; buying refused in those countries; quotes visible. |
| Shops don't hold USDC, or SOL for fees. | High for adoption | "How to get USDC" step now; SOL balance check; naira on-ramp later. |
| Cover is expensive on favourites. | Medium | Make-it-cheaper panel, break-even line. |
| Fill fails or partly fills near kickoff. | Medium | 30-minute cutoff, status polling, read the position after every buy, top-up. |
| Polymarket's terms for users in Nigeria are unclear. | Medium | Open question; disclose. |
| **No real purchase before submission** (D1 stays "not yet"). | High for the "working end-to-end demo" score | Everything up to signing is real and shown. The video says the purchase hasn't run with money. Fill, memo and claim paths are unit-tested against the documented shapes. |
| **Settlement timing.** In the 4 Dec snapshot, the last EPL matches before submission are on Sun 6 Dec; Tuesday's UCL games kick off at 18:45 WAT, after the 18:00 target. | High for showing a result and claim | A purchase has to be on a Saturday or Sunday match to show a result before Tuesday. |
| Public RPC limits for memo, claim and `/p/` reads. | Medium | `RPC_URL` for a dedicated endpoint (D7); `/p/` cached for 60 s. |

## 13. Open questions and decisions
| # | Question | Owner | Status |
|---|---|---|---|
| D1 | When do we spend real USDC on the first mainnet cover? One real purchase would prove buy → claim end to end on mainnet; everything up to signing is built and runs today, and demo mode shows the rest without spending. | Victor | **Open. Not approved. No spend is scheduled.** |
| D2 | Who runs Sunday's live promo (Spurs v Arsenal, 6 Dec, 17:30 WAT): Victor himself, or a vendor he knows? With Victor, he is the shop and his wallet is the shop's wallet, which is the simplest honest story. With a vendor, the user is more real; but if Victor pays for the cover from his own wallet, the cover isn't in the shop's wallet, and the video must say so. Either way the promo can run without cover if D1 stays "not yet"; the app then shows the worst case the shop chose to carry. | Victor | Closed: no live promo ran on 6 Dec. |
| D3 | Store promos and orders server-side (database) or keep them in the browser plus on-chain memo for the hackathon? | Us | Proposal: memo + browser for the hackathon, database later |
| D4 | Service fee for the product (not the hackathon)? | Victor | Later |
| D5 | Add World (inside Phantom) as a second market source once it has a public API? | Us | Later |
| D6 | Polymarket's terms behind Jupiter for Nigerian users. | Us | Open |
| D7 | Get a Jupiter API key and a dedicated RPC endpoint? Both need an account in Victor's name. | Victor | Open. Not needed for the demo; useful before a `/p/` link goes on a real poster. |

## 14. Release plan
| Release | Scope | When |
|---|---|---|
| **Hackathon (v0.1)** | Q1–Q7, B1–B8, S1–S2 (P0), plus R1–R2, O1–O3, S3–S4 (P1) where time allows. One real promo. One real mainnet cover **if D1 is approved**. | Submit Tue 8 Dec, 18:00 WAT |
| **Pilot (v0.2)** | 5–10 Lagos shops over a weekend of matches. Server-side records, printable poster, CSV refunds, several promos per market. | After judging |
| **v1** | More outcomes (win by 2+, both teams score), more leagues, multi-outlet promos, naira on-ramp partner, service fee. | 2027 |
