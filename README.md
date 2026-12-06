# portd — Dict / Ngan Nguyen portfolio

Built from the Figma file **Port 2028** (`cVbckFhcWCpbe7Av3936lS`, node `1:2`).

## Stack

- Next.js 15 (App Router) + TypeScript
- Plain CSS — no framework
- The original Figma typefaces, self-hosted (no external requests)

## How the layout works

The Figma page is a fixed 1440 x 4959 composition, so the desktop view is a
**1440px stage** that `components/Stage.tsx` scales down proportionally to the
viewport (never up past 1:1). Every element keeps its exact Figma coordinate.

Below 900px the stage is hidden and `components/Mobile.tsx` renders the same
content as a normal responsive flow.

## Fonts

The original faces from the Figma file are used as-is, self-hosted from
`public/fonts` as WOFF2 (converted from the desktop files):

| Figma                           | File                             |
| ------------------------------- | -------------------------------- |
| Moraic Regular / Italic         | `moraic-regular/italic.woff2`    |
| Swear Display Demo Cilati       | `swear-display-cilati.woff2`     |
| Swear Display Demo Bold Italic  | `swear-display-bolditalic.woff2` |

Rendered headline widths match the Figma text boxes exactly; the ~7px
difference you may measure is CSS adding `letter-spacing` after the final
character, which Figma does not.

Cilati is registered as `font-style: normal` under its own family name so that
browsers use the real swash cut instead of synthesising an oblique.

**Licensing:** these are the desktop/demo files installed on the design
machine. A desktop or demo licence does not usually cover webfont embedding —
check the licence for Moraic and Swear Display before the site goes public.

## Motion

`lib/motion.ts` holds the timing tokens — every animation pulls from them, so
the page keeps one rhythm. `lib/reveal.ts` builds the hero entrance: display
type arrives word by word from behind a mask (GSAP SplitText), then eyebrows,
mascot, body and micro type in order of how loud they are. Every tween is a
`from`, so the design is always the resting state.

`lib/posters.ts` + `components/Posters.tsx` are the flying posters. The two
green shapes in the Figma hero share an identical path command sequence, so
one is interpolated into the other point by point — that interpolation *is*
the perspective change, and no morph plugin is needed. They ride a circular
arc fitted through both design positions; a new poster enters every three
seconds and picks up the next artwork while off frame. Artwork is set in
`lib/content.ts`; drop files in `public/posters` to use real posters.

With `prefers-reduced-motion` the posters hold the exact two positions the
design draws and nothing animates.

## Editing content

All copy lives in `lib/content.ts` — bio, nav, socials, services, works, notes.

## Assets

`public/figma/` holds the exported design assets. `photo.png` and `work-*.png`
are exported at their on-canvas size; replace them with higher-resolution
originals when you have them.

## Commands

```bash
npm install
npm run dev     # http://localhost:3000
npm run build
```
