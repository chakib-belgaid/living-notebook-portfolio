/** The narrative's vocabulary: chapter identities, URL compatibility, scene
 * cues and reading state. Pure data and helpers with no browser globals, so
 * vite.config.ts can import it at build time (through src/render.ts). The
 * English copy for each chapter lives in ./content.ts. */

/** Page order: Opening -> Current Flagship AI -> Independent Proof -> Journey -> Contact. */
export const chapterIds = ["intro", "mcq-scan", "leastward", "whisperbook", "energy-tools", "areobot", "innovation", "mcpfs", "about", "contact"] as const;
export type ChapterId = (typeof chapterIds)[number];
export const isChapterId = (value: unknown): value is ChapterId => chapterIds.includes(value as ChapterId);

/** The island's progression phases, in order. */
export const phases = ["sketch", "blueprint", "build", "bloom"] as const;
export type Phase = (typeof phases)[number];
/** English source labels; i18n translates the rendered text. */
export const phaseLabels: Record<Phase, string> = { sketch: "Sketch", blueprint: "Blueprint", build: "Build", bloom: "Bloom" };

/** Named landmarks on the floating island (src/scene.ts points/rooms). */
export type SceneSpot = "mcq-scan" | "leastward" | "whisperbook" | "wattch" | "areobot" | "innovation" | "mcpfs" | "about" | "contact";

/** How the camera frames a chapter: the whole island, one spotlighted landmark, or a wider view. */
export type FramingKind = "world" | "focus" | "wide";

/** Wide layout: fixed viewport scene behind left reading cards. */
export const WIDE_LAYOUT_QUERY = "(min-width: 900px) and (min-height: 500px)";
export const RAIL_HOST = "rail";

/** Chapter posters in public/assets/stills/<host>/, captured from the live scene. */
export type PosterKey = "sketch" | "mcq-scan" | "leastward" | "whisperbook" | "wattch" | "areobot" | "innovation" | "mcpfs" | "about" | "bloom";
export type PosterHost = "wide" | "portrait";
export const posterSrc = (key: PosterKey, host: PosterHost = "wide") => `/assets/stills/${host}/${key}.webp`;
export const POSTER_SIZES: Readonly<Record<PosterHost, { width: number; height: number }>> = {
  wide: { width: 1440, height: 900 },
  portrait: { width: 696, height: 738 },
};

export interface SceneCue {
  phase: Phase;
  focus: SceneSpot | null;
  progress: number;
  framing: { desktop: FramingKind; portrait: FramingKind };
  poster: PosterKey;
}

/** section: an in-page chapter; case: a same-origin case page; source: a
 * public repository or release page; download: the CV; contact: mail/profile. */
export type ActionType = "section" | "case" | "source" | "download" | "contact";
export interface Action {
  /** English source label. */
  label: string;
  type: ActionType;
  /** Destination for English. */
  href: string;
  /** French destination where one exists (/fr/work/..., the French CV). */
  hrefFr?: string;
  /** Visually emphasised primary call to action (at most one per section). */
  primary?: boolean;
}

/** What kind of support a claim has. */
export type EvidenceKind = "public-code" | "public-evaluation" | "product-capture" | "synthetic-illustration" | "internal-account";
export interface EvidenceNote {
  text: string;
  kinds: EvidenceKind[];
}

export interface ChapterPreview {
  kind: "image" | "diagram";
  /** For image previews: key in content.ts evidenceImages. */
  evidenceKey?: string;
  /** For inline SVG architectural diagrams: diagram identifier. */
  diagramId?: "mcq-scan" | "leastward";
  caption: string;
}

export interface Chapter {
  id: ChapterId;
  /** Short destination name for scrollspy rail and 3D building pins. */
  short: string;
  /** Plain sentence-case role or project context line. */
  meta?: string;
  /** The chapter heading (project name or clear section title). */
  title: string;
  /** Crisp 1-line benefit/story headline under the title. */
  summary?: string;
  /** Concise body paragraphs (kept under ~55 words total). */
  body: string[];
  /** Verified figures only (tabular-nums). */
  metrics?: { value: string; label: string }[];
  /** Product screenshot or minimalist architecture schematic bridging 3D -> software. */
  preview?: ChapterPreview;
  /** Scope, attribution and methodological limits (collapsed in native <details>). */
  evidence?: EvidenceNote;
  titleLinks?: Action[];
  actions: Action[];
  scene: SceneCue;
}

/** Legacy and convenience fragments that stay valid. */
export const fragmentAliases = {
  agentdiet: { chapter: "leastward", target: "agentdiet" },
  work: { chapter: "mcq-scan", target: "mcq-scan" },
  wattch: { chapter: "energy-tools", target: "wattch" },
  bplog: { chapter: "about", target: "bplog" },
  workshop: { chapter: "areobot", target: "workshop" },
} as const satisfies Record<string, { chapter: ChapterId; target: string }>;
export type FragmentAlias = keyof typeof fragmentAliases;

/** Resolve a location hash (with or without "#") to its chapter and target element id. */
export function resolveFragment(hash: string): { chapter: ChapterId; target: string } | null {
  let id: string;
  try { id = decodeURIComponent(hash.replace(/^#/, "")); } catch { return null; }
  if (id === "") return { chapter: "intro", target: "intro" };
  if (isChapterId(id)) return { chapter: id, target: id };
  if (Object.hasOwn(fragmentAliases, id)) return { ...fragmentAliases[id as FragmentAlias] };
  return null;
}

/** Primary navigation. `chapters` lists the chapters during which the item is current. */
export const primaryNav = [
  { label: "Work", href: "#mcq-scan", chapters: ["mcq-scan", "leastward", "whisperbook", "energy-tools", "areobot", "innovation", "mcpfs"] },
  { label: "Journey", href: "#about", chapters: ["about"] },
  { label: "Contact", href: "#contact", chapters: ["contact"] },
] as const satisfies readonly { label: string; href: string; chapters: readonly ChapterId[] }[];

export const activeNavHref = (chapter: ChapterId): string | null =>
  primaryNav.find(item => (item.chapters as readonly ChapterId[]).includes(chapter))?.href ?? null;

export const chapterOrder = (id: ChapterId) => chapterIds.indexOf(id);
export const nextChapterId = (id: ChapterId): ChapterId | null => chapterIds[chapterOrder(id) + 1] ?? null;

export type ReadingMode = "guided" | "exploration" | "stills";
export type MotionPreference = "normal" | "user-paused" | "system-reduced";
export type RendererLifecycle = "not-requested" | "loading" | "ready" | "failed" | "context-lost";
export interface ReadingState {
  chapter: ChapterId;
  transition: number;
  mode: ReadingMode;
  motion: MotionPreference;
  renderer: RendererLifecycle;
  sound: boolean;
}

/** Frames a second the island and sky draw for ambient motion while reading. */
export const READING_FRAME_RATE = 30;

/** Maximum trees a visitor may plant on the island terraces. */
export const MAX_TREES = 24;

/** Always-visible clickable building pins on the floating island, each linked to its chapter. */
export const exploreSpots: readonly { spot: SceneSpot; chapter: ChapterId }[] = [
  { spot: "mcq-scan", chapter: "mcq-scan" },
  { spot: "leastward", chapter: "leastward" },
  { spot: "whisperbook", chapter: "whisperbook" },
  { spot: "wattch", chapter: "energy-tools" },
  { spot: "areobot", chapter: "areobot" },
  { spot: "innovation", chapter: "innovation" },
  { spot: "mcpfs", chapter: "mcpfs" },
  { spot: "about", chapter: "about" },
  { spot: "contact", chapter: "contact" },
];
