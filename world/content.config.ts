import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const post = z.object({
  title: z.string(),
  /** One or two sentences: the opening line, the list and search results. */
  description: z.string(),
  date: z.coerce.date(),
  /** Drafts show with `npm run dev`, never in a build. */
  draft: z.boolean().default(false),
  /** An optional 1200 x 630 picture for link previews. */
  share: z.string().optional(),
});
export type Post = { id: string; data: z.infer<typeof post> };
/** One Markdown file (or folder with an index) per page, in world/writing. */
const writing = defineCollection({ loader: glob({ base: "./writing", pattern: "**/*.{md,mdx}" }), schema: post });

const study = z.object({
  title: z.string(),
  /** The question the project answers. */
  ask: z.string(),
  /** The short answer: opening paragraph and search results. */
  description: z.string(),
  /** Its town in the valley: the id of the panel on the home page, what to call the place, and how far right it stands in the picture (%), for phones. */
  town: z.object({ id: z.string(), place: z.string(), at: z.number() }),
  order: z.number(),
  updated: z.coerce.date(),
  part: z.string(),
  state: z.string(),
  figures: z.array(z.object({ n: z.string(), of: z.string() })),
  links: z.array(z.object({ label: z.string(), href: z.string() })),
});
export type Study = { id: string; data: z.infer<typeof study> };
/** One folder per case study, in world/work: en.mdx, fr.mdx and the town pictures. Ids are "en/wattch" and "fr/wattch". */
const work = defineCollection({ loader: glob({ base: "./work", pattern: "*/{en,fr}.mdx", generateId: ({ entry }) => entry.replace(/^(.+)\/(en|fr)\.mdx$/, "$2/$1") }), schema: study });
export const collections = { writing, work };
