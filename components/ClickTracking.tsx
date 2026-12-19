"use client";

import { inCmsPreview } from "@/lib/cmsPreview";
import { useEffect } from "react";
import { track } from "@vercel/analytics";
import { sectionOf } from "@/lib/sections";

/**
 * Counts every click on a button or link, by the words on it.
 *
 * One listener on the document rather than a handler in every button: the
 * red buttons, the tabs and the mail links are drawn by several components
 * on two boards, and a new one is counted without anyone remembering to.
 *
 * Each click is sent to Vercel Web Analytics as the event "Click" with two
 * keys (the most a Pro plan keeps per event):
 *   label  the words on it, or its data-click when the words alone are not
 *          enough (every project's button just says VIEW)
 *   where  the section it sits in and the board, e.g. "works · phone"
 *
 * A button with no case study yet (aria-disabled) is counted too: a click on
 * it is a reader asking for something the site does not have yet.
 */

// The phone board's sections carry their own names; both boards report under one.
function labelOf(el: HTMLElement): string {
  const named = el.dataset.click || el.getAttribute("aria-label");
  if (named) return named;
  // The address is drawn three ways (a sentence, a broken line, in full);
  // every mail link counts as one button.
  if (el.getAttribute("href")?.startsWith("mailto:")) return "EMAIL";
  // A rolling label sets its word twice; read the first copy only.
  const face = el.querySelector<HTMLElement>(".rollFace");
  return (face ?? el).innerText.replace(/\s+/g, " ").trim().slice(0, 80) || "(no text)";
}

function whereOf(el: HTMLElement): string {
  const sec = el.closest<HTMLElement>("[data-section]")?.dataset.section ?? "page";
  const phone = sec.startsWith("m-") || (sec === "hero" && !!el.closest(".msec"));
  // Phone sections are m-<id>, the same ids as desktop (design/site.yaml).
  const name = sectionOf(sec);
  return `${name} · ${phone ? "phone" : "desktop"}`;
}

export default function ClickTracking() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>(
        'a, button, [role="button"], .label[aria-disabled="true"]',
      );
      // Owner-only tools on the page (the deploy status) are not visitor clicks.
      if (!el || el.closest("[data-no-track]")) return;
      if (!inCmsPreview()) track("Click", { label: labelOf(el), where: whereOf(el) });
    };
    // Capture: a section's own handler stopping the click must not hide it.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
