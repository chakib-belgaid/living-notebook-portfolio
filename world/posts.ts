import { getCollection } from "astro:content";
import type { Post, Study } from "./content.config";

/** Every page worth showing, newest first. */
export const pages = async () =>
  ((await getCollection("writing")) as Post[]).filter((p) => import.meta.env.DEV || !p.data.draft).sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
export const day = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
/** The case studies in one language, in the order the river meets them. */
export const studies = async (lang: "en" | "fr") => ((await getCollection("work")) as Study[]).filter((s) => s.id.startsWith(lang)).map((s) => ({ ...s, slug: s.id.slice(3) })).sort((a, b) => a.data.order - b.data.order);
