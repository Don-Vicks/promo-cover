// Captures the real app screens for the film from the live site, in demo mode only.
//   node scripts/capture.mjs            -> public/shots/*.png + public/shots/facts.json
// Drives the installed Google Chrome over the DevTools Protocol (no packages). One Chrome session, because the
// demo promo lives in the page's localStorage. It never connects a wallet, signs anything or spends money.
import { mkdirSync, writeFileSync } from "node:fs";
import { launch, sleep } from "./cdp.mjs";

const SITE = process.env.SITE ?? "https://keepercover.vercel.app";
// The film's match: an underdog result, so the cover is clearly cheaper than the worst case (cover chips on /new show "cover ₦…k").
const HOME = process.env.HOME_TEAM ?? "Man City";
const AWAY = process.env.AWAY_TEAM ?? "Chelsea";
const TEAM = process.env.TEAM ?? AWAY;
const OUTCOME = `${TEAM} win`;
const OUT = new URL("../public/shots/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const rects = {};
// shot(p, name, [[key, text, selector, mode], ...]): screenshot plus the boxes (CSS px) of the things the film will ring.
const shot = async (p, name, q = []) => {
  await p.shot(OUT + name + ".png");
  const vp = await p.eval("({w:innerWidth,h:innerHeight})");
  rects[name] = { vp };
  for (const [key, text, sel, mode] of q) rects[name][key] = await p.rect(text, sel, mode);
};
const desktop = (p) => p.viewport(1440, 900, 2, false);
const phone = (p) => p.viewport(390, 844, 3, true);
const facts = {};
// A tall viewport so one image holds a whole page, for slow pans in the film.
const tall = async (p, name, h = 1700, q = []) => {
  await p.viewport(1440, h, 2, false);
  await p.scrollTo(0);
  await sleep(700);
  await shot(p, name, q);
  await desktop(p);
  await sleep(500);
};

const p = await launch();
try {
  await desktop(p);

  // 1. Landing --------------------------------------------------------------
  await p.goto(SITE + "/", 4000);
  await shot(p, "landing-hero", [["headline", "Big brands insure", "h1"]]);
  await p.scrollToText("The story", 90);
  await shot(p, "landing-stories");
  await p.scrollToText("TODAY’S LIVE EXAMPLE", 90);
  await shot(p, "landing-example");
  await p.scrollToText("WHAT “COVER” MEANS", 60);
  await shot(p, "landing-cover-means-1");
  await p.scrollToText("If Barcelona win", 60).catch(() => {});
  await shot(p, "landing-cover-means-2");

  // 2. Builder --------------------------------------------------------------
  await p.goto(SITE + "/new?demo=1", 4000);
  await p.clickText("more", "button");
  await p.clickText(`${HOME} ${AWAY}`, "button");
  await p.clickText(OUTCOME, "button");
  await shot(p, "builder-1-picked", [["outcome", OUTCOME, "button"], ["match", `${HOME} ${AWAY}`, "button"]]);
  facts.chips = await p.eval("[...document.querySelectorAll('button')].map(b=>b.innerText.replace(/\\s+/g,' ')).filter(t=>/cover ₦/.test(t))");
  await p.clickText("Next", "button");
  await p.waitFor("Your worst case");
  await p.fillLabel("Most orders", "100"); // the film's promo: 100 orders (the app's default is 25)
  await p.scrollTo(0);
  await p.fill("Mama", "Mama Tee’s, Yaba");
  await p.scrollTo(0);
  await shot(p, "builder-2-top", [["freeMeal", "Free meal", "button"], ["freeDrink", "Free drink", "button"], ["twentyOff", "20% off", "button"]]);
  await p.clickText("Free meal");
  await p.clickText("₦3,000", "button");
  await p.scrollToText("Orders from ₦", 120);
  await shot(p, "builder-2-minimum", [["min3000", "₦3,000", "button"], ["min2000", "₦2,000", "button"], ["minInput", "Orders from", "label"]]);
  await p.clickText("Voucher for the next visit");
  await p.scrollToText("Pay winners", 120);
  await shot(p, "builder-2-voucher", [["voucher", "Voucher for the next visit", "button"], ["cash", "Cash back", "button"]]);
  await p.scrollToText("THE MOST YOU CAN LOSE", 80);
  await shot(p, "builder-2-worst", [["worst", "THE MOST YOU CAN LOSE", "*", "card"], ["without", "WITHOUT COVER", "*", "card"], ["pays", "PAYS FOR ITSELF", "*", "card"]]);
  await tall(p, "builder-2-full", 1800, [["freeMeal", "Free meal", "button"], ["freeDrink", "Free drink", "button"], ["twentyOff", "20% off", "button"], ["min3000", "₦3,000", "button"], ["voucher", "Voucher for the next visit", "button"], ["worst", "THE MOST YOU CAN LOSE", "*", "card"], ["shop", "Shop name", "label"], ["match", `Free if ${TEAM} win`, "*", "card"]]);
  const txt = await p.eval("document.body.innerText");
  facts.worstCaseNgn = 500000;
  facts.coverNgn = Number((txt.match(/THE MOST YOU CAN LOSE\s*₦([\d,]+)/i) ?? [])[1]?.replace(/,/g, ""));
  facts.match = `${HOME} v ${AWAY}`;
  facts.home = HOME;
  facts.away = AWAY;
  facts.team = TEAM;
  facts.outcome = OUTCOME;
  console.log("facts so far", facts);
  await p.clickText("Start the demo");
  for (let i = 0; i < 40 && !(await p.eval("location.pathname.startsWith('/shop/')")); i++) await sleep(500);
  await sleep(2500);
  facts.promoUrl = await p.eval("location.href");
  const promoId = facts.promoUrl.split("/shop/")[1].split(/[/?#]/)[0];

  // 3. Cover it ---------------------------------------------------------------
  await p.scrollTo(0);
  await shot(p, "promo-1-start", [["badge", "Demo · no money moves", "*"], ["buy", "Buy cover", "button"], ["strip", "Step 1 of 5", "*", "card"], ["headline", `Free if ${TEAM} win`, "h1"], ["bar", "Not covered yet", "*"]]);
  await p.clickText("Buy cover", "button");
  await sleep(2500);
  await shot(p, "cover-1-dialog", [["dialog", "Estimated cost", "*", "card"], ["est", "Estimated cost", "*"], ["upto", "Covers up to", "*"]]);
  facts.payoutNgn = Number(((await p.eval("document.body.innerText")).match(/Covers up to\s*₦([\d,]+)/) ?? [])[1]?.replace(/,/g, ""));
  await p.clickText("Get the exact price", "button");
  await sleep(3500);
  await shot(p, "cover-2-exact", [["pay", "You pay now", "*", "card"], ["win", "to your wallet", "*", "card"], ["not", "no refunds to pay", "*", "card"], ["approve", "Approve $", "button"]]);
  facts.usd = (await p.eval("document.body.innerText")).match(/\$[\d.]+/)?.[0];
  facts.payoutUsd = (await p.eval("document.body.innerText")).match(/\$[\d.]+\s*to your wallet/)?.[0];
  await p.clickText("Approve $", "button");
  await sleep(4000);
  await shot(p, "cover-3-covered", [["ok", "Your promo is covered", "*", "card"]]);
  await p.clickText("Next: give customers", "button");
  await sleep(2500);

  // 4. Receipt, poster ---------------------------------------------------------
  await p.scrollTo(0);
  await shot(p, "receipt-1-before");
  await p.clickText("Create the receipt", "button");
  await sleep(4000);
  await p.eval("window.__copied=null;navigator.clipboard.writeText=async(t)=>{window.__copied=t}");
  await p.scrollToText("RECEIPT FOR CUSTOMERS", 60);
  await shot(p, "receipt-2-qr", [["qr", "Customers scan this", "*", "card"]]);
  await p.scrollTo(0);
  await shot(p, "promo-2-receipt-done");
  await tall(p, "receipt-full", 1500, [["badge", "Demo · no money moves", "*"], ["strip", "Step 3 of 5", "*", "card"], ["qr", "Customers scan this", "*", "card"]]);
  await p.clickText("Copy link", "button");
  facts.checkUrl = await p.eval("window.__copied");
  console.log("check url", facts.checkUrl);
  await p.goto(`${SITE}/shop/${promoId}/poster`, 4000);
  await shot(p, "poster", [["terms", "One per customer", "*", "card"], ["oneper", "One per customer", "*"], ["minchip", "Orders from ₦3,000", "*"]]);
  facts.poster = await p.eval("document.body.innerText");

  // 5. Orders -----------------------------------------------------------------------
  await p.goto(`${SITE}/shop/${promoId}`, 3500);
  await p.scrollToText("ORDERS IN THE PROMO", 100);
  await shot(p, "orders-0-empty");
  const addOrder = async (name, amount) => {
    await p.fillLabel("Customer name or phone", name);
    await p.fillLabel("Order ₦", String(amount));
    await p.clickText("Add order", "button");
    await sleep(800);
  };
  await addOrder("Amaka", 5000);
  await p.scrollToText("ORDERS IN THE PROMO", 100);
  await shot(p, "orders-1-amaka");
  await addOrder("Tunde", 1500);
  await p.scrollToText("ORDERS IN THE PROMO", 100);
  await shot(p, "orders-2-tunde", [["tunde", "Tunde", "li"], ["amaka", "Amaka", "li"], ["under", "doesn’t qualify", "*"], ["send", "Send ticket to Amaka", "a"]]);
  await tall(p, "orders-full", 1500, [["badge", "Demo · no money moves", "*"], ["strip", "Step 3 of 5", "*", "card"], ["tunde", "Tunde", "li"], ["amaka", "Amaka", "li"], ["under", "doesn’t qualify", "*"], ["send", "Send ticket to Amaka", "a"], ["controls", "Demo controls", "*", "card"]]);
  await p.scrollToText("Send ticket", 200).catch(() => {});
  await shot(p, "orders-3-list");
  const hrefs = async () => p.eval("[...document.querySelectorAll('a[href^=\"https://wa.me\"]')].map(a=>({label:a.getAttribute('aria-label'),href:a.href}))");
  let links = await hrefs();
  const amaka = links.find((l) => l.label.includes("Amaka"));
  const msgBefore = decodeURIComponent(amaka.href.split("text=")[1]);
  facts.ticketMessageBefore = msgBefore;
  const tokenBefore = msgBefore.match(/\/t\/([\w-]+)/)[1];

  // 6. Customer ticket, before (phone) -------------------------------------------------
  await phone(p);
  await p.goto(`${SITE}/t/${tokenBefore}`, 3500);
  await shot(p, "ticket-1-before", [["title", "You’re in", "h1"], ["badge", "Ticket #1 of 100", "*"], ["band", "You’re in", "header"]]);
  await p.scrollTo(400);
  await shot(p, "ticket-1-before-qr");

  // 7. Public check page (phone) ------------------------------------------------------------
  if (facts.checkUrl) {
    await p.goto(facts.checkUrl, 4000);
    await shot(p, "check-page", [["title", "This promo is covered", "h1"], ["band", "This promo is covered", "header"], ["demo", "Demo · no money moves", "*"]]);
    await p.scrollTo(500);
    await shot(p, "check-page-2");
  }

  // 8. Full time (desktop) ---------------------------------------------------------------------
  await desktop(p);
  await p.goto(`${SITE}/shop/${promoId}`, 3500);
  await p.scrollTo(0);
  await p.clickText("Fill the promo", "button");
  await sleep(1500);
  await p.clickText(`Full time: ${OUTCOME}`, "button");
  await sleep(2500);
  await p.scrollTo(0);
  facts.resultText = (await p.eval("document.body.innerText")).split("Demo controls")[1]?.slice(0, 900);
  await shot(p, "result-1-top");
  await tall(p, "result-full", 1900, [["badge", "Demo · no money moves", "*"], ["pays", "Your cover pays", "*", "card"], ["cost", "WHAT THE PROMO COST", "*", "card"], ["strip", "Step 5 of 5", "*", "card"], ["vouchers", "VOUCHERS DUE", "*", "card"]]);
  await p.scrollToText("Demo controls", 40);
  await shot(p, "result-2-controls");
  await p.scrollToText("ORDERS IN THE PROMO", 100).catch(() => {});
  await shot(p, "orders-4-after");
  links = await hrefs();
  const amaka2 = links.find((l) => l.label.includes("Amaka"));
  const msgAfter = decodeURIComponent(amaka2.href.split("text=")[1]);
  facts.ticketMessageAfter = msgAfter;
  const tokenAfter = msgAfter.match(/\/t\/([\w-]+)/)[1];
  const tk = JSON.parse(Buffer.from(tokenAfter.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString());
  facts.ticketFields = { n: tk.n, of: tk.of, g: tk.g, y: tk.y, d: tk.d, dm: tk.dm };
  const tkb = JSON.parse(Buffer.from(tokenBefore.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString());
  const orderId = tk.c;

  // 9. Ticket, after (phone) -----------------------------------------------------------------------------
  await phone(p);
  await p.goto(`${SITE}/t/${tokenAfter}`, 3500);
  await shot(p, "ticket-2-won", [["title", "You won a voucher", "h1"], ["band", "You won a voucher", "header"]]);
  await p.scrollTo(420);
  await shot(p, "ticket-2-won-qr");

  // 10. Redeem (the shop's own phone: same browser) --------------------------------------------------------
  await p.goto(`${SITE}/shop/${promoId}/redeem/${orderId}`, 3500);
  await shot(p, "redeem-1-before", [["mark", "Mark voucher as used", "button"], ["who", "Amaka", "*", "card"]]);
  await p.clickText("Mark voucher as used", "button");
  await sleep(1000);
  await p.goto(`${SITE}/shop/${promoId}/redeem/${orderId}`, 3500);
  await shot(p, "redeem-2-already", [["already", "Already redeemed", "*", "card"]]);

  // 11. Result screen again (desktop) for the net-cost card ----------------------------------------------------
  await desktop(p);
  await p.goto(`${SITE}/shop/${promoId}`, 3500);
  await p.scrollToText("Result", 100).catch(() => {});
  await shot(p, "result-3");
  facts.tokenBefore = tkb.n;
  facts.rects = rects;
  writeFileSync(OUT + "facts.json", JSON.stringify(facts, null, 2));
  console.log("done");
} finally {
  p.close();
}
