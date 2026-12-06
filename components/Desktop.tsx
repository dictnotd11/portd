import { layout, stageHeight } from "./sections";
import Stage from "./Stage";

export default function Desktop() {
  return (
    <Stage width={1440} height={stageHeight} className="deskStage">
      {/* column rules */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="grid" src="/figma/grid.svg" alt="" aria-hidden />

      {layout().map(({ id, top, Component }) => (
        <Component key={id} top={top} />
      ))}
    </Stage>
  );
}
