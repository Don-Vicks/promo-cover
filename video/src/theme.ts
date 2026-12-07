import { continueRender, delayRender, staticFile } from "remotion";

// Keeper tokens (src/app/globals.css in the app): Forest, Sand, Electric Purple.
export const C = {
  forest: "#1f3d2b",
  forestDeep: "#142a1d",
  forestMid: "#183223",
  sand: "#e8dcc4",
  card: "#f4eddf",
  ink: "#1f3d2b",
  muted: "#4f5c4a",
  line: "#cfc2a6",
  fill: "#ddd0b4",
  onHero: "#e8dcc4",
  onHeroMuted: "rgba(232,220,196,0.74)",
  purple: "#8b5cf6",
  purpleInk: "#6d3fdb",
  purpleWash: "#e4d9fd",
  lilac: "#c4b5fd",
  warn: "#8a4f00",
  warnWash: "#f3e2c2",
  danger: "#b42318",
  white: "#f6f1e6",
};

export const FPS = 30;
export const W = 1920;
export const H = 1080;
export const sans = '"DM Sans", "Avenir Next", "Helvetica Neue", Arial, sans-serif';
export const mono = '"DM Mono", ui-monospace, Menlo, monospace';

// The app's own fonts, from its build output (public/fonts). Loaded before the first frame.
let loaded = false;
export const loadFonts = () => {
  if (loaded) return;
  loaded = true;
  const handle = delayRender("fonts");
  const faces = [
    new FontFace("DM Sans", `url(${staticFile("fonts/DMSans.woff2")})`, { weight: "100 1000" }),
    new FontFace("DM Mono", `url(${staticFile("fonts/DMMono-400.woff2")})`, { weight: "400" }),
    new FontFace("DM Mono", `url(${staticFile("fonts/DMMono-500.woff2")})`, { weight: "500" }),
  ];
  Promise.all(faces.map((f) => f.load().then((x) => (document.fonts as any).add(x))))
    .catch(() => {})
    .finally(() => continueRender(handle));
};

export const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-US");
