import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import facts from "../public/shots/facts.json";
import assets from "./assets.json";
import { BEATS, CAPTIONS, END } from "./script";
import { ChapterBar, DESK, Captions, Cam, Ground, Laptop, PH, Phone, Ring, Shot, clamp, ease, sec } from "./kit";
import { C, FPS, loadFonts, naira, sans } from "./theme";
import { Close, Hook, Idea, Lost, OnChain, Problem, Solana, WhatsApp } from "./scenes/designed";

export const DEMO_FRAMES = END * FPS;
const R = facts.rects as unknown as Record<string, Record<string, { x: number; y: number; w: number; h: number }>>;
const r = (shot: string, key: string, from: number, to: number, o: Partial<Ring> = {}): Ring => ({ ...R[shot][key], from, to, ...o });

/** A piece of a scene on its own clock (seconds from the scene start), fading in over 0.2 s. */
const Seg: React.FC<{ a: number; b: number; children: React.ReactNode; fadeIn?: boolean }> = ({ a, b, children, fadeIn = true }) => (
  <Sequence from={sec(a)} durationInFrames={sec(b - a + 0.25)} layout="none">
    <FadeIn on={fadeIn}>{children}</FadeIn>
  </Sequence>
);
const FadeIn: React.FC<{ on: boolean; children: React.ReactNode }> = ({ on, children }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: on ? interpolate(f, [0, 6], [0, 1], clamp) : 1 }}>{children}</AbsoluteFill>;
};

const LW = 1240;
const LH = 640;
/** The shop's laptop, centred under the chapter bar; `tr` moves/scales it for two-device scenes. */
const Lap: React.FC<{ url: string; children: React.ReactNode; scale?: number; x?: number; y?: number }> = ({ url, children, scale = 1, x = (1920 - LW - 24) / 2, y = 100 }) => (
  <div style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `scale(${scale})` }}>
    <Laptop w={LW} h={LH} url={url}>
      {children}
    </Laptop>
  </div>
);
const PW = 314;
const PHH = 678;
const PS = 314 / 390;
const Ph: React.FC<{ x: number; y?: number; children: React.ReactNode; label?: string; dim?: number; scale?: number }> = ({ x, y = 110, children, label, dim = 1, scale = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, opacity: dim, transformOrigin: "0 0", transform: `scale(${scale})` }}>
    <Phone w={PW} h={PHH}>{children}</Phone>
    {label && <div style={{ textAlign: "center", marginTop: 14, fontFamily: sans, fontSize: 30, fontWeight: 700, color: C.onHero }}>{label}</div>}
  </div>
);
const pshot = (src: string, cam: Cam[], rings: Ring[] = []) => <Shot src={src} w={PH.w} h={PH.h} fw={PW} fh={PHH} cam={cam} rings={rings} />;
const dshot = (src: string, cam: Cam[], rings: Ring[] = [], h = DESK.h, fw = LW, fh = LH) => <Shot src={src} w={DESK.w} h={h} fw={fw} fh={fh} cam={cam} rings={rings} />;

const Pill: React.FC<{ children: React.ReactNode; from: number; to: number; x: number; y: number; w?: number }> = ({ children, from, to, x, y, w }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const o = interpolate(t, [from, from + 0.4, to - 0.3, to], [0, 1, 1, 0], clamp);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: w ? "center" : undefined, opacity: o, transform: `translateY(${(1 - o) * 14}px)`, fontFamily: sans, fontSize: w ? 30 : 34, fontWeight: 700, color: C.forest, background: C.sand, borderRadius: 99, padding: "12px 28px", boxShadow: "0 12px 40px rgba(0,0,0,.4)" }}>{children}</div>
  );
};

// ------------------------------------------------------------------ app scenes (0 = scene start)

