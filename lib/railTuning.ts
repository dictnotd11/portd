/**
 * The Works rail's adjustable values, live.
 *
 * Everything here starts from design/tokens.json (motion.rail). The owner's
 * panel on /works (components/works/RailTuner.tsx) changes them while the page
 * runs; the rail reads this object every frame, so a slider moves the posters
 * at once. Saving writes the same values back to tokens.json on GitHub.
 *
 * Only judgement calls are here. The slots and the axis are measured off the
 * Figma file and are not adjustable.
 */
import { DEFAULT_TUNING, type PosterTuning } from "./posterTuning";
import { tokens } from "./tokens";

const R = tokens.motion.rail;

export type RailTuning = {
  follow: number;
  paper: PosterTuning;
  bobY: number;
  bobTurn: number;
  bobPeriod: number;
  pushFrequency: number;
  pushDamping: number;
  pushLean: number;
  desktopStep: number;
  phoneStep: number;
};

export const railDefaults = (): RailTuning => ({
  follow: R.follow,
  paper: {
    ...DEFAULT_TUNING,
    waveAmp: R.paper.amp,
    waveK: R.paper.k,
    waveSpeed: R.paper.speed,
    waveRamp: R.paper.ramp,
    bendBreath: R.paper.bendBreath,
    bendSpeed: R.paper.bendSpeed,
    tiltAmp: R.paper.tiltAmp,
    tiltSpeed: R.paper.tiltSpeed,
    tiltRipple: R.paper.tiltRipple,
    settleIn: R.paper.settleIn,
  },
  bobY: R.bob.y,
  bobTurn: R.bob.turn,
  bobPeriod: R.bob.period,
  pushFrequency: R.push.frequency,
  pushDamping: R.push.damping,
  pushLean: R.push.lean,
  desktopStep: R.desktopRun.step,
  phoneStep: R.phoneRun.step,
});

/** The values in force. Mutated in place by the panel; read every frame. */
export const railTuning: RailTuning = railDefaults();

const listeners = new Set<() => void>();
export const onRailTuning = (f: () => void) => {
  listeners.add(f);
  return () => { listeners.delete(f); };
};

export function setRailTuning(next: RailTuning) {
  Object.assign(railTuning, { ...next, paper: { ...next.paper } });
  listeners.forEach((f) => f());
}

/**
 * Each adjustable value: where it lives in tokens.json, how the panel shows
 * it, and its range. Durations are kept in seconds here and written in ms.
 */
export type Knob = {
  key: string;
  label: string;
  hint: string;
  group: "Đường bay" | "Giấy" | "Lúc đứng yên" | "Cú đẩy" | "Cuộn";
  path: string[];
  min: number;
  max: number;
  step: number;
  ms?: boolean;
  get: (t: RailTuning) => number;
  set: (t: RailTuning, v: number) => void;
};

const paperKnob = (k: keyof PosterTuning, token: string, label: string, hint: string, min: number, max: number, step: number): Knob => ({
  key: `paper.${k}`, label, hint, group: "Giấy", path: ["motion", "rail", "paper", token], min, max, step,
  get: (t) => t.paper[k], set: (t, v) => { t.paper[k] = v; },
});

