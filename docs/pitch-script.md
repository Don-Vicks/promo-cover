# Keeper · demo video script (1:55)

The hackathon allows up to 3:00; this runs 1:55. One idea per beat: designed scenes say what Keeper is and why it matters, then the real app (demo mode) shows it one element at a time. Read at about 2.5 words a second and start each line at its time. The captions are the same words, because many judges watch muted. The film is code: `video/` (Remotion), timing in `video/src/script.ts`.

**The one sentence to land:** big businesses cover their match-day promos, with insurance or a prediction market; now a neighbourhood bar can too, with prediction-market cover on Solana.

**Words:** say promo, cover, before kickoff, and name the prediction market plainly. Never say bet or gamble.

**The match:** Man City v Chelsea, Saturday 12 December, 18:30 WAT, with the promo on **Chelsea win** (18% on Jupiter's market). Chelsea is the underdog, so the cover is clearly cheaper than the worst case: **₦95,386 ($69.88)** against **₦500,000** (100 orders × ₦5,000), about 19%. If Chelsea win the cover pays about ₦500,955. All numbers come from the demo capture (`video/public/shots/facts.json`); re-capture and they update everywhere.

**Demo mode:** no real USDC has been spent. Every app shot is demo mode, and "Demo · no money moves" stays on screen throughout the app scenes.

## Script

**[0:00–0:08] HOOK**
*Two chalkboards. Lagos first: "If Chelsea win, your food is free". Then London: "Free pint if England win".*
- 0:00 Lagos: free food if Chelsea win.
- 0:03 London: free pint if England win.
- 0:06 Same promo. It fills the room.

**[0:08–0:15] BIG BUSINESSES COVER IT**
*Three tiles with a green shield: Jordan's (Red Sox refunds, insured), Mattress Mack (Astros refunds, hedged on Kalshi), US bars (free if they win, hedged on Kalshi). Sources: the README's "The behaviour is real".*
- 0:08 Big businesses cover it: insurance, or a prediction market.
- 0:11 If the team wins, someone else pays.

**[0:15–0:25] THE SMALL BAR ISN'T**
*Mama Tee's, Yaba, with a red shield. A counter runs to ₦500,000: 100 orders × ₦5,000.*
- 0:15 The bar in Lagos can't.
- 0:18 A hundred orders at ₦5,000 each.
- 0:21 If Chelsea win, it owes ₦500,000. Tonight.

**[0:25–0:42] THE IDEA**
*Diagram: Mama Tee's → pays ₦95,386 before kickoff → Jupiter market (Chelsea win). Then two branches: "Chelsea win → market pays ₦500,955 → free meals paid" and "They don't → cover expires → bar owes ₦0". Ends on one big line.*
- 0:25 Keeper: prediction-market cover for the promo.
- 0:28 The bar pays a fixed price on Jupiter's market.
- 0:32 If Chelsea win, the market pays for the free meals.
- 0:35 If they don't, the cover expires. Nobody's owed.
- 0:38 Your cost: ₦95,386. Never ₦500,000. *(on screen, big)*

**[0:42–0:55] PRICE IT**
*Tight crops of the builder: the match row with "Chelsea win · cover ₦95k", the voucher choice, the ₦3,000 minimum, then "The most you can lose ₦95,386".*
- 0:42 Pick the match: Chelsea win.
- 0:44 Winners get a voucher for their next visit.
- 0:47 Only orders from ₦3,000 count.
- 0:50 The most you can lose: ₦95,386, whatever the score.

**[0:55–1:03] COVER IT**
*The exact-price dialog ($69.88, "If Chelsea win $367.00", "If not ₦0 owed"), then "You're covered".*
- 0:55 Jupiter quotes the exact price.
- 0:58 Paid from the shop's own wallet. Covered.

**[1:03–1:13] CUSTOMERS CAN CHECK**
*The poster, then a phone slides in: "This promo is covered". Chips: No app · No wallet · No crypto.*
- 1:03 The poster goes on the counter.
- 1:06 One scan, and customers see it's covered.
- 1:09 No app, no wallet, no crypto.

**[1:13–1:28] TICKETS**
*The order log: Tunde ₦1,500 "doesn't qualify", Amaka ₦5,000. Her WhatsApp ticket. Her phone: "You're in · Ticket #1 of 100". Beside it: names on the shop's phone, terms on Solana.*
- 1:13 Every order goes in. Small ones don't qualify.
- 1:16 Each customer gets a ticket on WhatsApp.
- 1:20 Ticket one of a hundred.
- 1:23 Names stay on the shop's phone, never on-chain.

**[1:28–1:40] FULL TIME**
*"Chelsea win", big. Amaka's phone turns purple: "You won a voucher". The shop's redeem screen: "Mark voucher as used", then "Already redeemed". Then: cover paid out ₦500,955 → vouchers due ₦500,000 ✓.*
- 1:28 Full time. Chelsea win.
- 1:30 Amaka's ticket is now a ₦5,000 voucher.
- 1:33 Next visit, the shop scans it. It works once.
- 1:37 The cover paid out, so the vouchers are paid for.

**[1:40–1:48] WHY SOLANA**
*Three lines, on screen.*
- 1:40 Why Solana? Fees fit a ₦10,000 cover.
- 1:42 Jupiter brings the markets.
- 1:45 The shop keeps its own money.

**[1:48–1:55] CLOSE**
*Two lines, then the Keeper mark with "Prediction-market cover for match-day promos", promo-cover.vercel.app and "Demo · no money moves".*
- 1:48 Big businesses cover their promos.
- 1:50 Now the bar down the street can too.
- 1:52 Keeper. Running on live Solana mainnet prices.

About 190 words. Captions use the same words.

## What needs a real purchase

**Rule:** the video shows only what actually ran. The README says no real USDC has been spent yet, and the video must not contradict it.

| Scene | Can film now, with no money | Needs D1 (one real buy, Victor's yes) |
|---|---|---|
| Hook, problem, idea | ✅ Landing page with live prices | No |
| Price it | ✅ `/new` with live prices and ESPN crests | No |
| Cover it | The strip, the panel and wallet connect | The exact price (an empty wallet fails the market's simulation), the signing, "You're covered" |
| Show customers | The poster layout (no QR code yet) | The receipt, the QR code, and the check page saying "This promo is covered" |
| Take orders | ✅ The order log and the strip on step 4 | No |
| Settle up | ❌ | A settled position: the claim if the team wins; otherwise "nobody owed" and the net cost |
| Live score | ✅ During any match, on the promo page | The check page also needs a receipt |
| Why Solana, close | ✅ | No |

**Three ways to film the scenes after "Cover it":**
1. **A real purchase (best).** Victor approves one small buy, about $5–$10 on a low-cost outcome. The cover, receipt, QR code and check page are then real. If the match it covers finishes before recording, the claim or "nobody owed" screen is real too. Best slot: a Tue 8 Dec 18:45 WAT match (e.g. Villarreal v Sabah), which settles before the 22:00 close.
2. **Demo mode (built: "Try the demo" on the landing page, or `/new?demo=1`).** Live Jupiter prices; the wallet, cover, receipt, claim and result are simulated, with no wallet needed. The demo controls add sample orders, fill the promo, jump to kickoff and pick the result. The demo QR opens a real check page on a phone, marked as a demo. Every demo screen shows "Demo · no money moves"; keep that visible, and change line 2:46 to "Keeper. Running on live Solana mainnet prices." Click **Fill the promo** before full time, so the result shows the capped case (cover pays the refunds) rather than a leftover.
3. **Neither.** Stop the live footage at Jupiter's price in "Cover it". Show the later screens from local test data with the caption "Illustration", and change these lines:
   - 1:25 "Step one, done." → "That's step one."
   - 1:43 "They see the promo is covered," → "They see whether the promo is covered,"
   - 2:06–2:21 unchanged, with the caption "Result screen, test data".

## Recording notes

- **Screen:** record at 1920×1080 in light mode, browser zoom 125%. For phone scenes, use a real phone or a 390 px window.
- **Wallet:** use a clean one. Hide the balance and anything personal.
- **QR scan:** film it on a real phone, on a printed poster on a real counter. It's the shot that makes the product feel real.
- **Live score:** if today's match is used, film the promo page during the match. The score updates every 30 seconds.
- **Captions:** on, large enough to read on a phone. For an X clip, also export 1080×1350.
- **Crests:** club crests come from ESPN. They're fine for a demo; don't use them in a thumbnail or any paid promotion.
- **Pace:** let each number sit for a beat. ₦500,000 and the cover price are the story.
