"use client";

/**
 * The hero's two motions, in order.
 *
 * The type cannot start until the real faces are in, or its words are
 * measured against the fallback and jump when Moraic lands — so the entrance
 * waits on `document.fonts.ready`, which on a cold load is a few hundred
 * milliseconds and on a warm one is nothing. The board, meanwhile, had been
 * counting from the moment it mounted. Any delay written into it was
 * therefore a delay from a different instant than the one it was measured
 * against, and on a slow load the posters were away before the type had
 * said a word.
 *
 * So the board is not told when to start; it is told what to start after.
 * One signal, raised once the entrance has finished, and anything waiting on
 * it is let go. Raised after the fact, it lets its caller go immediately, so
 * nothing can arrive too late to hear it.
 */
function signal() {
  let raised = false;
  const waiting: (() => void)[] = [];
  return {
    /** It has happened; let anything waiting go. */
    raise() {
      if (raised) return;
      raised = true;
      waiting.splice(0).forEach((f) => f());
    },
    /** Run `then` when it happens, or now if it already has. */
    on(then: () => void): () => void {
      if (raised) {
        then();
        return () => {};
      }
      waiting.push(then);
      return () => {
        const i = waiting.indexOf(then);
        if (i >= 0) waiting.splice(i, 1);
      };
    },
  };
}

/** The hero's entrance is over; the board may have the stage. */
const type = signal();
export const typeset = type.raise;
export const onTypeset = type.on;

/**
 * The Works thumbnails have finished their flight and are in the row.
 *
 * The flight is drawn on a canvas and the row it lands in is the page's own
 * markup, so the two have to agree on the moment the one becomes the other —
 * and the scroll must not start moving the reel before it has arrived.
 */
const works = signal();
export const worksLanded = works.raise;
export const onWorksLanded = works.on;
