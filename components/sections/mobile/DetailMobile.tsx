"use client";

import { useEffect, useRef } from "react";
import { numberOf, works } from "@/lib/content";
import { prefersReducedMotion } from "@/lib/motion";
import { intro } from "@/lib/reveal";
import { fontsReady } from "@/lib/fonts";
import { r } from "@/lib/px";
import RedButton from "../../RedButton";
import { neighbours } from "../Detail";

/**
 * A project's page on the phone board (09 · Detail). There is no phone frame:
 * this is the desktop's page told top to bottom in the 390 column.
 *
 * A layer held to the window would leave the pictures a sliver of a phone's
 * screen, so here the whole page scrolls: Works Details and the number, the
 * skills, the name with its intro and CATEGORY / SCOPE, then the 16:9
 * pictures the board's full width, and PREV. / NEXT under the last one.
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
      <div className="pdmPager" style={{ alignItems: right ? "flex-end" : "flex-start", gap: r(12) }}>
        <p className="pdTrim" data-reveal="micro">
          <RedButton href={o.href} track={`${right ? "NEXT" : "PREV."} · ${o.title}`} pageName="Details">
            {right ? "next" : "prev."}
          </RedButton>
        </p>
        <a
          className="pdThumb"
          href={o.href}
          data-page-name="Details"
          data-click={`${right ? "NEXT" : "PREV."} · ${o.title}`}
          aria-label={`${right ? "Next" : "Previous"} project: ${o.title}`}
          style={{ width: r(120), height: r(67.5) }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={o.image} alt="" loading="lazy" decoding="async" data-field="works.items.image" data-item={j} />
        </a>
      </div>
    );
  };

  return (
    <section ref={section} id="m-detail" data-section="m-detail" className="pdm" style={{ width: r(390), padding: `${r(24)} ${r(24)} ${r(48)}` }}>
      <div className="pdmHead" style={{ height: r(149) }}>
        <p className="mt m78" data-reveal="display" style={{ left: 0, top: 0 }}>Works</p>
        <h1 className="mt m90" data-reveal="display" style={{ left: 0, top: r(59) }}>
          Details<span className="sr-only">: {w.title}</span>
        </h1>
      </div>

      <div className="pdCount pdmCount" aria-label={`Project ${index + 1} of ${works.length}`} style={{ gap: r(8), marginTop: r(28) }}>
        <p className="pdTrim m90" data-reveal="display" aria-hidden>{numberOf(index)}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma/detail-slash.svg" alt="" aria-hidden data-fig style={{ width: r(18.7), height: r(57) }} />
        <p className="pdTrim m90" data-reveal="display" aria-hidden style={{ color: "var(--color-faint)" }}>{numberOf(works.length - 1)}</p>
      </div>

      <div className="pdmRow" data-block="skills" style={{ marginTop: r(40), gap: r(12) }}>
        <div className="pdCrumb" style={{ position: "static", gap: r(14), width: r(156), flex: "none" }}>
          <p className="pdTrim mcap11" data-reveal="micro">Dict</p>
          <p className="pdTrim mcap11" data-reveal="micro">/</p>
          <p className="pdTrim mcap11" data-reveal="micro">Skill acquired</p>
        </div>
        {w.skills.length > 0 && (
          <p className="pdTrim mcap11 pdUp" data-reveal="body" data-field="works.items.skills" data-item={index} style={{ lineHeight: 0.95 }}>
            {w.skills.map((s, k) => (
              <span key={k}>{k > 0 && <br />}{s}</span>
            ))}
          </p>
        )}
      </div>

      <div className="pdmRow" data-block="info" style={{ marginTop: r(48), gap: r(12) }}>
        <p className="pdTrim mh26" data-reveal="eyebrow" style={{ width: r(78), flex: "none", color: "var(--color-heading)" }}>({numberOf(index)})</p>
        <div className="pdInfo pdmInfo" style={{ gap: r(28), flex: 1, minWidth: 0 }}>
          <div className="pdInfoText" style={{ gap: r(20) }}>
            <h2 className="pdTrim mh26 wrapText" data-reveal="body" data-field="works.items.title" data-item={index}>{w.title}</h2>
            {w.intro && (
              <p className="pdTrim mbody16 wrapText" data-reveal="body" data-field="works.items.intro" data-item={index}>{w.intro}</p>
            )}
          </div>
          <div className="pdmMeta" style={{ gridTemplateColumns: `${r(90)} 1fr`, rowGap: r(20) }}>
            <p className="pdTrim mcap11 pdUp" data-reveal="micro">category</p>
            <p className="pdTrim mcap11 pdUp" data-reveal="body" data-field="works.items.categories" data-item={index} style={{ lineHeight: 1 }}>
              {w.categories.map((c, k) => (
                <span key={k}>{k > 0 && <br />}{c}</span>
              ))}
            </p>
            <p className="pdTrim mcap11 pdUp" data-reveal="micro">scope</p>
            <p className="pdTrim mcap11 pdUp" data-reveal="micro" data-field="works.items.scope" data-item={index}>{w.scope}</p>
          </div>
        </div>
      </div>

      <div className="pdmStrip" data-block="pictures" style={{ marginTop: r(40), gap: r(8) }}>
        {w.gallery.map((src, k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`${src}-${k}`}
            src={src}
            alt={k === 0 ? w.title : ""}
            {...(k < 1 ? { "data-fig": "" } : { loading: "lazy" as const })}
            decoding="async"
            data-field="works.items.gallery.image"
            data-item={index}
          />
        ))}
      </div>

      <div className="pdmRow" data-block="pager" style={{ marginTop: r(40), justifyContent: "space-between" }}>
        {pager("prev")}
        {pager("next")}
      </div>
    </section>
  );
}
