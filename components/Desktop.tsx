import { layout } from "./sections";

export default function Desktop() {
  return (
    <>
      {/* column rules */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="grid" src="/figma/grid.svg" alt="" aria-hidden />

      {layout().map(({ id, top, Component }) => (
        <Component key={id} top={top} />
      ))}
    </>
  );
}
