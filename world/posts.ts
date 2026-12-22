import { getCollection } from "astro:content";
import type { Post, Project, Study } from "./content.config";
import { places } from "./places";

/** Every page worth showing, newest first. DRAFT names one draft to build anyway, so it can be checked before it goes out. */
export const pages = async () =>
  ((await getCollection("writing")) as Post[]).filter((p) => import.meta.env.DEV || !p.data.draft || p.id === process.env.DRAFT).sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
export const day = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
/** The case studies in one language, in the order the river meets them. */
export const studies = async (lang: "en" | "fr") => ((await getCollection("work")) as Study[]).filter((s) => s.id.startsWith(lang) && (import.meta.env.DEV || !s.data.draft)).map((s) => ({ ...s, slug: s.id.slice(3) })).sort((a, b) => a.data.order - b.data.order);
/** The projects of the valley, town by town along the river. */
export const projects = async () => {
  const all = ((await getCollection("projects")) as Project[]).filter((p) => import.meta.env.DEV || !p.data.draft), town = (p: Project) => places.findIndex((t) => t.key === p.data.town);
  for (const p of all) {
    if (p.data.next && !all.some((o) => o.id === p.data.next)) throw new Error(`world/projects/${p.id}.yaml: next is "${p.data.next}", and no project has that name`);
    if (!p.data.stands && !standing.includes(p.id)) throw new Error(`world/projects/${p.id}.yaml: it needs a building, such as "stands: phone"`);
  }
  return all.map((p) => ({ ...p, stop: town(p) })).sort((a, b) => a.stop - b.stop || a.data.order - b.data.order || a.id.localeCompare(b.id));
};
/** The projects with a building of their own, drawn in towns.ts. */
const standing = ["wattch", "pyjoules", "whisperbook", "decoding", "bplog", "leastward", "areobot", "innovation", "wings", "shapes"];
