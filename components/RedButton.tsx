import Roll from "./Roll";

/**
 * Every red text button on both boards.
 *
 * There used to be five of them written five ways: links that rolled, links
 * that dimmed, a VIEW that was a bare span and did nothing under the pointer,
 * a "graduation project" that was a caption styled as a link, and a second,
 * larger red style on the phone for VIEW and the graduation project only.
 * They are one thing now: the label face, the roll on hover, the same size on
 * any one board.
 *
 * A button with nowhere to go yet — a project without its case study — is
 * still drawn and still rolls, so the row reads the same as every other row,
 * but it is not a link: it cannot be tabbed to, says it is unavailable, and
 * keeps the ordinary pointer. Give it an href and it becomes one.
 */
export default function RedButton({
  href,
  external = false,
  className = "",
  style,
  track,
  block,
  field,
  pageName,
  pageTail,
  pageCount,
  children,
}: {
  href?: string;
  external?: boolean;
  className?: string;
  style?: React.CSSProperties;
  /** the name the click is counted under, when the words alone are not enough */
  track?: string;
  /** the section map block it belongs to (design/site.yaml), for /map */
  block?: string;
  /** the CMS fields it shows, for the CMS preview (data-field) */
  field?: string;
  /** the name the page transition puts on the pink, when it is not the button's word */
  pageName?: string;
  /** a project's name: the second line, set in Swear on the pink (with pageName as the first) */
  pageTail?: string;
  /** the next project's number, which pushes this project's up on the pink (lib/coverCount.ts) */
  pageCount?: string;
  children: React.ReactNode;
}) {
  const cls = `label ${className}`.trim();
  if (href && href !== "#") {
    return (
      <a className={cls} href={href} style={style} data-click={track} data-block={block} data-field={field} data-page-name={pageName} data-page-tail={pageTail || undefined} data-page-count={pageCount} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>
        <Roll>{children}</Roll>
      </a>
    );
  }
  return (
    <span className={cls} style={style} aria-disabled="true" data-click={track} data-block={block} data-field={field}>
      <Roll>{children}</Roll>
    </span>
  );
}
