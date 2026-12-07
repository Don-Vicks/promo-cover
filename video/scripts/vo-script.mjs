// Writes out/vo-script.txt: the voice-over line by line with exact start times, to read to picture.
import { readFileSync, writeFileSync } from "node:fs";
const root = new URL("..", import.meta.url).pathname;
const src = readFileSync(root + "src/script.ts", "utf8");
const end = Number(src.match(/export const END = (\d+)/)[1]);
const caps = [...src.matchAll(/beat: "(\w+)", from: ([\d.]+), to: ([\d.]+), text: "([^"]+)"/g)].map((m) => ({ beat: m[1], from: +m[2], to: +m[3], text: m[4].replace(/\*/g, "") }));
const beats = [];
for (const c of caps) {
  const b = beats.at(-1);
  if (b && b.beat === c.beat) { b.to = c.to; b.parts.push(c); } else beats.push({ beat: c.beat, from: c.from, to: c.to, parts: [c] });
}
const clock = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
const words = (t) => t.split(/\s+/).filter(Boolean).length;
const total = caps.reduce((n, c) => n + words(c.text), 0);
const out = [
  `KEEPER · demo voice-over (${Math.floor(end / 60)}:${String(end % 60).padStart(2, "0")})`,
  "",
  "Read to picture. Each line starts at the time shown; the captions on screen are these words, so keep the",
  `wording. About ${total} words. Pace: calm and sure, about 2.5 words a second, a little slower on the numbers`,
  "(half a million naira, three thousand naira, five thousand naira). Leave the pauses between lines.",
  "Words to say: promo, cover, worst case, before kickoff, safety net. Never say bet, trade or odds.",
  `Record one take of the whole film as public/vo.wav (44.1 or 48 kHz, mono or stereo, ${end} s from 0:00): the next`,
  "render mixes it in and lowers the music. Say \"Running on live Solana mainnet prices\" at the end: it is a demo.",
  "",
];
for (const b of beats) {
  const n = b.parts.reduce((x, p) => x + words(p.text), 0);
  const rate = n / (b.to - b.from);
  out.push(`[${clock(b.from)}–${clock(b.to)}] ${b.beat.toUpperCase()} · ${n} words in ${(b.to - b.from).toFixed(1)} s${rate > 3 ? " · reads quick: keep it brisk" : ""}`);
  for (const p of b.parts) out.push(`  ${clock(p.from)}  ${p.text}`);
  out.push("");
}
writeFileSync(root + "out/vo-script.txt", out.join("\n"));
console.log(`out/vo-script.txt: ${beats.length} beats, ${caps.length} lines, ${total} words`);
