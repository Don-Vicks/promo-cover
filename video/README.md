# Keeper demo film (Remotion 4.0.538)

The hackathon demo video as code: a 1920x1080, 30 fps film of about 2:52 that follows `docs/pitch-script.md` line by line. It works muted: every line of the script is a large caption with the key *word* lit. App scenes use real screenshots of https://promo-cover.vercel.app in **demo mode** (they keep "Demo · no money moves" visible; no real USDC has been spent, so the film never claims a purchase).

Scenes: hook (two designed boards) · problem · idea (the win/lose cards with the live numbers) · price it · cover it · show customers · take orders · settle up · why Solana · close. Timing and captions live in `src/script.ts`; designed scenes in `src/scenes/designed.tsx`; app scenes (screenshots in laptop and phone frames, pans, rings) in `src/Demo.tsx`.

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

`out/vo-script.txt` lists every line with its exact start time. Record one take to picture, 172 s from 0:00, as `public/vo.wav` (mono or stereo, 44.1 or 48 kHz). Then:

```sh
node scripts/scan-assets.mjs && pnpm render
```

The render mixes `vo.wav` in at full volume and lowers the music to about half. The captions stay. The music bed (`public/music.wav`) is synthesized by `scripts/track.mjs`: a quiet pad and a soft pulse, no samples, nothing downloaded. Delete `public/music.wav` and rerun `scan-assets.mjs` for a silent film.

## Re-capture the screenshots

```sh
pnpm shots                  # node scripts/capture.mjs
```

It drives the installed Google Chrome over the DevTools Protocol (Node's built-in fetch and WebSocket, no packages) against production, **demo mode only**: it picks Arsenal v Real Madrid, sets the promo up (Free meal, orders from ₦3,000, voucher), runs the demo's cover, receipt, orders, "Fill the promo" and "Full time: Arsenal win", and opens the customer ticket, redeem and check pages at phone size. It never connects a wallet, signs anything or spends money. Results go to `public/shots/*.png` (gitignored, about 15 MB) and `public/shots/facts.json` (committed: the live numbers the film shows, and the on-screen boxes the rings use).

If the live prices or the matches list change, run it again, then render: the cover price (₦228,947 today) and payout in the designed scenes come from `facts.json`. If the page layout changes, the rings follow because the capture records each element's box. The Arsenal match must still be on the list; change the match name in `capture.mjs` and the captions in `src/script.ts` together if it is not.

## Notes

- The match is Arsenal throughout (the script's "Man City win" in the settle scene is "Arsenal win" here), and the last line reads "Running on live Solana mainnet prices", the demo-mode wording the script asks for.
- Landing-page screenshots show the featured match (Barcelona v Man City on the day of capture), so only its headline is used on screen.
- Crests in the screenshots come from ESPN: fine for a demo, not for a thumbnail or paid promotion.
