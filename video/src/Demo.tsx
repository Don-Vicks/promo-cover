import React from "react";
import { AbsoluteFill, Audio, Freeze, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import assets from "./assets.json";
import facts from "../public/shots/facts.json";
import { onBeat, Camera, D, Device, Ground, Headline, Kinetic, Label, Marked, Rise, STAGE, Shield, clamp, device, ease, markAt, onStage, sec, useIn, useOut } from "./kit";
import { BEATS, CAPTIONS, DROP, END, FACTS, cue, naira, type Beat } from "./script";
import { C, FPS, loadFonts, mono, sans } from "./theme";

export const DEMO_FRAMES = END * FPS;

/** A scene on its own clock: seconds from the beat's start. */
const At: React.FC<{ beat: Beat; children: React.ReactNode }> = ({ beat, children }) => {
  const [a, b] = BEATS[beat];
  return (
    <Sequence from={sec(a)} durationInFrames={sec(b - a)} layout="none">
      <Fade len={b - a}>{children}</Fade>
    </Sequence>
  );
};
const Fade: React.FC<{ len: number; children: React.ReactNode }> = ({ len, children }) => {
  const f = useCurrentFrame();
  const o = Math.min(interpolate(f, [0, 4], [0, 1], clamp), interpolate(f, [sec(len) - 4, sec(len)], [1, 0], clamp));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};
/** One shot inside a scene, from `a` to `b` seconds (scene clock), crossfading. */
const Cut: React.FC<{ a: number; b: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ a: a0, b: b0, children, style }) => {
  const f = useCurrentFrame();
  const a = onBeat(a0);
  const b = onBeat(b0);
  if (f < sec(a) - 1 || f > sec(b) + 1) return null;
  const o = Math.min(interpolate(f, [sec(a), sec(a) + 3], [0, 1], clamp), interpolate(f, [sec(b) - 3, sec(b)], [1, 0], clamp));
  const z = interpolate(f, [sec(a), sec(a) + 9], [1.06, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 150, opacity: o, transform: `scale(${z})`, ...style }}>
      <Sequence from={sec(a)} layout="none">
        {children}
      </Sequence>
    </AbsoluteFill>
  );
};
const Center: React.FC<{ children: React.ReactNode; gap?: number; style?: React.CSSProperties }> = ({ children, gap = 28, style }) => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap, paddingBottom: 150, ...style }}>{children}</AbsoluteFill>
);

// ---------------------------------------------------------------- the mark: "the save", a ball caught by a purple arc

const KeeperMark: React.FC<{ size: number; tile?: boolean }> = ({ size, tile = true }) => (
  <svg width={size} height={size} viewBox="0 0 96 96">
    {tile && <rect width="96" height="96" rx="22" fill={C.forest} />}
    <circle cx="48" cy="40" r="15" fill="#E8DCC4" />
    <path d="M22 52 Q48 84 74 52" stroke="#8B5CF6" strokeWidth="10" strokeLinecap="round" fill="none" />
  </svg>
);

// ---------------------------------------------------------------- 1 · the problem: a restaurant in Lagos, a bar in Madrid

const Board: React.FC<{ city: string; lines: React.ReactNode }> = ({ city, lines }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
    <div style={{ width: 720, height: 440, borderRadius: 18, padding: 16, background: "#5a3b22", boxShadow: "0 40px 120px rgba(0,0,0,0.6), inset 0 0 0 2px #75502f" }}>
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: 8,
          background: "radial-gradient(ellipse at 40% 30%, #2f3a35, #1b2320)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          fontFamily: '"Chalkboard SE", "Marker Felt", "Comic Sans MS", sans-serif',
          fontSize: 66,
          lineHeight: 1.12,
          color: "#f3efe4",
          padding: 30,
          textShadow: "0 0 2px rgba(255,255,255,0.4)",
        }}
      >
        {lines}
      </div>
    </div>
    <Label>{city}</Label>
  </div>
);

