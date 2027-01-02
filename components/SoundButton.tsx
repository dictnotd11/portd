"use client";

import { useSyncExternalStore } from "react";
import Roll from "./Roll";
import { onSound, setSound, soundOn } from "@/lib/sound";
import { words } from "@/lib/content";

/**
 * SOUND ON / SOUND OFF, under Go to on every page (owner, 2027-01-02). Written
 * as every red button; its word says how things are, and a press turns it.
 */
export default function SoundButton({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  const on = useSyncExternalStore(onSound, soundOn, () => false);
  return (
    <span className={`tab soundTab ${className}`.trim()} data-block="nav" data-field={on ? "site.nav.soundOn" : "site.nav.soundOff"} style={style}>
      <button type="button" className="label tabLink" data-sound data-click="SOUND" onClick={() => setSound(!on)}>
        <Roll>{on ? words.site.nav.soundOn : words.site.nav.soundOff}</Roll>
      </button>
    </span>
  );
}
