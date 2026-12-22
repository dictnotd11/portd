"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { Picture } from "@/components/Picture";
import { numberOf, works, type Work } from "@/lib/content";
import { prefersReducedMotion } from "@/lib/motion";
import { intro } from "@/lib/reveal";
import { scrubLeave, type LeavePiece } from "@/lib/scrubLeave";
import { fontsReady } from "@/lib/fonts";
import { tokens } from "@/lib/tokens";
import { LOOPS, useStrip } from "@/lib/useStrip";
import { r } from "@/lib/px";
import Tab from "../Tab";
import { goTo } from "@/lib/sitemap";

/** The Go to row of the Collect page: ARCHIVE is the page you are on (lib/sitemap.ts). */
export const ARCHIVE_NAV = goTo("archive");

/** The board as drawn (Figma Port 2028 › Collect, 63:150 and the frames after it): one panel. */
const W = 1440;
const H = 800;

/**
 * How far each piece sits from its place as its panel crosses the window,
 * design px at the window's edge (lib/useStrip.ts): the date furthest back,
 * the copy beside the small pictures a little back, the tall pictures nearer
 * than the page, every picture panning inside its frame.
 */
export const DEPTH = {
  desk: { date: -240, row: -30, row2: -70, picture: 90, second: 60, text: -60, pan: 7 },
  phone: { date: -110, row: -14, row2: -30, picture: 40, second: 28, text: -24, pan: 6 },
} as const;

/**
 * A project is a slide, and a slide always ends on a picture that bleeds to
 * the window's edges (owner, 2026-12-22). Two layouts take turns down the
 * list: `info` then `pair` (Figma 72:1240, 72:1036), or `story` (72:1107).
 */
export type Panel = { kind: "info" | "pair" | "story" | "bleed"; i: number };
export const PANELS: Panel[] = works.flatMap((_, i): Panel[] =>
  i % 2 === 0
    ? [{ kind: "info", i }, { kind: "pair", i }, { kind: "bleed", i }]
    : [{ kind: "story", i }, { kind: "bleed", i }],
);

/** A project's pictures for the strip: the last one bleeds, the ones after the first fill the small frames. */
export function picturesOf(w: Work) {
  const g = w.gallery;
  return { one: g[1 % g.length], two: g[2 % g.length], bleed: g[g.length - 1] };
}

/** A panel's type comes up as its left edge passes this far across the window. */
export const ENTER_AT = 0.8;

/** "12 . 2025": the month in purple, the rest faint; no month, the year alone. */
export function dateOf(w: Work): { lead: string; rest: string } {
  return w.month ? { lead: w.month, rest: `. ${w.year}` } : { lead: w.year, rest: "" };
}

/**
 * The house entrance for a page of panels: the headline on arrival, and each
 * panel's type armed behind its masks at once and played the first time the
 * panel comes in (`onEnter`, called by the strip).
 *
 * And the headline's way out (owner, 2026-12-22): every piece of it goes up
 * behind its own mask as the reader starts to scroll, scrubbed over the first
 * `leave` design px of the strip (lib/scrubLeave.ts), and comes back down
 * when the reader scrolls back to the start. The masks are up only while the
 * page is off its start, so at rest the headline is its own markup and its
 * links roll as anywhere.
 */
