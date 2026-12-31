// The home page on a phone: the buttons, the cards and what has to fit.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { day, launch, opened, valley } from './browser.mjs';

let browser;
before(async () => { browser = await launch(); });
after(() => browser?.close());
const sideways = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

for (const path of ['/?lang=en', '/fr/']) {
  test(`${path} on a phone: nothing spills, and a second project opens`, () => valley(browser, path, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, async (page, world) => {
    await day(page); assert.ok(await sideways(page) <= 0); await world.paddle(5, 8); await opened(page); assert.ok(await sideways(page) <= 0);
    const buttons = await page.evaluate(() => [...document.querySelectorAll('footer > *, header > *')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect()).every(r => r.left >= 0 && r.right <= innerWidth && r.height > 30)); assert.ok(buttons, 'every control fits');
    await page.tap('#areobot .open a:nth-child(2)'); await world.until(s => s.open === 'innovation', 'the second project'); await page.tap('#close'); await world.until(s => s.open === null, 'closes');
    await page.tap('#places summary'); assert.ok(await page.isVisible('#places [data-tongue]'), 'the other language is in the menu');
  }));
}

for (const [path, width, height, words] of [['/?lang=en', 390, 844, ['Start: The observatory', 'Next: The town of books', 'Write to me', 'See your painting']], ['/fr/', 320, 568, ['Départ\u{a0}: L’observatoire', 'Suivant\u{a0}: La ville des livres', 'M’écrire', 'Voir votre tableau']], ['/fr/', 375, 667, null]]) {
  test(`${path} at ${width} px: the buttons alone lead through the seven towns and back`, () => valley(browser, path, { viewport: { width, height }, hasTouch: true, isMobile: true }, async (page, world) => {
    const next = () => page.locator('.next b').textContent(), peeks = () => page.evaluate(() => document.documentElement.classList.contains('peek'));
    const fits = async () => { const bad = await page.evaluate(() => [...document.querySelectorAll('.steps button, #dock')].filter(e => e.getClientRects().length && getComputedStyle(e).visibility === 'visible').flatMap(e => { const r = e.getBoundingClientRect(), b = e.querySelector('b'); return r.left < 0 || r.right > innerWidth || r.bottom > innerHeight || r.height < 44 || r.width < 44 || (e.className === 'next' && b.scrollWidth > b.clientWidth) ? [e.textContent.trim()] : []; })); assert.deepEqual(bad, [], 'every button fits, words included');
      assert.deepEqual(await page.evaluate(() => { const c = document.querySelector('#cost summary').getBoundingClientRect(); return ['#hello', '#pages', '.steps'].filter(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return getComputedStyle(e).visibility === 'visible' && r.left < c.right - 6 && r.right > c.left + 6 && r.top < c.bottom - 6 && r.bottom > c.top + 6; }); }), [], 'the cloud covers no card and no button'); };
    assert.equal(await page.isVisible('.prev'), false); assert.ok(await page.isVisible('.by-button')); assert.equal(await page.isVisible('.by-scroll'), false); await fits();
    if (words) assert.equal(await next(), words[0]);
    for (let town = 0; town < 7; town++) {
      await page.tap('.next'); await world.until(s => s.place === town, `Next reaches town ${town}`); await world.wait(3); assert.ok(await peeks(), 'its card opens'); await fits();
      if (words && town === 0) assert.equal(await next(), words[1]);
    }
    if (words) {
      assert.equal(await next(), words[2]); await page.tap('.next'); await world.until(s => s.open === 'contact', 'the last button opens the letter'); await page.tap('#close');
      await page.waitForFunction(w => document.querySelector('.next b').textContent === w, words[3], { timeout: 20000 }); await fits();
      await page.tap('.next'); await page.waitForSelector('#finish h2', { state: 'visible', timeout: 15000 }); await page.waitForTimeout(3500); await page.tap('#land');
    }
    for (let town = 5; town >= 0; town--) { await page.tap('.prev'); await world.until(s => s.place === town, `Previous reaches town ${town}`); }
    await page.tap('.prev'); await page.waitForSelector('#hello', { state: 'visible' }); assert.equal(await page.isVisible('.prev'), false);
  }));
}

// Text is wider on some machines. A system font can take 0.08em more than another, as tried here, and CI's browser puts each letter on a whole pixel, which takes about 5% more.
for (const path of ['/?lang=en', '/fr/']) test(`${path}: the welcome card stays clear of the cloud on every phone, however wide its lettering`, () => valley(browser, path, { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true }, async page => {
  await page.addStyleTag({ content: '#hello .how { letter-spacing: 0.08em; }' }); const over = [];
  for (const [width, height] of [[320, 568], [320, 640], [360, 560], [360, 640], [375, 553], [375, 667], [390, 621], [390, 664], [390, 721], [412, 732], [844, 390]]) {
    await page.setViewportSize({ width, height });
    const room = await page.evaluate(async () => { await document.fonts.ready; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return document.querySelector('#cost summary').getBoundingClientRect().top + 6 - document.querySelector('#hello').getBoundingClientRect().bottom; });
    if (room < 0) over.push(`${width}x${height}: ${Math.round(-room)} px`);
  }
  assert.deepEqual(over, [], 'the cloud covers no card'); assert.ok(await page.isVisible('#hello .brief a'), 'the map is one tap away');
}));

test('on a phone, only the town a button leads to opens its card', () => valley(browser, '/?lang=en', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, async page => {
  const seen = await page.evaluate(() => { document.querySelectorAll('#trail .river button')[2].click(); const seen = new Set(); for (let i = 0; i < 150; i++) { world.advance(0.1); if (document.documentElement.classList.contains('peek')) seen.add(world.state().place); } return [...seen]; });
  assert.deepEqual(seen, [2]);
}));

test('on a phone, flight after a button trip still opens cards, and the finished painting', () => valley(browser, '/?lang=en', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, async (page, world) => {
  await page.locator('#trail .river button').nth(0).click(); await world.until(s => s.place === 0, 'the first town'); await page.tap('#swap');
  // Straight on over the valley, until another town is near.
  await page.evaluate(() => world.key('w', true)); await world.until(s => s.place > 0, 'another town, by air'); await page.evaluate(() => { world.key('w', false); world.advance(2); });
  assert.ok((await world.state()).place > 0, 'still there'); assert.ok(await page.evaluate(() => document.documentElement.classList.contains('peek')), 'its card opens');
  await page.tap('#swap'); for (let stop = 1; stop <= 7; stop++) await world.paddle(stop, 8);
  await page.waitForFunction(() => document.querySelector('.next b').textContent === 'See your painting'); assert.equal(await page.isVisible('#trail .view'), false, 'one button for it on the river');
  await page.tap('#swap'); await page.waitForTimeout(600); await page.tap('#trail .view'); await page.waitForSelector('#finish h2', { state: 'visible', timeout: 15000 });
}));
