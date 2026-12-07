import React from "react";
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import facts from "../../public/shots/facts.json";
import { Ground, Shot, clamp, ease, easeOut, sec, useRise, useT, Laptop } from "../kit";
import { C, FPS, mono, naira, sans } from "../theme";

export const COVER = facts.coverNgn;
export const PAYOUT = facts.payoutNgn;
export const WORST = facts.worstCaseNgn;

// ------------------------------------------------------------------ the two boards (hook)

const Chalk: React.FC<{ s: number }> = ({ s }) => (
  <div style={{ width: 640, transform: `scale(${s})`, transformOrigin: "50% 0" }}>
    <div style={{ display: "flex", justifyContent: "space-between", padding: "0 90px" }}>
      {[0, 1].map((i) => (
        <div key={i} style={{ width: 8, height: 70, background: "linear-gradient(#8d8d8d,#555)" }} />
      ))}
    </div>
    <div style={{ border: "20px solid #7a4a22", borderRadius: 16, background: "#23282b", height: 470, padding: "42px 30px", textAlign: "center", color: "#f1efe6", boxShadow: "0 30px 70px rgba(0,0,0,.5), inset 0 0 70px rgba(0,0,0,.45)", fontFamily: sans }}>
      <div style={{ fontSize: 30, letterSpacing: 8, opacity: 0.8, fontWeight: 600 }}>TONIGHT</div>
      <div style={{ fontSize: 112, fontWeight: 800, lineHeight: 0.95, marginTop: 14, letterSpacing: -3, textShadow: "0 0 2px rgba(255,255,255,.6)" }}>FREE PINT</div>
      <div style={{ fontSize: 52, fontWeight: 600, marginTop: 14, fontStyle: "italic", opacity: 0.92 }}>if England win</div>
      <svg width="86" height="90" viewBox="0 0 86 90" style={{ marginTop: 18 }}>
        <path d="M14 8 H72 L66 82 H20 Z" fill="none" stroke="#f1efe6" strokeWidth="4" strokeLinejoin="round" />
        <path d="M18 30 H68 L66 82 H20 Z" fill="#e7b64a" opacity=".85" />
        <path d="M14 8 H72 L70 28 H16 Z" fill="#f6f1e6" />
      </svg>
    </div>
  </div>
);

const Marker: React.FC<{ s: number }> = ({ s }) => (
  <div style={{ width: 640, transform: `scale(${s})`, transformOrigin: "50% 0" }}>
    <div style={{ display: "flex", justifyContent: "space-between", padding: "0 90px" }}>
      {[0, 1].map((i) => (
        <div key={i} style={{ width: 8, height: 70, background: "linear-gradient(#8d8d8d,#555)" }} />
      ))}
    </div>
    <div style={{ border: "20px solid #3a3a3a", borderRadius: 16, background: "#faf6ea", height: 470, padding: "36px 34px", textAlign: "center", color: "#1f3d2b", boxShadow: "0 30px 70px rgba(0,0,0,.5)", fontFamily: sans }}>
      <div style={{ fontSize: 28, letterSpacing: 7, fontWeight: 700, color: "#c2410c" }}>TODAY · MATCH DAY</div>
      <div style={{ fontSize: 74, fontWeight: 800, lineHeight: 1.0, marginTop: 14, letterSpacing: -2 }}>If Arsenal win,</div>
      <div style={{ fontSize: 74, fontWeight: 800, lineHeight: 1.0, letterSpacing: -2, color: "#0f7b45" }}>your food is free.</div>
      <svg width="420" height="18" viewBox="0 0 420 18" style={{ marginTop: 6 }}>
        <path d="M4 10 Q 30 0 60 10 T 120 10 T 180 10 T 240 10 T 300 10 T 360 10 T 416 10" fill="none" stroke="#c2410c" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <svg width="100" height="70" viewBox="0 0 100 70" style={{ marginTop: 22 }}>
        <ellipse cx="50" cy="38" rx="42" ry="26" fill="#fff" stroke="#1f3d2b" strokeWidth="4" />
        <ellipse cx="50" cy="38" rx="26" ry="15" fill="#e7b64a" stroke="#1f3d2b" strokeWidth="3" />
      </svg>
    </div>
  </div>
);

