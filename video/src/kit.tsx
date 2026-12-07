import React from "react";
import { AbsoluteFill, Easing, Freeze, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import clips from "../public/clips/clips.json";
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

/** One line at a time, low and big, the words rising in as spoken and the key words lit. */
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

// ---------------------------------------------------------------- the real app, screen-recorded

/** Screen recordings of the live app in demo mode (scripts/record.mjs): public/clips/<name>.mp4 + clips.json. */
type Box = { x: number; y: number; w: number; h: number };
type ClipMeta = {
  device: "browser" | "phone";
  w: number;
  h: number;
  frames: number;
  url: string;
  marks: Record<string, Box & { f: number }>;
  taps: { f: number; x: number; y: number }[];
  pointer: number[][];
};
const CLIPS = clips as unknown as Record<string, ClipMeta>;
export type ClipName = keyof typeof clips;

/** The band above the captions (bottom ~150 px stay clear): every app device lives on this stage. */
export const STAGE = { w: 1920, h: 930, cx: 960, cy: 452 };
const BAR = 44; // browser title bar
const BEZEL = 13; // phone bezel

/** Where a device sits on the stage: outer box (x, y, w, h), its screen's corner (sx, sy) and CSS px → stage px (k). */
export type Dev = { kind: "browser" | "phone"; x: number; y: number; w: number; h: number; sx: number; sy: number; k: number; vw: number; vh: number };
export const device = (kind: Dev["kind"], cx: number = STAGE.cx, cy: number = STAGE.cy, k = kind === "browser" ? 1.08 : 0.95): Dev => {
  const [vw, vh] = kind === "browser" ? [1200, 720] : [390, 844];
  const w = kind === "browser" ? vw * k : vw * k + 2 * BEZEL;
  const h = kind === "browser" ? vh * k + BAR : vh * k + 2 * BEZEL;
  const x = cx - w / 2;
  const y = cy - h / 2;
  return { kind, x, y, w, h, sx: kind === "browser" ? x : x + BEZEL, sy: kind === "browser" ? y + BAR : y + BEZEL, k, vw, vh };
};
/** A recorded mark (page CSS px) as a stage box, `pad` CSS px larger all round. */
export const onStage = (d: Dev, clip: ClipName, mark: string, pad = 0): Box => {
  const m = CLIPS[clip].marks[mark];
  if (!m) throw new Error(`no mark ${String(clip)}.${mark}`);
  return { x: d.sx + (m.x - pad) * d.k, y: d.sy + (m.y - pad) * d.k, w: (m.w + 2 * pad) * d.k, h: (m.h + 2 * pad) * d.k };
};

/** When (clip seconds) the recorder marked `mark`: the moment it was on screen. */
export const markAt = (clip: ClipName, mark: string) => (CLIPS[clip].marks[mark]?.f ?? 0) / FPS;

/** The recording, from `at` seconds (clip time 0), holding its first and last frames outside that, plus the pointer. */
const Screen: React.FC<{ d: Dev; clip: ClipName; at: number }> = ({ d, clip, at }) => {
  const f = useCurrentFrame();
  const m = CLIPS[clip];
  const start = sec(at);
  const live = f >= start && f < start + m.frames;
  const cf = Math.max(0, Math.min(m.frames - 1, f - start));
  return (
    <div style={{ position: "absolute", left: d.sx - d.x, top: d.sy - d.y, width: d.vw * d.k, height: d.vh * d.k, overflow: "hidden", background: C.sand, borderRadius: d.kind === "phone" ? 47 : "0 0 14px 14px" }}>
      <Freeze frame={start + cf} active={!live}>
        <Sequence from={start} layout="none">
          <OffthreadVideo src={staticFile(`clips/${String(clip)}.mp4`)} muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
        </Sequence>
      </Freeze>
      <div style={{ position: "absolute", left: 0, top: 0, width: d.vw, height: d.vh, transform: `scale(${d.k})`, transformOrigin: "0 0", pointerEvents: "none" }}>
        <Pointer m={m} cf={cf} />
      </div>
      {d.kind === "phone" && <div style={{ position: "absolute", top: 11, left: "50%", width: 104, height: 30, marginLeft: -52, borderRadius: 15, background: "#050806" }} />}
    </div>
  );
};

/** The pointer from the recording (page CSS px): an arrow on the desktop, a fingertip on the phone; a ripple on every tap. */
const Pointer: React.FC<{ m: ClipMeta; cf: number }> = ({ m, cf }) => {
  const P = m.pointer;
  const phone = m.device === "phone";
  const ripples = m.taps
    .filter((t) => cf >= t.f && cf < t.f + 18)
    .map((t, i) => {
      const k = (cf - t.f) / 18;
      const r = (phone ? 14 : 8) + k * (phone ? 34 : 26);
      return (
        <div
          key={i}
          style={{ position: "absolute", left: t.x - r, top: t.y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", border: `${phone ? 3 : 2.5}px solid rgba(139,92,246,${0.85 * (1 - k)})`, background: `rgba(139,92,246,${0.18 * (1 - k)})` }}
        />
      );
    });
  if (!phone) {
    const [x, y, d] = P[cf] ?? P[P.length - 1];
    return (
      <>
        {ripples}
        <svg width={22} height={32} viewBox="0 0 14 21" style={{ position: "absolute", left: x - 1.5, top: y - 1, transform: `scale(${d ? 0.88 : 1})`, transformOrigin: "1.5px 1px", filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.35))", overflow: "visible" }}>
          <path d="M1 1 L1 17.2 L5 13.6 L7.7 19.8 L10.4 18.7 L7.8 12.6 L13 12.6 Z" fill="#fff" stroke="#111" strokeWidth={1.1} strokeLinejoin="round" />
        </svg>
      </>
    );
  }
  // The fingertip shows while pressed or dragging, fading in and out over a few frames.
  let o = 0;
  let at = P[cf];
  for (let j = -6; j <= 9; j++) {
    const q = P[cf + j];
    if (!q?.[2]) continue;
    const w = j <= 0 ? 1 - -j / 7 : 1 - j / 10;
    if (w > o) [o, at] = [w, q];
  }
  if (!at || o <= 0) return <>{ripples}</>;
  const [x, y] = at;
  return (
    <>
      {ripples}
      <div style={{ position: "absolute", left: x - 21, top: y - 21, width: 42, height: 42, borderRadius: "50%", opacity: o, background: "radial-gradient(circle at 45% 40%, rgba(255,255,255,0.75), rgba(230,225,215,0.45) 60%, rgba(120,110,100,0.25))", boxShadow: "0 0 0 2px rgba(255,255,255,0.85), 0 6px 18px rgba(0,0,0,0.3)" }} />
    </>
  );
};

/** A device on the stage: a browser window (owner's builder and dashboard) or a phone (customer and shop floor), playing `clip` from `at`. */
export const Device: React.FC<{ d: Dev; clip: ClipName; at?: number; style?: React.CSSProperties }> = ({ d, clip, at = 0, style }) => {
  const shadow = "0 50px 140px rgba(0,0,0,0.6), 0 12px 40px rgba(0,0,0,0.35)";
  if (d.kind === "phone")
    return (
      <div style={{ position: "absolute", left: d.x, top: d.y, width: d.w, height: d.h, borderRadius: 60, background: "#070b08", boxShadow: `0 0 0 2px #34463a, 0 0 0 5px #0f1812, ${shadow}`, ...style }}>
        <Screen d={d} clip={clip} at={at} />
      </div>
    );
  return (
    <div style={{ position: "absolute", left: d.x, top: d.y, width: d.w, height: d.h, borderRadius: 14, background: "#1c2420", boxShadow: `0 0 0 1px rgba(232,220,196,0.16), ${shadow}`, ...style }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: BAR, display: "flex", alignItems: "center", padding: "0 18px" }}>
        <div style={{ display: "flex", gap: 8 }}>
          {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
            <span key={c} style={{ width: 13, height: 13, borderRadius: 7, background: c }} />
          ))}
        </div>
        <div style={{ position: "absolute", left: "50%", transform: "translateX(-50%)", width: 520, height: 28, borderRadius: 8, background: "#111714", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontFamily: sans, fontSize: 15, color: D.ink2 }}>
          <svg width={11} height={13} viewBox="0 0 11 13">
            <rect x={1} y={5.5} width={9} height={7} rx={1.5} fill={D.muted} />
            <path d="M3 5.5 V4 a2.5 2.5 0 0 1 5 0 V5.5" fill="none" stroke={D.muted} strokeWidth={1.4} />
          </svg>
          {CLIPS[clip].url}
        </div>
      </div>
      <Screen d={d} clip={clip} at={at} />
    </div>
  );
};

