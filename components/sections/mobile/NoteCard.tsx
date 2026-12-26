import { Fragment } from "react";
import { r } from "@/lib/px";
import { bio, email, emailLines, notes, words } from "@/lib/content";

/**
 * One of the notes that lie across the foot of the board.
 *
 * The frame draws them leaning and overlapping, two of them hanging off the
 * edges of the screen, so each is given its own box and its own lean. The
 * contents are the frame's: who it is from, the address, and the note.
 */
export type Note = {
  x: number;
  y: number;
  w: number;
  h: number;
  deg: number;
  tone: string;
  /** where the name, the address and the note sit down the card */
  from: number;
  addr: number;
  body: number;
  /** how wide the note runs before it turns */
  text: number;
};

/**
 * The rail's notes carry the body of the CMS notes, in order (`index`); the
 * footer's card, which has no index, carries the bio.
 */
export default function NoteCard({ note, top, index }: { note: Note; top: number; index?: number }) {
  return (
    <div
      className="mnote"
      data-card
      style={{
        left: r(note.x),
        top: r(note.y - top),
        width: r(note.w),
        height: r(note.h),
        background: note.tone,
        transform: `rotate(${note.deg}deg)`,
      }}
    >
      <p className="mt mcap11 mnoteFrom" data-field={index === undefined ? "contact.card.phoneLabel" : "lively.phoneLabel"} style={{ top: r(note.from) }}>{index === undefined ? words.contact.card.phoneLabel : words.lively.phoneLabel}</p>
      <a className="mt mnoteAddr" href={`mailto:${email}`} aria-label={email} data-field="site.email" style={{ top: r(note.addr) }}>{emailLines.phone.map((line, i) => <Fragment key={i}>{i > 0 && <br />}{line}</Fragment>)}</a>
      <p className="mt mnoteBody wrapText" {...(index === undefined ? { "data-field": "site.bio" } : { "data-field": "lively.items.body", "data-item": index % notes.length })} style={{ top: r(note.body), width: r(note.text) }}>{index === undefined ? bio : notes[index % notes.length].body}</p>
    </div>
  );
}
