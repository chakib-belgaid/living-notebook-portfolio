import { getCollection } from "astro:content";
import type { Post } from "./content.config";

/** Every page worth showing, newest first. */
export const pages = async () =>
  ((await getCollection("writing")) as Post[]).filter((p) => import.meta.env.DEV || !p.data.draft).sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
export const day = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
