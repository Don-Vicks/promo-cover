// Synthesizes public/music.wav: a quiet pad (slow chords, soft sines) for the whole film, plus small cue sounds on the
// key beats (ticks as elements land, a low thud on the ₦500,000, a bell on "covered" and the win). No samples, nothing downloaded.
//   node scripts/track.mjs   (END seconds read from src/script.ts)
import { readFileSync, writeFileSync } from "node:fs";
const root = new URL("..", import.meta.url).pathname;
const END = Number(readFileSync(root + "src/script.ts", "utf8").match(/export const END = (\d+)/)[1]);
const SR = 44100;
const N = END * SR;
const out = new Float32Array(N);
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
// Am9 - Fmaj7 - Cmaj7 - G6, eight seconds each; lowest note is a long bass.
const chords = [[45, 57, 60, 64, 71], [41, 53, 57, 60, 64], [48, 55, 59, 64, 67], [43, 55, 59, 62, 64]];
const BAR = 8;
for (let s = 0; s < END; s += BAR) {
  const ch = chords[(s / BAR) % chords.length];
  const a = s * SR;
  const len = (BAR + 3) * SR;
  ch.forEach((m, k) => {
    for (const det of [-0.12, 0.12]) {
      const f = hz(m) * 2 ** (det / 12);
      const amp = (k === 0 ? 0.11 : 0.05) / 2;
      for (let i = 0; i < len && a + i < N; i++) {
        const t = i / SR;
        const env = Math.min(1, t / 2.5) * Math.min(1, (BAR + 3 - t) / 3);
        const trem = 0.85 + 0.15 * Math.sin(2 * Math.PI * (0.18 + k * 0.03) * t + k);
        out[a + i] += amp * env * trem * (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(4 * Math.PI * f * t));
      }
    }
  });
}
// A soft pulse on every second beat of a 72 bpm grid, felt more than heard.
const beat = 60 / 72;
for (let b = 0; b * beat < END; b += 2) {
  const a = Math.round(b * beat * SR);
  for (let i = 0; i < 0.5 * SR && a + i < N; i++) {
    const t = i / SR;
    out[a + i] += 0.07 * Math.exp(-t * 9) * Math.sin(2 * Math.PI * (52 - 14 * Math.min(t * 6, 1)) * t);
  }
}
let peak = 0;
for (const v of out) peak = Math.max(peak, Math.abs(v));
const bedGain = 0.3 / peak;
for (let i = 0; i < N; i++) out[i] *= bedGain;
// Cues (seconds on the film; they follow src/Demo.tsx).
const tone = (t0, m, amp, decay, len = 1.2) => {
  const a = Math.round(t0 * SR), f = hz(m);
  for (let i = 0; i < len * SR && a + i < N; i++) {
    const t = i / SR;
    out[a + i] += amp * Math.min(1, t / 0.004) * Math.exp(-t / decay) * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t));
  }
};
const tick = (t) => tone(t, 88, 0.09, 0.05, 0.4);
const thud = (t) => { const a = Math.round(t * SR); for (let i = 0; i < 0.7 * SR && a + i < N; i++) { const x = i / SR; out[a + i] += 0.5 * Math.exp(-x * 7) * Math.sin(2 * Math.PI * (70 - 30 * Math.min(x * 4, 1)) * x); } };
const bell = (t) => { tone(t, 84, 0.12, 0.5, 2); tone(t + 0.12, 91, 0.1, 0.6, 2); };
const chime = (t) => tone(t, 86, 0.1, 0.35, 1.5);
[3.3, 8.6, 9.1, 9.5, 17.4, 28.2, 31.6, 35, 42.1, 44.5, 47.3, 49.9, 55.1, 63.1, 66.1, 69.6, 73.1, 76.5, 79.9, 93.5, 95.3, 100.2, 102.6, 105].forEach(tick);
[15.7, 21.1].forEach(thud);
[38.6, 58.5, 88.2, 112.9].forEach(bell);
[90.6, 97].forEach(chime);
peak = 0;
for (const v of out) peak = Math.max(peak, Math.abs(v));
const g = Math.min(1, 0.9 / peak);
const fade = 2 * SR;
const buf = Buffer.alloc(44 + N * 2);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 2, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(N * 2, 40);
for (let i = 0; i < N; i++) {
  const e = Math.min(1, i / fade, (N - i) / fade);
  buf.writeInt16LE(Math.round(out[i] * g * e * 32767), 44 + i * 2);
}
writeFileSync(root + "public/music.wav", buf);
console.log(`public/music.wav: ${END} s`);
