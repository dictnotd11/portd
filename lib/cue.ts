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
let raised = false;
const waiting: (() => void)[] = [];

/** The entrance is over; the stage is free. */
export function typeset() {
  if (raised) return;
  raised = true;
  const go = waiting.splice(0);
  go.forEach((f) => f());
}

/** Run `then` once the entrance is over, or now if it already is. */
export function onTypeset(then: () => void): () => void {
  if (raised) {
    then();
    return () => {};
  }
  waiting.push(then);
  return () => {
    const i = waiting.indexOf(then);
    if (i >= 0) waiting.splice(i, 1);
  };
}
