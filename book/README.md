# The pop-up book (prototype)

A restart of the portfolio as a night-time pop-up book, built with the paper
kit from [Borrowed Wings](https://github.com/chakib-belgaid/borrowed-wings).
It is not part of the production build: the live site is unchanged.

```sh
npm run book        # dev server
npm run book:build  # dist/book-preview, relative paths
```

- **One red sheet** (`sheet.ts`): a single 12 x 12 grid that refolds for each
  part of the work. A new shape costs the old one.
- **Blueprint pages** (`scenes.ts`): each page is printed from the flattened
  outline of its own pop-up, so the drawing and the model always match.
- **Paths**: every page ends with a link to an unexpected neighbour and the
  reason the two belong together.
- **Text first** (`index.html`): all copy is static HTML. Without JavaScript or
  WebGL it reads as one page. Reduced motion skips the page turns.

Project facts and the cover text follow PR 16 (`feat/personal-notebook`).

Not carried over yet: French, the carbon tally, case-study pages, share cards
and tests. The energy trace on the first page is an illustration, not data.
The count of 19 independent studies comes from Wattch's research-impact corpus
(verified experimental use of pyRAPL or pyJoules, checked 15 December 2026).
