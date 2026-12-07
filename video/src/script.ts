import facts from "../public/shots/facts.json";

/**
 * The demo film's voice-over (docs/pitch-script.md), one phrase per caption, at about 2.9 words a second. Seconds on the whole film.
 * `*word*` marks the words that light up. `{team}`, `{cover}`, `{payout}`, `{worst}`, `{usd}` and `{match}` are
 * filled from public/shots/facts.json (the live demo capture), so captions, graphics and screens show the same
 * numbers. scripts/srt.mjs and scripts/vo-script.mjs read the captions from here (filling them with
 * scripts/fill.mjs), so keep each caption on one line in the form: { beat: "x", from: 0, to: 1, text: "..." }.
 */
export const BEATS = {
  problem: [0, 46],
  keeper: [46, 70],
  setup: [70, 92],
  customer: [92, 116],
  fulltime: [116, 132],
  solana: [132, 142],
  close: [142, 172],
} as const;

export const END = 172;
/** Film second of the music's big drop (scripts/track.mjs starts the track so it lands here): "covered". */
export const DROP = 88;
/** Film seconds of the synthesized cues on top of the music (scripts/track.mjs). */
export const CUES = { owed: 29.5, cost: 65.0, covered: 88, fulltime: 116, voucher: 118.0 };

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
  { beat: "problem", from: 3.0, to: 5.5, text: "or a sports bar in *Madrid,*" },
  { beat: "problem", from: 5.5, to: 9.0, text: "and you decide to run a little *match-day promo.*" },
  { beat: "problem", from: 9.0, to: 12.5, text: "If {team} win, everybody who eats or drinks there" },
  { beat: "problem", from: 12.5, to: 14.5, text: "gets their order *for free.*" },
  { beat: "problem", from: 14.5, to: 17.0, text: "Sounds like a great idea, right?" },
  { beat: "problem", from: 17.0, to: 20.0, text: "It gets people talking and *brings customers in.*" },
  { beat: "problem", from: 20.0, to: 22.0, text: "It *fills up* your place." },
  { beat: "problem", from: 22.0, to: 23.5, text: "But here's the problem." },
  { beat: "problem", from: 23.5, to: 26.0, text: "What happens when {team} *actually win?*" },
  { beat: "problem", from: 26.0, to: 29.5, text: "For Mama Tee's, a hundred orders at ₦5,000 each" },
  { beat: "problem", from: 29.5, to: 33.0, text: "means *{worst}* out of her pocket. In one night." },
  { beat: "problem", from: 33.0, to: 36.5, text: "For that bar in Madrid, it's the same story," },
  { beat: "problem", from: 36.5, to: 38.0, text: "just in *euros.*" },
  { beat: "problem", from: 38.0, to: 41.5, text: "That's the kind of risk that makes small businesses" },
  { beat: "problem", from: 41.5, to: 46, text: "*think twice* about promos like this." },

  { beat: "keeper", from: 46.5, to: 48.5, text: "That's where *Keeper* comes in." },
  { beat: "keeper", from: 48.5, to: 51.0, text: "Before kickoff, Mama Tee's buys *cover*" },
  { beat: "keeper", from: 51.0, to: 52.5, text: "on Jupiter's prediction market." },
  { beat: "keeper", from: 52.5, to: 55.0, text: "For this match, it costs *{cover}.*" },
  { beat: "keeper", from: 55.0, to: 57.5, text: "If {team} win, the market pays *{payout},*" },
  { beat: "keeper", from: 57.5, to: 60.0, text: "and that covers *every free meal.*" },
  { beat: "keeper", from: 60.0, to: 62.5, text: "If they don't, the cover expires," },
  { beat: "keeper", from: 62.5, to: 65.0, text: "and she still had a *full house.*" },
  { beat: "keeper", from: 65.0, to: 67.5, text: "Either way, her worst case is {cover}.", onScreen: true },
  { beat: "keeper", from: 67.5, to: 70, text: "Not {worst}.", onScreen: true },

  { beat: "setup", from: 70.5, to: 73.5, text: "Setting it up takes *a couple of minutes.*" },
  { beat: "setup", from: 73.5, to: 77.0, text: "She picks the match, and the result: *{team} win.*" },
  { beat: "setup", from: 77.0, to: 80.0, text: "She sets the rules: winners get a *voucher,*" },
  { beat: "setup", from: 80.0, to: 82.5, text: "and only orders from *₦3,000* count." },
  { beat: "setup", from: 82.5, to: 85.0, text: "Keeper gets the *exact price* from Jupiter." },
  { beat: "setup", from: 85.0, to: 88, text: "She pays from her *own wallet,*" },
  { beat: "setup", from: 88, to: 92, text: "and the promo is *covered,* before kickoff." },

  { beat: "customer", from: 92.5, to: 95.5, text: "Then the *poster* goes up on the counter." },
  { beat: "customer", from: 95.5, to: 98.0, text: "Amaka walks in and *scans it.*" },
  { beat: "customer", from: 98.0, to: 101.5, text: "Right there on her phone, she sees it's *covered.*" },
  { beat: "customer", from: 101.5, to: 104.0, text: "No app, no wallet, *no crypto.*" },
  { beat: "customer", from: 104.0, to: 107.5, text: "When she orders, the shop sends her a *ticket link.*" },
  { beat: "customer", from: 107.5, to: 110.0, text: "She's number *one of a hundred.*" },
  { beat: "customer", from: 110.0, to: 113.0, text: "And her name stays on the shop's phone." },
  { beat: "customer", from: 113.0, to: 116, text: "It *never goes on-chain.*" },

  { beat: "fulltime", from: 116.5, to: 118.0, text: "Full time. *{team} win.*" },
  { beat: "fulltime", from: 118.0, to: 120.5, text: "Amaka's ticket turns into a *₦5,000 voucher.*" },
  { beat: "fulltime", from: 120.5, to: 124.0, text: "Next time she comes in, the shop scans it," },
  { beat: "fulltime", from: 124.0, to: 125.5, text: "and it *works once.*" },
  { beat: "fulltime", from: 125.5, to: 128.0, text: "The market paid for *every voucher.*" },
  { beat: "fulltime", from: 128.0, to: 132, text: "All the promo cost her was *the cover.*" },

  { beat: "solana", from: 132.5, to: 136.0, text: "Why Solana? Fees are *tiny* next to the cover.", onScreen: true },
  { beat: "solana", from: 136.0, to: 137.5, text: "*Jupiter* brings the markets.", onScreen: true },
  { beat: "solana", from: 137.5, to: 142, text: "And the shop keeps *its own money,* the whole time.", onScreen: true },

  { beat: "close", from: 142.5, to: 145.0, text: "Big businesses like *Jordan's* and *Mattress Mack*" },
  { beat: "close", from: 145.0, to: 148.0, text: "have been doing promos like these *for years.*" },
  { beat: "close", from: 148.0, to: 150.5, text: "But why should this kind of protection" },
  { beat: "close", from: 150.5, to: 153.0, text: "only be there for *the big players?*" },
  { beat: "close", from: 153.0, to: 155.5, text: "Whether it's a restaurant in *Lagos,*" },
  { beat: "close", from: 155.5, to: 158.0, text: "or a sports bar in *Madrid,*" },
  { beat: "close", from: 158.0, to: 161.5, text: "small businesses should be able to run *great promos*" },
  { beat: "close", from: 161.5, to: 164.0, text: "without putting their *money at risk.*" },
  { beat: "close", from: 164.0, to: 166.5, text: "That's what we're building with *Keeper.*" },
  { beat: "close", from: 166.5, to: 168.5, text: "Prediction-market cover for *match-day promos.*", onScreen: true },
  { beat: "close", from: 168.5, to: 172, text: "Running on *live Solana mainnet prices.*", onScreen: true },
];

export const CAPTIONS: Caption[] = RAW.map((c) => ({ ...c, text: fill(c.text) }));

/** Seconds from the start of `beat` to its `i`-th caption: scenes time their pictures to the words. */
export const cue = (beat: Beat, i: number) => RAW.filter((c) => c.beat === beat)[i].from - BEATS[beat][0];