export const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inL = spring({ frame: f - 4, fps, config: { damping: 18 } });
  const inR = spring({ frame: f - 14, fps, config: { damping: 18 } });
  const rr = f < sec(4) ? 0.4 : f < sec(7) ? 1 : 1;
  const lo = f < sec(4) ? 1 : f < sec(7) ? 0.4 : 1;
  const eq = useT(7, 7.6, easeOut);
  return (
    <Ground>
      <div style={{ position: "absolute", top: 80, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 120, transform: "scale(1.16)", transformOrigin: "50% 0" }}>
        <div style={{ opacity: lo * inL, transform: `translateY(${(1 - inL) * -80}px) rotate(${Math.sin(f / 30) * 0.6}deg) scale(${f < sec(4) ? 1.04 : 1})`, transformOrigin: "50% 0", transition: "none" }}>
          <Tag text="London" />
          <Chalk s={1} />
        </div>
        <div style={{ opacity: rr * inR + (f >= sec(4) ? 0 : 0), transform: `translateY(${(1 - inR) * -80}px) rotate(${Math.sin(f / 30 + 2) * 0.6}deg) scale(${f >= sec(4) && f < sec(7) ? 1.04 : 1})`, transformOrigin: "50% 0" }}>
          <Tag text="Lagos" />
          <Marker s={1} />
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 400, textAlign: "center", opacity: eq, transform: `scale(${0.8 + 0.2 * eq})` }}>
        <span style={{ display: "inline-block", fontFamily: sans, fontWeight: 800, fontSize: 70, color: C.ink, background: C.sand, borderRadius: 99, width: 110, height: 110, lineHeight: "108px", boxShadow: "0 12px 40px rgba(0,0,0,.4)" }}>=</span>
      </div>
    </Ground>
  );
};

const Tag: React.FC<{ text: string }> = ({ text }) => (
  <div style={{ textAlign: "center", fontFamily: sans, fontSize: 30, fontWeight: 700, letterSpacing: 6, color: C.onHeroMuted, textTransform: "uppercase", marginBottom: 14, height: 36 }}>{text}</div>
);

// ------------------------------------------------------------------ problem

