# portd — Dict / Ngan Nguyen portfolio

Built from the Figma file **Port 2028** (`cVbckFhcWCpbe7Av3936lS`; Home is
`27:1006` on the desktop, `17:178` on the phone).

## Stack

- Next.js 15 (App Router) + TypeScript
- Plain CSS — no framework
- The original Figma typefaces, self-hosted (no external requests)

## How the layout works

The Figma page is a fixed 1440 x 4959 composition, so the desktop view is a
**1440px stage** that `components/Stage.tsx` scales down proportionally to the
viewport (never up past 1:1). Every element keeps its exact Figma coordinate.

Below 1024px the stage is hidden and `components/Mobile.tsx` renders the same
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

`lib/posters.ts` + `components/Posters.tsx` are the flying posters.

The two green shapes in the Figma hero are **the same silhouette rotated by
22.134 degrees** — identical to a thousandth of a pixel, identical in size. The
file therefore captures one physical state of the sheet, shown twice; it is not
two perspectives of one poster.

Measured out of that silhouette: every cross-section is a straight segment and
they are all near parallel, so the sheet is bent cylindrically rather than
twisted. Centreline arc length 356.97, width 231.01, total bend 66.5 degrees.
The rulings tilt about 14 degrees out of frame, which makes the true sheet 2:3
— the standard portrait poster ratio.

`posters.ts` stores that silhouette as a bending sheet: a segment length and a
turn angle per cross-section, plus each cross-section's half width and
direction. Rebuilding from those arrays reproduces the design to 0.0000 px.

Flight then varies the turn profile and never the segment lengths, so the sheet
is inextensible by construction — paper does not stretch. On top of the bend
runs a convected wave, applied to the tangent angle rather than to the turn so
it stays a ripple instead of integrating along the sheet and wrapping it. Its
amplitude grows toward the trailing edge, which is how flutter on a sheet in a
flow actually travels. Cross-sections that turn away from the viewer are
foreshortened; that is what pinches the outline, and past edge-on the sheet
shows its back and widens again. The whole sheet also spins, at the rate the
design fixes: 22.134 degrees per three seconds of travel.

Deformation ramps in from zero over the first 1.4 seconds, so the page opens on
the design and the sheet only starts living afterwards.

A new poster enters every three seconds and picks up the next artwork while off
frame. Artwork is edited at `/keystatic` → Poster bay ở Hero.

With `prefers-reduced-motion` the posters hold the exact two positions the
design draws and nothing animates.

## Editing content (CMS)

Copy and pictures are edited at **`/keystatic`** (Keystatic):

- Live site: `https://portd-nu.vercel.app/keystatic` — sign in with GitHub;
  every Save is a commit to `main`, and the site shows it in seconds, without a
  build (docs/STANDARDS.md › CMS).
- Local: `npm run dev`, then `http://localhost:3000/keystatic` — Save writes
  the files on disk; commit them as usual.

The data is one JSON file per part of the page in `content/` and the pictures
are in `public/content/<part>/`. `keystatic.config.ts` defines the fields;
`lib/content.ts` is the only module that reads the files. The big headlines
and everything in `design/tokens.json` stay in code: they are composition.

### What the admin tells you

`app/keystatic/notices/` adds Vietnamese notices beside Keystatic, which says
almost nothing on its own: saving, saved, save refused (offline, session
expired, app not installed, main locked, other), the website build (building,
live, failed with the Vercel log, slow, replaced by a newer save), Save held
back by empty fields, nothing to save, unsaved changes (pill and a guard on
leaving), the conflict dialog, editing a branch other than main, the network,
each picture chosen (weight, format, ratio, resolution), and content worth a
second look after a save. A Save of content is followed to the pages themselves; build results come from the statuses Vercel writes
on each GitHub commit and from `/api/cms/live`, which names the commit the
site serves; no Vercel token is involved.

### One-time GitHub setup for the live admin

The live admin needs a GitHub App with access to this repo, and its four
environment variables in Vercel (`KEYSTATIC_GITHUB_CLIENT_ID`,
`KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET`,
`NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`). Run `npm run cms:setup` on a
machine with the repo: it starts the admin locally in GitHub mode and opens
it. Type `https://portd-nu.vercel.app` into Deployed App URL (that registers
the live callback URL), create the app and install it on this repo. Keystatic
writes the variables to `.env` (gitignored); the script copies them to the
clipboard. Paste them into Vercel → Settings → Environment Variables and
redeploy.

## Assets

`public/figma/` holds the exported decorative assets (grid, arrow, shapes).

## Commands

```bash
npm install
npm run dev     # http://localhost:3000
npm run build
```
