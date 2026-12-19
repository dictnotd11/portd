"use client";

// A small status line on the website, for the owner only: while the last CMS
// save is still on its way to the site, the page you are looking at is the
// old one, and nothing else on it says so. Visitors never see this: it shows
// only in a browser that has signed in to the CMS (the flag the CMS notices
// keep in localStorage), and it asks GitHub nothing otherwise.

import { inCmsPreview } from "@/lib/cmsPreview";
import { useEffect, useState } from "react";
import {
  STEPS,
  headCommit,
  liveSha,
  mmss,
  phaseOf,
  stepOf,
  type Phase,
} from "@/app/keystatic/notices/github";

type View =
  | { kind: "none" }
  | { kind: "pending"; phase: Phase; since: number }
  | { kind: "live"; took: number }
  | { kind: "failed"; url?: string };

const FAST = 5_000;
const IDLE = 90_000;

const isOwner = () => {
  try {
    return localStorage.getItem("cms-was-signed-in") === "1";
  } catch {
    return false;
  }
};

const LINE: Record<Phase, string> = {
  queued: "Chờ Vercel nhận bản lưu",
  building: "Vercel đang build",
  switching: "Đang chuyển sang bản mới",
  canceled: "Vercel đang build",
  live: "Đã lên web",
  failed: "Build lỗi",
};

export default function OwnerDeployStatus() {
  const [view, setView] = useState<View>({ kind: "none" });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!isOwner() || inCmsPreview()) return;
    let timer: ReturnType<typeof setTimeout>;
    let waited = false;
    let stopped = false;

    const check = async () => {
      if (stopped) return;
      if (document.visibilityState !== "visible") {
        timer = setTimeout(check, FAST);
        return;
      }
      let next = IDLE;
      try {
        const live = await liveSha();
        if (!live) return; // not a deployment: nothing to follow
        const head = await headCommit();
        const { phase, build } = await phaseOf(head.sha, live);
        if (phase === "live") {
          if (waited) setView({ kind: "live", took: Date.now() - head.at });
          waited = false;
        } else if (phase === "failed") {
          setView({ kind: "failed", url: build.url });
        } else {
          waited = true;
          setView({ kind: "pending", phase, since: head.at });
          next = FAST;
        }
      } catch {
        /* GitHub or the site did not answer: try again later, say nothing */
      }
      timer = setTimeout(check, next);
    };
    void check();
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        clearTimeout(timer);
        void check();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  useEffect(() => {
    if (view.kind !== "pending") return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [view.kind]);

  if (view.kind === "none") return null;

  const close = () => setView({ kind: "none" });
  const tone = view.kind === "failed" ? "#ff453a" : view.kind === "live" ? "#34c759" : "#0a84ff";

  return (
    <div className="ownerDeploy" data-no-track role="status" aria-live="polite" style={{ borderLeftColor: tone }}>
      <div className="ownerDeploy__text">
        {view.kind === "pending" ? (
          <>
            <strong>
              <span className="ownerDeploy__spin" aria-hidden /> Bản bạn vừa lưu đang lên web · {mmss(now - view.since)}
            </strong>
            <span>
              Bước {stepOf(view.phase) + 1}/{STEPS.length}: {LINE[view.phase]}. Trang này vẫn là bản cũ, thường mất khoảng 1 phút.
            </span>
          </>
        ) : view.kind === "live" ? (
          <>
            <strong>✓ Bản mới đã lên web</strong>
            <span>Sau {mmss(view.took)}. Tải lại trang để xem.</span>
          </>
        ) : (
          <>
            <strong>✕ Bản lưu mới nhất build lỗi</strong>
            <span>Website đang chạy bản cũ. Mở CMS để xem chi tiết và mã commit gửi Claude.</span>
          </>
        )}
        <span className="ownerDeploy__note">Chỉ bạn thấy dòng này.</span>
      </div>
      <div className="ownerDeploy__actions">
        {view.kind === "live" ? (
          <button type="button" onClick={() => location.reload()}>
            Tải lại
          </button>
        ) : view.kind === "failed" ? (
          <a href={view.url ?? "/keystatic"} target="_blank" rel="noreferrer">
            {view.url ? "Xem log" : "Mở CMS"}
          </a>
        ) : null}
        <button type="button" aria-label="Ẩn" onClick={close}>
          ×
        </button>
      </div>
    </div>
  );
}
