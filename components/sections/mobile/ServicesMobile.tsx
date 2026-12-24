import { tokens } from "@/lib/tokens";
import { Picture } from "@/components/Picture";
import { bio, services, words } from "@/lib/content";

import { r } from "@/lib/px";
import { capTopAt } from "@/lib/capline";
import { type TrackGeo, arrival, pitchesOut, run, shotHeight, shotShut, shotZoom } from "@/lib/track";

/**
 * Services, as drawn for 390 — and then the same track the desktop runs.
 *
 * The frame draws the headline, the bio and "Include (3) Focus Areas", and
 * stops. The desktop answers that line by holding the page and running the
 * services past it, and so does the phone now: the frame is the resting
 * state, the headline sinks away behind its own edges as the page is held,
 * and the three columns come in from the right one at a time, each one's
 * title and paragraph rising line by line and its picture uncovered as it
 * arrives. A phone shows one column at a time, with the next one's edge
 * showing at the right so the reader can see there is more.
 *
 * The motion is the desktop's, read from the geometry below; see
 * lib/track.ts and serviceTrack in lib/scroll.ts.
 */
const COL = {
  /** where the first column waits at rest: just off the right edge */
  x0: 414,
  pitch: 300,
  home: 24,
  width: 262,
  /** the title and copy run a little wider than the picture, so a line holds what it did in the frame */
  textWidth: 272,
  eyebrowY: 64,
  cardTop: 96,
  cardGap: 14,
  shotTop: 262,
  shotMax: 300,
  /** the picture's own height at the column's width: 279 x 242 scaled */
  shotRest: 262 * (242 / 279),
  ruleX: -19,
  ruleTop: 96,
  ruleMin: 260,
  ruleMax: 520,
} as const;

export const M_SVC_GEO: TrackGeo = {
  x0: COL.x0,
  pitch: COL.pitch,
  home: COL.home,
  count: services.length,
  visible: 1,
  // A column starts arriving as its edge comes on to the screen and has
  // arrived once most of it is on.
  arrive: [1.2, 0.25],
  shotMax: COL.shotMax,
  shotRest: COL.shotRest,
  shotFall: 0,
  ruleMin: COL.ruleMin,
  ruleMax: COL.ruleMax,
  lead: 280,
  tail: 150,
  // One column at a time: each gets half again as much scroll as the track
  // moves, and stands at home for a third of it so it can be read.
  pace: tokens.motion.services.phonePace,
  dwell: tokens.motion.services.phoneDwell,
  enter: tokens.motion.services.phoneEnter,
};

export const M_SVC_RUN = run(M_SVC_GEO);

/** The section is the frame's own height; the run is room made below it. */
export const M_SERVICES_H = 780;

export default function ServicesMobile({ top }: { top: number }) {
  const y = (v: number) => r(v - 1560);
  return (
    <section
      id="m-services"
      data-section="m-services"
      data-svc={JSON.stringify(M_SVC_GEO)}
      data-run={M_SVC_RUN}
      data-focus="17,620"
      className="msec held"
      style={{ top: r(top), height: r(M_SERVICES_H + M_SVC_RUN) }}
    >
      <div data-stick className="svcStick" style={{ height: r(M_SERVICES_H) }}>
        {/* The frame, which leaves as the page is held. */}
        <h2 className="mt m78" data-exit="1" style={{ left: r(24), top: y(1584) }} data-field="services.phone.big1">{words.services.phone.big1}</h2>
        <p className="mt mcap11 wrapText" data-exit="2" style={{ left: r(24), top: y(1640), width: r(47) }} data-field="services.phone.cap1">{words.services.phone.cap1}</p>
        <p className="mt m90" data-exit="2" style={{ left: r(71.33), top: y(1643) }} data-field="services.headline.big2">{words.services.headline.big2}</p>
        <p className="mt m78" data-exit="3" style={{ left: r(110.23), top: y(1720) }} data-field="services.headline.big3">{words.services.headline.big3}</p>
        <p className="mt m37i" data-exit="0" style={{ left: r(242.73), top: y(1793.8) }} data-field="services.headline.small1">{words.services.headline.small1}</p>

        <p className="mt mcap11" data-exit="4" data-block="bio" style={{ left: r(24), top: capTopAt("phone", 2018.6, 1560, "mbody14", "mcap11") }} data-field="site.captions.currently">{words.site.captions.currently}</p>
        <p className="mt mbody14 wrapText" data-exit="4" data-block="bio" data-field="site.bio" style={{ left: r(24), top: y(2018.6), width: r(342), textIndent: r(120) }}>
          {bio}
        </p>

        <p className="mt mcap11 wrapText" data-exit="4" style={{ left: r(24), top: y(2149.97), width: r(60) }} data-field="services.phone.cap2">{words.services.phone.cap2.replace("{n}", String(services.length))}</p>
        <p className="mt mcap11 wrapText" data-exit="4" data-field="services.phone.note" style={{ left: r(228), top: y(2149.97), width: r(138) }}>
          {words.services.phone.note}
        </p>

        {/* The track. Every column waits off the right edge at rest, so the
            frame is untouched until the page is held. */}
        <div data-track data-block="cards" className="svcTrack">
          <p className="mt mcap11" data-eyebrow style={{ left: r(COL.x0), top: r(COL.eyebrowY) }} data-field="services.eyebrow">{words.services.eyebrow}</p>

          {services.map((s, i) => {
            const u = pitchesOut(M_SVC_GEO, i);
            const fill = arrival(M_SVC_GEO, u);
            const shotH = shotHeight(M_SVC_GEO, u, fill);
            return (
              <div
                key={`${s.title}-${i}`}
                className="svcCol"
                data-col={i}
                data-queue=""
                style={{ left: r(COL.x0 + i * COL.pitch) }}
              >
                {i > 0 && (
                  <span
                    className="svcRule"
                    data-rule
                    aria-hidden
                    style={{ left: r(COL.ruleX), top: r(COL.ruleTop), width: r(1), height: r(COL.ruleMax), transform: "scaleY(0)" }}
                  />
                )}
                <div className="svcCard" style={{ left: 0, top: r(COL.cardTop), width: r(COL.textWidth), gap: r(COL.cardGap) }}>
                  <p className="m24" data-title data-field="services.items.title" data-item={i} style={{ margin: 0, ...(fill ? {} : { clipPath: "inset(0 0 100% 0)" }) }}>
                    {s.title}
                  </p>
                  <div className="svcBody" data-body style={fill ? undefined : { clipPath: "inset(0 0 100% 0)" }}>
                    <p className="mbody14" data-field="services.items.body" data-item={i} style={{ margin: 0 }}>{s.body}</p>
                  </div>
                </div>
                <div
                  className="svcShot"
                  data-shot
                  style={{ left: 0, top: r(COL.shotTop), width: r(COL.width), height: r(COL.shotMax), clipPath: `inset(0 0 ${shotShut(M_SVC_GEO, shotH)}% 0)` }}
                >
                  <span className="svcShotIn" data-shotin style={{ clipPath: "inset(0% 0% 100% 0%)" }}>
                    <Picture
                      src={s.image}
                      sizes="min(88vw, 455px)"
                      alt={s.alt}
                      data-img
                      data-field="services.items.image services.items.alt"
                      data-item={i}
                      style={shotZoom(M_SVC_GEO, shotH) === 1 ? undefined : { transform: `scale(${shotZoom(M_SVC_GEO, shotH)})` }}
                    />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