const Shield: React.FC<{ size: number; color: string; cross?: boolean; label: string }> = ({ size, color, cross, label }) => (
  <div style={{ textAlign: "center", fontFamily: sans }}>
    <svg width={size} height={size * 1.15} viewBox="0 0 100 115">
      <path d="M50 4 L92 20 V58 C92 84 72 102 50 111 C28 102 8 84 8 58 V20 Z" fill={cross ? "rgba(180,35,24,.15)" : "rgba(139,92,246,.2)"} stroke={color} strokeWidth="6" strokeLinejoin="round" />
      {cross ? <path d="M32 40 L68 78 M68 40 L32 78" stroke={color} strokeWidth="9" strokeLinecap="round" /> : <path d="M30 58 L45 74 L72 40" fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
    <div style={{ fontSize: 40, fontWeight: 700, color, marginTop: 8, letterSpacing: -0.5 }}>{label}</div>
  </div>
);

const Dots: React.FC<{ n: number; color: string }> = ({ n, color }) => (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(10, 34px)", gap: 12 }}>
    {Array.from({ length: 100 }).map((_, i) => (
      <div key={i} style={{ width: 34, height: 34, borderRadius: 99, background: i < n ? color : "rgba(232,220,196,0.12)", transform: `scale(${i < n ? 1 : 0.8})` }} />
    ))}
  </div>
);

export const Problem: React.FC = () => {
  // scene-local seconds: 0 = 10 s on the film
  const f = useCurrentFrame();
  const t = f / FPS;
  const a = t < 4; // chains
  const b = t >= 4 && t < 6; // can't
  const n = Math.round(interpolate(t, [6, 8.6], [0, 100], { ...clamp, easing: ease }));
  const money = useT(9, 9.6, easeOut);
  const fade = (x: number, y: number) => interpolate(t, [x, x + 0.35, y - 0.3, y], [0, 1, 1, 0], clamp);
  return (
    <Ground>
      <div style={{ position: "absolute", inset: 0, top: 0, bottom: 260, display: "grid", placeItems: "center", opacity: fade(0, 4.2) }}>
        <div style={{ display: "flex", gap: 120, alignItems: "center" }}>
          <Shield size={230} color={C.lilac} label="Insured" />
          <div style={{ fontFamily: sans, color: C.white }}>
            <div style={{ fontSize: 88, fontWeight: 800, letterSpacing: -2.5, lineHeight: 1 }}>Big chains<br />insure their<br />promos.</div>
            <div style={{ marginTop: 22, fontSize: 38, color: C.onHeroMuted, fontWeight: 500 }}>Heineken did, for England games.</div>
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", inset: 0, bottom: 260, display: "grid", placeItems: "center", opacity: fade(4, 6.3) }}>
        <div style={{ display: "flex", gap: 120, alignItems: "center" }}>
          <Shield size={230} color="#ff8a7a" cross label="Not insured" />
          <div style={{ fontFamily: sans, color: C.white, fontSize: 88, fontWeight: 800, letterSpacing: -2.5, lineHeight: 1 }}>The bar in<br />Lagos can't.</div>
        </div>
      </div>
      <div style={{ position: "absolute", inset: 0, bottom: 260, display: "flex", alignItems: "center", justifyContent: "center", gap: 110, opacity: interpolate(t, [6, 6.4], [0, 1], clamp) }}>
        <div>
          <Dots n={n} color={C.lilac} />
          <div style={{ marginTop: 20, textAlign: "center", fontFamily: sans, fontSize: 34, color: C.onHeroMuted, fontWeight: 600 }}>100 orders × ₦5,000, all free</div>
        </div>
        <div style={{ width: 660, background: C.card, borderRadius: 30, padding: "40px 48px", boxShadow: "0 30px 80px rgba(0,0,0,.45)", opacity: money, transform: `translateY(${(1 - money) * 40}px) scale(${0.96 + 0.04 * money})`, fontFamily: sans, color: C.ink }}>
          <div style={{ fontSize: 26, letterSpacing: 4, fontWeight: 700, color: C.muted }}>WITHOUT COVER</div>
          <div style={{ fontSize: 112, fontWeight: 800, letterSpacing: -4, lineHeight: 1.05, marginTop: 6 }}>{naira(WORST)}</div>
          <div style={{ fontSize: 32, color: C.muted, marginTop: 8, lineHeight: 1.25 }}>If Arsenal win, every order is free. That's the whole bill, in one night.</div>
        </div>
      </div>
    </Ground>
  );
};

// ------------------------------------------------------------------ idea: what cover means

const Row: React.FC<{ k: string; v: string; on: boolean; strong?: boolean; tone?: string }> = ({ k, v, on, strong, tone }) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "13px 14px", margin: "0 -14px", borderRadius: 12, background: on ? C.purpleWash : "transparent", borderBottom: strong ? "none" : `1.5px solid ${on ? "transparent" : C.line}`, fontSize: strong ? 40 : 32, fontWeight: strong ? 800 : 600, color: C.ink }}>
    <span style={{ color: strong ? C.ink : C.muted, fontWeight: strong ? 800 : 500 }}>{k}</span>
    <span style={{ color: tone ?? C.ink }}>{v}</span>
  </div>
);

