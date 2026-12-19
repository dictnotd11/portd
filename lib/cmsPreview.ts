/**
 * The CMS preview: the site opened in the side panel of /keystatic
 * (app/keystatic/preview). The panel names its frame "cms-preview"; the name
 * stays with the frame across its own navigations and never reaches a real
 * visit. In it the page holds still (the head script answers every
 * prefers-reduced-motion question with "reduce", so each section shows its
 * resting state with every word in place), counts nothing in analytics, and
 * opens no owner panel.
 */
export const PREVIEW_NAME = "cms-preview";

export function inCmsPreview(): boolean {
  try {
    return typeof window !== "undefined" && window.name === PREVIEW_NAME;
  } catch {
    return false;
  }
}
