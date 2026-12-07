// Fills {team}, {cover}, {payout}, {worst}, {usd} and {match} in a caption from public/shots/facts.json (as src/script.ts does).
import { readFileSync } from "node:fs";
const facts = JSON.parse(readFileSync(new URL("../public/shots/facts.json", import.meta.url), "utf8"));
const naira = (n) => "₦" + Math.round(n).toLocaleString("en-US");
const F = { team: facts.team, match: facts.match, cover: naira(facts.coverNgn), payout: naira(facts.payoutNgn), worst: naira(facts.worstCaseNgn), usd: facts.usd };
export const fill = (s) => s.replace(/\{(\w+)\}/g, (_, k) => F[k] ?? k);