export const WinLose: React.FC<{ hot: "none" | "win" | "lose"; row: number; win?: number; lose?: number }> = ({ hot, row, win = 1, lose = 1 }) => (
  <div style={{ display: "flex", gap: 40, fontFamily: sans }}>
    <div style={{ width: 760, opacity: win, background: C.card, borderRadius: 30, padding: "30px 40px 24px", border: `4px solid ${hot === "win" ? C.purple : C.line}`, boxShadow: hot === "win" ? "0 0 70px rgba(139,92,246,.45)" : "none" }}>
      <div style={{ fontSize: 38, fontWeight: 800, color: C.purpleInk, marginBottom: 10 }}>If Arsenal win</div>
      <Row k="You refund 100 orders" v={"−" + naira(WORST)} on={hot === "win" && row === 0} />
      <Row k="The cover pays you" v={"+" + naira(PAYOUT)} on={hot === "win" && row === 1} tone={C.purpleInk} />
      <Row k="You paid for the cover" v={"−" + naira(COVER)} on={hot === "win" && row === 2} />
      <Row k="Your cost" v={"about " + naira(COVER)} on={hot === "win" && row === 3} strong />
    </div>
    <div style={{ width: 760, opacity: lose, background: C.card, borderRadius: 30, padding: "30px 40px 24px", border: `4px solid ${hot === "lose" ? C.purple : C.line}`, boxShadow: hot === "lose" ? "0 0 70px rgba(139,92,246,.45)" : "none" }}>
      <div style={{ fontSize: 38, fontWeight: 800, color: C.ink, marginBottom: 10 }}>If Arsenal don't win</div>
      <Row k="You refund nobody" v="₦0" on={hot === "lose" && row === 0} />
      <Row k="The cover pays nothing" v="₦0" on={hot === "lose" && row === 1} />
      <Row k="You paid for the cover" v={"−" + naira(COVER)} on={hot === "lose" && row === 2} />
      <Row k="Your cost" v={"about " + naira(COVER)} on={hot === "lose" && row === 3} strong />
    </div>
  </div>
);

export const Idea: React.FC = () => {
  // scene-local: 0 = 26 s
  const f = useCurrentFrame();
  const t = f / FPS;
  const show = (x: number, y: number) => interpolate(t, [x, x + 0.4, y - 0.35, y], [0, 1, 1, 0], clamp);
  const hero = show(0.0, 2.4);
  const price = show(2.2, 5.3);
  const promise = show(5.1, 10.3);
  const cards = interpolate(t, [10, 10.5], [0, 1], clamp);
  const hot = t < 13 ? "win" : t < 17 ? "lose" : "none";
  const row = t < 11.3 ? 0 : t < 12 ? 1 : t < 12.6 ? 2 : t < 13 ? 3 : t < 14.2 ? 1 : t < 15.5 ? 0 : t < 16.2 ? 2 : 3;
  const never = useT(17.6, 18.3, easeOut);
  return (
    <Ground>
      {/* 26–28.4: the real site's headline */}
      <div style={{ position: "absolute", left: 360, top: 90, width: 1200, height: 640, opacity: hero, transform: `scale(${1 + (1 - hero) * 0.04})` }}>
        <Laptop w={1200} h={560} url="promo-cover.vercel.app" demo={false}>
          <Shot src="shots/landing-hero.png" w={1440} h={900} fw={1200} fh={560} cam={[[0, 720, 270, 1.0], [2.4, 720, 250, 1.12]]} />
        </Laptop>
      </div>
      {/* 28–31: the fixed amount */}
      <div style={{ position: "absolute", inset: 0, bottom: 260, display: "grid", placeItems: "center", opacity: price }}>
        <div style={{ textAlign: "center", fontFamily: sans, color: C.white }}>
          <div style={{ fontSize: 44, color: C.onHeroMuted, fontWeight: 600 }}>Before kickoff, pay once</div>
          <div style={{ fontSize: 220, fontWeight: 800, letterSpacing: -9, lineHeight: 1.05, marginTop: 8 }}>{naira(COVER)}</div>
          <div style={{ fontSize: 40, color: C.lilac, fontWeight: 700 }}>a fixed amount, set by the market's price</div>
        </div>
      </div>
      {/* 31–36: the promise */}
      <div style={{ position: "absolute", inset: 0, bottom: 260, display: "grid", placeItems: "center", opacity: promise }}>
        <div style={{ display: "flex", alignItems: "center", gap: 70, fontFamily: sans, color: C.white }}>
          <div style={{ width: 520, background: C.card, borderRadius: 30, padding: "34px 40px", color: C.ink }}>
            <div style={{ fontSize: 26, letterSpacing: 4, fontWeight: 700, color: C.muted }}>THE PROMISE</div>
            <div style={{ fontSize: 66, fontWeight: 800, letterSpacing: -2, lineHeight: 1.05, marginTop: 10 }}>If Arsenal win,</div>
            <div style={{ fontSize: 66, fontWeight: 800, letterSpacing: -2, color: C.purpleInk }}>you get paid.</div>
          </div>
          <svg width="110" height="40" viewBox="0 0 110 40"><path d="M4 20 H96 M78 5 L98 20 L78 35" stroke={C.lilac} strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <div style={{ fontSize: 190, fontWeight: 800, letterSpacing: -7, lineHeight: 1 }}>{naira(PAYOUT)}<div style={{ fontSize: 40, color: C.onHeroMuted, fontWeight: 600, letterSpacing: 0, marginTop: 6 }}>about half a million naira</div></div>
        </div>
      </div>
      {/* 36–48: the two cards */}
      <div style={{ position: "absolute", inset: 0, bottom: 240, top: 0, display: "grid", placeItems: "center", opacity: cards }}>
        <div style={{ marginTop: -20 }}>
          <div style={{ textAlign: "center", fontFamily: sans, color: C.onHero, fontSize: 40, fontWeight: 700, marginBottom: 26, letterSpacing: -0.8 }}>You pay {naira(COVER)} up front. Whatever happens, that's the most you lose.</div>
          <WinLose hot={hot as "win" | "lose" | "none"} row={row} />
          <div style={{ textAlign: "center", marginTop: 34, fontFamily: sans, fontSize: 52, fontWeight: 800, color: C.white, opacity: never, transform: `scale(${0.94 + 0.06 * never})` }}>
            Out {naira(COVER)}. <span style={{ color: "#ff8a7a", textDecoration: "line-through", textDecorationThickness: 6 }}>Never {naira(WORST)}.</span>
          </div>
        </div>
      </div>
    </Ground>
  );
};

