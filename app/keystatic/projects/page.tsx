import type { Metadata } from "next";
import ProjectsAdmin from "./ProjectsAdmin";
import "./projects.css";

// Works' projects as a table with a side panel (see ProjectsAdmin.tsx).
// A static segment, so it wins over Keystatic's catch-all /keystatic/[[...params]].
export const metadata: Metadata = { title: "Projects — Dict portfolio CMS" };

export default function ProjectsPage() {
  return <ProjectsAdmin />;
}
