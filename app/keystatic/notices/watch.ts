// Watches what Keystatic sends when you press Save, and what happens after:
// the commit on GitHub, the Vercel build, and the moment the website serves it.
// Keystatic itself says almost nothing about any of this.

import { SITE, buildOf, ghToken, headSha, includedIn, liveSha, rawFetch, short } from "./github";
import { show, dismiss } from "./store";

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

  const posters = items("content/posters.json");
  if (posters && posters.length < 4)
    out.push(
      `Poster: chỉ có ${posters.length} ảnh, mà Hero luôn bay 4 tờ cùng lúc, nên sẽ có tờ trùng ảnh. Nên có từ 4 ảnh trở lên.`,
    );

  const works = items("content/works.json");
  if (works) {
    const holes = works.flatMap((w) =>
      (["year", "kind", "title"] as const).filter((k) => PLACEHOLDER.test(w[k] ?? "")).map((k) => `${w.title || "?"}: ${k === "year" ? "Năm" : k === "kind" ? "Loại" : "Tên"}`),
    );
    if (holes.length) out.push(`Works còn ${holes.length} ô đang là chữ tạm trong ngoặc: ${holes.slice(0, 4).join(", ")}${holes.length > 4 ? "…" : ""}.`);
    const noLink = works.filter((w) => !w.href || w.href === "#").length;
    if (noLink) out.push(`Works: ${noLink} project chưa có link, nút VIEW của chúng sẽ không bấm được.`);
  }

  const services = items("content/services.json");
  if (services) {
    const temp = services.filter((s) => PLACEHOLDER.test(s.title ?? "")).length;
    if (temp) out.push(`Services còn ${temp} dịch vụ có tên tạm trong ngoặc.`);
    const noAlt = services.filter((s) => !s.alt).length;
    if (noAlt) out.push(`Services: ${noAlt} ảnh chưa có mô tả, người dùng trình đọc màn hình sẽ không biết ảnh là gì.`);
  }

  const about = files.get("content/about.json") as { photoAlt?: string } | undefined;
  if (about && !about.photoAlt) out.push("About: ảnh chưa có mô tả.");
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
const POLL = 6_000;
const mmss = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const vercelDeployments = "https://vercel.com/dashboard";

/** Follows `sha` until the website serves it, its build fails, or a newer save replaces it. */
export function track(sha: string, opening = false) {
  if (tracking?.timer) clearTimeout(tracking.timer);
  tracking = { sha, since: Date.now(), slowWarned: false };
  dismiss("deploy-failed");
  const title = opening ? "Bản lưu gần nhất đang được build" : "Đã lưu lên GitHub";
  show({
    id: "deploy",
    tone: "progress",
    title,
    body: ["Website đang build bản mới, thường mất 1–2 phút.", "Bạn cứ sửa tiếp, mỗi lần lưu sau sẽ được nối vào."],
  });

  const tick = async () => {
    const t = tracking;
    if (!t || t.sha !== sha) return;
    try {
      const live = await liveSha();
      if (!live) {
        show({
          id: "deploy",
          tone: "success",
          title: "Đã lưu",
          body: ["Đang chạy CMS trên máy (local), nên không theo dõi được bản deploy."],
        });
        tracking = null;
        return;
      }
      if (await includedIn(sha, live)) {
        show({
          id: "deploy",
          tone: "success",
          title: "Website đã cập nhật",
          body: [`Thay đổi của bạn đang chạy trên web (commit ${short(sha)}).`, "Nếu chưa thấy, tải lại trang web."],
          actions: [{ label: "Xem website", href: `${SITE}/?v=${short(sha)}` }],
        });
        tracking = null;
        return;
      }
      const build = await buildOf(sha);
      if (build.state === "failure") {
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
        tracking = null;
        return;
      }
      if (build.state === "canceled") {
        const head = await headSha();
        if (head !== sha) {
          dismiss("deploy");
          track(head);
          return;
        }
      }
      const waited = Date.now() - t.since;
      if (waited > SLOW_AFTER && !t.slowWarned) {
        t.slowWarned = true;
        show({
          id: "deploy-slow",
          tone: "warning",
          title: "Build lâu hơn bình thường",
          body: [
            `Đã ${mmss(waited)} mà website chưa nhận bản ${short(sha)}.`,
            build.state === "none"
              ? "Vercel chưa nhận commit này. Mở Vercel để xem project có đang tạm dừng deploy không."
              : "Vercel vẫn đang chạy. Mở Vercel để xem tiến trình.",
          ],
          actions: [{ label: "Mở Vercel", href: build.url ?? vercelDeployments }],
        });
      }
      show({
        id: "deploy",
        tone: "progress",
        title,
        body: [`Website đang build bản mới… ${mmss(waited)}`, "Thường mất 1–2 phút. Bạn cứ sửa tiếp."],
      });
    } catch {
      /* network blip: try again next tick */
    }
    if (tracking?.sha === sha) tracking.timer = setTimeout(tick, POLL);
  };
  tracking.timer = setTimeout(tick, 2500);
}

/** On opening the admin: is the last save still building, or did it fail? */
export async function checkOnOpen() {
  try {
    const [live, head] = await Promise.all([liveSha(), headSha()]);
    if (!live || (await includedIn(head, live))) return;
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
      track(head, true);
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

async function onCommitResponse(res: Response, body: string) {
  // A 401 makes Keystatic refresh the token and send the save again; the
  // refresh watcher below speaks only if that refresh fails.
  if (res.status === 401) return;
  const j = (await res.clone().json().catch(() => null)) as {
    data?: { createCommitOnBranch?: { ref?: { target?: { oid?: string } } } };
    errors?: GqlError[];
  } | null;
  const oid = j?.data?.createCommitOnBranch?.ref?.target?.oid;
  if (oid && !j?.errors?.length) {
    dismiss("saving");
    dismiss("save-error");
    track(oid);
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
    `Chi tiết: ${err?.message ?? `HTTP ${res.status}`}`,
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
    if (isCommit) void onCommitResponse(res, body);
    else if (isLocal) onLocalResponse(res, body);
    else if (isRefresh && !res.ok) {
      dismiss("saving");
      sessionExpired();
    }
    return res;
  };
}