// ------------------------------------------------------------------ "if they'd lost" (settle)

export const Lost: React.FC = () => {
  const r = useRise(0.1);
  return (
    <Ground>
      <div style={{ position: "absolute", inset: 0, bottom: 240, display: "grid", placeItems: "center" }}>
        <div style={{ ...r }}>
          <div style={{ textAlign: "center", fontFamily: sans, color: C.onHero, fontSize: 44, fontWeight: 700, marginBottom: 26 }}>If Arsenal hadn't won</div>
          <div style={{ width: 860, margin: "0 auto", background: C.card, borderRadius: 30, padding: "30px 44px", fontFamily: sans, color: C.ink }}>
            <Row k="You refund nobody" v="₦0" on={false} />
            <Row k="The cover pays nothing" v="₦0" on={false} />
            <Row k="You paid for the cover" v={"−" + naira(COVER)} on={false} />
            <Row k="Your cost" v={"about " + naira(COVER)} on strong />
            <div style={{ fontSize: 34, fontWeight: 700, color: C.purpleInk, marginTop: 14 }}>No refunds are owed. You still had a packed shop.</div>
          </div>
        </div>
      </div>
    </Ground>
  );
};

// ------------------------------------------------------------------ WhatsApp-style message (ticket arriving)

export const WhatsApp: React.FC<{ at?: number }> = ({ at = 0 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: f - sec(at), fps, config: { damping: 14, stiffness: 140 } });
  const msg = facts.ticketMessageBefore.split("Keep this link:")[0].trim();
  return (
    <div style={{ width: 640, borderRadius: 34, overflow: "hidden", background: "#e5ddd5", boxShadow: "0 40px 90px rgba(0,0,0,.5)", fontFamily: sans }}>
      <div style={{ background: "#075e54", color: "#fff", padding: "20px 28px", display: "flex", alignItems: "center", gap: 18 }}>
        <div style={{ width: 56, height: 56, borderRadius: 99, background: "#25d366", display: "grid", placeItems: "center", fontSize: 30, fontWeight: 800 }}>A</div>
        <div><div style={{ fontSize: 30, fontWeight: 700 }}>Amaka</div><div style={{ fontSize: 20, opacity: 0.8 }}>WhatsApp · sent from the shop</div></div>
      </div>
      <div style={{ padding: "34px 26px 40px", minHeight: 340 }}>
        <div style={{ marginLeft: "auto", width: 530, background: "#dcf8c6", borderRadius: "22px 22px 4px 22px", padding: "20px 24px", color: "#111", fontSize: 29, lineHeight: 1.3, opacity: p, transform: `translateY(${(1 - p) * 50}px) scale(${0.9 + 0.1 * p})`, boxShadow: "0 2px 6px rgba(0,0,0,.15)" }}>
          {msg} <span style={{ color: "#0a66c2" }}>Keep this link:</span>
          <div style={{ marginTop: 10, background: "#fff", borderRadius: 14, padding: "12px 16px", color: "#0a66c2", fontFamily: mono, fontSize: 22, wordBreak: "break-all" }}>promo-cover.vercel.app/t/eyJ2IjoxLCJw…</div>
          <div style={{ textAlign: "right", fontSize: 19, color: "#667", marginTop: 6 }}>13:25 ✓✓</div>
        </div>
      </div>
    </div>
  );
};

