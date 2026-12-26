# Bug report — portd

Every bug the owner has reported, and every bug found while checking, grouped
by the part of the site it belongs to. Names follow the section map
(`design/site.yaml`). Newest last in each group.

**How to use it (every session, every task):**
1. Before work: find the group(s) the task touches (the table below says
   which group a task belongs to). Read every entry in those groups.
2. After the work, before pushing: re-check **every** entry in those groups,
   the fixed ones too, with the group's re-check. A fixed bug that is back is
   a regression: fix it in the same push.
3. A new bug the owner reports goes in here at once, in its group, with the
   date and the owner's words. Update the status when it is fixed (commit).

Status: **Mở** (open) · **Chờ quyết định** (needs the owner's call) ·
**Đã sửa** (fixed, commit) · **Cố ý** (owner says it is meant) ·
**Chờ thiết kế** (decided, waiting for the owner's design).

## Two sides (owner, 2026-12-23)

*Phải phân theo mặt kĩ thuật và mặt thiết kế.* The **Side** column is the
classification: every bug is one of the two, and any list of bugs given to
the owner is sorted by it first, then by kind.

- **Kỹ thuật**: the site runs wrong. The owner sees only the symptom, so an
  entry here reasons to the cause: symptom, cause, fix. Kinds: Cuộn, Tải
  trang, Link and bàn phím, SEO and bảo mật, Công cụ.
- **Thiết kế**: anything the owner can see is wrong, whatever its cause in
  the code. Kinds: Typo, Responsive, Element (Preloader and Pinky, poster,
  cursor, nút and menu, note, thẻ, ảnh dự án), Hình ảnh, Nội dung. A type
  jerk is Typo even when the cause is the engine.

The lettered groups below (by section) only say what to re-check when a part
of the site is touched; they are not the classification.

Open or waiting (2026-12-26):

| Side | Open |
|---|---|
| Thiết kế | Typo: C1 (the owner to look on an iPhone); cursor: H7, H8, H12, H13, H15, H16 (the owner to look); D3, E4 (sharper pictures); E1, F9, J9 (real copy and pictures); F2 (the owner to look at the flight on the Works page); I11 (the owner to look at the rows of Skills); F12–F15 (the owner to try the snap in Works › Projects); from the 84 test cases, waiting for the owner's call: H25 (email on the phone), F16 (project names under a finger), H26 (1024 × 1366), H27 (small type), H28 (English copy) |

## Which group a task belongs to

| Group | Covers | Re-check |
|---|---|---|
| A. Preloader | `components/Preloader.tsx`, `lib/trains.ts`, the head script's `preloading`, the loading count | `/?preloader` on desktop 1440×800 and phone 390×664 and 375×553, Chromium/Firefox/WebKit, no page errors; film it and look at it frame by frame (count, Pinky, trains, landing, handover) |
| B. Hero › Posters | `components/Posters.tsx`, `lib/posters.ts`, the burst | reload `/` (no preloader) desktop and phone: posters come up from under the bottom edge, none pops in; scroll down and back up: no poster out of nowhere |
| C. Type and fonts (both boards) | `lib/fonts.ts`, `@font-face`, masks (`maskUp`), `lib/reveal.ts`, `lib/keepPlace.ts`, anything that moves text | `npm run text:audit` (must be 0 findings), `npm run layout:probe` (0 jumps at unmask), `python3 scripts/jitter_probe.py` on the phone board in Chromium **and** WebKit |
| D. About | sections About / m-about | settled screenshots desktop and phone |
| E. Services | sections Services / m-services | settled screenshots desktop and phone, CMS content |
| F. Works | sections Works / m-works, `/works` Gallery | settled screenshots, the rail on `/works` |
| G. MoreWorks and Footer | sections MoreWorks (`lively`) / Footer (`contact`), both boards | settled screenshots, `jitter_probe.py` in WebKit, gap under the Footer is 0 |
| I. ExtraPoster | `components/sections/Flight.tsx`, `lib/useFlight.ts`, `lib/flightCopy.ts`, `lib/flight.ts` | scroll through the hold on desktop 1440×900 and phone 390×664, Chromium/Firefox/WebKit: Intro comes up as the 4th poster comes in, Skills when 2 are left, rows 0.18 s apart, each number, title, then rule; scroll back up: copy stays, posters run back; reload mid-hold plays, reload below shows at rest; reduced motion shows it; no peek under the masks (text:audit) |
| J. Detail | `/works/<slug>` (09 · Detail): `components/sections/Detail.tsx`, `mobile/DetailMobile.tsx`, `app/(site)/works/[slug]` | desktop 1440×800 and 1366×650: the first picture, the name and the skills start on one line, pictures 80 px apart; only the pictures move, they pass over the headline and leave by the window's top edge (Figma 72:1293), the last one ends 48 px above the window's bottom; PREV./NEXT open the neighbours (the first's PREV. is the last); phone 390×664 reads top to bottom with PREV./NEXT under the pictures; 3 engines, no page errors |
| K. Collect | `/collect` (10 · Collect): `components/sections/Collect.tsx`, `mobile/CollectMobile.tsx`, `lib/useStrip.ts` | desktop 1440×800: every panel at rest matches Figma Collect 64:204; the last picture of each slide fills the window at every size (also taller than 800); past the last project comes the first with no jump, wheel and touch; the headline is there only at the start and leaves with the scroll; the Go to links can be pressed; a reload opens on project (01), back and forward keep their place; ← / → step a panel; phone 390×664 and 375×553; reduced motion: strip runs, no depth; 3 engines, no page errors, no sideways overflow |
| H. Page as a whole | page transition, scroll, reload, sizes | the sweep: 6 window sizes × 3 engines, `/` and `/works`: page errors, sideways overflow, gap under the Footer, broken pictures, reload keeps its place |

## A. Preloader

| # | Side | Reported | What | Board | Status |
|---|---|---|---|---|---|
| A1 | Thiết kế · Element: Preloader, Pinky | 2026-12-17 | Motion stiff and robotic | desktop | Đã sửa (08873bf) |
| A2 | Kỹ thuật · Công cụ | 2026-12-17 | Can't play it again to check it | desktop | Đã sửa: `/?preloader` (08873bf) |
| A3 | Thiết kế · Element: Preloader, Pinky | 2026-12-17 | Pinky rises in several steps; stretches too much going in | desktop | Đã sửa (08873bf) |
| A4 | Thiết kế · Element: Preloader, Pinky | 2026-12-17 | Delay after landing before the Rive Pinky and the page | desktop | Đã sửa (08873bf) |
| A5 | Thiết kế · Typo | 2026-12-17 | Text bounces | desktop | Đã sửa (08873bf) |
| A6 | Thiết kế · Element: Preloader, Pinky | 2026-12-17 | The rise at the start appears instantly instead of rising | desktop | Đã sửa (08873bf); later scenes 1–3 cut (158680c) |
| A7 | Thiết kế · Element: poster | 2026-12-18 | Fading trails behind the posters look bad; use paper physics like Works | desktop | Đã sửa (ab65580) |
| A8 | Thiết kế · Element: Preloader, Pinky | 2026-12-18 | After landing she stomps a second time | desktop | Đã sửa (ab65580) |
| A9 | Thiết kế · Element: poster | 2026-12-18 | Posters fly in front of Pinky | desktop | Đã sửa (ab65580) |
| A10 | Thiết kế · Element: Preloader, Pinky | 2026-12-18 | Jump stretch too long | desktop | Đã sửa (ab65580) |
| A11 | Thiết kế · Element: Preloader, Pinky | 2026-12-18 | Loading digits jump around | desktop | Đã sửa (158680c, 1599e10) |
| A12 | Kỹ thuật · Tải trang | 2026-12-18 | Count stuck at 23: not the real loading | desktop | Đã sửa: real share loaded (158680c) |
| A13 | Thiết kế · Element: Preloader, Pinky | 2026-12-18 | Count drawn over the posters | desktop | Đã sửa (158680c) |
| A14 | Thiết kế · Element: Preloader, Pinky | 2026-12-18 | Count pushed out of the window instead of into its mask | desktop | Đã sửa (158680c) |
| A15 | Kỹ thuật · Tải trang | 2026-12-18 | A second of nothing before the preloader runs | desktop | Đã sửa (158680c) |
| A16 | Thiết kế · Element: Preloader, Pinky | 2026-12-19 | Count must go into its mask the moment it reads 100 | desktop | Đã sửa (1599e10) |
| A17 | Thiết kế · Element: Preloader, Pinky | 2026-12-19 | Count changes uneven and too fast | desktop | Đã sửa (1599e10) |
| A18 | Thiết kế · Responsive | 2026-12-19 | (found) Phone overlay used the desktop's hole clip: Pinky showed under the hole | phone | Đã sửa (a811fa3) |
| A19 | Thiết kế · Element: Preloader, Pinky | 2026-12-23 | "khi pinky chưa đáp xuống đất hẳn thì sẽ không thấy được bóng của pinky": her shadow showed under her in the air | both; the Works page too | Đã sửa, chờ chủ xem (see this push): no shadow until she touches the ground, then it spreads in `motion.preloader.shadow` (220 ms) |
| A20 | Thiết kế · Element: Preloader, Pinky | 2026-12-24 | Hero reloaded (no preloader): Pinky just stands there; "pinky sẽ xuất hiện như lúc đầu của preloader luôn, chỉ là không ngó trước sau, sẽ nhảy lên từ lỗ luôn" | both | Đã sửa, chờ chủ xem (see this push): on a reload the hole opens at once and she jumps straight out of it, turning round once (`<Pinky enter="reload">`, `pinkyJump` on `<html>`). "pinky đáp đất thì poster mới appear" (same day): the Hero's posters are held until she touches the ground (`beforeLanding()` in `lib/arrival.ts`) |

## B. Hero › Posters

| # | Side | Reported | What | Board | Status |
|---|---|---|---|---|---|
| B1 | Thiết kế · Element: poster | 2026-12-19 | Without the preloader the posters pop in; reuse the burst | both | Đã sửa (1599e10) |
| B2 | Kỹ thuật · Cuộn | 2026-12-21 | Scrolling back up out of ExtraPoster, the posters never come back into the hero: it stays empty | both | Đã sửa (see this push) |
| B3 | Thiết kế · Responsive | 2026-12-22 (found) | On a tablet (phone board in the middle of a wider window) the posters were cut in mid-air at the board's edge, 520 px wide; the same for ExtraPoster's posters and MoreWorks' notes | tablet | Đã sửa (see this push): `.msec` no longer cuts the sides, the page does; both decks' canvases are as wide as the page and the arc is carried on until a sheet is past its edge |

## C. Type and fonts

| # | Side | Reported | What | Board | Status |
|---|---|---|---|---|---|
| C1 | Thiết kế · Typo | 2026-12-19 | "Giật phông" on the phone: type looks like it jerks; feels as if desktop fixes were not carried to the phone (owner confirmed on an iPhone) | phone | Đã sửa, chờ chủ xác nhận trên iPhone (see this push). The fonts never swapped (all faces loaded by 0.3 s, root size steady). The shake was moving text redrawn every frame by Safari: the MoreWorks notes (G2) and the drifting headlines. Both now move on their own layer (`force3D`, `will-change`, `backface-visibility`), so Safari moves the drawn text instead of redrawing it. |
| C3 | Thiết kế · Typo | 2026-12-20 | Type jerks at the end of its entrance: the mask frame looks wide while the words rise, then narrows when the animation ends | both | Đã sửa (see this push). Wrapping the words in masks changed where the engine laid them out (type trimmed by `text-box`): WebKit played Works, MoreWorks and the phone's About/Works headings 8–32 px lower and they jumped up when the masks came down; Firefox did 2–5 px on the Hero/Gallery bio. `lib/keepPlace.ts` reads every line's place before the masks go on and nudges each mask back (`position: relative; top`), re-reading from a copy of the original markup while the masks are up. `npm run layout:probe` (all engines, both boards, both pages): 0 jumps at unmask; text:audit 0 findings. |
| C4 | Thiết kế · Typo | 2026-12-22 (owner) | "Bị trồi 1 xíu chữ trước khi text appear": before a line of copy comes up, the tops of its letters already show as thin dashes under its mask (Collect, Detail, Hero/Works bio, About, Services, ExtraPoster) | both | Đã sửa (see this push). Every split line and word was parked a flat 155% of its line box below its mask; with a line height under 1 (40 px at 0.9, 12 px at 0.8…) the glyphs reach past the box and 0.7–5.6 px of ink stayed inside the mask's lower edge. Now parked by `clearOf(el)`, measured on the line's own ink. Measured: 30 slivers on the live site (/works/01, /collect, Chromium), 0 after, 3 engines, 4 pages, both boards. text:audit checks it (`linepeek`). |
| C2 | Kỹ thuật · Công cụ | 2026-12-18 (audit) | MoreWorks: "Lively" and the note "My partner" read 11 px and 30 px off after a long jump | phone | Đã sửa: not a bug in the page. The audit compared the same scroll number before and after ExtraPoster leaves the page (the page moves up by its height), so it measured two different places. `scripts/text_audit.py` now returns to where the calm scroll ended; text:audit 0 findings. |
| C5 | Thiết kế · Typo | 2026-12-22 (found) | In a window that draws a board smaller (the Archive under 800 px of height, held sections on a phone on its side) a title could stand on one line, cut off, while it rose, and fall into two when it was done; the masks were measured in the wrong px | both | Đã sửa (see this push): what is read on screen and written as style goes through `lib/drawnScale.ts`; `text:audit` reads such boards right too |
| C6 | Thiết kế · Typo | 2026-12-22 (found) | WebKit: 1 px of some 16 px lines still showed under the mask before they came up | desktop | Đã sửa (see this push): more air in `clearOf` |
| C7 | Thiết kế · Typo | 2026-12-23 (found) | WebKit (iPhone, Safari): a word broken at its hyphen (user-centric in the bio on the Works page) kept its next letter on the line above while the lines rose, user-c / entric, then the letter jumped down and the line slid 8 px as the masks came off | phone | Đã sửa (see this push): `measure` in `lib/lines.ts` took the empty box WebKit gives that letter at the end of the line above |
| C8 | Thiết kế · Typo | 2026-12-23 (owner, with a screenshot of Archived) | *lỗi mask từ vị trí quá xa*: text came up from an edge far under its place. Measured: nearly every mask on every page; Archived 91 px (phone 50), a project headline 107 px | both | Đã sửa, chờ chủ xem (see this push): the edge lies right under the ink of each piece; 0 far, 0 pixels cut |
| C9 | Thiết kế · Typo | 2026-12-23 (found) | WebKit (Safari): PREV., NEXT, GRADUATION PROJECT and some 12 px lines rose with their lower half, or their second line, missing, and got it back when the mask came down | desktop | Đã sửa (see this push): `giveRoom` in `lib/maskup.ts`. Left: a soft 1 px row at the foot of 20 px button words in WebKit, its rounding of moving text |

## D. About

| # | Side | Reported | What | Board | Status |
|---|---|---|---|---|---|
| D1 | Thiết kế · Responsive | 2026-12-19 (found) | The graduation photo covers "Me" and "just" in "This is Me just graduated" | phone | Đã sửa (see this push): owner 2026-12-22 — open the section up so about 80% of "Me" and 70% of "just" show |
| D2 | Kỹ thuật · Link, bàn phím | 2026-12-22 (found) | The GRADUATION PROJECT button has no link: `RedButton` gets no `href`, so pressing it does nothing | both | Đã sửa (see this push): owner, 2026-12-23, *graduation project sẽ chuyển sang mooni mobile application project detail*; `graduation` in `lib/content.ts`, both boards |
| D3 | Thiết kế · Hình ảnh | 2026-12-22 (found) | The About photo is 510 px wide and shown 539 px wide at 1440: soft on a sharp screen. Its Figma original (39:23, 960 px) is there, but figma.com could not be reached to fetch it | both | Mở (needs the picture, in Keystatic) |

## E. Services

| # | Side | Reported | What | Board | Status |
|---|---|---|---|---|---|
| E1 | Thiết kế · Nội dung | 2026-12-19 (found) | Placeholder content: the four cards share one text, cards 1–3 one picture, and cards 3 and 4 one name, E-commerce Platforms, the design's sample (2026-12-22; before, "(service three)" and "Abc") | both | Mở (CMS content) |
| E2 | Thiết kế · Typo | 2026-12-19 (found) | On entering, the next card's title "Landing Page" shows faded at the right edge (house rule: text appears by mask) | desktop | Đã sửa (see E7): the owner reversed it on 2026-12-24, and frame 27:1006 as it is now shows nothing at the right edge |
| E3 | Thiết kế · Element: note, thẻ, ảnh dự án | 2026-12-21 (owner) | Reaching the 4th card, the page moves on before its picture has opened and its words are up: it cannot be read (at release the picture was still about two thirds shut) | desktop | Đã sửa (see this push): after the settle the board holds still for a read (`read` 700 design px, settle 170 → 240), so the 4th card is all the way up and stands for a moment before the page moves on |
| E4 | Thiết kế · Hình ảnh | 2026-12-22 (found) | Pictures of cards 1–3 were 279 px wide and looked soft | both | Đã sửa (see this push): the same crop cut again from the 1920 px picture of Mooni, 1081 px wide. Card 4's (320 px) has no larger original here: Mở (CMS) |
| E5 | Thiết kế · Typo | 2026-12-22 (found) | The titles ran over the caption Service as the cards went past it | desktop | Đã sửa (see this push): the words go behind an edge 16 px past the caption |
| E6 | Thiết kế · Nội dung | 2026-12-22 (found) | Include (3) Focus Areas, with 4 cards | phone | Đã sửa (see this push): it counts the cards |
| E7 | Thiết kế · Element: note, thẻ, ảnh dự án | 2026-12-24 (owner, with three screenshots) | *lỗi của trạng thái default của section service*: beside the headline the next card showed: its title in grey on arriving; its title in black, its text and its rule after scrolling back up, with the first picture still at its tall height; its text after the window changed width | desktop | Đã sửa, chủ đã duyệt 2026-12-24 (see this push): the default is the first card alone, whichever way the reader gets there |
| E8 | Thiết kế · Element: note, thẻ, ảnh dự án | 2026-12-24 (owner, with a screenshot) | *scroll khỏi section này và scroll ngược lại nhanh thì bị phát hiện là section này bị tua ngược animation*: the section ran back to its default on a clock of 1.1 s after the reader left, so a quick turn back caught it in the middle | both | Đã sửa, chủ đã duyệt 2026-12-24 (see this push): it is put back in one step while out of the window; coming back up shows the default only |

## F. Works

| # | Side | Reported | What | Board | Status |
|---|---|---|---|---|---|
| F1 | Thiết kế · Element: poster | 2026-12-19 (found) | Posters crossing cover the italic "Works" in "Most Works" | desktop | Cố ý theo Figma (2026-12-22): frame 27:1006 draws a poster over Works |
| F2 | Thiết kế · Element: poster | 2026-12-21 | Works page: the posters only hover — they shiver and sway, but nothing reads as a poster flying (Hero and ExtraPoster do: perspective, a path, the paper bending) | both | Đã sửa, chờ chủ xem (see this push): a moving sheet now dips, banks, turns, bows deeper, flaps and lifts off the line with its speed (`lib/paperFly.ts`, `motion.rail.fly`, panel Lúc bay) |
| F4 | Thiết kế · Element: poster | 2026-12-21 | Works page: the posters only come on after all the type has risen (about 2 s); they should follow the words by about half a second | both | Đã sửa (see this push) |
| F5 | Thiết kế · Element: cursor | 2026-12-21 | Works page: the project's name on the cursor lingers after the pointer leaves the poster and sits over the word of the next button (HOME, ARCHIVE…) | desktop | Đã sửa (see this push) |
| F6 | Thiết kế · Element: cursor | 2026-12-22 | The name on the cursor (Works page poster) does not disappear the way text does: it was cut off by the closing lens, its lines shared one clip so the lower line slid over the upper one, and a new name replaced the old one with no motion | desktop | Đã sửa (see this push): each line its own mask, lines go up behind their own top edges while the lens holds open, the new name rises after the old has started leaving. |
| F7 | Thiết kế · Element: cursor | 2026-12-22 | Pressing a project on the Works page: its name on the cursor vanished in one frame with the cursor instead of leaving by its masks | desktop | Đã sửa (see this push): the lines are set again in white over the pink at their exact place and pushed up out of their masks like the pressed button's word. |
| F8 | Thiết kế · Responsive | 2026-12-22 | Works › Projects on the phone: the posters should be 4:3 across | phone | Đã sửa (see this push) |
| F3 | Thiết kế · Element: Preloader, Pinky | 2026-12-21 | Works page: on load the portrait just stands there (no mask entrance) and Pinky pops in; she should come up out of a hole and jump, as in the preloader | desktop (the phone /works has neither) | Đã sửa (see this push) |
| F9 | Thiết kế · Nội dung | 2026-12-22 (found) | Works › Projects: all 9 projects carry the design's sample copy (Loại, Giới thiệu, Thể loại, Vai trò, Kỹ năng, Chú thích, Tháng 12), and projects 5–9 its year, 2025: not facts about the projects | both | Mở (CMS content) |
| F10 | Thiết kế · Element: poster | 2026-12-23 | Works page: "poster cứ bị xoay khi lướt chuyển làm chạm mép poster ngay trên": between two slots a poster turned up to 93° and its corner ran 40–81 px into the one above | desktop; on the phone they came within 2–12 px | Đã sửa, chờ chủ xem (see this push): the turn between slots is gone and neighbours keep 32 px apart (`motion.rail.swing`, `flex`, `apart`, `lib/railApart.ts`) |
| F11 | Thiết kế · Element: Preloader, Pinky | 2026-12-23 | Works page: "ở preloader pinky trồi lên thì phần mask rất ok, nhưng ở trang Works thì mask sai": coming out of the hole she was cut by a straight line at its middle, and her feet were cut again for about 0.25 s as she landed | desktop (the phone /works has no Pinky) | Đã sửa, chờ chủ xem (see this push): the preloader's own drawing and hole mask (`holeClip`), taken off once she is out |
| F12 | Thiết kế · Element: poster | 2026-12-24 | Works › Projects: "các poster khi scroll thì snap chậm quá, cảm giác lướt cứ bị trôi chứ không có độ snap lại" | both | Đã sửa, chờ chủ xem (see this push): the reel followed the smooth scroll's whole glide, waited for it to rest, then eased on slowly; now a spring takes it to the project the scroll is headed for at once |
| F13 | Thiết kế · Element: poster | 2026-12-24 | Works › Projects, after F12's first fix: "lướt thì bị khựng, cứ giật giật, cụm content chuyển thì bị giật mất tùm lum" | both | Đã sửa, chờ chủ xem (see this push): the reel leapt a whole project at each half way and stood in between, and a row still leaving was hidden in one frame when the next change came; now it runs evenly with the scroll and lands once, and no row is cut |
| F14 | Thiết kế · Element: note, thẻ, ảnh dự án | 2026-12-24 (first settled 2026-12-16) | Works › Projects: "khi scroll nhanh và liên tục thì info dự án cứ bị chồng overlap, lỗi này tôi từng nói rồi" | both | Đã sửa, chờ chủ xem (see this push): F13 let a leaving row finish while the next one rose; now each place in the row holds one project's piece at a time |
| F15 | Thiết kế · Element: poster | 2026-12-24 | Works › Projects: "phải drag một khoảng dài mới chuyển project được" | both | Đã sửa, chờ chủ xem (see this push): about 20 px instead of 85, from anywhere in the section; found on the way: a drag did nothing just before the page was held or while the row opened, and one begun there could skip a project |
| F16 | Thiết kế · Element: poster | 2026-12-26 (found) | On the Works page a project's name is only on the cursor: under a finger, tablet and phone, it is never seen | touch | Chờ quyết định |

## G. MoreWorks and Footer

| # | Side | Reported | What | Board | Status |
|---|---|---|---|---|---|
| G1 | Thiết kế · Element: note, thẻ, ảnh dự án | 2026-12-19 (found) | A note covers "GoodBye" | both | Giữ nguyên (owner, 2026-12-22: the note stays over GoodBye as composed); on the phone "be a" now flush left under "This could" (see this push) |
| G2 | Thiết kế · Typo | 2026-12-19 (found; owner confirmed on an iPhone) | While scrolling, the notes' text jumps frame to frame in WebKit (160–180 jumps of 7–98 px over the section) | phone | Đã sửa (see this push): each note slot and card on its own layer (`force3D` in `cardRail`, `will-change`/`backface-visibility` on `[data-cardslot]`, `[data-card]`), and the row no longer pulls itself sideways while the reader is scrolling (waits `cards.every` after the last scroll). Jitter probe in WebKit: 3–5 left, all the notes' throw-in entrance. The once-per-pass wrap of a note (1725 px) happens off the board (seam at x −669 / 1059). |

## I. ExtraPoster

| # | Side | Reported | What | Board | Status |
|---|---|---|---|---|---|
| I1 | Thiết kế · Typo | 2026-12-20 (found) | The Intro sentence's capitals peeked under their masks before it rose (40 px, 0.9 line height, parked at the house 155%) | both | Đã sửa (see this push): parked at `clearLift` (185%) |
| I3 | Thiết kế · Responsive | 2026-12-22 | ExtraPoster on the phone: the copy groups should stand apart (Intro top, Skills bottom, space between), the posters bigger and further apart | phone | Đã sửa (see this push) |
| I2 | Thiết kế · Responsive | 2026-12-20 (found) | Phone: the third poster lay over Skills' numbers when the list came up | phone | Đã sửa (see this push): the phone band is read from x 280, not 200 |
| I4 | Kỹ thuật · Cuộn | 2026-12-22 | *Bị giật chớp trước lúc cụm content thứ 2 hiện ra*: just before Skills came up the whole screen went blank for about 1.2 s | both | Đã sửa (see this push): the hold's scroll lock put `overflow: hidden` on html and body; the body then clipped its own box and nothing was painted at the scrolled position. The lock now only stops the input events. Video check: no blank frame, desktop and phone |
| I5 | Thiết kế · Element: poster | 2026-12-22 | After the reader stops scrolling, the posters should go on flying like while scrolling, in place | both | Đã sửa (see this push): `motion.flight.idle` |
| I6 | Thiết kế · Responsive | 2026-12-22 (found) | Phone on its side: Skills was written over Intro | phone | Đã sửa (see this push): copy and posters are drawn smaller until both fit |
| I7 | Thiết kế · Responsive | 2026-12-22 (found) | Very wide, low window (2560×1080): the captions were cut by the window's top | desktop | Đã sửa (see this push) |
| I8 | Thiết kế · Element: poster | 2026-12-23 | Once the scroll stops the posters only float, *như bị đơ*; they should flutter like in the owner's recording, in place, without going left or right | both | Đã sửa, chờ chủ xem (see this push): the flutter borrowed the Works page's flight values, three of them since set to 0; it now has its own (`motion.flight.idle`). The first cut flipped the whole sheet from arch to hollow (*hơi thô, chữ V thay vì chữ S, hơi nhanh*); now a slow S wave runs through the paper |
| I9 | Thiết kế · Element: poster | 2026-12-24 | *Lúc tôi lướt thì nó bị rung rất là mạnh*: the S flutter mixed with the scroll; it may only run once the section is scrolled through | both | Đã sửa, chủ đã duyệt 2026-12-24 (see this push): the flutter came up whenever the scroll slowed, so also between two turns of the wheel; it now waits for the end of the run |
| I10 | Kỹ thuật · Cuộn | 2026-12-24 | *Poster khi scroll xong thì bị giật chuyển shape sang quỹ đạo S, cần mượt hơn* | both | Đã sửa, chủ đã duyệt 2026-12-24 (see this push): the time the flutter takes to come up is kept in seconds and was divided as if in milliseconds, so the S came over the sheet in about 0.1 s, at any point of the wave. It now takes about 3 s and grows out of the bow the sheet stands in |
| I11 | Thiết kế · Element: text | 2026-12-24 | *Hiện tại nó đang hiển thị hơi cùng lúc, cảm giác bị cụt*: the rows of MOST FAVORITE PROJECTS came up almost at once | both | Đã sửa, chờ chủ xem (see this push): rows 0.18 s apart (was 0.05), the caption first, and in a row the number, the title, then the rule |

## H. Page as a whole

| # | Side | Reported | What | Board | Status |
|---|---|---|---|---|---|
| H2 | Thiết kế · Element: nút, menu | 2026-12-21 (owner) | Phone: tapping a text button that goes to another page (Go to HOME, …) made its word vanish at once under the pink, though it had come up through a mask | phone | Đã sửa (see this push): the word is set in white over the pink and pushed up out of its mask at the roll's pace |
| H3 | Thiết kế · Element: nút, menu | 2026-12-22 | Desktop: hover a button and press it, and its word vanishes at once; it should be pushed up out of its mask, then gone | desktop (and the phone's push made visible) | Đã sửa (see this push) |
| H4 | Thiết kế · Element: cursor | 2026-12-22 (owner) | The cursor changes shape too suddenly and stiffly for a liquid cursor: growing round a button's word it should spread softly, like the pink of the page transition | both (desktop cursor; the phone has none) | Rút lại (owner, 2026-12-22: "quá tệ"): reverted with H5, see H6 |
| H6 | Thiết kế · Element: cursor | 2026-12-22 (owner) | After H4/H5: "lấy lại bản cursor trước khi tôi yêu cầu chỉnh sửa về phần liquid và biến đổi shape, … không cần cố làm nó liquid mà chỉ cần smooth việc đổi shape" | both (desktop cursor) | Đã sửa (see this push): the earlier cursor back, each change of shape eased in and out (420 / 340 ms), carrying its speed when the goal changes |
| H5 | Thiết kế · Element: cursor | 2026-12-22 (owner) | "Tôi không thích nó bị snap": after H4 the lens still jolted whenever its goal changed mid-way (sliding to the next button, leaving and coming back): each change started a new run from a standstill, and between two buttons it shrank into the pointer and swelled again | both (desktop cursor) | Rút lại (owner, 2026-12-22: "quá tệ"): reverted, see H6 |
| H7 | Thiết kế · Element: cursor | 2026-12-22 (owner) | "animation của nó chưa mượt và vẫn giật, đã vậy còn bị chậm lại cursor khi hover": changing shape the cursor stutters, and over a button it slows down | desktop (the phone has no cursor) | Đã sửa, chờ chủ xem (see this push): the ease no longer restarts on every pointer move (lens at most 231 → about 30 px from the pointer on leaving a button), the head stays on the pointer throughout, the goo filter covers the trail instead of the window (median frame 50 → 16.7 ms on the test machine). Checked in Chromium, Firefox and WebKit. |
| H8 | Thiết kế · Element: cursor | 2026-12-23 (owner) | Over a button the cursor snaps to it and feels stuck to the lump, instead of just moving there and changing shape | desktop (the phone has no cursor) | Đã sửa, chờ chủ xem (see this push): the lens stays centred on the pointer, only its size changes; the pull to the button (`magnet`) is gone |
| H9 | Kỹ thuật · Cuộn | 2026-12-22 (found); again 2026-12-23 in WebKit (found by another session: 8438 of 10556 on the live site) | Jumping to the foot of Home (End key, scrollbar) stopped short of it; in WebKit Home stopped short of the top as well | both | Đã sửa (see this push). Three causes: the fold read the scroll after it shortened the page (2026-12-22); WebKit glides on its own for these keys, and the Services fold, setting the scroll half-way, ended the glide (the fold now waits for the scroll to rest); ExtraPoster's hold, or a layout measured again while the page loads, now and then caught an End. End and Home on Home are the site's own glide now, as the nav is |
| H12 | Thiết kế · Element: cursor | 2026-12-23 (owner) | Hovering the grey tab of the Go to row (the page you are on), the cursor still opened its lens round the word; it should have no effect there | desktop (the phone has no cursor) | Đã sửa, chờ chủ xem (see this push): the cursor passes over a grey tab as over bare page; the pink tabs keep the lens |
| H13 | Thiết kế · Element: cursor | 2026-12-23 (owner, with a video) | Going from a pink tab to the grey one the cursor jolts: the shape shrank, then swelled again (in the video 361 → 172 → 272 px wide), as the trail came back at the place it had been left while the lens went in under the head at full speed. The other way the trail was cut off in one frame. The grey word also dimmed | desktop (the phone has no cursor) | Đã sửa, chờ chủ xem (see this push): one shape both ways, see STANDARDS › Cursor |
| H14 | Kỹ thuật · Tải trang | 2026-12-23 (found, on the live site too) | The page for an address that does not exist stayed blank for about 3 s, then its text popped in: its entrance never ran | both | Đã sửa (see this push): `NotFound.tsx` looked for its board in the wrong place |
| H15 | Thiết kế · Element: nút, menu | 2026-12-24 (owner, with a picture) | *Bị lỗi giật ngang chữ inline khi hover*: the white word over a button jumped sideways off its own word. GRADUATION PROJECT, pressed: its two lines ran together on one. Found with it: HOME and ARCHIVE on the Works page, hovered and pressed (3–4 px too wide), CONTACT in the Footer, hovered (straight over a tilted word, up to 13 px off), grey WORKS on a project's page, pressed (3 px up) | both (hover: desktop) | Đã sửa, chờ chủ xem (see this push): the copy keeps the word's lines and is drawn at the page's own scale and tilt |
| H16 | Thiết kế · Element: cursor | 2026-12-24 (owner, with a picture) | The pink round a project's name on the cursor is too big | desktop | Đã sửa, chờ chủ xem (see this push): room round the name 48 / 44 → 32 / 28 px |
| H10 | Kỹ thuật · Cuộn | 2026-12-22 (found) | Phone: Go to › ABOUT stopped at the end of ExtraPoster, 664 px before About: the hold that waits for the copy caught the glide | phone | Đã sửa (see this push): a glide the site itself makes is let through (`isGuided`) |
| H11 | Kỹ thuật · SEO, bảo mật | 2026-12-22 (found) | An address with no page showed Next's bare 404; no robots.txt, no sitemap, no picture when a link to Home, Works or Archive is shared; no security headers; Archive's tab title said Collect | both | Đã sửa (see this push) |
| H1 | Kỹ thuật · Cuộn | 2026-12-20 (found, on main before this push too) | Reload lands 1577 px (phone 2225 px) lower when the page is reloaded at the Services fold after it has folded once (visit the bottom, scroll back to the fold, reload). Elsewhere a reload lands where it was | both | Không phải lỗi (2026-12-22): the screen does not move. Re-checked at 1440×900 after a round trip to the Footer: before the reload Services ends at 734 px and Works starts at 734 px, after it the same. Only the scroll number differs, by the Services run, because the page reloads with the hold in place (the fold puts it back on unload, `unfoldInPlace`, on purpose) and it is folded again only once the services are out of the window. Elsewhere the number is equal too (0.25, 0.55, 0.7, 0.85 of the page, and 0.3–0.5 without the round trip, Chromium/WebKit, desktop and phone) |
| H17 | Kỹ thuật · Công cụ | 2026-12-24 (owner) | *CMS chưa xử lý sync nội dung input của web, thiếu nhiều trang*: headlines, tabs, captions, buttons, page titles, the Works page's photo and the email printed on the cards were typed in the components, about 190 places; Footer, Works page, Detail, Archive and the 404 had no entry of their own | both | Đã sửa (see this push): all of them are CMS fields, and `npm run cms:check` stops a build where the CMS and the site differ |
| H18 | Kỹ thuật · Cuộn | 2026-12-26 (found, 84 test cases) | A tablet turned on its side, or a window dragged across 1024 px: the Works page lost all its posters for good, the Archive went back to project (01), Home landed on another section. A phone turned: Home landed on another section, Works on another project | both | Đã sửa (see this push): what draws on a board set itself up only for the board shown when the page opened; `lib/useCrossed.ts` sets it up again. `components/KeepPlace.tsx` keeps Home on its section; the reel, the rail and the strip keep their project |
| H19 | Kỹ thuật · SEO | 2026-12-26 (found, on the live site too) | The 404's tab read Page not found on arrival, then turned into the home page's title | both | Đã sửa (see this push): the title is on the catch-all page too |
| H20 | Kỹ thuật · Link, bàn phím | 2026-12-26 (found) | Under a finger every text button answered only on its own word, 12 to 22 px tall (WCAG 2.2 asks for 24) | touch | Đã sửa (see this push): 12 px more above and below, 8 px at the sides, nothing shows; the mouse is as before. VIEW, inside its mask, is 22 px and has no neighbour within 24 |
| H21 | Kỹ thuật · Công cụ vẽ | 2026-12-26 (found, Chromium) | At the foot of Home, with the pointer still, a black 45 px square stood beside the arrow cursor | desktop | Đã sửa (see this push): Chromium drew the filter of the trail's hidden, empty layer; the filter goes with the trail |
| H22 | Kỹ thuật · Tải trang | 2026-12-26 (found) | SUPER WORKAHOLIC and NGAN NGUYEN showed on the Hero from the first paint, went, and came up with the rest | both | Đã sửa (see this push): both are not `p`, which was all the first-paint rule held back |
| H23 | Kỹ thuật · Font | 2026-12-26 (found) | A Vietnamese title set some accents beside their letter (Quỹ). Moraic has no drawing for about 100 Vietnamese letters, Swear for none | both | Đã sửa (see this push): those letters come whole from Inter. No Vietnamese is on the site today; a face that has them is the owner's choice |
| H24 | Kỹ thuật · Công cụ | 2026-12-26 (found) | A finger through ExtraPoster logged errors: the hold asked to stop a scroll that could no longer be stopped | touch | Đã sửa (see this push) |
| H25 | Thiết kế · Element: nút, menu | 2026-12-26 (found) | No email a finger can press on any phone page: the address on the notes is plain text | phone | Chờ quyết định |
| H26 | Thiết kế · Responsive | 2026-12-26 (found) | At 1024 × 1366 the Works page and the Archive leave about a third of the screen empty above and as much below | tablet | Chờ quyết định |
| H27 | Thiết kế · Typo | 2026-12-26 (found) | Type under 11 px: 9.2 at 1366 × 650, 10.5 at 1024 wide, 4.9 on a phone on its side (Works page) | both | Chờ quyết định |
| H28 | Thiết kế · Nội dung | 2026-12-26 (found) | English slips in the copy: UIUX and UI/UX, clean visual, bridge me to an UI/UX, A.I in, HaAnHuy’ Birthday; Client finds on the phone, Clients find on the desktop | both | Chờ quyết định |
| — | Kỹ thuật | 2026-12-22 sweep, with smooth scroll | No page errors, no sideways overflow, no gap under the Footer, no broken pictures, reload keeps its place: 6 sizes × 3 engines, `/` and `/works`, wheel round trip | both | Sạch |
| — | Kỹ thuật | 2026-12-19 sweep | No page errors, no sideways overflow, no gap under the Footer, no broken pictures, reload keeps its place: 6 sizes × 3 engines, `/` and `/works` | both | Sạch |

## J. Detail

| # | Side | Reported | What | Board | Status |
|---|---|---|---|---|---|
| J1 | Thiết kế · Typo | 2026-12-22 | Going to a project's page, the page transition shows "Details": it must show that project's name instead, and the name set in Moraic and Swear together (Swear alone is too stiff for a project name). Only for the transition into a project's page; the other pages keep their name in Swear. Owner is preparing the design and will say when it is ready: wait for it, build nothing before. Where the name comes from now: `data-page-name="Details"` on VIEW (Works › Projects, both boards), the Works page's posters (`RailHit`), Collect's cards (both boards) and PREV./NEXT on a project's page (both boards); drawn by `components/PageTransition.tsx` (d160 / m90, `--cover-name`, carried to the next page). Long names (Mooni Mobile Application, 24 letters) must fit the window. | both | Đã sửa (see this push): Figma 70:594, `.coverProj` in `components/PageTransition.tsx`; the break is the CMS field Dòng 2 của tên |
| J6 | Thiết kế · Typo | 2026-12-22 | Going into a project's page, only the name's first line (Moraic) left the pink; the second line (Swear) stood still and was cut by the shrinking pink: one stagger ran through all 27 letters, so Swear started only after Moraic had gone | both | Đã sửa (see this push): every line of the name leaves at the same moment, letter by letter within its line |
| J7 | Thiết kế · Element: nút, menu | 2026-12-22 | The Go to row on a project's page (and on Collect) lit HOME grey, as if you were on the home page; a project belongs to WORKS, Collect is ARCHIVE. One page had three names in the row (archive, ARCHIVES, Collect) | both | Đã sửa (see this push): `lib/sitemap.ts` / `docs/SITEMAP.md`; on a project's page WORKS is grey and still opens the list, HOME and ARCHIVE pink; on Collect ARCHIVE is grey; ARCHIVE everywhere |
| J2 | Thiết kế · Element: note, thẻ, ảnh dự án | 2026-12-22 | Scrolling a project's page, the pictures were cut at the top of the project's name; they must run over Works Details up to the window's top edge (Figma 72:1293) | desktop (the phone has no still layer) | Đã sửa (see this push) |
| J3 | Thiết kế · Responsive | 2026-12-22 | A project's pictures must be 80 px apart; PREV. / NEXT must sit at the bottom of the screen (on a window taller than the 800 px board they floated above it) | both / desktop | Đã sửa (see this push) |
| J4 | Thiết kế · Element: note, thẻ, ảnh dự án | 2026-12-22 | On scroll the headline must leave and the row under it move up into its place, one after the other and smoothly; the headline comes back only once the pictures are at their start | desktop (the phone's headline scrolls away with the page) | Đã sửa (see this push): `lib/headAway.ts` |
| J5 | Thiết kế · Element: nút, menu | 2026-12-22 (found) | Go to and HOME / COLLECT / WORKS stood 4 px lower than DICT / NGAN NGUYEN; the frame has them on one baseline | desktop | Đã sửa (see this push) |
| J8 | Thiết kế · Element: note, thẻ, ảnh dự án | 2026-12-22 (found) | Scrolled further down a project's page, the pictures pass over the row HOME / ARCHIVE / WORKS, so it cannot be pressed until the reader scrolls back up | desktop | Giữ nguyên (2026-12-22): it follows J2 (the owner: pictures run over the headline to the top) and 72:1293; PREV. / NEXT stay in reach, and the Tab key brings the row back |
| J9 | Thiết kế · Hình ảnh | 2026-12-22 (found) | Mooni Mobile Application and Mooni Website Promotional show the same pictures: the 4 Ảnh chi tiết, Ảnh Collect and Ảnh Collect 2 are identical files | both | Mở (CMS content) |
| J10 | Kỹ thuật · SEO, bảo mật | 2026-12-22 (found) | A screen reader and a search engine read the name as Mooni MobileApplication, without the space | both | Đã sửa (see this push) |
| J11 | Thiết kế · Typo | 2026-12-23 (owner) | Going to a project's page, the name on the pink must come and go word by word, not letter by letter: *sẽ anim word by word thay vì by character, ở cả appear & disappear* | both | Đã sửa, chờ chủ xem (see this push): each word its own mask, in reading order through both lines; other pages' names unchanged |
| J12 | Thiết kế · Element: note, thẻ, ảnh dự án | 2026-12-23 (owner) | "Ảnh slide đầu tiên bị lệch dưới với cụm nội dung bên phải, tôi muốn phải align top với nhau hết": the first picture began 80 px under the line of the name and the skills. Cause: since #5 the empty `<source>` in `Picture` was an item of the column and took a gap; the pictures also stood 160 px apart (J3 back), 80 on the phone | both | Đã sửa (see this push): the `<source>` is not drawn, `components/Picture.tsx` |
| J13 | Thiết kế · Element: nút, menu | 2026-12-23 (owner) | *Lúc cụm heading và navigation disappear thì chỉ delay 0.2s thôi, còn khi user scroll lên hết lại slide đầu tiên thì phải cho chúng hiện ra sau 0.1s chứ không bị delay quá lâu*: the row waited 0.34 s after Works started leaving; back at the top, Works Details came back about 1.4 s after the wheel turned up (the whole run backwards, and the glide's last pixels) | desktop | Đã sửa (see this push): `detail.gap`, `detail.back`, `detail.fall`, `detail.home` in `lib/headAway.ts` |
| J14 | Thiết kế · Element: note, thẻ, ảnh dự án | 2026-12-24 (owner) | *Khi chuyển vào project khác thì cụm prev và next thumbnail bị xám rồi ảnh đẩy vào … tôi muốn thumbnail mỗi bên sẽ từ height 0 đến height hiện tại, chứ không đẩy từ trong box xám, thumbnail sẽ animate từ dưới lên*: the thumbnails stood as grey boxes (`.pdThumb` background) after the pink, then the picture was uncovered top to bottom inside them | desktop | Đã sửa (see this push): the whole thumbnail grows from its bottom edge, picture already in it (`data-fig="up"` in `lib/reveal.ts`); no grey behind it, on the phone too |

## K. Collect

| # | Side | Reported | What | Board | Status |
|---|---|---|---|---|---|
| — | Kỹ thuật | 2026-12-22 first build | Sweep 6 sizes × 3 engines, motion on and off: no page errors, no sideways overflow, last panel on the right edge, reload keeps its place, no broken pictures, no hidden type | both | Sạch |
| K1 | Thiết kế · Element: note, thẻ, ảnh dự án | 2026-12-22 (owner) | Archived and DICT / SKILL ACQUIRED (SKILL) should disappear as the reader starts to scroll, run by the scroll's progress, not a timed motion | both | Đã làm (see this push): scrubbed over the first 360 design px (phone 200), back down when scrolled back |
| K2 | Thiết kế · Responsive | 2026-12-22 (found) | On a window taller than 800 the bleeding picture left 50 px of page above and below it | desktop | Đã sửa trước khi push |
| K3 | Kỹ thuật · Tải trang | 2026-12-22 (found) | The Archive loaded 6.5 MB of pictures as it opened, on the phone too | both | Đã sửa (see this push): sized copies, in AVIF with full colour, each compared with the upload (STANDARDS › Engineering, Pictures), and a project's pictures load as the strip nears them: 0.8 MB desktop, 1 MB phone; none seen blank while scrolling through |
| K4 | Kỹ thuật · Link, bàn phím | 2026-12-22 (found) | The Tab key went to pictures far out of the window, nothing on screen showing where it was | desktop | Đã sửa (see this push): one stop per project, and the strip glides to it (since K6 the pictures are not links, so the only stops left are Go to and Live version) |
| K5 | Thiết kế · Responsive | 2026-12-22 (found) | Phone on its side: the date was written over the copy, which was cut off at the foot | phone | Đã sửa (see this push): the panels are drawn smaller in a window under 600 design px of height |
| K6 | Thiết kế · Element: cursor | 2026-12-23 (owner) | *Ở archive khi hover vào các hình ảnh không có bấm sang đâu cả nên không dùng hover chuột*: the cursor took the project's name over every picture | both (the phone: a tap opened the project) | Đã sửa, chờ chủ xem (see this push): the pictures are no longer links, the cursor keeps its shape over them |
| K7 | Thiết kế · Element: nút, menu | 2026-12-23 (owner) | Once the strip is scrolled the headline and Go to are gone, and nothing on the Archive leads to the other pages short of scrolling back to the start | both | Đã sửa, chờ chủ xem (see this push): the corner button (Figma 82:1623, 82:1527) opens the page again on the next project, headline and Go to included |
| K8 | Kỹ thuật · Responsive | 2026-12-23 (found) | Changing the window's size, or turning the phone, left the strip at another place than the panel it was on | both | Đã sửa (see this push): it stays on the panel, as far into it |
| K9 | Kỹ thuật · Cuộn | 2026-12-23 (owner) | *load lại thì bắt đầu từ project index 1*: a reload landed part-way along the strip, without the headline | both | Đã sửa, chờ chủ xem (see this push): a reload opens on project (01) with the headline and Go to |
| K10 | Thiết kế · Element: nút, menu | 2026-12-23 (owner) | *lúc bấm nút thì scroll nhanh quá, từ từ thôi*: 1.2 s for up to three windows of way, most of it in the first 0.3 s | both | Đã sửa, chờ chủ xem (see this push): 1.8 to 3.4 s by the way to go, eased in and out |
| K11 | Thiết kế · Typo | 2026-12-23 (owner) | *Title Archive sẽ anim theo character by character, hình ảnh của slide cần hiển thị delay lâu hơn khi cụm content project đang chạy* | both | Đã làm, chờ chủ xem (see this push): letters 55 ms apart, in and out; the pictures open 1 s after the first word |
| K12 | Thiết kế · Typo | 2026-12-23 (owner) | *lúc bấm nút close … chữ Archive bị appear quá vội, không giống như lúc loading web ban đầu* | both | Đã sửa, chờ chủ xem (see this push): the page-open entrance itself is played, by the clock, from 80% of the glide |
| K13 | Thiết kế · Element: chuyển động | 2026-12-24 (owner) | *delay giữa các element bị lâu quá … lướt tới rồi thì chắc phải khoảng 0,3 giây sau mới thấy được item đó*: words and pictures of a slide showed about 0.9 s after their places came into the window | both | Đã sửa, chủ duyệt 2026-12-24 (see this push): about 0.15 s on the desktop, 0.25 s on the phone (median, same scroll) |
| K14 | Thiết kế · Element: chuyển động | 2026-12-24 (owner) | *hiện date trước, sau đó mới tới cụm nội dung*: wanted from the heading down, the content group, then the date | both | Đã sửa, chủ duyệt 2026-12-24 (see this push) |
