// Records whether the music (public/music.wav, built by scripts/track.mjs) exists, in src/assets.json.
import { existsSync, writeFileSync } from "node:fs";
const root = new URL("..", import.meta.url).pathname;
const a = { music: existsSync(root + "public/music.wav") };
writeFileSync(root + "src/assets.json", JSON.stringify(a) + "\n");
console.log("assets", a);
