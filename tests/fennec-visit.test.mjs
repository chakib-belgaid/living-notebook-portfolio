// A fennec visits a newly planted tree (decision 42), against a production
// preview (see tests/scene-lifecycle.test.mjs for the harness): deliberate
// planting brings one short visit alongside ambient life when motion is
// allowed, and a paused garden brings none.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { setupPage, waitForSceneSettled } from './browser-fixture.mjs';

const base = process.env.TEST_URL || 'http://127.0.0.1:5199';
let browser;
before(async () => { browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}) }); });
after(async () => browser?.close());

async function live(viewport, hash) {
  return setupPage(browser, { viewport }, async page => {
    page.errors = [];
    page.on('pageerror', error => page.errors.push(error.message));
    await page.goto(`${base}/${hash}`);
    await page.waitForFunction(() => document.documentElement.dataset.renderer === 'ready' && window.__notebookScene.state().live, null, { timeout: 60000 });
  });
}
const garden = p => p.evaluate(() => window.__notebookStats().garden);
const frames = async p => (await garden(p)).frames;
/** Waits until the garden has drawn nothing for 500 ms. */
async function asleep(p, tries = 60) {
  for (let i = 0; i < tries; i++) {
    const a = await frames(p);
    await p.waitForTimeout(500);
    if (await frames(p) === a) return;
  }
  throw new Error('the garden kept drawing');
}
/* Live weather is reactive by default, and tests/browser-fixture.mjs answers
   with light rain in Paris (where fennecs shelter out of the rain). Switch to
   a clear sky through the controls popover as a visitor would, then verify
   visits both by night (22:00) and by day (13:00). */
async function setClearSky(p, hour) {
  await p.locator('#campus-controls [data-weather="clear"]').click();
  await p.locator('[data-hour]').evaluate((input, h) => {
    input.value = String(h);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, hour);
  await waitForSceneSettled(p);
  await p.waitForTimeout(250);
}
// SwiftShader draws slowly and the scene's step is capped at 50 ms a frame,
// so a visit of about ten simulated seconds can take minutes of wall time.
const VISIT_TIMEOUT = 240000;
const DESKTOP = { width: 1440, height: 900 };
const ambientClock = p => p.evaluate(() => document.querySelector('[data-animation-time]').dataset.animationTime);

test('desktop: planting in a clear night brings a fennec to the new tree while ambient animation continues', { timeout: 420000 }, async () => {
  const p = await live(DESKTOP, '#contact');
  try {
    await waitForSceneSettled(p);
    assert.equal((await garden(p)).visiting, false, 'no visit before planting');
    await p.locator('[data-controls-trigger]').click();
    await setClearSky(p, 22);
    assert.ok(Number(await p.locator('[data-hour]').inputValue()) >= 21, 'the sky is set to clear night');
    const clock = await ambientClock(p);
    await p.locator('[data-plant-one]').click();
    await p.waitForFunction(() => window.__notebookStats().garden.visiting === true, null, { timeout: 20000 });
    assert.equal(await p.evaluate(() => window.__notebookScene.state().settled), false, 'a visit is not settled');
    await p.waitForFunction(() => window.__notebookStats().garden.visiting === false, null, { timeout: VISIT_TIMEOUT });
    assert.ok(Number(await ambientClock(p)) > Number(clock), 'ambient life continued during the visit');
    await waitForSceneSettled(p);
    const settled = await p.evaluate(() => window.__notebookScene.state().settled);
    assert.equal(settled, true, 'the garden reports settled once the visit is over');
    const a = await frames(p);
    await p.waitForTimeout(3000);
    assert.ok(await frames(p) > a, 'ambient animation continues after the visit');
    assert.equal((await garden(p)).visiting, false);
    assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
});

test('desktop: with motion paused, planting brings no visit', { timeout: 240000 }, async () => {
  const p = await live(DESKTOP, '#contact');
  try {
    await waitForSceneSettled(p);
    await p.locator('[data-scene-remote="pause"]').click();
    await p.waitForFunction(() => window.__notebookScene.state().motion === 'user-paused');
    await p.locator('[data-controls-trigger]').click();
    await setClearSky(p, 13);
    await p.locator('[data-plant-one]').click();
    await p.waitForFunction(() => /^1 of 24 trees$/.test(document.querySelector('[data-tree-count]').textContent));
    for (let i = 0; i < 6; i++) {
      assert.equal((await garden(p)).visiting, false, 'no visit while paused');
      await p.waitForTimeout(500);
    }
    await asleep(p);
    assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
});

test('desktop: pausing mid-visit ends the visit where the fennec stands, and the garden sleeps', { timeout: 240000 }, async () => {
  const p = await live(DESKTOP, '#contact');
  try {
    await waitForSceneSettled(p);
    await p.locator('[data-controls-trigger]').click();
    await setClearSky(p, 13);
    await p.locator('[data-plant-one]').click();
    await p.waitForFunction(() => window.__notebookStats().garden.visiting === true, null, { timeout: 20000 });
    await p.locator('[data-scene-remote="pause"]').click();
    await p.waitForFunction(() => window.__notebookStats().garden.visiting === false, null, { timeout: 20000 });
    await asleep(p);
    assert.equal(await p.evaluate(() => window.__notebookScene.state().settled), true);
    assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
});
