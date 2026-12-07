import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import assets from "./assets.json";
import facts from "../public/shots/facts.json";
import { onBeat, Camera, D, Device, Ground, Kinetic, Label, Marked, Rise, STAGE, Shield, clamp, device, ease, markAt, onStage, sec, useIn, useOut } from "./kit";
import { BEATS, CAPTIONS, END, FACTS, naira, type Beat } from "./script";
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

// ---------------------------------------------------------------- 1 · hook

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

const Hook: React.FC = () => (
  <Center>
    <div style={{ display: "flex", gap: 90 }}>
      <Rise at={0.1}>
        <Board city="Lagos" lines={<span>If <span style={{ color: "#8fb7ff" }}>{FACTS.team}</span> win,<br />your food<br />is free</span>} />
      </Rise>
      <Rise at={3.3}>
        <Board city="London" lines={<span>Free pint<br />if <span style={{ color: "#f6c66a" }}>England</span> win</span>} />
      </Rise>
    </div>
  </Center>
);

// ---------------------------------------------------------------- 2 · big businesses cover it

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
const Brands: React.FC = () => (
  <Center gap={70}>
    <Rise at={0}>
      <Label>Big businesses</Label>
    </Rise>
    <div style={{ display: "flex", gap: 60 }}>
      {BRANDS.map((b, i) => (
        <Tile key={b.name} name={b.name} line={b.line} ok at={0.3 + i * 0.45} />
      ))}
    </div>
    <Rise at={3.4}>
      <div style={{ fontSize: 40, color: D.good, fontWeight: 600 }}>Covered. If the team wins, someone else pays.</div>
    </Rise>
  </Center>
);

// ---------------------------------------------------------------- 3 · the small bar isn't