/**
 * The camera over the stage: a slow push-in for the whole cut, and zooms to key boxes (stage px). Each key eases in
 * from wherever the camera is at `at` seconds; with `to`, it eases back out to where it came from. `bounds` (usually
 * the device) keeps a zoomed view from drifting past its edges. Everything is clipped to the stage, so the caption band stays clear.
 */
export type Key = { at: number; to?: number; r: Box; z?: number };
type Cam = { cx: number; cy: number; z: number };
export const Camera: React.FC<{ len: number; keys?: Key[]; push?: number; bounds?: Box; children: React.ReactNode }> = ({ len, keys = [], push = 0.035, bounds, children }) => {
  const t = useCurrentFrame() / FPS;
  const base: Cam = { cx: STAGE.cx, cy: STAGE.h / 2, z: 1 };
  const aim = (k: Key): Cam => {
    const z = Math.max(1, Math.min(k.z ?? 1.8, (0.8 * STAGE.w) / k.r.w, (0.8 * STAGE.h) / k.r.h));
    let cx = k.r.x + k.r.w / 2;
    let cy = k.r.y + k.r.h / 2;
    if (bounds) {
      const hw = STAGE.w / 2 / z;
      const hh = STAGE.h / 2 / z;
      cx = bounds.w > 2 * hw ? Math.max(bounds.x + hw, Math.min(bounds.x + bounds.w - hw, cx)) : bounds.x + bounds.w / 2;
      cy = bounds.h > 2 * hh ? Math.max(bounds.y + hh, Math.min(bounds.y + bounds.h - hh, cy)) : bounds.y + bounds.h / 2;
    }
    return { cx, cy, z };
  };
  const mix = (a: Cam, b: Cam, w: number): Cam => ({ cx: a.cx + (b.cx - a.cx) * w, cy: a.cy + (b.cy - a.cy) * w, z: Math.exp(Math.log(a.z) + (Math.log(b.z) - Math.log(a.z)) * w) });
  const prog = (from: number, dur: number) => ease(Math.max(0, Math.min(1, (t - from) / dur)));
  let s = base;
  for (const k of [...keys].sort((a, b) => a.at - b.at)) {
    if (t < k.at) break;
    const before = s;
    s = mix(before, aim(k), prog(k.at, 0.7));
    if (k.to !== undefined && t > k.to) s = mix(s, before, prog(k.to, 0.6));
  }
  const z = s.z * (1 + push * interpolate(t, [0, len], [0, 1], { ...clamp, easing: ease }));
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: STAGE.w, height: STAGE.h, overflow: "hidden", WebkitMaskImage: "linear-gradient(to bottom, #000 calc(100% - 60px), transparent)", maskImage: "linear-gradient(to bottom, #000 calc(100% - 60px), transparent)" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: STAGE.w, height: STAGE.h, transformOrigin: "0 0", transform: `translate(${STAGE.cx - s.cx * z}px, ${STAGE.h / 2 - s.cy * z}px) scale(${z})` }}>{children}</div>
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

