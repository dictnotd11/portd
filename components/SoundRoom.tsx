"use client";

import { useEffect } from "react";
import { play, wake } from "@/lib/sound";
import { tokens } from "@/lib/tokens";

const C = tokens.motion.cursor;
/** What the cursor wraps (components/Cursor.tsx); the grey tab and the owner's panels stay silent. */
const WRAP = "a, button, [role='button'], .label";
const OFF = "[data-cursor='plain'], [data-cursor='off'], [data-no-track], [data-sound]";

/**
 * The sounds of every button, on both boards, from one place: a press, and the
 * lens opening over it with a mouse. The rest sound where they move (lib/sound.ts).
 */
export default function SoundRoom() {
  useEffect(() => {
    const button = (e: Event) => {
      const el = (e.target as Element | null)?.closest?.<HTMLElement>(WRAP);
      return el && !el.closest(OFF) ? el : null;
    };
    const press = (e: MouseEvent) => {
      wake();
      if (button(e)) play("press");
    };
    const over = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.buttons) return;
      const el = (e.target as Element | null)?.closest?.<HTMLElement>(WRAP);
      if (!el || el.contains(e.relatedTarget as Node | null) || el.closest("[data-cursor='plain'], [data-cursor='off'], [data-no-track]")) return;
      // Wider or taller than the lens goes: the cursor only swells there.
      const r = el.getBoundingClientRect();
      if (r.width <= C.wrapMaxWidth && r.height <= C.wrapMaxHeight) play("hover");
    };
    document.addEventListener("click", press, true);
    document.addEventListener("pointerdown", wake, true);
    document.addEventListener("keydown", wake, true);
    document.addEventListener("pointerover", over, true);
    return () => {
      document.removeEventListener("click", press, true);
      document.removeEventListener("pointerdown", wake, true);
      document.removeEventListener("keydown", wake, true);
      document.removeEventListener("pointerover", over, true);
    };
  }, []);
  return null;
}
