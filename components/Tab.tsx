import Roll from "./Roll";

/**
 * Figma component "Tab".
 *
 * Active is the page you are already on, so it steps back to grey; inactive
 * tabs are the pink ones you can still go to. That reads backwards against
 * most navs, and it is deliberate in the design. The cursor does not answer
 * the grey tab (owner, 2026-12-23): `data-cursor="plain"`, components/Cursor.tsx.
 */
export default function Tab({
  label,
  href,
  state = "inactive",
  field,
}: {
  label: string;
  href: string;
  /** lib/sitemap.ts: parent is the list a detail page belongs to, grey like the active tab and still a link */
  state?: "active" | "parent" | "inactive";
  /** its CMS field, for the CMS preview (data-field) */
  field?: string;
}) {
  const current = state === "active";
  if (state === "parent") {
    return (
      <span className="tab" data-field={field}>
        <a className="label tabLink" href={href} data-state="active" data-cursor="plain">{label}</a>
      </span>
    );
  }
  return (
    <span className="tab" data-field={field}>
      <a
        className="label tabLink"
        href={href}
        aria-current={current ? "page" : undefined}
        data-state={state}
        data-cursor={current ? "plain" : undefined}
      >
        {current ? label : <Roll>{label}</Roll>}
      </a>
    </span>
  );
}