const Price: React.FC = () => (
  <Ground>
    <Seg a={0} b={3.2} fadeIn={false}>
      <Lap url="promo-cover.vercel.app/new?demo=1">
        {dshot("shots/builder-1-picked.png", [[0, 720, 440, 1.5], [3, 720, 440, 1.62]], [r("builder-1-picked", "arsenalWin", 0.7, 3, { click: true })])}
      </Lap>
    </Seg>
    <Seg a={3} b={20}>
      <Lap url="promo-cover.vercel.app/new?demo=1">
        {dshot(
          "shots/builder-2-full.png",
          [[0, 720, 500, 1.5], [3.6, 720, 560, 1.5], [4.6, 720, 680, 1.7], [7, 720, 720, 1.7], [8, 720, 900, 1.7], [11, 720, 910, 1.7], [12, 720, 1100, 1.5], [17, 720, 1100, 1.5]],
          [
            r("builder-2-full", "freeMeal", 0.3, 1.5, { click: true }),
            r("builder-2-full", "freeDrink", 1.5, 2.4),
            r("builder-2-full", "twentyOff", 2.4, 3.6),
            r("builder-2-full", "min3000", 4.2, 6.8, { click: true }),
            r("builder-2-full", "voucher", 7.2, 11.6, { click: true }),
            r("builder-2-full", "worst", 12.2, 17, { r: 22, dim: 0.55 }),
          ],
          1800,
        )}
      </Lap>
    </Seg>
  </Ground>
);

const CoverIt: React.FC = () => (
  <Ground>
    <Seg a={0} b={3.5} fadeIn={false}>
      <Lap url="promo-cover.vercel.app/shop/…">
        {dshot("shots/promo-1-start.png", [[0, 720, 270, 1.5], [3.4, 720, 300, 1.6]], [r("promo-1-start", "buy", 1.2, 3.3, { click: true }), r("promo-1-start", "bar", 0.2, 1.1, { w: 560 })])}
      </Lap>
    </Seg>
    <Seg a={3.4} b={6.1}>
      <Lap url="promo-cover.vercel.app/shop/…">
        {dshot("shots/cover-1-dialog.png", [[0, 720, 420, 1.55], [2.6, 720, 420, 1.65]], [r("cover-1-dialog", "dialog", 0.6, 2.6, { r: 28, dim: 0.3 })])}
      </Lap>
    </Seg>
    <Seg a={6} b={9.1}>
      <Lap url="promo-cover.vercel.app/shop/…">
        {dshot("shots/cover-2-exact.png", [[0, 720, 440, 1.2], [3, 720, 440, 1.28]], [r("cover-2-exact", "pay", 0.4, 3, { r: 22, dim: 0.35 })])}
      </Lap>
    </Seg>
    <Seg a={9} b={16}>
      <Lap url="promo-cover.vercel.app/shop/…">
        {dshot("shots/cover-3-covered.png", [[0, 720, 440, 1.5], [7, 720, 440, 1.62]], [r("cover-3-covered", "ok", 0.5, 7, { r: 28, dim: 0.3 })])}
      </Lap>
      <Pill from={1.2} to={7} x={30} y={420} w={270}>The shop approves it in its own wallet</Pill>
    </Seg>
  </Ground>
);

const Camera: React.FC<{ from: number; to: number; w?: number }> = ({ from, to, w = PW }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const o = interpolate(t, [from, from + 0.3, to - 0.3, to], [0, 1, 1, 0], clamp);
  const scan = interpolate(t, [from + 0.3, to - 0.3], [0.1, 0.9], { ...clamp, easing: ease });
  const c = (s: React.CSSProperties) => <div style={{ position: "absolute", width: 60, height: 60, border: "7px solid #fff", ...s }} />;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: o }}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.35)" }} />
      <div style={{ position: "absolute", left: (w - 250) / 2, top: 230, width: 250, height: 250 }}>
        {c({ left: 0, top: 0, borderRight: "none", borderBottom: "none", borderRadius: "16px 0 0 0" })}
        {c({ right: 0, top: 0, borderLeft: "none", borderBottom: "none", borderRadius: "0 16px 0 0" })}
        {c({ left: 0, bottom: 0, borderRight: "none", borderTop: "none", borderRadius: "0 0 0 16px" })}
        {c({ right: 0, bottom: 0, borderLeft: "none", borderTop: "none", borderRadius: "0 0 16px 0" })}
        <div style={{ position: "absolute", left: 10, right: 10, top: 250 * scan, height: 5, background: C.purple, boxShadow: "0 0 24px 6px rgba(139,92,246,.8)" }} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 510, textAlign: "center", fontFamily: sans, color: "#fff", fontSize: 26, fontWeight: 700 }}>Scan the poster</div>
    </div>
  );
};

