# Hackathon: requirements and where Promo Cover stands

**Solana Perps & Prediction Markets hackathon**, main track. Submit on hackathons.solana.com. Victor clicks Submit himself.

| | |
|---|---|
| Close | **Tue 8 Dec 2026, 4:00 pm ET** (21:00 UTC, **22:00 WAT**). Late entries aren't accepted. |
| Our target | **Tue 8 Dec, 18:00 WAT**, four hours early. Entries can be edited until the close. |
| Judging | Runs to 15 Dec. Winners are announced on the site and contacted through it about payout. |
| Prizes | $50,000 main track, from the Solana Foundation: 1st $9,900, 2nd $9,000, 3rd $8,500, 4th $8,000, 5th $7,500, 6th $7,100 |
| Judges | Assigned by the Solana Foundation; each project is scored 1–10. Partners judging the main track: **World** (a prediction market inside Phantom), **Phoenix** (an on-chain perps exchange), **Solflare** (a wallet). |
| Field | 1,269 registered and about 50–60 submissions as of 2 Dec |

## How it's judged (from the hackathon page)

> One question: **could this be a real product that people will actually use?** Judges look for a real user and problem, a working end-to-end demo, a reason it belongs on Solana, and quality of execution. If you're extending an existing project, judges score what you built during the hackathon, so make it clear what's new.

| Criterion | Our answer | Where it's shown |
|---|---|---|
| Real user and problem | A food spot or bar running "free if Arsenal win", which can't risk refunding every order | README "The user and the problem"; video 0:00–0:58 |
| Working end-to-end demo | Live on mainnet at https://promo-cover.vercel.app: set up the promo → buy cover → order log → receipt → poster → customer check → claim → refund list | README "Try it"; video 0:58–2:22 |
| Why Solana | Fees fit $5–$100 covers; Jupiter's football markets; the shop keeps its own money; a receipt anyone can check | README "Why Solana"; video 2:22–2:42 |
| Quality of execution | Hedge-only guard, spending cap, server-side cutoff, region block, fallback, 23 tests | README "Safety rules", "Status" |
| What's new | Everything. The first commit is 4 Dec. | README "Built during the hackathon" |

## What to submit

Every field is optional, but at least one link is required.

| Field | Status |
|---|---|
| GitHub repo | ⚠️ github.com/Don-Vicks/promo-cover is **private**. Make it public before submitting (Mon 7 Dec). |
| Live demo (devnet or mainnet) | ✅ https://promo-cover.vercel.app, on mainnet |
| Pitch video, 3 min at most | ❌ Script ready: [pitch-script.md](pitch-script.md). Record Mon 7 Dec. |
| Technical video, 5 min at most | ❌ Optional. Outline in [PLAN.md](PLAN.md) "Technical video". |
| Teammates | Solo |
| Sponsor tracks (up to 3) | None. The PREDICT pm-AMM bounty doesn't fit: Promo Cover uses Jupiter, not the pm-AMM. |

## Rules

- Work must be built during the hackathon (1–8 Dec). ✅ The first commit is 4 Dec.
- Open-source parts are fine if declared. ✅ The README has a table: Jupiter Prediction API, web3.js, wallet-adapter, SPL Memo, qrcode, Next.js.
- One submission per team. Solo is fine.
- Projects stay private until judging ends.

## Gaps that cost points

1. **No real purchase yet (D1).** The judging asks for a "working end-to-end demo". Today the flow stops at the wallet signature. One $5–$10 buy proves the fill, the receipt, the customer check and (after settlement) the claim. **This is Victor's decision and money. Nothing is spent without his yes.**
2. **No real user yet (D2).** One real shop running Sunday's promo turns "could be a product" into "a shop used it". Victor decides who, by **Sat 5 Dec 18:00 WAT**.
3. **Video not recorded.**
4. **Repo private.**

## Unknowns

- Are entrants from Nigeria eligible, how are winners paid, and is KYC needed? The page says only "contacted through the site about payout". Have a Solana wallet and ID ready.
- Polymarket's terms behind Jupiter for Nigerian users (PLAN D6).

## Submission checklist (Tue 8 Dec)

- [ ] README claims match what actually happened (D1, D2).
- [ ] Repo public, LICENSE present (MIT ✅).
- [ ] Production deploy is current and the home page loads live matches.
- [ ] Pitch video uploaded (YouTube or Loom, unlisted is fine) and linked in the README.
- [ ] Form: name, one-liner ("Run a match-day promo. Know your worst case before kickoff."), repo, live link, video links.
- [ ] Victor clicks Submit by 18:00 WAT.
