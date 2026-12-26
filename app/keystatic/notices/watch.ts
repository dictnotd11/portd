// Watches what Keystatic sends when you press Save, and what happens after:
// the commit on GitHub, and the moment the website shows it.
// Keystatic itself says almost nothing about any of this.

import { ENTRIES } from "../../../lib/sections";
import { SITE, buildOf, ghToken, headCommit, headSha, includedIn, liveNow, mmss, pagesShow, phaseOf, publish, rawFetch, short, stepLines } from "./github";
import { show, dismiss } from "./store";
import type { Problem } from "../../../lib/contentServer";

declare global {
  interface Window {
    __cmsWatch?: boolean;
  }
}

export const state = {
  /** When the last save request left, to tell a blocked Save from a sent one. */
  lastSaveAt: 0,
  sessionWarned: false,
};

// ── Session ────────────────────────────────────────────────────────────────

const SIGNED_IN = "cms-was-signed-in";
const remember = () => {
  try {
    if (ghToken()) localStorage.setItem(SIGNED_IN, "1");
  } catch {
    /* storage blocked: the warning simply never shows */
  }
};
const wasSignedIn = () => {
  try {
    return localStorage.getItem(SIGNED_IN) === "1";
  } catch {
    return false;
  }
};

/**
 * Keystatic also fails a token refresh when nobody has signed in yet, and then
 * shows its own login screen; only a browser that was signed in hears this.
 */
export function sessionExpired() {
  if (state.sessionWarned || !wasSignedIn()) return;
  state.sessionWarned = true;
  show({
    id: "session",
    tone: "error",
    title: "Phiên đăng nhập GitHub đã hết hạn",
    body: [
      "Các lần lưu tiếp theo sẽ không thành công.",
      "Phần đang sửa vẫn được Keystatic giữ làm nháp trên trình duyệt này. Tải lại trang để đăng nhập lại, nháp sẽ được khôi phục.",
    ],
    actions: [{ label: "Tải lại trang", onClick: () => location.reload() }],
  });
}

// ── Content checks on what was just saved ─────────────────────────────────

type Saved = Record<string, unknown>;

