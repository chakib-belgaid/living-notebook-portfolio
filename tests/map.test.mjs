// The map: the whole valley on one painted picture, for a quick look.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { launch, valley, visit } from './browser.mjs';

let browser;
before(async () => { browser = await launch(); });
after(() => browser?.close());

for (const path of ['/map/', '/fr/map/']) test(`${path}: every label is on the paper, and hides no town and no other label`, () => Promise.all([[320, 568], [360, 740], [390, 844], [820, 1180], [1079, 800], [1080, 700], [1280, 800], [1920, 1000]].map(([width, height]) => visit(browser, path, { viewport: { width, height } }, async page => {
  // Once as drawn here, and once with letters a little wider: another browser measures text slightly differently.
  for (const spacing of ['normal', '0.015em']) {
    const seen = await page.evaluate(async spacing => {
      document.querySelector('.map').style.letterSpacing = spacing; await document.fonts.ready; await document.querySelector('.map img').decode();
      const box = e => e.getBoundingClientRect(), over = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1, wrong = [];
      const paper = box(document.querySelector('.map img')), labels = [...document.querySelectorAll('.label')].map(e => ({ name: e.querySelector('b').textContent, at: box(e) })), legend = { name: 'the legend', at: box(document.querySelector('.legend')) };
      // The middle of each town: around it there are only trees.
      const towns = [...document.querySelectorAll('.spot')].map(e => { const r = box(e), x = r.width / 4, y = r.height / 4; return { left: r.left + x, right: r.right - x, top: r.top + y, bottom: r.bottom - y }; });
      labels.forEach((l, i) => {
        if (l.at.left < paper.left || l.at.right > paper.right || l.at.top < paper.top || l.at.bottom > paper.bottom) wrong.push(`${l.name} leaves the paper`);
        for (const o of [...labels.slice(i + 1), legend]) if (over(l.at, o.at)) wrong.push(`${l.name} is over ${o.name}`);
        towns.forEach((t, n) => { if (over(l.at, t)) wrong.push(`${l.name} hides town ${n}`); });
      });
      return { wrong, labels: labels.length, wide: document.documentElement.scrollWidth - innerWidth, picture: document.querySelector('.map img').currentSrc, ends: box(document.querySelector('.map')).bottom };
    }, spacing);
    assert.deepEqual(seen.wrong, [], `at ${width} px, letter spacing ${spacing}`); assert.equal(seen.labels, 7); assert.ok(seen.wide <= 0, 'nothing spills');
    assert.match(seen.picture, width < 1080 ? /map-tall\./ : /map-wide\./);
    if (width >= 1280) assert.ok(seen.ends <= height + 1, 'the whole valley shows without scrolling');
  }
}))));

test('the map is dark at night, and needs no script', () => visit(browser, '/map/', { colorScheme: 'dark', javaScriptEnabled: false }, async page => {
  assert.ok(await page.isVisible('.label >> nth=6')); assert.match(await page.locator('.map img').evaluate(i => i.currentSrc), /map-wide-night/);
}));

test('the welcome card leads to the map, and a name on the map into the valley', () => valley(browser, '/fr/', {}, async page => {
  await page.click('#hello .brief a'); await page.waitForURL(/\/fr\/map\/$/);
  await page.click('.label a[href$="#leastward"]'); await page.waitForURL(/\/fr\/#leastward$/); await page.waitForFunction(() => window.world, null, { timeout: 60000 });
  assert.equal(await page.textContent('#town'), 'Les trois portes');
  await page.click('#places summary'); await page.click('#places a[href="/fr/map/"]'); await page.waitForURL(/\/fr\/map\/$/);
}));
