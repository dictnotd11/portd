# Standards — portd (portfolio site)

The rules the owner has settled for this site, and what was tried and turned
down. Read this before any work; a change that breaks one of these rules is a
regression even if it builds. When the owner settles a new rule or reverses
one, change it here in the same commit as the code, with the date.

Repo: github.com/dictnotd11/portd · deployed: portd-nu.vercel.app · work log: `docs/LOG.md`.

## Working rules (from the owner)

- **Desktop and mobile stay in sync.** Any change to a section, motion or interaction on the desktop board is carried to the mobile board in the same piece of work, adapted to the 390 frame — never desktop-only. (2026-12-15)
- **Push to `main` without asking** after each verified commit. (2026-12-14)
- Storyboards in Figma describe the motion's intent, not a frame-exact spec.
- **Talk by the map's names, never by code ids** (2026-12-16): see Section map.

## House motion language

- Text appears and disappears by mask reveal; paragraphs line by line.
- No opacity fades on posters; a sheet leaves by going off the board.
- Hero posters rise from under the screen's own bottom edge: the canvas reaches below the hero (`motion.posters.desktopReach`/`phoneReach`), the hero clips its sides only (`.heroOpen`), each lap starts under the canvas (`leadOf`), and a sheet that would lap while the canvas edge shows is parked. The depth-from-Pinky entrance was tried and rejected by the owner. (2026-12-15)
- **The Hero deck never opens on the design frame** (owner, 2026-12-19; 1599e10): on every arrival (after the preloader, a page transition, a reload, a visit without the preloader, both boards) its posters burst out from under the bottom edge along their own arc and slow evenly to the deck's pace (`motion.posters.burst` 1.6 s, `heldBack` in `components/Posters.tsx`). Before, they popped in at their places.
- Hero deck: a parked sheet is let go only at the top and out of sight, never because the scroll wound the deck back (2026-12-19: that put posters in the middle of the hero out of nowhere).
- Cards appear as a whole; the text inside a card does not run its own motion.
- A caption beside text (About, Currently…) hangs from the text's cap line: its capitals meet the top of the first line, never its baseline. Place it with `capTop`/`capTopAt` from `lib/capline.ts`, on both boards. (2026-12-16)
- Red text links share one component and one hover (the roll).
- Display words (`data-reveal="display"`) take no pointer events: their tall boxes covered the /works Go to row. (2026-12-16)
- Go to rows (`.navRow`) sit on `layer.nav` (3), above figures' hit areas and under the poster canvas: a Works rail poster's `railHit` lay over HOME on the phone /works and took the tap. (2026-12-17)
- **Masks never move the words** (owner, 2026-12-20: the frame looked wide while the words rose, then narrowed and the words jerked at the end). Every mask builder goes through `lib/keepPlace.ts` (`lineSplit`, the SplitText word reveals, `maskUp`): each line's place is read before the masks go on, each mask is nudged back with `position: relative; top`, and re-read from a copy of the original markup while masks are up. A new mask builder must use it. Check: `npm run layout:probe` reports 0 jumps at unmask.
- `maskUp` turns an inline element into an inline block while its mask is up: a block span inside an inline element broke it into empty fragments and the reveal showed a sliver of the first letter (Footer › Links, 2026-12-17). It also lets the clip out to the words' real reach (last line's baseline, first line's ink) without touching the box, and stretches the travel (`liftOf`, `data-reach`) so a tall piece parks and leaves fully out of sight; use `liftOf(shift)`, never a bare `CLEAR_LIFT`, for anything moved behind a maskUp mask.
- Scrubbed drifts settle after every ScrollTrigger refresh (`settleScrub` in `lib/scroll.ts`): the Services fold refreshes mid-catch-up and the hero's lines stuck 16 px off after a long jump up (2026-12-17).

### ExtraPoster (section 02, id `flight`)

Between Hero and About; owner, 2026-12-17; Figma Port 2028 › Frame 5, node 27:1079.