export const KNOBS: Knob[] = [
  { key: "follow", label: "Độ uốn theo path", hint: "0: trượt dọc đường, giữ phẳng. 1: nằm trọn trên đường cong.", group: "Đường bay",
    path: ["motion", "rail", "follow"], min: 0, max: 1, step: 0.01, get: (t) => t.follow, set: (t, v) => { t.follow = v; } },
  paperKnob("waveAmp", "amp", "Độ gợn sóng", "Sóng chạy qua mặt giấy mạnh cỡ nào.", 0, 0.9, 0.01),
  paperKnob("waveSpeed", "speed", "Tốc độ sóng", "Sóng chạy qua mặt giấy nhanh cỡ nào.", 0, 4, 0.05),
  paperKnob("waveK", "k", "Số ngọn sóng", "Bao nhiêu ngọn sóng trên một tờ.", 0.2, 3, 0.05),
  paperKnob("waveRamp", "ramp", "Dồn sóng về đuôi", "Cao: mép đầu yên, mép đuôi quẫy mạnh.", 0.2, 4, 0.05),
  paperKnob("bendBreath", "bendBreath", "Độ thở của độ cong", "Tờ giấy cong thêm rồi duỗi ra, mạnh cỡ nào.", 0, 0.5, 0.01),
  paperKnob("bendSpeed", "bendSpeed", "Nhịp thở", "Thở nhanh hay chậm.", 0, 2, 0.01),
  paperKnob("tiltAmp", "tiltAmp", "Độ nghiêng ra sau", "Tờ giấy quay khỏi người xem bao nhiêu.", 0, 1.2, 0.01),
  paperKnob("tiltSpeed", "tiltSpeed", "Tốc độ nghiêng", "Nghiêng nhanh hay chậm.", 0, 1.5, 0.01),
  { key: "bobY", label: "Độ phập phùng", hint: "Tờ giấy nổi lên rồi hạ xuống bao xa (px).", group: "Lúc đứng yên",
    path: ["motion", "rail", "bob", "y"], min: 0, max: 30, step: 0.5, get: (t) => t.bobY, set: (t, v) => { t.bobY = v; } },
  { key: "bobTurn", label: "Độ lắc", hint: "Lắc nhẹ khi nổi (radian).", group: "Lúc đứng yên",
    path: ["motion", "rail", "bob", "turn"], min: 0, max: 0.1, step: 0.002, get: (t) => t.bobTurn, set: (t, v) => { t.bobTurn = v; } },
  { key: "bobPeriod", label: "Nhịp phập phùng (giây)", hint: "Một lần lên xuống mất bao lâu.", group: "Lúc đứng yên",
    path: ["motion", "rail", "bob", "period"], min: 1, max: 10, step: 0.1, ms: true, get: (t) => t.bobPeriod, set: (t, v) => { t.bobPeriod = v; } },
  { key: "pushFrequency", label: "Độ nhanh cú đẩy", hint: "Cao: poster tới chỗ mới nhanh hơn.", group: "Cú đẩy",
    path: ["motion", "rail", "push", "frequency"], min: 0.4, max: 3, step: 0.05, get: (t) => t.pushFrequency, set: (t, v) => { t.pushFrequency = v; } },
  { key: "pushDamping", label: "Độ hãm", hint: "1: dừng gọn. Thấp hơn: vượt quá chỗ rồi lùi lại.", group: "Cú đẩy",
    path: ["motion", "rail", "push", "damping"], min: 0.3, max: 1.2, step: 0.01, get: (t) => t.pushDamping, set: (t, v) => { t.pushDamping = v; } },
  { key: "pushLean", label: "Độ chúi khi đẩy", hint: "Poster chúi theo tốc độ (radian cho mỗi project/giây).", group: "Cú đẩy",
    path: ["motion", "rail", "push", "lean"], min: 0, max: 0.2, step: 0.005, get: (t) => t.pushLean, set: (t, v) => { t.pushLean = v; } },
  { key: "desktopStep", label: "Quãng cuộn mỗi project (desktop)", hint: "Cuộn bao nhiêu px để sang project kế.", group: "Cuộn",
    path: ["motion", "rail", "desktopRun", "step"], min: 160, max: 900, step: 10, get: (t) => t.desktopStep, set: (t, v) => { t.desktopStep = v; } },
  { key: "phoneStep", label: "Quãng cuộn mỗi project (phone)", hint: "Cuộn bao nhiêu px để sang project kế.", group: "Cuộn",
    path: ["motion", "rail", "phoneRun", "step"], min: 120, max: 700, step: 10, get: (t) => t.phoneStep, set: (t, v) => { t.phoneStep = v; } },
];
