import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { keys, shelf } from "./places";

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
  /** Drafts show with `npm run dev`, never in a build. */
  draft: z.boolean().default(false),
  part: z.string(),
  state: z.string(),
  figures: z.array(z.object({ n: z.string(), of: z.string() })),
  links: z.array(z.object({ label: z.string(), href: z.string() })),
});
export type Study = { id: string; data: z.infer<typeof study> };
/** One folder per case study, in world/work: en.mdx, fr.mdx and the town pictures. Ids are "en/wattch" and "fr/wattch". */
const work = defineCollection({ loader: glob({ base: "./work", pattern: "*/{en,fr}.mdx", generateId: ({ entry }) => entry.replace(/^(.+)\/(en|fr)\.mdx$/, "$2/$1") }), schema: study });

/** What a project says, once per language. `*italic*` and `**bold**` work, and an empty line starts a paragraph. */
const words = z.object({
  /** Only when the name isn't the same in both languages. */
  name: z.string().optional(),
  ask: z.string(),
  /** What it does, in a few words, for the map. Projects without it are listed under the map. */
  short: z.string().optional(),
  text: z.string(),
  /** What the figure above it counts. */
  figure: z.string().optional(),
  honest: z.string().optional(),
  /** Two to four steps, drawn as boxes and arrows, or a drawing of your own next to the file: my-project.svg. */
  diagram: z.array(z.string()).min(2).max(4).optional(),
  caption: z.string().optional(),
  /** The invitation at the end, to the project named in `next`. */
  next: z.object({ lead: z.string(), text: z.string() }).strict().optional(),
}).strict();
/** The same in both languages, or known to fr.ts, or said twice. */
const both = z.union([z.string(), z.object({ en: z.string(), fr: z.string() }).strict()]);
const project = z.object({
  name: z.string(),
  town: z.enum(keys),
  /** Within its town. The first one is the town's own. */
  order: z.number().default(10),
  /** Its building, from the shelf. The projects that were here first have their own, in towns.ts. */
  stands: z.enum(shelf).optional(),
  /** Drafts show with `npm run dev`, never in a build. */
  draft: z.boolean().default(false),
  figure: both.optional(),
  links: z.array(z.object({ to: z.string(), label: both }).strict()).default([]),
  next: z.string().optional(),
  en: words,
  fr: words,
}).strict().superRefine((p, ctx) => {
  const said = (w: object) => Object.keys(w).filter((k) => k !== "name").sort().join(", ");
  if (said(p.en) !== said(p.fr)) ctx.addIssue({ code: "custom", message: `English has ${said(p.en)}. French has ${said(p.fr)}. Both need the same parts.` });
  for (const part of ["figure", "next"] as const) if (!p[part] !== !p.en[part]) ctx.addIssue({ code: "custom", message: `"${part}" goes both at the top and in each language, or nowhere.` });
});
export type Project = { id: string; data: z.infer<typeof project> };
/** One file per project in the valley, in world/projects, both languages together. */
const projects = defineCollection({ loader: glob({ base: "./projects", pattern: "*.yaml" }), schema: project });
export const collections = { writing, work, projects };
