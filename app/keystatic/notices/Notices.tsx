"use client";

// What the CMS tells you after each thing you do. Keystatic on its own says
// almost nothing: no word when a save lands, none about the website build, an
// English one-liner at the top of the form when a save fails. This layer sits
// beside the admin (app/keystatic/layout.tsx) and speaks in Vietnamese.
//
// Cases, by where they come from:
//   save request (watch.ts)    saving · saved · offline · session expired ·
//                              app not installed · main locked · other refusal
//   after a save (watch.ts)    building · live · build failed · slow build ·
//                              replaced by a newer save · content to review
//   opening the admin          last save still building / failed
//   the page (here)            Save blocked by empty fields · nothing to save ·
//                              unsaved changes (pill + leave guard) · conflict
//                              dialog · editing a branch other than main ·
//                              offline / back online · each picture chosen

import { useEffect, useState, useSyncExternalStore } from "react";
import config from "../../../keystatic.config";
import { ENTRIES, fieldsOf, titleOf, type Field } from "../../../lib/sections";
import { BRANCH } from "./github";
import { dismiss, getToasts, show, subscribe, type Toast } from "./store";
import { checkOnOpen, state } from "./watch";

// ── Pictures ──────────────────────────────────────────────────────────────

export type Profile = { name: string; shape: "landscape" | "portrait"; ratio?: number; minW: number };

/** The rules of one picture field, from its `picture` in design/site.yaml. */
export const profileOf = (f: Field, name = f.label): Profile | undefined =>
  f.picture ? { name, shape: f.picture.shape, ratio: f.picture.ratio, minW: f.picture.minWidth } : undefined;

// Keyed by the CMS entry (the singleton in the URL): the rules of its picture
// field, written in design/site.yaml (`picture`), named by the block it shows in.
const PROFILES: Record<string, Profile> = Object.fromEntries(
  Object.keys(ENTRIES).flatMap((id) => {
    const pic = Object.values(fieldsOf(id)).find((f) => f.type === "image" && f.picture);
    return pic?.picture ? [[id, { name: pic.where[0]?.name ?? titleOf(id), shape: pic.picture.shape, ratio: pic.picture.ratio, minW: pic.picture.minWidth }]] : [];
  }),
);

// One array for the server snapshot: a fresh [] each render loops React.
const noToasts: Toast[] = [];

const KB = 1024;
const size = (b: number) => (b >= KB * KB ? `${(b / KB / KB).toFixed(1)} MB` : `${Math.round(b / KB)} KB`);

async function dimensions(file: File): Promise<{ w: number; h: number } | null> {
  try {
    const bmp = await createImageBitmap(file);
    const d = { w: bmp.width, h: bmp.height };
    bmp.close();
    return d;
  } catch {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        resolve({ w: img.naturalWidth, h: img.naturalHeight });
        URL.revokeObjectURL(url);
      };
      img.onerror = () => {
        resolve(null);
        URL.revokeObjectURL(url);
      };
      img.src = url;
    });
  }
}

/** `part` is the CMS entry (its first picture field's rules), or a field's own rules. */
export async function checkPicture(file: File, part: string | Profile | null) {
  const p = typeof part === "string" ? PROFILES[part] : (part ?? undefined);
  const label = file.name.length > 40 ? `${file.name.slice(0, 37)}…` : file.name;

  if (!file.type.startsWith("image/")) {
    show({ tone: "error", title: `${label} không phải là ảnh`, body: ["Chọn file JPG, PNG hoặc WebP."] });
    return;
  }

  const problems: string[] = [];
  let tone: Toast["tone"] = "success";
  const worse = (t: "info" | "warning") => {
    if (t === "warning" || tone === "success") tone = t;
  };

  if (file.size > 2 * KB * KB) {
    problems.push(`Nặng ${size(file.size)}: trang sẽ tải chậm, nhất là trên điện thoại. Nên nén xuống dưới 300 KB.`);
    worse("warning");
  } else if (file.size > 500 * KB) {
    problems.push(`Nặng ${size(file.size)}. Nén xuống dưới 300 KB thì trang tải nhanh hơn.`);
    worse("info");
  }
  if (file.type === "image/png" && file.size > 300 * KB) {
    problems.push("Ảnh PNG: xuất lại dạng WebP hoặc JPG sẽ nhẹ hơn nhiều mà gần như không khác.");
    worse("info");
  }

  const d = file.type === "image/svg+xml" ? null : await dimensions(file);
  if (d && p) {
    const r = d.w / d.h;
    if (p.shape === "portrait" && r > 1) {
      problems.push(`${p.name} cần ảnh dọc, ảnh này ngang (${d.w}×${d.h}). Hai bên ảnh sẽ bị cắt mất khá nhiều.`);
      worse("warning");
    }
    if (p.shape === "landscape" && p.ratio) {
      const off = Math.abs(r - p.ratio) / p.ratio;
      if (r < 1) {
        problems.push(`${p.name} cần ảnh ngang tỉ lệ khoảng ${p.ratio.toFixed(2)}:1, ảnh này dọc (${d.w}×${d.h}). Phần trên và dưới sẽ bị cắt mất nhiều.`);
        worse("warning");
      } else if (off > 0.1) {
        const want = Math.round(d.w / p.ratio);
        problems.push(
          `Tỉ lệ ${r.toFixed(2)}:1, khung cần khoảng ${p.ratio.toFixed(2)}:1. Ảnh sẽ bị cắt ${r > p.ratio ? "hai bên" : "trên dưới"} cho vừa. Cắt sẵn về ${d.w}×${want} để tự chọn phần giữ lại.`,
        );
        worse("warning");
      }
    }
    if (d.w < p.minW) {
      problems.push(`Rộng ${d.w}px, nhỏ hơn ${p.minW}px nên trên màn hình lớn sẽ bị mờ.`);
      worse("warning");
    }
  }

  show({
    tone,
    title: problems.length ? `Ảnh ${label}: nên xem lại trước khi lưu` : `Ảnh ${label} đạt chuẩn`,
    body: problems.length
      ? [...problems, "Ảnh vẫn được nhận. Nếu muốn đổi, chọn ảnh khác trước khi bấm Save."]
      : [d ? `${d.w}×${d.h}, ${size(file.size)}.` : size(file.size)],
  });
}

