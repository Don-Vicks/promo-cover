# Promo Cover: brand

Status: active · Chosen 5 Dec 2026 · Direction: "Forest & Sand" (forest-first hero, dotted grain, sand type, pill buttons)

Run a match-day promo ("free if Arsenal win") and know the most it can cost you before kickoff.

## Colours

Three brand colours, used exactly:

| Name | Hex | Role |
|---|---|---|
| Forest | `#1F3D2B` | Hero band, main button, text on sand, the "With cover" card |
| Sand | `#E8DCC4` | Page (light), hero headline and text, the light pill button |
| Electric Purple | `#8B5CF6` | **Means "covered"** and nothing else: cover bar, selected option ring, the dot in the logo, the "fixed" highlight |

Purple is a signal, not a decoration. Never use it for generic buttons or links.

### Contrast rules (WCAG AA)
- Forest on sand: 8.8:1. Sand on forest: 8.8:1.
- **Exact `#8B5CF6` fails as text** (3.1:1 on sand, 2.8:1 on forest, white on it 4.2:1). Use it for shapes, bars and rings only. Purple text uses `--brand-ink`: `#6D3FDB` in light (4.6:1), `#C4B5FD` in dark (6.5:1), usually on `--brand-wash`.
- White on purple is allowed only for large bold text (the poster badge).

### Tokens (`src/app/globals.css`, exposed as Tailwind colours)
| Token | Light | Dark |
|---|---|---|
| `page` | `#E8DCC4` | `#13241A` |
| `card` | `#F4EDDF` | `#1F3D2B` |
| `ink` | `#1F3D2B` | `#E8DCC4` |
| `muted` | `#4F5C4A` | `#B9C4B1` |
| `line` | `#CFC2A6` | `#3D5F4A` |
| `fill` | `#DDD0B4` | `#2A4A36` |
| `primary` / `on-primary` | Forest / `#F6F1E6` | Sand / Forest |
| `brand` | `#8B5CF6` | `#8B5CF6` |
| `brand-ink` / `brand-wash` | `#6D3FDB` / `#E4D9FD` | `#C4B5FD` / `#2E2257` |
| `warn` / `warn-wash` | `#8A4F00` / `#F3E2C2` | `#F0B25A` / `#3A2F17` |
| `danger` / `danger-wash` | `#B42318` / `#F6D9D2` | `#FF8A7A` / `#3D1D18` |
| `hero`, `on-hero`, `on-hero-muted`, `hero-line` | the forest band in both modes | |

Use `bg-page`, `text-ink`, `border-line`, `bg-brand-wash text-brand-ink` and so on. No raw hex in components, except the poster (which prints the same in any theme).

## Typography
- **DM Sans** for everything (via `next/font`, `--font-sans`). **DM Mono** for receipt codes and hashes only.
- Headlines: weight 600, tracking −0.03em, tight leading (1.02–1.05). Hero 36–68px; screen titles 34–38px.
- Money: weight 700, tabular figures, tracking −0.03em. The worst-case number is the biggest thing on its screen.
- Labels: 11px, bold, uppercase, tracking 0.08em (`Kicker`).

## Shape and texture
- Pills for buttons, badges, tabs. Cards `rounded-card` (20px), fields 14px, sheets 28px.
- The forest band (`.hero-band`): a 7px dotted grain over a soft top light. The landing adds `.hero-fog` to fade it into the page.
- One primary action per screen. On the forest band it's the sand pill; on sand it's the forest pill.

## Components
All in `src/components/ui.tsx`: `Button`/`ButtonLink`, `Card` (default, forest, brand, warn, danger), `Stat`, `Meter`, `Badge`, `Notice`, `Field`, `Choice`, `Details`, `Rows`, `Tabs`, `Sheet`, `StickyBar`, `HeroBand`, `Logo`. Formatting lives in `src/lib/format.ts`.

## Voice
- Plain and short, for shop owners who don't use crypto. Say "cover", "receipt", "your wallet". Keep "contracts", "position" and "memo" behind a Details toggle.
- Reassuring, not salesy. State the worst case in naira and let the number do the work.
- Honest: cover buys certainty, not savings. Never imply a refund the shop doesn't pay itself.
