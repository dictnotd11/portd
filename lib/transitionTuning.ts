/**
 * The page transition's adjustable values, live.
 *
 * Everything starts from design/tokens.json (motion.transition, and the three
 * eases motion.ease.spread / nameIn / nameOut). The owner's panel
 * (components/TransitionTuner.tsx) changes them while the page runs, and
 * components/PageTransition.tsx reads this object each time it plays, so the
 * next press — or Chạy thử — shows the new values. A draft is kept in this
 * browser, so the page a transition lands on plays with it too. Lưu writes
 * the values into tokens.json on GitHub.
 */
import { tokens } from "./tokens";

const T = tokens.motion.transition;
const S = tokens.motion.smooth;
const E = tokens.motion.ease;

export type TransitionTuning = {
  expand: number;
  shrink: number;
  nameAt: number;
  nameOutAt: number;
  nameIn: number;
  nameInStagger: number;
  wordInStagger: number;
  nameOut: number;
  nameOutStagger: number;
  wordOutStagger: number;
  nameHold: number;
  hold: number;
  travel: number;
  jag: number;
  spreadEase: string;
  nameInEase: string;
  nameOutEase: string;
  /** Smooth scroll (motion.smooth), on the same panel: it is on every page. */
  scrollLerp: number;
  scrollWheel: number;
};

export const transitionDefaults = (): TransitionTuning => ({
  expand: T.expand,
  shrink: T.shrink,
  nameAt: T.nameAt,
  nameOutAt: T.nameOutAt,
  nameIn: T.nameIn,
  nameInStagger: T.nameInStagger,
  wordInStagger: T.wordInStagger,
  nameOut: T.nameOut,
  nameOutStagger: T.nameOutStagger,
  wordOutStagger: T.wordOutStagger,
  nameHold: T.nameHold,
  hold: T.hold,
  travel: T.travel,
  jag: T.jag,
  spreadEase: E.spread,
  nameInEase: E.nameIn,
  nameOutEase: E.nameOut,
  scrollLerp: S.lerp,
  scrollWheel: S.wheel,
});

/** The values in force. Replaced by the panel; read each time the transition plays. */
export const transitionTuning: TransitionTuning = transitionDefaults();

export const DRAFT_KEY = "portd.transitionTuning.v1";

type NumKey = Exclude<keyof TransitionTuning, "spreadEase" | "nameInEase" | "nameOutEase">;
type EaseKey = "spreadEase" | "nameInEase" | "nameOutEase";

export type Group = "Lớp hồng" | "Tên trang hiện" | "Giữ" | "Tên trang mất" | "Cuộn mượt";

/**
 * A number the panel adjusts: where it lives in tokens.json, how it is shown
 * and its range. `unit` says how the panel prints it: seconds (kept in seconds
 * here, written to tokens.json in ms), a share of the screen (0–1, printed as
 * a percentage), or a plain number.
 */
export type NumKnob = {
  kind: "number";
  key: NumKey;
  label: string;
  hint: string;
  group: Group;
  path: string[];
  min: number;
  max: number;
  step: number;
  unit: "s" | "%" | "px" | "";
};

/** An ease the panel picks from a list; written to tokens.json as its GSAP name and Bézier. */
export type EaseKnob = {
  kind: "ease";
  key: EaseKey;
  label: string;
  hint: string;
  group: Group;
  path: string[];
  choices: string[];
};

export type Knob = NumKnob | EaseKnob;

/** Each GSAP ease the panel offers, with the cubic Bézier tokens.json stores beside it for CSS. */
export const EASES: Record<string, [number, number, number, number]> = {
  "sine.inOut": [0.445, 0.05, 0.55, 0.95],
  "power1.inOut": [0.455, 0.03, 0.515, 0.955],
  "power2.inOut": [0.645, 0.045, 0.355, 1],
  "power3.inOut": [0.77, 0, 0.175, 1],
  "power4.inOut": [0.86, 0, 0.07, 1],
  "expo.inOut": [1, 0, 0, 1],
  "circ.inOut": [0.785, 0.135, 0.15, 0.86],
  "sine.out": [0.39, 0.575, 0.565, 1],
  "power1.out": [0.25, 0.46, 0.45, 0.94],
  "power2.out": [0.215, 0.61, 0.355, 1],
  "power3.out": [0.165, 0.84, 0.44, 1],
  "power4.out": [0.23, 1, 0.32, 1],
  "expo.out": [0.19, 1, 0.22, 1],
  "back.out": [0.175, 0.885, 0.32, 1.275],
  "sine.in": [0.47, 0, 0.745, 0.715],
  "power1.in": [0.55, 0.085, 0.68, 0.53],
  "power2.in": [0.55, 0.055, 0.675, 0.19],
  "power3.in": [0.895, 0.03, 0.685, 0.22],
  "expo.in": [0.95, 0.05, 0.795, 0.035],
  "none": [0, 0, 1, 1],
};

