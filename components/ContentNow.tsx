"use client";

import { takeContent } from "@/lib/contentNow";

/**
 * Round everything the site draws: before any of it is drawn, the content is
 * the one the server has just read (lib/contentNow.ts). In the browser it is
 * already so, and nothing happens.
 */
export default function ContentNow({ children }: { children: React.ReactNode }) {
  takeContent();
  return children;
}
