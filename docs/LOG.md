# Work log — portd

What each piece of work changed, and what it did to the owner's work. Newest
entry first. Every session that pushes adds one entry here in the same push:

```
## YYYY-MM-DD · <what was asked, in a few words>
- Changed: <what is different now, by the map's names>
- Commits: <short hashes>
- Checked: <how it was verified, or what could not be checked and why>
- Effect: + <what got better for the owner> / − <cost, risk or open item>
```

Rules that came out of the work go to `docs/STANDARDS.md`, not here.

## 2027-01-02 · Detail: count blink on arrival, hover circle in the corner
- Changed: (1) arriving on the next project, the count blinked out for one frame as the pink began to draw back: the head's stand-in lost its note (the CSS variables) before the live count was laid over it; the note now stays until then. (2) The hover circle fills the screen's corner past PREV. / NEXT's thumbnail: on a window taller than the board a sliver of the page showed in the corner; the circle moves towards the corner just enough to cover it, torn edge included.
- Commits: see this push.
- Checked (group J: J3, J4, J12, J13, J14, J15; group H cursor rules), production build, Chromium 1440 × 900: arrival captured at every rendered frame (128 frames over 3 s), the count present in each; both corners filled on hover. New review video in the project files.
- Effect: + no blink, no sliver. − none found.

## 2027-01-02 · Detail: hover and count, the owner's second round
- Changed: (1) the project's name on its pink now only just touches the circle round the thumbnail (its capsule end 6 px into the circle's edge, token pillTouch in place of pillGap), where it sank about 35 px in. (2) The count's colours no longer fade: it is drawn twice and the pink's own torn edge cuts between the two each frame, so 01 turns white exactly where the pink passes, and on the next page back where it draws back (token countTint gone). (3) The roll is slower: 1 s a digit, 0.12 s apart (countRoll, countStagger), was 0.65 s / 0.08 s; the digits' masks sit closer to the numbers.
- Commits: see this push.
- Checked (group J: J3, J4, J12, J13, J14, J15; group H cursor rules), production build with cms:check and tokens:check, Chromium 1440 × 900, frame by frame from the recording: the gap between the name and the circle, the pink's edge crossing 01 / 09 with the colours split on it, the roll, arrival. New review video in the project files.
- Effect: + the colour change reads as part of the pink spreading, as the owner asked. − one more copy of the count on screen during the transition (a few DOM nodes, no measurable cost).

## 2027-01-02 · Detail: PREV. / NEXT hover and the count between projects
- Changed: on a project's page (desktop), hovering PREV. or NEXT's thumbnail spreads a still torn pink circle round it and the next project's name on its own pink beside it; neither follows the pointer (Figma 220:14519, 222:14659). A press floods the pink out of the circle. Going to another project, the count 01 / 09 stays put over the pink, turns white / pale pink, the next number pushes up with the next name, and on the next page it goes back to its colours once the pink has left it (Figma 117:3103). New tokens motion.detail.blob, spread, pill*, countTint and colour faintOnPink. Not on the phone.
- Commits: see this push.
- Checked (group J: J3, J4, J12, J13, J14, J15; group H cursor rules), production build with cms:check and tokens:check, Chromium 1440 × 900: hover on both thumbnails against the Figma frames, the press, the roll 01 → 02 in its masks, arrival with the count standing and its colours coming back, thumbnails still rising from their bottom edge, no page errors. Review video in the project files. Not checked: Safari, Firefox, a real trackpad.
- Effect: + moving between projects reads as one piece, as the owner drew it. − waits for the owner's verdict on the video before main.

## 2027-01-02 · Detail: Mooni Mobile Application with the owner's 28 slides from Figma
- Changed: **Danh sách Project**, item 1 (Mooni Mobile Application), Ảnh chi tiết only: 28 pictures from the owner's frame (Figma Update › Project, 117:2548), in the frame's order, in place of the 4 sample ones. Each slide exported whole at 3x, 1938 × 1091 px, WebP 130–294 KB (5.6 MB for all 28 uploads). Words unchanged: the frame's title and categories are the site's, its intro is the sample sentence the site already carries in corrected English. Mooni Website Promotional keeps its own 4 old pictures (J9 half fixed).
- Commits: see this push.
- Checked (group J: J2, J3, J4, J9, J12, J13, J14), production build with cms:check, Chromium: 1440 × 800 at 2x, 390 × 844 at 3x, 820 × 1180 at 2x, 1920 × 1080: all 28 pictures 16:9, the first at 279 (phone 734), 80 px apart (phone 24), no sideways overflow, no page errors, no failed request, one file per picture; 10–19 requests at load, the rest as the page is scrolled; copies served 960 / 1440 AVIF, a few 1938 WebP uploads where the build found no lighter copy; text on a slide read sharp at 2x. Headline leaves on scroll and the last picture ends above PREV. / NEXT. Not run: Firefox, WebKit, a real iPhone or Mac.
- Effect: + the project shows the whole case, sharp on a Retina screen, and a reader downloads only what they scroll to. − the page is long (28 pictures, about 11,900 px at 1440); the counter still reads 01 / 09 against the frame's sample 01 / 12.

## 2027-01-02 · Archive: Whine Typeface's Ảnh Collect, sharp
- Changed: **Danh sách Collect**, item 3, Ảnh Collect only (akebar bartender). The owner put the full picture (3872 × 2868) in the Figma frame, where only a preview about 300 px wide stood; the site now has it at 1605 × 2188, with the frame's own crop. K23 set to approved.
- Commits: see this push.
- Checked (groups F, J, K), production build with cms:check, Chromium at 1440 × 800, 390 × 844, 820 × 1180, pixel ratio 2: the picture in its place, no picture missing, no sideways overflow, no page errors. Not run: Firefox, WebKit, a real iPhone or Mac.
- Effect: + the soft picture of the entry below is gone. − the file is 284 KB.

## 2027-01-02 · Archive: Whine Typeface, the owner's pictures and words from Figma
- Changed: **Danh sách Collect**, new item 3, Whine Typeface, from the owner's frame (Figma Update › Collect Detail, 117:2756), at its Figma number (03), so the site counts 01 to 07 as the frames do. Ngon Dang, Founder DNA, Phe La and UpYouth moved one place and one picture folder down, nothing else in them changed. Designs read whole have 16% more background for the pan (for the sign, more of its own photo above and below). Words are the frame's, with one missing space and two word forms put right.
- Commits: see this push.
- Checked (groups F, J, K), production build with cms:check, Chromium: every panel of the item, the end of MediSync and the start of Ngon Dang at 1440 × 800, 390 × 844, 820 × 1180; no sideways overflow, no page errors, no picture missing. Not run: Firefox, WebKit, a real iPhone or iPad, a save in the live CMS.
- Effect: + all seven projects of the owner's frames are on the site, in their order. − Ảnh Collect of Whine is soft: the Figma file holds only a preview about 300 px wide of it, the original has to come from the owner. Its Chú thích is the sample sentence, as in the frame.

## 2027-01-02 · ExtraPoster: no jolt as the section comes up (I12)
- Changed: on Home, both boards. Three causes, each measured. (1) With a mouse or trackpad the smooth scroll moved the page after the posters were drawn, so they stood a frame behind it, by a different amount each frame; it now goes first in the frame, on every page (`components/SmoothScroll.tsx`). (2) The held layer stops dead as it arrives, and every poster lost the page's speed in one frame; they now ease to rest over `motion.flight.arrive` of the layer's height (new token, 0.35). (3) Each poster's picture was decoded and sent to the GPU in the frame it came in; now all are, before the run (`warm` in `lib/railGL.ts`).
- Commits: see this push.
- Checked (group I: I1–I12; what the order of the frame touches in E, F, H, K), production build beside the one before it, Chromium, the posters' places read off the canvas frame by frame. Wheel at 1440 × 900: behind the page by up to 7 px → 0; sudden changes of vertical speed 51 → 0 going down, 101 → 0 going up. Even scroll at 1440 × 900, 390 × 664: 4 and 2 → 0. Also 0 at 1366 × 650, 1440 × 1300, 2560 × 1080, 820 × 1180, 844 × 390. Pictures sent during the run: 5 → 0. Same wheel on both builds over `/`, `/works`, `/collect` and back: the page stands within 20 px at the same steps, no page errors, no sideways overflow; the sections down to Works look the same at rest; project changes in Works, End and Home the same. The hold for the copy, the S at the end, still part-way, reduced motion: right. Text masks on Home 0 findings, both boards. Not run: Firefox, WebKit, a real Mac trackpad or iPhone; layout:probe (no type or layout changed).
- Effect: + the posters come in evenly, and everything else drawn by the scroll keeps in step with the page. − near the point where the section comes to be held, the posters are drawn up to about 70 px lower than the design's line.

## 2027-01-02 · The website's new address, dictnotd.vercel.app (H35)
- Changed: the owner renamed the domain in Vercel and portd-nu.vercel.app now answers 404. Link previews, canonical links, robots.txt, sitemap.xml and the CMS's links to the website (Xem website, Xem trang) use the new address. The code keeps it in one place, `lib/siteUrl.ts`; it was typed in two. README, CLAUDE.md, STANDARDS and `cms:setup` follow. Older entries here keep the old address, as history.
- Commits: see this push.
- Checked (group H: H11, H35), production build with cms:check: the head of `/`, `/works`, `/collect` and a project's page, robots.txt and sitemap.xml carry only the new address. Not run: the visual sweep (no layout, style or motion changed), a signed-in CMS.
- Effect: + shared links and Google point at a page that opens. − the GitHub App `portfolio-2026-cms` needs the new callback URL, which only the owner can add (GitHub asks for their identity); links to the old address shared before are dead unless it is added back in Vercel as a redirect.

## 2026-12-27 · Archive: spelling and grammar of the words
- Changed: **Danh sách Collect**, words only. Item 2 is MediSync Medical Magazine (was Medisync … Megazine; MediSync as the magazine prints it). Ha An Huy: the note reads Images provided by Ha An Huy’s creative team; growth initiative and hackathon in lower case. Ngon Dang: find event information. Founder DNA: deploy it; the founder type that matches their mindset. Phe La: one comma. UpYouth: apply the new brand guidelines; a tech ecosystem for Vietnam’s young startup community; Brian, a Forbes 30 Under 30 Asia honoree. One kind of apostrophe (’) everywhere. The Figma frames still carry the old words.
- Commits: see this push.
- Checked (groups F, J, K), production build with cms:check, Chromium: every word of the page read again, the changed panels at 1440 × 800, 390 × 844, 820 × 1180; no sideways overflow, no page errors. Not run: Firefox, WebKit, a real iPhone or iPad, a save in the live CMS.
- Effect: + the page reads as correct English. − sample copy remains: the big paragraph of Ha An Huy and MediSync is about Founder DNA, and their intro and several notes are the Master’s sentence.

## 2026-12-27 · Archive: words placed and written as in the owner's reworked frames (K23)
- Changed: the Archive on the desktop, every project: Đoạn chữ lớn is held by its foot (741) and grows upwards, it hung from 533; Available now ends at 440 with the pictures of X.3, 30 px lower; SCOPE stands 63 under CATEGORY with two categories too, it was 51. **Danh sách Collect**, words of the frames: intro and Đoạn chữ lớn of Ngon Dang, Founder DNA, Phe La and UpYouth; SCOPE of Founder DNA, Phe La and UpYouth takes web development, Ha An Huy's loses (built with framer); Phe La Website Redesign is Phe La Website. The phone keeps its layout (its frame, 124:46, did not change) and takes the words.
- Not as in the frames, on purpose: Phe La's intro is Vietnamese there and is put in English; Ha An Huy's big paragraph there is about Whine Typeface, so the sample stays; Phe La's Available now stands at 383 there and at 413 in the other six; numbers stay X.1 to X.3.
- Commits: see this push.
- Checked (group K: K16, K19, K22, K23), production build with cms:check, Chromium: every text's place at 1440 × 800 against the frames, within 1 px; the big paragraph at 1366 × 650 and 1920 × 1080; 390 × 844, 360 × 640, 820 × 1180: no text past an edge, no sideways overflow, no page errors. Available now measured with a trial link. Not run: Firefox, WebKit, a real iPhone or Mac, the other K entries (their code untouched).
- Effect: + four projects read with their real copy, and texts of any length end on one line. − Ha An Huy and Medisync still have sample copy, every Chú thích but Ha An Huy's too, and Available now shows only once Link live is filled.

## 2026-12-27 · Archive: Medisync, the owner's pictures from Figma
- Changed: **Danh sách Collect**, new item 2, Medisync Medical Megazine, with Ảnh Collect, Ảnh Collect 2 and the seven Ảnh theo khung of the owner's frame (Figma Update › Collect Detail, 114:1498), at its Figma number (02), so the site counts 01 to 06. Ngon Dang, Founder DNA, Phe La and UpYouth moved one place and one picture folder down, nothing else in them changed. The designs that are read whole have 16% more background for the pan. X.2 lost a thin white strip on its right side. Name, categories and scope are the frame's; intro, note and big paragraph are still the sample copy.
- Commits: see this push.
- Checked (groups F, J, K), production build with cms:check, Chromium: every panel of the item, the end of Ha An Huy and the start of Ngon Dang at 1440 × 800, 390 × 844, 820 × 1180; no sideways overflow, no page errors, no picture missing. Not run: Firefox, WebKit, a real iPhone or iPad, a save in the live CMS.
- Effect: + six projects of the Archive are now real in pictures; only Whine Typeface (03) of the owner's frames is not on the site. − Medisync's intro, note and big paragraph wait for the owner (the paragraph is about Founder DNA), and the name is spelt Megazine, as in the frame.

## 2026-12-27 · Archive: the parallax much lighter (K22)
- Changed: on the Archive, both boards, everything that drifts moves 70 to 75% less (phone 60 to 70%): the date 240 → 60 px, Ảnh Collect 60 → 18, Ảnh Collect 2 40 → 12, the small pictures 20 / 46 → 6 / 14, the big text 60 → 18, the pan inside a frame 5% → 1.5% (phone 4% → 1.5%). Every piece at rest stands where it stood. `DEPTH` in `components/sections/Collect.tsx`.
- Commits: see this push.
- Checked (group K: K7, K13, K20, K21, K22), production build, Chromium: 1440 × 800, 1366 × 650, 390 × 664, 820 × 1180, with and without reduced motion: the drift measured while scrolling, pictures still fade in with no mask and none left half faded, the corner button's landing shown whole, no page errors, no sideways overflow. Not run: Firefox, WebKit, a real iPhone or Mac, text:audit (no text or mask changed); the other K entries (their code untouched).
- Effect: + the page reads calmly, pieces no longer slide against each other. − the depth of the first design is nearly gone; the date no longer comes out from behind the full picture.

## 2026-12-27 · Archive: UpYouth Website, the owner's pictures from Figma
- Changed: **Danh sách Collect**, item 5: Ảnh Collect, Ảnh Collect 2 and the seven Ảnh theo khung of the owner's frame (Figma Update › Collect Detail, 117:2992) instead of the four older pictures. The name is UpYouth Website and the categories are UI/UX and Website, as in the frame. The tall picture (meeting room and the site's window over it) is one file; the cards design has 16% more background for the pan, and Ảnh Collect 8% more blue on the right, so the laptop is not cut. Intro, note and big paragraph are still the sample copy, as in the frame. **Danh sách Project** is untouched: UpYouth Website Revamp there.
- Commits: see this push.
- Checked (groups F, J, K), production build with cms:check, Chromium: every panel of the item and the end of Phe La at 1440 × 800, 390 × 844, 820 × 1180; no sideways overflow, no page errors, no picture missing. Not run: Firefox, WebKit, a real iPhone or iPad, a save in the live CMS.
- Effect: + all five projects of the Archive are now real in pictures. − UpYouth's intro, note and big paragraph wait for the owner (the paragraph is about Founder DNA).

## 2026-12-27 · Archive: Founder DNA, the owner's pictures from Figma, in the order of the Figma numbers
- Changed: **Danh sách Collect**. New item 3, Founder DNA, with Ảnh Collect, Ảnh Collect 2 and the seven Ảnh theo khung of the owner's frame (Figma Update › Collect Detail, 117:2864). The order follows the numbers on the frames: Ha An Huy (01), Ngon Dang (04), Founder DNA (05), Phe La (06), UpYouth (07); Medisync (02) and Whine Typeface (03) are not on the site, so the site counts 01 to 05. Phe La's and UpYouth's pictures moved one folder down with them. Ảnh Collect 2 has 16% more background for the pan. The big paragraph is the frame's own sentence, in the English already corrected on the site; intro and note are still the sample copy.
- Commits: see this push.
- Checked (groups F, J, K), production build with cms:check, Chromium: every panel of the new item, the end of Ngon Dang and the start of Phe La at 1440 × 800, 390 × 844, 820 × 1180; no sideways overflow, no page errors, no picture missing. Not run: Firefox, WebKit, a real iPhone or iPad, a save in the live CMS.
- Effect: + four projects of the Archive are now real in pictures. − Founder DNA's intro and note wait for the owner, and UpYouth still has its older pictures.

## 2026-12-27 · CMS: a Save shows on the website in seconds, without a build (H34)
- Changed: **CMS › Lưu**. The website reads the content from GitHub when the CMS saves, instead of being built again (docs/STANDARDS.md › CMS). The notice follows three steps and says đã cập nhật only when the pages themselves carry the save; a file with a wrong field is refused by name, and the website keeps what it had. New pictures show at once as uploaded, their light copies after the build. Vercel builds only for code, tokens, the spec and new pictures.
- Commits: 0dce005 (PR 38).
- Checked (group H: H17 to H33 where the CMS and the pages meet; groups A to K by the comparison), production build, Chromium. Old site against new, and against a build from an older commit that takes today's content from GitHub, at 1440 × 900 and 390 × 844, on Home, Works, Archive, two projects and the 404: same words, places, links, heights, titles, scroll runs; no page errors with motion on. Saves on a real branch: reorder with a name changed and one item fewer on the three pages after 0.9 s, put back after 0.5 s; an empty name refused, the website unchanged. GitHub cut off: pages stay; cut off right after a save: the build's own content, today's again a minute later. The owner's four saves of 2026-12-27 replayed through the skip rule: none would build. Not run: Firefox, WebKit, a save signed in to the live CMS.
- Effect: + a Save is seen in seconds instead of 42 to 56, and saves in a row no longer queue for Vercel. − the website now depends on GitHub answering at the moment of a save (it keeps the last content if not); code must not keep content in a module constant, which cms:check now stops.

## 2026-12-26 · Archive: pictures fade in, and drift less (K20, K21)
- Changed: on the Archive, both boards, every picture fades in over 0.6 s instead of being uncovered by an edge; when each starts is as before. The pictures' parallax is about a third smaller: Ảnh Collect 90 → 60 px, Ảnh Collect 2 60 → 40, the small pictures 30 / 70 → 20 / 46, the pan inside a frame 7% → 5% (phone 6% → 4%). The date and the big text drift as before. New token `motion.collect.enter.fade`; `intro()` takes `figureFade` in its cues, other pages are unchanged.
- Commits: see this push.
- Checked (group K: K7, K13, K14, K20, K21), production build, Chromium: 1440 × 800, 1366 × 650, 390 × 664, 820 × 1180, with and without reduced motion: no mask on any picture at any frame, none left half faded, the corner button's landing shown whole, no page errors, no sideways overflow; text:audit 0 on the Archive. A picture is half visible 0.1 s (desktop) and 0.33 s (phone) after its place comes in, median. Not run: Firefox, WebKit, a real iPhone or Mac; the other K entries (their code untouched).
- Effect: + pictures come in quietly and sit steadier. − less depth between the pictures and the page.

