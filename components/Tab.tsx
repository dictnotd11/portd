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
  muted = false,
}: {
  label: string;
  href: string;
  state?: "active" | "inactive";
  /** grey like the active tab, still a link, not the page you are on (a project's page: HOME, Figma 39:69) */
  muted?: boolean;
}) {
  const current = state === "active";
  if (muted) {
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
