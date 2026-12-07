# Keeper demo film (Remotion 4.0.538)

The hackathon demo video as code: a 1920x1080, 30 fps film of 1:26 that follows `docs/pitch-script.md` line by line. It works muted: every line is a caption whose words rise in as spoken, with the key words lit. It is narrated like a story: a restaurant in Lagos and a sports bar in Madrid and their promo's risk, then Keeper, then Mama Tee's and one customer (Amaka) from the promo to full time. Designed scenes (the chalkboards, the two bills, the cover diagram) explain the idea once, then the real app at https://keepercover.vercel.app in **demo mode** is shown being used: screen recordings with real taps, scrolling and typing, in a browser window for the owner's builder and dashboard and on a phone for the poster, check page, ticket and redeem screens, with the pointer (or fingertip) and tap ripples drawn from the recording, a slow push-in and a zoom to each scene's key number. The film says once, on its end card, that the app is shown in demo mode; `scripts/record.mjs` leaves the app's own scattered demo markers out of the recordings (labels only: every number, price and step is the app's own). No real USDC has been spent, so the captions describe how the product works and never claim a purchase.

Scenes: the problem (two boards, then two bills) · Keeper (the diagram, then "Her worst case") · setting it up (pick, rules, the exact price held still, covered; the approval step is never shown) · the customer (poster, check, ticket) · full time · why now (prize insurance $500 vs cover on Solana from $5) · close (the brands that already cover theirs, then the two places covered by Keeper, then the mark). Scenes time their pictures to the words with `cue(beat, i)`, so retiming a caption in `src/script.ts` moves its picture with it. Timing and captions live in `src/script.ts` (`{team}`, `{cover}` and the other numbers are filled from `public/shots/facts.json`); the scenes are in `src/Demo.tsx`, the parts (captions, devices, camera, shields) in `src/kit.tsx`.

This is its own package: the root `tsconfig.json` and eslint config exclude `video/`, and the Next build never sees it.

## Install (offline only)

```sh
cd video
pnpm install --offline     # Remotion 4.0.538 comes from the local pnpm store; @types/node is pinned to 20.19.43 for the same reason
```

`remotion.config.ts` points Remotion at the installed Google Chrome, so it never downloads Chrome Headless Shell. Fonts (DM Sans, DM Mono) are in `public/fonts`, copied from the app's own build output, so nothing is fetched from Google Fonts either.

## Preview and render

```sh
pnpm studio                 # preview in Remotion Studio
pnpm render                 # builds the music, renders out/keeper-demo.mp4 (h264, crf 18), then the .srt
pnpm srt                    # only out/keeper-demo.srt (after editing src/script.ts)
pnpm stills out/stills 17:problem 46:covered   # PNGs at given seconds: node scripts/stills.mjs <dir> <seconds:name>...
```

Outputs in `out/`: `keeper-demo.mp4` (gitignored) and `keeper-demo.srt`. A 720p copy of the film is committed at `docs/media/keeper-demo-720p.mp4`.

`pnpm studio` and `pnpm render` run `scripts/scan-assets.mjs` first, which records in `src/assets.json` whether `public/music.wav` exists.

## No voice-over

Like Aftercall's film, it has no voice: the captions are the narration, at a comfortable reading pace, and each app shot carries a headline at the top that says what the shot proves (`HEADLINES` in `src/Demo.tsx`). The music (`public/music.wav`) is built by `scripts/track.mjs` from "Unlock Me | Amapiano Music" by kontraa ([Pixabay Content License](https://pixabay.com/music/upbeat-unlock-me-amapiano-music-149058/), no credit needed, not Content ID registered). The track runs at 109.85 bpm and is time-stretched, pitch kept, to exactly 120 bpm, starting on the bar that puts its big drop on `DROP` in `src/script.ts` (0:46, "Covered"); the cues on top sit at `CUES`. Every cut and entrance snaps to that beat (`onBeat` in `src/kit.tsx`), and every scene starts on a 2 s bar. Put the mp3 at `downloads/pixabay-149058/unlock-me-kontraa.mp3` (gitignored). A few synthesized cues sit on top.

## Re-record the app scenes

```sh
pnpm record                 # node scripts/record.mjs: about 10 minutes against the live site; needs ffmpeg
CLIPS=cover,redeem pnpm record   # re-shoot only some clips (the whole flow still runs, without screenshots)
```

The price, cover, check, tickets and full-time scenes play screen recordings from `public/clips/` (the `.mp4` files are gitignored, about 30 MB; `clips.json` is committed). `scripts/record.mjs` drives the installed Google Chrome over the DevTools Protocol, **demo mode only**, with the same match and promo as `capture.mjs`; it never connects a wallet, signs anything or spends money. While a clip records, the page runs on a manual clock: timers, animation frames, CSS transitions and smooth scrolls advance exactly 1/30 s per frame, and each frame is a full-resolution screenshot (2x for the 1200x720 browser, 3x for the 390x844 phone). So the footage is smooth at 30 fps on any machine and every tap lands on its scheduled frame. The times in the script are each cut's clock, so key moments land under the captions that describe them; if a caption moves, move the matching tap in `record.mjs` and the camera key in `src/Demo.tsx`.

`clips.json` holds, per clip: the device, frame count, address-bar text, the pointer on every frame and each tap (the film draws an arrow cursor in the browser and a fingertip on the phone, with a ripple per tap), and "marks", the page boxes the camera zooms to. The recorder also writes the live numbers it saw (cover price, payout, outcome chips, ticket links, result) into `public/shots/facts.json`, as `capture.mjs` does, so the captions and designed scenes match the footage. Record all clips in one run so every clip shows the same live price: a `CLIPS=` run that sees a different price leaves `facts.json` alone and says so.

## Re-capture the screenshots

```sh
pnpm shots                  # node scripts/capture.mjs
```

It drives the installed Google Chrome over the DevTools Protocol (Node's built-in fetch and WebSocket, no packages) against production, **demo mode only**: it picks the film's match (Man City v Chelsea, promo on "Chelsea win"; override with `HOME_TEAM`, `AWAY_TEAM`, `TEAM`), sets the promo up (Free meal, orders from ₦3,000, voucher), runs the demo's cover, receipt, orders, "Fill the promo" and "Full time: Chelsea win", and opens the customer ticket, redeem and check pages at phone size. It never connects a wallet, signs anything or spends money. Results go to `public/shots/*.png` (gitignored, about 15 MB) and `public/shots/facts.json` (committed: the live numbers the film shows, the outcome chips, and the on-screen boxes of key elements).

If the live prices change, run `pnpm record` again (it writes `facts.json` too), then render: the cover price (₦95,343 at the last recording, 19% of the ₦500,000 worst case), the payout and the team name in the captions and designed scenes all come from `facts.json`. Pick an underdog result so the cover stays clearly below the worst case (the outcome chips on `/new?demo=1` show "cover ₦…k"; `facts.chips` records them). The app scenes now play recordings, not these screenshots; run `pnpm record` after a layout change. The match must still be on the list after Saturday 12 December; pick another with the env vars if not.

## Notes

- The end card's foot reads "Built on Solana with Jupiter's prediction markets. App shown in demo mode, on live mainnet prices."
- The redeem screens don't carry the app's own demo badge; the captions never claim a real purchase.
- Crests in the screenshots come from ESPN: fine for a demo, not for a thumbnail or paid promotion.