/** The headline of each app shot, at the top, as in Aftercall's film: what the shot proves, in a few words. It sits on
 *  a band of the ground colour so it stays readable over a zoomed screen. `at` is seconds on the whole film; an empty
 *  text ends the previous line. */
export const Headline: React.FC<{ lines: { at: number; text: string }[] }> = ({ lines }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const live = lines.findIndex((l, i) => f >= sec(l.at) && f < sec(lines[i + 1]?.at ?? 1e9));
  const cur = lines[live];
  const band = cur?.text ? Math.min(interpolate(f, [sec(cur.at), sec(cur.at) + 8], [0, 1], clamp), interpolate(f, [sec(lines[live + 1]?.at ?? 1e9) - 8, sec(lines[live + 1]?.at ?? 1e9)], [1, lines[live + 1]?.text ? 1 : 0], clamp)) : 0;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 200, opacity: band, background: `linear-gradient(${D.ground} 0%, ${D.ground} 55%, transparent 100%)` }} />
      {lines.map((l, i) => {
        if (!l.text) return null;
        const a = sec(l.at), b = sec(lines[i + 1]?.at ?? 1e9);
        if (f < a - 1 || f > b) return null;
        const enter = spring({ frame: f - a, fps, config: { damping: 200 }, durationInFrames: 14 });
        const leave = interpolate(f, [b - 7, b], [1, 0], clamp);
        return (
          <div key={i} style={{ position: "absolute", left: 0, right: 0, top: 42, display: "flex", justifyContent: "center", opacity: enter * leave, transform: `translateY(${(1 - enter) * 14}px)` }}>
            <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 60, letterSpacing: "-0.025em", color: D.ink, whiteSpace: "nowrap" }}>
              <Marked text={l.text} />
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
