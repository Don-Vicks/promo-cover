# Build list (updated Mon 7 Dec; closes Tue 8 Dec 22:00 WAT, our target 18:00 WAT)

Priority: **P0** ships before submitting, **P1** if time allows, **P2** roadmap line only.

## How we build now (lessons from 6–7 Dec)

1. **Copy how the pros run it.** Big brands already do "if they win" promos with prize indemnity (Heineken, Stonegate, Jordan's, Mattress Mack). Their rules are our feature list: a **minimum spend**, a **cap** (max orders or a total budget), **one per customer**, a **claim step**, and the promo is **insured**. We give the small bar the same toolkit. Research: [RESEARCH-promos.md](RESEARCH-promos.md).
2. **Story first, features second.** Every feature must show up in one sentence of the story: "Big brands insure their promos. Now the bar down the street can too." If it doesn't, it's roadmap.
3. **The customer gets something to hold.** The ticket is the product for the customer: it's their proof of entry, their result, and their claim.
4. **The owner's worst case is always one number, shown before kickoff.** Every new option (minimum spend, voucher) must keep that number exact and the cover never bigger than it.
5. **Honest about where it works.** The UK proves the habit; it's not our live customer (Polymarket restricts the UK). Lagos is the live example. Nigeria's access is checked, not assumed.
6. **Proof beats features.** A real board photo, an owner quote and one real purchase outrank any new screen.

## Done

- Landing page tells the story (three cards: promo, risk, cover) — 6 Dec
- Promo presets: free meal, free drink, 20% off — 6 Dec
- Customer tickets: sent by WhatsApp, live result, scan to redeem once on the shop's phone — 6 Dec
- README and pitch script on the uninsured-bar story — 6 Dec

## To build

| # | Pri | Item | Why (lesson) | Done when |
|---|---|---|---|---|
| B1 | P0 | **Minimum spend.** "Orders from ₦3,000 qualify." Orders below it get no ticket and don't count toward the cap. | 1 (Mattress Mack's $3,000) | Builder field; the order log marks small orders "doesn't qualify"; quote unchanged |
| B2 | P0 | **Budget shown as one number.** "Your promo budget: ₦500,000. Cover costs ₦X. That's the most you can lose." on the quote and the promo page. | 4 | Same number on quote, promo page, poster |
| B3 | P0 | **Payout as cash back or a next-visit voucher.** Voucher: "₦5,000 off your next visit, valid 30 days". The ticket's win screen becomes the voucher, with an expiry; redeem checks the expiry. Cover still sized to the full value by default. | 1, 3 | Choice in the builder; ticket and redeem show the voucher and expiry |
| B4 | P1 | **"One per customer"** line on the poster and ticket. | 1 | Text on both |
| B5 | P1 | **Proof line** in README, landing and script: "Heineken gave free pints if England won. Jordan's refunded customers if the Red Sox won, and insured it. The bar down the street can't buy that cover. Now it can." | 1, 2 | Line in all three, with sources in the README |
| B6 | P1 | **Lock the ticket list at kickoff** with one memo (hash of tickets). Needs a tiny SOL fee: Victor's yes. | 3 | Memo link on the public page |
| B7 | P2 | **Loyalty:** regulars collect tickets across matches for perks. | 3 | Roadmap line |
| B8 | P2 | Other cities and sports; a naira on-ramp. | 5 | Roadmap line |

## Proof (Victor)

| # | Pri | Item |
|---|---|---|
| C1 | P0 | One real "if they win" board photo from a Lagos spot (first frame of the video) |
| C2 | P0 | One owner quote (WhatsApp is fine) |
| C3 | P0 | Decide on one real cover purchase on mainnet ($5–10) |
| C4 | P1 | Check Polymarket's own geoblock page for Nigeria |

## Submit

| # | Pri | Item |
|---|---|---|
| E1 | P0 | Pitch script updated for tickets, minimum spend and the proof line |
| E2 | P0 | Record the video (Mon 7 Dec) |
| E3 | P0 | Secrets scan, make the repo public (Victor's OK) |
| E4 | P0 | Victor submits by Tue 8 Dec 18:00 WAT |

## Order of work

1. B5 proof line (15 min) and B2 budget line (30 min)
2. B1 minimum spend (1 h)
3. B3 voucher option (2 h)
4. E1 script, then E2 record
5. B4 and B6 only if time is left
