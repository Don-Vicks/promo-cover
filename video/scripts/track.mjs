// Builds public/music.wav: "Unlock Me | Amapiano Music" by kontraa (Pixabay Content License, no credit needed, not
// Content ID registered; https://pixabay.com/music/upbeat-unlock-me-amapiano-music-149058/). The track runs at
// 109.85 bpm; it is time-stretched (pitch kept) to exactly 120 bpm so its 4-beat bars are the film's 2 s bars
// (src/kit.tsx onBeat). It starts at its bar 15 (32.80 s), which puts:
//   - its first breakdown under "the small bar isn't covered" (film 16-26 s),
//   - its build under the cover sheet, and its big drop (track 104.90 s) on 1:06, as the phone shows "covered",
//   - its second breakdown under "Why Solana" and the last chorus under the close.
// A few synthesized cues sit on top, on the beat. The mp3 lives in downloads/ (gitignored: the licence covers use
// in the film, not redistributing the file).
//   node scripts/track.mjs   (END and the scene times are read from src/script.ts)
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const root = new URL("..", import.meta.url).pathname;
const SRC = root + "downloads/pixabay-149058/unlock-me-kontraa.mp3";
const BPM = 109.85; // measured
const START = 32.8; // track seconds: the downbeat of its bar 15
const TEMPO = 120 / BPM;
const script = readFileSync(root + "src/script.ts", "utf8");
const END = Number(script.match(/export const END = (\d+)/)[1]);
const beat = (name) => Number(script.match(new RegExp(`  ${name}: \\[(\\d+), \\d+\\]`))[1]);

// ---- cues (seconds on the film, all on the beat)
const SR = 44100;
const N = END * SR;
const out = new Float32Array(N);
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const tone = (t0, m, amp, decay, len = 1.2) => {
  const a = Math.round(t0 * SR), f = hz(m);
  for (let i = 0; i < len * SR && a + i < N; i++) {
    const t = i / SR;
    out[a + i] += amp * Math.min(1, t / 0.004) * Math.exp(-t / decay) * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t));
  }
};
const thud = (t) => {
  const a = Math.round(t * SR);
  for (let i = 0; i < 0.7 * SR && a + i < N; i++) {
    const x = i / SR;
    out[a + i] += 0.6 * Math.exp(-x * 7) * Math.sin(2 * Math.PI * (70 - 30 * Math.min(x * 4, 1)) * x);
  }
};
const bell = (t) => { tone(t, 84, 0.12, 0.5, 2); tone(t + 0.125, 91, 0.1, 0.6, 2); };
thud(beat("bar") + 6); // the ₦500,000 lands
bell(beat("idea") + 14); // "Your cost"
bell(beat("cover") + 3.5); // "You're covered"
bell(beat("fulltime")); // "Chelsea win"
tone(beat("fulltime") + 2.5, 86, 0.1, 0.35, 1.5); // the voucher
let peak = 0;
for (const v of out) peak = Math.max(peak, Math.abs(v));
const pcm = Buffer.alloc(N * 2);
for (let i = 0; i < N; i++) pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, (out[i] / Math.max(peak, 1e-9)) * 0.9)) * 32767), i * 2);
const header = Buffer.alloc(44);
header.write("RIFF", 0); header.writeUInt32LE(36 + pcm.length, 4); header.write("WAVE", 8);
header.write("fmt ", 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22);
header.writeUInt32LE(SR, 24); header.writeUInt32LE(SR * 2, 28); header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34);
header.write("data", 36); header.writeUInt32LE(pcm.length, 40);
mkdirSync(root + "out", { recursive: true });
writeFileSync(root + "out/cues.wav", Buffer.concat([header, pcm]));

// ---- the track, trimmed onto the film's grid, with the cues on top
execFileSync("ffmpeg", [
  "-v", "error", "-y", "-i", SRC, "-i", root + "out/cues.wav", "-filter_complex",
  `[0]atrim=${START},asetpts=PTS-STARTPTS,atempo=${TEMPO.toFixed(5)},apad=whole_dur=${END},afade=t=in:st=0:d=0.3,afade=t=out:st=${END - 2}:d=2[m];` +
    `[1]volume=0.45[c];[m][c]amix=inputs=2:normalize=0,atrim=0:${END},loudnorm=I=-16:TP=-1.5:LRA=11`,
  "-ar", "44100", root + "public/music.wav",
]);
console.log(`public/music.wav: ${END} s, track from ${START} s at x${TEMPO.toFixed(4)}, drop at ${((104.9 - START) / TEMPO).toFixed(2)} s`);
