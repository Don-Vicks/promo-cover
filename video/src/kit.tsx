import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import facts from "../public/shots/facts.json";
import { C, FPS, mono, sans } from "./theme";

export const sec = (s: number) => Math.round(s * FPS);
/** The music runs at 120 bpm with the film's clock on its grid: snap a time to the nearest beat (0.5 s). */
export const onBeat = (s: number) => Math.round(s * 2) / 2;
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const ease = Easing.bezier(0.45, 0, 0.2, 1);

/** The dark film palette: Keeper's forest, near black, with sand ink and a lilac accent. */
export const D = {
  ground: "#0d1610",
  raised: "#15231a",
  raised2: "#1b2d21",
  hairline: "#2a3d30",
  ink: "#efe7d6",
  ink2: "#c9c0ad",
  muted: "#8f9a8c",
  accent: C.lilac,
  purple: C.purple,
  good: "#7fd1a4",
  bad: "#f08a7a",
};

/** Spring 0→1 from `at` seconds (scene clock). */
export const useIn = (at: number, dur = 0.45) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: f - sec(onBeat(at)), fps, config: { damping: 18, stiffness: 190, mass: 0.7 }, durationInFrames: sec(Math.min(dur, 0.5)) });
};
/** 1 until `at` seconds, then fades to 0 over `dur`. */
export const useOut = (at: number, dur = 0.3) => {
  const f = useCurrentFrame();
  return interpolate(f, [sec(onBeat(at)), sec(onBeat(at) + dur)], [1, 0], clamp);
};
/** Rises in at `at`, fades out at `out` (seconds, scene clock). */
export const Rise: React.FC<{ at: number; out?: number; dy?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ at, out = 1e6, dy = 28, style, children }) => {
  const i = useIn(at);
  const o = useOut(out);
  return <div style={{ opacity: i * o, transform: `translateY(${(1 - i) * dy}px)`, ...style }}>{children}</div>;
};

export const Ground: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: D.ground, fontFamily: sans, color: D.ink }}>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 55% at 50% 38%, rgba(60,110,78,0.22), transparent 70%)" }} />
    {children}
  </AbsoluteFill>
);

/** `*lit*` words in the accent colour. */
export const Marked: React.FC<{ text: string; color?: string }> = ({ text, color = D.accent }) => (
  <>
    {text.split("*").map((p, i) => (i % 2 ? <span key={i} style={{ color }}>{p}</span> : <React.Fragment key={i}>{p}</React.Fragment>))}
  </>
);

type Cap = { from: number; to: number; text: string; onScreen?: boolean };

