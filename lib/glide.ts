/* Smooth change of shape (owner, 2026-12-22: "không cần cố làm nó liquid mà
   chỉ cần smooth việc đổi shape"). One number — the lens's width or height,
   a blob's scale — eased to its goal on a cubic
   that starts from the speed it already has and ends at rest. A run starts
   only when the cursor is given something new to do (`start`): a goal that
   merely moves (a button under a scroll) is followed inside the run. Starting
   again on every move of the goal kept the ease in its slow first moment, and
   the lens hung behind a moving pointer (BUGS H7). */
export class Glide {
  v = 0; vel = 0;
  private from = 0; private v0 = 0; private t = 0; private dur = 0;
  /** Take a value as it is, at rest. */
  set(v: number) { this.v = v; this.vel = 0; this.t = this.dur = 0; }
  start(dur: number) { this.from = this.v; this.v0 = this.vel; this.t = 0; this.dur = dur; }
  /** Returns whether the run is still on. */
  step(goal: number, dt: number) {
    this.t = Math.min(this.dur, this.t + dt);
    if (this.t >= this.dur) { this.v = goal; this.vel = 0; return false; }
    const p = this.t / this.dur, D = this.dur, p2 = p * p, p3 = p2 * p;
    this.v = (2 * p3 - 3 * p2 + 1) * this.from + (p3 - 2 * p2 + p) * this.v0 * D + (-2 * p3 + 3 * p2) * goal;
    this.vel = ((6 * p2 - 6 * p) * this.from + (3 * p2 - 4 * p + 1) * this.v0 * D + (-6 * p2 + 6 * p) * goal) / D;
    return true;
  }
}
