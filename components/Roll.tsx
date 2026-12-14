/**
 * A label that rolls when the pointer is on it.
 *
 * The word is set twice, one under the other, inside a box one word tall.
 * Hovering slides the pair up by exactly one word, so the word that was there
 * leaves at the top and the same word arrives from the bottom: the label
 * reads as being uncovered a second time, which is the move the rest of the
 * board makes on the way in.
 *
 * The second copy is taken out of the flow and hung below the first, which is
 * what keeps the box one word tall whatever the type is doing inside it.
 *
 * The second copy is hidden from anything that reads the page aloud — it is
 * the same word, and hearing it twice is not the effect.
 */
export default function Roll({ children }: { children: React.ReactNode }) {
  return (
    <span className="roll">
      <span className="rollIn">
        <span className="rollFace">{children}</span>
        <span className="rollFace rollNext" aria-hidden>{children}</span>
      </span>
    </span>
  );
}
