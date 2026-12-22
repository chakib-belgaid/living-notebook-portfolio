# A sketched world

A prototype for the next chakibbelgaid.com. It is not part of the production build.

- `npm run world` serves it. `npm run world:build` writes `dist/world-preview`.
- The world is watercolor and ink. It starts in pencil, and paint grows from the boat like roots: thin branches run across the paper, fork, and thicken until they touch. When a root reaches something, it is built there piece by piece, the project itself first. `roots.ts` grows the whole tree once, at load.
- Scrolling paddles the red sheet, folded as a canoe, down a winding river. "Fly freely" refolds it into wings.
- A small river at the top (bottom on phones) shows which of the seven towns are awake. Waking all seven opens the finished painting from above. The tab remembers the painting, so coming back from a page does not lose it.
- Each town is built out of its project. Stopping there shows a short note with a diagram, which can be expanded or hidden.
- A day takes four minutes and starts at the visitor's own hour. The weather is live, from Open-Meteo.
- The music is the Keeper's Song from Borrowed Shapes, with one part per town. It only plays when asked.
- The cloud shows the visit's estimated carbon, from `src/transfer.ts` and `src/compute.ts`.

## Writing

The site is built with [Astro](https://astro.build). Each page is a Markdown file in `writing/`, or a folder with an `index.mdx` when it brings its own pictures.

1. `npm run post -- "My title"` starts a draft.
2. `npm run world` shows it, drafts included, and updates as you type.
3. Remove `draft: true` to include it in a build.

The list, the RSS feed, the greenhouse panel and the drawing at the top all follow from that file. An SVG imported in MDX can use the page's own colors, such as `var(--ink)` and `var(--coral)`; see `writing/rattle-zlib-tokens`.

## Files

| File | What it holds |
| --- | --- |
| `ground.ts` | River, hills, town positions, the paint mask, scroll to place |
| `ink.ts` | Pencil, washes and wet edges, and the paper the picture is drawn on |
| `kit.ts` | Plants made of brush touches, and baking models into a few draws |
| `towns.ts` | The seven towns, the land and what moves in them |
| `sky.ts` | Painted sky, smoke, lamplight, fireflies, rain and snow |
| `world.ts` | Camera, red sheet, waking, hours, frame loop |
| `music.ts` | Plays `song.ts` on `instruments.ts`, with river, rain, birds and crickets |
| `trail.ts` | The seven towns as progress |
| `pages/` | The home page, the list of writing, one page per post, RSS |
| `Page.astro`, `Sprout.astro`, `stream.ts` | The frame of a page, its drawing, the river beside the text |
| `main.ts` | Scrolling, the panel, flight controls, live weather, carbon |

It reuses the paper kit, models and fennec from `../book`.
Checking on a slow machine: `world.advance(seconds)` in the console steps time without drawing.
Not done yet: French, case-study pages, share cards, tests.