/** One line at a time, low and big, the words rising in as spoken and the key words lit (as Aftercall). */
export const Kinetic: React.FC<{ lines: Cap[] }> = ({ lines }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / FPS;
  const l = lines.find((x) => !x.onScreen && t >= x.from && t < x.to);
  if (!l) return null;
  const start = sec(l.from);
  const out = interpolate(f, [sec(l.to) - 5, sec(l.to)], [1, 0], clamp);
  let lit = false;
  const words = l.text.split(" ").map((w) => {
    if (w.startsWith("*")) lit = true;
    const word = { w: w.replace(/\*/g, ""), lit };
    if (w.replace(/[.,:!?]+$/, "").endsWith("*")) lit = false;
    return word;
  });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 930, height: 80, display: "flex", justifyContent: "center", alignItems: "center", opacity: out }}>
      <div style={{ fontFamily: sans, fontWeight: 600, fontSize: 54, letterSpacing: "-0.01em", lineHeight: 1, whiteSpace: "nowrap", textShadow: "0 2px 18px rgba(0,0,0,0.85)" }}>
        {words.map((x, i) => {
          const s = spring({ frame: f - start - i * 1.8, fps, config: { damping: 200 }, durationInFrames: 14 });
          return (
            <span key={i} style={{ display: "inline-block", marginRight: "0.27em", color: x.lit ? D.accent : D.ink, opacity: s, transform: `translateY(${(1 - s) * 22}px)` }}>
              {x.w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- real app crops

type Rect = { x: number; y: number; w: number; h: number };
const RECTS = facts.rects as unknown as Record<string, { vp: { w: number; h: number } }>;

/**
 * One element of a real screenshot (public/shots/<name>.png), cropped to `r` (CSS px of the page) and shown
 * `width` px wide: rounded, lifted, no dimming. A gentle push-in over `push` seconds.
 */
export const Crop: React.FC<{ name: string; r: Rect; width: number; push?: number; radius?: number; style?: React.CSSProperties }> = ({ name, r, width, push = 4, radius = 22, style }) => {
  const f = useCurrentFrame();
  const vp = RECTS[name]?.vp ?? { w: 1440, h: 900 };
  const k = width / r.w;
  const z = interpolate(f, [0, sec(push)], [1, 1.035], { ...clamp, easing: ease });
  return (
    <div
      style={{
        width,
        height: r.h * k,
        borderRadius: radius,
        overflow: "hidden",
        position: "relative",
        background: C.sand,
        boxShadow: `0 0 0 1px rgba(232,220,196,0.18), 0 40px 120px rgba(0,0,0,0.55)`,
        ...style,
      }}
    >
      <div style={{ position: "absolute", inset: 0, transform: `scale(${z})`, transformOrigin: "50% 50%" }}>
        <Img src={staticFile(`shots/${name}.png`)} style={{ position: "absolute", left: -r.x * k, top: -r.y * k, width: vp.w * k, height: vp.h * k, maxWidth: "none" }} />
      </div>
    </div>
  );
};

/** A phone: bezel and the top `screenH` CSS px of a phone screenshot (390 wide), at `screenW`. */
export const Phone: React.FC<{ name: string; screenW: number; screenH?: number; top?: number; style?: React.CSSProperties }> = ({ name, screenW, screenH = 640, top = 0, style }) => {
  const k = screenW / 390;
  const bezel = 14;
  return (
    <div style={{ width: screenW + bezel * 2, padding: bezel, borderRadius: 64, background: "#070b08", boxShadow: `0 0 0 2px #34463a, 0 0 0 5px #0f1812, 0 50px 140px rgba(0,0,0,0.6)`, ...style }}>
      <div style={{ position: "relative", width: screenW, height: screenH * k, borderRadius: 50, overflow: "hidden", background: C.sand }}>
        <Img src={staticFile(`shots/${name}.png`)} style={{ position: "absolute", left: 0, top: -top * k, width: screenW, maxWidth: "none" }} />
      </div>
    </div>
  );
};

/** The demo label every piece of app footage carries (some screens don't show the app's own badge). */
export const DemoTag: React.FC<{ style?: React.CSSProperties }> = ({ style }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 10, padding: "8px 18px", borderRadius: 999, background: "rgba(196,181,253,0.12)", boxShadow: "0 0 0 1px rgba(196,181,253,0.35)", fontFamily: mono, fontSize: 22, color: D.accent, ...style }}>
    <span style={{ width: 9, height: 9, borderRadius: 5, background: D.accent }} />
    Demo · no money moves
  </div>
);

export const Label: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ fontFamily: mono, fontSize: 24, letterSpacing: "0.08em", textTransform: "uppercase", color: D.muted, ...style }}>{children}</div>
);

/** A shield badge: ✓ covered or ✗ not. */
export const Shield: React.FC<{ ok: boolean; size?: number; pop?: number }> = ({ ok, size = 64, pop = 1 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" style={{ transform: `scale(${pop})` }}>
    <path d="M32 4 L56 13 V31 C56 46 45 56 32 60 C19 56 8 46 8 31 V13 Z" fill={ok ? "rgba(127,209,164,0.16)" : "rgba(240,138,122,0.14)"} stroke={ok ? D.good : D.bad} strokeWidth="3" />
    {ok ? <path d="M21 32 L29 40 L44 24" fill="none" stroke={D.good} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /> : <path d="M23 23 L41 41 M41 23 L23 41" stroke={D.bad} strokeWidth="5" strokeLinecap="round" />}
  </svg>
);