// ------------------------------------------------------------------ names stay on the phone, never on-chain

export const OnChain: React.FC = () => {
  const a = useRise(0.1);
  const b = useRise(1.6);
  const c = useT(3.6, 4.4, easeOut);
  return (
    <Ground>
      <div style={{ position: "absolute", inset: 0, bottom: 250, display: "flex", alignItems: "center", justifyContent: "center", gap: 90, fontFamily: sans }}>
        <div style={{ ...a, width: 640, background: C.card, borderRadius: 30, padding: "34px 44px", color: C.ink }}>
          <div style={{ fontSize: 26, letterSpacing: 4, fontWeight: 700, color: C.muted }}>ON THE SHOP'S PHONE</div>
          {["Amaka · ₦5,000", "Tunde · ₦1,500", "Chidi · ₦5,000"].map((x) => (
            <div key={x} style={{ fontSize: 40, fontWeight: 700, padding: "12px 0", borderBottom: `1.5px solid ${C.line}` }}>{x}</div>
          ))}
          <div style={{ fontSize: 30, color: C.muted, marginTop: 14 }}>Names and amounts. Stay in the browser.</div>
        </div>
        <div style={{ width: 150, textAlign: "center", opacity: c }}>
          <svg width="150" height="150" viewBox="0 0 150 150"><circle cx="75" cy="75" r="62" fill="none" stroke="#ff8a7a" strokeWidth="10" /><path d="M32 118 L118 32" stroke="#ff8a7a" strokeWidth="10" strokeLinecap="round" /></svg>
        </div>
        <div style={{ ...b, width: 640, background: C.forest, border: `3px solid ${C.purple}`, borderRadius: 30, padding: "34px 44px", color: C.white }}>
          <div style={{ fontSize: 26, letterSpacing: 4, fontWeight: 700, color: C.onHeroMuted }}>ON SOLANA</div>
          <div style={{ fontSize: 40, fontWeight: 700, padding: "12px 0", borderBottom: "1.5px solid rgba(232,220,196,.25)" }}>Free if Arsenal win</div>
          <div style={{ fontSize: 40, fontWeight: 700, padding: "12px 0", borderBottom: "1.5px solid rgba(232,220,196,.25)" }}>Orders from ₦3,000</div>
          <div style={{ fontSize: 40, fontWeight: 700, padding: "12px 0" }}>A hash of the terms</div>
          <div style={{ fontSize: 30, color: C.lilac, marginTop: 14, fontWeight: 600 }}>No names. No phone numbers.</div>
        </div>
      </div>
    </Ground>
  );
};