- **A passage, not a place to stay, and not a loop** (the owner corrected a first cut that looped bottom-left → top-right).
- **The scroll breaks the hero's chain** (2026-12-17): the moment the reader scrolls from the top, the hero parks every sheet off the screen and starts no new lap while scrolled (back at the top a parked sheet is let go only once out of sight); the sheets on screen go out past the hero's right edge, and the one nearest the way out is handed on (`lib/handoff.ts`).
- **It runs the whole Hero › Posters list** (2026-12-17: not just the ones on screen), in list order starting from that handed-on poster, down past the screen's right edge and **right to left** along the owner's line (Vector 5633), out past the left edge, once.
- **It is held** (sticky layer `.flightStick`, centred in the window; run = posters × `motion.flight.desktopStep` 200 / `phoneStep` 150, `lib/flightRun.ts`, baked at build) until the last has gone; the scroll spreads the list over the whole hold, using only the places where a sheet is on screen.
- **The run spans the hold only** (2026-12-18): `aim()` maps the scroll from the moment the layer is held (section top − sticky top) to the hold's end; before that every poster is past the right edge.
- **Leaves the page once out of sight** (2026-12-18; replaces the 2026-12-17 empty-on-the-way-up rule): the posters fly on until the whole section (and the canvas's reach below it) is above the window — never cut while the next section is merely coming in. Then `html.flightGone` hides it, the sections after it (one `.afterFlight` layer in Desktop/Mobile) move up by its height, the stage shortens by as much (`Stage` prop `cut`, `--flight-d`/`--flight-cut`), and the scroll moves up by the same amount in the same frame: nothing on screen moves (measured: About keeps moving exactly 100 px per wheel step across the collapse, 3 sizes) and the way back up has no gap and nothing replays.
- **Back on the hero puts it back** for a new run (2026-12-18): `comeBack()` once the visible hero's bottom is at or below half the window (or scrollY < 4); the part of About showing at the bottom is replaced. A reload or history step keeps it gone (head script, sessionStorage `portd:flightGone`) so the page lands where it was. A page opened part-way down starts from the list's first.
- **No idle float** (2026-12-18): without a scroll the posters stand still.
- **Scrubbed, no spring** (2026-12-18): the deck stands exactly where the scroll puts it every frame (`at = target`); two springs made posters drift after the reader stopped, worst on the way up. Visibility is computed live (`spanFor` in `lib/useFlight.ts`: lens × `perspective`, size contrast, canvas extents; cached by key) — the old `visibleSpan` used the designed lens, and with the owner's perspective 3 a sliver of the first poster rode with the page before the hold. `flightPose` extends past −1/K along the line. Measured: drift 0 after every stop; 0 posters on screen before the hold and after it, 3 engines.
- Owner knobs on the home page (`RailTuner groups={["ExtraPoster"]}`): `motion.flight.spacing` (poster m at u = at − m·spacing, 1 = Frame 5) and `motion.flight.contrast` (size ÷ (1 + contrast·d²), d = distance of the sheet's centre from the board's middle in half-widths; 0 = Frame 5). Posters are `motion.flight.scale` (1.25) × the frame's size. Lean and wind curl are read live from `railTuning` (`lib/useFlight.ts`, railGL).
- The four green sheets are fitted as paper3d poses (1400 px lens, IoU 0.95–0.98) in `lib/flight.ts` (`DESK_SLOTS`, `DESK_LINE`); past the ends the line runs on straight until a sheet is wholly past the screen's side. The canvas runs past the section's top and bottom (`extentOf`, `.flightOpen`). Phone has no frame: the desktop composition through a 390 window (x from 200, × 0.42). Pictures are Hero › Posters. If the owner redraws the line or sheets, refit and update `DESK_LINE`/`DESK_SLOTS`.
- The sections after ExtraPoster live in `.afterFlight`, so a section's parent is not the stage: anything that resizes the page (the Services fold) shortens `section.closest(".stage")` and moves the siblings in the layer (2026-12-19: the fold shortened the layer and left 1577 px of empty page under the Footer). Check: page height minus Footer bottom is 0 after round trips.

### Works › Projects (home)

- Changes project by mask reveal, not by sliding the row (2026-12-16; reference `~/Movies/FindVideo Gallery/text-17-650.mp4`): each piece (`data-part`: year, type, title, picture, VIEW) is its own mask; old pieces leave upward, then new ones rise, left to right. Timing in `motion.reel.row*` tokens.
- The row changes only when the reel lands (scroll rests `reel.rest`, snap picks the project); while the reader pushes the reel back and forth it keeps its project (2026-12-16).

### Works page (`/works`)

- Scroll pushes the deck one project per step along an S (2026-12-16): two springs in a row (a guide eases to the target, the deck follows the guide), each 1.6× `motion.rail.push.frequency`, damping `push.damping` (2026-12-17: a single spring set off at full pelt and the change of shape read as a jerk).
- Anything added to a sheet's bow (wind curl) follows `tanh(bow)`, never `sign(bow)`: the bow changes sides mid-flight and a sign flips in one frame. Check smoothness numerically (per-sheet corner travel per frame and its second difference; worst 2.2 px desktop, 0.35 px phone).
- **A fast scroll runs the strip, never swaps pictures** (2026-12-18): never move `at` by anything but whole decks (multiples of n: same picture, same place); beyond two decks behind it is shifted by decks, the rest it runs. Left behind, both springs run at least `push.chase` × distance projects/s, capped at `push.maxSpeed` (6, 14; on the panel). The old rule (jump to three short of the target) swapped pictures in place.
- Code: `lib/rail.ts` (slots, axis, `poseAt`), `lib/useRail.ts` (hold, endless, push, draw). Desktop board scales to fit a short window.
- **Posters are real bent paper in perspective** (2026-12-17; reference: After Effects flying paper with CC Cylinder, youtube lazj6wFnLkw). `lib/paper3d.ts`: the picture's 1.545:1 rectangle bowed two ways independently, across its width (`cu`) and down its height (`cv`), turned yaw → pitch → roll, seen through a lens centred on the sheet (`focal`, 1400 px desktop). Drawn with WebGL (`lib/railGL.ts`, perspective-correct texture, back is plain paper, light shading; 2D fallback). Mesh is 44 × 30 (6 rows showed creases on a sheet bowed down its height).
- **Shape reference** (2026-12-17): Figma 44:2707–2709 (the three sheets, full) and 44:2710 (a cross on each = the picture's two axes; a curved stroke means the surface bows that way). Desktop poses are fitted to outlines (IoU 0.91–0.92) and crosses; phone poses keep their desktop counterpart's bows. Twist and diagonal bow were tried and add <1%: the remaining mismatch is hand-drawn edge flourish no smooth sheet makes.
- **Rejected**: a 2D silhouette warp with travelling-wave flutter (crude, too strong), rigid turning to face the path (card spinning), path deform (owner: too bent).
- Idle is a small float (rise/fall, rock, curl breath); in flight the sheet tips and curls slightly, both capped with tanh. The hero's poster deck still uses the old 2D engine (`lib/posters.ts`, `lib/sheetPaint.ts`).
- Rail axis (2026-12-16): sheet centres fly the S the owner drew over the desktop frame (Figma Vector 5632, beside section Works); size, turn and curl pass smoothly through the three fitted poses. Phone has no drawn line: its axis is the smooth curve through its three slots. If the owner redraws the line, update `DRAWN`/`DRAWN_AT` in `lib/rail.ts`.
- **The rail comes on after the headings** (2026-12-18): nothing is drawn until the page has arrived and the display type has finished rising (`intro(board, { onHeadings, onDone })` in `lib/reveal.ts`; Gallery sets `data-headings` / `data-entered` on the section), plus `motion.rail.enter.after` (500 ms), at most `enter.wait` after arrival. Then the strip runs in from the top end of the axis (top right on both boards) as a train, slowing at an even rate: offset D·(1 − t/T)², D = `enter.distance` (≥ 4) projects, T = `enter.duration`. The lead starts at u = −2 (just off screen) so it shows at once; sheets the train has not brought (`head < m < tail`) join only from off screen, so scrolling during the entrance never pops a sheet in. While waiting the section carries `data-rail-entering` and `railHit` takes no pointer. Panel group Lúc xuất hiện; changing either knob replays it.
- Scroll is endless (2026-12-17): the run is `LOOPS` (24) decks, the page opens mid-run, and when the scroll rests ≥2 decks from the middle it jumps back by whole decks (invisible). Phone board is held by its top edge (bio runs past short windows).
- The owner tunes the rail live on `/works` (panel `components/works/RailTuner.tsx`, owner only): `motion.rail.size.contrast`, `size.falloff`, `perspective`, `shade`, `bob.*`, `push.*`, scroll per project. Values live in `lib/railTuning.ts`; Lưu commits only the changed numbers into `design/tokens.json` via `lib/tokenSave.ts` (text edit, layout kept). The generated token files are then stale in git until the next `npm run tokens`: pull and run it before working on tokens.

### Preloader

2026-12-17 desktop; **both boards since 2026-12-19** (owner). Figma Port 2028 › Preloader (section 39:1412).

- `components/Preloader.tsx` on `/` only, first open of a visit (`sessionStorage portd:preloaded`), fresh navigation (not reload/history/anchor), either board, motion allowed; the head script adds `html.preloading`. `/?preloader` replays it on demand. Pinky's vector is `lib/pinkyArt.ts`. Timings `motion.preloader.*`, layer `layer.preloader` (98). The page's motion waits through `waiting()` / `markArrived()` in `lib/arrival.ts` (`underCover()` is the pink cover only).
- **Current state (2026-12-18, approved on `preview/hole-first`)**:
  - Scenes 1–3 are cut (the close-up rise, the hello copy, the eye following the pointer). The preloader opens on the Hero.
  - No wait before it runs: the hole's opening and the count's 00 are CSS animations from the first paint (`.preloader__holeOpen`, `.preloader__digit--first`, durations `--pl-hole`/`--pl-count`). Pinky's SVG group is clipped to the hole from the markup. Nothing before the landing waits for the Rive file or the fonts; only (dict) waits for fonts.
  - Peek (`peek` 2 s): she comes up until her whole eye shows, looks left, then right, then at the reader, then jumps (this reverses an earlier no-looking-about rule).
  - Landing → Hero (2026-12-18, approved on `preview/landing`): she jumps 140 px out of the hole on a light stretch (0.97 × 1.05) and turns round once on the way up (`spin`: the eye slides round and hides at her back, two brand-purple streaks sweep her front). Two mirrored trains of three posters follow her out, always behind her, as real bent paper (`lib/trains.ts`; no fading trails — rejected). They dive into one gathering point under the bottom edge, on the Hero deck's own arc. She lands as the last sheet goes under (a second stomp was rejected); the Hero's posters burst out of that point and slow evenly to the deck's pace (`motion.posters.burst`).
  - Loading count (Figma 44:2790), top right, Cilati `d237`. Each digit is its own masked column, cut to the figures' ink (0.16/0.17 em), travel 0.68 em, `power4.out` (no bounce). **Every column moves on every change** (a digit that stays is pushed out and comes back), `count` 650 ms, columns 80 ms apart (owner, 2026-12-19: even, and slower). A column's width eases with its digit; a change waits for the one before; only the newest value shows. **It goes into its mask the moment it reads 100** (owner, 2026-12-19), even while she is in the air. It shows the real share loaded of what the home page needs (fonts 1, Rive 2, each poster picture 1, page load 2; each capped at `wait`). The count sits under the posters (`.preloader__under` z 0, canvas z 1, top board z 2). Read the live timings in `tokens.json`; the latest commits on main describe the newest pacing.
  - **The Hero starts** `handoff` (0.1 s) after both the count has gone and she has touched down, counted from the touchdown itself, not the end of her squash: `markArrived()`, its type and the poster burst (`touchdown()` and `land()` are split for this).
  - A loading-driven option (her motion and the posters paced by the loading) was built and shown on 2026-12-19; the owner kept the time-driven run and it was removed.
  - (dict) comes up at the top left as she jumps and stays for the Hero (`data-handed`, `lib/reveal.ts`).
  - Her drawing stays over the Hero until `pinkyReady()`; the eye is drawn white/black like Rive.
  - Whole run about 4 s on a fast connection. Known: text:audit reports 6 drift findings on the 390 board in MoreWorks (Lively, My partner…), on main before the preloader.
  - **Phone board (owner, 2026-12-19; approved on `preview/phone-preloader`)**: the same run, fitted round the phone Hero's Pinky (127, 278, 138.2 wide: everything about her scales by 138.2/163), every place in rem on the 390 board (owner: "đo bằng rem"). (dict) exactly as the phone Hero sets it (`mi37`, plum, 24/24) and handed to it. The count in `m120` (Cilati 120 px), its figures' tops level with (dict)'s, ending on the 24 margin. The trains narrowed to the phone and half the desktop's size (lens 900), gathering where the phone deck's laps start (`gatherOf(PHONE_PATH)`). Both overlays are in the page (`<Preloader board="desk" />`, `board="phone"`); the breakpoint shows one and only that one runs. Each overlay's SVG ids carry its board (`plHoleClip-phone`…): shared ids made the phone use the desktop's hole clip. Geometry: `DESK` / `PHONE` in `components/Preloader.tsx`.
- Earlier passes (2026-12-17) and why they changed: the first cut read stiff (squash/stretch about the feet, anticipation, settle were added); one smooth rise replaced a step-by-step rise; no bounce on copy leaving upward.

### Cursor

- Over a link or button: the pink trail melts away and the cursor zooms into a pink lens wrapping the button, with hover-17's torn boiling edge; the button's word is redrawn on the lens in white (`color.white`) and rolls with the original. No colour inversion (owner's choice). Every `.label` is wrapped, disabled ones (no case study yet) included; a two-line label is measured by its `.roll`. Room round the word: 26 px sides, 18 px top/bottom. Too-big clickables (cards, rails) keep the swelling head. (2026-12-15)
- Name lens (2026-12-17; Figma 44:2742): over an element with `data-cursor-label` (the Works page's middle poster, `railHit`) the lens follows the pointer and carries the name in white, 24 px Moraic, tracking -0.05em, line height 0.9, room 48/44 px (`motion.cursor.label*`); size follows the text. `lib/cursorLabel.ts` breaks the name into as few lines as fit 190 px, most evenly, never an orphan (a single last word shorter than half the longest line). The name updates if the page scrolls under a still pointer.

### Page transition

- (2026-12-16) Pressing a link to another page of the site floods the cursor's pink lens out from the button until the screen is pink (phone: from the tapped button's box); the next page opens under the same pink (head script reads sessionStorage `portd:cover`, sets `html.arriving`), which draws back in one run to nothing at the middle (2026-12-17: no resting blob). Entrances, the poster deck clock and the Works rail start one frame after the pink is gone (`lib/arrival.ts`: `arrived()`, `arrivedAt()`). Any new motion that starts on page open must wait on `arrived()`.
- Page name on the pink (2026-12-17; Figma Port 2028 › Page Transition, node 41:2678): the destination's name (the pressed button's word title-cased, or `data-page-name`) rises letter by letter, each letter its own mask, d160 white (m90 phone), lifted 0.1125em; the page goes as the last letter lands; the next page shows the same name (`--cover-name`) and the letters leave upward one by one as the pink starts back. The name is clipped to the pink shape.
- Timing (2026-12-17): the pink is eased on screen coverage, not size (`coverRun()`): eased on size, a circle bigger than the window uncovered the screen in a rush. Percentages mean how much of the screen is pink: the name rises at 50% covered (`nameAt`), stands `nameHold` and `hold`, and leaves the moment the pink starts to draw back (`nameOutAt` 1). Letters: in power3.out, 1.1 s, 55 ms apart, from 155%; out power2.out 600 ms. Read the live values in `tokens.json`.
- The pressed button (cursor and its lens word) disappears at the press (`html.leaving`). Code `components/PageTransition.tsx`, shared lens drawing `lib/lens.ts`, values `motion.transition`, `layer.transition` (under the cursor). Same-page anchors, links out, new tabs, `/keystatic`, `/map`, `/api` and reduced motion skip it.
- The owner tunes it live on any page (panel `components/TransitionTuner.tsx`, top right): every `motion.transition` timing plus three eases (`motion.ease.spread`, `nameIn`, `nameOut`). Chạy thử plays it without leaving; the draft (localStorage `portd.transitionTuning.v1`, `lib/transitionTuning.ts`) is applied on the page a real press lands on. Lưu commits only changed values into `design/tokens.json` (`lib/tokenSave.ts` writes eases as Bézier + GSAP name). Owner panels carry `data-cursor="off"`.

### Owner panels

- Owner only (2026-12-17): a tuning panel opens only when `isOwner()` (`lib/owner.ts`) — GitHub says the account signed in to the CMS in this browser can push to the repo, checked once per visit, no request for visitors. No `?tune`, no localStorage flag alone. Drafts apply only when `knownOwner()`. A new owner tool uses the same gate.

## Design tokens (2026-12-15)

- Every design value lives in `design/tokens.json` (DTCG 2025.10 format): colours, fonts, type scale of both boards, boards and breakpoint, layers, and all motion timing and choreography.
- Change a value there, then `npm run tokens` (also runs before `dev` and `build`). It writes `lib/tokens.ts`, `app/tokens.css` and `design/TOKENS.md`; never edit those three by hand. `npm run tokens:check` fails if they are stale.
- Code reads `tokens` from `@/lib/tokens`; CSS uses `var(--color-*)`, `var(--motion-*)`, `var(--layer-*)` and the generated type classes.
- Layout measurements off the Figma frames (positions, slot sizes, arcs) stay in the section components: they are composition, not tokens.

## Section map (2026-12-16)

- **`design/site.yaml` is the website's spec** (owner, 2026-12-19: "file yaml làm spec cho website, cụ thể đến từng field"): every section and block, and every CMS field — its `type` (text, longText, url, image, select/option, object, list), label, hint, `required`, list `min`/`max`/`itemLabel`/`item`, image `folder` and `picture` rules (shape, ratio, minWidth). Its header explains the format in Vietnamese. `keystatic.config.ts` builds the whole CMS from it (no field written by hand; the built schema was checked identical to the old hand-written one), the CMS notices take their picture rules from it, `/map` and analytics read it.
- `npm run sections` (also before `dev`/`build`) checks the spec and writes `design/sections.json` (code imports it through `lib/sections.ts`; gitignored, never edit) with each field's `where` (the blocks it shows in, from `fields` and `uses`), and `design/SECTIONS.md` (gitignored). It fails on: an unknown type, a field with no parent or no block showing it, an option outside a select, an image without folder, two fields with one label on one form (the CMS preview tells fields apart by label), a `uses` that names nothing.
- `uses` on a block names fields of its `cms` entry (a key covers its children: `items`), or of 00 · Chung when that entry has none (a code-fixed Nav printing the email).
- Sections: 01 Hero, 02 ExtraPoster (id `flight`), 03 About, 04 Services, 05 Works, 06 Lively, 07 Contact; 00 Chung = shared copy (bio, email, zalo, socials). 08 Gallery lives on its own page (`"page": "/works"`); its posters read 05 Works › Projects; no CMS fields of its own.
- Home nav WORKS goes to `/works`; on `/works`, ARCHIVE goes to `/#works` (phone `/#m-works`). Phone `/works` keeps the frame's Passionate Crafter: Workaholic does not fit 390.
- Refer to a place as **Section › Block** (Hero › Posters, Works › Projects, Lively › Notes). Same id on both boards: phone files are `<Name>Mobile.tsx`, phone `data-section` is `m-<id>`.
- **Talk by the map's names, never by code ids** (2026-12-16). Before naming a section or block to the owner, read `name` in `design/site.yaml` (pull first). Ids stay old after a rename: today `lively` is **MoreWorks**, `contact` is **Footer**.
- Naming rules: section = one English word, numbered in the CMS (`01 · Hero`); block = one English noun; field label = Vietnamese noun, at most 3 words, never a behaviour; behaviour, sizes and counts go in the hint. The owner rejected descriptive labels such as "Poster bay ở Hero".
- `/map` is the owner's place to check names: a Figma-like canvas (own root layout in `app/map`, noindex, no analytics) with both boards as frames, every block outlined, Layers and Inspect panels. Pictures and outlines come from `npm run map:shots` (`scripts/map_shots.py`, Playwright against a running `next start`), written to `public/map/` and `design/map.json`. The script also flags hard-coded copy in red.
- The owner edits names on `/map` itself: never answer "message Claude to change it" in the UI. Save commits `design/site.yaml` to main through GitHub GraphQL with Keystatic's `keystatic-gh-access-token` cookie (`app/map/save.ts`), edited in place with the `yaml` library so comments and layout stay (`applyEditsToYaml`). Ids and order are not editable there. Pull before working: the owner may have committed renames.
- Every block carries `data-block="<id>"` on both boards. A new block or a change of layout: tag it, then re-run `map:shots` before pushing.

## CMS (2026-12-15)

- **Preview panel** (owner, 2026-12-19): `/keystatic` has the website beside the form (`app/keystatic/preview/`), board Máy tính (1024 wide, the same composition as any desktop) / Điện thoại (390), and the page the field shows on (Trang chủ, Trang Works). Clicking or typing in a field outlines where it lands in pink (solid: the element itself; dashed: the block, for fields drawn on the poster canvas) with the field's label, and scrolls there; a hidden Works › Projects row is brought forward. Typed words and a chosen picture show in the panel at once, only there, until Save. It knows the field by its label and, in a list's dialog, by the row clicked (`aria-rowindex`); recheck after upgrading `@keystatic/core`. The admin and its dialogs make room for the panel (`preview.css`); it opens by default at ≥ 1100 px and remembers open/closed and the board.
- **Every content field is marked where it shows**: `data-field="<entry>.<key>"` (several space-separated when one element shows several, e.g. a picture and its description) and `data-item="<row>"` for list rows, on both boards. A new field or a new place it shows gets the attribute in the same change, or the preview falls back to the block's outline.
- **The page in the preview holds still** (`lib/cmsPreview.ts`): the frame is named `cms-preview`; the head script then answers every prefers-reduced-motion query with reduce (resting sections, words in place, no preloader or page transition), `SiteAnalytics` and `ClickTracking` send nothing, and no owner panel opens.

- Copy and pictures are edited at `/keystatic` (Keystatic, in the repo). Data: one JSON per CMS entry in `content/`; pictures in `public/content/<part>/items/<n>/image.<ext>` (Hero pictures stay in `public/content/posters`). Fields live in `keystatic.config.ts`; `lib/content.ts` is the only reader. New copy goes there, never hard-coded in a section. Headlines and tokens stay in code.
- Live admin commits to `main` through a GitHub App (`portfolio-2026-cms`); without its 4 `KEYSTATIC_*` env vars `/api/keystatic` answers 503 naming what is missing. Vercel applies env vars only to deployments made after they are added.
- Keystatic drops an optional field from the JSON when it is empty. Every optional field must be read in `lib/content.ts` with a default (`?? ""`), or the next CMS save fails the Vercel build. After adding a field, save it empty once and run `next build`.
- The site lives in the `app/(site)` route group; `app/keystatic` has its own root layout so the board, cursor and global CSS never reach the admin.
- CMS notices (`app/keystatic/notices/`) speak Vietnamese after every action. They wrap `window.fetch` to see Keystatic's `createCommitOnBranch` call, read Vercel's commit statuses (context `Vercel – portd`), and `/api/cms/live`. Keystatic UI strings they read are English and version-bound: recheck them after upgrading `@keystatic/core`. Picture rules per slot live in `PROFILES` in `Notices.tsx`; content rules in `contentWarnings` in `watch.ts`. A new field or rule gets a notice there.
- urql aborts its fetch as soon as it has read the body. The fetch watcher must read its clone in full before returning the response, and a 2xx without `errors` is always a save. Tests must reproduce that (read, then abort).
- Save progress: 4 steps (`STEPS`/`phaseOf` in `app/keystatic/notices/github.ts`); on the site `components/OwnerDeployStatus.tsx` shows the same wait for the owner only. Every save is a full deploy, ~1 min.
- One Vercel project, `portd`, serves portd-nu (a duplicate import was deleted on 2026-12-16: on Hobby only one build runs at a time). A build alone takes ~35 s.

## Analytics (2026-12-15)

- Vercel Web Analytics: `<Analytics />` in `app/(site)/layout.tsx`, `components/ClickTracking.tsx` (clicks). Keystatic is not tracked.
- Every click on `a`, `button` or a disabled `.label` sends event `Click` with `label` (`data-click` overrides; mail links are `EMAIL`; project buttons are `VIEW · <title>`) and `where` (`<section> · desktop|phone`).
- Give `track="…"` on `RedButton` only when its words alone are ambiguous. `data-track` is taken by the services track geometry — never reuse it.
- Custom events are recorded only on a Vercel Pro/Enterprise team; page views work on Hobby.

## Site icons (2026-12-19)

- Tab icon: `app/icon.png` (64 × 64) and `app/favicon.ico` (16–64). iPhone home screen: `app/apple-icon.png` (180 × 180, opaque), name under it from `appleWebApp.title` ("Dict") in `app/(site)/layout.tsx`. Android: `app/manifest.ts`, not maskable (the DICT word runs to the corner). Sources: the owner's `assets/Brand` in the portfolio folder. A larger source (512+) would let Android use a sharper icon.

## Engineering notes

- Several Claude sessions push to main at once. Before pushing, rebase onto the newest main and re-apply only your own edits: never copy whole files over (generated token files and `lib/posters.ts` were nearly overwritten that way).
- The Mac's copy of the repo lives in the owner's iCloud folder (`PORTD PORTFOLIO 2026/site`, since 2026-12-19; before that `~/portd`). The Mac's Linux VM can fetch from GitHub but has no credentials to push. Push from the cloud workspace (add_repo, `git am` a patch from the Mac), then `git fetch && git merge --ff-only origin/main` on the Mac, so it never diverges. Firefox/WebKit Playwright do not install in the VM; run the three-engine checks in the cloud workspace.
- `pkill -f "<pattern>"` inside device_bash kills its own shell when the pattern is in the command line; stop servers by PID.
- Never run `next build` while `next dev` is running in the same folder, and the reverse: kill every next-server you started, `rm -rf .next`, then build.
- Section geometry for motion (track, reel, rail, room) is declared in markup via data attributes so one code path serves both boards.
- Held sections (Services, Works) are `position: sticky` layers inside a section that is taller by its run (`lib/hold.ts`). No ancestor of a sticky layer may use `overflow: hidden`; use `overflow: clip`.
- Breakpoint is 1024; the phone board stops growing at 520 wide. The numbers live in `lib/board.ts` and are repeated in `app/globals.css`.
- Do not put `loading="lazy"` on an image behind a clip-path mask: it never intersects, so it never loads.
- **Fonts never swap** (owner, 2026-12-17). Every `@font-face` is `font-display: block`; every face is listed in `FACES` (`lib/fonts.ts`), preloaded from it and awaited by `fontsReady()`, never `document.fonts.ready`; `/fonts/*` is immutable for a year, so a changed font needs a new file name (`design/fonts.lock.json`, `npm run fonts:check -- --accept`). `scripts/check-fonts.mjs` runs before every dev and build.
- **Canvas pictures never stay blank** (owner, 2026-12-17). Load them with `loadArt()` (`lib/art.ts`, retries); a bare `new Image()` outside `app/keystatic` fails the build. Content pictures are served as `path?v=<hash>` (`scripts/content-versions.mjs`) and are immutable for a year. The hero preloads its first pictures (`preload()` in `Posters.tsx`).

## Verification before every push (2026-12-15)

- Real window sizes: 390×664 (iPhone with Safari toolbars), 375×553, 1536×730, 1366×650, 820×1180, plus 1440×900.
- Three engines: Chromium, Firefox, WebKit (Playwright).
- Reload mid-page must land where it was; reduced motion must still reach every project and service.
- **Type audit** (2026-12-17): `npm run text:audit -- http://localhost:3000` against `next start` must report 0 findings before pushing a change to type or its motion.
- Audit and re-evaluation for round 6 are the two Claude docs titled Audit portfolio Dict and Đánh giá lại portfolio Dict.
