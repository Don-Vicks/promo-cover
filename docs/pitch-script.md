# Keeper · demo video script (1:28)

The hackathon allows up to 3:00; this runs 1:28. It follows one bar, Mama Tee's in Yaba, and one customer, Amaka, from the promo to full time. Keeper's cost is said once, in the diagram; the real app (demo mode) then shows it being used. Read at about 2.5 words a second and start each line at its time. The captions are the same words, because many judges watch muted. The film is code: `video/` (Remotion), timing in `video/src/script.ts`.

**The one sentence to land:** a neighbourhood bar can run a match-day promo with a fixed worst case, because prediction-market cover on Solana pays the bill if the team wins.

**The match:** Man City v Chelsea, Saturday 12 December, 18:30 WAT, with the promo on **Chelsea win**. Chelsea is the underdog, so the cover is clearly cheaper than the worst case: **₦95,460 ($70.45)** against **₦500,000** (100 orders × ₦5,000). If Chelsea win the cover pays about ₦501,350. All numbers come from the demo recording (`video/public/shots/facts.json`); re-record and they update everywhere.

**Demo mode:** no real USDC has been spent. Every app shot is demo mode; the app screens keep their own small demo badge, and no line claims a real purchase.

## Script

**[0:00–0:14] THE PROBLEM**
*Mama Tee's chalkboard: "If Chelsea win, your food is free". Then a counter runs to ₦500,000: 100 orders × ₦5,000, in red.*
- 0:00 Mama Tee's, Lagos: free food if Chelsea win.
- 0:03 On match night, the promo fills the room.
- 0:06 A hundred orders at ₦5,000 each.
- 0:10 If Chelsea win, she owes ₦500,000. In one night.

**[0:14–0:28] KEEPER**
*Diagram: Mama Tee's → pays ₦95,460 before kickoff → Jupiter market (Chelsea win). Two branches: "Chelsea win → market pays ₦501,350 → free meals paid" and "They don't → cover expires → she owes ₦0". Ends on one big line. This is the only place the cost is said.*
- 0:14 With Keeper, she buys cover before kickoff, on Jupiter's market.
- 0:17 If Chelsea win, the market pays ₦501,350.
- 0:21 If not, the cover expires. She owes nothing.
- 0:23 Her cost: ₦95,460. Never ₦500,000. *(on screen, big)*

**[0:28–0:42] SETTING IT UP**
*The builder: the Man City v Chelsea row, "Chelsea win", the voucher choice and the ₦3,000 minimum. Then the cover sheet: the exact price, approve, "Your promo is covered" on the music's drop.*
- 0:28 Pick the match: Chelsea win.
- 0:30 Winners get a voucher. Orders from ₦3,000 count.
- 0:34 Jupiter gives the exact price.
- 0:37 She pays from her own wallet.
- 0:40 Covered, before kickoff.

**[0:42–0:58] THE CUSTOMER**
*The poster, then Amaka's phone slides in: "This promo is covered". Chips: No app · No wallet · No crypto. Her WhatsApp ticket, then "You're in · Ticket #1 of 100". Beside it: names on the shop's phone, terms on Solana.*
- 0:42 The poster goes on the counter.
- 0:45 Amaka scans it: covered. No app, no wallet.
- 0:49 Her order gets a ticket on WhatsApp.
- 0:51 Ticket one of a hundred.
- 0:54 Her name stays on the shop's phone, never on-chain.

**[0:58–1:10] FULL TIME**
*The result on the shop's dashboard. Amaka's phone: "You won a voucher". The redeem screen: "Mark voucher as used", then "Already redeemed". Then what the promo cost.*
- 0:58 Full time. Chelsea win.
- 1:00 Amaka's ticket is now a ₦5,000 voucher.
- 1:03 Next visit, the shop scans it. It works once.
- 1:07 The market paid, so every voucher is paid for.

**[1:10–1:18] WHY SOLANA**
*Three lines, on screen.*
- 1:10 Why Solana? Fees are tiny next to the cover.
- 1:12 Jupiter brings the markets.
- 1:15 The shop keeps its own money.

**[1:18–1:28] CLOSE**
*"Big brands cover promos like this", over three tiles with a green shield: Jordan's (Red Sox refunds, insured), Mattress Mack (Astros refunds, hedged on Kalshi), US bars (free if they win, hedged on Kalshi); sources in the README's "The behaviour is real". Then the Keeper mark with "Prediction-market cover for match-day promos" and keepercover.vercel.app.*
- 1:18 Big brands cover promos like this.
- 1:21 Now the bar down the street can too.
- 1:24 Keeper. Running on live Solana mainnet prices.

About 200 words. Captions use the same words.
