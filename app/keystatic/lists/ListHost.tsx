"use client";

// Puts a list's table (ListAdmin.tsx) inside Keystatic's own page, in place of
// its form: the same menu, header, theme and address, and no page load between
// one entry and the next. Until 2026-12-26 the table was a page of its own that
// Keystatic's form was redirected to: the CMS loaded again and came back white
// in the dark theme (H29).
//
// Keystatic's main panel is its own React tree; the table lives in an element
// added at the panel's end, which Keystatic never touches. lists.css hides the
// form under it and the header's buttons for it.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import ListAdmin, { hasStash } from "./ListAdmin";
import { LISTS, listAt } from "./lists";
import "./lists.css";

export default function ListHost() {
  const [entry, setEntry] = useState<string | null>(null);
  const host = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const el = (host.current = document.createElement("div"));
    el.className = "pa-host";
    // Runs before the browser paints what changed, so the form never shows.
    const sync = () => {
      const at = listAt(location.pathname, location.search);
      const main = document.getElementById("keystatic-main-panel");
      const on = at && main ? at : null;
      if (on) {
        document.documentElement.dataset.cmsList = on;
        if (el.parentElement !== main) main!.appendChild(el);
      } else {
        delete document.documentElement.dataset.cmsList;
        el.remove();
      }
      setEntry(on);
    };
    const mo = new MutationObserver(sync);
    mo.observe(document.body, { subtree: true, childList: true });
    window.addEventListener("popstate", sync);
    sync();
    return () => {
      mo.disconnect();
      window.removeEventListener("popstate", sync);
      delete document.documentElement.dataset.cmsList;
      el.remove();
    };
  }, []);

  // Edits kept while another entry is open are still not saved.
  useEffect(() => {
    const guard = (e: BeforeUnloadEvent) => {
      if (!hasStash()) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, []);

  return entry && host.current ? createPortal(<ListAdmin key={entry} def={LISTS[entry]} />, host.current) : null;
}