const Customers: React.FC = () => (
  <Ground>
    <Seg a={0} b={3.1} fadeIn={false}>
      <Lap url="promo-cover.vercel.app/shop/…">
        {dshot("shots/receipt-full.png", [[0, 720, 1020, 1.4], [3, 720, 1030, 1.5]], [r("receipt-full", "qr", 0.5, 3, { r: 26, dim: 0.4 })], 1500)}
      </Lap>
    </Seg>
    <Seg a={3} b={6.1}>
      <Lap url="promo-cover.vercel.app/shop/…/poster">
        {dshot("shots/poster.png", [[0, 720, 600, 1.4], [3, 720, 620, 1.5]], [r("poster", "oneper", 0.7, 2.1, { r: 18 }), r("poster", "minchip", 2.1, 3, { r: 18 })])}
      </Lap>
    </Seg>
    <Seg a={6} b={18}>
      <Lap url="promo-cover.vercel.app/shop/…/poster" scale={0.64} x={110} y={230}>
        {dshot("shots/poster.png", [[0, 720, 600, 1.5]])}
      </Lap>
      <Ph x={1200}>
        <Shot src="shots/receipt-2-qr.png" w={DESK.w} h={DESK.h} fw={PW} fh={PHH} cam={[[0, 720, 395, 1.2]]} />
        <Camera from={0.2} to={2.9} />
        <Seg a={2.6} b={12} fadeIn>
          {pshot("shots/check-page.png", [[0, 195, 422, PS], [4.5, 195, 422, PS], [5.5, 195, 560, PS]], [r("check-page", "title", 0.6, 4.2, { r: 12, dim: 0.35 })])}
        </Seg>
      </Ph>
      <Pill from={3.6} to={11.5} x={90} y={700}>No app. No wallet. No crypto.</Pill>
    </Seg>
  </Ground>
);

const Orders: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const k = interpolate(t, [5.6, 6.4], [0, 1], { ...clamp, easing: ease });
  const phone = interpolate(t, [9.9, 10.5], [0, 1], clamp);
  const wa = 1 - phone;
  const sc = 1 - 0.36 * k;
  const x = (1920 - LW - 24) / 2 + (110 - (1920 - LW - 24) / 2) * k;
  const y = 100 + 90 * k;
  return (
    <Ground>
      <div style={{ position: "absolute", inset: 0, opacity: interpolate(t, [13, 13.3], [1, 0], clamp) }}>
        <div style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `scale(${sc})` }}>
          <Laptop w={LW} h={LH} url="promo-cover.vercel.app/shop/…">
            <Seg a={0} b={3.1} fadeIn={false}>{dshot("shots/orders-1-amaka.png", [[0, 720, 420, 1.45], [3, 720, 430, 1.55]], [])}</Seg>
            <Seg a={3} b={20}>
              {dshot("shots/orders-2-tunde.png", [[0, 720, 560, 1.75], [3, 720, 580, 1.8], [5.5, 720, 600, 1.8]], [
                r("orders-2-tunde", "tunde", 0.5, 2.9, { r: 14, dim: 0.5 }),
                r("orders-2-tunde", "send", 3.5, 5.4, { r: 99, click: true, pad: 14 }),
              ])}
            </Seg>
          </Laptop>
        </div>
        <div style={{ position: "absolute", left: 1150, top: 170, opacity: k * wa, transform: `translateY(${(1 - k) * 30}px)` }}>
          <WhatsAppAt />
        </div>
        <div style={{ position: "absolute", left: 1330, top: 110, opacity: phone, transform: `translateY(${(1 - phone) * 30}px)` }}>
          <Phone w={PW} h={PHH}><Sequence from={sec(9.9)} layout="none">{pshot("shots/ticket-1-before.png", [[0, 195, 422, PS]], [r("ticket-1-before", "badge", 0.7, 3.0, { r: 99, pad: 10 })])}</Sequence></Phone>
        </div>
      </div>
      <Seg a={13} b={20}>
        <OnChain />
      </Seg>
    </Ground>
  );
};
const WhatsAppAt: React.FC = () => (
  <Sequence from={sec(6.4)} layout="none">
    <WhatsApp />
  </Sequence>
);

