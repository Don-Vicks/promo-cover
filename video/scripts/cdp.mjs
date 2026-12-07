// Minimal Chrome DevTools Protocol driver: Node's built-in fetch/WebSocket, installed Google Chrome, no packages.
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch(port = 9300 + Math.floor(Math.random() * 600), extraArgs = []) {
  const dir = mkdtempSync(join(tmpdir(), "pc-chrome-"));
  const proc = spawn(CHROME, [`--headless=new`, `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "--force-color-profile=srgb", ...extraArgs, "about:blank"], { stdio: "ignore", detached: true });
  for (let i = 0; i < 60; i++) {
    try {
      const t = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = t.find((x) => x.type === "page");
      if (page) return new Page(proc, page.webSocketDebuggerUrl);
    } catch {}
    await sleep(250);
  }
  proc.kill();
  throw new Error("Chrome did not start");
}

class Page {
  constructor(proc, ws) {
    this.proc = proc;
    this.id = 0;
    this.waiting = new Map();
    this.listeners = new Map();
    this.ws = new WebSocket(ws);
    this.ready = new Promise((r) => (this.ws.onopen = r));
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.waiting.has(m.id)) {
        const { res, rej } = this.waiting.get(m.id);
        this.waiting.delete(m.id);
        m.error ? rej(new Error(m.error.message)) : res(m.result);
      } else if (m.method) for (const fn of this.listeners.get(m.method) ?? []) fn(m.params);
    };
  }
  // Subscribe to a CDP event (e.g. "Page.screencastFrame"); returns an unsubscribe function.
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set());
    this.listeners.get(method).add(fn);
    return () => this.listeners.get(method).delete(fn);
  }
  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((res, rej) => this.waiting.set(id, { res, rej }));
  }
  async viewport(w, h, dsf, mobile = false) {
    await this.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dsf, mobile });
    await this.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
  }
  async goto(url, settle = 2500) {
    await this.send("Page.navigate", { url });
    await sleep(settle);
  }
  async eval(expr) {
    const r = await this.send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + " " + (r.exceptionDetails.exception?.description ?? ""));
    return r.result.value;
  }
  // Click the first visible element whose text matches (button, a, label, [role], div) – tag filter optional.
  async clickText(text, sel = "button,a,label,[role=button],[role=radio],[role=tab],summary", nth = 0, ms = 10000) {
    const code = `(()=>{const t=${JSON.stringify(text)};const els=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&(e.innerText||e.textContent||'').trim().replace(/\\s+/g,' ').includes(t)});const e=els[${nth}];if(!e)return false;e.scrollIntoView({block:'center'});e.click();return true})()`;
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      if (await this.eval(code)) { await sleep(700); return; }
      await sleep(400);
    }
    throw new Error("clickText: not found: " + text);
  }
  async has(text) {
    return this.eval(`(document.body?.innerText ?? "").includes(${JSON.stringify(text)})`);
  }
  async waitFor(text, ms = 15000) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      if (await this.has(text)) return true;
      await sleep(300);
    }
    throw new Error("timeout waiting for: " + text);
  }
  async scrollTo(y) {
    await this.eval(`window.scrollTo(0,${y})`);
    await sleep(500);
  }
  async scrollToText(text, offset = 80) {
    await this.eval(`(()=>{const t=${JSON.stringify(text)};const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(n.textContent.toLowerCase().includes(t.toLowerCase())&&n.parentElement.getBoundingClientRect().height>0){const r=n.parentElement.getBoundingClientRect();window.scrollTo(0,window.scrollY+r.top-${offset});return true}}return false})()`);
    await sleep(600);
  }
  async shot(file, { full = false } = {}) {
    let params = { format: "png", captureBeyondViewport: full };
    const r = await this.send("Page.captureScreenshot", params);
    writeFileSync(file, Buffer.from(r.data, "base64"));
    console.log("shot", file);
  }
  close() {
    try { this.ws.close(); } catch {}
    try { process.kill(-this.proc.pid); } catch { this.proc.kill(); }
  }
}

// Set a React-controlled input's value (placeholder match).
Page.prototype.fill = async function (placeholder, value) {
  const ok = await this.eval(`(()=>{const i=[...document.querySelectorAll('input')].find(e=>e.placeholder&&e.placeholder.includes(${JSON.stringify(placeholder)}));if(!i)return false;const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(i,${JSON.stringify(value)});i.dispatchEvent(new Event('input',{bubbles:true}));return true})()`);
  if (!ok) throw new Error("fill: not found " + placeholder);
  await sleep(500);
};

// Fill an input found inside (or right after) a label whose text includes `label`.
Page.prototype.fillLabel = async function (label, value) {
  const ok = await this.eval(`(()=>{const l=[...document.querySelectorAll('label')].find(e=>e.innerText.includes(${JSON.stringify(label)}));if(!l)return false;const i=l.querySelector('input')||l.nextElementSibling?.querySelector?.('input')||l.nextElementSibling;if(!i)return false;const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(i,${JSON.stringify(value)});i.dispatchEvent(new Event('input',{bubbles:true}));return true})()`);
  if (!ok) throw new Error("fillLabel: not found " + label);
  await sleep(500);
};

// Bounding box (CSS px, viewport coordinates) of the smallest element matching `sel` whose text includes `text`.
// mode "card": climb to the nearest ancestor that looks like a card (rounded corners, opaque background).
Page.prototype.rect = async function (text, sel = "*", mode = "") {
  return this.eval(`(()=>{const t=${JSON.stringify(text)}.toLowerCase();let best=null,ba=1e12;
for(const e of document.querySelectorAll(${JSON.stringify(sel)})){const r=e.getBoundingClientRect();if(r.width<=0||r.height<=0)continue;
const tx=((e.innerText||e.getAttribute('aria-label')||'')+'').replace(/\\s+/g,' ').toLowerCase();if(!tx.includes(t))continue;const a=r.width*r.height;if(a<ba){ba=a;best=e}}
if(!best)return null;let el=best;
if(${JSON.stringify(mode)}==='card'){let n=best;while(n&&n!==document.body){const cs=getComputedStyle(n);const br=parseFloat(cs.borderTopLeftRadius)||0;const bg=cs.backgroundColor;const op=!/rgba\\(0, 0, 0, 0\\)|transparent/.test(bg);const bi=cs.backgroundImage!=='none';if(br>=14&&(op||bi)){el=n;break}n=n.parentElement}}
const r=el.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}})()`);
};
