# Keeper demo film (Remotion 4.0.538)

The hackathon demo video as code: a 1920x1080, 30 fps film of 1:55 that follows `docs/pitch-script.md` line by line. It works muted: every line is a caption whose words rise in as spoken, with the key words lit. One idea per beat on a dark ground: designed scenes (chalkboards, shielded brand tiles, the ₦500,000 counter, the cover diagram) explain the idea, then the real app at https://promo-cover.vercel.app in **demo mode** appears as tight, large crops of one element at a time, with no dimming. The app screens keep their own small demo badge; the film adds no label of its own. No real USDC has been spent, so the captions describe how the product works and never claim a purchase.

Scenes: hook (two boards, Lagos first) · big businesses cover it · the small bar isn't · the idea (diagram, then "Your cost") · price it · cover it · customers can check · tickets · full time · why Solana · close. Timing and captions live in `src/script.ts` (`{team}`, `{cover}` and the other numbers are filled from `public/shots/facts.json`); the scenes are in `src/Demo.tsx`, the parts (captions, crops, phone, shields) in `src/kit.tsx`.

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
pnpm render                 # builds the music, renders out/keeper-demo.mp4 (h264, crf 18), then the .srt and vo-script.txt
pnpm srt                    # only out/keeper-demo.srt and out/vo-script.txt (after editing src/script.ts)
pnpm stills out/stills 12:problem 70:cover   # PNGs at given seconds: node scripts/stills.mjs <dir> <seconds:name>...
```

Outputs in `out/`: `keeper-demo.mp4` (gitignored), `keeper-demo.srt`, `vo-script.txt` (each line with its start time), and `stills/*.png`.

`pnpm studio` and `pnpm render` run `scripts/scan-assets.mjs` first, which records in `src/assets.json` which of `public/music.wav` and `public/vo.wav` exist.

## Voice-over

`out/vo-script.txt` lists every line with its exact start time. Record one take to picture, 115 s from 0:00, as `public/vo.wav` (mono or stereo, 44.1 or 48 kHz). Then:

```sh
node scripts/scan-assets.mjs && pnpm render
```

The render mixes `vo.wav` in at full volume and lowers the music to about half. The captions stay. The music (`public/music.wav`) is built by `scripts/track.mjs` from "Unlock Me | Amapiano Music" by kontraa ([Pixabay Content License](https://pixabay.com/music/upbeat-unlock-me-amapiano-music-149058/), no credit needed, not Content ID registered). The track runs at 109.85 bpm and is time-stretched, pitch kept, to exactly 120 bpm, starting at its bar 15 (32.8 s). Every cut and entrance snaps to that beat (`onBeat` in `src/kit.tsx`), and every scene starts on a 2 s bar. Its breakdown sits under the small bar's ₦500,000, its build under the cover sheet, and its big drop lands at 1:06 on "This promo is covered". Put the mp3 at `downloads/pixabay-149058/unlock-me-kontraa.mp3` (gitignored). A few synthesized cues sit on top.

## Re-capture the screenshots

```sh
pnpm shots                  # node scripts/capture.mjs
```

It drives the installed Google Chrome over the DevTools Protocol (Node's built-in fetch and WebSocket, no packages) against production, **demo mode only**: it picks the film's match (Man City v Chelsea, promo on "Chelsea win"; override with `HOME_TEAM`, `AWAY_TEAM`, `TEAM`), sets the promo up (Free meal, orders from ₦3,000, voucher), runs the demo's cover, receipt, orders, "Fill the promo" and "Full time: Chelsea win", and opens the customer ticket, redeem and check pages at phone size. It never connects a wallet, signs anything or spends money. Results go to `public/shots/*.png` (gitignored, about 15 MB) and `public/shots/facts.json` (committed: the live numbers the film shows, the outcome chips, and the on-screen boxes of key elements).

If the live prices change, run it again, then render: the cover price (₦95,386 at capture, 19% of the ₦500,000 worst case), the payout and the team name in the captions and designed scenes all come from `facts.json`. Pick an underdog result so the cover stays clearly below the worst case (the outcome chips on `/new?demo=1` show "cover ₦…k"; `facts.chips` records them). The crops in `src/Demo.tsx` are in page CSS pixels; if the page layout changes, check them against the new shots. The match must still be on the list after Saturday 12 December; pick another with the env vars if not.

## Notes

- The last line reads "Running on live Solana mainnet prices", the demo-mode wording the script asks for.
- The redeem screens don't carry the app's own demo badge; the captions never claim a real purchase.
- Crests in the screenshots come from ESPN: fine for a demo, not for a thumbnail or paid promotion.
