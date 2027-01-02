"use client";

import SoundButton from "@/components/SoundButton";
import { useEffect, useRef } from "react";
import { Picture } from "@/components/Picture";
import { numberOf, words, works } from "@/lib/content";
import { prefersReducedMotion } from "@/lib/motion";
import { intro } from "@/lib/reveal";
import { fontsReady } from "@/lib/fonts";
import { r } from "@/lib/px";
import RedButton from "../../RedButton";
import { DETAIL_NAV, neighbours } from "../Detail";
import Tab from "../../Tab";

/**
 * A project's page on the phone board (09 · Detail; Figma Port 2028 › Update ›
 * Works/detail › Mobile, 120:84).
 *
 * The whole page scrolls: Works Details, DICT / NGAN NGUYEN, the Go to row,
 * the number, (01) beside the name with its intro and CATEGORY / SCOPE, then
 * the 16:9 pictures the board's full width, and PREV. / NEXT under the last
 * one. Everything but the captions' first column hangs from one line, 110.
 * The skills and the neighbours' thumbnails are the desktop's only.
 */
export default function DetailMobile({ index }: { index: number }) {
  const section = useRef<HTMLElement>(null);
  const w = works[index];
  const { prev, next } = neighbours(index);

  useEffect(() => {
    const el = section.current;
    if (!el || prefersReducedMotion() || el.offsetParent === null) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    fontsReady().then(() => {
      if (!cancelled) cleanup = intro(el);
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  const pager = (which: "prev" | "next") => {
    const j = which === "prev" ? prev : next;
    const o = works[j];
    const right = which === "next";
    return (
      <p className="pdTrim" data-reveal="micro">
        <RedButton href={o.href} track={`${right ? "NEXT" : "PREV."} · ${o.title}`} pageName={o.head} pageTail={o.tail} block="buttons" field={right ? "detail.next" : "detail.prev"}>
          {right ? words.detail.next : words.detail.prev}
        </RedButton>
      </p>
    );
  };

  return (
    <section ref={section} id="m-detail" data-section="m-detail" className="pdm" style={{ width: r(390), padding: `${r(24)} ${r(24)} ${r(69)}` }}>
      <div className="pdmHead" style={{ height: r(109) }}>
        <p className="mt m78" data-reveal="display" style={{ left: 0, top: 0 }} data-field="detail.headline.big1">{words.detail.headline.big1}</p>
        <h1 className="mt m90" data-reveal="display" data-field="detail.headline.big2" style={{ left: r(86), top: r(56) }}>
          {words.detail.headline.big2}<span className="sr-only">: {w.title}</span>
        </h1>
      </div>

      <div className="pdmRow" data-block="headline" style={{ marginTop: r(32) }}>
        <p className="pdTrim mcap11 pdUp" data-reveal="micro" style={{ width: r(87), flex: "none" }} data-field="site.name.nick">{words.site.name.nick}</p>
        <p className="pdTrim mcap11 pdUp" data-reveal="micro" style={{ width: r(18), flex: "none" }}>/</p>
        <p className="pdTrim mcap11 pdUp" data-reveal="micro" data-field="site.name.first site.name.last">{words.site.name.first}<br />{words.site.name.last}</p>
      </div>

      <div className="pdmRow pdmNavRow" data-block="nav" style={{ marginTop: r(32.5) }}>
        <p className="pdTrim mcap11" data-reveal="micro" style={{ width: r(89), flex: "none", marginBottom: r(3) }} data-field="site.nav.goTo">{words.site.nav.goTo}</p>
        <SoundButton style={{ left: 0, top: "100%", marginTop: r(8) }} />
        <nav className="pdmNav mnav" style={{ gap: r(32) }}>
          {DETAIL_NAV.map((n) => (
            <Tab key={n.label} label={n.label.toUpperCase()} href={n.href} state={n.state} field={n.field} />
          ))}
        </nav>
      </div>

      <div className="pdCount pdmCount" aria-label={`Project ${index + 1} of ${works.length}`} style={{ gap: r(8), marginTop: r(60.5), marginLeft: r(86) }}>
        <p className="pdTrim m90" data-reveal="display" aria-hidden>{numberOf(index)}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma/detail-slash.svg" alt="" aria-hidden data-fig style={{ width: r(18.7), height: r(57) }} />
        <p className="pdTrim m90" data-reveal="display" aria-hidden style={{ color: "var(--color-faint)" }}>{numberOf(works.length - 1)}</p>
      </div>

      <div className="pdmRow" style={{ marginTop: r(64) }}>
        <p className="pdTrim mh26" data-reveal="eyebrow" data-block="info" style={{ width: r(86), flex: "none", color: "var(--color-heading)" }}>({numberOf(index)})</p>
        <div className="pdInfo pdmInfo" data-block="info" style={{ gap: r(28), width: r(250), flex: "none" }}>
          <div className="pdInfoText" style={{ gap: r(20) }}>
            <h2 className="pdTrim mh26 wrapText" data-reveal="body" data-field="works.items.title works.items.tail" data-item={index}>
              {w.head}
              {w.tail && <>{" "}<br />{w.tail}</>}
            </h2>
            {w.intro && (
              <p className="pdTrim mbody16 wrapText" data-reveal="body" data-field="works.items.intro" data-item={index}>{w.intro}</p>
            )}
          </div>
          <div className="pdmMeta" style={{ gridTemplateColumns: `${r(90)} 1fr`, rowGap: r(20) }}>
            <p className="pdTrim mcap11 pdUp" data-reveal="micro" data-field="site.captions.category">{words.site.captions.category}</p>
            <p className="pdTrim mcap11 pdUp" data-reveal="body" data-field="works.items.categories" data-item={index}>
              {w.categories.map((c, k) => (
                <span key={k}>{k > 0 && <br />}{c}</span>
              ))}
            </p>
            <p className="pdTrim mcap11 pdUp" data-reveal="micro" data-field="site.captions.scope">{words.site.captions.scope}</p>
            <p className="pdTrim mcap11 pdUp wrapText" data-reveal="micro" data-field="works.items.scope" data-item={index}>
              {w.scope.map((c, k) => (
                <span key={k}>{k > 0 && <br />}{c}</span>
              ))}
            </p>
          </div>
        </div>
      </div>

      <div className="pdmStrip" data-block="pictures" style={{ marginTop: r(64), gap: r(24) }}>
        {w.gallery.map((src, k) => (
          <Picture
            key={`${src}-${k}`}
            src={src}
            sizes="min(87.7vw, 456px)"
            alt={k === 0 ? w.title : ""}
            {...(k < 1 ? { "data-fig": "" } : { loading: "lazy" as const })}
            data-field="works.items.gallery.image"
            data-item={index}
          />
        ))}
      </div>

      <div className="pdmRow" data-block="pager" style={{ marginTop: r(65.5), justifyContent: "space-between" }}>
        {pager("prev")}
        {pager("next")}
      </div>
    </section>
  );
}
