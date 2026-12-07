import facts from "../public/shots/facts.json";

/**
 * The demo film's voice-over (docs/pitch-script.md), one idea per caption. Seconds on the whole film.
 * `*word*` marks the words that light up. `{team}`, `{cover}`, `{payout}`, `{worst}`, `{usd}` and `{match}` are
 * filled from public/shots/facts.json (the live demo capture), so captions, graphics and screens show the same
 * numbers. scripts/srt.mjs and scripts/vo-script.mjs read the captions from here (filling them with
 * scripts/fill.mjs), so keep each caption on one line in the form: { beat: "x", from: 0, to: 1, text: "..." }.
 */
export const BEATS = {
  hook: [0, 8],
  brands: [8, 15],
  bar: [15, 25],
  idea: [25, 42],
  price: [42, 55],
  cover: [55, 63],
  check: [63, 73],
  tickets: [73, 88],
  fulltime: [88, 100],
  solana: [100, 108],
  close: [108, 115],
} as const;

export const END = 115;

export type Beat = keyof typeof BEATS;
/** `onScreen`: the scene itself shows these words big, so the caption strip stays empty (the SRT keeps them). */
export type Caption = { beat: Beat; from: number; to: number; text: string; onScreen?: boolean };

export const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-US");
export const FACTS = {
  team: facts.team as string,
  home: facts.home as string,
  away: facts.away as string,
  match: facts.match as string,
  coverNgn: facts.coverNgn as number,
  payoutNgn: facts.payoutNgn as number,
  worstNgn: facts.worstCaseNgn as number,
  cover: naira(facts.coverNgn),
  payout: naira(facts.payoutNgn),
  worst: naira(facts.worstCaseNgn),
  usd: facts.usd as string,
};
export const fill = (s: string) => s.replace(/\{(\w+)\}/g, (_, k: string) => String((FACTS as Record<string, unknown>)[k] ?? k));

const RAW: Caption[] = [
  { beat: "hook", from: 0.3, to: 3.4, text: "Lagos: *free food* if {team} win." },
  { beat: "hook", from: 3.4, to: 6.0, text: "London: *free pint* if England win." },
  { beat: "hook", from: 6.0, to: 7.8, text: "Same promo. It *fills the room.*" },

  { beat: "brands", from: 8.2, to: 11.4, text: "Big businesses cover it: *insurance,* or a *prediction market.*" },
  { beat: "brands", from: 11.4, to: 14.8, text: "If the team wins, *someone else pays.*" },

  { beat: "bar", from: 15.2, to: 17.8, text: "The bar in Lagos *can't.*" },
  { beat: "bar", from: 17.8, to: 21.2, text: "A hundred orders at *₦5,000* each." },
  { beat: "bar", from: 21.2, to: 24.8, text: "If {team} win, it owes *{worst}.* Tonight." },

  { beat: "idea", from: 25.2, to: 28.4, text: "Keeper: *prediction-market cover* for the promo." },
  { beat: "idea", from: 28.4, to: 31.8, text: "The bar pays a *fixed price* on Jupiter's market." },
  { beat: "idea", from: 31.8, to: 35.2, text: "If {team} win, the market pays for *the free meals.*" },
  { beat: "idea", from: 35.2, to: 38.4, text: "If they don't, the cover expires. *Nobody's owed.*" },
  { beat: "idea", from: 38.4, to: 41.8, text: "Your cost: {cover}. Never {worst}.", onScreen: true },

  { beat: "price", from: 42.2, to: 44.6, text: "Pick the match: *{team} win.*" },
  { beat: "price", from: 44.6, to: 47.4, text: "Winners get a *voucher* for their next visit." },
  { beat: "price", from: 47.4, to: 50.0, text: "Only orders from *₦3,000* count." },
  { beat: "price", from: 50.0, to: 54.8, text: "The most you can lose: *{cover},* whatever the score." },

  { beat: "cover", from: 55.2, to: 58.6, text: "Jupiter quotes the *exact price.*" },
  { beat: "cover", from: 58.6, to: 62.8, text: "Paid from the shop's *own wallet.* Covered." },

  { beat: "check", from: 63.2, to: 66.4, text: "The *poster* goes on the counter." },
  { beat: "check", from: 66.4, to: 69.6, text: "One scan, and customers see it's *covered.*" },
  { beat: "check", from: 69.6, to: 72.8, text: "*No app, no wallet, no crypto.*" },

  { beat: "tickets", from: 73.2, to: 76.6, text: "Every order goes in. *Small ones* don't qualify." },
  { beat: "tickets", from: 76.6, to: 80.0, text: "Each customer gets a *ticket on WhatsApp.*" },
  { beat: "tickets", from: 80.0, to: 83.6, text: "Ticket *one of a hundred.*" },
  { beat: "tickets", from: 83.6, to: 87.8, text: "Names stay on the shop's phone, *never on-chain.*" },

  { beat: "fulltime", from: 88.2, to: 90.6, text: "Full time. *{team} win.*" },
  { beat: "fulltime", from: 90.6, to: 93.6, text: "Amaka's ticket is now a *₦5,000 voucher.*" },
  { beat: "fulltime", from: 93.6, to: 97.0, text: "Next visit, the shop scans it. *It works once.*" },
  { beat: "fulltime", from: 97.0, to: 99.8, text: "The cover paid out, so the *vouchers are paid for.*" },

  { beat: "solana", from: 100.2, to: 102.6, text: "Why Solana? Fees fit a *₦10,000 cover.*", onScreen: true },
  { beat: "solana", from: 102.6, to: 105.0, text: "*Jupiter* brings the markets.", onScreen: true },
  { beat: "solana", from: 105.0, to: 107.8, text: "The shop keeps *its own money.*", onScreen: true },

  { beat: "close", from: 108.2, to: 110.6, text: "Big businesses *cover* their promos.", onScreen: true },
  { beat: "close", from: 110.6, to: 112.8, text: "Now the bar down the street *can too.*", onScreen: true },
  { beat: "close", from: 112.8, to: 114.8, text: "*Keeper.* Running on live Solana mainnet prices.", onScreen: true },
];

export const CAPTIONS: Caption[] = RAW.map((c) => ({ ...c, text: fill(c.text) }));
