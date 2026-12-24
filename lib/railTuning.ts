/**
 * The Works rail's adjustable values, live.
 *
 * Everything here starts from design/tokens.json (motion.rail). The owner's
 * panel on /works (components/works/RailTuner.tsx) changes them while the page
 * runs; the rail reads this object every frame, so a slider moves the posters
 * at once. Saving writes the same values back to tokens.json on GitHub.
 *
 * Only judgement calls are here. The slots (each sheet's place, size, turn
 * and curl) and the axis are measured off the Figma file and are not
 * adjustable; what is, is how much of the side slots' turn and curl is used.
 */
import { tokens } from "./tokens";

const R = tokens.motion.rail;

export type RailTuning = {
  sizeContrast: number;
  sizeFalloff: number;
  perspective: number;
  lensShared: number;
  lensX: number;
  lensY: number;
  shade: number;
  bobY: number;
  bobTurn: number;
  bobCurl: number;
  bobPeriod: number;
  flySwing: number;
  flyFlex: number;
  flyApart: number;
  flyTip: number;
  flyBank: number;
  flyTurn: number;
  flyAir: number;
  flyFlutter: number;
  flyFlutterHz: number;
  flyRise: number;
  pushFrequency: number;
  pushDamping: number;
  pushLean: number;
  pushCurl: number;
  pushMaxSpeed: number;
  pushChase: number;
  desktopStep: number;
  phoneStep: number;
  enterDistance: number;
  enterDuration: number;
  enterAfter: number;
  flightSpacing: number;
  flightContrast: number;
  flightFlutter: number;
  flightFlutterHz: number;
};

export const railDefaults = (): RailTuning => ({
  sizeContrast: R.size.contrast,
  sizeFalloff: R.size.falloff,
  perspective: R.perspective,
  lensShared: R.lens.shared,
  lensX: R.lens.x,
  lensY: R.lens.y,
  shade: R.shade,
  bobY: R.bob.y,
  bobTurn: R.bob.turn,
  bobCurl: R.bob.curl,
  bobPeriod: R.bob.period,
  flySwing: R.swing,
  flyFlex: R.flex,
  flyApart: R.apart,
  flyTip: R.fly.tip,
  flyBank: R.fly.bank,
  flyTurn: R.fly.turn,
  flyAir: R.fly.air,
  flyFlutter: R.fly.flutter,
  flyFlutterHz: R.fly.flutterHz,
  flyRise: R.fly.rise,
  pushFrequency: R.push.frequency,
  pushDamping: R.push.damping,
  pushLean: R.push.lean,
  pushCurl: R.push.curl,
  pushMaxSpeed: R.push.maxSpeed,
  pushChase: R.push.chase,
  desktopStep: R.desktopRun.step,
  phoneStep: R.phoneRun.step,
  enterDistance: R.enter.distance,
  enterDuration: R.enter.duration,
  enterAfter: R.enter.after,
  flightSpacing: tokens.motion.flight.spacing,
  flightContrast: tokens.motion.flight.contrast,
  flightFlutter: tokens.motion.flight.idle.amount,
  flightFlutterHz: tokens.motion.flight.idle.hz,
});

/** The values in force. Replaced by the panel; read every frame. */
export const railTuning: RailTuning = railDefaults();

const listeners = new Set<() => void>();
export const onRailTuning = (f: () => void) => {
  listeners.add(f);
  return () => { listeners.delete(f); };
};

export function setRailTuning(next: RailTuning) {
  Object.assign(railTuning, next);
  listeners.forEach((f) => f());
}

/**
 * Each adjustable value: where it lives in tokens.json, how the panel shows
 * it, and its range. Durations are kept in seconds here and written in ms.
 */
export type Knob = {
  key: keyof RailTuning;
  label: string;
  hint: string;
  group: "Kích thước" | "Phối cảnh" | "Tờ giấy" | "Lúc đứng yên" | "Lúc bay" | "Cú đẩy" | "Lúc xuất hiện" | "Cuộn" | "ExtraPoster";
  path: string[];
  min: number;
  max: number;
  step: number;
  ms?: boolean;
};

