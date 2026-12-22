import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const post = z.object({
  title: z.string(),
  /** One or two sentences: the opening line, the list and search results. */
  description: z.string(),
  date: z.coerce.date(),
  /** Drafts show with `npm run world`, never in a build. */
  draft: z.boolean().default(false),
  /** An optional 1200 x 630 picture for link previews. */
  share: z.string().optional(),
});
export type Post = { id: string; data: z.infer<typeof post> };
/** One Markdown file (or folder with an index) per page, in world/writing. */
const writing = defineCollection({ loader: glob({ base: "./writing", pattern: "**/*.{md,mdx}" }), schema: post });
export const collections = { writing };