// Sources: README "The behaviour is real" (WBUR, Covers, Kalshi News, SF Standard).
const BRANDS = [
  { name: "Jordan's", line: "Red Sox refunds · insured" },
  { name: "Mattress Mack", line: "Astros refunds · hedged on Kalshi" },
  { name: "US bars", line: "Free if they win · hedged on Kalshi" },
];
const Tile: React.FC<{ name: string; line?: string; ok: boolean; at: number; w?: number }> = ({ name, line, ok, at, w = 480 }) => {
  const pop = useIn(at + 0.5, 0.5);
  return (
    <Rise at={at}>
      <div style={{ width: w, height: 300, borderRadius: 26, background: D.raised, boxShadow: `0 0 0 1px ${D.hairline}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, position: "relative" }}>
        <div style={{ position: "absolute", top: -34, right: -26, opacity: pop }}>
          <Shield ok={ok} size={96} pop={0.6 + 0.4 * pop} />
        </div>
        <div style={{ fontSize: 58, fontWeight: 700, letterSpacing: "-0.02em" }}>{name}</div>
        {line && <div style={{ fontSize: 28, color: D.ink2 }}>{line}</div>}
      </div>
    </Rise>
  );
};
/** What a win costs one place: its name, then a counter that runs up to the total (scene clock). */
const Bill: React.FC<{ name: string; line: string; per: string; total: number; fmt: (n: number) => string; at: number; at1: number }> = ({ name, line, per, total, fmt, at, at1 }) => {
  const f = useCurrentFrame();
  const n = interpolate(f, [sec(at), sec(at1)], [0, total], { ...clamp, easing: ease });
  const owed = interpolate(f, [sec(at1), sec(at1 + 0.2)], [0, 1], clamp);
  return (
    <div style={{ width: 700, display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
      <Tile name={name} line={line} ok={false} at={at - 0.4} w={560} />
      <Rise at={at}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <Label>{per}</Label>
          <div style={{ fontSize: 120, fontWeight: 700, letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums", color: owed > 0.5 ? D.bad : D.ink, lineHeight: 1 }}>{fmt(n)}</div>
          <div style={{ fontSize: 34, color: D.bad, opacity: owed, fontWeight: 600 }}>owed if {FACTS.team} win</div>
        </div>
      </Rise>
    </div>
  );
};
const euro = (n: number) => "€" + Math.round(n).toLocaleString("en-US");

const Problem: React.FC = () => {
  const bills = cue("problem", 5);
  return (
    <AbsoluteFill>
      <Cut a={0} b={bills}>
        <Center>
          <div style={{ display: "flex", gap: 90 }}>
            <Rise at={cue("problem", 0)}>
              <Board city="Lagos" lines={<span>If <span style={{ color: "#8fb7ff" }}>{FACTS.team}</span> win,<br />your food<br />is free</span>} />
            </Rise>
            <Rise at={cue("problem", 1)}>
              <Board city="Madrid" lines={<span>Free drinks<br />if <span style={{ color: "#8fb7ff" }}>{FACTS.team}</span><br />win</span>} />
            </Rise>
          </div>
        </Center>
      </Cut>
      <Cut a={bills} b={BEATS.problem[1] - BEATS.problem[0]}>
        <Center>
          <div style={{ display: "flex", gap: 120 }}>
            <Bill name="Mama Tee's" line="a restaurant in Yaba, Lagos" per="100 orders × ₦5,000" total={FACTS.worstNgn} fmt={naira} at={0.4} at1={cue("problem", 6) - bills} />
            <Bill name="The bar" line="a sports bar in Madrid" per="100 orders × €15" total={1500} fmt={euro} at={cue("problem", 7) - bills} at1={cue("problem", 7) - bills + 1.8} />
          </div>
        </Center>
      </Cut>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- 2 · Keeper: the cover, and her worst case

const Box: React.FC<{ title: string; sub?: string; chip?: string; w?: number; accent?: boolean }> = ({ title, sub, chip, w = 520, accent }) => (
  <div style={{ width: w, padding: "34px 40px", borderRadius: 26, background: D.raised, boxShadow: `0 0 0 ${accent ? 2 : 1}px ${accent ? D.accent : D.hairline}`, display: "flex", flexDirection: "column", gap: 12 }}>
    <div style={{ fontSize: 48, fontWeight: 700, letterSpacing: "-0.02em" }}>{title}</div>
    {sub && <div style={{ fontSize: 28, color: D.ink2 }}>{sub}</div>}
    {chip && <div style={{ alignSelf: "flex-start", marginTop: 6, padding: "8px 18px", borderRadius: 999, background: "rgba(196,181,253,0.16)", color: D.accent, fontSize: 28, fontWeight: 600 }}>{chip}</div>}
  </div>
);
const Arrow: React.FC<{ at: number; w: number; label: React.ReactNode }> = ({ at, w, label }) => {
  const p = useIn(at, 0.8);
  return (
    <div style={{ width: w, position: "relative", height: 120, display: "flex", alignItems: "center" }}>
      <div style={{ position: "absolute", left: 0, top: 58, height: 4, width: w * p, background: D.accent, borderRadius: 2 }} />
      <div style={{ position: "absolute", left: w * p - 22, top: 46, width: 0, height: 0, borderTop: "14px solid transparent", borderBottom: "14px solid transparent", borderLeft: `24px solid ${D.accent}`, opacity: p }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: -6, textAlign: "center", fontSize: 28, color: D.ink, opacity: p, fontWeight: 600 }}>{label}</div>
    </div>
  );
};
const Branch: React.FC<{ at: number; head: string; steps: string[]; good: boolean }> = ({ at, head, steps, good }) => (
  <Rise at={at}>
    <div style={{ width: 700, padding: "30px 38px", borderRadius: 26, background: good ? "rgba(139,92,246,0.16)" : D.raised, boxShadow: `0 0 0 2px ${good ? D.purple : D.hairline}`, display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ fontSize: 42, fontWeight: 700, color: good ? D.accent : D.ink }}>{head}</div>
      {steps.map((s, i) => (
        <div key={i} style={{ fontSize: 34, color: D.ink, display: "flex", gap: 14 }}>
          <span style={{ color: D.muted }}>→</span>
          <Marked text={s} color={good ? D.accent : D.good} />
        </div>
      ))}
    </div>
  </Rise>
);
const Idea: React.FC = () => {
  const k = (i: number) => cue("keeper", i);
  const out = useOut(k(4) - 0.3, 0.4);
  const big = useIn(k(4), 0.7);
  const strike = useIn(k(4) + 1.5, 0.6);
  return (
    <AbsoluteFill>
      <Center gap={50} style={{ opacity: out }}>
        <Rise at={k(0)}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <KeeperMark size={84} tile={false} />
            <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1 }}>Keeper</div>
          </div>
        </Rise>
        <div style={{ display: "flex", alignItems: "center" }}>
          <Rise at={k(0) + 0.2}>
            <Box title="Mama Tee's" sub="the restaurant" w={420} />
          </Rise>
          <Arrow at={k(1) + 0.8} w={540} label={<>pays <span style={{ color: D.accent }}>{FACTS.cover}</span>, before kickoff</>} />
          <Rise at={k(1)}>
            <Box title="Jupiter market" sub="prediction market on Solana" chip={`${FACTS.team} win`} w={500} accent />
          </Rise>
        </div>
        <div style={{ display: "flex", gap: 60 }}>
          <Branch at={k(2)} head={`${FACTS.team} win`} good steps={[`market pays *${FACTS.payout}*`, "every free meal is *paid*"]} />
          <Branch at={k(3)} head="They don't" good={false} steps={["the cover expires", "she had a *full house*"]} />
        </div>
      </Center>
      <Center gap={20} style={{ opacity: big }}>
        <div style={{ fontSize: 110, fontWeight: 700, letterSpacing: "-0.03em", transform: `translateY(${(1 - big) * 30}px)` }}>
          Her worst case: <span style={{ color: D.accent }}>{FACTS.cover}</span>
        </div>
        <div style={{ fontSize: 72, fontWeight: 600, color: D.ink2, position: "relative", opacity: useIn(k(4) + 1.2) }}>
          Not{" "}
          <span style={{ position: "relative", color: D.bad }}>
            {FACTS.worst}
            <span style={{ position: "absolute", left: -6, top: "52%", height: 6, width: `calc(${strike * 100}% + 12px)`, background: D.bad, borderRadius: 3 }} />
          </span>
        </div>
      </Center>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- 3 – 5 · the real app, screen-recorded in demo mode
// Clips from scripts/record.mjs. Each clip is placed (its `at`) so its tap lands on the words that describe it.

const WIN = device("browser");
const PH = device("phone");

/** The exact price, held still and framed tight: the film never shows the approval step or its button. */
const PRICE_AT = -1.5; // clip second 1.5 on the cut's 0
const PRICE_HOLD = 2.45; // clip second the picture holds on, before the pointer reaches "Approve"
const PriceHeld: React.FC = () => {
  const f = useCurrentFrame();
  const hold = sec(PRICE_HOLD + PRICE_AT);
  return (
    <Camera len={6} bounds={WIN} keys={[{ at: 0.1, r: onStage(WIN, "cover", "sheet", 10), z: 1.3 }, { at: markAt("cover", "price") + PRICE_AT, r: onStage(WIN, "cover", "price", 12), z: 2.6 }]}>
      <Freeze frame={hold} active={f >= hold}>
        <Device d={WIN} clip="cover" at={PRICE_AT} />
      </Freeze>
    </Camera>
  );
};

const Setup: React.FC = () => {
  const c = (i: number) => cue("setup", i);
  const PICK_AT = c(0) + 1.4 - 1.23; // "Chelsea win" is tapped as it's said
  const COVERED = DROP - BEATS.setup[0]; // "covered" on the drop
  return (
    <AbsoluteFill>
      <Cut a={0} b={c(1)}>
        <Camera len={c(1)} bounds={WIN} keys={[{ at: markAt("pick", "pick") + PICK_AT, r: onStage(WIN, "pick", "pick", 10), z: 1.8 }]}>
          <Device d={WIN} clip="pick" at={PICK_AT} />
        </Camera>
      </Cut>
      <Cut a={c(1)} b={c(2)}>
        <Camera
          len={c(2) - c(1)}
          bounds={WIN}
          keys={[
            { at: 0.8, to: 1.8, r: onStage(WIN, "builder", "voucher", 12), z: 1.8 },
            { at: 2.3, r: onStage(WIN, "builder", "min", 12), z: 1.8 },
          ]}
        >
          <Device d={WIN} clip="builder" at={-0.6} />
        </Camera>
      </Cut>
      <Cut a={c(2)} b={COVERED}>
        <PriceHeld />
      </Cut>
      <Cut a={COVERED} b={BEATS.setup[1] - BEATS.setup[0]}>
        <Camera len={4} bounds={WIN} keys={[{ at: 0, r: onStage(WIN, "cover", "covered", 14), z: 1.85 }]}>
          <Device d={WIN} clip="cover" at={-markAt("cover", "covered")} />
        </Camera>
      </Cut>
    </AbsoluteFill>
  );
};

const TICKET = device("phone", 650);
const Customer: React.FC = () => {
  const c = (i: number) => cue("customer", i);
  // The poster carries the scene: "This promo is covered" and the QR code customers scan.
  const poster = device("phone", 760);
  const t0 = c(1);
  return (
    <AbsoluteFill>
      <Cut a={0} b={t0}>
        <Camera
          len={t0}
          keys={[
            { at: c(0) + 1.5, to: t0 - 0.3, r: onStage(poster, "poster", "covered", 8), z: 1.3 },
          ]}
        >
          <Device d={poster} clip="poster" />
          <div style={{ position: "absolute", left: poster.x + poster.w + 70, top: STAGE.cy - 130, display: "flex", flexDirection: "column", gap: 22 }}>
            {["No app", "No wallet", "No crypto"].map((t, i) => (
              <Rise key={t} at={c(0) + 1.6 + i * 0.2}>
                <div style={{ padding: "14px 30px", borderRadius: 999, background: D.raised2, boxShadow: `0 0 0 1px ${D.hairline}`, fontSize: 34, fontWeight: 600 }}>
                  <span style={{ color: D.good }}>✓</span> {t}
                </div>
              </Rise>
            ))}
          </div>
        </Camera>
      </Cut>
      <Cut a={t0} b={BEATS.customer[1] - BEATS.customer[0]}>
        <Camera len={BEATS.customer[1] - BEATS.customer[0] - t0} keys={[{ at: 0.3, to: c(2) - t0 - 0.3, r: onStage(TICKET, "ticket", "ticket", 6), z: 1.9 }]}>
          <Device d={TICKET} clip="ticket" at={2} />
          <div style={{ position: "absolute", left: TICKET.x + TICKET.w + 80, top: STAGE.cy - 150, display: "flex", flexDirection: "column", gap: 26, width: 560 }}>
            <Rise at={c(2) - t0}>
              <div style={{ padding: "26px 32px", borderRadius: 22, background: D.raised, boxShadow: `0 0 0 1px ${D.hairline}` }}>
                <Label>On the shop's phone</Label>
                <div style={{ fontSize: 38, fontWeight: 600, marginTop: 10 }}>Names and orders</div>
              </div>
            </Rise>
            <Rise at={c(2) - t0 + 0.5}>
              <div style={{ padding: "26px 32px", borderRadius: 22, background: D.raised, boxShadow: `0 0 0 1px ${D.hairline}` }}>
                <Label>On Solana</Label>
                <div style={{ fontSize: 38, fontWeight: 600, marginTop: 10 }}>The promo's terms. <span style={{ color: D.accent }}>No names.</span></div>
              </div>
            </Rise>
          </div>
        </Camera>
      </Cut>
    </AbsoluteFill>
  );
};

/** Seconds the "you won" phone holds before the shop redeems the voucher. */
const WON_AFTER = 1.4;
const FullTime: React.FC = () => {
  const c = (i: number) => cue("fulltime", i);
  const len = BEATS.fulltime[1] - BEATS.fulltime[0];
  const WON = c(1) + WON_AFTER; // the voucher, then the shop redeems it
  const RED = c(2) - 0.5 - markAt("redeem", "used"); // "Already redeemed" on "good once"
  return (
    <AbsoluteFill>
      <Cut a={0} b={c(1)}>
        <Camera len={c(1)} bounds={WIN} keys={[{ at: 1.2, r: onStage(WIN, "fulltime", "result", 14), z: 1.7 }]}>
          <Device d={WIN} clip="fulltime" />
        </Camera>
      </Cut>
      <Cut a={c(1)} b={WON}>
        <Camera len={WON - c(1)} keys={[{ at: 0.3, r: onStage(PH, "won", "won", 4), z: 2 }]}>
          <Device d={PH} clip="won" />
        </Camera>
      </Cut>
      <Cut a={WON} b={c(2)}>
        <Camera
          len={c(2) - WON}
          keys={[
            { at: 0.1, r: onStage(PH, "redeem", "before", 4), z: 2 },
            { at: RED - WON + markAt("redeem", "used") + 0.1, r: onStage(PH, "redeem", "used", 4), z: 2.1 },
          ]}
        >
          <Device d={PH} clip="redeem" at={RED - WON} />
        </Camera>
      </Cut>
      <Cut a={c(2)} b={len}>
        <Camera len={len - c(2)} bounds={WIN} keys={[{ at: markAt("result", "cost"), r: onStage(WIN, "result", "cost", 14), z: 1.75 }]}>
          <Device d={WIN} clip="result" />
        </Camera>
      </Cut>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- 6 – 7 · why Solana, close

const Big: React.FC<{ at: number; text: string; size?: number }> = ({ at, text, size = 84 }) => (
  <Rise at={at}>
    <div style={{ fontSize: size, fontWeight: 700, letterSpacing: "-0.025em" }}>
      <Marked text={text} />
    </div>
  </Rise>
);
/** Why a small shop can do this now: what insurance asks for, next to what the market asks for. */
const Price: React.FC<{ at: number; head: string; big: string; under: string; rows: string[]; good: boolean }> = ({ at, head, big, under, rows, good }) => (
  <Rise at={at}>
    <div style={{ width: 640, padding: "44px 52px", borderRadius: 30, background: good ? "rgba(139,92,246,0.10)" : D.raised, boxShadow: `0 0 0 ${good ? 3 : 1}px ${good ? D.purple : D.hairline}`, display: "flex", flexDirection: "column", gap: 10, position: "relative" }}>
      <div style={{ position: "absolute", top: -38, right: -30 }}>
        <Shield ok={good} size={100} />
      </div>
      <Label style={{ color: good ? D.accent : D.muted }}>{head}</Label>
      <div style={{ fontSize: 150, fontWeight: 700, letterSpacing: "-0.045em", lineHeight: 1.05, color: good ? D.ink : D.bad }}>{big}</div>
      <div style={{ fontSize: 32, color: D.ink2, marginBottom: 18 }}>{under}</div>
      {rows.map((r, i) => (
        <Rise key={r} at={at + 0.5 + i * 0.25} dy={14}>
          <div style={{ fontSize: 34, padding: "14px 0", borderTop: `1px solid ${D.hairline}`, color: good ? D.ink : D.ink2 }}>
            <Marked text={r} />
          </div>
        </Rise>
      ))}
    </div>
  </Rise>
);
const Solana: React.FC = () => {
  const slide = useIn(cue("solana", 1) - 0.2, 0.6); // the insurance card starts centred, then makes room
  return (
  <Center gap={0}>
    <div style={{ display: "flex", gap: 80, alignItems: "stretch", transform: `translateX(${(1 - slide) * 360}px)` }}>
      <Price at={0.1} head="Prize insurance" big="$500" under="an insurer's minimum premium" rows={["Through a broker", "Only a handful of insurers"]} good={false} />
      <Price at={cue("solana", 1)} head="Cover on Solana" big="$5" under="Jupiter's minimum, in $1 shares" rows={["*Any match* on the market", "From her *own wallet,* in minutes"]} good />
    </div>
  </Center>
  );
};

/** A small business, now covered by Keeper. */
const Venue: React.FC<{ name: string; line: string; at: number }> = ({ name, line, at }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
    <Tile name={name} line={line} ok at={at} w={560} />
    <Rise at={at + 0.6}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 26px", borderRadius: 999, background: "rgba(139,92,246,0.16)", boxShadow: `0 0 0 2px ${D.purple}` }}>
        <KeeperMark size={44} tile={false} />
        <span style={{ fontSize: 32, fontWeight: 600, color: D.accent }}>Covered by Keeper</span>
      </div>
    </Rise>
  </div>
);

const Close: React.FC = () => {
  const c = (i: number) => cue("close", i);
  const brandsOut = useOut(c(2) - 0.3, 0.4);
  const venues = useIn(c(2), 0.5);
  const venuesOut = useOut(c(3) - 0.3, 0.4);
  const logo = useIn(c(3), 0.8);
  return (
    <AbsoluteFill>
      <Center gap={50} style={{ opacity: brandsOut, paddingBottom: 200 }}>
        <Big at={0.15} text="Big businesses *already do this.*" size={80} />
        <div style={{ display: "flex", gap: 40 }}>
          {BRANDS.map((b, i) => (
            <Tile key={b.name} name={b.name} line={b.line} ok at={0.6 + i * 0.35} w={440} />
          ))}
        </div>
        <Big at={c(1)} text="Why only *the big players?*" size={80} />
      </Center>
      <Center gap={60} style={{ opacity: Math.min(venues, venuesOut), paddingBottom: 200 }}>
        <div style={{ display: "flex", gap: 90 }}>
          <Venue name="Mama Tee's" line="a restaurant in Lagos" at={c(2)} />
          <Venue name="The bar" line="a sports bar in Madrid" at={c(2) + 0.7} />
        </div>
        <Big at={c(2) + 1.6} text="Big promos, *a known worst case.*" size={80} />
      </Center>
      <Center gap={0} style={{ opacity: logo, paddingBottom: 0 }}>
        <div style={{ position: "absolute", width: 1100, height: 700, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(139,92,246,0.22), rgba(139,92,246,0))" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 34, transform: `scale(${0.94 + 0.06 * logo})` }}>
          <KeeperMark size={200} tile={false} />
          <div style={{ fontSize: 200, fontWeight: 700, letterSpacing: "-0.045em", lineHeight: 1 }}>Keeper</div>
        </div>
        <div style={{ marginTop: 30, fontSize: 58, fontWeight: 600, color: D.accent, letterSpacing: "-0.01em" }}>Prediction-market cover for match-day promos</div>
        <Rise at={c(3) + 0.7}>
          <div style={{ marginTop: 64, padding: "22px 48px", borderRadius: 999, background: "rgba(139,92,246,0.16)", boxShadow: `0 0 0 3px ${D.purple}`, fontSize: 46, fontWeight: 600 }}>
            Try it: <span style={{ fontFamily: mono, color: D.accent }}>keepercover.vercel.app</span>
          </div>
        </Rise>
        <div style={{ position: "absolute", bottom: 70, fontSize: 30, color: D.muted, textAlign: "center", lineHeight: 1.5 }}>
          Built on Solana with Jupiter&rsquo;s prediction markets.
          <br />
          App shown in demo mode, on live mainnet prices.
        </div>
      </Center>
    </AbsoluteFill>
  );
};

/** The headline over each app shot (film seconds). The captions under it narrate; this says what the shot proves. */
const PAYOUT_USD = facts.payoutUsd.replace(/\.00$/, ""); // what the dashboard shows
const at = (beat: Beat, i: number) => BEATS[beat][0] + cue(beat, i);
const HEADLINES = [
  { at: at("setup", 0), text: "Set up in *two minutes.*" },
  { at: at("setup", 2), text: "A real price from *Jupiter's market.*" },
  { at: DROP, text: `Worst case: *${FACTS.cover}, locked in.*` },
  { at: at("customer", 0), text: "Customers can *check it's real.*" },
  { at: at("customer", 1), text: "One *ticket* per order." },
  { at: at("customer", 2), text: "Private *by default.*" },
  { at: at("fulltime", 0), text: `The cover pays *${PAYOUT_USD}.*` },
  { at: at("fulltime", 1), text: "The win shows *on her phone.*" },
  { at: at("fulltime", 1) + WON_AFTER, text: "The shop scans it. *No double claims.*" },
  { at: at("fulltime", 2), text: `Her cost: *the cover, ${FACTS.cover}.*` },
  { at: BEATS.fulltime[1], text: "" },
];

export const Demo: React.FC = () => {
  loadFonts();
  return (
    <Ground>
      <At beat="problem"><Problem /></At>
      <At beat="keeper"><Idea /></At>
      <At beat="setup"><Setup /></At>
      <At beat="customer"><Customer /></At>
      <At beat="fulltime"><FullTime /></At>
      <At beat="solana"><Solana /></At>
      <At beat="close"><Close /></At>
      <Headline lines={HEADLINES} />
      <Kinetic lines={CAPTIONS} />
      {assets.music && <Audio src={staticFile("music.wav")} volume={0.5} />}
    </Ground>
  );
};
