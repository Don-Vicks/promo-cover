// Refresh the bundled fallback: node --experimental-strip-types scripts/snapshot.ts
import { writeFileSync } from "node:fs";
import { listMatches } from "../src/lib/jupiter.ts";
import { toOption, type Snapshot } from "../src/lib/matches.ts";

const matches = (await listMatches(process.env.JUP_API_KEY)).slice(0, 40).map(toOption);
if (matches.length === 0) throw new Error("No matches returned; keeping the old snapshot.");
const snap: Snapshot = { takenAt: new Date().toISOString(), matches };
writeFileSync(new URL("../src/lib/snapshot.json", import.meta.url), JSON.stringify(snap, null, 1) + "\n");
console.log(`snapshot: ${matches.length} matches at ${snap.takenAt}`);
