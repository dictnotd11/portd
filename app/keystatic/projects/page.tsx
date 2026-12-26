import { redirect } from "next/navigation";
import config from "../../../keystatic.config";
import { BRANCH } from "../notices/github";

// The Projects table's own address until 2026-12-26, kept for old links: the
// table is now the entry Danh sách Project, inside the CMS (app/keystatic/lists).
// On the live site Keystatic knows an entry only under its branch.
export default function ProjectsPage() {
  redirect(`/keystatic${config.storage.kind === "github" ? `/branch/${BRANCH}` : ""}/singleton/works`);
}
