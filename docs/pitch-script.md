# Promo Cover · pitch video script (2:55)

Read the lines to the picture, starting each one at the time shown. Use the same words for the on-screen captions. Read calmly and confidently at about 2.5 words a second, and leave the pauses between scenes. The hackathon allows up to 3:00, so this script leaves 5 seconds spare.

**The one sentence to land:** a shop runs "free if Arsenal win" and knows its worst case before kickoff.

## Script

**[0:00–0:08] HOOK**
*Picture: the printed poster on a shop counter: "FREE if Arsenal win".*
- 0:00 Sunday. Spurs against Arsenal.
- 0:03 A suya spot in Lagos puts up a sign:
- 0:05 free if Arsenal win.

**[0:08–0:28] PROBLEM**
*Picture: the quote screen, with "without cover: ₦500,000" large.*
- 0:08 It fills the place.
- 0:10 But if Arsenal win, the owner refunds every order.
- 0:13 A hundred orders at five thousand naira
- 0:16 is half a million naira, in one evening.
- 0:19 Big brands buy prize insurance for this.
- 0:22 Nobody sells it to a suya spot.
- 0:24 So small shops gamble, or skip the promo.

**[0:28–0:34] PROMISE**
*Picture: the home page headline.*
- 0:28 Promo Cover.
- 0:30 Run the promo. Know your worst case before kickoff.

**[0:34–0:58] THE IDEA**
*Picture: a simple diagram. The promo loses money if Arsenal win, the cover pays if Arsenal win, and the two cancel out.*
- 0:34 It buys the promo's own outcome on a live prediction market.
- 0:39 If Arsenal win, the market pays out,
- 0:41 and that pays the refunds.
- 0:43 If they don't, the shop paid a small, known price
- 0:47 for a full room.
- 0:49 It isn't a bet. The shop already holds the risk.
- 0:52 Cover cancels it, and the server refuses to buy more
- 0:55 than the promo can cost.

**[0:58–1:20] SET UP**
*Picture: screen recording of picking the match, outcome, refund per order and cap, then the quote, then "Make it cheaper".*
- 0:58 Pick the match and what makes orders free.
- 1:02 Set the refund and how many orders qualify.
- 1:06 The quote shows the worst case without cover,
- 1:09 the worst case with it,
- 1:11 and how many extra orders pay for it.
- 1:14 Make it cheaper shows every other way
- 1:16 to run the same promo, cheapest first.

**[1:20–1:42] BUY AND RUN**
*Picture: the promo page: the wallet signing, "Covered", then orders added to the log.*
- 1:20 Start the promo.
- 1:22 Cover is bought from the shop's own wallet,
- 1:25 at the exact price Jupiter quotes,
- 1:27 all at once or as orders come in.
- 1:30 Promo Cover never holds the money.
- 1:33 Orders go in the log.
- 1:35 It closes when it's full,
- 1:37 or thirty minutes before kickoff.

**[1:42–2:05] RECEIPT AND POSTER**
*Picture: the receipt being written, the poster printing, then a phone scanning the QR code and opening "This promo is covered".*
- 1:42 Then the terms go on Solana as a receipt,
- 1:45 signed by the wallet that holds the cover.
- 1:48 Print the poster. Its QR code is the receipt.
- 1:52 A customer scans it. No wallet, no app.
- 1:56 The page checks on-chain that the cover is real
- 1:59 and matches the promo.
- 2:01 This promo is covered.

**[2:05–2:22] AFTER THE MATCH**
*Picture: the result screen: "Claim payout", the refund list, the CSV download, the net cost with and without cover.*
- 2:05 If Arsenal win, the shop claims the payout in USDC
- 2:09 and downloads the refund list.
- 2:12 Either way, it sees what the promo really cost,
- 2:16 with cover and without.

**[2:22–2:42] WHY SOLANA**
*Picture: four short captions, one per line.*
- 2:22 Why Solana?
- 2:24 Covers are five to a hundred dollars, so fees must be fractions of a cent.
- 2:29 Jupiter brings the football markets to Solana.
- 2:32 The shop keeps its own money.
- 2:35 And the promise is public:
- 2:37 any phone can check it.

**[2:42–2:50] THREE**
*Picture: one phrase per beat, large.*
- 2:42 Fill the room.
- 2:45 Cap the risk.
- 2:47 Prove it.

**[2:50–2:55] CLOSE**
*Picture: logo and promo-cover.vercel.app.*
- 2:50 Promo Cover.
- 2:52 Live on Solana mainnet.

410 words in all. At 2.5 words a second that is about 2:45 of speech, which leaves room for the pauses.

## Shot list, and what needs a real purchase

| Scene | Can film today | Needs D1 (one real buy, about $5 to $10 USDC) |
|---|---|---|
| Hook: poster on a counter | ✅ Print `/shop/<id>/poster` (no QR code yet) | The poster with a working QR code |
| Problem, promise, idea | ✅ Quote screen and home page | No |
| Set up | ✅ Live mainnet prices | No |
| Buy and run | Wallet connect and order log only | Jupiter's exact price, the signing and "Covered" |
| Receipt and poster | ❌ | The receipt memo, the QR code, and `/p/` showing "This promo is covered" |
| After the match | ❌ until the match settles (Sun 6 Dec about 19:30 WAT) | Claim, if Arsenal win; otherwise "No refunds owed" and the net cost |
| Why Solana, close | ✅ | No |

**If there's no real buy before recording,** keep the script but change three lines so the video doesn't claim something that hasn't happened:
- 1:25 becomes "at the exact price Jupiter quotes." Show the quote screen, not a fill.
- 2:01 becomes "It shows whether this promo is covered." Show the page's states from the README, labelled "illustration".
- 2:05 is unchanged, with the caption "Result screen, demo data".

Judges reward honesty, and the README already says no real USDC has been spent yet. The video shouldn't contradict it.

## Recording notes

- Record the screens at 1920×1080 in light mode, with browser zoom at 125% so the text reads on a phone.
- Use a clean wallet with no other tokens, and hide the balance if it shows anything personal.
- Film the QR scan on a real phone. It's the shot that makes the product feel real.
- Captions on: many judges watch muted.
