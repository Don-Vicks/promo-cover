/**
 * The approved voice-over (docs/pitch-script.md), cut into one idea at a time. Seconds on the whole film.
 * `*word*` marks the word that lights up. scripts/srt.mjs and scripts/vo-script.mjs read CAPTIONS from here,
 * so keep each caption on one line in the form: { beat: "x", from: 0, to: 1, text: "..." }.
 *
 * Two deliberate differences from the script: the match is Arsenal throughout (the script's "Man City win" was
 * written before the demo match was chosen), and the last line says "Running on live Solana mainnet prices",
 * the demo-mode wording docs/pitch-script.md asks for, because no real USDC has been spent.
 */
export const BEATS = {
  hook: [0, 10],
  problem: [10, 26],
  idea: [26, 48],
  price: [48, 68],
  cover: [68, 84],
  customers: [84, 102],
  orders: [102, 122],
  settle: [122, 144],
  solana: [144, 160],
  close: [160, 172],
} as const;

export const END = 172;

export type Beat = keyof typeof BEATS;
/** `onScreen`: the scene itself shows these words big, so the caption strip stays empty (the SRT keeps them). */
export type Caption = { beat: Beat; from: number; to: number; text: string; onScreen?: boolean };

export const CAPTIONS: Caption[] = [
  { beat: "hook", from: 0.2, to: 4, text: "A pub in London: *free pint* if England win." },
  { beat: "hook", from: 4, to: 7, text: "A spot in Lagos: *free food* if Arsenal win." },
  { beat: "hook", from: 7, to: 9.8, text: "Same promo. It *fills the room.*" },

  { beat: "problem", from: 10, to: 14, text: "The big chains *insure* it. Heineken did, for England games." },
  { beat: "problem", from: 14, to: 16, text: "The bar in Lagos *can't.*" },
  { beat: "problem", from: 16, to: 19, text: "If Arsenal win and a *hundred people* ate," },
  { beat: "problem", from: 19, to: 23, text: "that's *half a million naira,* owed in one night." },
  { beat: "problem", from: 23, to: 25.8, text: "*Nobody* insures the bar down the street." },

  { beat: "idea", from: 26, to: 28, text: "Keeper gives it a *safety net.*" },
  { beat: "idea", from: 28, to: 31, text: "Before kickoff, the owner pays a *fixed amount*" },
  { beat: "idea", from: 31, to: 36, text: "for one promise: if Arsenal win, you get *half a million.*" },
  { beat: "idea", from: 36, to: 39, text: "If they win, that pays for the *free meals.*" },
  { beat: "idea", from: 39, to: 43, text: "If they lose, the market keeps the payment, and *nobody's owed.*" },
  { beat: "idea", from: 43, to: 47.8, text: "Either way, you're out the cover price. *Never half a million.*" },

  { beat: "price", from: 48, to: 51, text: "Pick the *match* and the promo." },
  { beat: "price", from: 51, to: 55, text: "*Free meal,* or a free drink, or money off." },
  { beat: "price", from: 55, to: 58, text: "Only orders from *three thousand naira* count," },
  { beat: "price", from: 58, to: 61, text: "and winners get a *voucher* for their next visit," },
  { beat: "price", from: 61, to: 63, text: "so they *come back.*" },
  { beat: "price", from: 63, to: 67.8, text: "Up top: *the most you can lose,* whatever the score." },

  { beat: "cover", from: 68, to: 72, text: "Then buy the cover, from the *shop's own wallet.*" },
  { beat: "cover", from: 72, to: 77, text: "The *exact price* comes from Jupiter before anything is signed." },
  { beat: "cover", from: 77, to: 83.8, text: "Keeper *never holds* the money." },

  { beat: "customers", from: 84, to: 87, text: "The terms are *saved on Solana.*" },
  { beat: "customers", from: 87, to: 90, text: "The *poster* goes on the counter." },
  { beat: "customers", from: 90, to: 95, text: "One scan, and any customer sees the promo is *covered.*" },
  { beat: "customers", from: 95, to: 101.8, text: "*No app, no wallet, no crypto.*" },

  { beat: "orders", from: 102, to: 105, text: "Every order goes in the *log.*" },
  { beat: "orders", from: 105, to: 108, text: "*Small orders* don't qualify." },
  { beat: "orders", from: 108, to: 112, text: "Each customer gets a *ticket on WhatsApp:*" },
  { beat: "orders", from: 112, to: 115, text: "ticket number *one of a hundred.*" },
  { beat: "orders", from: 115, to: 121.8, text: "Names stay on the shop's phone, *never on-chain.*" },

  { beat: "settle", from: 122, to: 125, text: "Full time. *Arsenal win.*" },
  { beat: "settle", from: 125, to: 130, text: "Amaka's ticket turns into a *five thousand naira voucher.*" },
  { beat: "settle", from: 130, to: 135, text: "Next visit, the shop scans it. *It works once.*" },
  { beat: "settle", from: 135, to: 139, text: "The cover paid out, so the *vouchers are paid for.*" },
  { beat: "settle", from: 139, to: 143.8, text: "If they'd lost, the room was *still full.*" },

  { beat: "solana", from: 144, to: 146, text: "*Why Solana?*", onScreen: true },
  { beat: "solana", from: 146, to: 151, text: "Covers cost tens of dollars, so fees must be *fractions of a cent.*", onScreen: true },
  { beat: "solana", from: 151, to: 154, text: "*Jupiter* brings football markets here.", onScreen: true },
  { beat: "solana", from: 154, to: 156, text: "The shop keeps *its own money.*", onScreen: true },
  { beat: "solana", from: 156, to: 159.8, text: "And the promise is *public:* any phone can check it.", onScreen: true },

  { beat: "close", from: 160, to: 163, text: "Big brands *insure* their promos.", onScreen: true },
  { beat: "close", from: 163, to: 166, text: "Now the bar down the street *can too.*", onScreen: true },
  { beat: "close", from: 166, to: 171.8, text: "*Keeper.* Running on live Solana mainnet prices.", onScreen: true },
];
