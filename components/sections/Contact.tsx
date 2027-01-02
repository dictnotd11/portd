import SoundButton from "@/components/SoundButton";
import { bio, email, emailLines, nav, socials, words, zalo } from "@/lib/content";

import RedButton from "../RedButton";
import Tab from "../Tab";

import { HEIGHTS } from "./meta";
import { r } from "@/lib/px";

const HEIGHT = HEIGHTS.contact;

export default function Contact({ top }: { top: number }) {
  return (
    <section id="contact" data-section="contact" className="sec" style={{ top: r(top), height: r(HEIGHT), left: r(-1), width: r(1441) }}>
      {/* The menu again at the foot of the page (Figma Port 2028 › Update › Home, 112:486). */}
      <p className="t cap12" data-block="nav" style={{ left: r(65), top: r(75.5) }} data-field="site.nav.goTo">{words.site.nav.goTo}</p>
      <SoundButton style={{ left: r(65), top: r(98) }} />
      <nav className="navRow" data-block="nav" style={{ left: r(176), top: r(68), width: r(426) }}>
        {nav.map((n) => <Tab key={n.label} label={n.label} href={n.href} state={n.state} field={n.field} />)}
      </nav>

      <h2 className="t d140" style={{ left: r(65), top: r(202) }} data-field="contact.headline.big1">{words.contact.headline.big1}</h2>
      <p className="t d160" style={{ left: r(315), top: r(321) }} data-field="contact.headline.big2">{words.contact.headline.big2}</p>
      <p className="t d140" style={{ left: r(206), top: r(438) }} data-field="contact.headline.big3">{words.contact.headline.big3}</p>
      <p className="t d60 d60i" style={{ left: r(87), top: r(495) }} data-field="contact.headline.small1">{words.contact.headline.small1}</p>
      <p className="t d160" style={{ left: r(315), top: r(561) }} data-field="contact.headline.big4">{words.contact.headline.big4}</p>
      <p className="t d140" style={{ left: r(677), top: r(558) }} data-field="contact.headline.big5">{words.contact.headline.big5}</p>
      <p className="t d60 d60i" style={{ left: r(1172), top: r(561) }} data-field="contact.headline.small2">{words.contact.headline.small2}</p>

      {/* contact card. It rides a parallax layer of its own, the same way the
          photograph does in About and the note card does on the mobile board:
          the drift is never written on the card itself, which is placed with
          translate(-50%, -50%) and would be dropped half its own height by a
          transform tween landing on top of that. */}
      <span className="depthLayer" data-depth="-0.04">
      <div data-card data-from="right" data-block="card" style={{
        position: "absolute", left: r(999.5175), top: r(380.9065), width: r(474),
        transform: "translate(-50%, -50%) rotate(3.3deg)",
      }}>
        {/* The plane the pointer turns. It is a layer of its own because the
            card itself is placed with translate(-50%, -50%) and a rotation of
            the design's own: a tilt written on top of that would take the
            placement with it and drop the card half its height. */}
        <div data-tilt style={{
          display: "flex", flexDirection: "column", gap: r(24), alignItems: "flex-end",
        }}>
        {/* The word and the address both write to me (owner, 2026-12-26). */}
        <a className="label" href={`mailto:${email}`} style={{ margin: 0 }} data-field="contact.card.title">{words.contact.card.title}</a>
        <div style={{
          width: "100%", background: "var(--color-cream)", color: "var(--color-maroon)", overflow: "hidden",
          display: "flex", gap: r(81), alignItems: "flex-start", padding: `${r(26)} ${r(23)}`,
        }}>
          <p className="cap12" style={{ margin: 0, color: "var(--color-maroon)" }} data-field="contact.card.label">{words.contact.card.label}</p>
          <div style={{ width: r(260), display: "flex", flexDirection: "column", gap: r(32) }}>
            {/* The cursor passes over the address as over bare page: a click is enough (owner, 2026-12-26). */}
            <a href={`mailto:${email}`} data-cursor="plain" data-field="site.email" className="h40" style={{ display: "flex", flexDirection: "column", gap: r(8) }}>
              {emailLines.desk.map((line, i) => <span key={i}>{line}</span>)}
            </a>
            {/* The width is the design's and must be stated: as a flex item
                with no width of its own it collapses to its longest word the
                moment the reveal measures it. */}
            <p className="b16" data-field="site.bio" style={{ margin: 0, width: r(260) }}>{bio}</p>
          </div>
        </div>
        </div>
      </div>
      </span>

      <p className="t cap12" data-block="links" style={{ left: r(65), top: r(711.5) }} data-field="site.nav.goTo">{words.site.nav.goTo}</p>
      <div className="navRow" data-block="links" style={{ left: r(286), top: r(704), width: r(537) }}>
        {socials.map((s, i) => (
          <span key={s.label} data-field="site.socials.label site.socials.href" data-item={i} style={{ flex: "none", width: r(171) }}>
            <RedButton href={s.href} external>{s.label}</RedButton>
          </span>
        ))}
      </div>
      <p className="t cap12" data-block="links" data-field="site.zalo" style={{ left: r(1062), top: r(711.5) }}>{zalo}</p>
    </section>
  );
}