// ── The page ──────────────────────────────────────────────────────────────

const partOf = (path: string) => path.match(/\/singleton\/([^/?#]+)/)?.[1] ?? null;
const branchOf = (path: string) => {
  const m = path.match(/^\/keystatic\/branch\/([^/]+)/);
  return m ? decodeURIComponent(m[1]) : null;
};

const textIs = (sel: string, text: string) =>
  [...document.querySelectorAll(sel)].some((el) => el.textContent?.trim() === text);

const hasUnsaved = () => textIs("span, div", "Unsaved");

function invalidFields(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[aria-invalid="true"]')].filter((el) => el.offsetParent !== null);
}

const CONFLICT = /updated since it was opened|Create a new branch to save changes/i;

function useWatchPage() {
  const [unsaved, setUnsaved] = useState(false);

  useEffect(() => {
    const github = config.storage.kind === "github";
    if (github) void checkOnOpen();

    // Unsaved changes, the conflict dialog and the branch, read off the page.
    let conflictShown = false;
    let lastBranch: string | null | undefined;
    let raf = 0;
    const read = () => {
      raf = 0;
      // Works is edited in the Projects table; ?classic keeps Keystatic's form.
      if (/\/singleton\/works\/?$/.test(location.pathname) && !location.search.includes("classic")) {
        location.replace("/keystatic/projects");
        return;
      }
      setUnsaved(hasUnsaved());

      const dialog = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].some((d) =>
        CONFLICT.test(d.textContent ?? ""),
      );
      if (dialog && !conflictShown) {
        conflictShown = true;
        dismiss("saving");
        show({
          id: "conflict",
          tone: "error",
          title: "Mục này vừa được lưu ở nơi khác",
          body: [
            "Có thể CMS đang mở ở hai tab, hoặc mục này vừa được sửa từ máy khác.",
            "Đừng bấm tạo branch mới: website chỉ lấy nội dung từ main, lưu vào branch khác sẽ không lên web.",
            "Copy phần bạn vừa sửa, bấm Cancel, tải lại trang, dán lại rồi Save.",
          ],
          actions: [{ label: "Tải lại trang", onClick: () => location.reload() }],
        });
      }
      if (!dialog) conflictShown = false;

      const branch = branchOf(location.pathname);
      if (branch !== lastBranch) {
        lastBranch = branch;
        if (branch && branch !== BRANCH) {
          show({
            id: "branch",
            tone: "warning",
            sticky: true,
            title: `Đang sửa trên branch ${branch}`,
            body: ["Lưu ở đây sẽ không lên website. Website chỉ lấy nội dung từ main."],
            actions: [{ label: "Về main", href: location.pathname.replace(/^\/keystatic\/branch\/[^/]+/, `/keystatic/branch/${BRANCH}`) }],
          });
        } else dismiss("branch");
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    const mo = new MutationObserver(schedule);
    mo.observe(document.body, { subtree: true, childList: true, characterData: true });
    read();

    // A Save that Keystatic held back because a field is empty or wrong.
    const afterSave = (at: number) =>
      setTimeout(() => {
        if (state.lastSaveAt >= at) return;
        if (!hasUnsaved()) {
          show({ id: "nothing", tone: "info", title: "Chưa có gì thay đổi để lưu" });
          return;
        }
        const bad = invalidFields();
        if (bad.length) {
          bad[0].scrollIntoView({ block: "center", behavior: "smooth" });
          bad[0].focus({ preventScroll: true });
        }
        show({
          id: "blocked",
          tone: "warning",
          title: "Chưa lưu: còn ô chưa hợp lệ",
          body: bad.length
            ? [`${bad.length} ô viền đỏ đang trống hoặc sai định dạng. Đã cuộn tới ô đầu tiên.`, "Điền xong rồi bấm Save lại."]
            : [
                "Có ô bắt buộc đang trống, có thể nằm trong một mục của danh sách.",
                "Mở từng mục có dấu báo lỗi, điền đủ rồi bấm Save lại.",
              ],
        });
      }, 700);

    const onClick = (e: MouseEvent) => {
      const b = (e.target as Element | null)?.closest("button");
      if (b && b.textContent?.trim() === "Save") afterSave(Date.now());
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s" && location.pathname.includes("/singleton/"))
        afterSave(Date.now());
    };

    // Pictures, as they are picked or dropped.
    const onFiles = (files: FileList | null | undefined) => {
      const part = partOf(location.pathname);
      [...(files ?? [])].forEach((f) => void checkPicture(f, part));
    };
    const onChange = (e: Event) => {
      const t = e.target as HTMLInputElement | null;
      // A page that checks its own pictures (the Projects table) says so.
      if (t?.type === "file" && !t.closest("[data-own-check]")) onFiles(t.files);
    };
    const onDrop = (e: DragEvent) => {
      if (!(e.target as Element | null)?.closest?.("[data-own-check]")) onFiles(e.dataTransfer?.files);
    };

    // The network.
    const offline = () =>
      show({
        id: "net",
        tone: "error",
        title: "Mất kết nối mạng",
        body: ["Bấm Save lúc này sẽ không lưu được.", "Đừng tải lại trang. Phần đang sửa vẫn còn, có mạng lại thì Save."],
      });
    const online = () => show({ id: "net", tone: "success", title: "Đã có mạng lại", body: ["Có thể bấm Save."] });

    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("change", onChange, true);
    document.addEventListener("drop", onDrop, true);
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    if (!navigator.onLine) offline();
    return () => {
      mo.disconnect();
      cancelAnimationFrame(raf);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("change", onChange, true);
      document.removeEventListener("drop", onDrop, true);
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
    };
  }, []);

  // Leaving with changes not saved: Keystatic keeps a draft in this browser,
  // but nothing reaches the website until Save.
  useEffect(() => {
    if (!unsaved) return;
    const guard = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [unsaved]);

  return unsaved;
}

// ── View ──────────────────────────────────────────────────────────────────

const ICON: Record<Toast["tone"], string> = {
  info: "i",
  success: "✓",
  warning: "!",
  error: "✕",
  progress: "",
};

export default function Notices() {
  const toasts = useSyncExternalStore(subscribe, getToasts, () => noToasts);
  const unsaved = useWatchPage();
  const mac = typeof navigator !== "undefined" && /Mac/.test(navigator.platform);

  return (
    <div className="cmsNotices">
      <div className="cmsNotices__stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`cmsToast cmsToast--${t.tone}`} role={t.tone === "error" ? "alert" : "status"}>
            <span className="cmsToast__icon" aria-hidden>
              {t.tone === "progress" ? <span className="cmsToast__spin" /> : ICON[t.tone]}
            </span>
            <div className="cmsToast__text">
              <strong>{t.title}</strong>
              {t.body?.map((line, i) => <p key={i}>{line}</p>)}
              {t.actions?.length ? (
                <div className="cmsToast__actions">
                  {t.actions.map((a) =>
                    a.href ? (
                      <a key={a.label} href={a.href} target={a.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
                        {a.label}
                      </a>
                    ) : (
                      <button key={a.label} type="button" onClick={a.onClick}>
                        {a.label}
                      </button>
                    ),
                  )}
                </div>
              ) : null}
            </div>
            <button type="button" className="cmsToast__close" aria-label="Đóng thông báo" onClick={() => dismiss(t.id)}>
              ×
            </button>
          </div>
        ))}
      </div>
      {unsaved ? (
        <div className="cmsPill" role="status">
          Có thay đổi chưa lưu · {mac ? "⌘S" : "Ctrl+S"} hoặc bấm Save
        </div>
      ) : null}
    </div>
  );
}
