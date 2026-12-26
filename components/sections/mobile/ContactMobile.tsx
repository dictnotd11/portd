import { fromContent } from "@/lib/contentNow";
import { socials, words } from "@/lib/content";
import { r } from "@/lib/px";
import RedButton from "@/components/RedButton";
import NoteCard, { type Note } from "./NoteCard";

/** The foot of the board, as drawn for 390. */
const CARD: Note = { x: 100, y: 4851, w: 250, h: 260, deg: 3, tone: "var(--color-cream)", from: 21, addr: 60, body: 139, text: 208 };

/** The headline's first line in the phone's two: This could / be a. */
let FIRST: string[] = fromContent(() => words.contact.headline.big1.split(/\s+/), (x) => (FIRST = x));
let COULD: string = fromContent(() => FIRST.slice(0, Math.ceil(FIRST.length / 2)).join(" "), (x) => (COULD = x));
let BE_A: string = fromContent(() => FIRST.slice(Math.ceil(FIRST.length / 2)).join(" "), (x) => (BE_A = x));

/**
 * GoodBye is Bye here, on the line with "be a" (Figma Port 2028 › Update › Home,
 * 112:825, 2026-12-26). A word with no capital inside it has no short form and
 * stands on a line of its own.
 */
let GOODBYE: string = fromContent(() => words.contact.headline.big2, (x) => (GOODBYE = x));
let BYE: string = fromContent(() => GOODBYE.split(/(?=[A-Z])/).pop() ?? GOODBYE, (x) => (BYE = x));

export default function ContactMobile({ top }: { top: number }) {
  const y = (v: number) => r(v - 4641.91);
  return (
    <section id="m-contact" data-section="m-contact" className="msec" style={{ top: r(top), height: r(800) }}>
      <h2 className="mt m78" style={{ left: r(24), top: y(4705.91) }} data-field="contact.headline.big1">{COULD}</h2>
      <p className="mt m78" style={{ left: r(34.7), top: y(4768.7) }} data-field="contact.headline.big1">{BE_A}</p>
      <p className="mt m90" style={BYE === GOODBYE ? { left: r(72), top: y(4832.9) } : { left: r(181), top: y(4761.7) }} data-field="contact.headline.big2">{BYE}</p>

      <span className="depthLayer" data-depth="-0.04" data-block="card">
        <NoteCard note={CARD} top={4641.91} />
      </span>

      <p className="mt m37i" style={{ left: r(24), top: y(5075.98) }} data-field="contact.headline.small1">{words.contact.headline.small1}</p>
      <p className="mt m78" style={{ left: r(24), top: y(5135.98) }} data-field="contact.headline.big3">{words.contact.headline.big3}</p>
      {/* The swash line's box in the frame is twice the height of its ink —
          all ascender and descender — so the number the frame gives is the top
          of the box, not of the letters. Measured off the render instead. */}
      <p className="mt m90" style={{ left: r(136), top: y(5194) }} data-field="contact.headline.big4">{words.contact.headline.big4}</p>
      <p className="mt m78" style={{ left: r(72), top: y(5256) }} data-field="contact.headline.big5">{words.contact.headline.big5}</p>
      <p className="mt m37i" style={{ left: r(287.33), top: y(5255.6) }} data-field="contact.headline.small2">{words.contact.headline.small2}</p>

      <p className="mt mcap11" data-block="links" style={{ left: r(24), top: y(5369.84) }} data-field="site.nav.goTo">{words.site.nav.goTo}</p>
      <nav className="navRow mnav" data-block="links" style={{ left: r(114.34), top: y(5365.78), width: r(242.74) }}>
        {socials.map((s, i) => (
          <span className="tab" key={s.label} data-field="site.socials.label site.socials.href" data-item={i}>
            <RedButton href={s.href} external className="tabLink">{s.label}</RedButton>
          </span>
        ))}
      </nav>
    </section>
  );
}
