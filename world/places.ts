/** The seven towns, in the order the river meets them. `id` is the panel that shows on arrival, and a key opens a project file: "town: gates". */
export const places = [
  { key: "observatory", id: "wattch", name: "The observatory" },
  { key: "books", id: "whisperbook", name: "The town of books" },
  { key: "garden", id: "bplog", name: "The reading garden" },
  { key: "gates", id: "leastward", name: "The three gates" },
  { key: "quarter", id: "areobot", name: "The red quarter" },
  { key: "valley", id: "wings", name: "The pop-up valley" },
  { key: "greenhouse", id: "contact", name: "The greenhouse" },
] as const;
export const keys = places.map((p) => p.key) as [string, ...string[]];

/** Ready-made objects a new project can put up in its town. Their drawings are in towns.ts. */
export const shelf = ["books", "camera", "cards", "chart", "dome", "drop", "game", "gate", "horn", "houses", "lighthouse", "maze", "monitor", "phone", "rocket", "tower", "workbench"] as const;
export type Shelf = (typeof shelf)[number];
/** A project that found its own place in a town, as the page tells the valley. */
export type Arrival = { id: string; town: number; stands: Shelf };
