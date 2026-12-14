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
  state?: "active" | "inactive";
}) {
  const current = state === "active";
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
