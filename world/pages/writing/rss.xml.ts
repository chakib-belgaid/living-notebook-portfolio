import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { pages } from "../../posts";

export const GET = async (context: APIContext) =>
  rss({
    title: "Chakib Belgaid, writing",
    description: "Measurements, experiments and things that didn’t work.",
    site: context.site!,
    items: (await pages()).map((p) => ({ title: p.data.title, description: p.data.description, pubDate: p.data.date, link: `/writing/${p.id}/` })),
  });
