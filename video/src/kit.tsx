import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FPS, mono, sans } from "./theme";

export const sec = (s: number) => Math.round(s * FPS);
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const ease = Easing.bezier(0.45, 0, 0.2, 1);
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

/** 0→1 over [a,b] seconds on the current Sequence's clock. */
export const useT = (a: number, b: number, e = ease) => {
  const f = useCurrentFrame();
  return interpolate(f, [sec(a), sec(b)], [0, 1], { ...clamp, easing: e });
};

export const useRise = (at: number, dur = 0.5) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: f - sec(at), fps, config: { damping: 200 }, durationInFrames: sec(dur) });
  return { opacity: p, transform: `translateY(${(1 - p) * 26}px)` };
};

/** The forest background every designed scene sits on: the app's hero colour with a faint grid. */
export const Ground: React.FC<{ children?: React.ReactNode; tone?: "deep" | "mid" | "sand" }> = ({ children, tone = "deep" }) => (
  <AbsoluteFill style={{ background: tone === "sand" ? C.sand : tone === "mid" ? C.forest : C.forestDeep, fontFamily: sans }}>
    {tone !== "sand" && (
      <AbsoluteFill
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 50% 0%, rgba(232,220,196,0.10), transparent 60%), linear-gradient(rgba(232,220,196,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(232,220,196,0.035) 1px, transparent 1px)",
          backgroundSize: "auto, 48px 48px, 48px 48px",
        }}
      />
    )}
    {children}
  </AbsoluteFill>
);

// ---------------------------------------------------------------- captions

const Marked: React.FC<{ text: string; lit?: boolean }> = ({ text, lit = true }) => {
  const parts = text.split("*");
  return (
    <>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <span key={i} style={{ color: lit ? C.lilac : "inherit", fontWeight: 700 }}>
            {p}
          </span>
        ) : (
          <React.Fragment key={i}>{p}</React.Fragment>
        ),
      )}
    </>
  );
};
export { Marked };

type Cap = { from: number; to: number; text: string; onScreen?: boolean };

/** One caption at a time in the bottom strip, large enough to read on a phone. */
export const Captions: React.FC<{ captions: Cap[] }> = ({ captions }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const c = captions.find((x) => t >= x.from && t < x.to);
  if (!c || c.onScreen) return null;
  const a = sec(c.from);
  const b = sec(c.to);
  const o = Math.min(interpolate(f, [a, a + 6], [0, 1], clamp), interpolate(f, [b - 5, b], [1, 0], clamp));
  const y = interpolate(f, [a, a + 8], [14, 0], { ...clamp, easing: easeOut });
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 260, background: "linear-gradient(to top, rgba(10,22,15,0.94) 0%, rgba(10,22,15,0.82) 55%, rgba(10,22,15,0))" }} />
      <div
        style={{
          position: "relative",
          width: 1680,
          minHeight: 150,
          marginBottom: 34,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          fontFamily: sans,
          fontSize: 66,
          lineHeight: 1.14,
          fontWeight: 600,
          letterSpacing: -1.2,
          color: C.white,
          opacity: o,
          transform: `translateY(${y}px)`,
          textShadow: "0 2px 18px rgba(0,0,0,0.5)",
        }}
      >
        <span>
          <Marked text={c.text} />
        </span>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- chapter bar (the app's five steps)

const STEPS = ["Price it", "Cover it", "Show customers", "Take orders", "Settle up"];
export const ChapterBar: React.FC<{ active: number; visible?: number }> = ({ active, visible = 1 }) => (
  <div style={{ position: "absolute", top: 34, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 12, opacity: visible, fontFamily: sans }}>
    {STEPS.map((s, i) => {
      const on = i === active;
      const done = i < active;
      return (
        <div
          key={s}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "9px 20px 9px 12px",
            borderRadius: 999,
            fontSize: 26,
            fontWeight: 600,
            letterSpacing: -0.3,
            background: on ? C.purple : "rgba(232,220,196,0.08)",
            color: on ? "#fff" : done ? C.onHero : C.onHeroMuted,
            border: `1.5px solid ${on ? C.purple : "rgba(232,220,196,0.2)"}`,
          }}
        >
          <span
            style={{
              width: 32,
              height: 32,
              borderRadius: 999,
              display: "grid",
              placeItems: "center",
              fontSize: 20,
              background: on ? "rgba(255,255,255,0.22)" : done ? C.sand : "transparent",
              color: on ? "#fff" : done ? C.forest : C.onHeroMuted,
              border: done || on ? "none" : "1.5px solid rgba(232,220,196,0.3)",
            }}
          >
            {done ? "✓" : i + 1}
          </span>
          {s}
        </div>
      );
    })}
  </div>
);

