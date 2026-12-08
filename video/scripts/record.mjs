// Screen-records the film's app scenes from the live site, in demo mode only, as 30 fps clips.
//   node scripts/record.mjs   -> public/clips/<clip>.mp4, public/clips/clips.json, public/shots/facts.json (live numbers)
//
// Same flow and same match as scripts/capture.mjs (Man City v Chelsea, promo on "Chelsea win", Free meal, orders from
// ₦3,000, voucher), on the installed Google Chrome over the DevTools Protocol (no packages). It never connects a wallet,
// signs anything or spends money.
//
// How a clip is made: while a clip records, the page runs on a manual clock (timers, requestAnimationFrame, CSS
// transitions and smooth scrolls all advance exactly 1/30 s per frame), and every frame is a full-resolution screenshot.
// So the footage is perfectly smooth at 30 fps whatever the machine's speed, and each tap lands on the frame it is
// scheduled for: the times below are the film's scene clock (seconds from the cut's start), so key moments land where
// the captions describe them. Pointer moves and taps are real input events; their positions are logged per frame in
// clips.json, with the boxes ("marks") the film's camera zooms to.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { launch, sleep } from "./cdp.mjs";

const SITE = process.env.SITE ?? "https://keepercover.vercel.app";
const HOME = process.env.HOME_TEAM ?? "Man City";
const AWAY = process.env.AWAY_TEAM ?? "Chelsea";
const TEAM = process.env.TEAM ?? AWAY;
const OUTCOME = `${TEAM} win`;
const FPS = 30;
const OUT = new URL("../public/clips/", import.meta.url).pathname;
const FACTS = new URL("../public/shots/facts.json", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
// CLIPS=cover,check re-records only those (the rest of the flow still runs, without screenshots).
const ONLY = process.env.CLIPS?.split(",");

// The owner's builder and dashboard in a browser window; customer and shop-floor pages on a phone.
const DESKTOP = { device: "browser", w: 1200, h: 720, dsf: 2, mobile: false };
const PHONE = { device: "phone", w: 390, h: 844, dsf: 3, mobile: true };

// The film tells viewers once, on its end card, that the app is shown in demo mode. So the recordings drop the app's
// own scattered demo markers ("(demo)" suffixes, "Demo · no money moves" chips, the demo notices) and show the wording a
// real promo shows. Only labels change: every number, price and step is the app's own. The customer's receipt page
// (/p/…) is never scrubbed: what a customer sees about a demo receipt stays as the app shows it.
const SCRUB = `(() => {
  if (location.pathname.startsWith("/p/")) return;
  const SWAP = [[/\\s*\\(demo\\)/g, ""], [/ · Demo poster: no real cover/g, ""]];
  const HIDE = new Set(["Demo", "Demo · no money moves", "Demo: no money moves.", "Demo: Jupiter’s real quote. No money moves.",
    "Demo: Jupiter quotes the real order, nothing is bought.", "Demo controls",
    "No money moves. Live prices; the wallet and the result are simulated."]);
  const run = () => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode()); ) {
      let t = n.nodeValue;
      for (const [re, to] of SWAP) t = t.replace(re, to);
      if (t !== n.nodeValue) n.nodeValue = t;
    }
    for (const e of document.body.querySelectorAll("p,span,div,h2,h3")) {
      const t = (e.textContent || "").trim(); // textContent: CSS uppercase would change innerText
      if (HIDE.has(t) && e.style.display !== "none") e.style.display = "none";
      if (t === "This is a demo" && e.parentElement && e.parentElement.style.display !== "none") e.parentElement.style.display = "none";
    }
  };
  const go = () => { run(); new MutationObserver(run).observe(document.body, { subtree: true, childList: true, characterData: true }); };
  if (document.body) go(); else document.addEventListener("DOMContentLoaded", go);
})()`;

// The page's manual clock, installed on every document; inert until __clock.freeze().
const CLOCK = `(() => {
  if (window.__clock) return;
  const R = { st: setTimeout.bind(window), ct: clearTimeout.bind(window), si: setInterval.bind(window), ci: clearInterval.bind(window),
    raf: requestAnimationFrame.bind(window), caf: cancelAnimationFrame.bind(window), pnow: performance.now.bind(performance), dnow: Date.now,
    scrollTo: window.scrollTo.bind(window), siv: Element.prototype.scrollIntoView };
  let frozen = false, base = 0, dbase = 0, adv = 0, id = 1e9;
  const timers = new Map(), rafs = new Map();
  const now = () => (frozen ? base + adv : R.pnow());
  performance.now = () => now();
  Date.now = () => (frozen ? dbase + adv : R.dnow());
  window.setTimeout = (fn, ms, ...a) => { if (!frozen) return R.st(fn, ms, ...a); const i = ++id; timers.set(i, { at: now() + Math.max(0, +ms || 0), fn, a }); return i; };
  window.setInterval = (fn, ms, ...a) => { if (!frozen) return R.si(fn, ms, ...a); const i = ++id; const every = Math.max(1, +ms || 0); timers.set(i, { at: now() + every, every, fn, a }); return i; };
  window.clearTimeout = window.clearInterval = (i) => { if (i > 1e9) timers.delete(i); else { R.ct(i); R.ci(i); } };
  window.requestAnimationFrame = (cb) => { if (!frozen) return R.raf(cb); const i = ++id; rafs.set(i, cb); return i; };
  window.cancelAnimationFrame = (i) => { if (i > 1e9) rafs.delete(i); else R.caf(i); };
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const glide = (y, ms = 600) => {
    const y0 = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    y = Math.max(0, Math.min(max, y));
    const t0 = now();
    const step = () => { const k = Math.min(1, (now() - t0) / ms); R.scrollTo(0, y0 + (y - y0) * ease(k)); if (k < 1) window.requestAnimationFrame(step); };
    window.requestAnimationFrame(step);
  };
  window.scrollTo = function (a, b) {
    if (frozen && a && typeof a === "object" && a.behavior === "smooth") return glide(a.top ?? scrollY);
    return R.scrollTo(a, b);
  };
  Element.prototype.scrollIntoView = function (o) {
    if (frozen && o && typeof o === "object" && o.behavior === "smooth") {
      const r = this.getBoundingClientRect(), mt = parseFloat(getComputedStyle(this).scrollMarginTop) || 0;
      return glide(o.block === "center" ? scrollY + r.top - (innerHeight - r.height) / 2 : scrollY + r.top - mt);
    }
    return R.siv.call(this, o);
  };
  const anims = (ms) => {
    for (const a of document.getAnimations()) {
      if (!a.__vt) { a.__vt = 1; a.pause(); continue; }
      const end = a.effect ? a.effect.getComputedTiming().endTime : Infinity;
      const t = (a.currentTime ?? 0) + ms;
      if (t >= end) { a.currentTime = end; try { a.finish(); } catch {} } else a.currentTime = t;
    }
  };
  let dmg;
  window.__clock = {
    glide,
    freeze() { if (frozen) return; base = R.pnow(); dbase = R.dnow(); adv = 0; frozen = true; anims(0); },
    tick(ms) {
      const end = adv + ms;
      for (let g = 0; g < 5000; g++) {
        let bi = null, bt = Infinity;
        for (const [i, t] of timers) if (t.at < bt) { bt = t.at; bi = i; }
        if (bi === null || bt > base + end) break;
        const t = timers.get(bi);
        adv = Math.max(adv, bt - base);
        if (t.every) t.at += t.every; else timers.delete(bi);
        try { if (typeof t.fn === "function") t.fn(...t.a); } catch (e) { console.error(e); }
      }
      adv = end;
      const cbs = [...rafs.values()]; rafs.clear();
      const ts = now();
      for (const cb of cbs) try { cb(ts); } catch (e) { console.error(e); }
      anims(ms);
      // A 1 px change each frame, so the compositor always has a fresh frame to capture.
      if (!dmg || !dmg.isConnected) { dmg = document.createElement("div"); dmg.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;pointer-events:none;z-index:2147483647"; document.documentElement.appendChild(dmg); }
      dmg.style.opacity = dmg.style.opacity === "0.01" ? "0.02" : "0.01";
      return new Promise((r) => R.st(() => R.raf(() => r(true)), 0));
    },
    unfreeze() {
      if (!frozen) return;
      const n = now();
      frozen = false;
      for (const [, t] of timers) t.every ? R.si(t.fn, t.every, ...t.a) : R.st(t.fn, Math.max(0, t.at - n), ...t.a);
      timers.clear();
      for (const [, cb] of rafs) R.raf(cb);
      rafs.clear();
      for (const a of document.getAnimations()) if (a.__vt && a.playState === "paused") a.play();
      dmg?.remove();
    },
  };
})();`;

const easeIO = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const r1 = (n) => Math.round(n * 10) / 10;
const center = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const union = (...rs) => {
  const x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y));
  return { x, y, w: Math.max(...rs.map((r) => r.x + r.w)) - x, h: Math.max(...rs.map((r) => r.y + r.h)) - y };
};
const pad = (r, p) => ({ x: r.x - p, y: r.y - p, w: r.w + 2 * p, h: r.h + 2 * p });

