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
  brands: [8, 14],
  bar: [14, 24],
  idea: [24, 42],
  price: [42, 54],
  cover: [54, 62],
  check: [62, 72],
  tickets: [72, 88],
  fulltime: [88, 100],
  solana: [100, 108],
  close: [108, 116],
} as const;

export const END = 116;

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
  { beat: "hook", from: 0.5, to: 3.5, text: "Lagos: *free food* if {team} win." },
  { beat: "hook", from: 3.5, to: 6, text: "London: *free pint* if England win." },
  { beat: "hook", from: 6, to: 8, text: "Same promo. It *fills the room.*" },

  { beat: "brands", from: 8, to: 11, text: "Big businesses cover it: *insurance,* or a *prediction market.*" },
  { beat: "brands", from: 11, to: 14, text: "If the team wins, *someone else pays.*" },

  { beat: "bar", from: 14, to: 17, text: "The bar in Lagos *can't.*" },
  { beat: "bar", from: 17, to: 20, text: "A hundred orders at *₦5,000* each." },
  { beat: "bar", from: 20, to: 24, text: "If {team} win, it owes *{worst}.* Tonight." },

  { beat: "idea", from: 24, to: 27.5, text: "Keeper: *prediction-market cover* for the promo." },
  { beat: "idea", from: 27.5, to: 31, text: "The bar pays a *fixed price* on Jupiter's market." },
  { beat: "idea", from: 31, to: 35, text: "If {team} win, the market pays for *the free meals.*" },
  { beat: "idea", from: 35, to: 38, text: "If they don't, the cover expires. *Nobody's owed.*" },
  { beat: "idea", from: 38, to: 42, text: "Your cost: {cover}. Never {worst}.", onScreen: true },

  { beat: "price", from: 42, to: 44.5, text: "Pick the match: *{team} win.*" },
  { beat: "price", from: 44.5, to: 47, text: "Winners get a *voucher* for their next visit." },
  { beat: "price", from: 47, to: 49.5, text: "Only orders from *₦3,000* count." },
  { beat: "price", from: 49.5, to: 54, text: "The most you can lose: *{cover},* whatever the score." },

  { beat: "cover", from: 54, to: 57.5, text: "Jupiter quotes the *exact price.*" },
  { beat: "cover", from: 57.5, to: 62, text: "Paid from the shop's *own wallet.* Covered." },

  { beat: "check", from: 62, to: 66, text: "The *poster* goes on the counter." },
  { beat: "check", from: 66, to: 68.5, text: "One scan, and customers see it's *covered.*" },
  { beat: "check", from: 68.5, to: 72, text: "*No app, no wallet, no crypto.*" },

  { beat: "tickets", from: 72, to: 76, text: "Every order goes in. *Small ones* don't qualify." },
  { beat: "tickets", from: 76, to: 79.5, text: "Each customer gets a *ticket on WhatsApp.*" },
  { beat: "tickets", from: 79.5, to: 83.5, text: "Ticket *one of a hundred.*" },
  { beat: "tickets", from: 83.5, to: 88, text: "Names stay on the shop's phone, *never on-chain.*" },

  { beat: "fulltime", from: 88, to: 90.5, text: "Full time. *{team} win.*" },
  { beat: "fulltime", from: 90.5, to: 93.5, text: "Amaka's ticket is now a *₦5,000 voucher.*" },
  { beat: "fulltime", from: 93.5, to: 97, text: "Next visit, the shop scans it. *It works once.*" },
  { beat: "fulltime", from: 97, to: 100, text: "The cover paid out, so the *vouchers are paid for.*" },

  { beat: "solana", from: 100, to: 102.5, text: "Why Solana? Fees fit a *₦10,000 cover.*", onScreen: true },
  { beat: "solana", from: 102.5, to: 105, text: "*Jupiter* brings the markets.", onScreen: true },
  { beat: "solana", from: 105, to: 108, text: "The shop keeps *its own money.*", onScreen: true },

  { beat: "close", from: 108, to: 111, text: "Big businesses *cover* their promos.", onScreen: true },
  { beat: "close", from: 111, to: 113.5, text: "Now the bar down the street *can too.*", onScreen: true },
  { beat: "close", from: 113.5, to: 116, text: "*Keeper.* Running on live Solana mainnet prices.", onScreen: true },
];

export const CAPTIONS: Caption[] = RAW.map((c) => ({ ...c, text: fill(c.text) }));
