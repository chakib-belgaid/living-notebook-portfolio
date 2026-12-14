// Natural 1:1 card scrolling (src/narrative/card-motion.ts): no sticky dwell
// traps, no mid-scroll opacity fades, zero horizontal overflow across desktop,
// phone, and reduced motion.
// TEST_URL targets a production preview, as in tests/ux-regressions.test.mjs.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { setupPage } from './browser-fixture.mjs';
const base = process.env.TEST_URL || 'http://127.0.0.1:5199';
let browser;
before(async () => { browser = await chromium.launch({ ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}) }); });
after(async () => browser?.close());

const open = (options, path = '/') => setupPage(browser, options, async page => {
  await page.goto(base + path);
  await page.waitForFunction(() => document.documentElement.classList.contains('enhanced'));
});
const scrollBy = (page, dy) => page.evaluate(dy => window.scrollBy({ top: dy, behavior: 'instant' }), dy);

test('wide: cards scroll cleanly 1:1 with full legibility and no dwell traps', async () => {
  const p = await open({ viewport: { width: 1440, height: 900 } }, '/#mcq-scan');
  try {
    const before = await p.evaluate(() => ({
      dwells: document.querySelectorAll('[data-dwell]').length,
      top: document.querySelector('#mcq-scan .chapter-card').getBoundingClientRect().top,
      opacity: getComputedStyle(document.querySelector('#mcq-scan .chapter-card')).opacity,
    }));
    assert.equal(before.dwells, 0);
    assert.equal(before.opacity, '1');
    await scrollBy(p, 250);
    const after = await p.evaluate(() => ({
      top: document.querySelector('#mcq-scan .chapter-card').getBoundingClientRect().top,
      opacity: getComputedStyle(document.querySelector('#mcq-scan .chapter-card')).opacity,
      faded: [...document.querySelectorAll('.chapter-card, .chapter-lead')].filter(el => el.style.opacity || el.style.transform).length,
    }));
    assert.ok(Math.abs((before.top - after.top) - 250) <= 2, JSON.stringify({ before, after }));
    assert.equal(after.opacity, '1');
    assert.equal(after.faded, 0);
  } finally { await p.context().close(); }
});

test('reduced motion and stacked mobile layouts keep full opacity and zero horizontal overflow', async () => {
  for (const options of [
    { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' },
    { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  ]) {
    const p = await open(options);
    try {
      await scrollBy(p, 900);
      const state = await p.evaluate(() => ({
        dwells: document.querySelectorAll('[data-dwell]').length,
        faded: [...document.querySelectorAll('.chapter-card, .chapter-lead')].filter(el => el.style.opacity || el.style.transform).length,
        overflow: document.documentElement.scrollWidth - innerWidth,
      }));
      assert.deepEqual(state, { dwells: 0, faded: 0, overflow: 0 });
    } finally { await p.context().close(); }
  }
});
