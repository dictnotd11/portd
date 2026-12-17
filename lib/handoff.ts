/**
 * The hero's posters handed on to ExtraPoster.
 *
 * The moment the reader starts to scroll, the hero stops dealing: a sheet
 * that is off the screen then is never brought up again, and none starts a
 * new lap while the page is scrolled (components/Posters.tsx). The ones still
 * on screen carry on round the arc and out past the right edge, and those —
 * and only those — come down into ExtraPoster and run its line right to left
 * (lib/useFlight.ts). This is the list: the pictures they carry, the one
 * nearest the way out first.
 *
 * Until the hero has seen a scroll start (a page reloaded part-way down, or
 * reduced motion) there is no list, and ExtraPoster falls back to the deck's
 * opening hand.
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
