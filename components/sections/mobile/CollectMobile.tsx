"use client";

import { useRef, type RefObject } from "react";
import { numberOf, partOf, words, works } from "@/lib/content";
import { useColumn } from "@/lib/useColumn";
import type { Strip } from "@/lib/useStrip";
import { tokens } from "@/lib/tokens";
import { ratioOf } from "@/lib/pictures";
import { r } from "@/lib/px";
import { CornerNext } from "../../CornerNext";
import Tab from "../../Tab";
import { ARCHIVE_NAV, DEPTH, Lines, Pic, dateOf, picturesOf, useCollectEntrance } from "../Collect";

/**
 * The panels on the phone board, a phone or a tablet standing up, read from
 * top to bottom (owner, 2026-12-26; Figma Update › Collect › Mobile): the
 * desktop's five panels of a project, their pieces one under the other on the
 * board's own margins (20 at the sides, copy from 90), Ảnh Collect and both full pictures
 * from edge to edge. The date closes the copy (owner, 2026-12-26). Every picture
 * is whole, in its own shape. Each piece is a panel of its own, so it comes in as
 * it is scrolled to.
 */
type Piece = "copy" | "poster" | "one" | "two" | "portrait" | "tall" | "three" | "wide" | "story" | "bleed";
const ALL: Piece[] = ["copy", "poster", "one", "two", "portrait", "tall", "three", "wide", "story", "bleed"];
const PIECES = works.flatMap((w, i) => ALL.filter((k) => k !== "story" || w.story).map((kind) => ({ kind, i })));
const SLIDES = PIECES.map((p) => p.i);
const STARTS = PIECES.flatMap((p, n) => (p.kind === "copy" ? [n] : []));
const FULL = (kind: Piece) => kind === "tall" || kind === "bleed";
const { enterAt, bleedAt } = tokens.motion.collect;
const ENTER_AT = PIECES.map((p) => (FULL(p.kind) ? bleedAt : enterAt));

const HEADING = { color: "var(--color-heading)" } as const;
const D = DEPTH.phone;

/** A picture as wide as its place, in its own shape; `other` is that shape where the build could not read it. */
const Whole = ({ other, ...o }: { other: number } & React.ComponentProps<typeof Pic>) => <Pic {...o} style={{ aspectRatio: ratioOf(o.src, other), ...o.style }} />;

function PiecePanel({ kind, i }: { kind: Piece; i: number }) {
  const w = works[i];
  const pics = picturesOf(w);
  const number = (n: string) => <p className="pdTrim mh26" data-reveal="eyebrow" style={HEADING}>({n})</p>;
  const categories = <p className="pdTrim mcap11 pdUp" data-reveal="body" data-field="works.items.categories" data-item={i} style={{ lineHeight: 1 }}><Lines of={w.categories} /></p>;

  /** A small picture, 160 high, what is said of it beside it, or under it where the picture is wide. */
  const small = (n: number, src: string, field: string, note = "") => (
    <div className="colcRow">
      {number(partOf(i, n))}
      <div className="colcSmall">
        <Whole other={1} i={i} src={src} field={field} sizes="72vw" style={{ width: `min(100%, ${r(160 * ratioOf(src, 1))})` }} />
        <div className="colcNote">
          {note && <p className="pdTrim mbody14 wrapText" data-reveal="body" data-field="works.items.note" data-item={i} style={HEADING}>{note}</p>}
          {categories}
        </div>
      </div>
    </div>
  );

  switch (kind) {
    case "tall":
    case "bleed":
      return <Whole other={16 / 9} i={i} src={pics[kind]} field="works.items.gallery.image" sizes="100vw" />;
    case "copy": {
      const date = dateOf(w);
      return (
        <>
        <div className="colcRow colcTop">
          {number(numberOf(i))}
          <div className="colcCopy">
            <h2 className="pdTrim mh26 wrapText" data-reveal="body" data-field="works.items.title" data-item={i} style={HEADING}>{w.title}</h2>
            {w.intro && <p className="pdTrim mbody14 wrapText" data-reveal="body" data-field="works.items.intro" data-item={i} style={HEADING}>{w.intro}</p>}
            <div className="pdmMeta" style={{ gridTemplateColumns: `${r(80)} 1fr`, rowGap: r(20), marginTop: r(8) }}>
              <p className="pdTrim mcap11 pdUp" data-reveal="micro" data-field="site.captions.category">{words.site.captions.category}</p>
              {categories}
              <p className="pdTrim mcap11 pdUp" data-reveal="micro" data-field="site.captions.scope">{words.site.captions.scope}</p>
              <p className="pdTrim mcap11 pdUp" data-reveal="micro" data-field="works.items.scope" data-item={i}>{w.scope}</p>
            </div>
          </div>
        </div>
        <div className="colcDate" data-field="works.items.month works.items.year" data-item={i}>
          <p className="pdTrim m90" data-reveal="display">{date.lead}</p>
          {date.rest && <p className="pdTrim m90" data-reveal="display" style={{ color: "var(--color-faint)" }}>{date.rest}</p>}
        </div>
        </>
      );
    }
    case "poster":
      return <Whole other={537 / 732} i={i} src={w.poster} first={i === 0} field="works.items.poster works.items.image" px={D.picture} sizes="100vw" />;
    case "one":
      return <div data-px={D.row}>{small(1, pics.one, "works.items.gallery.image", w.note)}</div>;
    case "two":
      return <div data-px={D.row2}>{small(2, pics.two, "works.items.gallery.image")}</div>;
    case "portrait":
      return <Whole other={574 / 732} i={i} src={w.portrait} field="works.items.portrait works.items.gallery.image" px={D.second} sizes="88vw" />;
    case "three":
      return (
        <div className="colcCopy">
          {small(3, pics.three[0], "works.items.gallery.image works.items.portrait")}
          <div className="colcIn"><Whole other={316 / 396} i={i} src={pics.three[1]} field="works.items.gallery.image" sizes="72vw" /></div>
        </div>
      );
    case "story":
      return <p className="mh26 wrapText colcStory" data-px={D.text} data-reveal="body" data-field="works.items.story" data-item={i}>{w.story}</p>;
    case "wide":
      return (
        <div className="colcIn colcCopy">
          {w.live && (
            <a className="colcLive" data-block="live" href={w.live} target="_blank" rel="noreferrer" data-click={`LIVE · ${w.title}`} data-field="works.items.live" data-item={i}>
              <span className="pdTrim mbody16" data-reveal="micro" style={{ display: "block", ...HEADING }} data-field="collect.live.cap">{words.collect.live.cap}</span>
              <span className="pdTrim mcap11 pdUp" data-reveal="micro" style={{ display: "block", marginTop: r(8) }} data-field="collect.live.label">{words.collect.live.label}</span>
            </a>
          )}
          <Whole other={316 / 231} i={i} src={pics.three[2]} field="works.items.gallery.image" px={D.picture} sizes="72vw" />
        </div>
      );
  }
}