const Settle: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  return (
    <Ground>
      <Seg a={0} b={3.1} fadeIn={false}>
        <Lap url="promo-cover.vercel.app/shop/…">
          {dshot("shots/result-full.png", [[0, 720, 330, 1.5], [3, 720, 520, 1.55]], [r("result-full", "strip", 0.5, 2.7, { r: 18 }), r("result-full", "pays", 2.4, 3.1, { r: 28, dim: 0.3 })], 1900)}
        </Lap>
      </Seg>
      <Seg a={3} b={8.1}>
        <Ph x={470} dim={0.6} label="Before kickoff">{pshot("shots/ticket-1-before.png", [[0, 195, 422, PS]])}</Ph>
        <svg style={{ position: "absolute", left: 830, top: 380 }} width="150" height="60" viewBox="0 0 150 60"><path d="M6 30 H124 M100 8 L128 30 L100 52" stroke={C.lilac} strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <div style={{ position: "absolute", left: 1130, top: 110, opacity: interpolate(t, [3.5, 4.0], [0, 1], clamp) }}>
          <Phone w={PW} h={PHH}>{pshot("shots/ticket-2-won.png", [[0, 195, 422, PS]], [r("ticket-2-won", "title", 1.4, 4.8, { r: 14, dim: 0.3 })])}</Phone>
          <div style={{ textAlign: "center", marginTop: 14, fontFamily: sans, fontSize: 30, fontWeight: 700, color: C.lilac }}>Full time: Arsenal win</div>
        </div>
      </Seg>
      <Seg a={8} b={13.1}>
        <Ph x={470} label="Amaka's ticket">{pshot("shots/ticket-2-won.png", [[0, 195, 422, PS]])}</Ph>
        <div style={{ position: "absolute", left: 1130, top: 110 }}>
          <Phone w={PW} h={PHH}>
            <Seg a={0} b={2.9} fadeIn={false}>{pshot("shots/redeem-1-before.png", [[0, 195, 300, PS]], [r("redeem-1-before", "mark", 0.6, 2.6, { r: 40, click: true })])}</Seg>
            <Seg a={2.8} b={5.2}>{pshot("shots/redeem-2-already.png", [[0, 195, 300, PS]], [r("redeem-2-already", "already", 0.5, 2.3, { r: 20, dim: 0.35 })])}</Seg>
          </Phone>
          <div style={{ textAlign: "center", marginTop: 14, fontFamily: sans, fontSize: 30, fontWeight: 700, color: C.onHero }}>The shop's phone, scan it twice</div>
        </div>
      </Seg>
      <Seg a={13} b={17.1}>
        <Lap url="promo-cover.vercel.app/shop/…">
          {dshot("shots/result-full.png", [[0, 720, 800, 1.5], [1.6, 720, 1000, 1.55], [4, 720, 1070, 1.55]], [r("result-full", "pays", 0.3, 1.7, { r: 28, dim: 0.35 }), r("result-full", "cost", 1.9, 4, { r: 28, dim: 0.4 })], 1900)}
        </Lap>
      </Seg>
      <Seg a={17} b={22}>
        <Lost />
      </Seg>
    </Ground>
  );
};

// ------------------------------------------------------------------ the film

const At: React.FC<{ beat: keyof typeof BEATS; children: React.ReactNode; step?: number }> = ({ beat, children, step }) => {
  const [a, b] = BEATS[beat];
  const f = useCurrentFrame();
  return (
    <Sequence from={sec(a)} durationInFrames={sec(b - a)} name={beat}>
      <AbsoluteFill style={{ opacity: interpolate(f - sec(a), [0, 7], [0, 1], clamp) }}>
        {children}
        {step !== undefined && <ChapterBar active={step} />}
      </AbsoluteFill>
    </Sequence>
  );
};

export const Demo: React.FC = () => {
  loadFonts();
  return (
    <AbsoluteFill style={{ background: C.forestDeep, fontFamily: sans }}>
      <At beat="hook"><Hook /></At>
      <At beat="problem"><Problem /></At>
      <At beat="idea"><Idea /></At>
      <At beat="price" step={0}><Price /></At>
      <At beat="cover" step={1}><CoverIt /></At>
      <At beat="customers" step={2}><Customers /></At>
      <At beat="orders" step={3}><Orders /></At>
      <At beat="settle" step={4}><Settle /></At>
      <At beat="solana"><Solana /></At>
      <At beat="close"><Close /></At>
      <Captions captions={CAPTIONS} />
      {assets.music && <Audio src={staticFile("music.wav")} volume={assets.vo ? 0.3 : 0.55} />}
      {assets.vo && <Audio src={staticFile("vo.wav")} volume={1} />}
    </AbsoluteFill>
  );
};
void naira;
