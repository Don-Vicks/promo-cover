// Runs every attack fixture in fixtures/receipts through the receipt verdict and
// prints one line each. Exits non-zero on any mismatch. No network.
//   node --experimental-strip-types scripts/verify-receipts.ts
import { readdirSync, readFileSync } from "node:fs";
import { judgeFixture, type Fixture } from "../src/lib/verdict.ts";

const dir = new URL("../fixtures/receipts/", import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
let failed = 0;
for (const file of files) {
  const f = JSON.parse(readFileSync(new URL(file, dir), "utf8")) as Fixture;
  const j = await judgeFixture(f.input);
  const want = `${f.expect.verdict}/${f.expect.reason}`;
  const got = `${j.verdict}/${j.reason}`;
  const ok = want === got;
  if (!ok) failed++;
  console.log(`${ok ? "✔" : "✘"} ${f.name.padEnd(28)} expected ${want.padEnd(34)} got ${got}`);
}
console.log(`\n${files.length - failed}/${files.length} fixtures match${failed ? `, ${failed} mismatch` : ""}.`);
process.exit(failed ? 1 : 0);
