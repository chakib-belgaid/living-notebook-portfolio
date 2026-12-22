// What npm run article does to a draft, and how CI is divided. No browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ready, titleOf } from '../dev/article.mjs';
import { slugOf } from '../world/slug.mjs';

const draft = (body, description = 'What I found.') => `---\ntitle: "A: \\"b\\""\ndescription: "${description}"\ndate: 2026-01-01\ndraft: true\n---\n\n${body}\n`;

test('a draft goes out dated, and only its draft line leaves', () => {
  const body = 'Text.\n\ndraft: true\ndate: tomorrow', out = ready(draft(body), '2026-12-22');
  assert.equal(out, draft(body).replace('draft: true\n---', '---').replace('2026-01-01', '2026-12-22'));
  assert.equal(ready(out, '2027-01-01'), out, 'a page that is out keeps its date');
});
test('valid YAML spacing and a comment still mark a draft for publication', () => {
  const text = draft('Text.').replace('draft: true', 'draft:  true  # still editing');
  assert.equal(ready(text, '2026-12-22'), draft('Text.').replace('draft: true\n', '').replace('2026-01-01', '2026-12-22'));
});
test('what is still empty stays a draft', () => {
  assert.throws(() => ready(draft('Start here.'), '2026-12-22'), /empty/);
  assert.throws(() => ready(draft('Text.', 'One or two sentences on what it says.'), '2026-12-22'), /description/);
  assert.throws(() => ready('Text.', '2026-12-22'), /title/);
});
test('titles and addresses', () => {
  assert.equal(titleOf(draft('Text.')), 'A: "b"'); assert.equal(titleOf("title: 'It''s'\n"), "It's"); assert.equal(titleOf('title: Plain\n'), 'Plain');
  assert.equal(slugOf("L'été, mesuré!"), 'lete-mesure'); assert.equal(slugOf('?!'), '');
});
test('the full tests skip exactly what the article checks take', async () => {
  const lists = async (name, key) => [...(await readFile(new URL(`../.github/workflows/${name}.yml`, import.meta.url), 'utf8')).matchAll(new RegExp(`    ${key}:\\n((?:      - .+\\n)+)`, 'g'))].map(m => m[1]);
  const [skipped, taken] = [await lists('test', 'paths-ignore'), await lists('articles', 'paths')];
  assert.equal(skipped.length, 2); assert.deepEqual(skipped, taken); assert.equal(skipped[0], skipped[1]);
});
