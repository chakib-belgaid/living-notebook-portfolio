# Tests of the site before the valley

These test the sketchbook house (`index.html`, `src/`, `public/`), which is no
longer what `npm run build` makes or what goes live. They are unchanged except
for their relative paths, and `npm test` doesn't run them. To run them against
the old site:

```bash
npm run old:build && npm run old:preview -- --port 5198
```

```bash
TEST_URL=http://127.0.0.1:5198 npm run old:test
```

One of them was already failing in CI before the move: the `scene-lifecycle`
case "phone: the stage moves between chapter slots…" times out after 60 s.

`tests/transfer.test.mjs` stayed, because the valley still uses that code.