export function useCollectEntrance(
  section: RefObject<HTMLElement | null>,
  head: RefObject<HTMLElement | null>,
  leave: number,
) {
  const gates = useRef<(() => void)[]>([]);
  const early = useRef(new Set<number>());
  const along = useRef(0);
  const scrub = useRef<ReturnType<typeof scrubLeave> | null>(null);
  const move = useRef<() => void>(() => {});

  useEffect(() => {
    const el = section.current;
    const top = head.current;
    if (!el || !top || el.offsetParent === null) return;
    const still = prefersReducedMotion();
    let cancelled = false;
    const undo: (() => void)[] = [];

    // Archived first: the first picture runs over its place soonest.
    const pieces = (): LeavePiece[] =>
      [...top.querySelectorAll<HTMLElement>("h1, p, .tab > a")]
        .sort((a, b) => Number(b.matches("h1")) - Number(a.matches("h1")))
        .map((e) => ({ el: e, kind: "lift" }));
    let ready = false;
    const drop = () => {
      scrub.current?.kill();
      scrub.current = null;
    };
    move.current = () => {
      if (!ready) return;
      if (along.current <= 0) return drop();
      scrub.current ??= scrubLeave(pieces(), { stagger: tokens.motion.collect.leaveStagger, still });
      scrub.current.set(along.current / leave);
    };
    const build = () => {
      if (cancelled) return;
      ready = true;
      move.current();
    };
    // A new width: the masks are built again over the new layout.
    let resized = 0;
    const onResize = () => {
      clearTimeout(resized);
      resized = window.setTimeout(() => { drop(); move.current(); }, 200);
    };
    window.addEventListener("resize", onResize);

    if (still) {
      el.setAttribute("data-armed", "");
      build();
    } else {
      fontsReady().then(() => {
        if (cancelled) return;
        undo.push(intro(top, { onDone: build }));
        [...el.querySelectorAll<HTMLElement>("[data-panel]")].forEach((p, i) => {
          const when = new Promise<void>((go) => {
            gates.current[i] = go;
          });
          if (early.current.has(i)) gates.current[i]();
          undo.push(intro(p, { when }));
        });
        el.setAttribute("data-armed", "");
      });
    }
    return () => {
      cancelled = true;
      clearTimeout(resized);
      window.removeEventListener("resize", onResize);
      move.current = () => {};
      drop();
      undo.forEach((u) => u());
      gates.current = [];
    };
  }, [section, head, leave]);

  const onEnter = useCallback((i: number) => {
    early.current.add(i);
    gates.current[i]?.();
  }, []);
  const onMove = useCallback((x: number) => {
    along.current = x;
    move.current();
  }, []);
  return { onEnter, onMove };
}

/**
 * A picture in a frame that opens its project, the project's name on the cursor.
 * `sizes`: how wide the picture is drawn, for the browser to pick its copy by
 * (a frame shows it by cover, so that is more than the frame). Every picture of
 * a project opens the same page: only the `first` is a stop for the Tab key and
 * read out. Off the window they load as the strip nears them (lib/useStrip.ts).
 */
export function Pic({ i, src, field, pan, px, sizes, first, className = "", style }: {
  i: number; src: string; field: string; pan: number; px?: number; sizes: string; first?: boolean; className?: string; style?: React.CSSProperties;
}) {
  const w = works[i];
  return (
    <a
      className={`colPic ${className}`}
      href={w.href}
      data-fig
      data-px={px}
      data-pan={pan}
      data-cursor-label={w.title}
      data-page-name={w.head}
      data-page-tail={w.tail}
      data-click={`VIEW · ${w.title}`}
      aria-label={w.title}
      {...(first ? {} : { tabIndex: -1, "aria-hidden": true })}
      style={style}
    >
      <Picture src={src} sizes={sizes} alt="" loading="lazy" data-field={field} data-item={i} />
    </a>
  );
}

/** One entry per line. */
export const Lines = ({ of }: { of: string[] }) => (
  <>{of.map((c, k) => <span key={k}>{k > 0 && <br />}{c}</span>)}</>
);

/** A picture that bleeds: the window's width and the pan, more in a tall window. */
export const BLEED_SIZES = "max(116vw, 100vh)";
/** Drawn `n` of the 1440 board's px wide. */
const wide = (n: number) => `${((n / W) * 100).toFixed(1)}vw`;

const HEADING = { color: "var(--color-heading)" } as const;