## 2026-12-26 · Archive: Ngon Dang Website and Phe La Website, the owner's pictures from Figma
- Changed: **Danh sách Collect**. New item 4, Ngon Dang Website; Phe La Website Redesign is now 5 and the ones after it move down one (OneApp 6 … Corelia Academy 10). Both have Ảnh Collect, Ảnh Collect 2 and the seven Ảnh theo khung of the owner's frames (Figma Update › Collect Detail, 117:2810 and 117:2918), and the categories written there. Phe La's tall picture is the owner's composition in one file (card and person over the grass), with 16% more background for the pan. Intro, note and big paragraph are still the sample copy, as in the frames. Danh sách Project is untouched.
- Commits: see this push.
- Checked (groups F, J, K), production build with cms:check, Chromium: every panel of both items and the start of the next at 1440 × 800, 390 × 844, 820 × 1180; no sideways overflow, no page errors, no picture missing. Not run: Firefox, WebKit, a real iPhone or iPad, a save in the live CMS.
- Effect: + three projects of the Archive are now real in pictures. − their copy still waits for the owner; Ngon Dang has no page under Work.

## 2026-12-26 · CMS: Collect has a list of its own; one design; menu by page (H29–H33)
- Changed: **CMS**. New **Danh sách Collect** beside **Danh sách Project**: the Collect page reads only the first, the Work page, Home's Works and each project's page only the second. Every slide was carried over as it stood (Ha An Huy's nine pictures too), and the fields that served only that page left the projects (Tháng, Ảnh Collect, Ảnh Collect 2, Ảnh Archive, Chú thích, Đoạn chữ lớn, Link live). Ảnh Archive is now Ảnh theo khung, and each picture says which frame it fills. Both tables and the preview panel sit in Keystatic's page and follow its light or dark theme; the menu and the Dashboard are grouped Homepage, Work, Collect, Trang 404, Dùng chung. 04 · Works · Chữ is now 04 · Works.
- Also: a second reorder in a row is saved (H32); the preview no longer covers Save (H33); edits not saved are kept when another entry is opened.
- Commits: see this push.
- Checked (groups F, H, J, K), production build, Chromium. Site, old against new at 1440 × 900 and 390 × 844: Collect, two projects, Works, Home: same words, places, pictures (by their bytes), links, heights; Collect and the projects the same pixels, Works and Home but for Pinky moving. CMS on this machine, dark and light: no page load and no light frame between entries; edit, save, put back, reorder there and back, a project saved without touching Collect, a new item without picture refused. Live mode against a stand-in for GitHub: the list opens, one save is one commit of one file. Not run: Firefox, WebKit, a save in the live CMS.
- Effect: + the two pages are edited apart, and the CMS reads as one tool. − a name or a year used on both pages is changed in two places; 8.2 MB of pictures in the Collect folder, some of them copies of a project's.

## 2026-12-26 · Ha An Huy's Birthday: the owner's pictures and copy from Figma (K19)
- Changed: **Works › Projects**, project 8: the pictures of the owner's frame (Figma Update › Collect Detail, 112:930) on the **Archive**, a Thumbnail and three Ảnh chi tiết of the project instead of the sample landscapes; name Ha An Huy’s Birthday Landing Page (the two older addresses lead to the new one), SCOPE in three lines, the note crediting the pictures. The intro and the big paragraph are still the sample copy, as in the frame. **CMS**: new list Ảnh Archive, one picture per frame of the Archive, named by frame in the Projects panel; Vai trò takes one entry per line.
- Commits: see this push.
- Checked (groups F, J, K), production build, Chromium: all five panels and the next project at 1440 × 800, 390 × 844, 820 × 1180; the project's page on the three; no sideways overflow, no page errors; both old addresses redirect. Projects panel: two Ảnh Archive swapped and saved on this machine, the files swapped, then put back. Not run: Firefox, WebKit, a real iPhone or iPad, a save in the live CMS.
- Effect: + the first project whose Archive is real from end to end, and every other project can have its frames filled the same way. − seven more pictures to prepare per project; its intro and big paragraph still wait for the owner.

## 2026-12-26 · Email opens at a tap; English corrected (H25, H27, H28)
- Changed: **Footer** and the notes of **Lively** on the phone: the address is a link that opens the mail app. **Footer**, desktop: the word contact opens it too, and the cursor no longer grows round the address. **Copy, in the CMS**: the bio, the sentence on the Hero, UI/UX written one way, AI in Design Workflow, Skills acquired, Clients find on the phone, the big paragraph of the Archive, and two project names (Mooni Promotional Website, HaAnHuy’s Birthday Landing Page). A project's address follows its name, so the two old addresses lead to the new ones (`next.config.ts`), and an apostrophe no longer cuts an address in two (`lib/slug.ts`). Small type stays in the style guide's proportion: nothing changed (H27).
- Commits: see this push.
- Checked (groups C, H), production build, Chromium: a tap at 390 and 320 wide and a click at 1440 open mailto; the cursor filmed still on the address and on contact; Hero, About, Services, ExtraPoster, Footer, Works and a project page looked at on both boards; both old addresses redirect; text masks 0 findings on Home, Works, a project (both boards or the one touched) and the Archive on the phone. Not run: Firefox, WebKit; a real mail app.
- Effect: + a recruiter on a phone reaches the owner in one tap. − the Figma frames still carry the old sentences.

## 2026-12-26 · Archive: placeholder pictures for projects 3 to 9 (K18); the Figma phone frame as the site
- Changed: **Archive**. Projects 3 to 9 have a placeholder in Ảnh Collect (grey, 1200 × 1636) and in Ảnh Collect 2 (purple, 1200 × 1530): the project's name and Picture coming soon, in the site's type. They are ordinary uploads in the CMS (`content/works.json`), so a real picture replaces one in its own field. Before, those places showed the Thumbnail and the first Ảnh chi tiết, cut. **Figma**, Mobile - dọc (124:46), to the merged site: the copy 280 wide, the intro in the heading colour, the date 44 under SCOPE, both upright pictures at the top of their frames; 3455 high.
- Commits: see this push.
- Checked (group K), production build, Chromium: projects 3 and 7 looked at on 1440 × 800 and 390 × 844; every picture loads, no sideways overflow, no page errors there and at 1180 × 820. Only content changed, so Firefox and WebKit were not run again. Not run: a real iPhone or iPad.
- Effect: + it is plain which projects still need pictures. − the purple one shows twice in a project (large, and small at X.3) until it has seven Ảnh chi tiết; a project renamed keeps its old name on the placeholder.

## 2026-12-26 · Archive: the phone's picture frames have the desktop's shapes (K17)
- Changed: **Archive**. Takes back the previous entry's pictures in their files' own shapes, a misreading. Desktop: the frames of 116:1690 again, cut and panning as before. Phone board: every frame in the desktop frame's shape; the two full pictures are 390 × 240 and 390 × 217, no longer the window's height. The date, the order and the margins of the previous entry stay. Figma, Mobile - dọc (124:46): the same shapes, the empty places under the full pictures closed (4591 → 3494 high).
- Commits: see this push.
- Checked (group K), production build: the nine frames of a project measured at 320 × 568, 390 × 844, 820 × 1180, 1024 × 1366 (within 0.6% of the desktop's shapes), and the desktop board at 1440 × 800, 1920 × 1080, 1180 × 820, 844 × 390; every picture covers its frame, no sideways overflow, no page errors. Phone: corner button twice, the end of the run, back, reload, turns. Text masks 0 findings on both boards. Firefox and WebKitGTK at 520 × 850 and 1440 × 900. Not run: a real iPhone or iPad.
- Effect: + one composition on both boards, and a project on the phone is about 4.2 screens. − a 16:9 upload loses its sides in the upright and square frames.

## 2026-12-26 · Archive: the date with the copy, every picture whole (K17)
- Changed: **Archive**. Phone board: the date stands under CATEGORY and SCOPE, before Ảnh Collect; Ảnh Collect runs from edge to edge; the wide picture comes before the big paragraph (the owner's changes to the frame 124:46). Both boards: no picture is cropped any more, each has its file's own proportions; the desktop's two full pictures are as tall as the window and as wide as they are. The picture no longer slides inside its frame (that cut 14% of it); whole pictures still drift.
- Also, after merging main (Figma page Update): the category lines on both boards stand at the 80% line height of the frames, no longer 100%.
- Commits: see this push.
- Checked (group K), production build. All 81 pictures at nine sizes from 320 × 568 to 1920 × 1080: within 0.7% of the file's proportions (whole pixels), no sideways overflow, no page errors. Corner button on both boards, the end of the run, back, reload, 24 turns, arrow keys, reduced motion; Firefox and WebKitGTK at 520 × 850 and 1440 × 900; text masks 0 findings on both boards. Not run: a real iPhone or iPad.
- Effect: + pictures read as they were made, and a project on the phone is about 4.3 screens instead of 5.5. − projects 3 to 9 have no upright Ảnh Collect: their wide Thumbnail leaves the lower half of that place empty on the desktop until one is uploaded.

## 2026-12-26 · Archive: every project whole, five panels; the Works page's name lens moved, a circle while the posters move (K16, F16)
- Changed: **Archive**, both boards: every project has all five panels of the owner's frame (116:1690): its information, pictures X.1 and X.2, a tall picture, X.3 with the big paragraph, and the picture that fills the window. Before, odd projects had the first half and even ones the second. The number beside a name is the project's; the pictures' are X.1, X.2, X.3. A new CMS field, Đoạn chữ lớn (05 · Works › Projects), holds the big paragraph; all nine carry the frame's sample text. The corner button no longer retells a project in another layout: all start on their information. **Works page**, phone: the pink name lens stands on the middle poster's lower right corner (Figma 117:1742), 20 px type; it closes to a circle while the posters move and opens once one is in the middle (tablet and phone on their side too, at their own place).
- Commits: see this push.
- Checked (groups F, H, K), production build. Archive, Chromium: 1440 × 800 beside the frame, five panels and the next project; the corner button three times, the end of the run; phone board 320 × 568, 390 × 844, 820 × 1180, 1024 × 1366: no sideways overflow, no page errors, button, end, back, reload, 24 turns, reduced motion. Works page: the lens filmed over the opening and a change, all 9 names inside the board, 320, 390, 820 wide, 844 × 390, 1180 × 820, reduced motion, a press, the desktop cursor. Text masks 0 findings on Home, Works, Archive and a project page, both boards. Firefox and WebKitGTK: both pages at 520 × 850, the Archive at 1440 × 900. Not run: a real iPhone or iPad.
- Effect: + the site matches the frame, and a number says which project a picture is of. − the Archive is longer: 5 panels a project where it was 3 or 2; with 4 Ảnh chi tiết in each project, some pictures show twice until there are 7.

## 2026-12-26 · The Archive reads down on a phone or tablet standing up; a big tablet gets the tablet's drawing; no browser translation (K15, H26, H23)
- Changed: **Archive**, phone board: no sideways run any more. The same slides, each piece under the one before on the headline's two edges (20 and 90), pictures as wide as the screen lets them, every project still ending on the picture that fills the window; endless, the corner button and the parallax kept (now up and down). The browser's own scroll carries it (`lib/useColumn.ts`), so a swipe is what a phone does anywhere. The even projects now show their name there. The desktop board, and a tablet or phone on its side, still run sideways. **1024 × 1366**: a window taller than wide has the phone board at any width, and past 820 × 1180 that board grows with the screen (`board.phone.tablet`), so a large tablet looks as a small one does. **Translation**: the site is marked as not to be translated. Turned, the Archive keeps the project and about how far into it, whichever way it reads. The CMS preview's desktop window is kept wider than tall.
- Commits: see this push.
- Checked (groups F, H, I, J, K), production build. Archive, Chromium touch: 320 × 568, 360 × 640, 375 × 553, 390 × 844, 600 × 960, 768 × 1024, 820 × 1180, 1024 × 1366: no sideways overflow, no page errors; the corner button twice (next project, headline back over it, leaving and coming back with the scroll), the end of the run (back to the second time round, same picture), back to the page (same place), reload (01), 24 turns of a tablet from 6 places (same project each time), reduced motion. Firefox and WebKitGTK at 520 × 850: 6 screens, the button, the end. 1440 × 900 as before: strip, button, a story project told as the opening. 1024 × 1366: Home from top to MoreWorks, Works, a project, 404. Text masks 0 findings. Not run: a real iPhone or iPad; the CMS preview was not opened.
- Effect: + the Archive answers the swipe a finger makes first. − it is long: about 3.5 screens a project; the menu comes back with the corner button. Safari may still list translation in its own menu.

## 2026-12-26 · A phone on its side is a tablet on its side (H27, F16, H18)
- Changed: a window at least 560 px wide and under 600 px tall gets the desktop board, the drawing a tablet on its side already had, scaled whole to the width; before, a phone on its side got the phone board shrunk to its height. Type keeps the same proportion to the pictures as on the tablet: below 1024 px the smallest captions scale too (from 1024 up, their floor of 10.5 px is as before). Nothing is moved on a board, and every other window has the board it had. Under a finger the Works page has the standing name lens on this board too, tablet on its side included. The lens' press is drawn at its size on a scaled board. A turn while Home's Works row was still opening ended on the last project; it keeps the one in the middle. Tokens `board.sideways`; the rule is `isDesk` in `lib/board.ts`.
- Commits: see this push.
- Checked (groups A, B, C, F, H, I, J), production build. Chromium, touch: 844 × 390, 750 × 342, 667 × 375, 568 × 320, every page type, no sideways overflow, no page errors; 390 × 844 turned both ways on Home (About, Services, Works, MoreWorks) and the Works page keeps section and project, turned 0.3 to 3 s after a scroll in Works; the Archive keeps its slide; preloader, press through the page's change, Go to tabs, swipes down the whole Home and through the Works page. 390 × 844, 820 × 1180, 1180 × 820, 1000 × 800, 1440 × 900: the board and root size they had, one name lens. Text masks 0 findings. Firefox and WebKitGTK at 844 × 390, 4 pages. Not run: a real iPhone on its side.
- Effect: + a phone on its side shows the whole composition, its smallest type 6.8 to 8.7 px at 844 × 390 (4.9 to 7.3 before). − still under 11 px, and about 5.6 px on a 568 × 320 phone: that is the price of one proportion for all. A desktop window dragged narrower than 1024 and shorter than 600 now gets the desktop board too.

## 2026-12-26 · Works page on the phone: the project's name on its own lens (F16)
- Changed: under a finger the Works page now says which project is in the middle. The cursor's pink lens stands at the middle poster's lower left corner, a little under it, opens as the named poster comes to the middle, and stays there; another project changes the name, the old one up behind its masks, the new one from below. Pressing the poster floods the pink out of that lens, its name leaving first, as on the desktop. The name's making and masks moved out of `components/Cursor.tsx` into `lib/cursorName.ts` (and `lib/glide.ts`), shared by both.
- Commits: see this push.
- Checked (groups F, H), production build. Chromium 390 × 844: each of the 9 names matches its project, films of the opening, a change and a press; 289 frames of fast scrolling both ways, no two names over each other; 360 × 640, 375 × 553, 820 × 1180, 844 × 390, reduced motion; tablet turned both ways keeps the name; desktop cursor filmed again (name, change under a still pointer, leaving, press). Firefox and WebKitGTK at 520 × 850. Not run: a real iPhone.
- Effect: + no guessing which project a poster is. − the lens covers the poster's lower left corner.

## 2026-12-26 · 84 test cases run on every page, technical faults fixed (H18–H24)
- Changed: turning a tablet or phone, or dragging the window across 1024 px, keeps the reader's place: Home its section and project, the Works page its posters and project, the Archive its slide. The 404 keeps its own tab title. Text buttons answer a finger on at least 24 px. Gone: a black square by the arrow cursor at the foot of Home, two captions flashing on the Hero before the entrance, accents set beside their letter in Vietnamese titles, touch errors in the console. The Archive's first picture is asked for with the page. Nothing in the design moves.
- Commits: see this push.
- Checked (groups A, B, C, F, H, I, J, K), production build. Chromium: 14 window sizes, 5 page types; four turns at 1180 × 820, 390 × 664 and 1100 → 1000 wide from eight places on Home: same section, same depth (within 0.06 of its height), same project in Works; swipes on ExtraPoster, Works, the Archive; every Go to tab, VIEW 9 of 9; End, Home, reload, back; reduced motion; preloader; text masks 0 findings on Home, Works, Archive. Firefox 162 and WebKitGTK 2.52: 5 pages × 3 sizes, no page errors, no sideways overflow, no broken pictures, the width change on Home and Works. Not run: a real iPhone, iPad or Mac Safari, Vietnamese titles during their entrance, layout:probe on the Archive.
- Effect: + a tablet can be turned at any time without losing posters or the place. − after a turn, the place is put right in about half a second, so the page can be seen to settle.
## 2026-12-26 · The site matched to the Figma page Update
- Changed: (1) Home, both boards: Works now comes before Services (04 · Works, 05 · Services in the CMS). (2) Footer, desktop: a Go to row (HOME, ARCHIVE, WORKS) above the headline; everything under it 68 px lower. (3) A project's page on the phone: Details, the number and the copy hang from one line, 110; pictures 24 px apart; no skills and no thumbnails; PREV. / NEXT as words. (4) Phone: the serif display is 88 px (was 95), and its lines sit where the frames have them; Works' lines a little further apart; Services: (such as) and the bio in their new places, two lines and their CMS fields (Dòng đếm, Câu cuối) removed; Footer: "be a Bye" on one line, the note under it. (5) Desktop project page: CATEGORY and the skills set at 80%, as every upper caption. Left alone: the Archive page and the name on the phone's Works page, which another branch is building from the same frames.
- Commits: see this push.
- Checked (groups C, D, E, F, G, J): production build, Chromium only. Read back at 390: the project page and every headline line of Home and Works within 1 to 2 px of the frames. Home scrolled down and quickly back at 1440 × 900 and 390 × 664: Works, Services and Footer run as before, Services is at its default on the way back (E7, E8), no page errors. No sideways overflow at 375, 390, 820, 1024, 1366, 1440 on Home, Works, a project, Archive. text:audit and layout:probe: 0 on Home and a project (both boards) and Works on the phone. Not run: Firefox, WebKit, a real iPhone.
- Effect: + site and Figma say the same again, and the end of Home leads back to the other pages. − two CMS fields and their text are gone; whoever knew Services as 04 finds it at 05.

## 2026-12-26 · Figma: phone frames of Works/detail and Collect, text styles on the page Update
- Changed: in Figma only. Page Update has a Mobile frame in Works/detail (390 wide) and in Collect (the strip's first five panels, 3000 × 839), laid out as the site's phone board, with the words and pictures of the desktop frames beside them. Every text of the page uses a text style, but for 12 indented paragraphs (style detached) and the project's name in Works on Home (32 px, no style of that size). In the phone frames of Home and Archive, words cut into letters or lines are one text again. The two `body/intro` styles no longer carry an indent. No code changed.
- Commits: see this push (docs only).
- Checked: 430 of 443 texts read back with a style, the board's own prefix on each; frames looked at by eye. No bug group touches this.
- Effect: + a type change in one style reaches both boards' frames. − captions of several lines sit tighter in Figma (80%) than on the site (95 to 100%).

## 2026-12-24 · Design system: phone type on whole numbers, tokens in Figma, frames bound
- Changed: (1) on the phone board every type size is a whole number and every letter spacing a whole percent, the values Figma has: Me 94.8 → 95 px, Greeting 36.8 → 37, card titles 28.7 → 29, captions 11.3 → 12, copy up to 0.8 px larger. So lines hold what they did, the text boxes of About (bio, two captions) and Services (two captions, the cards' title and copy) are 3–10 px wider or start a few px further left. Desktop is untouched. (2) The Figma file Port 2028 has the 18 colours, 3 fonts and 4 board widths as variables, and 38 text styles in 19 pairs, `desktop/…` and `mobile/…`. (3) Its frames Home, Works, Project Detail, Collect, Section Extra and Tab use them wherever type or colour matched exactly; the phone frames took colours only, their type matches no style.
- Commits: see this push.
- Checked (group C by text:audit and by lines; E: E2, E6, E7 at rest on the phone), production build against main, Chromium only: Home, Works, Archive, a project, the 404 at 390 × 664, 375 × 553, 820 × 1180: every text keeps its number of lines, no sideways overflow, page heights the same (a project's page 9 px taller). text:audit and layout:probe: 0 findings. Figma: positions and sizes unchanged in each frame; pictures of Project Detail and Collect identical but for one frame (Option2), which looks the same by eye. Not run: Firefox, WebKit, a real iPhone.
- Effect: + one set of numbers in Figma and on the site; a colour or style changed once in Figma reaches its frames. − in some paragraphs a word moves to the next line; Figma and `tokens.json` still do not update each other; the phone frames in Figma still carry their own type.

## 2026-12-26 · Pinky appears one way, everywhere: one component (A22)
- Changed: `components/PinkyAppear.tsx` replaces `Pinky.tsx` and its variants; Home (both boards) and the Works page use it, with place and size only. On Works, desktop, she no longer peeks first: she jumps straight out turning round once and falls as fast as on Home, and the posters on the right come on as she lands. Token `heroCue.pinky` is gone.
- Commits: see this push.
- Checked (group A, F3, F11), production build, Chromium. Works opened, reloaded and from Archive at 1440 × 800, 1366 × 650, 1440 × 900: hole to landing 1.35 to 1.4 s, the posters start as she lands; filmed at 1440 × 800. Works on the phone has no Pinky: its posters come as soon as before. Home again: from Works, Archive, a project, Back, both boards; first visit and `/?preloader` at 3 sizes; reduced motion; widening. No page errors, no sideways overflow. The cached Back was only simulated. Not run: Firefox, WebKit, a real Mac Safari or iPhone, text:audit, layout:probe (no type or layout changed).
- Effect: + a change to how she appears is made once and shows everywhere. − on Works, desktop, the posters start about 0.9 s later than before.

## 2026-12-26 · Hero: Pinky jumps however Home is opened (A21)
- Changed: on Home, both boards, Pinky jumps out of her hole every time the preloader does not run, not on a reload only: from Works, Archive or a project's page the hole opens the moment the pink is gone, and on Back as on a reload. The posters wait for her landing each time.
- Commits: see this push.
- Checked (group A, F3, F11), production build, Chromium. Works, Archive and a project to Home, and Back, at 1440 × 800 or 390 × 664 (Works → Home at both): the hole never shows under the pink, pink gone to landing 1.4 s, first poster 0.03 to 0.2 s after landing; Works → Home filmed on both boards. The preloader still plays on a first visit and on `/?preloader`; reloads at 5 sizes, reduced motion, widening mid-jump, three quick reloads: right, no page errors, no sideways overflow. A page handed back from the browser's own cache was tried only by sending the page that event, as the test browser kept no page. Not run: Firefox, WebKit, a real Mac Safari or iPhone, text:audit, layout:probe (no type or layout changed).
- Effect: + Home opens the same way from everywhere. − from another page the posters start about 1.4 s later than before.

## 2026-12-24 · ExtraPoster: Skills comes up row after row (I11)
- Changed: in ExtraPoster, both boards, MOST FAVORITE PROJECTS comes up first, then its six rows one after the other, and in each row the number, the title, then the rule. Before, the six rows came up almost at once. Rows 180 ms apart (was 50), `motion.flight.copy.rowStagger`; new tokens `rowsAt` (400 ms), `rowStep` (80 ms). How long each word takes to rise is unchanged.
- Commits: see this push.
- Checked (group I: I1–I11), production build, Chromium. From the first row being half up to the sixth, read frame by frame: 1440 × 900 0.24 → 0.89 s, 390 × 664 0.23 → 0.90 s; the last rule whole about 1 s later than before. A wheel turned without pause at 1440 × 900 waits at the end of the hold and is let go once the list is up. 1440 × 900, 1366 × 650, 390 × 664, 820 × 1180, 844 × 390: posters still part-way, fluttering at the end, no page errors, no sideways overflow; reduced motion stands still; text masks on Home 0 findings, both boards. Not run: 2560 × 1080 (timed out here), Firefox, WebKit, a real Mac trackpad or iPhone, layout:probe (no type or layout changed).
- Effect: + the list reads in order, top to bottom. − a reader who scrolls very fast is held at the end of the section about 1 s longer, once per page load.

## 2026-12-24 · ExtraPoster: the posters pass smoothly into the S (I10)
- Changed: in ExtraPoster, both boards, once the section is scrolled through the S grows over about 3 s out of the shape the posters stand in, the wave setting off from rest along the bow they already have; before, it came over them in about 0.1 s (a time in seconds divided as milliseconds). The posters are also brought to rest over the last fifth of the run rather than stopped dead, and scrolled back up the S dies down in about 1 s. Tokens `motion.flight.idle.settle`, `leave`, `brake`.
- Commits: see this push.
- Checked (group I: I1–I10), production build, Chromium, 1440 × 800, the last poster's shape read off the canvas frame by frame with two ways of turning the wheel: its corners moved at up to 320 px a second as the S came over them before; now they set off at about 5 and stay under 25 for the first 2 s (averaged over 0.1 s), and the S itself runs at about 40. 1440 × 900, 1366 × 650, 2560 × 1080, 390 × 664, 820 × 1180, 844 × 390: still part-way, fluttering at the end, no page errors, no sideways overflow; reduced motion stands still; text masks on Home 0 findings. The Works page's sheets are unchanged (0 differences over 500 poses). Not run: Firefox, WebKit, a real Mac trackpad or iPhone, layout:probe (no type or layout changed).
- Effect: + no jerk at the end of the run. − the full S is seen about 3 s after the last scroll.

## 2026-12-24 · ExtraPoster: the posters no longer shake while scrolling (I9)
- Changed: in ExtraPoster, both boards, the S flutter runs only once the section has been scrolled through. While the posters are running only the scroll moves them, and stopped part-way they stand still; scrolled back up, the flutter dies down in about a second.
- Commits: see this push.
- Checked (group I: I1–I9), production build, Chromium, 1440 × 800, every sheet's shape read off the canvas frame by frame over the same 1070 px of scroll, before and after: the top edge's bow turned back 149 times before, 22 after with small turns of the wheel (102 → 22 with bigger ones); 14 is what the line itself draws. 1440 × 900, 1366 × 650, 2560 × 1080, 390 × 664, 820 × 1180, 844 × 390: still part-way, fluttering at the end, no page errors, no sideways overflow; a fast wheel stops at the end of the hold; reduced motion stands still; text masks on Home 0 findings. Not run: Firefox, WebKit, a real Mac trackpad or iPhone, layout:probe (no type or layout changed).
- Effect: + the run is steady under the wheel. − a reader who stops part-way sees still posters, as the owner asked.

## 2026-12-24 · Works › Projects: infos never overlap, a short drag is enough (F14, F15)
- Changed: on Home, both boards, however fast and long the reader scrolls, only one project's words stand in a place: the next rise once the old are out of sight, and the projects passed on the way are not shown. A drag of about 20 px changes project (was about 85), from anywhere in the section but the links, also while the row is still opening. Tokens `motion.reel.rowOut`, `rowWait`, `drag.turn` (now px), `drag.reach`.
- Commits: see this push.
- Checked (group F, what concerns Home, F8, F12, F13; H1, H9), production build, Chromium. Frames with two projects in one place, live site before → after: six swipes back in a row 15 → 0, twelve mouse notches 180 ms apart 47 → 0; also six swipes on, shaking to and fro, six flicks at 390 × 664: 0. Drags of 25, 40, 60, 80, 100 px, on the posters and on the words: one project each. F13's swipes again: no stall, no cut. Drags at 1366 × 650 and 390 × 664, a finger up and down, End, Home, reload in the hold, reduced motion, VIEW: right, no page errors, no sideways overflow. Not run: Firefox, WebKit, a real Mac trackpad or iPhone; text:audit, layout:probe (no type or layout changed).
- Effect: + the info always reads as one project, and a small drag is answered. − the info comes about 0.2 s later than before, as it waits for its place; words in this section can no longer be selected with the mouse.

## 2026-12-24 · Services: coming back up shows the default, never the run backwards (E8)
- Changed: both boards. Before, the section ran back to its default on a clock after the reader left it, and a quick turn back caught it running. Now it is put back in one step while it is out of the window, and the reader who comes back up from Works, however fast, meets the headline and the first card standing still. Turned back half way, with the section in view, it still moves: the row slides home with the scroll and the next cards are gone about 0.1 s after the headline is back (0.5 s before). Token `motion.services.exitDuration` is gone, `rewindLag` 280 → 160 ms.
- Commits: see this push.
- Checked (group E: E2, E3, E5, E7, E8; H9), production build, Chromium, read frame by frame. Out to Works and at once back up, 1440 × 800, 1440 × 1080, 1366 × 650, 1920 × 1080, 390 × 664, 820 × 1180: headline off its place 0, next card 0, first card at its place in every frame (the build before: next card up to 70% open, for 0.8 s). Turned back half way at the same sizes: the headline comes back over several frames, no cut. Three visits in a row play in full. End and Home, no gap under the Footer, 4 sizes; two changes of width; reduced motion; text masks on Home 0 findings, both boards; no page errors. Firefox 153 and WebKitGTK 2.52 (Safari's engine): the same out and back and the turn back half way at 1440 × 800, 1366 × 650 and 500 × 800, what shows of each card through a whole visit at 1440 × 800, End and Home, text masks on Home at 1440 × 800 (Firefox also 500 × 800): the same results. Found, older than this: in a window with a classic scrollbar, narrow and too short for the held layer, the layer is drawn about 2% off its size until the next measure. Not run: a real iPhone or Mac Safari, layout:probe.
- Effect: + no animation is ever seen running backwards on the way up. − on a phone, turning back before the scroll has rested can pass a stretch where the default stands still until the scroll rests.

## 2026-12-24 · Services: the default state shows the first card only (E7, E2)
- Changed: on the desktop, beside Clients find Me For Services stands the first card alone. Before, the next card's title showed in grey at the right edge; after scrolling back up it stood there in black with its text and rule, and the first picture kept its tall height (399, not 242); after the window changed width its text showed. Now the next cards go back behind their edges as the headline returns, and the rules draw in only when the headline's last piece leaves. A card's title comes up at full colour, on the phone too. Words, pictures and the column lines are untouched.
- Commits: see this push.
- Checked (group E: E2, E3, E5, E7; H9), production build, Chromium. What shows of each card measured at 1440 × 800, 1920 × 1080, 1366 × 650 and 390 × 664, the old build beside it: on arriving, 60 px into the hold, half way, at the end (4th card up), back to 80 and 0 px, after two changes of width, back from Works. The way back filmed; reduced motion; End and Home, no gap under the Footer, at 4 sizes; no page errors, no sideways overflow; text masks on Home 0 findings, both boards. Not run: Firefox, WebKit, a real iPhone or Mac Safari, layout:probe (no type or layout changed).
- Effect: + the section always opens on the same picture as the design. − a reader who goes back up to the headline sees the cards come in again on the way down.

## 2026-12-24 · CMS: every word and picture of the site is a field, kept in sync (H17)
- Changed: `/keystatic` now holds what was typed in the components: headlines, tabs, captions, buttons, DICT / NGAN NGUYEN, the Works page's photo, tab names, Google's descriptions and the shared-link picture. New entries: 05 · Works · Chữ, 07 · Footer, 08 · Gallery, 09 · Detail, 10 · Collect, 11 · NotFound; more fields in the others. The email printed on the cards follows 00 · Chung. About's button opens the project named in About › Nút. The preview shows Archive and the 404 and types into buttons too. `npm run cms:check` runs before every build.
- Commits: see this push.
- Checked (group H: H11, H14; what concerns words in the others), production build, Chromium, against main: Home, Works, two projects, Archive, 404 at 1440 × 900 and 390 × 844 at rest: the same words, places, links, page heights and titles, screenshots the same but for Pinky's blink. With motion: no page errors, no sideways overflow, the headlines come up, Home to Works by the tab. CMS run locally: 7 entries typed into and seen in the preview at the right place; one saved, only its line changed in the file; a word over its limit is refused. On the old code `cms:check` reports 197 places. text:audit 0 on Home, Works, Archive, a project (Chromium, both boards). /map photographed again, with the 404. Not checked: Firefox, WebKit, a save on the live CMS; layout:probe (no type or layout changed).
- Effect: + the owner changes any word on any page without Claude, and the two cannot drift apart. − a headline piece has a character limit, because its place is fixed by the design.

## 2026-12-24 · Works › Projects: an even run and one landing, no cut rows (F13)
- Changed: on Home, both boards, the posters run evenly with the scroll and, as the swipe dies away, land on one project in a single slowing curve; the project's row changes once, at the landing, and its words are never cut. Before (this morning's F12), the posters leapt a project at a time and stood still in between. One wheel notch is now one project. Tokens `motion.reel.land`, `snapTurn`, `tailBelow`, `tail`; `snapHold`, `give` are gone.
- Commits: see this push.
- Checked (group F, what concerns Home; H1, H9), production build, Chromium, a Mac trackpad's swipe with its momentum imitated and filmed frame by frame at 1440 × 900. Same medium swipe before → after: standing still mid-way 304 → 0 ms, sharpest change of speed 94 → 31 projects/s², words cut in one frame 9 → 0, at rest after 1.65 → 0.94 s. Also light, back, twice, there and back, a slow steady finger, mouse notches; 1920 × 1080; an imitated phone flick at 390 × 664: no stall, no cut. Drags at 1366 × 650 and 390 × 664, End, Home, reload in the hold, reduced motion, VIEW: right, no page errors, no sideways overflow. Not run: Firefox, WebKit, a real Mac trackpad or iPhone; text:audit, layout:probe (no type or layout changed).
- Effect: + the posters move as one glide and stop firmly on a project. − after a drag they take about 0.48 s to land (0.3 s before), the price of the softer stop.

## 2026-12-24 · Hero reloaded: Pinky jumps out of her hole (A20)
- Changed: on Home, both boards, a reload that does not play the preloader opens a hole under Pinky at once and she jumps straight out of it, without looking left and right first. The jump, the turn, the landing and the shadow are the preloader's own; the way down is 0.42 s instead of 1.08 s. The Hero's posters wait and shoot out as she touches the ground. Opened from another page or with back and forward, she stands there and the posters come at once, as before. What the two jumps share is in `lib/pinkyMove.ts`; the preloader looks and runs as it did.
- Commits: see this push.
- Checked (group A for Pinky, F3 and F11, H reload), production build, Chromium only: reload filmed at 1440 × 800 and 390 × 664, shadow none until touchdown (about 1.6 s after the reload here); reload at 1366 × 650, mid-page (keeps its place), three quick reloads, reduced motion (she is simply there), phone widened to desktop mid-jump, Archive to Home, `/?preloader` reloaded; first poster on screen against her touchdown at 6 window sizes, and scrolling away before she lands; preloader filmed again on both boards; Works page end state at 3 sizes. No page errors, no sideways overflow. Not run: Firefox, WebKit, a real iPhone; the count's own entries (code untouched); text:audit, layout:probe (no type or layout changed).
- Effect: + a reload opens Home with life, and one jump to tune for both. − she covers part of the headline for about half a second, and answers the pointer only once she has landed; the posters come about 1.3 s later than before on a reload.

## 2026-12-24 · Buttons: the white word no longer jumps sideways; a smaller cursor round a project's name (H15, H16)
- Changed: (1) the white word drawn over a button under the cursor, or as it is pressed, stands exactly on the button's own word: GRADUATION PROJECT keeps its two lines when pressed, HOME and ARCHIVE on the Works page are no longer 3–4 px too wide, CONTACT in the Footer tilts with its card, grey WORKS on a project's page no longer hops 3 px up. (2) The pink round a project's name on the Works page has 32 / 28 px of room instead of 48 / 44 (Mooni Mobile Application: 219 × 126 → 187 × 94 px). Buttons keep 26 / 18.
- Commits: see this push.
- Checked (cursor entries of H: H2, H3, H7, H8, H12, H13; F5–F7; K6), production build: every text button's white word measured against its own, each frame while hovered and at the press. Chromium: 5 pages at 1440 × 800, the Works and Detail pages also at 1366 × 650, Works at 1920 × 1080 and 1100 × 800, a tap at 390 × 664; Firefox and WebKit: Home, Works, Detail at 1440 × 800. All on their word; CONTACT within 1.3 px up or down while its card moves. Name lens, name to button, scroll to top, reduced motion. No page errors, build and types clean. Not run: a real Mac Safari or iPhone, layout:probe (no layout changed).
- Effect: + words stay put when a button is hovered or pressed, on any window size. − the name lens is smaller than the Figma frame (44:2742).

## 2026-12-24 · Archive: slides show as soon as they are reached; the date comes last (K13, K14)
- Changed: on the Archive, both boards, a slide's entrance starts as its edge passes 92% of the window (was 80%; a full-window picture as its edge comes in), and its pieces follow close behind one another: number, name, intro, categories, the pictures while the copy runs, the date last (was: the date first, the name 0.68 s in, the pictures 1 s in). On opening the page: Archived, DICT / Go to, the first slide's content, its date. The parallax is untouched. New tokens `motion.collect.enterAt`, `bleedAt`, `enter`, `open`; `picAfter` is gone. `intro()` takes `cues`; every other page keeps the house ones.
- Commits: see this push.
- Checked (group K: K1, K6, K7, K9–K12; group C by text:audit), production build, Chromium only. From a piece's place entering the window to the piece showing, same wheel scroll, before and after: median 0.93 → 0.12–0.17 s at 1440 × 800, 0.90 → 0.25 s at 390 × 664. The opening filmed frame by frame. Fast scroll through a whole round, the corner button twice, at 1440 × 800, 1366 × 650, 1920 × 1200, 820 × 1180, 390 × 664, 375 × 553, with and without reduced motion: no page errors, nothing left hidden, no sideways overflow. text:audit 0 on Archive, Home, Works. Not run: Firefox, WebKit, a real iPhone or Mac; layout:probe (no type or layout changed); K2–K5, K8 (untouched).
- Effect: + the slides are there when the reader gets to them, in reading order. − scrolled very slowly, a slide's name has mostly risen before it comes into sight; the pictures no longer wait 1 s as asked on 2026-12-23, but still come after the first words.

## 2026-12-24 · Project page: the PREV. / NEXT thumbnails rise from below (J14)
- Changed: arriving on a project's page (desktop), each thumbnail grows from its bottom edge to its full height with its picture already in it; before, two grey boxes stood there after the pink and the picture was uncovered top to bottom inside them. The grey behind thumbnails is gone on the phone too. New `data-fig="up"` in `lib/reveal.ts` (the figure wipe, upward, box and picture together).
- Commits: see this push.
- Checked (group J, all entries), production build, Chromium: pressing NEXT from (01) filmed at about 25 frames a second on main and on this branch, frame by frame: main shows the grey boxes about 1.5 s, this branch none; the pictures are loaded before the rise starts; the rise takes about 0.95 s. PREV. still opens the neighbour; reduced motion and a settled page leave no clip; phone 390 × 664 thumbnails drawn; the 9 projects still on one top line; the headline's timing unchanged (0.55 s back); text audit 0 on this page; no page errors. Not checked: Firefox and WebKit for this move, a real Mac.
- Effect: + the pager arrives as one piece with its picture. − on a very slow connection a thumbnail whose picture has not come yet rises empty, then the picture shows.

## 2026-12-24 · Works › Projects: the posters snap, and can be dragged (F12)
- Changed: on Home, both boards, the posters snap to a project as soon as the scroll is headed for it; before, they followed the smooth scroll's whole glide, waited for it to rest and then eased on. Too small a scroll leans them and they spring back. New: dragged left or right (mouse, finger) they follow the hand and snap to the next project; a trackpad swiped sideways works too. Tokens `motion.reel.snapHz`, `snapDamping`, `snapHold`, `give`, `drag`; `lag`, `settle`, `snap` are gone.
- Commits: see this push.
- Checked (group F, what concerns Home; H: H1, H9), production build, Chromium. 1440 × 900 before → after, from the first wheel notch to standing within 1% of the project: five notches 1.09 → 0.60 s, four more 0.99 → 0.49 s, a single notch that changes nothing 2.2 → 0.31 s back, four notches back 2.5 → 0.56 s. Drags (slow, flick, tiny, past both ends, after the hold) at 1440 × 900 and 1366 × 650 by mouse, 390 × 664 and 820 × 1180 by touch: right project and row, about 0.3 s after letting go; scrolling carries on from there; a finger moving up or down scrolls; VIEW still opens its page. End, Home, reload in the hold, reduced motion; no page errors, no sideways overflow. Not run: Firefox, WebKit, a real iPhone or Mac trackpad; text:audit, layout:probe (no type or layout changed); the Works page only opened (its code untouched).
- Effect: + the posters answer the hand at once and stop on a project, by scroll or by drag. − the posters' band can no longer be used to select the headline's words with the mouse.

## 2026-12-23 · ExtraPoster: the posters flutter in place once the scroll stops (I8)
- Changed: in ExtraPoster, both boards, a poster standing still now flutters like paper: a slow wave runs through it, one in 5 s, bending it in an S, its centre staying put. Before, it only floated up and down with a slight tip, because it borrowed the Works page's flight values and bank, turn and air are 0 there. A first cut that flipped the whole sheet from arch to hollow every 2.4 s was turned down (coarse, a V and not an S, too quick). New values `motion.flight.idle`; two new sliders on the home page's Chỉnh poster panel, Độ phấp phới khi dừng and Nhịp phấp phới khi dừng. On the phone the last poster rests 5 px further left, so the flutter never reaches Skills.
- Commits: see this push.
- Checked (group I: I1–I8), production build, Chromium, filmed at 50 ms steps against the first cut. 1440 × 900, 1366 × 650, 2560 × 1080, 390 × 664, 820 × 1180, 844 × 390: at rest, part-way back up, no page errors, no sideways overflow; a fast wheel still stops at the end of the hold until Skills is up (1440 × 900); reduced motion stands still; text masks on Home 0 findings, both boards. The Works page's sheets are drawn from the same numbers as before (500 random poses, 0 differences). Not run: Firefox, WebKit, a real iPhone, text:audit on the other pages, layout:probe (no type or layout changed).
- Effect: + the posters read as paper in the wind when the reader stops, and tuning the Works page no longer changes them. − stopped part-way through the run on the desktop, the two posters nearest the right edge can brush by up to 12 px (they stand 3 px apart in the design).

## 2026-12-23 · Pinky: the hole's own mask on the Works page, no shadow in the air (F11, A19)
- Changed: on the Works page Pinky comes out of the hole cut by its front rim, a curve, as in the preloader; before, a straight line through the hole's middle cut her, and cut her feet again as she landed. Her shadow shows only from the moment she touches the ground, on the Works page and in the preloader, both boards. The change from the drawing to the live Pinky no longer shows (the eye used to jump about 2 px and the shadow change colour). One drawing now serves both (`components/PinkyDrawing.tsx`). Token `motion.preloader.shadow` 220 ms.
- Commits: see this push.
- Checked (groups A and F, what concerns Pinky), production build, Chromium only: Works filmed in 50 ms and 16 ms steps before and after at 1440 × 800; end state, idle and blink at 1366 × 650, 1440 × 900, 1100 × 800, a phone window widened to desktop, Home to Works and back, reduced motion. Preloader filmed at 1440 × 800 and 390 × 664, its shadow read frame by frame (0 until touchdown), end state at 375 × 553 and 820 × 1180. No page errors, no sideways overflow. Not run: Firefox, WebKit, a real iPhone or Mac Safari; the posters, cursor and count (code untouched); text:audit, layout:probe (no type or layout changed).
- Effect: + Pinky comes up and lands the same way on both pages, from one drawing. − she does not answer the pointer on the Works page until she has landed (about 2 s).

## 2026-12-23 · Archive: Archived by letters, pictures later, corner button; every mask's edge right under its text (K11, K12, C8, C9, H14)
- Changed: on the Archive, Archived comes in and leaves letter by letter (55 ms apart), and a slide's pictures open 1 s after its first word, while the project's texts are running. After the corner button the headline plays the same entrance as when the page opens, from 80% of the glide (before, the glide itself ran it, in a rush). On every page, text now comes up from right under its own place: before, Archived started 91 px below, a project's headline 107 px. Found on the way and fixed: in Safari's engine PREV., NEXT and GRADUATION PROJECT rose with part of the words missing; the page for a wrong address stayed blank for 3 s. New: `lib/letters.ts`, tokens `motion.collect.picAfter`, `nextHeadAt`, and `maskfar` in text:audit.
- Commits: see this push.
- Checked (group C all; K1, K6, K7, K9, K10; H2, H3, H11), production build. Chromium, five pages, both boards: 0 masks far, 0 pixels cut with the masks up and the words at rest; text audit 0 on Home, Works, Archive, a project; no text moves when its mask comes down. After the corner button the letters take the same time and spacing as on opening; a wheel during the glide takes over; no page errors. Firefox: 0 pixels cut on Works, Archive, a project. WebKitGTK: the same pages and Home section by section, clean but for the 1 px row in C9. Not checked: a real iPhone or Mac Safari; K2–K5 and K8 (pictures, sizes) not replayed: their code is untouched.
- Effect: + text rises from where it stands, one way on every page, and the audit catches it if it comes back. − a slide's pictures are seen later, so a reader scrolling very fast passes them just opening.

## 2026-12-23 · Project page: the headline leaves and comes back sooner (J13)
- Changed: on a project's page (desktop), once Works starts leaving, the row DICT … WORKS glides up 0.2 s later (was 0.34 s). Scrolled back to the top, the row goes down fast and Works Details come down 0.1 s after it; before, the whole run played backwards and the headline came back about 1.4 s after the wheel turned up. With the smooth scroll the return starts 24 px from the top instead of at the glide's last pixel. Tokens `motion.detail.gap`, `back`, `fall`, `home`.
- Commits: see this push.
- Checked (group J, all entries), production build, Chromium 1440 × 800 with the smooth scroll, measured frame by frame against main: wheel up → Works Details visible 1.81 s before, 0.55 s after (0.10 s after the page is 24 px from the top); the row starts up 0.2 s after Works. Filmed the return: the row is mostly out of the way when the headline comes in. Turning round mid-run both ways, reduced motion (the two states, no run), no page errors; text audit 0 on this page, both boards; the 9 projects still start on one top line. Not checked: Firefox and WebKit for this timing, a real Mac trackpad.
- Effect: + the headline answers the scroll at once. − on the way back the last tabs (ARCHIVE, WORKS) are still going down for a moment as Works Details come in.

## 2026-12-23 · Project page: the first picture starts on the same line as the texts (J12)
- Changed: on a project's page the first picture's top is level with the project's name and the skills again (desktop), and the pictures are 80 px apart again, 40 on the phone. Since the whole-site review (#5) the picture began one gap too low and the pictures stood two gaps apart: the hidden half of `Picture` (its `<source>`) took a place of its own in the column. Fixed in `components/Picture.tsx`, for every column that will hold a picture.
- Commits: see this push.
- Checked (group J: J1–J12, but J1, J6 and J11, the pink, not replayed: untouched; J9 is content), production build. Chromium: picture, name and skills at the same height on all 9 projects at 1440 × 800, and on the first at 1366 × 650, 1920 × 1080, 2000 × 1140; phone board at 390 × 664, 820 × 1180, 844 × 390; scroll down, to the foot and back; PREV. / NEXT; no page errors, no sideways overflow; text audit 0 on this page, both boards. Every picture of Home and Archive is where it was, 7 sizes. Firefox and WebKitGTK, windows 1440, 1366 and 500 wide: the same line, the same gaps. Not run: layout:probe (no type changed). Not checked: a real iPhone.
- Effect: + the top line of the page is straight and a project's pictures read closer together. − none known.

## 2026-12-23 · Home: End and Home always arrive, Safari included (H9)
- Changed: on Home the End key reaches the foot and the Home key the top, in WebKit too. The Services fold waits for the browser's own scroll to rest before it moves the page (at once when the site itself glides, and at once when Services comes in again); End, Home, ⌘↓ and ⌘↑ are the site's own glide (1.2 s, like the menu), so neither ExtraPoster's hold nor a layout measured again while the page loads can stop them. The one miss in the review of 2026-12-22 that had no explanation was one of these two.
- Commits: see this push.
- Checked (group H: H1, H9, H10; group D/E Services; I ExtraPoster), production build. WebKitGTK before: End short in 12 of 18; after: End and Home right in 16 of 16 each, at 1440 and 1366 wide. Chromium at 1440 × 900, 1366 × 700, 390 × 664, 820 × 1180: End, Home, the fold without a jump on screen, turning back into Services, reload at the foot, wheel or swipe round trip, no gap under the Footer. 28 End presses at 0 to 3.8 s after opening, phone and tablet: 28 at the foot. Firefox: End and Home 5 of 5. ExtraPoster still holds a fast scroll by hand. Text audit 0. Not checked: a real Mac Safari or iPhone.
- Effect: + the keyboard and the scrollbar can be trusted on Home. − scrolled by the browser itself (phone, Safari's keys) the fold comes 0.12 s after the scroll rests; a reader who turns back up without resting passes the Services row again.

## 2026-12-23 · Cursor: one smooth shape between a pink tab and the grey one (H13)
- Changed: leaving a word, the pink closes in one run onto the round head; before, it shrank and swelled again. Going onto a word, the trail is drawn in while the lens opens; before, it was cut off in one frame. Same at every button, not only the Go to row. The grey tab's word no longer dims under the pointer. Times and sizes (420 / 340 ms) as they were.
- Commits: see this push.
- Checked (cursor entries of H: H3, H6–H8, H12; F5–F7; K6, K7; H9), production build. The owner's video measured frame by frame, then the same move filmed at 60 steps a second, before and after (Chromium, `/works`): pink to grey 114 → 54 → 90 → 33 px wide before, 114 → 33 px with no swelling after; grey to pink the biggest drop in one frame 36 → 9 px. Tabs on the four pages, name lens, name to button, presses, scroll to top, reduced motion, phone tap in Chromium; name lens, press, scroll to top and the Archive's corner button in Firefox and WebKit too. No page errors, build and types clean. Found: in WebKit the End key can still stop short of the foot of Home, on the live site too, so not from this change (H9 open again). Not run: a real Mac Safari, text:audit, layout:probe (no type or layout changed).
- Effect: + no jolt on the way to the grey tab. − going onto a word after a quick move, the shape still draws in a little (97 → 62 px) before it opens, because the trail stretches with the hand.

## 2026-12-23 · No cursor effect on the grey tab of the Go to row (H12)
- Changed: over the grey tab (HOME on Home, ARCHIVE on Archive, WORKS on Works and on a project's page) the cursor keeps its shape: no pink lens, no white word, no scroll-to-top arrow. The pink tabs are as they were. WORKS on a project's page still opens the list when pressed.
- Commits: see this push.
- Checked (cursor entries of H: H3, H7, H8; F5–F7; K6; H9), production build. Chromium, Firefox and WebKit: every tab hovered both ways on Home, Archive, Works and Detail at 1440 × 800 (Chromium also 1366 × 650, 1440 × 900, 1100 × 800): grey never opens the lens, pink always does; from a pink tab or a project's name onto a grey one the lens closes; clicking grey WORKS on Detail opens `/works`; smooth scroll still runs over a grey tab; name lens, name to button, a project pressed, scroll to top, End to the foot of Home. Chromium only: a button pressed, reduced motion, a tap at 390 × 664. No page errors, build and types clean. Not run: a real Mac Safari, text:audit, layout:probe (no type or layout changed), the rest of group H (scroll code untouched).
- Effect: + the cursor only answers tabs that lead to another page. − on a project's page grey WORKS can be pressed, but the cursor no longer hints at it.

## 2026-12-23 · Archive: a reload opens on project (01), the corner button glides slower (K9, K10)
- Changed: on the Archive, both boards, a reload opens on project (01) with the headline and Go to; before, it landed part-way along the strip. Back and forward still return to the place. The corner button's glide takes 1.8 to 3.4 s by the way to go (it was 1.2 s, most of it in the first 0.3 s), eased in and out, and the button leaves as it is pressed. On the phone the glide is now the site's own, not the browser's. Tokens `motion.collect.nextPace`, `nextGlideMin`, `nextGlideMax`.
- Commits: see this push.
- Checked (group K; H1, H9, H10), production build. Chromium: 9 presses, once round the projects, at 1366 × 768, 390 × 844, 320 × 568; reload twice and back at 1440 × 800, 390 × 844, 820 × 1180 and with reduced motion; Home still keeps its place on reload; the endless rewind, Tab and Enter, a double press, a wheel turn during the glide, resize, phone turned; the glide filmed on both boards. Firefox and WebKitGTK: reload and back, 3 presses at 1440 × 800 and 390 × 844. Text audit 0 in the three. Not checked: a real iPhone.
- Effect: + the Archive always opens the same way, and the pictures on the way can be seen. − a reader who reloads deep in the strip starts again from (01), as the owner asked.

## 2026-12-23 · Works page: posters no longer spin into each other; the lens on the panel (F10)
- Changed: on the Works page, both boards, a poster keeps its turn on its way from slot to slot (before: up to 93°), changes its bow less, and neighbours always keep about 32 px between them (`lib/railApart.ts`). The middle poster at rest is unchanged; the ones above and below stand turned as it is, no longer as Figma draws them. Panel Chỉnh poster: new group Phối cảnh (Tiêu cự, now up to 8; Chung một điểm nhìn; Điểm nhìn ngang; Điểm nhìn dọc), and in Lúc bay: Độ xoay giữa các chỗ, Độ đổi dáng cong, Khoảng hở tối thiểu. The owner's saved values are untouched.
- Commits: see this push.
- Checked (group F: F2, F4–F7, F10; the section Works on Home is not touched): a script running the rail's own code at 60 fps, one step and five steps, both ways: least room between neighbours −46 / −81 px before, 29 px or more after on the desktop, 2 → 25 px on the phone; no added jerk. Production build, Chromium: filmed at 33 ms steps before and after at 1440 × 800; stills at 1440 × 900, 1366 × 650, 2560 × 1200, 820 × 1180, 375 × 553, 844 × 390, no page errors, no sideways overflow; hover, leaving to ARCHIVE, press into a project, reduced motion; every knob of the panel saves to its own number (34 of 34). Not run: Firefox, WebKit, a real iPhone, text:audit, layout:probe (no type or layout changed).
- Effect: + the strip reads as sheets flying in line, and they no longer touch. − with the lens at its extremes two posters can still brush, mostly off the board; the side posters differ from Figma; measuring the room costs under 1 ms a frame here.

## 2026-12-23 · Page transition into a project: the name goes word by word (J11)
- Changed: on the pink into a project's page (VIEW, the Works page's posters, GRADUATION PROJECT, PREV. / NEXT), both boards, the project's name rises and leaves word by word instead of letter by letter, in reading order through both lines; DICT / NGAN NGUYEN follows as before. Other pages' names (Home, Works, Archive) stay letter by letter. Tokens `motion.transition.wordInStagger` (80 ms) and `wordOutStagger` (70 ms), both on the page transition panel, which also has Chạy thử vào project.
- Commits: see this push.
- Checked (groups J and H, what the page transition touches: J1, J6, J10, H2, H3, F7), production build. Every word's position read frame by frame, in and out, in Chromium, Firefox and WebKitGTK, desktop and phone widths: words start in order, every one is fully out of sight before it rises and after it leaves, and gone before the pink's edge reaches it. All 9 names at rest, both boards: no mask cuts a letter. Longest name (Vietnam Dental Care and Travel) fits at 390. Home still by letters. Browser Back and reduced motion. text:audit 0 and layout:probe 0 in Chromium only. Not checked: a real iPhone; the panel's buttons while signed in as the owner.
- Effect: + the name reads as words, the same way as the headlines. + the page changes about half a second sooner, since there are fewer pieces to wait for. − the page names now move in two ways: words into a project, letters elsewhere.

## 2026-12-23 · Archive: the corner button brings the menu back (K7)
- Changed: on the Archive, both boards, a pink button with a white cross scales in at the bottom right once the page is half a window past its first slide; the pink runs out into the corner under the cursor. Pressed, the page glides to the next project, which becomes the first slide: (collect) Archived and Go to come down again, and so on round the strip. 2nd, 4th… projects are laid out like the 1st while they are the first slide. The strip also keeps its panel when the window changes size (K8). Tokens `motion.collect.next*`, `phoneNext*`.
- Commits: see this push.
- Checked (group K; H3, H7, H8), production build. Chromium: 11 presses in a row, once round the 9 projects, at 1920 × 1080, 1440 × 800, 1366 × 768, 820 × 1180, 844 × 390, 390 × 844, 320 × 568, HOME pressable after each; the rewind of the endless strip with a slide opened; Tab and Enter (focus goes to HOME); a double press; a wheel turn during the glide; scrolling back; reduced motion; window dragged 1200 → 1440, phone turned and back; the glide filmed on both boards. Firefox and WebKitGTK: 4 presses at 1440 × 800 and 390 × 844. Text audit 0 in the three, during the presses too. Not checked: a real iPhone; the live site from here (blocked).
- Effect: + every page can be reached from anywhere on the Archive, one press away. − the phone's button has no frame, its size (64 px) is a guess; a reload does not remember which project was the first slide.

## 2026-12-23 · Archive: the pictures are not links, no hover on them (K6)
- Changed: on the Archive, both boards, the pictures no longer open their project and the cursor no longer grows into the project's name over them. HOME, WORKS and Live version still answer the cursor. The section map says so too.
- Commits: see this push.
- Checked (group K; H7, H8), production build, Chromium, Firefox, WebKit: 21 pictures along the strip hovered and clicked at 1440 × 800: the cursor keeps its shape, the page stays; a tap on a picture at 390 × 664 stays; HOME still wraps in the lens; HOME and WORKS open their pages (Chromium). A still part-way down is pixel-identical to the live site on both boards. No page errors, no sideways overflow on the phone, build and types clean. Not run: the full size sweep, text:audit, layout:probe (no type or layout changed).
- Effect: + the cursor only changes where there is something to press. − the Archive no longer leads into a project: that is done from WORKS.

## 2026-12-23 · GRADUATION PROJECT opens Mooni Mobile Application (D2)
- Changed: the button in About, on both boards, opens the project's Detail page, with the project's name on the pink. If that project is renamed in the CMS so that its address changes, the button opens the Works page instead.
- Commits: see this push.
- Checked (group D): Chromium, production build: click at 1440 × 800 and 1366 × 650, tap at 390 × 664 and 820 × 1180, Tab key and Enter; text audit 0 on Home, both boards. Not checked: a real iPhone.
- Effect: + no button on the site is dead. − renaming the project means a new address here (`graduation`, `lib/content.ts`).

## 2026-12-22 · Review of the whole site, and what was wrong put right
- Changed: Scroll: End and the scrollbar reach the foot of Home; the phone's ABOUT reaches About. Tablet: posters and notes run to the window's edge. Phone on its side: ExtraPoster and Archive are drawn smaller instead of one text over the other. Very wide window: ExtraPoster's captions stay in sight. Services: sharper pictures on cards 1–3, titles go behind an edge at the caption, the phone counts its 4 cards. Archive: pictures sized and loaded as they near, the Tab key brings the project in, tab title Archive. Type: right line breaks while rising in low windows, no sliver in WebKit. New: 404 page, robots, sitemap, share picture (`public/og.jpg`, the Hero), canonical links, security headers. Next 15.5.31 and sharp for known holes. Pictures: AVIF copies checked against the upload (STANDARDS › Engineering). Type in Safari: user-centric no longer puts its c on the line above while rising (C7). `docs/BUGS.md` is classified by Kỹ thuật and Thiết kế, with the kind of each bug.
- Commits: see this push.
- Checked: production build and types clean. 40 page loads (4 pages × 10 sizes, 320 to 2560 px wide, tablet and phone on its side): no page error, no sideways overflow, no broken picture, no gap under the Footer. Text audit 0 in Chromium, Firefox and WebKitGTK; layout probe 0, but for 1 px of right edge (no movement) on Make Your in WebKit. End key 8 of 8 at the foot (main: 0 of 8), also with the machine loaded. Page transitions from the 404, Archive and Detail. Pictures at 1x, 2x, 3x: none drawn from a copy too small; tried with a 12 MB PNG (sent as 490 KB), a Display P3 photo, a photo turned by EXIF, a lean AVIF and a broken file. Bug groups A–K re-checked. Not checked: a real iPhone / Safari (WebKitGTK stood in for it), the live site from here (blocked).
- Effect: + the Archive opens with about 1 MB of pictures instead of 6.5; tablets and phones on their side are usable; links shared show a picture. − the 404 page has no Figma frame, its look is a guess from the Archive's headline; a build with new pictures takes longer (29 pictures: 30 s here, then kept in the cache). Open: D2 (link), D3 and E4 (sharper pictures), E1, F9, J9 (real copy and pictures); `npm audit` still names postcss inside Next, used only while building, fixed only by Next 16.

## 2026-12-23 · Cursor: no snapping to buttons (H8)
- Changed: over a button the pink lens stays on the pointer and only changes its size; before, it was pulled to the middle of the button and followed the hand at 14 %. The word stays in its place: white under the lens, its own colour outside it. In a box far wider than its word (Contact's heading) the lens opens only at the word. Tokens `motion.cursor.magnet` and `tow` removed. Spec in STANDARDS › Cursor.
- Commits: see this push.
- Checked (groups H: H3–H8; F: F5–F7), Chromium, Firefox, WebKit, production build: lens to pointer at most 18 / 13 / 14 px leaving ARCHIVE (the head's usual lag); name lens, name to button, both presses, scroll to top in the three; reduced motion, buttons scrolled under a still pointer, CONTACT and FIGMA in the Footer, and 1366 × 650, 1440 × 900, 820 × 1180 in Chromium. Filmed and looked at frame by frame. No page errors, build and types clean. Not run: text:audit, layout:probe (no type or layout changed).
- Effect: + the cursor goes where the hand goes, everywhere. − with the pointer at the end of a word the lens covers only part of it, so the word is two colours there.

## 2026-12-22 · Cursor: no lag and no stutter over buttons (H7)
- Changed: the look and the times (420 / 340 ms) are as they were; what moves them is not. (1) The pink head stays on the pointer all the time, under the lens too; before, it vanished over a button and grew back late. (2) The lens follows the head and is only drawn to the button by an ease; before, that ease started again on every pointer move and the lens hung behind. (3) The head tows the lens, so a quick move from one button to the next stays one shape. (4) The goo filter covers the trail's own box instead of the whole window, the page is measured once a frame before anything is written, and the button under the pointer is no longer measured on every move. New token `motion.cursor.tow` 60 ms. Spec in STANDARDS › Cursor.
- Commits: see this push.
- Checked (groups H: H3–H7; F: F5–F7), Chromium, Firefox and WebKit, production builds before and after, same pointer path on `/works` at 1440 × 800: lens to pointer at most 231 → about 50 px crossing ARCHIVE, 153 → about 30 px leaving it, 76 → 9 px moving on a project's name (Chromium; leaving it, Firefox 163 → 22, WebKit 152 → 27); median frame 50 → 16.7 ms in Chromium, unchanged in Firefox and WebKit at 67 and about 30 ms (software rendering, so only the ratio means something). Filmed in 67 ms steps before and after and looked at. Name lens, name to button, both presses, scroll to top, reduced motion, buttons scrolled under a still pointer; stills or lens logs at 1366 × 650, 1440 × 900, 820 × 1180. No page errors, build and types clean. Not run: text:audit, layout:probe (no type or layout changed), the phone sizes (no cursor).
- Effect: + the cursor keeps the hand's speed everywhere. − on a quick exit the round head shows at the lens's edge for a few frames.

## 2026-12-22 · The design's sample copy in place of the bracketed placeholders
- Changed: (1) Works › Projects, all 9: Loại, Giới thiệu, Thể loại, Vai trò, Kỹ năng and Chú thích carry the words drawn in Figma Port 2028 (Detail 39:69, Collect 64:204, Works 27:1098) instead of (type), (intro), (category)…; Tháng is 12 for all, as the frame's 12 . 2025, and projects 5–9, which had no year, say 2025. (2) Services: cards 3 and 4, (service three) and Abc, now read E-commerce Platforms with the frame's text (27:1127, 27:1128). Names, pictures, the years of projects 1–4 and cards 1–2 are untouched. MoreWorks already had the frame's words.
- Commits: see this push.
- Checked (groups E, F, J, K; H in part), Chromium only (Firefox and WebKit are not on this machine): every project page at 1440 × 800 and 390 × 664, three of them at 1366 × 650 and two at 375 × 553, `/`, `/works`, `/collect` on both boards: no bracketed placeholder left, no copy over other copy on Detail, no sideways overflow, no page errors; stills of Detail, Collect and Services looked at; the mask audit's checks on `/works/01`, `/works/07`, `/works`, `/collect` (its first 14000 px): 0 findings. `npm run build` clean. Not run: the full 6-size sweep, layout:probe, map:shots (the /map pictures still show the brackets).
- Effect: + the site reads as the design does, nothing in brackets. − it is sample copy that now looks real: nine projects share one text, and the dates 12 and 2025 are the frame's, not the projects'. Real copy goes in at /keystatic/projects (E1, F9).

## 2026-12-22 · Docs put right after a review; /map pictures retaken
- Changed: (1) every `/map` picture and outline retaken: Collect and Detail showed the design before the last changes, and the phone's Hero was caught half-way through its entrance, without its Go to row. (2) `scripts/map_shots.py` waits for the preloader to be over before it photographs the Hero; on a slow machine it caught the entrance. (3) STANDARDS: the last places that still said ARCHIVES and COLLECT for the tab now say ARCHIVE. (4) BUGS: the second F6 (4:3 posters on the phone) is now F8; E1 rewritten to what the CMS holds; new D2 (GRADUATION PROJECT has no link), J8 (pictures over the Go to row, waits for a decision), J9 (both Mooni projects show the same pictures). (5) README: the Figma frames of Home (`1:2` no longer exists) and the board switch, 1024.
- Commits: see this push.
- Checked: the retaken Hero, Works page, Detail and Collect pictures looked at beside the old ones on both boards; no block flagged hard-coded; `npm run build` clean. No page of the site changed, so the bug groups' browser re-checks, text:audit and layout:probe were not run.
- Effect: + /map shows the site as it is, and a new session reads one name per page. − D2, J8, J9 and E1 stay open: they need the owner's content or decision.

## 2026-12-22 · A project's name leaves whole; the Go to row follows the site's map
- Changed: (1) going into a project's page, the name on the pink now leaves all at once: Moraic, Swear and DICT / NGAN NGUYEN start together, each line letter by letter; before, Swear waited for every Moraic letter and was cut by the pink still standing. (2) New `docs/SITEMAP.md` (IA & Sitemap) and `lib/sitemap.ts`: Home, Archive (`/collect`), Works, and Detail (`/works/<slug>`) as a detail page under Works. Every Go to row is drawn from it: on a project's page WORKS is grey (still opens the list) and HOME, ARCHIVE pink; on Collect ARCHIVE is grey, HOME and WORKS pink; before, HOME was grey on both. The archive tab is ARCHIVE everywhere (was archive, ARCHIVES, Collect). `CLAUDE.md` points to the new file.
- Commits: see this push.
- Checked (groups H, J, K, F): per-frame log arriving on Mooni Mobile Application, 1440 × 900, Chromium, Firefox, WebKit: and again on Mooni Website Promotional on both boards (390 × 664 too): the first letter of Moraic, Swear and the credit leave in the same frame, every letter ends out of its mask; Go to states on `/`, `/works`, `/works/01`, `/collect`, both boards, 3 engines: as the table in SITEMAP.md, no page errors; text:audit 0 findings (it now skips type that is never drawn: the pink's name while hidden, `.sr-only`).
- Effect: + the transition ends cleanly, the Go to row says where you are. − the phone's home row has ABOUT instead of HOME (its frame), so nothing is grey there; Detail and Collect now differ from Figma, where HOME is grey.

## 2026-12-22 · Detail: the headline leaves on scroll and the row under it takes its place
- Changed: on a project's page (desktop), as the reader starts to scroll, Works then Details go up behind their masks and the row under them (DICT / NGAN NGUYEN, Go to, HOME, COLLECT, WORKS) glides up into their place, piece after piece, about 1.4 s in all (Figma 72:1293). It runs back only when the pictures are at their start again. New tokens `motion.detail.rise`, `riseStagger`, `wake`; `lib/headAway.ts`. The masks no longer measure screen-reader-only text (`lib/maskup.ts`). Also: that row now stands on one baseline, as the frame has it (Go to and the buttons were 4 px low, J5). Phone unchanged: its headline scrolls away with the page.
- Commits: see this push.
- Checked (groups J, C): Chromium, Firefox, WebKit at 1440 × 800: scrolled 187 px the row is at 45 and the first picture at 92, the frame's numbers; near the top but not at it (40 px) the headline stays away; at the top it is back and the page is pixel-identical to before (the pointer apart); turning round half-way ends at rest; a reload part-way down settles in the scrolled state; reduced motion switches at once; COLLECT hovers and opens from its new place; no page errors. Sweep 6 sizes × 3 engines × /, /works, /collect and three project pages: no page errors, no sideways overflow, no broken pictures.
- Effect: + the pictures read in a cleaner frame and the nav stays in view for the first stretch. − scrolled further the pictures still pass over the row, so HOME / COLLECT / WORKS are out of reach there.

## 2026-12-22 · Cursor: the earlier cursor back, with smooth changes of shape (H6)
- Changed: the liquid attempts of H4 and H5 are undone: the cursor is again the one from before them (the lens opens out of nothing at the pointer, the trail shrinks away, the lens closes back into the pointer). Only the timing is new: every change of shape — the lens opening round a word or a name, passing to the next button, closing; the head swelling; the trail melting away and coming back; the press squeeze — eases in and out instead of starting at full speed, and a change of goal half-way carries on from the speed it has. Tokens: `motion.cursor.shapeIn` 420 ms, `shapeOut` 340 ms, `hotLag` 140 → 300 ms; `wrapLag` removed (it was the old chase). Spec in STANDARDS › Cursor.
- Commits: see this push.
- Checked (groups H: H3–H6; F: F5–F7): `components/Cursor.tsx` restored from 3f802de and diffed (tokens differ only by the owner's Works rail values since); per-frame lens log in Chromium, Firefox and WebKit (opens from 3 px, closes to 3 px, no jumps but dropped frames); filmed at 25 fps and looked at frame by frame (open, ARCHIVE → WORKS, leave). Found and fixed on the way: easing out of nothing, the lens was under 1 px on its first frame, which the old code took for closed and dropped the white word (it never came back): the word and the name now stay while the lens is for them. Stills: Firefox VIEW, CONTACT; WebKit GRADUATION PROJECT 820 × 1180; Chromium phone FIGMA; Works page name lens open and closed; reduced motion; type check and build clean, no page errors.
- Effect: + the cursor the owner knew, without the jolt at the start of each change. − the lens takes 0.42 s to open fully (the old chase was about there in 0.3 s but jumped at the start).

## 2026-12-22 · Collect per the new design: slides that end on a full-bleed picture, endless
- Changed: `/collect` follows Figma Collect 64:204. Each project is a slide of one or two panels closed by a picture filling the window; two layouts take turns (project 1, 3, 5…: info + two small pictures and a tall one; 2, 4…: three pictures and the intro in large type). After the last project comes the first, without end. The headline now has DICT / NGAN NGUYEN and the Go to row, and all of it, (collect) too, leaves with the scroll and is there only at the page's start. The skills column is no longer on this page. New CMS fields: Ảnh Collect 2, Chú thích, Link live (also in the Projects table's panel). The two Mooni projects' random sample pictures are replaced by the frame's own Mooni pictures (they show on Detail too).
- Commits: see this push.
- Checked (groups K, C, H, J): stills of every panel at 1440×800 (Chromium) and 390×664 (WebKit) against the frames; the seam from the last picture to the first slide; the rewind lands on the same spot to the pixel (101000 → 34760, two decks of 33120); wheel across the loop, ← / →, the Go to links, on desktop; the bleeding picture is exactly the window at 1440×900, 1366×650, 820×1180, 375×553 in 3 engines; reload keeps its place; no page errors, broken pictures or sideways overflow. text:audit on `/collect` (one loop), 3 engines: no sliver, nothing cut; its 24 findings (`mask box 0.0x0.0`: Dict, /, Ngan, Nguyen) are the hidden page-transition crumb, reported on `/works` too: the audit should skip it. layout:probe on `/collect`: 0 jumps. Not run: map:shots (the /map pictures of Collect are of the old design), the other pages' audits (their code is unchanged).
- Effect: + the archive reads as a magazine with no end; every slide closes on a picture. − a project needs four good pictures now; seven projects still show random samples; − Chú thích is a placeholder, Link live is empty so Available now is hidden.
## 2026-12-22 · Cursor: no more snapping when it changes shape (H5)
- Changed: the lens round a button's word or a project's name now moves on springs instead of timed runs: it grows out of the head itself, slides from one button to the next in one flow (it no longer shrinks into the pointer in the gap between them: 140 ms grace), and when the pointer leaves and comes back half-way it turns round without stopping. It disappears only once it is exactly the head again, so the trail takes over seamlessly. Tokens: `motion.cursor.morphIn` / `morphOut` now mean the spring's settle time (650 / 550 ms), new `wrapGrace` 140 ms; `motion.ease.morph` removed. Spec in STANDARDS › Cursor.
- Commits: see this push.
- Checked (groups H: H3, H4, H5; F: F5, F6, F7): per-frame log of the lens in Chromium, Firefox and WebKit over ARCHIVE → WORKS → away → back → away: the lens appears at 46 × 46 (the head with its torn edge) and disappears at 46 × 46; ARCHIVE → WORKS goes 117 → 109 px wide with no dip; filmed at 25 fps and looked at frame by frame (enter: the trail's drop becomes the lens; switch: one slide; leave: falls with the pointer and shrinks). Stills in Firefox (VIEW, CONTACT), WebKit (GRADUATION PROJECT 820 × 1180), Chromium phone board (FIGMA): lens round the word, word centred. Works page name lens opens and closes. Reduced motion: lens at once. Type check and build clean, no page errors. The full 6-size sweep was not rerun (only the cursor changed).
- Effect: + the cursor stays one liquid shape through every change, in step with the page transition. − sliding off a button, the lens waits 0.14 s before it starts drawing back.

## 2026-12-22 · Cursor: soft, unhurried change of shape (H4)
- Changed: over a button, a name or leaving them, the cursor no longer snaps: the lens grows out of the head itself and spreads to the word in 0.65 s, eased gently at both ends on how much it covers (like the page transition's pink); moving to the next button it flows straight across; leaving, it draws back into the head in 0.55 s while the trail grows back under it. New tokens `motion.cursor.morphIn`, `morphOut`, `motion.ease.morph`. Spec in STANDARDS › Cursor.
- Commits: see this push.
- Checked (groups H, F: F5, F6): filmed at 25 fps in Chromium over ARCHIVE → WORKS → away: about 16 frames of steady spreading, no frame jumps; stills in Firefox (VIEW, CONTACT, 1440 × 900), WebKit (GRADUATION PROJECT, 820 × 1180) and Chromium phone board (FIGMA, 390 × 664): lens round the word, white word centred; Works page name lens opens round "Mooni Mobile Application" and closes after leaving; reduced motion: lens there at once, gone after a scroll; type check and build clean, no page errors. The full 6-size sweep was not rerun (only the cursor changed).
- Effect: + the cursor reads as liquid, in step with the page transition. − the lens takes about half a second to be fully round a word, so a quick pass over a button shows it only half open.
## 2026-12-22 · Detail: pictures 80 px apart, PREV. / NEXT at the bottom of the screen
- Changed: on a project's page the pictures are 80 px apart (were 8); 40 on the phone, in proportion to its narrower pictures. PREV. and NEXT hang from the window's bottom, 37 px above it at any window height; before, they were placed on the 800 px board and floated above the bottom of a taller window. On the phone they stay at the end of the page, under the last picture.
- Commits: see this push.
- Checked (group J): measured in Chromium, Firefox and WebKit at 1440 × 800 / 900 / 1080, 1920 × 1080, 1366 × 650, 1280 × 560, 1024 × 1366 and the phone 390 × 664, at the top and at the end of the page: gap 80 (phone 40) board px, the thumbnails 37 board px above the window's bottom, the last picture 48; no page errors, no sideways overflow.
- Effect: + each picture reads on its own; + PREV. / NEXT are in the screen's corners on any screen. − a page with the same pictures is longer to scroll (216 px with four).

## 2026-12-22 · Pressing a project: its name leaves by its masks (F7)
- Changed: pressing a poster on the Works page, the project's name on the cursor used to vanish with the cursor (html.leaving). Now each line is set again in white over the flooding pink, at the same place and in the same mask, and pushed up out of it (pressOut 450 ms, ease.leave, 45 ms apart), as the pressed button's word is.
- Commits: see this push.
- Checked (group F: F5, F6, F7): at the press the copies sit on the original lines to 0.1 px (Chromium, Firefox, WebKit); per frame both lines go up to −43 px, line 2 after line 1; the page opens the project's page; poster straight onto HOME still 0 frames with a name over the word; smoke both pages 0 errors.
- Effect: + the name leaves the way every text does, also when you press. − none seen.
## 2026-12-22 · Detail: the pictures scroll over the headline (Figma 72:1293)
- Changed: on a project's page (desktop) the pictures now pass over Works Details and the Go to row and leave by the window's top edge, instead of being cut at the top of the project's name. Everything else stands still as before. The phone is unchanged: its whole page scrolls, nothing stands still for the pictures to cross.
- Commits: see this push.
- Checked (group J): by the mouse wheel in Chromium, Firefox and WebKit at 1440 × 800 and 1366 × 650: scrolled 492 px the first picture's top is at −213, the frame's own number, and the pictures are over the headline and the Go to row; the headline has not moved; NEXT can be pressed throughout; the last picture still ends 48 px above the bottom (752 of 800); HOME can be pressed at the top of the page; no page errors, no sideways overflow
- Effect: + the pictures get the window's full height while reading. − scrolled, HOME / COLLECT / WORKS are under the pictures, as the frame draws it; they are back at the top of the page.

## 2026-12-22 · The name on the cursor leaves like all text (F6)
- Changed: the project's name on the cursor (Works page) now leaves line by line, each line up behind its own top edge (160 ms, ease.settle, 45 ms apart), with the lens held open until the last line is out; before, the lens closed at once and cut the name off, and both lines shared one clip. A name changing under a still pointer leaves up and the new one rises from below 340 ms later; an unfinished line goes back down.
- Commits: see this push.
- Checked (group F, F5 and F6): per-frame log in Chromium, Firefox, WebKit: lens 229 px wide until both lines reach their top edge (−20.5 / −25.5 px), then closes; replacement: old up, new rising after the gap, unfinished line sent down; poster straight onto HOME: 0 frames with a name over the button's word; scroll-to-top cursor still works; smoke both pages 0 errors.
- Effect: + the cursor's name now leaves the way every other text does. − leaving the poster, the pink lens stays about 0.2 s longer before it closes.

## 2026-12-22 · Projects from Figma, a project's name on the pink, Detail updated, sample pictures
- Changed: Works › Projects follows Figma 70:594: Corelia → Corelia Website Revamp, Phe La → Phe La Website Redesign, OneApp → OneApp Web3 Application, UpYouth → UpYouth Website Revamp; added Vietnam Dental Care and Travel, HaAnHuy’ Birthday Landing Page, Corelia Academy Application at the end (9 projects; the frame's three repeats left out, its "Wesbite" read as Website). New CMS field Dòng 2 của tên (`items.tail`): where the name goes down a line. Going into a project's page, the pink now shows its name the Figma way: first line Moraic, second line Swear, DICT / NGAN NGUYEN in the indent (BUGS J1); other pages keep their name in Swear. Detail per the updated 39:69: DICT / NGAN NGUYEN, the Go to row (HOME grey, COLLECT, WORKS), skills on the left, (01) lower; the name on the right breaks at Dòng 2; phone in step. Sample pictures for testing the scroll: four random 16:9 photos (picsum.photos, Unsplash licence) on every project's Ảnh chi tiết (Mooni's two keep their cover first), and the three new projects' thumbnails are samples too.
- Commits: see this push.
- Checked (groups J, F, H): the pink against Figma 70:594 at 1440 × 800 (Chromium): lines at 76/263 and 341/394, credit at 475; long names (Vietnam Dental Care and Travel, HaAnHuy’ Birthday Landing Page) at 1366 × 650 WebKit and 390 × 664 phone, inside the screen; arriving page keeps the same scale (a first build measured the head's stand-in too and drew it at 0.82: fixed); Firefox (no cap trim) whole; COLLECT from a project still shows Collect in Swear. Detail at 1440 × 800 against 39:69. Sweep 6 sizes × 3 engines × /, /works, /collect, three project pages: no errors, no overflow, no broken pictures. Projects table (local): nine rows, Dòng 2 của tên shows with its value. map:shots: Detail found on both boards.
- Effect: + the transition into a project reads as its name, not a generic word; nine projects with pages to test the scroll on. − the sample photos and three sample thumbnails must be replaced in the CMS; the copy is still placeholders; new projects sit at the end of the list (drag in the Projects table to reorder).

## 2026-12-22 · Collect: Archived and the first crumb leave with the scroll; no more sliver of a line before it comes up
- Changed: on the Collect page, Archived and the first project's DICT / SKILL ACQUIRED and skills now go up behind their masks as the reader starts to scroll, run by the scroll itself (first 360 design px of the strip; phone 200), word pieces in reading order with the house leave ease; scrolling back brings them down again. Their masks close on the word's own ink at the top, so Archived on the phone never shows over (collect). (collect) stays. New tokens `motion.collect.leave`, `phoneLeave`, `leaveStagger`; `lib/scrubLeave.ts`.
- Changed (whole site): a split line or word waiting to come up is parked far enough below its mask that none of its letters show (`clearOf` in `lib/maskup.ts`, used by every entrance: home, Works, Detail, Collect, ExtraPoster). Before, the tops of the letters showed as thin dashes for as long as the line waited (owner's screenshot, BUGS C4).
- Commits: see this push.
- Checked (groups C, K, J, H): a new check, `__linePeek` (in text:audit as `linepeek`), finds 30 slivers on the live site (/works/01 and /collect, Chromium) and 0 on this build in Chromium, Firefox and WebKit on /, /works, /works/01 and /collect, both boards, through the entrance and a scroll to the bottom. Collect: stills at 0, 60, 140, 220, 400, 1500 px and back to 0 (Chromium, Firefox desktop; WebKit phone): the pieces leave in order and come back; at 0 the page is pixel-identical to the page with no masks (reduced motion). Reduced motion: they are hidden at once once scrolled, there at the top. text:audit 0 findings and layout:probe 0 jumps, both now reading /works/01 as well; there the probe found Details moving 1 px in WebKit when its mask came down (the screen-reader text inside the headline was read as a line), fixed in `lib/keepPlace.ts` after the text:audit run, which was not repeated. Collect sweep, 6 sizes, Chromium and WebKit: no page errors, no sideways overflow, reload keeps its place; the only hidden type is the five pieces meant to be, with reduced motion.
- Effect: + the first screen clears as the strip starts to run, and the reader controls it; + every entrance on the site starts clean. − a line now waits a few px further down, so it takes a hair longer to show its first pixel (same duration).

## 2026-12-22 · Text leaves the same way everywhere (audit)
- Changed: audited every place text disappears. Services' intro (headline, (such as), bio) sank downward behind its lower edge, the only text on the site that left downward; it now goes up behind its top edge by `liftOf` on `ease.leave`, and the waiting service titles leave up with it, then rise from below with their cluster. The cursor's name leaves on `ease.settle` (it was on `ease.leave`, against the rule). Everything else already matched: Works › Projects' row, the pressed button's word, the page transition's name, the preloader's count, the cursor's name.
- Commits: see this push.
- Checked (groups C, E): Services filmed desktop and phone (intro cut at its top edge going up); exited pieces show no ink inside their masks, 3 engines × 2 boards; text:audit 0 findings; layout probe 0 jumps at unmask.
- Effect: + one rule for every exit: up behind the top edge. − scrolled back, Services' intro now comes back down from above (the scroll running it back), not up from below.

## 2026-12-22 · CMS: Works projects in a Framer-style table with a push panel
- Changed: Works' projects are edited at `/keystatic/projects`: a Framer-like collection view (sidebar with counts, toolbar add/sort/filter/search, a table with thumbnail, year, type, categories, role, picture count and status) and, on clicking a row, a panel pushed in from the right beside the table with every field of the project and its own Lưu. Drag to reorder and tick-to-delete save at once. Keystatic's Works form redirects there (`?classic=1` keeps it). Picture checks now use each field's own rules (Thumbnail, Ảnh Collect, Ảnh chi tiết differ); the CMS notices move left of the panel so they never cover Lưu (found in testing). `slugOf` moved to `lib/slug.ts` so the admin no longer loads the site's content.
- Commits: see this push.
- Checked: local mode, Chromium: table 6 rows; panel pushes the table (no overlay); edit + Lưu writes the file; a new thumbnail lands at items/<n>/image.webp; drag reorder moves each project's pictures with it (hashes compared); add with empty required fields is refused with the fields outlined, then added with thumbnail and two gallery pictures; switching with unsaved edits asks; search/filter/sort; a works.json changed behind the page is refused (409), the panel keeps its edits and the second Lưu saves without losing the other change (3/3 runs); delete removes the project and its pictures; Keystatic's Works form redirects and `?classic=1` shows it with the pictures loading. Production build: signed out shows Đăng nhập in Chromium, Firefox, WebKit, no page errors; `/api/cms/works` is 404; `/works/<slug>` builds (groups F, J). With GitHub mocked: a reorder is one commit (works.json + moved pictures, expectedHeadOid = head), the deploy notice and content warnings show. Not checked with the owner's real GitHub sign-in.
- Effect: + project details are edited in one place, in the layout the owner asked for, with the row list always in view. − a second editor for Works to maintain beside Keystatic's; reorder re-uploads the moved pictures in its commit.

## 2026-12-22 · ExtraPoster: no blank flash before Skills; posters fly in place when the scroll stops
- Changed: the screen no longer goes white for about a second just before Skills comes up (bug I4: the hold's scroll lock had hidden the page's overflow, which made the page clip itself; the lock now only stops the wheel, touch and scroll keys). Once the reader stops scrolling, the posters on screen go on flying where they are, the Works way (tip, bank, turn, wind curl, lift, the paper flapping), on a slow swinging wind (`motion.flight.idle`; I5); scrolling again hands back to the scroll. This replaces the end-of-run flutter and the no-float rule (STANDARDS › ExtraPoster).
- Commits: see this push.
- Checked (group I, all entries; group B handoff unchanged): videos of a fast scroll through the hold, 1440×900 wheel and 390×664 touch swipes: no blank frame (lowest ink per frame never under 3% of the median); held at the hold's end until Skills is up, then released. Two stills 0.7 s apart with the page still: the posters moved (desktop 97k px, phone 7k px changed). Reload mid-hold and below the section, 3 engines × 2 boards × motion on/off: lands on the same scroll, Intro and Skills shown, no lock left on, no page errors. text:audit 0 findings.
- Effect: + no flash; + the posters never freeze, the section reads alive when the reader pauses. − the motion in place is a new constant movement on screen; its strength and pace are `idle.amount`, `idle.sway`, `idle.flap` in tokens (not on the panel yet).

## 2026-12-22 · "Appear / disappear" of text means the house motion
- Changed: `docs/STANDARDS.md` › Text in and out writes down, with the tokens, what the owner means when a text should appear or disappear: rise from behind its own mask (display word by word, copy line by line, captions whole, `ease.out`), and leave upward behind its own mask's top edge (`ease.leave`, ~420–450 ms, 70 ms apart; `ease.settle` when it answers the reader at once), never a fade. Any session applies it without asking.
- Commits: see this push.
- Checked: every number is read from `design/tokens.json` and the reference code it names (`intro()`, `swap()`, PageTransition, cursor label); no code changed.
- Effect: + the owner can say "cho text này disappear" and get the house motion every time, in every session. − a case the rule does not cover still needs the owner's word, written here when given.

## 2026-12-22 · ExtraPoster stays held until its copy is all up
- Changed: on the way down, if the reader reaches the end of ExtraPoster's hold while Intro or Skills is still coming up, the page waits there, the layer in place, until every line and rule is up, then scrolls on. With smooth scroll the page eases into that stop instead of overshooting and being pulled back. Only once per load (the copy plays once); scrolling back up is not held. Rule in STANDARDS › ExtraPoster.
- Commits: 6de5a17 and this push.
- Checked: 1440×900 Chromium, fast wheel (250 px a notch): scroll eases 1921 → 1957 against a hold end of 1959, held until the last row's rule is drawn, then goes on; slow wheel (90 px): never held. 390×664 touch (CDP swipes): held at 1896 until the last rule is drawn. Firefox/WebKit sweep 6 sizes: no page errors.
- Effect: + the copy is always seen whole before the section goes. − a fast scroller feels the page pause for up to the length of the Skills reveal (about half a second to a second; capped at 4 s).

## 2026-12-22 · ARCHIVE opens the Collect page
- Changed: every ARCHIVE button (home page Hero › Nav, phone ARCHIVES, and the Works page's Go to row on both boards) now opens `/collect` with the page transition (the pink comes up with Archive on it). Before, it jumped to the Works section on the home page. Rule changed in STANDARDS › Section map (owner: *trang archive đó chính là collect*).
- Commits: see this push.
- Checked (groups H, F, K): from `/` and `/works`, 1440×900 and 390×664 (touch), Chromium/Firefox/WebKit: the button's link is `/collect`, the press lands on `/collect`, the pink draws back, the headline and the first project come up; no page errors.
- Effect: + the archive has its own page and the nav reaches it. − the Works section is now reached only by scrolling the home page (WORKS still opens the Works page).

## 2026-12-22 · The Collect page (10 · Collect), sideways with parallax, from Figma 63:150
- Changed: new page `/collect`. Every project in Works › Projects is a panel the frame's size, laid side by side; scrolling the page down runs them sideways (one pixel across for one down; a trackpad swiped sideways and ← / → work too) while (collect) Archived stands still. A panel at rest is the frame: DICT / SKILL ACQUIRED and the skills, (01), the name, intro, CATEGORY, SCOPE, the portrait picture on the right and the date (12 . 2025) at the bottom. Parallax as in the kenh14 reference: as a panel comes in and goes out, its date lags behind (further back), the crumb and skills a little, the picture runs ahead (nearer) and the photo pans inside its frame; the pictures pass over the headline. Each panel's type comes up by the house masks as it comes in, once per load. The picture opens the project's page, with the name on the cursor. Phone: the same page, each panel wider than the window (copy left, picture right), date at the foot. Two new CMS fields on each project: Tháng (the purple number before the year; empty prints the year alone) and Ảnh Collect (portrait 537:737; empty uses the Thumbnail cut to the frame). Both Mooni projects' Ảnh Collect is the frame's own picture. 10 · Collect in `design/site.yaml`; /map has its pictures. `intro()` takes a `when` (play later); `lib/smoothScroll.ts` has `aimOf` and `nudge`.
- Commits: see this push.
- Checked (groups K, H, C): 1440×800 overlaid on the Figma frame: headline, crumb, (01), name and the date's baseline land on the frame's pixels (the copy differs: the CMS has placeholders). Sweep 6 sizes × 3 engines, motion on and off: no page errors, no sideways overflow, the last panel ends on the window's right edge, reload mid-strip lands on the same scroll and the same strip place, no broken pictures, no hidden type. Steady wheel at 1440×900 in 3 engines: over 3000 px of the name's travel the date travels 2500, the picture 3188, the photo 3097; no layer jerks beyond its own speed (worst frame-to-frame change 19–26 px in WebKit/Firefox, 56–72 in headless Chromium, as the site's other scrolls). text:audit 0 findings and layout:probe 0 jumps, both now reading `/collect` too. map:shots re-run (collect pictures and map.json committed).
- Effect: + the archive reads as a magazine strip, every project with its own date and picture, all from the CMS. − Tháng is empty on every project for now, so each date shows the year alone until it is filled; − the photo is cut 8% each side for its pan; − nothing on the site links to `/collect` yet (ARCHIVE still goes to Works on the home page); − the CMS picture notice still checks a chosen picture against the Thumbnail's rule only (one rule per CMS entry), so a landscape Ảnh Collect is not warned about.

## 2026-12-22 · The Mac's copy back from iCloud
- Changed: nothing in the site. The Mac's `site/` had been moved to the cloud by iCloud (every file, `.git` included); it is now at main again, every file on the Mac, `.git` marked for iCloud to leave alone again, the old `.git` removed. How, in STANDARDS › Engineering notes.
- Commits: see this push.
- Checked: on the Mac, `git log` at main, `git status` empty, all 199 tracked files readable, `git fsck` clean; `.git` carries `com.apple.fileprovider.ignore#P`. Before the reset, the 181 tracked files had the sizes of the Mac's HEAD 2470d53 (no local edits); the three generated files were kept.
- Effect: + sessions can read and change the code on the Mac again. − `node_modules` is not on the Mac; a local `npm run dev` there needs `npm ci` and the mark put back on `node_modules`.

## 2026-12-22 · Smooth scroll on the whole site
- Changed: on a mouse or trackpad the page now eases toward where the wheel asks (Lenis, `motion.smooth.lerp` 0.1, `wheel` 1; owner panel group Cuộn mượt, live). Touch, reduced motion and the CMS preview keep the browser's scroll. Every place the code moved the page itself now goes through `lib/smoothScroll.ts` (the nav's jump, the cursor's glide to the top, the Services fold, the Works page's endless re-centre, the preloader's start at the top), so smooth scroll never pulls the page back against them.
- Checked: wheel 100 px a notch, 1440×900, Chromium/WebKit/Firefox. Scroll acceleration p95 per frame 20–30 px (was 100: one jump a notch); worst frame-to-frame jerk of any text 40–77 px (was 101–200). Through the Services fold the Works section's top moves at most 105 px a frame (was 100) while the scroll number jumps by the run: no visible jump. ARCHIVE from the top now lands with Works at 0–1 px (was 50 / 1 / 61 px: the fold moved the page under the glide). Reload mid-page lands as before in each engine. Cursor glide to the top runs. Works page: same project after a long scroll, re-centred 0.4–0.8 s later (the glide settles first). Preloader: ends at 3.97–4.41 s (before: 3.98–4.39 s), the page does not move under it, the wheel works the moment it ends. Initial JS +0.6 kB gz (Lenis is fetched after the load event). Sweep: 6 sizes × 3 engines, `/` and `/works`, round trip to the Footer and back: no page errors, no sideways overflow, gap under the Footer 0, no broken pictures; iPhone 13 (touch): Lenis off. Bug groups re-checked: A (timing and scroll hold, not filmed: the preloader's own code is unchanged), B, E, F, H, I, C (text:audit).
- Effect: + scrolling reads as one continuous glide on desktop, and the nav's jump to Works is now exact. − the page settles about half a second after the last wheel notch, so things waiting for the scroll to rest (the Works page re-centre, Works › Projects' row change) come that much later; on the Works page the rail's springs now follow an already eased scroll. Both are tunable on the panel (Độ mượt).

## 2026-12-22 · A project's page (09 · Detail), from Figma Project Detail 39:69
- Changed: every project in Works › Projects has its own page, `/works/<name>` (also `/works/01`, `/works/02`… by its number). Desktop, one section: Works Details and the number 01 / 06 top right (project / total, counted from the list), DICT / SKILL ACQUIRED with the project's skills, (01), the name, intro, CATEGORY and SCOPE on the right; the 16:9 pictures run down the middle and are the only thing that moves when the page scrolls, going out of sight at the top of the name; PREV. and NEXT with the neighbours' thumbnails bottom left and right (the list is a ring). A short window scales the whole board down. Phone (no frame): the same page read top to bottom, pictures the board's width, PREV./NEXT under them. VIEW on Works › Projects and the middle poster on the Works page now open the project's page (the CMS's Link VIEW field is gone). New CMS fields on each project: Kỹ năng, Giới thiệu, Thể loại, Vai trò, Ảnh chi tiết (list of 16:9 pictures; empty uses the Thumbnail). Both Mooni projects start with the owner's Mooni Cover (assets/Projects/Mooni) as their picture; the copy fields are placeholders in brackets. New colour tokens `color.heading` (#141414) and `color.faint` (#d2d2d2); the slash is the frame's own vector (`public/figma/detail-slash.svg`). Section 09 · Detail in `design/site.yaml`; /map has its pictures.
- Commits: see this push.
- Checked (groups J, F, H): 1440×800 against the Figma screenshot: same places; with four pictures the column scrolls under the still board, the pictures hide at y 279 and the last ends at 752 (48 px over the bottom); 1366×650: board at 0.857, the last picture ends 39 px over the bottom. Phone 390×664 Chromium and WebKit full page, no sideways overflow. NEXT from 01 lands on Mooni Website with 02 / 06 (Chromium, Firefox, WebKit); PREV. of 01 is UpYouth; the Works page's poster links to its page; reduced motion shows every word at once. Sweep: 6 sizes × 3 engines × /, /works, /works/01, /works/upyouth: no page errors, no sideways overflow, no broken picture. CMS (local mode): the five new fields show on a project, the preview offers Trang chi tiết. `npm run map:shots`: Detail found on both boards, its CMS copy ok.
- Effect: + every project has a case-study page the owner fills from the CMS, and every VIEW goes somewhere. − the copy on all six pages is placeholders until filled; four projects show only their thumbnail until Ảnh chi tiết is filled; the phone layout is Claude's adaptation (no phone frame); renaming a project changes its URL (/works/01… stays).

## 2026-12-22 · A pressed button's word is pushed up out of its mask
- Changed: pressing a text button with the cursor's lens round it (desktop), its word is now set again in white over the pink and pushed up out of its mask, as the phone's tap already did, instead of vanishing with the cursor. On both boards the push now starts slowly and gathers pace over 0.45 s (ease.leave), so it is seen; with the roll's ease it was out in about 0.1 s.
- Commits: see this push.
- Checked (groups H): press HOME on /works, the word's place in its mask read every frame: desktop Chromium 0 → 39% of its height at 254 ms, out by about 330 ms, done 450 ms; WebKit and Firefox the same curve; phone tap (Chromium, WebKit, touch) the same; the page still goes home (about 3.5 s in headless, the flood's own time); no page errors.
- Effect: + the word leaves the way it came, by its mask, on every press. − none seen.

## 2026-12-22 · ExtraPoster on the phone: copy apart, bigger posters
- Changed: on the phone ExtraPoster's held layer fills the window (up to 800): Intro at the top, Skills at the bottom, the posters' band in the middle; the posters are drawn at 0.5 of the desktop (was 0.42) and fly 1.35 times further apart. Skills now comes up once the last poster is clear of the list, never under a sheet.
- Commits: see this push.
- Checked (groups I, H): stills down through the run at 390×664, 375×553 and 390×844 (WebKit): Intro at the top, Skills at the bottom of the window, sheets bigger and spaced; Skills rises with the last poster already on the left; scrolling on, About follows; desktop 1440×900 (Chromium) unchanged; no page errors.
- Effect: + the phone reads like the desktop: copy at the edges, posters in the air between. − the phone's layer depends on the window's height, so the gap between Intro and Skills differs from phone to phone; the Figma Mobile frames are out of date (Figma set aside by the owner).

## 2026-12-22 · Works › Projects on the phone: 4:3 posters
- Changed: the phone reel's slots are 4:3 across (300 × 225, was 300 × 168); the project row under it and everything below move down 57 px.
- Commits: see this push.
- Checked (groups F, H): middle slot measured 1.324 wide-to-tall in Chromium 390×664, WebKit 375×553 and Firefox; held reel with its neighbours and the row (year, kind, title, VIEW) below, no overlap; gap under the Footer 0; no page errors.
- Effect: + the projects show as landscape pictures, more of each screenshot. − the section is 57 px taller on the phone; pictures not made at 4:3 are cropped top and bottom less, left and right more.

## 2026-12-22 · Scroll to top from the end of the page (cursor)
- Changed: at the end of the page, a still pointer over nothing clickable turns in 0.2 s into a slightly bigger pink lens with a white arrow up; moving turns it back; clicking glides the page to the top. New tokens `motion.cursor.topIdle/topIn/topSize/topArrow/topGlide`.
- Commits: see this push.
- Checked (groups G, H): Chromium, Firefox, WebKit at 1440×900: mid-page a still pointer stays the trail; at the end it turns into the arrow lens (74 px with its edge) in about 0.2 s after 80 ms still; a move puts the trail back; over a Footer button the button's own lens, no arrow; a click glides 8456 px to 0 in 2.5–3.2 s with no page error; gap under the Footer 0 after two round trips; smoke test both pages 0 errors.
- Effect: + a reader at the end of the page gets back to the top in one click, without hunting for a button. − desktop only (a finger has no cursor); the MoreWorks card rail still in view at the end counts as clickable, so the arrow does not show over it; the glide passes through the whole page's motion on the way up.
## 2026-12-22 · Contact on the phone: "be a" flush left
- Changed: Contact on the phone: the line "be a" starts at the left margin under "This could" (x 130.78 → 24). The note over GoodBye stays as composed (owner).
- Commits: see this push.
- Checked (groups G, H): 390×664 and 375×553 Chromium/WebKit: both lines start at 24 px, nothing else moved, no page errors.
- Effect: + the headline's first two lines share one left edge. − none.

## 2026-12-22 · About on the phone opened up: "Me" and "just" show
- Changed: About on the phone: the graduation card 23 px lower, "just", "graduated", the bio and the button row 73 px lower; the section 780 → 853 tall, everything below moves down with it.
- Commits: see this push.
- Checked (groups D, H): share of each word's box not under the card, section at the top of the window: Me 80.6%, just 71.3%, graduated 100% (before: 56%, 33%, 69%), Chromium and WebKit 390×664, Firefox the same; 30 px on: 82.6 / 69.8%; gap under the Footer 0; no page errors.
- Effect: + the headline reads as This is Me just graduated, the card still overlapping as composed. − About is 73 px taller on the phone.

## 2026-12-22 · Works page: the posters' flight measured for smoothness
- Changed: `lib/useRail.ts` can report two corners of every sheet every frame to a probe (`window.__railProbe`, off unless a test sets it), so the rail's smoothness can be measured as STANDARDS asks. No change to what is drawn.
- Commits: see this push.
- Checked (group F): Chromium, desktop 1440×900 and phone 390×664, a fling of four wheel turns and a single step, against a build of the commit before the flight: worst corner second difference per 60 fps frame desktop 25.6 vs 23.1 px, phone 30.4 vs 29.8 px (fling), phone one step 1.12 vs 0.80 px; worst travel per frame within the same range. The flight adds no jump; the big numbers are the fling's start, there before.
- Effect: + the flight's smoothness is on record, not assumed. − none.

## 2026-12-22 · H1 checked: a reload at the Services fold keeps the screen where it was
- Changed: nothing in the site. BUGS H1 closed as not a bug, with the evidence.
- Commits: see this push.
- Checked (groups E, H): visit the Footer, come back to the Services fold, reload, compare sections' places on screen before and after at 1440×900 Chromium: identical (Services bottom 734 px, Works top 734 px); the scroll number is larger by the Services run only because the page comes back with the hold in place, as `unfoldInPlace` intends. Reload elsewhere on the page (0.25–0.85 of it, Chromium/WebKit, desktop/phone): the same number and the same screen.
- Effect: + one fewer open bug; the earlier sweep compared scroll numbers, not the screen. − a reader who reloads there and scrolls up goes through the Services run again (as on a first visit), where before the reload it was folded away.

## 2026-12-21 · Works page: the poster's name no longer lingers over the buttons
- Changed: leaving the middle poster on /works, the project's name on the cursor is pushed up out of the lens in 0.16 s; moving straight onto a button (HOME, ARCHIVE…) it is gone at once, so the button's word comes up alone. Before, the name stayed on the closing lens and sat over the button's word.
- Commits: see this push.
- Checked (groups F, H): Chromium, Firefox, WebKit at 1440×900: pointer onto the poster shows the name; straight onto HOME: no name from the first frame (stills at 0, 60, 200 ms show HOME alone in the lens); onto empty space: the name pushed out and cleared within 0.16 s; no page errors.
- Effect: + no more stacked words between the poster and the Go to row. − none seen.

## 2026-12-21 · Works page: the posters come on half a second into the type
- Changed: on /works the poster strip sets off 0.5 s after the type starts rising, not 0.5 s after it has finished. Panel knob renamed Trễ sau chữ.
- Commits: see this push.
- Checked (groups F, H): opened /works and shot at 0.5–2 s: desktop 1440×900 (Chromium) the first sheets are on at 0.8 s while the headings are still rising (before: about 2.1 s); phone 390×664 (WebKit) at 1.0 s; the train still comes in from off screen, no pop-in; no page errors.
- Effect: + the page fills at once, type and posters together. − the strip runs in while the headings are still rising, so the first second is busier.

## 2026-12-21 · Works page: the portrait masks in, Pinky jumps out of a hole
- Changed: on /works (desktop) the portrait is uncovered by an edge travelling down it with the headings, and Pinky no longer pops in: a hole opens under her feet, she peeks out, jumps on a stretch as the hole closes and lands on a squash, the preloader's move, once the page has arrived and her file has drawn.
- Commits: see this push.
- Checked (groups A, F, H): stills every 0.3 s after opening /works at 1440×900 in Chromium, Firefox, WebKit: portrait wiping in at 0.6 s, hole at 0.6 s, peek 0.9–1.2 s, apex 1.5 s, landed by 2.1 s, then the Rive idle; reduced motion: she and the portrait are simply there; no page errors.
- Effect: + the page opens with the same character beat as the home preloader, nothing pops. − Pinky now appears about 0.6 s after the page arrives instead of at once; no spin on the way up (the preloader's drawing spins, the Rive file is flat).

## 2026-12-21 · Works page: the posters fly like sheets of paper
- Changed: the owner said the Works page's posters only hover (F2). Cause: `motion.rail.push.lean` and `push.curl` are 0 (the owner's panel save), so in flight a sheet kept the pose of its place on the rail and slid as a stiff card; only the idle float moved it. Now a moving sheet gets what the air does to paper (`lib/paperFly.ts`, `motion.rail.fly`): the leading edge dips, it banks into its travel and swings round to follow it, the air presses its bow deeper, it flaps (both bows waving, faster with speed, each sheet on its own phase) and lifts off the line; all through a 220 ms lag, levelled with tanh, nothing at rest. Both boards (`lib/useRail.ts`). Seven new knobs on the /works panel, group Lúc bay.
- Commits: see this push.
- Checked (groups F, C, H): stills through one step and a three-step fling on /works at 1440×900 and 390×664 (before/after): sheets now turn, bend and flap through the move and settle into their designed poses; chromium/firefox/webkit at 1440×900, 1536×730, 390×664 on /works and /: no page errors, no sideways overflow, gap under the Footer 0. text:audit 0 findings, layout:probe 0 jumps.
- Effect: + the rail reads as paper in flight, as on Hero and ExtraPoster; + every part of it is on the panel to tune or switch off. − the flight values are my first pass, not tuned by the owner; − push.lean/curl stay 0 (not overridden), so there are now two places that tip a sheet.
## 2026-12-21 · Services (desktop): the 4th card has time to come up and be read
- Changed: on the desktop the Services hold no longer lets go the moment the row stops. The settle that brings the last card up is a little longer (170 → 240 design px of scroll) and is followed by a still read (700) in which nothing moves, so the 4th card's words and picture finish and stand before the page goes on to Works. The hold is 670 px longer (1577 → 2247 at 1440 wide). Phone unchanged.
- Commits: see this push.
- Checked (groups E, H): before the fix, at a steady 800 px/s scroll on 1440×900, the 4th picture was 68% shut when the page moved on and finished opening off the hold. After: Chromium, Firefox, WebKit at 1440×900, 1536×730, 1366×650: at 800 px/s the picture is 97–100% open at release (words up), at 400 px/s it stands fully up for about a second before release. Gap under the Footer 0 after two round trips on 3 desktop sizes and the phone, no sideways overflow, no page errors; text:audit 0 findings. map:shots re-run: no change but timestamps (not committed).
- Effect: + the last service can be read before the page moves on. − one more short stretch of scroll on Services where the board stands still; − a very fast flick (WebKit, 800 px/s) can still leave the last 1–3% of the picture opening as the page moves.
## 2026-12-21 · Phone: a tapped text button's word leaves by its mask
- Changed: on the phone (and on a key press anywhere), pressing a text button that goes to another page (Go to HOME, ARCHIVE, …) no longer makes its word vanish under the pink: the word is set again in white over the pink at its place and pushed up out of its own mask at the red buttons' roll pace (460 ms), as it came up. The pink floods exactly as before; the desktop, where the lens is round the button, is unchanged.
- Commits: see this push.
- Checked (groups H, C): 390×664 and 375×553 with touch in Chromium and WebKit, tapping HOME on /works: the word starts in place, rises over ~450 ms and ends 14 px above its mask's top (frames recorded per animation frame), stills show the white word leaving through the mask edge over the pink; navigation to / happens; desktop click with the lens round HOME makes no tapped word and navigates; no page errors; text:audit 0 findings.
- Effect: + the press reads as the same mask language as the entrance on the phone. − Chromium starts the rise about one tenth of a second after the tap (the flood's first frame takes the thread).

## 2026-12-21 · ExtraPoster ends with a poster and a half left, fluttering
- Changed: ExtraPoster's run no longer empties the line. On the desktop it ends with the last poster standing in full and the one before it half out past the left edge; on the phone the last poster stands left of Skills (the line is short there, so the one before is all but gone). The posters left standing flutter in place (float, sway, curl), stay there as the page goes on down to About, and scrolling back up runs them back from there into the hero. Phone band read from x 320 so the last poster keeps off the list.
- Commits: see this push.
- Checked (groups B, I, H): stills through the run and back at 1440×900 (Chromium, Firefox) and 390×664 (WebKit): end state as above, no poster over Skills, Intro/Skills still play; two shots 1.3 s apart at the end differ only over the posters (Chromium 40 389 px, Firefox 32 678 px, WebKit phone 1 315 px), so they flutter; scrolling up they run back into the hero; no page errors.
- Effect: + the passage ends on posters still in the air, as asked, and the copy has company. − on the phone only one poster is left (a second would sit over the list); the flutter is small there because the sheets are small.

## 2026-12-21 · ExtraPoster's copy comes up slower
- Changed: ExtraPoster › Intro and Skills come up more slowly: captions 0.5 → 0.9 s, the sentence's lines 0.72 → 1.3 s and 0.09 → 0.16 s apart, each Skills row 0.72 → 1.2 s, its rule 0.7 → 1.4 s. Rows stay 0.05 s apart, as the annotation says.
- Commits: see this push.
- Checked (groups C, I): played on desktop 1440×900 and phone 390×664 (Chromium, WebKit): both groups come up and settle, no peek under the masks; no page errors.
- Effect: + the copy reads as it comes up instead of snapping in. − it takes about 1.6 s to settle instead of about 1 s.

## 2026-12-21 · ExtraPoster's posters come on from the first scroll
- Changed: ExtraPoster's run starts as the section comes up into the window, not when it is held in the middle, so the posters are pushed on from the right edge while the hero's are still leaving. Before, the reader scrolled a whole window with nothing moving.
- Commits: see this push.
- Checked (groups B, I): stills every step from the top through ExtraPoster at 1440×900 (Chromium, Firefox) and 390×664 (WebKit): the first ExtraPoster poster comes in at the bottom right while the hero is still on screen, the run carries on through the hold; Intro and Skills still come up at their posters; no page errors.
- Effect: + one continuous chain from the hero into ExtraPoster. − posters now come in over the hero's lower edge again (the 2026-12-18 rule kept them out until the hold).

## 2026-12-21 · Posters come back into the hero on the way up
- Changed: Hero › Posters: while the page is scrolled the deck's travel stands still and only the scroll moves it, so scrolling back up brings the sheets that went out back over the right edge into the hero. Before, they kept drifting by the clock while the reader was below, lapped, were parked, and the hero came back empty.
- Commits: see this push.
- Checked (groups B, H): Chromium, Firefox, WebKit at 1440×900 and WebKit 390×664: scroll down past ExtraPoster and back up, stills every step: the posters run back through ExtraPoster and come back round into the hero; no page errors.
- Effect: + the way back up reads as the film going back, the hero fills again. − while scrolled part-way down the hero, the deck no longer drifts on its own (the paper still flutters).

## 2026-12-20 · ExtraPoster: Intro and Skills per the annotation; phone design in Figma
- Changed: ExtraPoster carries copy on its held layer, from the owner's annotation (Figma Section Extra): Intro (DICT / SKILL ACQUIRED and the Master's sentence) comes up as the 4th poster comes in; Skills (MOST FAVORITE PROJECTS, six numbered rows) once only the last 2 posters are left, rows 0.05 s apart, each rule drawing out to its row's width. Once per page load, then it stays. The section no longer leaves the page once passed: scrolling back up runs the posters back towards the hero while the copy stays. New CMS entry 02 · ExtraPoster (Giới thiệu, Kỹ năng: up to 7). Phone: a 390 × 500 composition, Intro across the top, Skills on the right half, the posters' band between (read from x 280). Figma: Section Extra › Mobile 1 and Mobile 2 (editable Moraic text, component Skill Row / Mobile, the poster layer rendered from the site), with a note. `/map` photographs ExtraPoster at the end of its hold.
- Commits: see this push.
- Checked (groups B, C, H, I): scroll through the hold on desktop 1440×900 and phone 390×664 in Chromium, Firefox and WebKit: Intro then Skills play at their posters, copy kept on the way back up, posters run back, gap under the Footer 0, no page errors. Reload mid-hold plays the copy, reload below the section shows it at rest, reload keeps its place; reduced motion shows it. text:audit 0 findings, layout:probe 0 jumps. Sweep 6 sizes × 3 engines on / and /works: no page errors, no sideways overflow, no broken pictures, gap 0; reload at H/3 lands lower, the Services fold bug H1, also on main (checked on a main build). map:shots: intro and skills read the CMS on both boards.
- Effect: + the passage now says something: who Dict is and the skills, timed to the posters as annotated, on both boards, and the CMS edits it. + the way back up is continuous (no section popping out of the page). − the page is the section's height longer after it has been passed (it used to shorten); − the six rows are the annotation's list without its duplicate Freelance (add a 7th in the CMS if wanted); − H1 (reload at the Services fold) is open.

## 2026-12-20 · Text jerks at the end of its entrance (mask frame narrows)
- Changed: masks no longer move the words they hold. In WebKit (Safari) the Works, MoreWorks and phone About/Works headings rose 8–32 px lower than their place and jumped up when the masks came down; in Firefox the Hero and Gallery bio did 2–5 px. `lib/keepPlace.ts` keeps every masked line where the page will put it. New `npm run layout:probe` (`scripts/layout_probe.py`).
- Commits: b5087a0, and this push (standards, log).
- Checked (group C): layout probe 3 engines × 2 boards × 2 pages: 0 jumps at unmask (was 58 WebKit desktop, 50 WebKit phone, 8 /works, 4 Firefox); text:audit 0 findings; smoke 0 page errors. Jitter probe on the phone: one 9.5 px step of the whole Services text at scroll 1637 in Chromium and WebKit (one frame, the whole section together, so the hold or fold, not the masks); to be checked against the previous commit.
- Effect: + headings and copy land where they rise, no jerk at the end, in Safari too. − a quarter-second re-read runs while a section's masks are up (cheap; stops when they come down); the Services step above still open.

## 2026-12-19 · Text shaking on the iPhone (MoreWorks notes, drifting headlines)
- Changed: MoreWorks' note slots and cards, and the drifting headline lines, move on their own layer (`force3D`, `will-change: transform`, `backface-visibility: hidden`), so iPhone Safari moves their drawn text instead of redrawing it at every small turn or pixel. The notes' row no longer pulls itself sideways while the page is being scrolled. `scripts/text_audit.py` compares the same place in the page after ExtraPoster has left it (its two MoreWorks "drift" findings were the audit measuring two places).
- Commits: see this push.
- Checked (bug groups C and G re-checked): jitter probe on the phone in WebKit 160–180 jumps → 3–5 (the notes' entrance only); text:audit 0 findings (was 6); MoreWorks and Footer on both boards in Chromium and WebKit: no page errors, gap under the Footer 0, notes drawn as before.
- Effect: + the shaking the owner saw on the iPhone should be gone, and the audit is trustworthy again (0 = clean). − confirmed in emulation only; needs the owner's look on the iPhone. Six more compositing layers on the page.

## 2026-12-19 · Bug report; phone type check
- Changed: `docs/BUGS.md` holds every bug the owner has reported in this work, grouped (Preloader, Hero › Posters, Type and fonts, About, Services, Works, MoreWorks and Footer, Page), with status and how each group is re-checked; `CLAUDE.md` makes every task find its group and re-check it before pushing. `scripts/jitter_probe.py` finds text that jumps while scrolling.
- Commits: see this push.
- Checked: the owner's "giật phông" on the phone (C1): iPhone 13 emulated in Chromium and WebKit, fonts loaded by 0.3 s, no swap, root size steady; the jitter probe finds the MoreWorks notes' text jumping in WebKit (G2). Site sweep 6 sizes × 3 engines clean.
- Effect: + no reported bug is lost between sessions, and a fix that breaks an old one is caught. − C1/G2 still open; a real iPhone check is needed to confirm.

## 2026-12-19 · Preloader on the phone
- Changed: the preloader runs on the phone board too, the same run as the desktop's fitted round the phone Hero: Pinky, hole and jump at the phone Pinky's size, (dict) in the phone Hero's style (plum, `mi37`) and handed to it, the loading count in a new `m120` (Cilati 120) at the top right, the two trains of posters narrowed to the phone and diving into the point where the phone's posters start their laps. Every place is in rem on the 390 board. The head script no longer limits it to ≥ 1024.
- Commits: see this push.
- Checked: `next build`; phone 390×664 and 375×553 with `/?preloader`, no page errors, home starts after about 3.6 s; desktop 1440×800 in Chromium, Firefox, WebKit unchanged, no page errors; text:audit 6 findings, the known MoreWorks drift on the 390 board, none new.
- Effect: + phone visitors get the preloader and the posters' entrance, both boards in step. − the count's size and the trains' paths on the phone are Claude's fit (no phone frame in Figma yet).

## 2026-12-19 · Website spec in YAML; CMS preview panel
- Changed: `design/site.yaml` is the website's spec and the only source for sections, blocks and every CMS field (type, label, hint, required, list rules, picture folder and rules); `design/sections.json` is now written from it (gitignored). The CMS (`keystatic.config.ts`) is built from the spec instead of by hand; the CMS notices take picture rules from it; `/map` saves its renames into the YAML (comments kept). `/keystatic` has a preview panel on the right: the site on desktop or phone, the field being edited outlined where it shows, words and pictures changing as you type. Every content field is marked `data-field` on both boards; the site opened in the panel holds still and counts nothing in analytics.
- Checked: the built CMS schema compared field by field with the old hand-written one: identical. A save in local mode changed only the edited value in `content/works.json`. `/map`'s YAML edit round-trips the file byte for byte and changes only the edited lines. Preview tried on Hero (intro, a poster: canvas fallback), Works (a project's Loại typed live, desktop and phone, hidden row brought forward), MoreWorks (a note's title typed live), 00 · Chung (Bio, Zalo), About (photo description). `next build`; the site at the six window sizes in Chromium, Firefox and WebKit, home and /works, no page errors; text:audit: 6 findings, the known MoreWorks drift on the 390 board, none new.
- Effect: + a field is added or changed in one readable file, and the CMS shows the owner where each field lands before saving. − the preview finds fields by their label, which ties it to Keystatic's markup (recheck after a Keystatic upgrade); a field drawn on the poster canvas is only outlined by its block, and its new picture shows on the site after Save.

## 2026-12-19 · Page background F6F6F6
- Changed: `color.bg` is #f6f6f6 (was #f1f1ef), so the page, the manifest's colours and everything reading the token follow; the /lab stage reads the token instead of a copied hex. `color.paper` (#f9f9f8) is unchanged and still a touch lighter than the page.
- Checked: computed background rgb(246, 246, 246) on html and body in Chromium, Firefox and WebKit at 1440×900 and 390×664; no picture in public/ has the old colour baked into its edge.
- Effect: + the page reads cooler and cleaner, as the owner asked. − sheets drawn in `color.paper` now stand out less from the page.

## 2026-12-19 · Portfolio folder, standards and log, site icons
- Changed: the Mac's copy of the repo moved from `~/portd` into the owner's iCloud folder `PORTD PORTFOLIO 2026/site`, beside `assets/` (Brand, Projects, Rive). The rules settled with the owner, until now only in the Claude project doc, are in `docs/STANDARDS.md`; this log started, back-filled from git below. New tab icon and home-screen icon from the owner's files: `app/icon.png`, `app/favicon.ico`, `app/apple-icon.png`, `app/manifest.ts`, name `Dict` under the iPhone icon; the old placeholder `app/icon.svg` is gone.
- Checked: `next build`; on `next start` every page (/, /works, /keystatic, /map) links the icon, favicon, apple-touch-icon and manifest, and each answers 200 with the right type.
- Effect: + one folder holds the code, the assets and the rules; any session reads `CLAUDE.md` → standards → log before work; pinning the site on a phone shows the Pinky icon instead of a page screenshot. − iPhone keeps an icon pinned before this change until it is removed and pinned again; the 180 px source is the largest icon, so Android's splash is soft.

## History before the log (from git, oldest first)

### 2026-12-04

- 1fcc68d Initial commit
- 6201957 Add project config and README
- b1d442f Add app router entry, layout and global styles
- d2ac85d Add scaled stage, desktop composition and mobile layout
- ce921d8 Add site copy
- f235477 Add design assets exported from Figma
- 1130e8f Add Moraic and Swear Display webfonts
- 29f5bac Update Next.js to 15.5.29 for CVE-2025-66478
- bc74020 Drive the page from a section registry

### 2026-12-06

- 0383edc Split sections into files and add the mobile hero
- ee1e866 Add motion tokens, word reveal and poster flight geometry
- 0b75140 Add flying posters, nav tab and a mobile stage
- 0638df3 Add Inter fallback, mobile type scale and layer order
- 7f34731 Add the revised hero mascot
- e394c11 Add GSAP and Inter, document the motion system

### 2026-12-07

- ce85493 Model the poster as a bending sheet, not two fixed shapes
- a2a6bda Drive posters from the sheet model
- fbcb31a Document what the design silhouette actually is
- af5efd2 Separate tunable values from measured ones; add Pinky
- 4d95e92 Add Pinky and make the motion values adjustable
- 27c5afe Put Pinky in both heroes
- 3c01197 Add the lab panel
- 63f3fac Add the /lab route
- a2afa69 Serve the Rive runtime ourselves instead of from a CDN
- a5cdbcb Add the Pinky Rive file
- b048381 Style Pinky and the hole she comes out of
- ad42c31 Add the Rive runtime and generate its wasm on build
- 41140bc Apply the tuned poster flight; draw Pinky's arrival from the SVG
- 10ebab6 Hand-animate Pinky's arrival, then hand over to Rive
- f870531 Add the standalone character asset and unfade its eye
- 59bcc6b Style Pinky's arrival, hole and shadow
- 3612932 Label the two new Pinky sliders
- 6dd9395 Unfade the eye in the unused mascot asset
- 27e5be1 Lay the board out in rem, and let Pinky answer the pointer
- 0483d4a Add the six project thumbnails
- 8ebee86 Turn the sheet landscape and give it a mesh to carry artwork
- 13d02c7 Draw the posters on canvas so the artwork bends with the paper
- 10924ef The poster layer is a canvas now

### 2026-12-10

- ec6ff50 Put a floor under Pinky so she comes up out of the hole
- 7a03ce3 Style the well that hides what is still underground
- 988b0b0 Drop the arrival: Pinky is the Rive file and nothing else
- 2ef1614 The lab has nothing left to tune on Pinky
- fb6dcdb Keep only the numbers that place the artboard
- 06a1d44 Only the Rive canvas is left to style
- 6f502df Delete public/figma/pinky-body.svg
- 18ba3e3 Delete public/figma/mascot-eye.svg
- c898b7b Bring every section live, and hang the scroll score off the markup
- cf5faf8 Mount the score, and let the hero rest once it is off screen
- c24bf16 The scroll score
- c1706d3 The note cards, the parallax layer, and a glide between sections
- 2055a22 Follow the new frame: no mascots, a reel of works, cards on a rail

### 2026-12-11

- 593e765 Pictures and cards above the type, the character above them
- f53dda7 The graduation photo leans towards the pointer
- 928225d Stop the mobile headings asking for a bold the sans does not have
- df222d2 Rebuild the webfonts straight from the OTFs, outlines intact
- b4d1b61 The note rail runs on forever, and the project line reveals behind a mask
- 83c80ff Deal the works thumbnails, the way the storyboard draws it
- 4e2d74b Deal the deck across the hero before the three sheets settle
- 223784a Clip the photo to the frame's outline, not the bitmap's alpha
- 989f269 Give the reveal masks room on every side, and the unit before first paint
- b70ea2f Everything arrives from behind a mask, and the mask leaves afterwards
- 580a5e9 One clock per section: the entrance finishes before the loop begins
- adf92cb Bug pass: the nav's jumps, six dead links, and the mobile hero
- bc7ab00 Stop the reveal shattering the body copy into a narrow column
- 32e124f Add the two files the last two commits left behind
- 205c87d Services: hold the page, run the services past it
- 7f4e0cb Services held still by being fixed, not by being pushed

### 2026-12-12

- 28a4602 The hero's board waits for the hero's type, not for a stopwatch
- 6cabeb1 Works: the thumbnails arrive on the line the board draws
- 219af5f The hero dealt twice; now it deals once
- 3059275 The deck leaves the hero and arrives in Works
- cb74629 A poster is its artwork; the green was a note, not a state
- 032f0e5 Take the hard cuts out of the seams between motions
- 7c98fc0 The hero's shuffle becomes a hand, not six races

### 2026-12-14

- 4c892b5 The mobile board, all seven sections of it
- a92186c The mobile board joins the score, and the footer stops colliding
- 732067b Take the entrances off the pictures and give the copy its lines back
- 0e5646a Works holds the page while its reel runs, and Services reads its storyboard

### 2026-12-15

- ac530ab The held sections sit in the middle, Works opens from one project, labels roll
- 29469ba The mobile board carries the work: six projects, three services, a rail
- 006d4fe The phone runs the desktop's motion: posters in the hero, a held services track, the reel
- ee88cbb Held sections stick in CSS, fit every screen, and the page is full height in the markup
- 68c8b38 Posters closer and on top, the phone photo whole, services in order, a calmer reel
- 3133480 Design tokens: one file for every design decision, in the DTCG 2025.10 format
- 8fdc714 Take the Showcase section off the phone board
- 7fd0db0 Services remembers it has been seen, posters move in pushes, the pink trail cursor
- fe6e5e5 Count Services as left once its frame is out of sight, not its whole box
- b685723 Start every Services visit from the headline, from either side
- 8cf66dd A sideways phone fits, captions stop shrinking, old Safari still holds
- 4552a79 Cursor wraps buttons in a pink torn-edge lens with the word in white
- 82786af Services: straight past on the way back up, and nothing hides on a scroll back
- e71d962 Services: every visit starts over, clusters come in again from nothing
- 40ea2f7 Services rewinds to the start instead of cutting to it
- a3626fa Cursor lens wraps every red label, wider room round each
- 2a06e9e Services leaves by running its row home sideways to the headline
- bba2bf9 CMS: copy and pictures are edited at /keystatic
- 089ece3 Services resets only once the reader is truly in the next section
- 82272da Hero posters come out of depth instead of rising under the hero's bottom edge
- a02dea1 CMS setup actually runs: let Keystatic's own setup through in development
- dbde4a1 Revert "Hero posters come out of depth instead of rising under the hero's bottom edge"
- 2bb54f5 Hero posters rise from under the screen's edge, not the hero's
- 33db0b4 cms:setup copies the four variables without Keystatic's trailing comment
- e478147 CMS 503 names what the deployment is missing
- 23df0f2 Cursor lens fits the word, not the label's box
- d4661d0 CMS: the poster list says four sheets fly at once
- c5f0ad6 Analytics: Vercel Web Analytics, and every button click counted by its words
- 1281634 Update content/services
- 53ee5e7 Update content/services
- 6b76c8d Content survives an empty optional field from the CMS

### 2026-12-16

- 9fd5631 Update content/services
- cb890d2 CMS notices: say what each action did, in Vietnamese
- bd1b6ca Saving shows each step to the website, in the CMS and on the site
- 742ba24 Update content/services
- 17ac0c3 Update content/services
- 9a0b0d3 Update content/services
- e1a42d5 CMS: a successful save no longer reports "Chưa lưu được · HTTP 200"
- 47e2731 Update content/services
- c0a14e5 One section map names every part of the page
- 7532bce /map: the section map as a canvas
- cb91fc0 /map: rename and edit in place, saved to GitHub
- 4b5d342 Map: 2 renames
- 1b9c4e7 Captions hang from the text's cap line; remove MoreWorks › Bio
- 37b21ed Works › Projects: change project by mask reveal
- c8ee19b Works page: the hero's poster deck as a picker at /works
- 6be6525 Works › Projects: the row changes only when the reel lands
- 92a81f6 Page transition: the cursor's lens floods the screen, draws back to a blob
- 02a7acd Works rail: posters fly the drawn axis, not a straight line

### 2026-12-17

- cc0c84b Works rail: the sheet bends along the axis instead of turning
- 984ed00 Page transition: the page's name on the pink, and the blob goes straight to nothing
- c1483f6 Works: endless scroll, a live tuning panel, calmer posters
- 9c13ec0 Fonts: never paint a fallback face and swap it
- 04fa285 Page transition: slower, eased spread; name in at half-flood, out at half-back
- e73a14f Works rail: posters are real bent paper in perspective, drawn with WebGL
- d8155f8 Hero posters: never stay blank
- 2e13e4a Page transition: name holds longer, letters slower, out at 80% back; press drops the button
- a6d191a Works rail: tunable size contrast and falloff
- d07dcd9 Works rail: posters bow two ways, to the owner's reference
- 506d33f Page transition: eased on screen coverage; name in at 50% covered, out at 80%
- b736cf0 Page transition: an owner panel to tune it live and save to tokens
- 632fc10 Works rail: the change of shape runs smooth
- 6f00210 Works rail: sizeContrast, sizeFalloff, perspective, shade, bobY, bobTurn, bobCurl, bobPeriod, pushFrequency, pushDamping, pushLean, pushCurl, desktopStep, phoneStep tuned on /works
- 7b24375 Page transition: expand, shrink, spreadEase, jag, nameAt, nameIn, nameInStagger, nameInEase, travel, nameHold, hold tuned on the site
- ec3b738 Page transition: expand, shrink, spreadEase, jag, nameAt, nameIn, nameInStagger, nameInEase, travel, nameHold, hold tuned on the site
- d13daab Page transition: expand, shrink, spreadEase, jag, nameAt, nameIn, nameInStagger, nameInEase, travel, nameHold, hold tuned on the site
- 8ee2c1f Works rail: pushFrequency, pushDamping tuned on /works
- a2a020e Works rail: pushFrequency, pushDamping tuned on /works
- 72c3e82 Page transition: the name leaves the moment the pink starts to draw back
- c1e27ff Tokens: regenerate after the panel's saves
- e65e0d7 Footer links rise whole; tuning panels for the owner only
- ee0c0d7 Works: smooth paper mesh; the cursor names the middle poster
- 32aec24 Type audit: masks hold their words, parked pieces never peek, drift never sticks
- 4ffb55b Flight: a section between Hero and About where the posters line up on the owner's line
- 1abb7f0 ExtraPoster: one run right to left, from where the hero's last poster left
- 4239705 Hero stops dealing on scroll; ExtraPoster runs only what is left, held until it has
- 08873bf Preloader (desktop): Pinky rises, greets, sinks, jumps out of a hole and lands on the Hero
- fc2ee05 ExtraPoster runs the whole Hero › Posters list and is not replayed on the way up

### 2026-12-18

- ab65580 Preloader: Pinky turns round as she jumps out of the hole; two trains of paper posters fly out with her and gather under the bottom edge as she lands, and the Hero's posters burst out of that point and slow to their pace
- 35a4163 Works rail: a fast scroll runs the strip instead of swapping pictures
- 5f8c68a ExtraPoster leaves the page only once out of sight; no idle float; bigger posters
- 7386ff0 Works rail comes on last: runs in from the top end as a train and slows evenly to rest
- afc89ba Works rail sets off half a second after the headings have risen
- 266e50f ExtraPoster: posters only once the section is held; owner knobs for spacing and size contrast
- 9ea5d09 ExtraPoster follows the scroll exactly and is seen only while held
- 158680c Preloader: opens on the hole from the first paint; she peeks, looks left and right, turns as she jumps (purple streaks); a real loading count top right (masked digit columns, under the posters); (dict) comes up and stays for the Hero; the Hero starts 0.1 s after the count has gone
- 59cd1b1 ExtraPoster comes back once the reader is back on the hero

### 2026-12-19

- e0348e4 No empty screen under the Footer; no hero poster out of nowhere on scroll
- 1599e10 Preloader count: leaves the moment it reads 100, every column moves on every change (650 ms, 80 ms apart); the Hero starts 0.1 s after touchdown; the Hero's posters burst out from under the edge on every arrival, both boards (motion.posters.burst)
