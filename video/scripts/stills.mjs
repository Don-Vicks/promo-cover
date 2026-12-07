// Renders single frames: node scripts/stills.mjs <out-dir> <seconds:name>...
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { mkdirSync } from "node:fs";
const BROWSER = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const [dir, ...specs] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const serveUrl = await bundle({ entryPoint: new URL("../src/index.tsx", import.meta.url).pathname });
const composition = await selectComposition({ serveUrl, id: "Demo", browserExecutable: BROWSER });
for (const spec of specs) {
  const [s, name] = spec.split(":");
  const output = `${dir}/${name ?? `t${s}`}.png`;
  await renderStill({ serveUrl, composition, frame: Math.round(Number(s) * 30), output, browserExecutable: BROWSER });
  console.log(output);
}
