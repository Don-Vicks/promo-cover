# Handoff: where Promo Cover stands (Sat 5 Dec 2026)

Read this first when picking the work up in a new session or editor. Then read [HACKATHON.md](HACKATHON.md) for the requirements and [PLAN.md](PLAN.md) for the day-by-day plan.

## The product in two lines

A shop runs "free if Arsenal win" on match day. Promo Cover buys that same outcome on Jupiter's prediction market from the shop's own wallet, so if it happens the payout funds the refunds. The terms go on Solana as a memo receipt, and the poster's QR code lets customers check the cover is real.

## What's built and live

Live at https://promo-cover.vercel.app (production, Solana mainnet, functions in Frankfurt). Repo: github.com/Don-Vicks/promo-cover (**private**). Last deploy: 5 Dec, after the poster.

| Part | Built | Proven with real money |
|---|---|---|
| Live match list, quote, worst case, break-even, make it cheaper | ✅ | n/a (read-only) |
| Promo page: order log, upfront or as-orders cover, server cutoff | ✅ | n/a |
| Buy cover: build → sign → execute → poll fill | ✅ | ❌ Never run. An empty wallet stops at Jupiter's simulation. |
| Receipt: SPL Memo `pc1|m=|p=|r=|n=|x=|k=|h=` | ✅ | ❌ Never written on mainnet |
| Public receipt `/p/[signature]`: checks owner, market and side on-chain | ✅ | ❌ Only "still confirming" and 404 seen |
| Poster `/shop/[id]/poster`: A4, QR to `/p/` | ✅ | QR only appears after a receipt |
| Result: claim, refund list and CSV, net cost | ✅ | ❌ Needs a settled cover |
| Safety: hedge-only guard, $100 cap, region block (US/KR/AU), low-SOL warning, snapshot fallback | ✅ | n/a |
| Tests | ✅ 23/23 (`pnpm test`) | |
| README in judging order, pitch script | ✅ | |

**In one sentence:** everything is built, nothing has been run with real money.

## Decisions waiting on Victor

| | Decision | Deadline | Status |
|---|---|---|---|
| D1 | Spend real USDC on a first mainnet cover (about $5–$10, plus a little SOL for fees). It proves the fill, the receipt, the customer check and the claim. | A buy on Sun 6 Dec gives a result before Tuesday | **Open. Victor said "not yet". Never spend without his explicit yes.** |
| D2 | Who runs Sunday's live promo: Spurs v Arsenal, Sun 6 Dec, 17:30 WAT kickoff, 17:00 cutoff. Victor himself or a vendor he knows. | **Sat 5 Dec, 18:00 WAT** | Open ("I don't know yet") |
| D7 | Jupiter API key in Vercel (`JUP_API_KEY`). Without it: 0.5 requests a second, so pages are slow. | Before recording | Open, Victor's account |

## What's next (Sat 5 → Tue 8 Dec)

1. **Sat:** D2 answer. If someone runs the promo, set it up with them on the live app tonight and print the poster.
2. **Sun:** the live promo (if D2), with orders in the log. With D1: buy the cover by about 15:00, write the receipt, scan the QR code on a phone, and after full time (about 19:30) claim or record "no refunds owed".
3. **Mon:** README updated with what really happened (Solscan links only if D1 happened). Record the pitch video from [pitch-script.md](pitch-script.md) using its shot list. Make the repo public.
4. **Tue:** final check against the HACKATHON.md checklist, then Victor submits by 18:00 WAT.

Without D1, the script's three swap lines keep the video honest (see the pitch script, "If there's no real buy").

## Things still unknown about Jupiter

These can only be checked on a real order (PLAN.md "Still to verify"):
- whether `payoutUsd` or `newPayoutUsd` describes this order alone (the guard uses `newPayoutUsd ?? payoutUsd`);
- whether the unfilled part of a deposit returns;
- the SOL needed for fees and rent (the low-SOL warning assumes 0.01);
- whether a cancelled market refunds fees;
- what the claim endpoint returns when no claim is needed;
- whether `totalCostUsd` includes fees.

## The other hackathon

**CoinGecko Long Tail** on Superteam Earn, Consumer track, closes **15 Dec, 23:59 UTC**. Entry: **Naira Crypto Return** (~/Developer/projects/naira-crypto-return, private; PRD and PLAN are written, no code yet). Build runs 9–15 Dec. Victor's to-dos first: claim the CoinGecko Analyst key (before 12 Dec) and register on Superteam Earn.

## Working rules

See [../CLAUDE.md](../CLAUDE.md). The short version:
- no real spending without Victor's yes, every time;
- atomic commits with no Claude co-author line;
- offline installs only;
- Victor submits forms himself.