const decode = (b64: string) => {
  const bin = atob(b64);
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

/** Pulls the JSON files out of a Keystatic commit request. */
function savedFiles(body: string, base64: boolean): Map<string, Saved> {
  const out = new Map<string, Saved>();
  try {
    const parsed = JSON.parse(body);
    const additions: { path: string; contents: string }[] =
      parsed?.variables?.input?.fileChanges?.additions ?? parsed?.additions ?? [];
    for (const a of additions) {
      if (!a.path?.endsWith(".json")) continue;
      try {
        out.set(a.path, JSON.parse(base64 ? decode(a.contents) : a.contents));
      } catch {
        /* not JSON we can read: skip the checks for it */
      }
    }
  } catch {
    /* body not JSON: no checks */
  }
  return out;
}

const PLACEHOLDER = /^\(.*\)$/;

export function contentWarnings(files: Map<string, Saved>): string[] {
  const out: string[] = [];
  const items = (path: string) => (files.get(path)?.items as Record<string, string>[] | undefined) ?? null;

  const posters = items("content/hero.json");
  if (posters && posters.length < 4)
    out.push(
      `Hero › Posters: chỉ có ${posters.length} ảnh, mà luôn có 4 tờ bay cùng lúc, nên sẽ có tờ trùng ảnh. Nên có từ 4 ảnh trở lên.`,
    );

  const works = items("content/works.json");
  if (works) {
    const holes = works.flatMap((w) =>
      (["year", "kind", "title"] as const).filter((k) => PLACEHOLDER.test(w[k] ?? "")).map((k) => `${w.title || "?"}: ${k === "year" ? "Năm" : k === "kind" ? "Loại" : "Tên"}`),
    );
    if (holes.length) out.push(`Danh sách Project còn ${holes.length} ô đang là chữ tạm trong ngoặc: ${holes.slice(0, 4).join(", ")}${holes.length > 4 ? "…" : ""}.`);
    const NAMES = { intro: "Giới thiệu", scope: "Vai trò", categories: "Thể loại", skills: "Kỹ năng" } as const;
    const empty = works.flatMap((w) =>
      (Object.keys(NAMES) as (keyof typeof NAMES)[])
        .filter((k) => !(w[k] ?? "").trim() || (w[k] ?? "").split("\n").some((l) => PLACEHOLDER.test(l.trim())))
        .map((k) => `${w.title || "?"}: ${NAMES[k]}`),
    );
    if (empty.length) out.push(`09 · Detail: ${empty.length} ô của trang chi tiết còn trống hoặc là chữ tạm: ${empty.slice(0, 4).join(", ")}${empty.length > 4 ? "…" : ""}.`);
    const noPics = (works as unknown as { gallery?: unknown[] }[]).filter((w) => !w.gallery?.length).length;
    if (noPics) out.push(`09 · Detail: ${noPics} project chưa có Ảnh chi tiết, trang của chúng tạm dùng Thumbnail.`);
  }

  const slides = items("content/collectList.json");
  if (slides) {
    const holes = slides.flatMap((w) => ["title", "year", "intro", "categories", "scope", "note", "story"].filter((k) => PLACEHOLDER.test((w[k] ?? "").trim())).map(() => w.title || "?"));
    if (holes.length) out.push(`Danh sách Collect còn ${holes.length} ô đang là chữ tạm trong ngoặc: ${[...new Set(holes)].slice(0, 4).join(", ")}.`);
    const few = (slides as unknown as { title: string; pictures?: unknown[] }[]).filter((w) => (w.pictures?.length ?? 0) < 7);
    if (few.length) out.push(`Danh sách Collect: ${few.length} mục chưa đủ 7 Ảnh theo khung, nên có ảnh hiện hai lần: ${few.slice(0, 3).map((w) => w.title).join(", ")}${few.length > 3 ? "…" : ""}.`);
  }

  const services = items("content/services.json");
  if (services) {
    const temp = services.filter((s) => PLACEHOLDER.test(s.title ?? "")).length;
    if (temp) out.push(`Services › Cards còn ${temp} service có tên tạm trong ngoặc.`);
    const noAlt = services.filter((s) => !s.alt).length;
    if (noAlt) out.push(`Services › Cards: ${noAlt} ảnh chưa có mô tả, người dùng trình đọc màn hình sẽ không biết ảnh là gì.`);
  }

  const about = files.get("content/about.json") as { photoAlt?: string } | undefined;
  if (about && !about.photoAlt) out.push("About › Photo: ảnh chưa có mô tả.");
  return out;
}

function warnContent(files: Map<string, Saved>) {
  const w = contentWarnings(files);
  if (!w.length) return;
  show({
    id: "content",
    tone: "warning",
    title: "Đã lưu, nhưng có chỗ nên xem lại",
    body: w,
  });
}

// ── Deploy tracking ───────────────────────────────────────────────────────

let tracking: { sha: string; since: number; slowWarned: boolean; timer?: ReturnType<typeof setTimeout> } | null = null;

const SLOW_AFTER = 6 * 60_000;
const POLL = 5_000;
const vercelDeployments = "https://vercel.com/dashboard";

// The tab's title carries the wait too, so it shows while you are in another tab.
let baseTitle: string | null = null;
let titleReset: ReturnType<typeof setTimeout> | undefined;
function tabTitle(text: string | null, holdMs = 0) {
  if (typeof document === "undefined") return;
  baseTitle ??= document.title;
  clearTimeout(titleReset);
  document.title = text ? `${text} · ${baseTitle}` : baseTitle;
  if (text && holdMs) titleReset = setTimeout(() => tabTitle(null), holdMs);
}

/** content/works.json → "Danh sách Project", as the CMS menu has it. */
const titleOfFile = (file: string) => Object.values(ENTRIES).find((e) => e.file === file)?.title ?? file;

const PHASE_LINE = {
  queued: "Chờ Vercel nhận bản lưu",
  building: "Vercel đang build website",
  switching: "Build xong, đang chuyển website sang bản mới",
  canceled: "Vercel đang build website",
} as const;

const UP = ["Đã lưu lên GitHub", "Website nhận nội dung mới", "Các trang hiện nội dung mới"];
const upLines = (at: number) => UP.map((label, i) => `${i < at ? "✓" : i === at ? "●" : "○"} ${i + 1}. ${label}`);

const WRONG: Record<Problem["what"], string> = {
  empty: "đang trống mà bắt buộc phải có",
  long: "dài hơn chỗ dành cho nó",
  missing: "trỏ tới một ảnh không có",
  unknown: "là ô mà CMS không biết",
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** How long the site may take before the save is followed as a build instead. */
const GIVE_UP = 60_000;

/**
 * Follows `sha` to the website. The site takes the content itself, in
 * seconds (lib/contentServer.ts), and "đã cập nhật" is said only once its
 * pages carry it. A save it cannot take that way waits for Vercel's build.
 */
export async function track(sha: string, opening = false, since = Date.now()) {
  if (tracking?.timer) clearTimeout(tracking.timer);
  const own = (tracking = { sha, since, slowWarned: false } as NonNullable<typeof tracking>);
  dismiss("deploy-failed");
  dismiss("deploy-slow");
  const began = Date.now();
  const title = opening ? "Bản lưu gần nhất chưa lên website" : "Đã lưu · website đang cập nhật";
  const progress = (at: number) => show({ id: "deploy", tone: "progress", title, body: [...upLines(at), "Thường mất vài giây. Bạn cứ sửa tiếp."] });
  progress(1);
  while (tracking === own && Date.now() - began < GIVE_UP) {
    try {
      const up = await publish(sha);
      if (tracking !== own) return;
      if (up.state === "build") break;
      if (up.state === "local") {
        tracking = null;
        return show({ id: "deploy", tone: "success", title: "Đã lưu", body: ["Đang chạy CMS trên máy (local), nên không theo dõi được website."] });
      }
      if (up.state === "refused") {
        tracking = null;
        dismiss("deploy");
        return show({
          id: "deploy-failed",
          tone: "error",
          title: "Đã lưu, nhưng website chưa nhận: có ô chưa đúng",
          body: [
            ...up.problems.slice(0, 4).map((p) => `${titleOfFile(p.file)}: ${p.label} (${p.here}) ${WRONG[p.what]}.`),
            "Website vẫn chạy bản cũ. Sửa ô này rồi bấm Lưu lần nữa.",
          ],
        });
      }
      progress(2);
      for (let i = 0; i < 8 && tracking === own; i++) {
        if (await pagesShow(up.sha)) {
          if (tracking !== own) return;
          tracking = null;
          show({
            id: "deploy",
            tone: "success",
            title: "Website đã cập nhật",
            body: [
              ...upLines(UP.length),
              opening ? "Tải lại trang web là thấy." : `Lên web sau ${((Date.now() - since) / 1000).toFixed(1).replace(".", ",")} giây. Tải lại trang web là thấy.`,
              ...(up.pictures ? ["Ảnh mới đang hiện bản gốc. Bản nhẹ hơn tự thay vào sau khoảng 1 phút."] : []),
            ],
            actions: [{ label: "Xem website", href: `${SITE}/?v=${short(sha)}` }],
          });
          tabTitle("✓ Đã cập nhật web", 15000);
          return;
        }
        await wait(700);
      }
    } catch {
      await wait(2000); // GitHub or the site did not answer: ask again
    }
  }
  if (tracking === own) trackBuild(sha, opening, since);
}

/** Follows `sha` step by step until the website serves it, its build fails, or a newer save replaces it. */
function trackBuild(sha: string, opening = false, since = Date.now()) {
  if (tracking?.timer) clearTimeout(tracking.timer);
  tracking = { sha, since, slowWarned: false };
  dismiss("deploy-failed");
  dismiss("deploy-slow");
  const title = opening ? "Bản lưu gần nhất chưa lên website" : "Đã lưu · website đang cập nhật";
  const progress = (phase: keyof typeof PHASE_LINE, waited: number) => {
    show({
      id: "deploy",
      tone: "progress",
      title,
      body: [
        ...stepLines(phase),
        `${PHASE_LINE[phase]} · ${mmss(waited)} (thường khoảng 1 phút)`,
        "Website vẫn đang chạy bản cũ cho tới bước 4. Bạn cứ sửa tiếp.",
      ],
    });
    tabTitle(`⏳ ${mmss(waited)} đang cập nhật web`);
  };
  progress("queued", Date.now() - since);

  const tick = async () => {
    const t = tracking;
    if (!t || t.sha !== sha) return;
    const waited = Date.now() - t.since;
    try {
      const live = await liveNow();
      if (!live) {
        show({
          id: "deploy",
          tone: "success",
          title: "Đã lưu",
          body: ["Đang chạy CMS trên máy (local), nên không theo dõi được bản deploy."],
        });
        tabTitle(null);
        tracking = null;
        return;
      }
      const { phase, build } = await phaseOf(sha, live);
      if (phase === "live") {
        show({
          id: "deploy",
          tone: "success",
          title: "Website đã cập nhật",
          body: [...stepLines("live"), `Lên web sau ${mmss(Date.now() - t.since)}. Tải lại trang web là thấy.`],
          actions: [{ label: "Xem website", href: `${SITE}/?v=${short(sha)}` }],
        });
        tabTitle("✓ Đã cập nhật web", 15000);
        tracking = null;
        return;
      }
      if (phase === "failed") {
        dismiss("deploy");
        show({
          id: "deploy-failed",
          tone: "error",
          title: "Build lỗi: website vẫn chạy bản cũ",
          body: [
            `Thay đổi đã nằm trên GitHub (commit ${short(sha)}) nhưng Vercel build không qua, nên web chưa đổi.`,
            "Gửi Claude mã commit này để sửa. Nội dung bạn vừa lưu không mất.",
          ],
          actions: [
            ...(build.url ? [{ label: "Xem log trên Vercel", href: build.url }] : []),
            { label: `Copy mã ${short(sha)}`, onClick: () => navigator.clipboard?.writeText(sha) },
          ],
        });
        tabTitle("✕ Build lỗi", 0);
        tracking = null;
        return;
      }
      if (phase === "canceled") {
        const head = await headSha();
        if (head !== sha) {
          void track(head, opening, t.since);
          return;
        }
      }
      if (waited > SLOW_AFTER && !t.slowWarned) {
        t.slowWarned = true;
        show({
          id: "deploy-slow",
          tone: "warning",
          title: "Build lâu hơn bình thường",
          body: [
            `Đã ${mmss(waited)} mà website chưa nhận bản ${short(sha)}.`,
            phase === "queued"
              ? "Vercel chưa nhận commit này. Mở Vercel để xem project có đang tạm dừng deploy không."
              : "Vercel vẫn đang chạy. Mở Vercel để xem tiến trình.",
          ],
          actions: [{ label: "Mở Vercel", href: build.url ?? vercelDeployments }],
        });
      }
      progress(phase, waited);
    } catch {
      progress("queued", waited);
    }
    if (tracking?.sha === sha) tracking.timer = setTimeout(tick, POLL);
  };
  tracking.timer = setTimeout(tick, 1500);
}

/** On opening the admin: is the last save still building, or did it fail? */
export async function checkOnOpen() {
  try {
    const [live, headInfo] = await Promise.all([liveNow(), headCommit()]);
    const head = headInfo.sha;
    if (!live || (await includedIn(head, live.whole ? live.content : live.sha))) return;
    const build = await buildOf(head);
    if (build.state === "failure") {
      show({
        id: "deploy-failed",
        tone: "error",
        title: "Lần lưu gần nhất chưa lên website",
        body: [
          `Bản ${short(head)} trên GitHub build lỗi, nên web vẫn chạy bản cũ.`,
          "Bạn vẫn sửa và lưu được, nhưng sẽ không lên web cho đến khi lỗi được sửa. Gửi Claude mã commit này.",
        ],
        actions: [
          ...(build.url ? [{ label: "Xem log trên Vercel", href: build.url }] : []),
          { label: `Copy mã ${short(head)}`, onClick: () => navigator.clipboard?.writeText(head) },
        ],
      });
    } else {
      void track(head, true, headInfo.at);
    }
  } catch {
    /* no answer from GitHub or the site: say nothing rather than guess */
  }
}

// ── The save watcher ──────────────────────────────────────────────────────

type GqlError = { type?: string; message?: string };

function saveFailed(title: string, body: string[], actions?: { label: string; onClick?: () => void; href?: string }[]) {
  dismiss("saving");
  show({ id: "save-error", tone: "error", title, body, actions });
}

/**
 * `text` is the response body, read before Keystatic got the response back:
 * urql aborts its request the moment it has read the body itself, and a copy
 * read after that comes back empty. An empty or unreadable body on a 2xx is
 * not a refusal — GitHub only refuses with `errors` or a non-2xx status.
 */
async function onCommitResponse(status: number, text: string | null, body: string) {
  // A 401 makes Keystatic refresh the token and send the save again; the
  // refresh watcher below speaks only if that refresh fails.
  if (status === 401) return;
  let j: {
    data?: { createCommitOnBranch?: { ref?: { target?: { oid?: string } } } };
    errors?: GqlError[];
  } | null = null;
  try {
    j = text ? JSON.parse(text) : null;
  } catch {
    j = null;
  }
  const ok = status >= 200 && status < 300;
  if (ok && !j?.errors?.length) {
    dismiss("saving");
    dismiss("save-error");
    let oid = j?.data?.createCommitOnBranch?.ref?.target?.oid;
    if (!oid) {
      try {
        const h = await headCommit();
        oid = h.sha;
      } catch {
        /* fall through: no commit to follow */
      }
    }
    if (oid) void track(oid, false, state.lastSaveAt || Date.now());
    else show({ id: "deploy", tone: "success", title: "Đã lưu lên GitHub", body: ["Website sẽ cập nhật sau ít giây."] });
    warnContent(savedFiles(body, true));
    return;
  }
  const err = j?.errors?.[0];
  // Keystatic retries a stale save itself, or opens its own conflict dialog,
  // which the page watcher explains.
  if (err?.type === "STALE_DATA") return;
  if (err?.type === "FORBIDDEN" || /not accessible by integration/i.test(err?.message ?? ""))
    return saveFailed("Chưa lưu được: app CMS không có quyền ghi vào repo", [
      "GitHub App portfolio-2026-cms chưa được cài vào repo dictnotd11/portd, hoặc đã bị gỡ.",
      "Cài lại app, rồi bấm Save lần nữa. Phần đang sửa vẫn còn.",
    ], [{ label: "Cài app vào repo", href: "https://github.com/apps/portfolio-2026-cms/installations/new" }]);
  if (err?.type === "BRANCH_PROTECTION_RULE_VIOLATION" || /rule violations/i.test(err?.message ?? ""))
    return saveFailed("Chưa lưu được: nhánh main đang bị khoá", [
      "Repo có luật bảo vệ nhánh main nên CMS không ghi thẳng vào được. Đừng tạo branch mới: website chỉ lấy nội dung từ main.",
      "Báo Claude để gỡ luật này.",
    ]);
  saveFailed("Chưa lưu được", [
    "GitHub từ chối lần lưu này. Phần đang sửa vẫn còn, bạn bấm Save lần nữa.",
    `Chi tiết: ${err?.message ?? `HTTP ${status}`}`,
  ]);
}

function onLocalResponse(res: Response, body: string) {
  dismiss("saving");
  if (!res.ok)
    return saveFailed("Chưa lưu được vào file trên máy", [`Server local trả lỗi ${res.status}. Xem cửa sổ Terminal đang chạy npm run dev.`]);
  show({ id: "deploy", tone: "success", title: "Đã lưu vào file trên máy", body: ["Đây là chế độ local: thay đổi nằm trong thư mục content/, chưa lên web cho đến khi commit và push."] });
  warnContent(savedFiles(body, false));
}

if (typeof window !== "undefined" && !window.__cmsWatch) {
  window.__cmsWatch = true;
  remember();
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const body = typeof init?.body === "string" ? init.body : "";
    const isCommit = url.startsWith("https://api.github.com/graphql") && body.includes("createCommitOnBranch");
    const isLocal = url.endsWith("/api/keystatic/update") && (init?.method ?? "GET").toUpperCase() === "POST";
    const isRefresh = url.includes("/api/keystatic/github/refresh-token");

    if (isCommit || isLocal) {
      state.lastSaveAt = Date.now();
      show({ id: "saving", tone: "progress", title: "Đang lưu…" });
    }
    let res: Response;
    try {
      res = await rawFetch(input, init);
    } catch (e) {
      if (isCommit || isLocal)
        saveFailed("Chưa lưu được: mất kết nối", [
          "Không gửi được tới GitHub. Kiểm tra mạng, rồi bấm Save lần nữa.",
          "Đừng tải lại trang khi chưa lưu xong. Phần đang sửa vẫn còn.",
        ]);
      throw e;
    }
    if (res.ok) remember();
    if (isCommit) {
      // Read our copy in full before Keystatic gets the response (see onCommitResponse).
      const text = await res.clone().text().catch(() => null);
      void onCommitResponse(res.status, text, body);
    }
    else if (isLocal) onLocalResponse(res, body);
    else if (isRefresh && !res.ok) {
      dismiss("saving");
      sessionExpired();
    }
    return res;
  };
}
