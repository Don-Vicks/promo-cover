// Records which optional audio files exist (public/music.wav, public/vo.wav) in src/assets.json.
import { existsSync, writeFileSync } from "node:fs";
const root = new URL("..", import.meta.url).pathname;
const a = { music: existsSync(root + "public/music.wav"), vo: existsSync(root + "public/vo.wav") };
writeFileSync(root + "src/assets.json", JSON.stringify(a) + "\n");
console.log("assets", a);
