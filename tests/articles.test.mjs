// Every article on a phone, and the two lists that name them. An article on its
// own runs only this and site.test.mjs: npm run article -- check
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { launch, valley, visit } from './browser.mjs';

let browser;
before(async () => { browser = await launch(); });
after(() => browser?.close());
const phone = { viewport: { width: 360, height: 780 }, isMobile: true };
// Not innerWidth: on a phone it grows with a page that is too wide, and hides it.
const sideways = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const posts = (await readdir(join(process.env.DIST ?? 'dist', 'writing'), { withFileTypes: true })).filter(d => d.isDirectory()).map(d => `/writing/${d.name}/`);

for (const path of ['/writing/', ...posts]) test(`${path} fits a phone`, t => visit(browser, path, phone, async page => {
  assert.ok(await sideways(page) <= 0, 'the page is wider than the phone');
  // A wide drawing may scroll in its own frame, but part of it is then out of view: worth a look, not a failure.
  const wide = await page.evaluate(() => [...document.querySelectorAll('article figure, article figure *')].filter(e => e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX)).map(e => `${e.scrollWidth} px in ${e.clientWidth}: ${(e.closest('figure').querySelector('figcaption')?.textContent ?? '').slice(0, 60)}`));
  for (const w of wide) { t.diagnostic(`${path} has a figure that scrolls sideways, ${w}`); if (process.env.GITHUB_ACTIONS) console.log(`::warning title=${path} on a phone::A figure scrolls sideways, ${w}`); }
}));

for (const home of ['/?lang=en', '/fr/']) test(`${home}: the greenhouse holds the latest titles on a phone`, () => valley(browser, `${home}#notebook`, { ...phone, reducedMotion: 'reduce' }, async page => {
  await page.waitForSelector('#notebook li a[href^="/writing/"]', { state: 'visible' });
  const spills = await page.evaluate(() => [...document.querySelectorAll('#notebook li a')].filter(a => [...a.getClientRects()].some(r => r.left < 0 || r.right > document.documentElement.clientWidth)).map(a => a.textContent));
  assert.deepEqual(spills, []); assert.ok(await sideways(page) <= 0);
}));