const Bar: React.FC = () => {
  const f = useCurrentFrame();
  const n = interpolate(f, [sec(2), sec(6)], [0, FACTS.worstNgn], { ...clamp, easing: ease });
  const owed = interpolate(f, [sec(6), sec(6.2)], [0, 1], clamp);
  const orders = Math.round(n / 5000);
  return (
    <Center>
      <div style={{ display: "flex", alignItems: "center", gap: 120 }}>
        <Tile name="Mama Tee's" line="a food spot in Yaba, Lagos" ok={false} at={0.1} w={520} />
        <Rise at={2.4}>
          <div style={{ width: 760, display: "flex", flexDirection: "column", gap: 18 }}>
            <Label>{orders} orders × ₦5,000</Label>
            <div style={{ fontSize: 150, fontWeight: 700, letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums", color: owed > 0.5 ? D.bad : D.ink, lineHeight: 1 }}>{naira(n)}</div>
            <div style={{ fontSize: 40, color: D.bad, opacity: owed, fontWeight: 600 }}>owed if {FACTS.team} win. Tonight.</div>
          </div>
        </Rise>
      </div>
    </Center>
  );
};

// ---------------------------------------------------------------- 4 · the idea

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
  const out = useOut(13, 0.4);
  const big = useIn(13.3, 0.7);
  const strike = useIn(14.4, 0.6);
  return (
    <AbsoluteFill>
      <Center gap={50} style={{ opacity: out }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <Rise at={0.1}>
            <Box title="Mama Tee's" sub="the bar" w={400} />
          </Rise>
          <Arrow at={3.2} w={540} label={<>pays <span style={{ color: D.accent }}>{FACTS.cover}</span>, before kickoff</>} />
          <Rise at={0.6}>
            <Box title="Jupiter market" sub="prediction market on Solana" chip={`${FACTS.team} win`} w={500} accent />
          </Rise>
        </div>
        <div style={{ display: "flex", gap: 60 }}>
          <Branch at={6.6} head={`${FACTS.team} win`} good steps={[`market pays *${FACTS.payout}*`, "the free meals are *paid*"]} />
          <Branch at={10} head="They don't" good={false} steps={["the cover expires", "the bar owes *₦0*"]} />
        </div>
      </Center>
      <Center gap={20} style={{ opacity: big }}>
        <div style={{ fontSize: 120, fontWeight: 700, letterSpacing: "-0.03em", transform: `translateY(${(1 - big) * 30}px)` }}>
          Your cost: <span style={{ color: D.accent }}>{FACTS.cover}</span>
        </div>
        <div style={{ fontSize: 72, fontWeight: 600, color: D.ink2, position: "relative", opacity: useIn(14.2) }}>
          Never{" "}
          <span style={{ position: "relative", color: D.bad }}>
            {FACTS.worst}
            <span style={{ position: "absolute", left: -6, top: "52%", height: 6, width: `calc(${strike * 100}% + 12px)`, background: D.bad, borderRadius: 3 }} />
          </span>
        </div>
        <Rise at={15}>
          <div style={{ fontSize: 30, color: D.muted, marginTop: 10 }}>Fixed before kickoff, whatever the score.</div>
        </Rise>
      </Center>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- 5 – 9 · the real app, screen-recorded in demo mode
// Clips from scripts/record.mjs, timed on the cut's clock: each tap lands where the caption says it. Keys are the
// camera's zooms (cut seconds), to boxes the recorder marked on the page.

const WIN = device("browser");
const PH = device("phone");

const Price: React.FC = () => (
  <AbsoluteFill>
    <Cut a={0} b={2.5}>
      <Camera len={2.5} bounds={WIN} keys={[{ at: 1.35, r: onStage(WIN, "pick", "pick", 10), z: 1.8 }]}>
        <Device d={WIN} clip="pick" />
      </Camera>
    </Cut>
    <Cut a={2.5} b={12}>
      <Camera
        len={9.5}
        bounds={WIN}
        keys={[
          { at: 1.55, to: 2.6, r: onStage(WIN, "builder", "voucher", 12), z: 1.8 },
          { at: 3.15, to: 4.75, r: onStage(WIN, "builder", "min", 12), z: 1.8 },
          { at: 5.8, r: onStage(WIN, "builder", "worst", 16), z: 1.75 },
        ]}
      >
        <Device d={WIN} clip="builder" />
      </Camera>
    </Cut>
  </AbsoluteFill>
);

const Cover: React.FC = () => (
  <AbsoluteFill>
    <Cut a={0} b={8}>
      <Camera
        len={8}
        bounds={WIN}
        keys={[
          { at: 0.85, r: onStage(WIN, "cover", "sheet", 10), z: 1.35 },
          { at: markAt("cover", "price"), r: onStage(WIN, "cover", "price", 12), z: 1.9 },
          { at: 3.0, r: onStage(WIN, "cover", "dialog", 14), z: 1.45 },
          { at: markAt("cover", "covered"), r: onStage(WIN, "cover", "covered", 14), z: 1.85 },
        ]}
      >
        <Device d={WIN} clip="cover" />
      </Camera>
    </Cut>
  </AbsoluteFill>
);

const Check: React.FC = () => {
  const f = useCurrentFrame();
  const slide = interpolate(f, [sec(4), sec(4.6)], [0, 1], { ...clamp, easing: ease });
  const poster = device("phone", interpolate(slide, [0, 1], [960, 520]));
  const check = device("phone", 1000);
  return (
    <AbsoluteFill>
      <Cut a={0} b={10}>
        <Camera
          len={10}
          keys={[
            { at: 2.1, to: 3.6, r: onStage(poster, "poster", "covered", 6), z: 1.7 },
            { at: 4.7, to: 6.3, r: onStage(check, "check", "covered", 8), z: 1.6 },
          ]}
        >
          <Device d={poster} clip="poster" />
          <Device d={check} clip="check" at={4} style={{ opacity: slide, transform: `translateX(${(1 - slide) * 560}px)` }} />
          <div style={{ position: "absolute", left: check.x + check.w + 70, top: STAGE.cy - 130, display: "flex", flexDirection: "column", gap: 22 }}>
            {["No app", "No wallet", "No crypto"].map((t, i) => (
              <Rise key={t} at={6.5 + i * 0.25}>
                <div style={{ padding: "14px 30px", borderRadius: 999, background: D.raised2, boxShadow: `0 0 0 1px ${D.hairline}`, fontSize: 34, fontWeight: 600 }}>
                  <span style={{ color: D.good }}>✓</span> {t}
                </div>
              </Rise>
            ))}
          </div>
        </Camera>
      </Cut>
    </AbsoluteFill>
  );
};

const waText = (facts.ticketMessageBefore as string).replace(/https:\/\/(\S+?\/t\/)\S+/, "$1…").replace("Keep this link:", "\nKeep this link:");
const WhatsApp: React.FC = () => (
  <div style={{ width: 1000, display: "flex", flexDirection: "column", gap: 18 }}>
    <Label style={{ color: "#7fd1a4" }}>WhatsApp · to Amaka</Label>
    <div style={{ alignSelf: "flex-end", maxWidth: 900, padding: "28px 34px", borderRadius: "28px 28px 6px 28px", background: "#1f5c45", color: "#f3f7f2", fontSize: 38, lineHeight: 1.35, whiteSpace: "pre-line", boxShadow: "0 30px 90px rgba(0,0,0,0.5)" }}>
      {waText}
      <div style={{ textAlign: "right", fontSize: 24, color: "rgba(243,247,242,0.6)", marginTop: 8 }}>14:25 ✓✓</div>
    </div>
  </div>
);

const TICKET = device("phone", 650);
const Tickets: React.FC = () => (
  <AbsoluteFill>
    <Cut a={0} b={4.5}>
      <Camera
        len={4.5}
        bounds={WIN}
        keys={[
          { at: 0, r: onStage(WIN, "orders", "form", 10), z: 1.45 },
          { at: markAt("orders", "list") + 0.1, r: onStage(WIN, "orders", "list", 14), z: 1.8 },
        ]}
      >
        <Device d={WIN} clip="orders" />
      </Camera>
    </Cut>
    <Cut a={4.5} b={7}>
      <WhatsApp />
    </Cut>
    <Cut a={7} b={16}>
      <Camera len={9} keys={[{ at: 0.5, to: 3.1, r: onStage(TICKET, "ticket", "ticket", 6), z: 1.9 }]}>
        <Device d={TICKET} clip="ticket" />
        <div style={{ position: "absolute", left: TICKET.x + TICKET.w + 80, top: STAGE.cy - 150, display: "flex", flexDirection: "column", gap: 26, width: 560 }}>
          <Rise at={3.6}>
            <div style={{ padding: "26px 32px", borderRadius: 22, background: D.raised, boxShadow: `0 0 0 1px ${D.hairline}` }}>
              <Label>On the shop's phone</Label>
              <div style={{ fontSize: 38, fontWeight: 600, marginTop: 10 }}>Names and orders</div>
            </div>
          </Rise>
          <Rise at={4.2}>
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

const FullTime: React.FC = () => (
  <AbsoluteFill>
    <Cut a={0} b={2.5}>
      <Camera len={2.5} bounds={WIN} keys={[{ at: 1.2, r: onStage(WIN, "fulltime", "result", 14), z: 1.7 }]}>
        <Device d={WIN} clip="fulltime" />
      </Camera>
    </Cut>
    <Cut a={2.5} b={5.5}>
      <Camera len={3} keys={[{ at: 0.3, r: onStage(PH, "won", "won", 4), z: 2 }]}>
        <Device d={PH} clip="won" />
      </Camera>
    </Cut>
    <Cut a={5.5} b={9}>
      <Camera
        len={3.5}
        keys={[
          { at: 0.1, r: onStage(PH, "redeem", "before", 4), z: 2 },
          { at: markAt("redeem", "used") + 0.1, r: onStage(PH, "redeem", "used", 4), z: 2.1 },
        ]}
      >
        <Device d={PH} clip="redeem" />
      </Camera>
    </Cut>
    <Cut a={9} b={12}>
      <Camera len={3} bounds={WIN} keys={[{ at: markAt("result", "cost"), r: onStage(WIN, "result", "cost", 14), z: 1.75 }]}>
        <Device d={WIN} clip="result" />
      </Camera>
    </Cut>
  </AbsoluteFill>
);

// ---------------------------------------------------------------- 10 – 11 · why Solana, close

const Big: React.FC<{ at: number; text: string; size?: number }> = ({ at, text, size = 84 }) => (
  <Rise at={at}>
    <div style={{ fontSize: size, fontWeight: 700, letterSpacing: "-0.025em" }}>
      <Marked text={text} />
    </div>
  </Rise>
);
const Solana: React.FC = () => (
  <Center gap={44} style={{ alignItems: "flex-start", paddingLeft: 260 }}>
    <Rise at={0}>
      <Label style={{ color: D.accent }}>Why Solana</Label>
    </Rise>
    <Big at={0.2} text="Fees fit a *₦10,000 cover.*" />
    <Big at={2.6} text="*Jupiter* brings the markets." />
    <Big at={5} text="The shop keeps *its own money.*" />
  </Center>
);

const Close: React.FC = () => {
  const out = useOut(4.4, 0.4);
  const logo = useIn(4.7, 0.8);
  return (
    <AbsoluteFill>
      <Center gap={30} style={{ opacity: out, paddingBottom: 60 }}>
        <Big at={0.2} text="Big businesses *cover* their promos." size={92} />
        <Big at={2.4} text="Now the bar down the street *can too.*" size={92} />
      </Center>
      <Center gap={28} style={{ opacity: logo, paddingBottom: 60 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28, transform: `scale(${0.94 + 0.06 * logo})` }}>
          <div style={{ width: 96, height: 96, borderRadius: 26, background: C.purple, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Shield ok size={64} />
          </div>
          <div style={{ fontSize: 150, fontWeight: 700, letterSpacing: "-0.04em" }}>Keeper</div>
        </div>
        <div style={{ fontSize: 46, fontWeight: 600, color: D.accent }}>Prediction-market cover for match-day promos</div>
        <div style={{ fontFamily: mono, fontSize: 40, color: D.ink2 }}>keepercover.vercel.app</div>
        <div style={{ fontSize: 32, color: D.muted }}>Running on live Solana mainnet prices.</div>
      </Center>
    </AbsoluteFill>
  );
};

export const Demo: React.FC = () => {
  loadFonts();
  return (
    <Ground>
      <At beat="hook"><Hook /></At>
      <At beat="brands"><Brands /></At>
      <At beat="bar"><Bar /></At>
      <At beat="idea"><Idea /></At>
      <At beat="price"><Price /></At>
      <At beat="cover"><Cover /></At>
      <At beat="check"><Check /></At>
      <At beat="tickets"><Tickets /></At>
      <At beat="fulltime"><FullTime /></At>
      <At beat="solana"><Solana /></At>
      <At beat="close"><Close /></At>
      <Kinetic lines={CAPTIONS} />
      {assets.music && <Audio src={staticFile("music.wav")} volume={assets.vo ? 0.3 : 0.5} />}
      {assets.vo && <Audio src={staticFile("vo.wav")} volume={1} />}
    </Ground>
  );
};