// ---------------------------------------------------------------- the real screenshots, panned and ringed

/** A box on the screenshot, in the page's CSS pixels. Ring + dim between `from` and `to` (seconds in the shot). */
export type Ring = { x: number; y: number; w: number; h: number; from: number; to: number; r?: number; dim?: number; pad?: number; click?: boolean };
/** Camera: [seconds in the shot, centre x, centre y (page CSS px), scale (video px per CSS px)]. */
export type Cam = [t: number, x: number, y: number, s: number];

const camAt = (t: number, keys: Cam[]): Cam => {
  if (t <= keys[0][0]) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (t <= b[0]) {
      const k = ease((t - a[0]) / Math.max(0.001, b[0] - a[0]));
      return [t, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
    }
  }
  return keys[keys.length - 1];
};

const Cursor: React.FC<{ s: number; x: number; y: number; press: number }> = ({ s, x, y, press }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `scale(${(1 / s) * (1 - press * 0.12)})`, transformOrigin: "0 0", filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.35))" }}>
    <svg width="46" height="56" viewBox="0 0 46 56">
      <path d="M4 3 L4 42 L14 33 L21 50 L29 46 L22 30 L36 30 Z" fill="#fff" stroke="#142a1d" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  </div>
);

/**
 * A screenshot (`src`, `w`×`h` CSS pixels, captured at 2x or 3x) in a frame of `fw`×`fh` video pixels,
 * with a camera that pans and zooms and rings that mark what the caption names.
 */