// ------------------------------------------------------------------ why Solana and the close (words on screen)

const Big: React.FC<{ children: React.ReactNode; from: number; to: number; size?: number; top?: number }> = ({ children, from, to, size = 120, top }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const o = interpolate(t, [from, from + 0.4, to - 0.3, to], [0, 1, 1, 0], clamp);
  const y = interpolate(t, [from, from + 0.5], [26, 0], { ...clamp, easing: easeOut });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: top ?? 0, bottom: top === undefined ? 0 : undefined, display: "grid", placeItems: "center", opacity: o, transform: `translateY(${y}px)`, fontFamily: sans, fontSize: size, fontWeight: 800, letterSpacing: -size / 30, lineHeight: 1.08, color: C.white, textAlign: "center", padding: "0 140px" }}>
      <div>{children}</div>
    </div>
  );
};
const Lit: React.FC<{ children: React.ReactNode }> = ({ children }) => <span style={{ color: C.lilac }}>{children}</span>;

export const Solana: React.FC = () => {
  // 0 = 144 s
  const f = useCurrentFrame();
  const t = f / FPS;
  const mark = interpolate(t, [0, 0.5], [0, 1], clamp);
  return (
    <Ground tone="mid">
      <div style={{ position: "absolute", top: 70, left: 0, right: 0, textAlign: "center", fontFamily: sans, fontSize: 38, fontWeight: 700, color: C.onHeroMuted, letterSpacing: 8, opacity: mark }}>WHY SOLANA</div>
      <Big from={0.1} to={2}>Why <Lit>Solana?</Lit></Big>
      <Big from={2.1} to={7} size={104}>Covers cost tens of dollars,<br />so fees must be<br /><Lit>fractions of a cent.</Lit></Big>
      <Big from={7.1} to={10} size={112}><Lit>Jupiter</Lit> brings<br />football markets here.</Big>
      <Big from={10.1} to={12} size={120}>The shop keeps<br /><Lit>its own money.</Lit></Big>
      <Big from={12.1} to={15.9} size={104}>And the promise is <Lit>public:</Lit><br />any phone can check it.</Big>
    </Ground>
  );
};

export const Close: React.FC = () => {
  // 0 = 160 s
  const f = useCurrentFrame();
  const t = f / FPS;
  const logo = interpolate(t, [6.4, 7.0], [0, 1], clamp);
  return (
    <Ground tone="mid">
      <Big from={0.1} to={3} size={128}>Big brands <Lit>insure</Lit><br />their promos.</Big>
      <Big from={3.1} to={6.2} size={128}>Now the bar down<br />the street <Lit>can too.</Lit></Big>
      <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", opacity: logo, transform: `scale(${0.96 + 0.04 * logo})` }}>
        <div style={{ textAlign: "center", fontFamily: sans, color: C.white }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 30 }}>
            <div style={{ width: 120, height: 120, borderRadius: 30, background: C.sand, display: "grid", placeItems: "center" }}><div style={{ width: 54, height: 54, borderRadius: 99, background: C.purple }} /></div>
            <div style={{ fontSize: 170, fontWeight: 800, letterSpacing: -7 }}>Keeper</div>
          </div>
          <div style={{ fontSize: 64, fontWeight: 700, color: C.sand, marginTop: 30, letterSpacing: -1 }}>promo-cover.vercel.app</div>
          <div style={{ fontSize: 40, fontWeight: 600, color: C.lilac, marginTop: 26 }}>Running on live Solana mainnet prices</div>
          <div style={{ display: "inline-block", marginTop: 34, fontSize: 28, fontWeight: 700, color: C.lilac, border: `2px solid ${C.lilac}`, borderRadius: 99, padding: "6px 22px" }}>Demo · no money moves</div>
        </div>
      </div>
    </Ground>
  );
};
