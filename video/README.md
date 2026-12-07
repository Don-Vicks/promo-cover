# Keeper demo film (Remotion 4.0.538)

The hackathon demo video as code: a 1920x1080, 30 fps film of 1:55 that follows `docs/pitch-script.md` line by line. It works muted: every line is a caption whose words rise in as spoken, with the key words lit. One idea per beat on a dark ground: designed scenes (chalkboards, shielded brand tiles, the ₦500,000 counter, the cover diagram) explain the idea, then the real app at https://promo-cover.vercel.app in **demo mode** appears as tight, large crops of one element at a time, with no dimming. "Demo · no money moves" stays on screen for every app shot; no real USDC has been spent, so the film never claims a purchase.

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
pnpm render                 # synthesizes the music bed, renders out/keeper-demo.mp4 (h264, crf 18), then the .srt and vo-script.txt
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

The render mixes `vo.wav` in at full volume and lowers the music to about half. The captions stay. The music bed (`public/music.wav`) is synthesized by `scripts/track.mjs`: a quiet pad and a soft pulse, with small cue sounds on the key beats (ticks, a thud on the ₦500,000, a bell on "covered" and the win), no samples, nothing downloaded. Cue times are in the script and follow `src/Demo.tsx`. Delete `public/music.wav` and rerun `scan-assets.mjs` for a silent film.

## Re-capture the screenshots

```sh
pnpm shots                  # node scripts/capture.mjs
```

It drives the installed Google Chrome over the DevTools Protocol (Node's built-in fetch and WebSocket, no packages) against production, **demo mode only**: it picks the film's match (Man City v Chelsea, promo on "Chelsea win"; override with `HOME_TEAM`, `AWAY_TEAM`, `TEAM`), sets the promo up (Free meal, orders from ₦3,000, voucher), runs the demo's cover, receipt, orders, "Fill the promo" and "Full time: Chelsea win", and opens the customer ticket, redeem and check pages at phone size. It never connects a wallet, signs anything or spends money. Results go to `public/shots/*.png` (gitignored, about 15 MB) and `public/shots/facts.json` (committed: the live numbers the film shows, the outcome chips, and the on-screen boxes of key elements).

If the live prices change, run it again, then render: the cover price (₦95,386 at capture, 19% of the ₦500,000 worst case), the payout and the team name in the captions and designed scenes all come from `facts.json`. Pick an underdog result so the cover stays clearly below the worst case (the outcome chips on `/new?demo=1` show "cover ₦…k"; `facts.chips` records them). The crops in `src/Demo.tsx` are in page CSS pixels; if the page layout changes, check them against the new shots. The match must still be on the list after Saturday 12 December; pick another with the env vars if not.

## Notes

- The last line reads "Running on live Solana mainnet prices", the demo-mode wording the script asks for.
- The redeem screens don't carry the app's own demo badge, so the film's "Demo · no money moves" tag stays top right through every app scene.
- Crests in the screenshots come from ESPN: fine for a demo, not for a thumbnail or paid promotion.
