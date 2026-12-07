import facts from "../public/shots/facts.json";

/**
 * The demo film's voice-over (docs/pitch-script.md), one idea per caption. Seconds on the whole film.
 * `*word*` marks the words that light up. `{team}`, `{cover}`, `{payout}`, `{worst}`, `{usd}` and `{match}` are
 * filled from public/shots/facts.json (the live demo capture), so captions, graphics and screens show the same
 * numbers. scripts/srt.mjs and scripts/vo-script.mjs read the captions from here (filling them with
 * scripts/fill.mjs), so keep each caption on one line in the form: { beat: "x", from: 0, to: 1, text: "..." }.
 */
export const BEATS = {
  problem: [0, 14],
  keeper: [14, 28],
  setup: [28, 42],
  customer: [42, 58],
  fulltime: [58, 70],
  solana: [70, 78],
  close: [78, 88],
} as const;

export const END = 88;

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
  { beat: "problem", from: 0.5, to: 3.5, text: "Mama Tee's, Lagos: *free food* if {team} win." },
  { beat: "problem", from: 3.5, to: 6.5, text: "On match night, the promo *fills the room.*" },
  { beat: "problem", from: 6.5, to: 10, text: "A hundred orders at *₦5,000* each." },
  { beat: "problem", from: 10, to: 14, text: "If {team} win, she owes *{worst}.* In one night." },

  { beat: "keeper", from: 14, to: 17.5, text: "With Keeper, she buys *cover* before kickoff, on Jupiter's market." },
  { beat: "keeper", from: 17.5, to: 21, text: "If {team} win, the market pays *{payout}.*" },
  { beat: "keeper", from: 21, to: 23.5, text: "If not, the cover expires. *She owes nothing.*" },
  { beat: "keeper", from: 23.5, to: 28, text: "Her cost: {cover}. Never {worst}.", onScreen: true },

  { beat: "setup", from: 28, to: 30.5, text: "Pick the match: *{team} win.*" },
  { beat: "setup", from: 30.5, to: 34, text: "Winners get a *voucher.* Orders from *₦3,000* count." },
  { beat: "setup", from: 34, to: 37.5, text: "Jupiter gives the *exact price.*" },
  { beat: "setup", from: 37.5, to: 40, text: "She pays from her *own wallet.*" },
  { beat: "setup", from: 40, to: 42, text: "*Covered,* before kickoff." },

  { beat: "customer", from: 42, to: 45, text: "The *poster* goes on the counter." },
  { beat: "customer", from: 45, to: 49, text: "Amaka scans it: *covered.* No app, no wallet." },
  { beat: "customer", from: 49, to: 51.5, text: "Her order gets a *ticket on WhatsApp.*" },
  { beat: "customer", from: 51.5, to: 54.5, text: "Ticket *one of a hundred.*" },
  { beat: "customer", from: 54.5, to: 58, text: "Her name stays on the shop's phone, *never on-chain.*" },

  { beat: "fulltime", from: 58, to: 60.5, text: "Full time. *{team} win.*" },
  { beat: "fulltime", from: 60.5, to: 63.5, text: "Amaka's ticket is now a *₦5,000 voucher.*" },
  { beat: "fulltime", from: 63.5, to: 67, text: "Next visit, the shop scans it. *It works once.*" },
  { beat: "fulltime", from: 67, to: 70, text: "The market paid, so *every voucher is paid for.*" },

  { beat: "solana", from: 70, to: 72.5, text: "Why Solana? Fees are *tiny* next to the cover.", onScreen: true },
  { beat: "solana", from: 72.5, to: 75, text: "*Jupiter* brings the markets.", onScreen: true },
  { beat: "solana", from: 75, to: 78, text: "The shop keeps *its own money.*", onScreen: true },

  { beat: "close", from: 78, to: 81, text: "Big brands *cover* promos like this.", onScreen: true },
  { beat: "close", from: 81, to: 84, text: "Now the bar down the street *can too.*", onScreen: true },
  { beat: "close", from: 84, to: 88, text: "*Keeper.* Running on live Solana mainnet prices.", onScreen: true },
];

export const CAPTIONS: Caption[] = RAW.map((c) => ({ ...c, text: fill(c.text) }));
