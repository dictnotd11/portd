"use client";

import { useRef, type RefObject } from "react";
import { numberOf, words, works } from "@/lib/content";
import { useColumn } from "@/lib/useColumn";
import type { Strip } from "@/lib/useStrip";
import { tokens } from "@/lib/tokens";
import { r } from "@/lib/px";
import { CornerNext } from "../../CornerNext";
import Tab from "../../Tab";
import { ARCHIVE_NAV, DEPTH, Lines, Pic, dateOf, picturesOf, useCollectEntrance, useOpening, type CollectPage } from "../Collect";

/**
 * The panels on the phone board, a phone or a tablet standing up, read from
 * top to bottom (owner, 2026-12-26). There is no phone frame: these are the
 * desktop's two layouts, their pieces one under the other on the board's own
 * margins (20 at the sides, copy from 90), pictures as wide as the window
 * lets them be, and every project ends on the picture that fills the window.
 * Each piece is a panel of its own, so it comes in as it is scrolled to.
 */
type Piece = "copy" | "poster" | "date" | "one" | "two" | "portrait" | "name" | "pictures" | "intro" | "wide" | "bleed";
const INFO: Piece[] = ["copy", "poster", "date", "one", "two", "portrait", "bleed"];
const STORY: Piece[] = ["name", "pictures", "intro", "wide", "bleed"];
const PIECES = works.flatMap((w, i) => (i % 2 === 0 ? INFO : STORY.filter((k) => k !== "intro" || w.intro)).map((kind) => ({ kind, i })));
const SLIDES = PIECES.map((p) => p.i);
const PAGE: CollectPage = { starts: PIECES.flatMap((p, n) => (p.kind === "copy" || p.kind === "name" ? [n] : [])), retold: () => false };
const { enterAt, bleedAt } = tokens.motion.collect;
const ENTER_AT = PIECES.map((p) => (p.kind === "bleed" ? bleedAt : enterAt));

const HEADING = { color: "var(--color-heading)" } as const;
const D = DEPTH.phone;

/** A picture cut to a shape, `ratio` wide by tall; `sizes` is the picture's own width under the crop. */
const Cut = ({ ratio, ...o }: { ratio: string } & Omit<React.ComponentProps<typeof Pic>, "pan">) => <Pic pan={D.pan} {...o} style={{ aspectRatio: ratio, ...o.style }} />;

function PiecePanel({ kind, i }: { kind: Piece; i: number }) {
  const w = works[i];
  const pics = picturesOf(w);
  const number = (n: number) => <p className="pdTrim mh26 colcNo" data-reveal="eyebrow" style={HEADING}>({numberOf(n)})</p>;
  const title = <h2 className="pdTrim mh26 wrapText" data-reveal="body" data-field="works.items.title" data-item={i} style={HEADING}>{w.title}</h2>;
  const categories = <p className="pdTrim mcap11 pdUp" data-reveal="body" data-field="works.items.categories" data-item={i} style={{ lineHeight: 1 }}><Lines of={w.categories} /></p>;

  switch (kind) {
    case "bleed":
      return <Pic i={i} src={pics.bleed} field="works.items.gallery.image" pan={D.pan} sizes="max(100vw, 116vh)" className="colBleedPic" />;
    case "copy":
      return (
        <div className="colcRow colcTop">
          {number(i)}
          <div className="colcCopy">
            {title}
            {w.intro && <p className="pdTrim mbody14 wrapText" data-reveal="body" data-field="works.items.intro" data-item={i} style={HEADING}>{w.intro}</p>}
            <div className="pdmMeta" style={{ gridTemplateColumns: `${r(80)} 1fr`, rowGap: r(20), marginTop: r(8) }}>
              <p className="pdTrim mcap11 pdUp" data-reveal="micro" data-field="site.captions.category">{words.site.captions.category}</p>
              {categories}
              <p className="pdTrim mcap11 pdUp" data-reveal="micro" data-field="site.captions.scope">{words.site.captions.scope}</p>
              <p className="pdTrim mcap11 pdUp" data-reveal="micro" data-field="works.items.scope" data-item={i}>{w.scope}</p>
            </div>
          </div>
        </div>
      );
    case "poster":
      return <Cut ratio="537 / 732" i={i} src={w.poster} first={i === 0} field="works.items.poster works.items.image" sizes="230vw" />;
    case "date": {
      const date = dateOf(w);
      return (
        <div className="colcDate" data-px={D.date} data-field="works.items.month works.items.year" data-item={i}>
          <p className="pdTrim m90" data-reveal="display">{date.lead}</p>
          {date.rest && <p className="pdTrim m90" data-reveal="display" style={{ color: "var(--color-faint)" }}>{date.rest}</p>}
        </div>
      );
    }
    case "one":
    case "two": {
      const first = kind === "one";
      return (
        <div className="colcRow" data-px={first ? D.row : D.row2}>
          {number(first ? 0 : 1)}
          <div className="colcSmall">
            <Cut ratio="1" i={i} src={first ? pics.one : pics.two} field="works.items.gallery.image" sizes="85vw" />
            <div className="colcNote">
              {first && w.note ? <p className="pdTrim mbody14 wrapText" data-reveal="body" data-field="works.items.note" data-item={i} style={HEADING}>{w.note}</p> : <span />}
              {categories}
            </div>
          </div>
        </div>
      );
    }
    case "portrait":
      return <div className="colcIn"><Cut ratio="574 / 732" i={i} src={w.portrait} field="works.items.portrait works.items.gallery.image" sizes="190vw" /></div>;
    case "name":
      return <div className="colcRow colcTop">{number(i)}{title}</div>;
    case "pictures":
      return (
        <div className="colcPair">
          <div className="colcCopy">
            <Cut ratio="205 / 267" i={i} src={w.portrait} field="works.items.portrait works.items.gallery.image" sizes="80vw" />
            {categories}
          </div>
          <Cut ratio="316 / 396" i={i} src={pics.one} field="works.items.gallery.image" sizes="130vw" />
        </div>
      );
    case "intro":
      return <p className="mh26 wrapText colcIntro" data-px={D.text} data-reveal="body" data-field="works.items.intro" data-item={i}>{w.intro}</p>;
    case "wide":
      return (
        <div className="colcIn colcCopy">
          {w.live && (
            <a className="colcLive" data-block="live" href={w.live} target="_blank" rel="noreferrer" data-click={`LIVE · ${w.title}`} data-field="works.items.live" data-item={i}>
              <span className="pdTrim mbody16" data-reveal="micro" style={{ display: "block", ...HEADING }} data-field="collect.live.cap">{words.collect.live.cap}</span>
              <span className="pdTrim mcap11 pdUp" data-reveal="micro" style={{ display: "block", marginTop: r(8) }} data-field="collect.live.label">{words.collect.live.label}</span>
            </a>
          )}
          <Cut ratio="316 / 231" i={i} src={pics.two} field="works.items.gallery.image" sizes="100vw" />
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
  const { onEnter, onMove, onPress, next } = useCollectEntrance(section, head, tokens.motion.collect.phoneLeave, run, useOpening(), PAGE);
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
          <article key={n} className={`colcPanel colcPanel--${p.kind}`} data-panel={n}><PiecePanel {...p} /></article>
        ))}
      </div>
    </section>
  );
}
