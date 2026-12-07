// Writes an .srt from src/script.ts CAPTIONS (seconds on the film), *emphasis* marks removed.
//   node scripts/srt.mjs  ->  out/keeper-demo.srt
import { readFileSync, writeFileSync } from "node:fs";
import { fill } from "./fill.mjs";
const root = new URL("..", import.meta.url).pathname;
const src = readFileSync(root + "src/script.ts", "utf8");
const lines = [...src.matchAll(/from: ([\d.]+), to: ([\d.]+), text: "([^"]+)"/g)].map((m) => ({ from: +m[1], to: +m[2], text: fill(m[3]).replace(/\*/g, "") }));
const ts = (s) => {
  const ms = Math.round(s * 1000);
  const p = (n, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
writeFileSync(root + "out/keeper-demo.srt", lines.map((l, i) => `${i + 1}\n${ts(l.from)} --> ${ts(l.to)}\n${l.text}\n`).join("\n"));
console.log(`out/keeper-demo.srt: ${lines.length} captions`);
