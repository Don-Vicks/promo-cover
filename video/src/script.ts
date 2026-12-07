import facts from "../public/shots/facts.json";

/**
 * The demo film's narration (docs/pitch-script.md): no voice, the captions tell the story, one phrase each. Seconds on the whole film.
 * `*word*` marks the words that light up. `{team}`, `{cover}`, `{payout}`, `{worst}`, `{usd}` and `{match}` are
 * filled from public/shots/facts.json (the live demo capture), so captions, graphics and screens show the same
 * numbers. scripts/srt.mjs reads the captions from here (filling them with
 * scripts/fill.mjs), so keep each caption on one line in the form: { beat: "x", from: 0, to: 1, text: "..." }.
 */
export const BEATS = {
  problem: [0, 22],
  keeper: [22, 36],
  setup: [36, 48],
  customer: [48, 58],
  fulltime: [58, 66],
  solana: [66, 72],
  close: [72, 86],
} as const;

export const END = 86;
/** Film second of the music's big drop (scripts/track.mjs starts the track so it lands here): "covered". */
export const DROP = 46;
/** Film seconds of the synthesized cues on top of the music (scripts/track.mjs). */
export const CUES = { owed: 16.0, cost: 33.0, covered: 46, fulltime: 58, voucher: 60.0 };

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
  { beat: "problem", from: 0.5, to: 3.0, text: "Imagine you own a restaurant in *Lagos,*" },
  { beat: "problem", from: 3.0, to: 5.5, text: "or a sports bar in *Madrid.*" },
  { beat: "problem", from: 5.5, to: 9.0, text: "You run a promo: if {team} win, *orders are free.*" },
  { beat: "problem", from: 9.0, to: 10.5, text: "It *fills the place.*" },
  { beat: "problem", from: 10.5, to: 13.0, text: "But what happens when {team} *actually win?*" },
  { beat: "problem", from: 13.0, to: 16.0, text: "For Mama Tee's, a hundred orders at ₦5,000" },
  { beat: "problem", from: 16.0, to: 18.0, text: "is *{worst}.* In one night." },
  { beat: "problem", from: 18.0, to: 22, text: "For the bar in Madrid, *same story, in euros.*" },

  { beat: "keeper", from: 22.5, to: 24.0, text: "That's where *Keeper* comes in." },
  { beat: "keeper", from: 24.0, to: 27.0, text: "Before kickoff, she buys *cover* on Jupiter's market." },
  { beat: "keeper", from: 27.0, to: 29.5, text: "If {team} win, the market pays *{payout}.*" },
  { beat: "keeper", from: 29.5, to: 33.0, text: "If not, the cover expires. *She had a full house.*" },
  { beat: "keeper", from: 33.0, to: 36, text: "Her worst case: {cover}. Not {worst}.", onScreen: true },

  { beat: "setup", from: 36.5, to: 38.5, text: "She picks the match: *{team} win.*" },
  { beat: "setup", from: 38.5, to: 41.5, text: "Winners get a *voucher;* orders from *₦3,000* count." },
  { beat: "setup", from: 41.5, to: 43.5, text: "Jupiter gives the *exact price.*" },
  { beat: "setup", from: 43.5, to: 46.0, text: "She pays from her *own wallet.*" },
  { beat: "setup", from: 46, to: 48, text: "*Covered,* before kickoff." },

  { beat: "customer", from: 48.5, to: 51.5, text: "Amaka scans the poster: *covered.* No app, no wallet." },
  { beat: "customer", from: 51.5, to: 55.0, text: "Her order gets a ticket, *one of a hundred.*" },
  { beat: "customer", from: 55.0, to: 58, text: "Her name *never goes on-chain.*" },

  { beat: "fulltime", from: 58.5, to: 60.0, text: "Full time. *{team} win.*" },
  { beat: "fulltime", from: 60.0, to: 63.0, text: "Amaka's ticket is a *₦5,000 voucher,* good once." },
  { beat: "fulltime", from: 63.0, to: 66, text: "The market paid for *every voucher.*" },

  { beat: "solana", from: 66.5, to: 68.5, text: "Why Solana? *Tiny fees,* Jupiter's markets,", onScreen: true },
  { beat: "solana", from: 68.5, to: 72, text: "and the shop *keeps its own money.*", onScreen: true },

  { beat: "close", from: 72.5, to: 75.5, text: "Big businesses like *Jordan's* and *Mattress Mack* do this.", onScreen: true },
  { beat: "close", from: 75.5, to: 77.5, text: "Why only *the big players?*", onScreen: true },
  { beat: "close", from: 77.5, to: 82.0, text: "Now a restaurant in Lagos or a bar in Madrid *can too.*" },
  { beat: "close", from: 82.0, to: 86, text: "*Keeper.* Prediction-market cover for match-day promos.", onScreen: true },
];

export const CAPTIONS: Caption[] = RAW.map((c) => ({ ...c, text: fill(c.text) }));

/** Seconds from the start of `beat` to its `i`-th caption: scenes time their pictures to the words. */
export const cue = (beat: Beat, i: number) => RAW.filter((c) => c.beat === beat)[i].from - BEATS[beat][0];