/** One recorded clip: frames on the page's manual clock, the pointer per frame, taps and marks. */
class Clip {
  constructor(p, name, dev) {
    Object.assign(this, { p, name, dev, f: 0, ptr: [], taps: [], marks: {}, down: 0, rec: !ONLY || ONLY.includes(name) });
    this.x = dev.w * 0.82;
    this.y = dev.h * 0.8;
    this.dir = mkdtempSync(join(tmpdir(), `pc-rec-${name}-`));
  }
  get t() {
    return this.f / FPS;
  }
  async start(x, y) {
    if (x != null) [this.x, this.y] = [x, y];
    this.url = await this.p.eval("location.href");
    await this.p.eval("__clock.freeze()");
    if (this.dev.device === "browser") await this.mouse("mouseMoved");
    await this.frame();
    console.log(`● ${this.name}`);
  }
  mouse(type) {
    const extra = type === "mouseMoved" ? {} : { button: "left", clickCount: 1 };
    return this.p.send("Input.dispatchMouseEvent", { type, x: this.x, y: this.y, ...extra });
  }
  async frame() {
    await this.p.eval("__clock.tick(1000 / 30)");
    if (this.rec) {
      const s = await this.p.send("Page.captureScreenshot", { format: "jpeg", quality: 92 });
      writeFileSync(join(this.dir, String(this.f).padStart(5, "0") + ".jpg"), Buffer.from(s.data, "base64"));
    }
    this.ptr.push([r1(this.x), r1(this.y), this.down]);
    this.f++;
  }
  async until(t) {
    while (this.f < Math.round(t * FPS)) await this.frame();
  }
  /** Glide the pointer to (x, y) over `dur` s, on a slight arc (desktop: real mouse moves, so hovers show). */
  async move(x, y, dur = 0.45) {
    const [x0, y0] = [this.x, this.y];
    const n = Math.max(1, Math.round(dur * FPS));
    const len = Math.hypot(x - x0, y - y0);
    const [nx, ny] = len ? [-(y - y0) / len, (x - x0) / len] : [0, 0];
    for (let i = 1; i <= n; i++) {
      const k = easeIO(i / n);
      const arc = Math.sin(Math.PI * k) * len * 0.06;
      this.x = x0 + (x - x0) * k + nx * arc;
      this.y = y0 + (y - y0) * k + ny * arc;
      if (this.dev.device === "browser") await this.mouse("mouseMoved");
      await this.frame();
    }
  }
  /** Tap the centre of `r` so the release lands at clip time `t` (the pointer travels there first on desktop). */
  async tapAt(t, r) {
    const c = center(r);
    if (this.dev.device === "browser") {
      const dur = Math.min(0.7, Math.max(0.35, Math.hypot(c.x - this.x, c.y - this.y) / 1300));
      await this.until(t - dur - 0.1);
      await this.move(c.x, c.y, dur);
    } else {
      await this.until(t - 0.1);
      [this.x, this.y] = [c.x, c.y];
      await this.mouse("mouseMoved");
    }
    await this.until(t - 0.1);
    this.down = 1;
    await this.mouse("mousePressed");
    this.taps.push({ f: this.f, x: r1(c.x), y: r1(c.y) });
    await this.frame();
    await this.frame();
    await this.mouse("mouseReleased");
    this.down = 0;
    await this.frame();
  }
  /** Smooth-scroll the page to `y` from clip time `t` over `dur` s; on the phone a finger drags. */
  async scroll(t, y, dur = 0.7) {
    await this.until(t);
    const y0 = await this.p.eval("scrollY");
    const max = await this.p.eval("document.documentElement.scrollHeight - innerHeight");
    y = Math.max(0, Math.min(max, y));
    await this.p.eval(`__clock.glide(${y}, ${dur * 1000})`);
    const n = Math.round(dur * FPS) + 1;
    const phone = this.dev.device === "phone";
    const drag = Math.max(-this.dev.h * 0.45, Math.min(this.dev.h * 0.45, (y - y0) * 0.9));
    const fx = this.dev.w * 0.62, fy = this.dev.h * 0.5 + drag / 2;
    for (let i = 0; i < n; i++) {
      if (phone) {
        this.down = i < n - 1 ? 1 : 0;
        [this.x, this.y] = [fx + Math.sin((i / n) * Math.PI) * 6, fy - drag * easeIO(i / (n - 1))];
      }
      await this.frame();
    }
    this.down = 0;
  }
  /** Run frames until `text` is on the page (the app's own async steps), at most until clip time `by`. */
  async waitText(text, by) {
    while (!(await this.p.has(text))) {
      if (this.t >= by) throw new Error(`${this.name}: "${text}" not there by ${by}s`);
      await this.frame();
    }
    console.log(`  "${text}" at ${this.t.toFixed(2)}s`);
  }
  async type(text, per = 0.07) {
    for (const ch of text) {
      await this.p.send("Input.insertText", { text: ch });
      await this.until(this.t + per);
    }
  }
  /** Box (viewport CSS px) of the first visible element matching `sel` whose text includes `text`. */
  async box(text, sel = "button", nth = 0) {
    const r = await this.p.eval(`(()=>{const t=${JSON.stringify(text)};const els=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&((e.innerText||e.textContent||'')+' '+(e.getAttribute('aria-label')||'')).trim().replace(/\\s+/g,' ').includes(t)});const e=els[${nth}];if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()`);
    if (!r) throw new Error(`${this.name}: not found: ${text}`);
    return r;
  }
  async rect(text, sel = "*", mode = "") {
    const r = await this.p.rect(text, sel, mode);
    if (!r) throw new Error(`${this.name}: no rect: ${text}`);
    return r;
  }
  mark(name, r) {
    this.marks[name] = { f: this.f, x: r1(r.x), y: r1(r.y), w: r1(r.w), h: r1(r.h) };
  }
  async end(t) {
    await this.until(t);
    await this.p.eval("__clock.unfreeze()");
    if (!this.rec) return rmSync(this.dir, { recursive: true, force: true });
    const file = OUT + this.name + ".mp4";
    execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-framerate", String(FPS), "-i", join(this.dir, "%05d.jpg"),
      "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2:out_color_matrix=bt709:out_range=tv,format=yuv420p",
      "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-g", "15", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
      "-movflags", "+faststart", file]);
    rmSync(this.dir, { recursive: true, force: true });
    const host = this.url.replace(/^https?:\/\//, "");
    clips[this.name] = { device: this.dev.device, w: this.dev.w, h: this.dev.h, dsf: this.dev.dsf, frames: this.f, url: host.length > 46 ? host.slice(0, 45) + "…" : host, marks: this.marks, taps: this.taps, pointer: this.ptr };
    writeFileSync(OUT + "clips.json", JSON.stringify(clips));
    console.log(`  ${file} (${this.f} frames)`);
  }
}

