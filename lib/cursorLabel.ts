/**
 * Setting a project's name on the cursor lens.
 *
 * The name is broken into as few lines as fit `maxWidth`, and among the ways
 * to do that, the most even. It never ends on an orphan: a last line that is
 * one word, and short beside the others (under half the longest line), is
 * not allowed while any other break exists. "Mooni Mobile Application"
 * becomes Mooni Mobile / Application (the last word is long, so it stands);
 * a name that would leave a short last word alone is broken earlier instead.
 */
export function breakLines(text: string, widthOf: (s: string) => number, maxWidth: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return words;
  const n = words.length;
  type Option = { lines: string[]; widths: number[] };
  const options: Option[] = [];
  // Every way to cut n words into lines (names are a few words long).
  for (let mask = 0; mask < 1 << (n - 1); mask++) {
    const lines: string[] = [];
    let cur = [words[0]];
    for (let i = 1; i < n; i++) {
      if (mask & (1 << (i - 1))) { lines.push(cur.join(" ")); cur = [words[i]]; } else cur.push(words[i]);
    }
    lines.push(cur.join(" "));
    options.push({ lines, widths: lines.map(widthOf) });
  }
  const fits = (o: Option) => o.lines.every((l, i) => o.widths[i] <= maxWidth || !l.includes(" "));
  const orphan = (o: Option) => {
    if (o.lines.length < 2) return false;
    const last = o.lines[o.lines.length - 1];
    return !last.includes(" ") && o.widths[o.widths.length - 1] < 0.5 * Math.max(...o.widths);
  };
  const spread = (o: Option) => {
    const m = Math.max(...o.widths);
    return o.widths.reduce((a, w) => a + (m - w) ** 2, 0);
  };
  const rank = (pool: Option[]) =>
    pool.sort((a, b) => a.lines.length - b.lines.length || spread(a) - spread(b))[0];
  const good = options.filter((o) => fits(o) && !orphan(o));
  if (good.length) return rank(good).lines;
  const fitting = options.filter(fits);
  return rank(fitting.length ? fitting : options).lines;
}
