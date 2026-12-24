import type { Ref } from "react";
import { BODY_D, EYE, GLINT, PUPIL, SHADOW } from "@/lib/pinkyArt";
import { SWOOSH } from "@/lib/pinkyMove";

/**
 * Pinky drawn in vector, in her asset's own units (lib/pinkyArt.ts): what the
 * preloader and her entrance on the Works page move until the Rive file takes
 * over. The shadow is the file's grey, not Figma's pinkish one, so the swap does
 * not show. It starts at nothing and is grown by whoever lands her.
 *
 * `id` keeps the clip and mask of each copy in the page its own.
 */
export default function PinkyDrawing({
  id,
  shadow,
  eye,
  pupil,
  swoosh,
}: {
  id: string;
  shadow?: Ref<SVGGElement>;
  eye?: Ref<SVGGElement>;
  pupil?: Ref<SVGGElement>;
  /** The streaks of her turn; left out where she does not turn. */
  swoosh?: Ref<SVGGElement>;
}) {
  return (
    <>
      <defs>
        <clipPath id={`plBody-${id}`} clipPathUnits="userSpaceOnUse">
          <path d={BODY_D} />
        </clipPath>
        <mask id={`plEye-${id}`} style={{ maskType: "luminance" }} maskUnits="userSpaceOnUse" x="43" y="10" width="72" height="71">
          <circle cx={EYE.cx} cy={EYE.cy} r={EYE.r} fill="#FFFFFF" />
        </mask>
      </defs>
      <g ref={shadow} transform="scale(0)">
        <ellipse
          cx={SHADOW.cx}
          cy={SHADOW.cy}
          rx={SHADOW.rx}
          ry={SHADOW.ry}
          transform={`rotate(${SHADOW.turn} ${SHADOW.cx} ${SHADOW.cy})`}
          fill="#BEBEBE"
        />
      </g>
      <path d={BODY_D} fill="#E11768" />
      <g clipPath={`url(#plBody-${id})`}>
        <g ref={eye} mask={`url(#plEye-${id})`}>
          <circle cx={EYE.cx} cy={EYE.cy} r={EYE.r} fill="#FFFFFF" />
          <g ref={pupil}>
            <circle cx={PUPIL.cx} cy={PUPIL.cy} r={PUPIL.r} fill="#000000" />
            <ellipse
              cx={GLINT.cx}
              cy={GLINT.cy}
              rx={GLINT.rx}
              ry={GLINT.ry}
              transform={`rotate(${GLINT.turn} ${GLINT.cx} ${GLINT.cy})`}
              fill="#FFFFFF"
            />
          </g>
        </g>
      </g>
      {swoosh && (
        <g ref={swoosh} fill="none" stroke="var(--color-purple)" strokeWidth="9" strokeLinecap="round">
          {SWOOSH.map(({ d, len }, k) => (
            <path key={k} d={d} strokeDasharray={`${len * 0.35} ${len * 3}`} strokeDashoffset={len * 0.35} opacity="0" />
          ))}
        </g>
      )}
    </>
  );
}
