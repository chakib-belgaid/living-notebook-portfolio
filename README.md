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

- The world is watercolor and ink. It starts in pencil, and paint grows from the boat like roots: thin branches run across the paper, fork, and thicken until they touch. When a root reaches something, it is built there piece by piece, the project itself first. A town starts at the moment its card appears. `roots.ts` grows the whole tree once, at load.
- Scrolling paddles the red sheet, folded as a canoe, down a winding river. On a phone, Previous and Next buttons row from town to town, and swiping still works. "Fly freely" refolds it into wings.
- A small river at the top (bottom on phones) shows which of the seven towns are awake. Waking all seven opens the finished painting from above. The tab remembers the painting, so coming back from a page does not lose it.
- For whoever is short on time there is a map, at `/map/`: the whole valley from above, already painted, with a line per project written on it. It is one picture and some text, without 3D or scripts. The welcome card and Places lead to it.
- Each town is built out of its project. Stopping there shows a short note with a diagram, which can be expanded or hidden.
- A day takes four minutes and starts at the visitor's own hour. The weather is live, from Open-Meteo. So is the season, by the date and the hemisphere: blossom in spring, turning trees in autumn, bare ones and a little snow in winter.
- The music is the Keeper's Song from Borrowed Shapes, with one part per town. It only plays when asked.
- The cloud shows the visit's estimated carbon, from `src/transfer.ts` and `src/compute.ts`.

Everything the panels say is in the HTML, so the page reads in full without JavaScript or 3D.

## Adding something

```sh
npm run new
```

It asks what you are adding, writes the files as a draft, and says what to do next:

1. `npm run dev` shows drafts and updates as you type.
2. Take out the line `draft: true` when it is ready.
3. `npm run pictures` draws what is missing: the share cards, and the painted town of a case study.
4. Commit and push. It goes live when it reaches `main`.

| | File | Appears by itself in |
| --- | --- | --- |
| **Article** | `world/writing/my-title.md` | The list, the RSS feed, the greenhouse panel |
| **Project** | `world/projects/my-project.yaml`, both languages in one file | Its town, with a building, a label and a panel, and Places |
| **Case study** | `world/work/my-project/en.mdx` and `fr.mdx` | The case studies, linked from one to the next |

All three also reach the sitemap or `llms.txt`. The build stops, and says why, when a translation, a building or a picture is missing.

**A project** picks a town (`observatory`, `books`, `garden`, `gates`, `quarter`, `valley`, `greenhouse`) and a building from the shelf in `world/places.ts`. The valley finds the freest spot for it. Two to four short steps under `diagram` become a drawing; a file `my-project.svg` next to it replaces that with your own. `short`, a few words in each language, writes it on the map; without it, the project is listed below the map. `world/projects/funecs.yaml` is a full example. To put something new on the shelf, draw it in `world/towns.ts` as `game` does, and add its name in `places.ts`. A new town still has to be designed by hand.

**An article** has a shorter way, each in its own branch and folder next to this one:

```sh
npm run article -- new "My title"   # from the latest main, with a draft ready to write
npm run article -- publish          # in that folder: date, share card, checks, pull request
npm run article -- clean            # after the merge: removes the folder and the branch
```

The draft stays on your machine until `publish`, because this repository is public. Merging the pull request puts the article online. `npm run article -- check` runs what CI runs, and names the figures that scroll sideways on a phone. Articles don't change the version in `package.json`: that counts as code, and would run the full tests.

Agents that write one follow [skills/write-article](skills/write-article/SKILL.md): the voice, the shape, what a claim needs, and figures that fit a phone.

An article that brings its own pictures is a folder with an `index.mdx`. An SVG imported there can use the page's own colors, such as `var(--ink)` and `var(--coral)`; see `world/writing/rattle-zlib-tokens`.

**A case study** opens on its town, first in pencil, and the paint runs in along the valley's own roots without loading any 3D. After a town changes, `npm run town-pictures -- <address> [slug]` paints it again. Each page has one thing to try (`Guess.astro`, `Meter.astro`, `Token.astro`), and long lists fold away at the end. The tests compare the figures and links of the two languages. Link it from its project's file.

## French

The valley, the diagrams and the things to try are written once, in English, inside `<French>`. On a `/fr/` page they come out in French from `world/fr.ts`, and a sentence without a translation stops the build. Projects carry their own French. Words that appear while you play stand next to the English in the scripts, as `say("Play music", "Jouer la musique")`. Posts are in English.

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
| `projects/`, `writing/`, `work/` | What the site says: projects, articles, case studies |
| `places.ts` | The names of the towns, and the shelf of ready-made buildings |
| `Project.astro`, `diagram.ts` | A project's panel, and its drawing from a few steps |
| `pages/` | The valley, the writing, the case studies, RSS, sitemap, the missing page |
| `pages/[...lang]/map.astro`, `map.css` | The map, and where each label goes on it. `npm run map-pictures`, after a build, paints it again when the valley changes |
| `Page.astro`, `Sprout.astro`, `stream.ts` | The frame of a page, its drawing, the river beside the text |
| `Town.astro`, `repaint.ts`, `work.css` | The painted town and the look of a case study |
| `fr.ts`, `French.astro`, `say.ts` | The French of the pages, and of what appears while you play |
| `Head.astro` | Titles, languages and share cards for search and link previews |
| `public/` | Share cards, copied as they are. `npm run share-cards -- home`, after a build, draws the home page's again when the valley changes |
| `llms.txt` | The site for language models. New pages and projects are added to it |
| `main.ts` | Scrolling, the panel, flight controls, music, carbon |
| `season.ts` | Which season it is; `ink.ts` paints it |
| `art/` | The torn edge, paint rim and grain of every card, drawn by `dev/torn-edges.mjs`. `opening-*.webp` is what shows while the valley loads: `npm run opening-pictures` draws it again |
| `yours.ts` | The sky note and "Make the valley yours": hour, weather, season, reset |

Checking on a slow machine: `world.advance(seconds)` in the console steps time without drawing.

## Publishing

A pull request that only touches `world/writing/` and its share cards runs [Articles](.github/workflows/articles.yml): the build, the links and the phone. Anything else runs the full [Tests](.github/workflows/test.yml), in three parts at the same time.

Every push to `main` runs [Deploy personal website](.github/workflows/deploy.yml). It builds and copies `dist/` over the [GitHub Pages repository](https://github.com/chakib-belgaid/chakib-belgaid.github.io), removing what is no longer there, then waits until the live site serves that commit. A build that fails stops before anything is published. The `PAGES_DEPLOY_KEY` secret holds the deploy key for that repository.

To go back, revert the merge on `main`. The previous site is then built and published again.

Files from before the valley that still have to answer (résumés, `CNAME`, fonts, the worker that retires an older site) are listed as `kept` in `world/astro.config.mjs` and copied from `public/`.

## The site before

The sketchbook house is still here: `index.html`, `src/`, `public/` and `scripts/`, with `npm run old:dev`, `old:build` and `old:test`. It is described in [docs/old-site.md](docs/old-site.md). The pop-up book in between runs with `npm run book`.
