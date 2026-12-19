import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import sections from "@/design/sections.json";
import shots from "@/design/map.json";
import MapCanvas, { type Sections, type Shots } from "./MapCanvas";

/**
 * /map — every section and block of both boards on one canvas, under the
 * names the spec (design/site.yaml, read as design/sections.json) gives them. The pictures and outlines come from
 * scripts/map_shots.py; the names, the CMS fields and the hints are read
 * live from the section map, so they can never drift from the CMS.
 */
export default function Page() {
  // Only ids and their order decide where outlines sit; renames never make the pictures stale.
  const map = JSON.parse(readFileSync(join(process.cwd(), "design/sections.json"), "utf8")) as Sections;
  const shape = map.sections.map((s) => `${s.id}:${s.blocks.map((b) => b.id).join(",")}`).join("|");
  const hash = createHash("sha1").update(shape).digest("hex").slice(0, 10);
  return <MapCanvas sections={sections as unknown as Sections} shots={shots as unknown as Shots} stale={hash !== shots.sectionsHash} />;
}