const clips = existsSync(OUT + "clips.json") ? JSON.parse(readFileSync(OUT + "clips.json", "utf8")) : {};
const old = JSON.parse(readFileSync(FACTS, "utf8"));
const facts = { ...old };
const set = (k, v) => v !== undefined && v !== null && !(typeof v === "number" && Number.isNaN(v)) && (facts[k] = v);
const text = (p) => p.eval("document.body.innerText");
const at = (p, w) => p.viewport(w.w, w.h, w.dsf, w.mobile);

/** Open `url` and wait for `text`; the live site sometimes stalls on a cold load, so reload up to twice. */
const load = async (p, url, text, settle = 3000) => {
  for (let i = 0; ; i++) {
    await p.goto(url, settle);
    try {
      return await p.waitFor(text, 15000);
    } catch (e) {
      if (i === 2) throw e;
      console.log(`  reload (${text}): ${url}`);
    }
  }
};

const p = await launch();
try {
  await p.send("Page.enable");
  await p.send("Page.addScriptToEvaluateOnNewDocument", { source: CLOCK });
  await p.send("Page.addScriptToEvaluateOnNewDocument", { source: SCRUB });
  await at(p, DESKTOP);

  // ---------------------------------------------------------------- Price (scene 0–2.5 s): pick the match; (2.5–12) voucher, ₦3,000, worst case
  await load(p, SITE + "/new?demo=1", "Show ", 4500);
  await p.clickText("more", "button");
  // A fixture row reads "18:30 Man City 62% Chelsea 18% Draw 21%": find it by both team names.
  const findRow = `[...document.querySelectorAll('button')].find(e=>{const t=e.innerText.replace(/\\s+/g,' ');return t.includes(${JSON.stringify(HOME)})&&t.includes(${JSON.stringify(AWAY)})&&/\\d%/.test(t)})`;
  // The first click can land before the page hydrates and do nothing: keep opening the full list until the row shows.
  const more = `[...document.querySelectorAll('button')].find(e=>/more matches/.test(e.innerText))?.click()`;
  for (let i = 0; i < 40 && !(await p.eval(`!!${findRow}`)); i++) {
    await p.eval(more);
    await sleep(400);
  }
  if (!(await p.eval(`!!${findRow}`))) throw new Error(`no ${HOME} v ${AWAY} row in: ${await p.eval("[...document.querySelectorAll('button')].map(b=>b.innerText.replace(/\\s+/g,' ')).join(' | ')")}`);
  await p.eval(`(()=>{const b=${findRow};window.scrollTo(0,scrollY+b.getBoundingClientRect().top-210)})()`);
  await sleep(800);
  let c = new Clip(p, "pick", DESKTOP);
  await c.start(930, 610);
  const rowText = await p.eval(`${findRow}.innerText.replace(/\\s+/g,' ').trim()`);
  const row = await c.box(rowText);
  await c.tapAt(0.6, row);
  await c.until(0.75);
  const chip = await c.box(OUTCOME);
  await c.tapAt(1.3, chip);
  c.mark("pick", union(chip, row));
  set("chips", await p.eval("[...document.querySelectorAll('button')].map(b=>b.innerText.replace(/\\s+/g,' ')).filter(t=>/cover ₦/.test(t))"));
  await c.move(1010, 640, 0.5);
  await c.end(2.5);

  // On desktop "Next" sits under the whole match list: the film cuts to step 2 (scene 2.5 s on, times below are from the cut).
  await p.clickText("Next", "button");
  await p.waitFor("Your worst case");
  await p.fillLabel("Most orders", "100"); // the film's promo: 100 orders (the app's default is 25)
  await sleep(1800);
  c = new Clip(p, "builder", DESKTOP);
  await c.start(1010, 600);
  let v = await c.box("Voucher for the next visit");
  await c.scroll(0.2, (await p.eval("scrollY")) + v.y + v.h - 640, 0.7);
  v = await c.box("Voucher for the next visit");
  await c.tapAt(1.5, v);
  c.mark("voucher", pad(v, 4));
  const min = await c.box("₦3,000");
  await c.tapAt(3.1, min);
  c.mark("min", pad(union(min, await c.rect("Orders from ₦… qualify", "label")), 6));
  const worst0 = await c.rect("THE MOST YOU CAN LOSE", "*", "card");
  await c.scroll(4.9, (await p.eval("scrollY")) + worst0.y - (DESKTOP.h - worst0.h) / 2 + 20, 0.8);
  const worst = await c.rect("THE MOST YOU CAN LOSE", "*", "card");
  await c.move(worst.x + worst.w - 70, worst.y + worst.h * 0.3, 0.6);
  c.mark("worst", worst);
  await c.end(9.5);

  await p.fill("Mama", "Mama Tee’s, Yaba");
  const t1 = await text(p);
  set("worstCaseNgn", 500000);
  set("coverNgn", Number((t1.match(/THE MOST YOU CAN LOSE\s*₦([\d,]+)/i) ?? [])[1]?.replace(/,/g, "")));
  Object.assign(facts, { match: `${HOME} v ${AWAY}`, home: HOME, away: AWAY, team: TEAM, outcome: OUTCOME });
  await p.clickText("Start the demo");
  for (let i = 0; i < 40 && !(await p.eval("location.pathname.startsWith('/shop/')")); i++) await sleep(500);
  await sleep(2500);
  set("promoUrl", await p.eval("location.href"));
  const promoId = facts.promoUrl.split("/shop/")[1].split(/[/?#]/)[0];

  // ---------------------------------------------------------------- Cover (0–8): exact price, approve, covered
  await p.scrollTo(0);
  await sleep(600);
  c = new Clip(p, "cover", DESKTOP);
  await c.start(860, 640);
  await c.tapAt(0.5, await c.box("Buy cover"));
  await c.until(0.95);
  c.mark("sheet", await p.eval("(()=>{const r=document.querySelector('[role=dialog]').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()"));
  set("payoutNgn", Number(((await text(p)).match(/Covers up to\s*₦([\d,]+)/) ?? [])[1]?.replace(/,/g, "")));
  await c.tapAt(1.2, await c.box("Get the exact price"));
  await c.waitText("You pay now", 8); // a real Jupiter quote: a deadline, not a target
  c.mark("price", await c.rect("You pay now", "*", "card"));
  const t2 = await text(p);
  set("usd", t2.match(/\$[\d.]+/)?.[0]);
  const ap = await c.box("Approve $");
  c.mark("dialog", union(await c.rect("You pay now", "*", "card"), ap));
  await c.tapAt(3.2, ap);
  await c.waitText("Your promo is covered", 7.6);
  c.mark("covered", await c.rect("Your promo is covered", "*", "card"));
  await c.move(1040, 600, 0.6);
  await c.end(8);
  await p.clickText("Next: give customers", "button");
  await sleep(2500);

  // Receipt and its check link (off camera, as capture.mjs)
  await p.scrollTo(0);
  await p.clickText("Create the receipt", "button");
  await sleep(4000);
  await p.eval("window.__copied=null;navigator.clipboard.writeText=async(t)=>{window.__copied=t}");
  await p.clickText("Copy link", "button");
  set("checkUrl", await p.eval("window.__copied"));

  // ---------------------------------------------------------------- Check (0–10): the poster, then the customer's check page
  await at(p, PHONE);
  await load(p, `${SITE}/shop/${promoId}/poster`, "This promo is covered", 4000);
  set("poster", await text(p));
  c = new Clip(p, "poster", PHONE);
  await c.start();
  const pc = await c.rect("This promo is covered", "*");
  await c.scroll(0.9, (await p.eval("scrollY")) + pc.y - 330, 1.1);
  const scan = await c.rect("Scan to check", "*");
  const qr = await p.eval(`(()=>{const q=[...document.querySelectorAll('svg,canvas,img')].map(e=>e.getBoundingClientRect()).filter(r=>r.width>90&&Math.abs(r.width-r.height)<4&&r.top<innerHeight&&r.bottom>0).sort((a,b)=>b.width-a.width)[0];return q?{x:q.x,y:q.y,w:q.width,h:q.height}:null})()`);
  c.mark("covered", pad(union(await c.rect("This promo is covered", "*"), scan, ...(qr ? [qr] : [])), 10));
  await c.end(10);

  // Re-recording the check without the cover keeps the film's own receipt, so its numbers match the other clips.
  const checkUrl = process.env.CHECK_URL ?? (ONLY && !ONLY.includes("cover") ? old.checkUrl : facts.checkUrl);
  if (!checkUrl) throw new Error("no check url");
  facts.checkUrl = checkUrl;
  // A real receipt (/p/<signature>) says "This promo is covered"; a demo one says "Demo receipt" and never covered.
  const headline = checkUrl.includes("/p/demo") ? "Demo receipt" : "This promo is covered";
  await load(p, checkUrl, headline, 4500);
  c = new Clip(p, "check", PHONE);
  await c.start();
  c.mark("covered", await c.rect(headline, "header").catch(() => c.rect(headline, "h1")));
  const promoCard = await c.rect("THE PROMO", "*", "card");
  await c.scroll(2.7, (await p.eval("scrollY")) + promoCard.y - 70, 0.8);
  c.mark("promo", await c.rect("THE PROMO", "*", "card"));
  await c.end(6);

  // ---------------------------------------------------------------- Tickets (0–4.5): log orders; (7–16) Amaka's ticket
  await at(p, DESKTOP);
  await load(p, `${SITE}/shop/${promoId}`, "ORDERS IN THE PROMO");
  await p.scrollToText("ORDERS IN THE PROMO", 100);
  await p.fillLabel("Customer name or phone", "Amaka");
  await p.fillLabel("Order ₦", "5000");
  await p.clickText("Add order", "button");
  await sleep(900);
  await p.scrollToText("ORDERS IN THE PROMO", 24);
  // The send arrow opens WhatsApp; keep the tap on the page.
  await p.eval("document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^=\"https://wa.me\"]');if(a)e.preventDefault()},true)");
  const inputBox = (label) => p.eval(`(()=>{const l=[...document.querySelectorAll('label')].find(e=>e.innerText.includes(${JSON.stringify(label)}));const i=l.querySelector('input')||l.nextElementSibling?.querySelector?.('input')||l.nextElementSibling;const r=i.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()`);
  c = new Clip(p, "orders", DESKTOP);
  await c.start(980, 560);
  c.mark("form", await c.rect("ORDERS IN THE PROMO", "*", "card"));
  await c.tapAt(0.45, await inputBox("Customer name or phone"));
  await c.type("Tunde", 0.07);
  await c.tapAt(1.25, await inputBox("Order ₦"));
  await c.type("1500", 0.07);
  await c.tapAt(2.0, await c.box("Add order"));
  await c.waitText("doesn’t qualify", 2.8);
  c.mark("list", await c.rect("doesn’t qualify", "*", "card"));
  await c.tapAt(4.1, await c.box("Send ticket to Amaka", "a"));
  await c.end(4.5);
  const hrefs = () => p.eval("[...document.querySelectorAll('a[href^=\"https://wa.me\"]')].map(a=>({label:a.getAttribute('aria-label'),href:a.href}))");
  const msgBefore = decodeURIComponent((await hrefs()).find((l) => l.label.includes("Amaka")).href.split("text=")[1]);
  set("ticketMessageBefore", msgBefore);
  const tokenBefore = msgBefore.match(/\/t\/([\w-]+)/)[1];

  await at(p, PHONE);
  await load(p, `${SITE}/t/${tokenBefore}`, "Ticket #1 of 100");
  c = new Clip(p, "ticket", PHONE);
  await c.start();
  c.mark("ticket", pad(union(await c.rect("Ticket #1 of 100", "*"), await c.rect("You’re in", "h1")), 12));
  await c.scroll(4.6, 380, 0.9);
  await c.end(9);

  // ---------------------------------------------------------------- Full time (0–2.5): the result; (2.5–5.5) won; (5.5–9) redeem; (9–12) the sums
  await at(p, DESKTOP);
  await load(p, `${SITE}/shop/${promoId}`, "Fill the promo");
  await p.scrollTo(0);
  await p.clickText("Fill the promo", "button");
  await sleep(1500);
  const ft = await p.rect(`Full time: ${OUTCOME}`, "button");
  await p.scrollTo((await p.eval("scrollY")) + ft.y - 420);
  await sleep(600);
  c = new Clip(p, "fulltime", DESKTOP);
  await c.start(900, 640);
  await c.tapAt(0.45, await c.box(`Full time: ${OUTCOME}`));
  await c.waitText("Your cover pays", 1.2);
  const res = await c.rect("Your cover pays", "*", "card");
  await c.scroll(0.6, (await p.eval("scrollY")) + res.y - (DESKTOP.h - res.h) / 2, 0.6);
  await c.move(1010, 560, 0.4);
  c.mark("result", await c.rect("Your cover pays", "*", "card"));
  await c.end(2.5);
  set("resultText", (await text(p)).split("Start over")[1]?.slice(0, 900)); // the "Demo controls" heading is scrubbed
  // The film quotes what the dashboard shows: the cover actually bought, fees included, not the builder's estimate.
  const ngn = (label) => Number((facts.resultText.match(new RegExp(`${label}\\s*₦([\\d,]+)`)) ?? [])[1]?.replace(/,/g, ""));
  set("coverNgn", ngn("Cover cost"));
  set("payoutNgn", ngn("Payout"));
  set("payoutUsd", facts.resultText.match(/Your cover pays (\$[\d.,]+)/)?.[1]);
  const msgAfter = decodeURIComponent((await hrefs()).find((l) => l.label.includes("Amaka")).href.split("text=")[1]);
  set("ticketMessageAfter", msgAfter);
  const tokenAfter = msgAfter.match(/\/t\/([\w-]+)/)[1];
  const b64 = (s) => JSON.parse(Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString());
  const tk = b64(tokenAfter);
  set("ticketFields", { n: tk.n, of: tk.of, g: tk.g, y: tk.y, d: tk.d, dm: tk.dm });
  set("tokenBefore", b64(tokenBefore).n);

  await at(p, PHONE);
  await load(p, `${SITE}/t/${tokenAfter}`, "You won a voucher");
  c = new Clip(p, "won", PHONE);
  await c.start();
  c.mark("won", await c.rect("You won a voucher", "header").catch(() => c.rect("You won a voucher", "h1")));
  await c.end(3);

  await load(p, `${SITE}/shop/${promoId}/redeem/${tk.c}`, "Mark voucher as used");
  c = new Clip(p, "redeem", PHONE);
  await c.start();
  const mk = await c.box("Mark voucher as used");
  c.mark("before", pad(union(await c.rect("Amaka", "p"), mk), 14));
  await c.tapAt(1.2, mk);
  await c.waitText("Already redeemed", 2);
  c.mark("used", pad(union(await c.rect("Amaka", "p"), await c.rect("Already redeemed", "*", "card")), 14));
  await c.end(3.5);

  await at(p, DESKTOP);
  await load(p, `${SITE}/shop/${promoId}`, "WHAT THE PROMO COST");
  await p.scrollToText("Your cover pays", 160);
  c = new Clip(p, "result", DESKTOP);
  await c.start(1000, 600);
  const cost = await c.rect("WHAT THE PROMO COST", "*", "card");
  await c.scroll(0.3, (await p.eval("scrollY")) + cost.y - (DESKTOP.h - cost.h) / 2, 0.8);
  c.mark("cost", await c.rect("WHAT THE PROMO COST", "*", "card"));
  await c.end(3);

  writeFileSync(OUT + "clips.json", JSON.stringify(clips));
  const moved = ["coverNgn", "payoutNgn", "usd", "payoutUsd"].filter((k) => old[k] !== facts[k]);
  for (const k of moved) console.log(`facts.${k}: ${JSON.stringify(old[k])} -> ${JSON.stringify(facts[k])}`);
  // A partial run must not move the numbers under clips it didn't re-shoot.
  if (ONLY && moved.length) console.log("Live prices moved since the last full run: facts.json left as it was. Run without CLIPS= so every clip shows the same price.");
  else writeFileSync(FACTS, JSON.stringify(facts, null, 2));
  console.log("done");
} finally {
  p.close();
}
