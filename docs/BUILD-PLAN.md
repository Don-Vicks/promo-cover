# Build plan: Mon 7 Dec → submit Tue 8 Dec 18:00 WAT

Turns [BUILD-LIST.md](BUILD-LIST.md) into steps. Lessons behind each item: BUILD-LIST "How we build now". Research: [RESEARCH-promos.md](RESEARCH-promos.md).

## Ground rules for every step

- One commit per step, conventional message, no Claude attribution. `npx tsc --noEmit` and `pnpm test` before each.
- **Old promos and receipts keep working.** Receipts already written use terms v1; they must still parse and hash the same.
- **The worst case stays exact:** `budget = refund per order × max orders`. Nothing below changes that formula, and `withinCap` is untouched.
- No real money. The demo mode must show every new option.
- Check each screen at 375 px in the browser before committing.

## Timeline

| When (WAT) | Block | Steps |
|---|---|---|
| Mon 10:00–10:45 | Story and numbers | 1, 2 |
| Mon 10:45–12:15 | Minimum spend | 3 |
| Mon 12:15–14:30 | Voucher | 4 |
| Mon 14:30–15:00 | Poster and ticket polish | 5 |
| Mon 15:00–15:30 | Deploy, full demo run on a phone | 6 |
| Mon 15:30–17:00 | Script update, then record | 7 |
| Mon evening | Your proof: board photo, owner quote, purchase decision | C1–C4 |
| Tue 09:00–12:00 | Fit proof into README and video; fix what the recording showed | 8 |
| Tue 12:00–15:00 | Secrets scan, repo public (your OK), final deploy | 9 |
| Tue by 18:00 | You submit | 10 |

If a block runs over, cut from the bottom of the "Cut order" list, never steps 1–3.

## Steps

### 1. Proof line (15 min) · docs + landing
- README "The user and the problem": add "Heineken and Stonegate gave free pints if England won. Jordan's Furniture refunded customers if the Red Sox won, and insured it. The bar down the street can't buy that cover. Now it can." Link sources in the README.
- Landing card "2 · The risk": change the last sentence to "Heineken and Jordan's insure promos like this. Nobody insures the bar down the street."
- Pitch script 0:19–0:22: same line, shorter.
- Commit: `docs: big-brand proof line` (README + script), `feat(landing): big-brand proof in the risk card`.

### 2. Budget as one number (30 min) · `PromoBuilder`, `PromoDashboard`
- Quote card: label "Your promo budget" for the worst case; under it, "Cover ₦X. That's the most you can lose, whatever the score."
- Promo page header: the same two numbers, always visible.
- No maths change. Commit: `feat: promo budget and most-you-can-lose line`.

### 3. Minimum spend (1.5 h) · `promo.ts`, `result.ts`, `PromoBuilder`, `PromoDashboard`, ticket
- **Data:** `PromoRecord.minSpendNgn?: number` (0 or missing = none).
- **Terms (hash):** add `q` (min spend) to `canonicalTerms` **only when > 0**, and set `v: 2` then. Promos without it hash exactly as today. Memo text appends `|q=3000` only when set; `parseMemo` accepts an optional `q`.
- **Qualifying rule** (pure, tested): `qualifies(order, promo)` = within the first `maxOrders` qualifying orders **and** `amountNgn ≥ minSpend`. When a minimum is set, the order amount becomes required.
- **Refund list and owed:** count only qualifying orders (`refundList`, `refundsOwedNgn`). Budget unchanged (still `r × n`), so cover sizing is unchanged.
- **UI:** builder field "Orders from ₦… qualify (optional)" with presets ₦0 / ₦2,000 / ₦3,000. Order log marks "Under ₦3,000 · doesn't qualify", and shows no ticket button for those. Receipt and poster print "Orders from ₦3,000".
- **Tests:** v1 hash unchanged (existing fixture), v2 hash includes `q`, memo round-trip with and without `q`, qualifying logic (under minimum, over cap, missing amount).
- Commits: `feat(promo): minimum spend in terms and memo`, `feat: minimum spend in builder, order log and receipt`.