function DeskPanel({ kind, i }: Panel) {
  const w = works[i];
  const pics = picturesOf(w);
  const D = DEPTH.desk;
  if (kind === "bleed") return <Pic i={i} src={pics.bleed} field="works.items.gallery.image" pan={D.pan} sizes={BLEED_SIZES} className="colBleedPic" />;

  if (kind === "info") {
    const date = dateOf(w);
    const scopeTop = 63 + (Math.max(1, w.categories.length) - 3) * 12;
    return (
      <>
        <p className="t h40" data-reveal="eyebrow" style={{ left: r(64), top: r(279), ...HEADING }}>({numberOf(i)})</p>
        <div className="pdInfo" style={{ left: r(287), top: r(279), width: r(316), gap: r(39) }}>
          <div className="pdInfoText" style={{ gap: r(32) }}>
            <h2 className="pdTrim h40 wrapText" data-reveal="body" data-field="works.items.title" data-item={i}>{w.title}</h2>
            {w.intro && <p className="pdTrim b16 wrapText" data-reveal="body" data-field="works.items.intro" data-item={i}>{w.intro}</p>}
          </div>
          <div className="pdMeta" style={{ height: r(scopeTop + 8) }}>
            <p className="t up12" data-reveal="micro" style={{ left: 0, top: 0 }}>category</p>
            <p className="t up12" data-reveal="body" data-field="works.items.categories" data-item={i} style={{ left: r(111), top: 0, lineHeight: 1 }}><Lines of={w.categories} /></p>
            <p className="t up12" data-reveal="micro" style={{ left: 0, top: r(scopeTop) }}>scope</p>
            <p className="t up12" data-reveal="micro" data-field="works.items.scope" data-item={i} style={{ left: r(111), top: r(scopeTop) }}>{w.scope}</p>
          </div>
        </div>
        <Pic i={i} src={w.poster} field="works.items.poster works.items.image" px={D.picture} pan={D.pan} sizes={wide(1170)} first style={{ left: r(839), top: r(34), width: r(537), height: r(732) }} />
        <div className="colDate" data-px={D.date} data-field="works.items.month works.items.year" data-item={i} style={{ left: r(64), bottom: r(34), gap: r(13) }}>
          <p className="pdTrim d160" data-reveal="display">{date.lead}</p>
          {date.rest && <p className="pdTrim d160" data-reveal="display" style={{ color: "var(--color-faint)" }}>{date.rest}</p>}
        </div>
      </>
    );
  }

  if (kind === "pair") {
    const row = (n: number, top: number, src: string, note: string, px: number) => (
      <div className="colRow" data-px={px} style={{ top: r(top), height: r(205) }}>
        <p className="t h40" data-reveal="eyebrow" style={{ left: r(175), top: 0, ...HEADING }}>({numberOf(n)})</p>
        <Pic i={i} src={src} field="works.items.gallery.image" pan={D.pan} sizes={wide(365)} style={{ left: r(285), top: 0, width: r(205), height: r(205) }} />
        {note && <p className="t b16 wrapText" data-reveal="body" data-field="works.items.note" data-item={i} style={{ left: r(507), top: r(1), width: r(205), ...HEADING }}>{note}</p>}
        <p className="t up12" data-reveal="body" data-field="works.items.categories" data-item={i} style={{ left: r(507), bottom: 0, lineHeight: 1 }}><Lines of={w.categories} /></p>
      </div>
    );
    return (
      <>
        {row(0, 33, pics.one, w.note, D.row)}
        {row(1, 325, pics.two, "", D.row2)}
        <Pic i={i} src={w.portrait} field="works.items.portrait works.items.gallery.image" px={D.second} pan={D.pan} sizes={wide(1300)} style={{ left: r(839), top: r(34), width: r(574), height: r(732) }} />
      </>
    );
  }

  return (
    <>
      <h2 className="sr-only">{w.title}</h2>
      <p className="t h40" data-reveal="eyebrow" style={{ left: r(64), top: r(44), ...HEADING }}>({numberOf(i)})</p>
      <Pic i={i} src={w.portrait} field="works.items.portrait works.items.gallery.image" pan={D.pan} sizes={wide(475)} first style={{ left: r(175), top: r(44), width: r(205), height: r(267) }} />
      <p className="t up12" data-reveal="body" data-field="works.items.categories" data-item={i} style={{ left: r(175), bottom: r(800 - 440), lineHeight: 1 }}><Lines of={w.categories} /></p>
      <Pic i={i} src={pics.one} field="works.items.gallery.image" pan={D.pan} sizes={wide(704)} style={{ left: r(396), top: r(44), width: r(316), height: r(396) }} />
      {w.live && (
        <a className="colLive" href={w.live} target="_blank" rel="noreferrer" data-click={`LIVE · ${w.title}`} data-field="works.items.live" data-item={i} style={{ left: r(839), top: r(383) }}>
          <span className="pdTrim b16" data-reveal="micro" style={{ display: "block", ...HEADING }}>Available now</span>
          <span className="pdTrim up12" data-reveal="micro" style={{ display: "block", marginTop: r(8) }}>Live version</span>
        </a>
      )}
      <Pic i={i} src={pics.two} field="works.items.gallery.image" px={D.picture} pan={D.pan} sizes={wide(411)} style={{ left: r(1060), top: r(209), width: r(316), height: r(231) }} />
      {w.intro && (
        <p className="t h40 wrapText" data-px={D.text} data-reveal="body" data-field="works.items.intro" data-item={i} style={{ left: r(617), top: r(533), width: r(759), textIndent: r(218), color: "var(--color-black)" }}>{w.intro}</p>
      )}
    </>
  );
}

