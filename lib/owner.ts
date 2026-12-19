/**
 * Is the person looking at the site its owner? For the owner's tuning panels.
 *
 * Owner, 2026-12-17: "I can tune the effects on the site, so anyone who visits
 * can too?" They could see the panels: a panel opened for whoever had
 * `cms-was-signed-in` in their own localStorage, or added ?tune to the URL.
 * Nobody else could save (Lưu needs a GitHub sign-in with push rights to the
 * repo), and a visitor's drafts lived only in their own browser, but the
 * panels were there to play with. Now a panel opens only after GitHub itself
 * says the signed-in account may push to the repo: the same sign-in the CMS
 * uses, checked once per visit. ?tune is gone. A visitor makes no request at
 * all: the check starts only in a browser that has signed in to /keystatic.
 */
import { REPO, ghToken } from "../app/keystatic/notices/github";
import { inCmsPreview } from "./cmsPreview";

const KEY = "portd.owner";

/** What this visit already knows, without asking: drafts may apply only then. */
export function knownOwner(): boolean {
  if (inCmsPreview()) return false;
  try { return sessionStorage.getItem(KEY) === "1"; } catch { return false; }
}

let asked: Promise<boolean> | null = null;

/** Asks GitHub once per visit whether the signed-in account can push to the site's repo. */
export function isOwner(): Promise<boolean> {
  if (inCmsPreview()) return Promise.resolve(false);
  if (asked) return asked;
  asked = (async () => {
    try {
      const was = sessionStorage.getItem(KEY);
      if (was === "1" || was === "0") return was === "1";
      if (localStorage.getItem("cms-was-signed-in") !== "1") return false;
      let t = ghToken();
      if (!t) {
        // Keystatic's own refresh; the long-lived token is an httpOnly cookie.
        const res = await fetch("/api/keystatic/github/refresh-token", { method: "POST" }).catch(() => null);
        t = res?.ok ? ghToken() : null;
      }
      if (!t) return false; // signed out: ask again on the next visit
      const res = await fetch(`https://api.github.com/repos/${REPO}`, { headers: { authorization: `Bearer ${t}` } });
      if (!res.ok) return false;
      const body = (await res.json()) as { permissions?: { push?: boolean } };
      const ok = body.permissions?.push === true;
      sessionStorage.setItem(KEY, ok ? "1" : "0");
      return ok;
    } catch {
      return false;
    }
  })();
  return asked;
}
