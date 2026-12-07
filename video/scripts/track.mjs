// Synthesizes public/music.wav: a quiet pad (slow chords, soft sines) for the whole film. No samples, nothing downloaded.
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
const g = 0.5 / peak;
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
