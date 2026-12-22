import Roll from "./Roll";

/**
 * Figma component "Tab".
 *
 * Active is the page you are already on, so it steps back to grey; inactive
 * tabs are the pink ones you can still go to. That reads backwards against
 * most navs, and it is deliberate in the design.
 */
export default function Tab({
  label,
  href,
  state = "inactive",
}: {
  label: string;
  href: string;
  /** lib/sitemap.ts: parent is the list a detail page belongs to, grey like the active tab and still a link */
  state?: "active" | "parent" | "inactive";
}) {
  const current = state === "active";
  if (state === "parent") {
    return (
      <span className="tab">
        <a className="label tabLink" href={href} data-state="active">{label}</a>
      </span>
    );
  }
  return (
    <span className="tab">
      <a
        className="label tabLink"
        href={href}
        aria-current={current ? "page" : undefined}
        data-state={state}
      >
        {current ? label : <Roll>{label}</Roll>}
      </a>
    </span>
  );
}
