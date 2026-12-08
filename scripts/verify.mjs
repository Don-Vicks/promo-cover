#!/usr/bin/env node
// One command for judges: `pnpm verify`.
// Runs the typecheck, the unit tests, the tampered-receipt fixtures, then checks the
// README's claims against the live app. `pnpm verify --offline` skips the live checks.
// Needs Node 22.6+ and the repo's node_modules; no wallet, no keys, no money.

import { spawnSync } from "node:child_process";

const BASE = process.env.KEEPER_URL || "https://keepercover.vercel.app";
const offline = process.argv.includes("--offline");
const rows = [];
const add = (name, ok, detail = "") => rows.push({ name, ok, detail });

function run(name, cmd, args) {
  const r = spawnSync(cmd, args, { encoding: "utf8", shell: process.platform === "win32" });
  const out = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  const pass = out.match(/ℹ pass (\d+)/)?.[1];
  const fail = out.match(/ℹ fail (\d+)/)?.[1];
  const fixtures = out.match(/(\d+\/\d+ fixtures match)/)?.[1];
  add(name, r.status === 0, pass ? `${pass} passed, ${fail ?? 0} failed` : fixtures ?? (r.status === 0 ? "" : out.trim().split("\n").slice(-3).join(" | ")));
}

run("Typecheck (tsc --noEmit)", "npx", ["tsc", "--noEmit", "-p", "."]);
run("Unit tests (pnpm test)", "pnpm", ["test"]);
run("Receipt cases: honest ones pass, forged ones fail", "node", ["--experimental-strip-types", "scripts/verify-receipts.ts"]);

