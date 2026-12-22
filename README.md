# chakibbelgaid.com

[![Tests](https://github.com/chakib-belgaid/living-notebook-portfolio/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/chakib-belgaid/living-notebook-portfolio/actions/workflows/test.yml)
[![Deploy](https://github.com/chakib-belgaid/living-notebook-portfolio/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/chakib-belgaid/living-notebook-portfolio/actions/workflows/deploy.yml)
[![Node.js](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fchakib-belgaid%2Fliving-notebook-portfolio%2Fmain%2Fpackage.json&query=%24.engines.node&label=node&logo=nodedotjs&color=339933)](package.json)

Chakib Belgaid's site: a sketched valley in watercolor and ink that gets painted as you explore it, with case studies and writing. In English and French. [Open it](https://chakibbelgaid.com/).

## Run it

Node.js 24 or later.

```sh
npm install
npm run dev
```

- `npm run build` checks the types and writes `dist/`, which is what goes live. `npm run preview` serves it at http://127.0.0.1:5199 the way GitHub Pages does.
- `npm test` checks that build: every old address, every link, French against English, then the valley and the case studies in a browser. Run it with the preview open.
- `npm run build:folder` writes `.qa/site`, a copy that works from any folder.

## The valley

- The world is watercolor and ink. It starts in pencil, and paint grows from the boat like roots: thin branches run across the paper, fork, and thicken until they touch. When a root reaches something, it is built there piece by piece, the project itself first. `roots.ts` grows the whole tree once, at load.
- Scrolling paddles the red sheet, folded as a canoe, down a winding river. "Fly freely" refolds it into wings.
- A small river at the top (bottom on phones) shows which of the seven towns are awake. Waking all seven opens the finished painting from above. The tab remembers the painting, so coming back from a page does not lose it.
- Each town is built out of its project. Stopping there shows a short note with a diagram, which can be expanded or hidden.
- A day takes four minutes and starts at the visitor's own hour. The weather is live, from Open-Meteo.
- The music is the Keeper's Song from Borrowed Shapes, with one part per town. It only plays when asked.
- The cloud shows the visit's estimated carbon, from `src/transfer.ts` and `src/compute.ts`.

Everything the panels say is in the HTML, so the page reads in full without JavaScript or 3D.

## Writing

The site is built with [Astro](https://astro.build). Each page is a Markdown file in `world/writing/`, or a folder with an `index.mdx` when it brings its own pictures.

1. `npm run post -- "My title"` starts a draft.
2. `npm run dev` shows it, drafts included, and updates as you type.
3. Remove `draft: true`, then draw its share card with `npm run build && npm run share-cards -- my-title`.

The list, the RSS feed, the sitemap, the greenhouse panel and the drawing at the top all follow from that file. An SVG imported in MDX can use the page's own colors, such as `var(--ink)` and `var(--coral)`; see `world/writing/rattle-zlib-tokens`.

## Case studies

Each one is a folder in `world/work/` with an `en.mdx` and a `fr.mdx`. The header holds the question, my part, where the project stands, the figures and the links. The tests fail if the two languages don't carry the same figures and links.

The town at the top starts as a pencil sketch, and the paint runs in along the valley's own roots without loading any 3D. `npm run town-pictures -- <address> [slug]` renders those pictures again after a town changes. It takes under a minute, even without a graphics card.

Each page has one thing to try (`Guess.astro`, `Meter.astro`, `Token.astro`), and the long lists fold away at the end.

## French

The valley, the diagrams and the things to try are written once, in English, inside `<French>`. On a `/fr/` page they come out in French from `world/fr.ts`, and a sentence without a translation stops the build. Words that appear while you play stand next to the English in the scripts, as `say("Play music", "Jouer la musique")`. Posts are in English.

A French browser opens `/fr/`. The link in the header changes the language, and the choice is kept.

## Files

Everything is in `world/`. It reuses the paper kit, models and fennec from `book/`, and the weather and carbon code from `src/`.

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
| `pages/` | The valley, the writing, the case studies, RSS, sitemap, the missing page |
| `Page.astro`, `Sprout.astro`, `stream.ts` | The frame of a page, its drawing, the river beside the text |
| `Town.astro`, `repaint.ts`, `work.css` | The painted town and the look of a case study |
| `fr.ts`, `French.astro`, `say.ts` | The French of the pages, and of what appears while you play |
| `Head.astro` | Titles, languages and share cards for search and link previews |
| `public/` | Share cards and `llms.txt`, copied as they are |
| `main.ts` | Scrolling, the panel, flight controls, live weather, carbon |

Checking on a slow machine: `world.advance(seconds)` in the console steps time without drawing.

## Publishing

Every push to `main` runs [Deploy personal website](.github/workflows/deploy.yml). It builds and copies `dist/` over the [GitHub Pages repository](https://github.com/chakib-belgaid/chakib-belgaid.github.io), removing what is no longer there, then waits until the live site serves that commit. A build that fails stops before anything is published. The `PAGES_DEPLOY_KEY` secret holds the deploy key for that repository.

To go back, revert the merge on `main`. The previous site is then built and published again.

Files from before the valley that still have to answer (résumés, `CNAME`, fonts, the worker that retires an older site) are listed as `kept` in `world/astro.config.mjs` and copied from `public/`.

## The site before

The sketchbook house is still here: `index.html`, `src/`, `public/` and `scripts/`, with `npm run old:dev`, `old:build` and `old:test`. It is described in [docs/old-site.md](docs/old-site.md). The pop-up book in between runs with `npm run book`.