/**
 * The Collect page on the desktop board (10 · Collect).
 *
 * Every project in Works › Projects is a slide of panels the frame's size,
 * closed by a picture that bleeds; the ordinary scroll runs them sideways and
 * the last is followed by the first, without end (lib/useStrip.ts). The
 * headline and the Go to row are the page's opening only: they stand over
 * the first panel, leave as the scroll starts and are not there on the next
 * time round (Figma 72:1240).
 *
 * A window too short for 800 scales the board down (`--k`), and the strip
 * then fills the wider design width it leaves; a bleeding picture always
 * fills the window.
 */
export default function Collect() {
  const section = useRef<HTMLElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const { onEnter, onMove } = useCollectEntrance(section, head, tokens.motion.collect.leave);

  useStrip(
    { section, board, strip },
    {
      widths: PANELS.map((p) => (p.kind === "bleed" ? null : W)),
      height: H,
      enterAt: ENTER_AT,
      fit: (u) => Math.max(tokens.motion.hold.smallest, Math.min(1, window.innerHeight / (H * u))),
      onEnter,
      onMove,
    },
  );

  const bleeds = works.length;
  const vars = { "--loops": LOOPS, "--n": PANELS.length - bleeds, "--bleeds": bleeds, "--small": tokens.motion.hold.smallest } as React.CSSProperties;
  return (
    <section ref={section} id="collect" data-section="collect" className="col" style={vars}>
      <div className="colStick">
        <div ref={board} className="colBoard" style={{ height: r(H) }}>
          <div ref={head} className="colHead">
            <p className="t d60 d60i" data-reveal="display" data-block="headline" style={{ left: r(64), top: r(41), color: "var(--color-purple)" }}>(collect)</p>
            <h1 className="t d140" data-reveal="display" data-block="headline" style={{ left: r(287), top: r(41) }}>Archived</h1>
            <p className="t up12" data-reveal="micro" data-block="headline" style={{ left: r(64), top: r(167) }}>Dict</p>
            <p className="t up12" data-reveal="micro" data-block="headline" style={{ left: r(154), top: r(167) }}>/</p>
            <p className="t up12" data-reveal="micro" data-block="headline" style={{ left: r(175), top: r(167) }}>Ngan<br />Nguyen</p>
            <p className="t cap12" data-reveal="micro" data-block="nav" style={{ left: r(285), top: r(170.5) }}>Go to</p>
            <nav className="navRow pdNav" data-block="nav" style={{ left: r(396), top: r(163), gap: r(64) }}>
              {ARCHIVE_NAV.map((n) => <Tab key={n.label} label={n.label} href={n.href} state={n.state} />)}
            </nav>
          </div>

          <div ref={strip} className="colStrip" data-block="panels">
            {PANELS.map((p, n) => (
              <article key={n} className={`colPanel${p.kind === "bleed" ? " colBleed" : ""}`} data-panel={n} style={{ left: `calc(${n} * 90rem)`, width: p.kind === "bleed" ? undefined : r(W) }}>
                <DeskPanel {...p} />
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