/** The Collect page on the phone board (10 · Collect), read down (lib/useColumn.ts). */
export default function CollectMobile() {
  const section = useRef<HTMLElement>(null);
  const column = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const run = useRef<RefObject<Strip | null> | null>(null);
  const { onEnter, onMove, onPress, next } = useCollectEntrance(section, head, tokens.motion.collect.phoneLeave, run, STARTS);
  run.current = useColumn({ section, column, head }, { slides: SLIDES, enterAt: ENTER_AT, onEnter, onMove });

  return (
    <section ref={section} id="m-collect" data-section="m-collect" className="colc">
      <div className="colcStick">
        <CornerNext handle={next} size={tokens.motion.collect.phoneNextSize} spread={tokens.motion.collect.phoneNextSpread} cross={21} x={48} y={48} onPress={onPress} />
      </div>
      <div ref={head} className="colHead">
        <p className="mt mi37" data-reveal="display" data-block="headline" style={{ left: r(20), top: r(24), color: "var(--color-purple)" }} data-field="collect.headline.small1">{words.collect.headline.small1}</p>
        <h1 className="mt m78" data-reveal="display" data-cut="letters" data-block="headline" style={{ left: r(20), top: r(76) }} data-field="collect.headline.big1">{words.collect.headline.big1}</h1>
        <p className="t mcap11 pdUp" data-reveal="micro" data-block="headline" style={{ left: r(20), top: r(158) }} data-field="site.name.nick">{words.site.name.nick}</p>
        <p className="t mcap11" data-reveal="micro" data-block="headline" style={{ left: r(72), top: r(158) }}>/</p>
        <p className="t mcap11 pdUp" data-reveal="micro" data-block="headline" style={{ left: r(90), top: r(158) }} data-field="site.name.first site.name.last">{words.site.name.first}<br />{words.site.name.last}</p>
        <p className="t mcap11" data-reveal="micro" data-block="nav" style={{ left: r(20), top: r(203) }} data-field="site.nav.goTo">{words.site.nav.goTo}</p>
        <nav className="navRow pdmNav mnav" data-block="nav" style={{ position: "absolute", left: r(90), top: r(196), gap: r(24) }}>
          {ARCHIVE_NAV.map((n) => <Tab key={n.label} label={n.label.toUpperCase()} href={n.href} state={n.state} field={n.field} />)}
        </nav>
      </div>
      <div ref={column} className="colcColumn" data-block="panels">
        {PIECES.map((p, n) => (
          <article key={n} className={`colcPanel colcPanel--${p.kind}${FULL(p.kind) ? " colcPanel--full" : ""}`} data-panel={n}><PiecePanel {...p} /></article>
        ))}
      </div>
    </section>
  );
}