/** POST JSON to the build route and return the parsed reply. */
async function build(body) {
  const r = await fetch(`${BASE}/api/cover/build`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return { status: r.status, json: await r.json().catch(() => ({})) };
}
const WALLET = "11111111111111111111111111111111";
// 64 random bytes in base58: shaped like a signature, never sent to Solana.
const FAKE_SIG = "5PZmb9t9tWVLJmQE9NEKYUg5umYBUzQ8UoXtZy2dnHFMBKZgEYTAA5BqJgruCyvwqx7FzPyfovriYRQDVVFk6X64";
const DEMO_TOKEN = "eyJzIjoiTWFtYSBUZWXigJlzLCBZYWJhIiwibyI6IkNoZWxzZWEgd2luIiwiaCI6Ik1hbmNoZXN0ZXIgQ2l0eSBGQyIsImEiOiJDaGVsc2VhIEZDIiwiayI6MTc5NzA5NjYwMCwiciI6NTAwMCwibiI6MTAwLCJxIjozMDAwLCJ5IjozMCwieCI6MTM1NywiYyI6MzY5LCJoYXNoIjoiZjdkZjNiMDNhOGUyNGM4MiJ9";

const live = [
  ["The landing page and the no-wallet demo load", async () => {
    const [a, b] = await Promise.all([fetch(BASE), fetch(`${BASE}/new?demo=1`)]);
    return [a.ok && b.ok, `${a.status} / ${b.status}`];
  }],
  ["The server builds no order without a wallet", async () => {
    const r = await build({});
    return [r.status === 400 && /wallet/i.test(r.json.error ?? ""), r.json.error];
  }],
  ["A cover over $100 is refused", async () => {
    const r = await build({ ownerPubkey: WALLET, eventId: "x-event", marketId: "x-market", depositUsd: 101, neededContracts: 100 });
    return [r.status === 400 && /\$100\b/.test(r.json.error ?? ""), r.json.error];
  }],
  ["A cover under Jupiter's $5 minimum is refused", async () => {
    const r = await build({ ownerPubkey: WALLET, eventId: "x-event", marketId: "x-market", depositUsd: 4, neededContracts: 10 });
    return [r.status === 400 && /\$5/.test(r.json.error ?? ""), r.json.error];
  }],
  ["An unknown match or market is refused before any order is built", async () => {
    const r = await build({ ownerPubkey: WALLET, eventId: "x-event", marketId: "x-market", depositUsd: 10, neededContracts: 20 });
    return [r.status >= 400 && r.status < 500, `${r.status} ${r.json.error ?? ""}`];
  }],
  ["The no-wallet demo gets Jupiter's real quote, with nothing to sign", async () => {
    // A live full-time "X wins" market, at least an hour before kickoff.
    const r = await fetch("https://api.jup.ag/prediction/v1/events?category=sports&subcategory=epl&includeMarkets=true&start=0&end=8");
    const { data = [] } = await r.json();
    const WIN = /\bIf (.+?) wins, this market will resolve to "Yes"/;
    let pick = null;
    for (const ev of data) {
      if (Number(ev.beginAt) * 1000 - Date.now() < 3_600_000) continue;
      const m = ev.markets?.find((m) => m.status === "open" && WIN.test(m.rulesPrimary ?? "") && m.pricing?.buyYesPriceUsd > 0);
      if (m) { pick = { eventId: ev.eventId, marketId: m.marketId, price: m.pricing.buyYesPriceUsd / 1e6 }; break; }
    }
    if (!pick) return [false, "no open match market found"];
    // What the demo sends: the System Program address as owner.
    const b = await build({ ownerPubkey: WALLET, eventId: pick.eventId, marketId: pick.marketId, depositUsd: 5, neededContracts: Math.max(1, Math.floor(4.5 / pick.price)) });
    const ok = b.status === 200 && b.json.contracts > 0 && b.json.feeUsd > 0 && b.json.transaction == null;
    return [ok, ok ? `${pick.marketId}: ${b.json.contracts} contracts, fee $${b.json.feeUsd.toFixed(2)}, no transaction` : `${b.status} ${b.json.error ?? ""}`];
  }],
  ["Position lookups validate input before calling Jupiter", async () => {
    const r = await fetch(`${BASE}/api/cover/position/bad`);
    const j = await r.json().catch(() => ({}));
    return [r.status === 400 && /bad position/i.test(j.error ?? ""), j.error];
  }],
  ["A made-up receipt link shows no promo", async () => {
    // Garbage, and a well-formed signature that was never sent to Solana.
    const [a, b] = await Promise.all([fetch(`${BASE}/p/not-a-signature`), fetch(`${BASE}/p/${FAKE_SIG}`)]);
    return [a.status === 404 && b.status === 404, `${a.status} / ${b.status}`];
  }],
  ["The demo receipt is labelled as a demo", async () => {
    // A complete demo link, as the app makes it (the film's own promo).
    const r = await fetch(`${BASE}/p/demo?t=${DEMO_TOKEN}`);
    const html = await r.text();
    // The banner and headline are the page's own; a demo link's shop name is free text, so it isn't trusted here.
    const ok = r.status === 200 && html.includes("Demo receipt") && /Demo · not a real receipt/i.test(html) && !html.includes("This promo is covered");
    return [ok, `${r.status}, ${ok ? "Demo receipt, with the \"not a real receipt\" banner" : "demo labels missing"}`];
  }],
];

if (!offline) {
  for (const [name, check] of live) {
    try {
      const [ok, detail] = await check();
      add(`Live: ${name}`, ok, detail ?? "");
    } catch (e) {
      add(`Live: ${name}`, false, e instanceof Error ? e.message : String(e));
    }
  }
}

const w = Math.max(...rows.map((r) => r.name.length));
for (const r of rows) console.log(`${r.ok ? "✔" : "✘"}  ${r.name.padEnd(w)}  ${r.detail ?? ""}`);
const failed = rows.filter((r) => !r.ok).length;
console.log(`\n${rows.length - failed}/${rows.length} checks passed${offline ? " (live checks skipped)" : ` against ${BASE}`}.`);
process.exit(failed ? 1 : 0);