const INOUT = ["sine.inOut", "power1.inOut", "power2.inOut", "power3.inOut", "power4.inOut", "expo.inOut", "circ.inOut", "none"];
const OUT = ["sine.out", "power1.out", "power2.out", "power3.out", "power4.out", "expo.out", "back.out", "power2.inOut", "power3.inOut", "none"];
const LEAVE = ["power1.out", "power2.out", "power3.out", "expo.out", "sine.inOut", "power2.inOut", "sine.in", "power1.in", "power2.in", "power3.in", "none"];

const P = ["motion", "transition"];

export const KNOBS: Knob[] = [
  // Lớp hồng
  { kind: "number", key: "expand", label: "Thời gian loang ra", hint: "Từ lúc bấm đến khi hồng phủ kín màn hình.", group: "Lớp hồng",
    path: [...P, "expand"], min: 0.3, max: 3, step: 0.05, unit: "s" },
  { kind: "number", key: "shrink", label: "Thời gian thu lại", hint: "Ở trang mới, từ lúc hồng bắt đầu thu đến khi biến mất.", group: "Lớp hồng",
    path: [...P, "shrink"], min: 0.3, max: 3, step: 0.05, unit: "s" },
  { kind: "ease", key: "spreadEase", label: "Ease loang / thu", hint: "Nhịp của lớp hồng, tính theo phần màn hình được phủ. inOut: êm hai đầu. Số càng lớn (power3, power4, expo): đầu cuối càng chậm, giữa càng gấp.", group: "Lớp hồng",
    path: ["motion", "ease", "spread"], choices: INOUT },
  { kind: "number", key: "jag", label: "Độ xé mép", hint: "Mép lớp hồng lởm chởm bao nhiêu khi to cỡ màn hình (px). 0: mép tròn trơn.", group: "Lớp hồng",
    path: [...P, "jag"], min: 0, max: 30, step: 1, unit: "px" },
  // Tên trang hiện
  { kind: "number", key: "nameAt", label: "Hiện khi hồng phủ", hint: "Chữ bắt đầu nổi lên khi lớp hồng phủ bấy nhiêu phần màn hình.", group: "Tên trang hiện",
    path: [...P, "nameAt"], min: 0.05, max: 1, step: 0.01, unit: "%" },
  { kind: "number", key: "nameIn", label: "Thời gian mỗi chữ hiện", hint: "Một ký tự trồi lên khỏi mask mất bao lâu.", group: "Tên trang hiện",
    path: [...P, "nameIn"], min: 0.2, max: 2.5, step: 0.05, unit: "s" },
  { kind: "number", key: "nameInStagger", label: "Cách nhau khi hiện", hint: "Ký tự sau bắt đầu trễ hơn ký tự trước bao lâu.", group: "Tên trang hiện",
    path: [...P, "nameInStagger"], min: 0, max: 0.3, step: 0.005, unit: "s" },
  { kind: "number", key: "wordInStagger", label: "Cách nhau từng từ khi hiện", hint: "Chỉ khi vào trang project: từ sau bắt đầu trễ hơn từ trước bao lâu.", group: "Tên trang hiện",
    path: [...P, "wordInStagger"], min: 0, max: 0.5, step: 0.01, unit: "s" },
  { kind: "ease", key: "nameInEase", label: "Ease chữ hiện", hint: "out: lao lên nhanh rồi chậm dần vào chỗ (kiểu chữ lớn ở Hero). inOut: êm hai đầu. back.out: vượt quá một chút rồi lùi về.", group: "Tên trang hiện",
    path: ["motion", "ease", "nameIn"], choices: OUT },
  { kind: "number", key: "travel", label: "Quãng chữ đi", hint: "Chữ nằm dưới mask bao xa trước khi hiện (và bị đẩy lên bao xa khi mất), tính theo % chiều cao chữ. Tối thiểu khoảng 140 để chữ khuất hẳn.", group: "Tên trang hiện",
    path: [...P, "travel"], min: 100, max: 300, step: 5, unit: "" },
  // Giữ
  { kind: "number", key: "nameHold", label: "Giữ chữ trước khi chuyển trang", hint: "Sau khi chữ hiện đủ và hồng phủ kín, chờ bao lâu rồi mới chuyển trang.", group: "Giữ",
    path: [...P, "nameHold"], min: 0, max: 3, step: 0.05, unit: "s" },
  { kind: "number", key: "hold", label: "Giữ chữ ở trang mới", hint: "Trang mới mở ra, chữ còn đứng trên nền hồng bao lâu trước khi hồng bắt đầu thu.", group: "Giữ",
    path: [...P, "hold"], min: 0, max: 3, step: 0.05, unit: "s" },
  // Tên trang mất
  { kind: "number", key: "nameOutAt", label: "Mất khi hồng còn phủ", hint: "Lúc thu lại, chữ bắt đầu đẩy lên khi lớp hồng chỉ còn phủ bấy nhiêu phần màn hình. 100%: ngay khi hồng bắt đầu thu.", group: "Tên trang mất",
    path: [...P, "nameOutAt"], min: 0.05, max: 1, step: 0.01, unit: "%" },
  { kind: "number", key: "nameOut", label: "Thời gian mỗi chữ mất", hint: "Một ký tự bị đẩy lên khuất sau mask mất bao lâu.", group: "Tên trang mất",
    path: [...P, "nameOut"], min: 0.15, max: 2, step: 0.05, unit: "s" },
  { kind: "number", key: "nameOutStagger", label: "Cách nhau khi mất", hint: "Ký tự sau bị đẩy đi trễ hơn ký tự trước bao lâu.", group: "Tên trang mất",
    path: [...P, "nameOutStagger"], min: 0, max: 0.3, step: 0.005, unit: "s" },
  { kind: "number", key: "wordOutStagger", label: "Cách nhau từng từ khi mất", hint: "Chỉ khi vào trang project: từ sau bị đẩy đi trễ hơn từ trước bao lâu.", group: "Tên trang mất",
    path: [...P, "wordOutStagger"], min: 0, max: 0.5, step: 0.01, unit: "s" },
  { kind: "ease", key: "nameOutEase", label: "Ease chữ mất", hint: "out: chữ bắn lên ngay. in: chữ khởi động chậm rồi vụt đi (trông như mất trễ hơn mốc).", group: "Tên trang mất",
    path: ["motion", "ease", "nameOut"], choices: LEAVE },
  // Cuộn mượt — takes effect at once, on this page
  { kind: "number", key: "scrollLerp", label: "Độ mượt", hint: "Mỗi khung hình trang đi bấy nhiêu phần quãng còn lại. Nhỏ hơn: trôi mượt và lâu dừng hơn. 1: cuộn như trình duyệt, không mượt. Chỉ trên chuột và trackpad.", group: "Cuộn mượt",
    path: ["motion", "smooth", "lerp"], min: 0.03, max: 1, step: 0.01, unit: "" },
  { kind: "number", key: "scrollWheel", label: "Quãng mỗi lần cuộn", hint: "Một nấc chuột hay một lần vuốt trackpad đi xa bao nhiêu so với trình duyệt. 1: như trình duyệt.", group: "Cuộn mượt",
    path: ["motion", "smooth", "wheel"], min: 0.4, max: 2, step: 0.05, unit: "" },
];