export const Shot: React.FC<{ src: string; w: number; h: number; fw: number; fh: number; cam: Cam[]; rings?: Ring[]; start?: number }> = ({ src, w, h, fw, fh, cam, rings = [], start = 0 }) => {
  const f = useCurrentFrame();
  const t = f / FPS - start;
  const [, cx0, cy0, s] = camAt(t, cam);
  const cx = Math.min(Math.max(cx0, fw / 2 / s), w - fw / 2 / s);
  const cy = Math.min(Math.max(cy0, fh / 2 / s), h - fh / 2 / s);
  const active = rings.find((r) => t >= r.from - 0.1 && t <= r.to + 0.1);
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: C.sand }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, transformOrigin: "0 0", transform: `translate(${fw / 2 - cx * s}px, ${fh / 2 - cy * s}px) scale(${s})` }}>
        <Img src={staticFile(src)} style={{ width: w, height: h, display: "block" }} />
        {rings.map((r, i) => {
          if (t < r.from || t > r.to) return null;
          const o = Math.min(interpolate(t, [r.from, r.from + 0.3], [0, 1], clamp), interpolate(t, [r.to - 0.25, r.to], [1, 0], clamp));
          const pad = (r.pad ?? 8) + (1 - o) * 14;
          const line = 4 / s;
          return (
            <React.Fragment key={i}>
              <div
                style={{
                  position: "absolute",
                  left: r.x - pad,
                  top: r.y - pad,
                  width: r.w + 2 * pad,
                  height: r.h + 2 * pad,
                  borderRadius: (r.r ?? 14) + pad,
                  boxShadow: `0 0 0 ${line}px rgba(139,92,246,${o}), 0 0 ${40 / s}px rgba(139,92,246,${0.5 * o}), 0 0 0 9999px rgba(12,24,17,${(r.dim ?? 0.38) * o})`,
                }}
              />
              {r.click && (
                <Cursor
                  s={s}
                  x={r.x + r.w * 0.55 + (1 - ease(Math.min(1, (t - r.from) / 0.5))) * 160}
                  y={r.y + r.h * 0.55 + (1 - ease(Math.min(1, (t - r.from) / 0.5))) * 120}
                  press={t > r.from + 0.6 && t < r.from + 0.85 ? 1 : 0}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
      {active && null}
    </div>
  );
};

// ---------------------------------------------------------------- device frames

export const Laptop: React.FC<{ w: number; h: number; url: string; demo?: boolean; children: React.ReactNode; style?: React.CSSProperties }> = ({ w, h, url, demo = true, children, style }) => (
  <div style={{ width: w + 24, borderRadius: 22, background: "#0d1812", padding: 12, boxShadow: "0 40px 90px rgba(0,0,0,0.5), 0 0 0 1.5px rgba(232,220,196,0.12)", ...style }}>
    <div style={{ height: 50, borderRadius: "12px 12px 0 0", background: "#e9e1cd", display: "flex", alignItems: "center", gap: 14, padding: "0 16px", fontFamily: sans }}>
      <div style={{ display: "flex", gap: 8 }}>
        {["#ec6a5e", "#f4bf4f", "#61c554"].map((c) => (
          <div key={c} style={{ width: 13, height: 13, borderRadius: 99, background: c }} />
        ))}
      </div>
      <div style={{ flex: 1, height: 30, borderRadius: 99, background: "#f6f1e6", display: "flex", alignItems: "center", padding: "0 16px", fontSize: 17, color: "#4f5c4a", fontWeight: 500 }}>🔒&nbsp;{url}</div>
      {demo && (
        <div style={{ fontSize: 16, fontWeight: 700, color: C.purpleInk, background: C.purpleWash, borderRadius: 99, padding: "6px 14px", whiteSpace: "nowrap" }}>Demo · no money moves</div>
      )}
    </div>
    <div style={{ width: w, height: h, position: "relative", borderRadius: "0 0 10px 10px", overflow: "hidden", background: C.sand }}>{children}</div>
  </div>
);

export const Phone: React.FC<{ w: number; h: number; children: React.ReactNode; style?: React.CSSProperties; demo?: boolean }> = ({ w, h, children, style, demo = true }) => (
  <div style={{ width: w + 26, borderRadius: 54, background: "#0b120e", padding: 13, boxShadow: "0 40px 90px rgba(0,0,0,0.55), 0 0 0 2px rgba(232,220,196,0.16)", position: "relative", ...style }}>
    <div style={{ width: w, height: h, position: "relative", borderRadius: 42, overflow: "hidden", background: C.sand }}>{children}</div>
    <div style={{ position: "absolute", top: 24, left: "50%", transform: "translateX(-50%)", width: 92, height: 26, borderRadius: 99, background: "#0b120e" }} />
    {demo && null}
  </div>
);

/** The fixed label that keeps the demo honest on every app scene. */
export const DemoTag: React.FC<{ style?: React.CSSProperties }> = ({ style }) => (
  <div style={{ fontFamily: sans, fontSize: 22, fontWeight: 700, color: C.purpleInk, background: C.purpleWash, borderRadius: 99, padding: "8px 18px", ...style }}>Demo · no money moves</div>
);

/** The screenshot sizes: desktop shots are 1440×900 (or taller) CSS px at 2x, phone shots 390×844 at 3x. */
export const DESK = { w: 1440, h: 900 };
export const PH = { w: 390, h: 844 };

export const Mono: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => <span style={{ fontFamily: mono, ...style }}>{children}</span>;
