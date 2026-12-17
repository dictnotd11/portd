/**
 * The hero's posters handed on to ExtraPoster.
 *
 * The moment the reader starts to scroll, the hero stops dealing: a sheet
 * that is off the screen then is never brought up again, and none starts a
 * new lap while the page is scrolled (components/Posters.tsx). The ones still
 * on screen carry on round the arc and out past the right edge. This is the
 * list of the pictures they carry, the one nearest the way out first:
 * ExtraPoster starts its run from that one and carries on through the whole
 * of Hero › Posters (lib/useFlight.ts).
 *
 * Until the hero has seen a scroll start (a page reloaded part-way down, or
 * reduced motion) there is no list, and ExtraPoster starts from the first.
 */
let remaining: number[] | null = null;
const listeners = new Set<() => void>();

/** The hero says which pictures are still on screen as the scroll starts. */
export function handOn(pictures: number[]) {
  remaining = pictures;
  listeners.forEach((f) => f());
}

/** The pictures ExtraPoster carries, or null if the hero has not said. */
export const handedOn = () => remaining;

export const onHandOn = (f: () => void) => {
  listeners.add(f);
  return () => { listeners.delete(f); };
};