const listeners = new Set<() => void>();
export const onTransitionTuning = (f: () => void) => {
  listeners.add(f);
  return () => { listeners.delete(f); };
};

export function setTransitionTuning(next: TransitionTuning) {
  Object.assign(transitionTuning, next);
  listeners.forEach((f) => f());
}

/** The draft kept in this browser, laid over the token values; keys the panel no longer has are ignored. */
export function readDraft(): TransitionTuning {
  const next = transitionDefaults();
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return next;
    const d = JSON.parse(raw) as Record<string, unknown>;
    for (const k of KNOBS) {
      const v = d[k.key];
      if (k.kind === "number" && typeof v === "number" && Number.isFinite(v)) (next as Record<string, unknown>)[k.key] = v;
      if (k.kind === "ease" && typeof v === "string" && v in EASES) (next as Record<string, unknown>)[k.key] = v;
    }
  } catch { /* no storage: the token values */ }
  return next;
}

/** Put this browser's draft in force (the page a transition lands on calls this before it plays). */
export function applyDraft() {
  setTransitionTuning(readDraft());
}

/** Event that asks the transition to play once on this page, without going anywhere. */
export const PREVIEW_EVENT = "portd:transition-preview";
export type PreviewDetail = { x: number; y: number; w: number; h: number; name: string; tail?: string };