export const KNOBS: Knob[] = [
  { key: "sizeContrast", label: "Chênh kích thước với poster giữa", hint: "1: như thiết kế. 0: ba poster to bằng nhau. Lớn hơn 1: hai poster bên càng nhỏ so với poster giữa.", group: "Kích thước",
    path: ["motion", "rail", "size", "contrast"], min: 0, max: 3, step: 0.05 },
  { key: "sizeFalloff", label: "Độ nhỏ dần khi bay xa", hint: "Poster teo nhanh cỡ nào khi rời slot bên để bay ra khỏi màn hình. 0: giữ nguyên cỡ. 1: như nhịp từ giữa ra bên. Lớn hơn: lùi xa nhanh hơn.", group: "Kích thước",
    path: ["motion", "rail", "size", "falloff"], min: 0, max: 4, step: 0.05 },
  { key: "perspective", label: "Tiêu cự", hint: "1: như thiết kế. Nhỏ hơn: mắt lại gần, mép gần phình to, mép xa thu nhỏ. Lớn hơn: phẳng dần. Dùng chung với ExtraPoster ở trang chủ.", group: "Phối cảnh",
    path: ["motion", "rail", "perspective"], min: 0.4, max: 8, step: 0.05 },
  { key: "lensShared", label: "Chung một điểm nhìn", hint: "0: mắt nhìn thẳng từng poster, như thiết kế. 1: cả dải được nhìn từ một chỗ trước poster giữa, nên poster trên và dưới bị nhìn chếch. Tiêu cự càng nhỏ càng rõ.", group: "Phối cảnh",
    path: ["motion", "rail", "lens", "shared"], min: 0, max: 1, step: 0.05 },
  { key: "lensX", label: "Điểm nhìn ngang", hint: "Mắt đứng lệch trái (âm) hoặc phải (dương) bao nhiêu px so với poster. 0: chính giữa.", group: "Phối cảnh",
    path: ["motion", "rail", "lens", "x"], min: -800, max: 800, step: 10 },
  { key: "lensY", label: "Điểm nhìn dọc", hint: "Mắt đứng cao hơn (âm) hoặc thấp hơn (dương) bao nhiêu px so với poster. 0: ngang tầm.", group: "Phối cảnh",
    path: ["motion", "rail", "lens", "y"], min: -800, max: 800, step: 10 },
  { key: "shade", label: "Đổ sáng", hint: "Phần giấy quay đi tối lại bao nhiêu, để thấy rõ độ cuộn. 0: không đổ sáng.", group: "Tờ giấy",
    path: ["motion", "rail", "shade"], min: 0, max: 0.5, step: 0.01 },
  { key: "bobY", label: "Độ lơ lửng", hint: "Tờ giấy nổi lên rồi hạ xuống bao xa (px).", group: "Lúc đứng yên",
    path: ["motion", "rail", "bob", "y"], min: 0, max: 30, step: 0.5 },
  { key: "bobTurn", label: "Độ chao", hint: "Tờ giấy chao nghiêng bao nhiêu khi lơ lửng (radian).", group: "Lúc đứng yên",
    path: ["motion", "rail", "bob", "turn"], min: 0, max: 0.2, step: 0.005 },
  { key: "bobCurl", label: "Độ cuộn thở", hint: "Độ cuộn của tờ giấy đổi qua lại bao nhiêu khi lơ lửng (radian).", group: "Lúc đứng yên",
    path: ["motion", "rail", "bob", "curl"], min: 0, max: 0.4, step: 0.01 },
  { key: "bobPeriod", label: "Nhịp lơ lửng (giây)", hint: "Một lần lên xuống mất bao lâu.", group: "Lúc đứng yên",
    path: ["motion", "rail", "bob", "period"], min: 1, max: 12, step: 0.1, ms: true },
  { key: "flySwing", label: "Độ xoay giữa các chỗ", hint: "Poster xoay bao nhiêu khi đi từ dưới lên giữa rồi ra trên. 1: như thiết kế, xoay tới 93 độ. 0: giữ nguyên hướng của poster giữa.", group: "Lúc bay",
    path: ["motion", "rail", "swing"], min: 0, max: 1, step: 0.05 },
  { key: "flyFlex", label: "Độ đổi dáng cong", hint: "Tờ giấy đổi độ cong bao nhiêu giữa các chỗ. 1: như thiết kế. 0: giữ nguyên dáng cong của poster giữa.", group: "Lúc bay",
    path: ["motion", "rail", "flex"], min: 0, max: 1, step: 0.05 },
  { key: "flyApart", label: "Khoảng hở tối thiểu", hint: "Hai poster luôn cách nhau ít nhất bấy nhiêu px, bay nhanh cỡ nào cũng vậy. 0: cho phép chạm nhau.", group: "Lúc bay",
    path: ["motion", "rail", "apart"], min: 0, max: 160, step: 2 },
  { key: "flyTip", label: "Độ chúi khi bay", hint: "Mép trước chúi vào luồng gió khi poster bay (radian, lúc bay nhanh). 0: không chúi.", group: "Lúc bay",
    path: ["motion", "rail", "fly", "tip"], min: 0, max: 0.6, step: 0.01 },
  { key: "flyBank", label: "Độ nghiêng khi bay", hint: "Tờ giấy nghiêng sang theo hướng bay (radian).", group: "Lúc bay",
    path: ["motion", "rail", "fly", "bank"], min: 0, max: 0.6, step: 0.01 },
  { key: "flyTurn", label: "Độ xoay theo hướng bay", hint: "Tờ giấy xoay mặt theo đường bay (radian).", group: "Lúc bay",
    path: ["motion", "rail", "fly", "turn"], min: 0, max: 0.6, step: 0.01 },
  { key: "flyAir", label: "Gió ép cong", hint: "Gió làm tờ giấy cong sâu thêm khi bay (radian).", group: "Lúc bay",
    path: ["motion", "rail", "fly", "air"], min: 0, max: 0.8, step: 0.01 },
  { key: "flyFlutter", label: "Độ phấp phới", hint: "Tờ giấy vẫy sóng bao nhiêu khi bay (radian). 0: cứng như tấm bìa.", group: "Lúc bay",
    path: ["motion", "rail", "fly", "flutter"], min: 0, max: 0.8, step: 0.01 },
  { key: "flyFlutterHz", label: "Nhịp phấp phới", hint: "Số lần vẫy mỗi giây khi bay nhanh.", group: "Lúc bay",
    path: ["motion", "rail", "fly", "flutterHz"], min: 0.3, max: 5, step: 0.05 },
  { key: "flyRise", label: "Độ bốc lên khi bay", hint: "Tờ giấy nhấc khỏi đường bay bao nhiêu px rồi hạ lại khi dừng.", group: "Lúc bay",
    path: ["motion", "rail", "fly", "rise"], min: 0, max: 80, step: 1 },
  { key: "pushFrequency", label: "Độ nhanh", hint: "Cao: poster tới chỗ mới nhanh hơn.", group: "Cú đẩy",
    path: ["motion", "rail", "push", "frequency"], min: 0.3, max: 3, step: 0.05 },
  { key: "pushDamping", label: "Độ êm", hint: "1: dừng gọn, êm. Thấp hơn: vượt quá chỗ rồi lùi lại.", group: "Cú đẩy",
    path: ["motion", "rail", "push", "damping"], min: 0.3, max: 1.5, step: 0.01 },
  { key: "pushLean", label: "Độ chúi theo gió", hint: "Poster nghiêng vào luồng gió khi bay (radian cho mỗi project/giây).", group: "Cú đẩy",
    path: ["motion", "rail", "push", "lean"], min: 0, max: 0.5, step: 0.01 },
  { key: "pushCurl", label: "Độ cuộn theo gió", hint: "Gió làm tờ giấy cuộn thêm khi bay (radian cho mỗi project/giây).", group: "Cú đẩy",
    path: ["motion", "rail", "push", "curl"], min: 0, max: 0.5, step: 0.01 },
  { key: "pushMaxSpeed", label: "Tốc độ tối đa khi cuộn nhanh", hint: "Dải poster chạy nhanh nhất bao nhiêu project mỗi giây khi bạn cuộn mạnh.", group: "Cú đẩy",
    path: ["motion", "rail", "push", "maxSpeed"], min: 2, max: 30, step: 0.5 },
  { key: "pushChase", label: "Độ đuổi theo khi cuộn nhanh", hint: "Bị bỏ lại càng xa thì dải chạy càng nhanh: mỗi project bị bỏ lại thêm bấy nhiêu project/giây. 0: chỉ theo lò xo.", group: "Cú đẩy",
    path: ["motion", "rail", "push", "chase"], min: 0, max: 15, step: 0.25 },
  { key: "enterDistance", label: "Số poster chạy qua khi xuất hiện", hint: "Dải chạy vào từ đầu trên qua bấy nhiêu poster rồi dừng ở project đang mở. Ít nhất 4, để màn hình trống lúc bắt đầu.", group: "Lúc xuất hiện",
    path: ["motion", "rail", "enter", "distance"], min: 4, max: 16, step: 1 },
  { key: "enterDuration", label: "Thời gian chạy vào (giây)", hint: "Từ lúc dải bắt đầu chạy đến lúc đứng yên. Chậm dần đều suốt quãng này.", group: "Lúc xuất hiện",
    path: ["motion", "rail", "enter", "duration"], min: 0.6, max: 6, step: 0.1, ms: true },
  { key: "enterAfter", label: "Trễ sau chữ (giây)", hint: "Chữ bắt đầu hiện bao lâu thì dải poster bắt đầu chạy vào.", group: "Lúc xuất hiện",
    path: ["motion", "rail", "enter", "after"], min: 0, max: 3, step: 0.05, ms: true },
  { key: "desktopStep", label: "Quãng cuộn mỗi project (desktop)", hint: "Cuộn bao nhiêu px để sang project kế.", group: "Cuộn",
    path: ["motion", "rail", "desktopRun", "step"], min: 160, max: 900, step: 10 },
  { key: "phoneStep", label: "Quãng cuộn mỗi project (phone)", hint: "Cuộn bao nhiêu px để sang project kế.", group: "Cuộn",
    path: ["motion", "rail", "phoneRun", "step"], min: 120, max: 700, step: 10 },
  { key: "flightSpacing", label: "Khoảng cách giữa các poster", hint: "1: như thiết kế, mỗi poster cách nhau một slot. Lớn hơn: thưa hơn. Nhỏ hơn: dày hơn.", group: "ExtraPoster",
    path: ["motion", "flight", "spacing"], min: 0.5, max: 2.5, step: 0.05 },
  { key: "flightContrast", label: "Chênh tỉ lệ khi xa tâm", hint: "0: như thiết kế. Lớn hơn: poster càng xa giữa màn hình càng nhỏ. 1: tới mép màn hình còn một nửa.", group: "ExtraPoster",
    path: ["motion", "flight", "contrast"], min: 0, max: 3, step: 0.05 },
  { key: "flightFlutter", label: "Độ phấp phới khi dừng", hint: "Sóng chữ S uốn tờ giấy sâu cỡ nào khi đã cuộn hết section. 0: đứng im.", group: "ExtraPoster",
    path: ["motion", "flight", "idle", "amount"], min: 0, max: 1.5, step: 0.05 },
  { key: "flightFlutterHz", label: "Nhịp phấp phới khi dừng", hint: "Số lượt sóng chạy qua tờ giấy mỗi giây. Nhỏ hơn: chậm, êm hơn.", group: "ExtraPoster",
    path: ["motion", "flight", "idle", "hz"], min: 0.04, max: 1.2, step: 0.02 },
];
