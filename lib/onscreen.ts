/**
 * Whether a board is the one being shown.
 *
 * Each board's root is a plain block that holds its stage, and it is the
 * stage that the breakpoint hides — the root itself is always laid out, as an
 * empty box, so asking the root whether it has an offset parent answered yes
 * at every width. Both boards were being wired on every screen: the hidden
 * one built its timelines and pins against a box with no size, and on the
 * phone the hero's entrance and the footer's entrance both took the footer's
 * links. The stage is the thing to ask.
 */
export function onScreen(root: HTMLElement): boolean {
  const stage = root.querySelector<HTMLElement>(".stageWrap");
  return !!stage && stage.getClientRects().length > 0;
}
