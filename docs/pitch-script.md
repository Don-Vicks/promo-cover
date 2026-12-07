# Keeper · demo video script (2:52)

The hackathon allows up to 3:00; this runs 2:52. It tells one story: a restaurant in Lagos and a sports bar in Madrid want to run a match-day promo, and the risk stops them; Keeper fixes their worst case before kickoff. It then follows Mama Tee's and one customer, Amaka, through the real app (demo mode) to full time. Read it like you'd tell a friend, at about 2.9 words a second; each line has its start time. The captions are the same words, because many judges watch muted. The film is code: `video/` (Remotion), timing in `video/src/script.ts`.

**The one sentence to land:** small businesses can run exciting match-day promos without putting their money at risk, because prediction-market cover on Solana fixes their worst case before kickoff.

**The match:** Man City v Chelsea, Saturday 12 December, 18:30 WAT, with the promo on **Chelsea win**. Cover **₦95,460 ($70.45)** against a worst case of **₦500,000** (100 orders × ₦5,000). If Chelsea win the cover pays about ₦501,350. All numbers come from the demo recording (`video/public/shots/facts.json`); re-record and they update everywhere. The Madrid bar is illustrative (100 orders × €15); Spain isn't on Keeper's blocklist or Polymarket's restricted list; the UK, US, Korea and Australia are.

**Demo mode:** no real USDC has been spent. Every app shot is demo mode; the app screens keep their own small demo badge, no line claims a real purchase, and the film says "live Solana mainnet prices", not "on mainnet".

## Script

**[0:00–0:46] THE PROBLEM**
*Two chalkboards: Lagos ("If Chelsea win, your food is free") and Madrid ("Free drinks if Chelsea win"). Then each place's bill: Mama Tee's counter runs to ₦500,000 (100 orders × ₦5,000), the Madrid bar's to €1,500 (100 orders × €15), both with a red shield.*
- 0:00 Imagine you own a restaurant in Lagos,
- 0:03 or a sports bar in Madrid,
- 0:05 and you decide to run a little match-day promo.
- 0:09 If Chelsea win, everybody who eats or drinks there
- 0:12 gets their order for free.
- 0:14 Sounds like a great idea, right?
- 0:17 It gets people talking and brings customers in.
- 0:20 It fills up your place.
- 0:22 But here's the problem.
- 0:23 What happens when Chelsea actually win?
- 0:26 For Mama Tee's, a hundred orders at ₦5,000 each
- 0:29 means ₦500,000 out of her pocket. In one night.
- 0:33 For that bar in Madrid, it's the same story,
- 0:36 just in euros.
- 0:38 That's the kind of risk that makes small businesses
- 0:41 think twice about promos like this.

**[0:46–1:10] KEEPER**
*Diagram: Mama Tee's → pays ₦95,460 before kickoff → Jupiter market (Chelsea win). Branches: "Chelsea win → market pays ₦501,350 → every free meal is paid" and "They don't → the cover expires → she had a full house". Ends on "Her worst case: ₦95,460. Not ₦500,000."*
- 0:46 That's where Keeper comes in.
- 0:48 Before kickoff, Mama Tee's buys cover
- 0:51 on Jupiter's prediction market.
- 0:52 For this match, it costs ₦95,460.
- 0:55 If Chelsea win, the market pays ₦501,350,
- 0:57 and that covers every free meal.
- 1:00 If they don't, the cover expires,
- 1:02 and she still had a full house.
- 1:05 Either way, her worst case is ₦95,460. *(on screen)*
- 1:07 Not ₦500,000. *(on screen)*

**[1:10–1:32] SETTING IT UP**
*The real app (demo mode): the match list, tap Man City v Chelsea, "Chelsea win". The rules: voucher, orders from ₦3,000. "Buy cover" and the exact price, held on "You pay now $70.45" (the approval step is never shown). Then "Your promo is covered" on the music's drop.*
- 1:10 Setting it up takes a couple of minutes.
- 1:13 She picks the match, and the result: Chelsea win.
- 1:17 She sets the rules: winners get a voucher,
- 1:20 and only orders from ₦3,000 count.
- 1:22 Keeper gets the exact price from Jupiter.
- 1:25 She pays from her own wallet,
- 1:28 and the promo is covered, before kickoff.

**[1:32–1:56] THE CUSTOMER**
*The poster on the counter. Amaka's phone slides in: "This promo is covered", with No app · No wallet · No crypto. Her ticket page: "You're in · Ticket #1 of 100". Beside it: names and orders on the shop's phone, only the promo's terms on Solana.*
- 1:32 Then the poster goes up on the counter.
- 1:35 Amaka walks in and scans it.
- 1:38 Right there on her phone, she sees it's covered.
- 1:41 No app, no wallet, no crypto.
- 1:44 When she orders, the shop sends her a ticket link.
- 1:47 She's number one of a hundred.
- 1:50 And her name stays on the shop's phone.
- 1:53 It never goes on-chain.

**[1:56–2:12] FULL TIME**
*"Chelsea win" on the shop's dashboard: "Your cover pays $370.00". Amaka's phone: "You won a voucher". The redeem screen: "Mark voucher as used", then "Already redeemed". Then what the promo cost: cover ₦95,460, payout ₦501,350, vouchers ₦500,000.*
- 1:56 Full time. Chelsea win.
- 1:58 Amaka's ticket turns into a ₦5,000 voucher.
- 2:00 Next time she comes in, the shop scans it,
- 2:04 and it works once.
- 2:05 The market paid for every voucher.
- 2:08 All the promo cost her was the cover.

**[2:12–2:22] WHY SOLANA**
*Three lines, on screen.*
- 2:12 Why Solana? Fees are tiny next to the cover. *(on screen)*
- 2:16 Jupiter brings the markets. *(on screen)*
- 2:17 And the shop keeps its own money, the whole time. *(on screen)*

**[2:22–2:52] CLOSE**
*"Big businesses have done this for years" over Jordan's, Mattress Mack and US bars, each with a green shield (sources: the README's "The behaviour is real"). "Why only the big players?" Then Mama Tee's (Lagos) and the bar (Madrid) side by side, each "Covered by Keeper". Then the Keeper mark, "Prediction-market cover for match-day promos" and keepercover.vercel.app.*
- 2:22 Big businesses like Jordan's and Mattress Mack
- 2:25 have been doing promos like these for years.
- 2:28 But why should this kind of protection
- 2:30 only be there for the big players?
- 2:33 Whether it's a restaurant in Lagos,
- 2:35 or a sports bar in Madrid,
- 2:38 small businesses should be able to run great promos
- 2:41 without putting their money at risk.
- 2:44 That's what we're building with Keeper.
- 2:46 Prediction-market cover for match-day promos. *(on screen)*
- 2:48 Running on live Solana mainnet prices. *(on screen)*

About 408 words. Captions use the same words.