### 4. Cash back or next-visit voucher (2.25 h) · `promo.ts`, `ticket.ts`, ticket page, `Redeem`, builder, poster
- **Data:** `PromoRecord.payout?: { kind: "cash" } | { kind: "voucher"; days: number }` (missing = cash).
- **Terms:** add `y` = `"v30"` (voucher, 30 days) to canonical terms and memo when it's a voucher (also bumps to v2). Cash promos unchanged.
- **Cover sizing:** unchanged, sized to the full voucher value. The quote adds one line: "Vouchers often go unused, so your real cost is usually lower. Cover still pays the full amount."
- **Ticket:** new fields `y` (`c` cash or `v`) and `d` (days). Win screen for vouchers: "Your ₦5,000 voucher · valid until 6 Jan · show this on your next visit". Expiry = full time + days (from the match date in the ticket, not the phone clock).
- **Redeem:** refuses an expired voucher ("Expired on 6 Jan"); still one use only.
- **Builder:** a two-way choice "Pay winners: cash back / voucher for next visit (30 days)". Poster and receipt say which.
- **Result screen:** refund list header says "Vouchers due" for voucher promos; CSV gets a `type` column.
- **Tests:** ticket round-trip with voucher fields, expiry date maths, redeem refusal after expiry (pure helper), terms hash with `y`.
- Commits: `feat(promo): voucher payout in terms`, `feat(ticket): voucher win screen and expiry`, `feat: voucher choice in builder, poster and result`.

### 5. Poster and ticket polish (30 min)
- "One per customer" on the poster and ticket (from step B4).
- Poster shows minimum spend and payout type in the rules strip.
- Commit: `feat(poster): one per customer, minimum spend and payout type`.

### 6. Deploy and full phone run (30 min)
- `vercel deploy --prod --yes`.
- On a phone (375 px), in demo mode: price a promo with min ₦3,000 and voucher → start → add orders (one under the minimum) → send a ticket → open it → jump to full time, pick "win" → ticket shows the voucher → redeem on the shop page → second redeem refused.
- Write what broke into BUILD-LIST, fix, redeploy.

### 7. Script and recording (1.5 h)
- Script changes: the proof line (0:19); the builder shows minimum spend and voucher (Price it); a customer receives the ticket on WhatsApp (Take orders); the ticket turns to "You won · voucher" and gets scanned "Redeemed" (Settle up). Everything else stays.
- Record in demo mode unless a real purchase happened; captions on; "Demo · no money moves" visible.

### 8–10. Tuesday
- 8: put your board photo and owner quote into the README top and the video's first frame; fix issues from the recording.
- 9: `gitleaks` (or `git log -p | grep`) secrets scan; you OK making the repo public; final deploy; README status table updated with dates.
- 10: form fields from HACKATHON.md; you submit by 18:00 WAT.

## Taken from the outside "conditional rewards protocol" spec (7 Dec)

| Idea | Decision |
|---|---|
| Entry locked at kickoff | Already built (server-side cutoff, 30 min before kickoff) |
| One redemption, no double claims | Already built (redeem once on the shop's phone) |
| Sponsor reclaims unspent funds after a grace period | Becomes the **voucher expiry** in step 4 |
| Anti-abuse for free promos | Becomes **minimum spend** (step 3) and **one per customer** (step 5); no phone verification |
| Time-limited redemption QR | Roadmap |
| Customers never need SOL or a wallet | Already true; say it louder in the README |
| Shop wallet by email/Google (embedded wallet), fees paid for the shop | Roadmap: removes the "needs USDC and SOL" barrier |
| Escrow program, on-chain tickets, oracle feed, dispute window | Roadmap ("v2: on-chain tickets"). Not before Tuesday: a new program means new risk, and Jupiter's market already settles the result |
| Customers stake their own money | **Rejected.** That turns customers into bettors and breaks the story. Customers never pay to enter. |
| Postgres, webhooks, relayer | Rejected for now: the app has no server state by design |

## Cut order (if time runs out, cut from the top)

1. Step 5 poster polish
2. Voucher expiry check at redeem (keep the voucher wording)
3. Voucher on the result screen and CSV
4. The whole voucher (step 4): say it in the roadmap instead

Never cut: steps 1–3, the phone run (6), the video (7), submission.

## Risks

| Risk | Plan |
|---|---|
| Terms v2 breaks old receipts | v1 hash test from an existing fixture must still pass |
| Order amount now required breaks quick logging | Only required when a minimum spend is set |
| Voucher makes the honest-cost story fuzzy | Cover always sized to the full value; the quote says so |
| Recording runs into the evening | Record in demo mode; a real purchase is a bonus, not a blocker |
| Nigeria access unconfirmed | README says "not confirmed" until you check |
