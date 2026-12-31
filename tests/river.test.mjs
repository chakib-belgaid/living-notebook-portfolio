// The home page: rowing and flying, the paint, the seasons and the sky.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { launch, valley } from './browser.mjs';
import { seasonOn } from '../world/season.ts';

let browser;
before(async () => { browser = await launch(); });
after(() => browser?.close());

test('wings fly, and the canoe resumes; days pass', () => valley(browser, '/?lang=en', {}, async (page, world) => {
  await page.click('#swap'); await page.click('#places summary'); await page.click('#places a[href="#wattch"]'); await world.until(s => s.open === 'wattch', 'a project opens in flight');
  // The arrows scroll what is open, once its text has unfolded.
  let read = 0; for (let i = 0; i < 20 && !read; i++) { await page.keyboard.press('ArrowDown'); await page.waitForTimeout(300); read = await page.evaluate(() => document.querySelector('#pages').scrollTop); }
  assert.ok(read > 0, 'the arrows scroll a project opened in flight');
  await page.keyboard.press('Escape'); await world.until(s => !s.open, 'and closes');
  await page.mouse.move(640, 120); await page.mouse.down(); await world.wait(5); await page.mouse.up(); await world.wait(1);
  assert.equal((await world.state()).mode, 'wings'); await page.click('#swap'); await world.wait(3);
  const after = await world.state(); assert.equal(after.mode, 'canoe'); assert.ok(after.s > 25, 'further down the river');
  await page.evaluate(() => document.querySelector('.chip[data-set="hour"][value="cycle"]').click()); const from = (await world.state()).hour; await world.wait(20);
  const passed = ((await world.state()).hour - from + 24) % 24; assert.ok(passed > 1.8 && passed < 2.8, `${passed} hours`);
}));

test('live weather, carbon and music', () => valley(browser, '/?lang=en', { weather: { temperature_2m: 3.4, weather_code: 73, cloud_cover: 90, wind_speed_10m: 9 } }, async page => {
  await page.waitForFunction(() => document.querySelector('#sky-note').textContent === '3°CParis now');
  await page.focus('#cost summary'); await page.keyboard.press('Enter'); assert.match(await page.innerText('#cost > div'), /not a hardware measurement/); await page.keyboard.press('Escape');
  await page.click('#music'); assert.equal(await page.getAttribute('#music', 'aria-label'), 'Pause music'); await page.click('#music'); assert.equal(await page.getAttribute('#music', 'aria-label'), 'Play music');
}));

test('the boat slows down at a town, and the paint gathers speed', () => valley(browser, '/?lang=en', {}, async (page, world) => {
  // Scrolls to a stop in one go, then looks `times` times, `step` seconds apart.
  const go = (stop, step, times) => page.evaluate(([f, step, n]) => { scrollTo({ top: f * (document.body.scrollHeight - innerHeight), behavior: 'instant' }); dispatchEvent(new Event('scroll')); return Array.from({ length: n }, () => { window.world.advance(step); const { s, awake } = window.world.state(); return { s, paint: awake[0] }; }); }, [stop / 7, step, times]);
  const paint = (await go(1, 1, 9)).map(now => now.paint), start = paint.findIndex(p => p > 0);
  const first = paint[start + 2] - paint[start], later = paint[start + 5] - paint[start + 3];
  assert.ok(start >= 0 && later > first * 1.5, `the paint gathers speed: ${paint}`);
  const town = (await go(2, 9, 1))[0].s; await go(1.5, 9, 1);
  const row = async (stop, times) => { const way = (await go(stop, 0.1, times)).map(now => now.s); return way.slice(1).map((s, i) => ({ s, v: (s - way[i]) / 0.1 })); };
  const pace = await row(2.5, 40), past = pace.filter(p => Math.abs(p.s - town) < 4).map(p => p.v);
  assert.ok(pace[0].s < town && pace.at(-1).s > town + 10, 'one scroll goes past the second town');
  assert.ok(past.length >= 7 && Math.min(...past) < 24 / 3, `the boat lingers there: ${past.length} tenths of a second`);
  // Between two towns it rows at one pace.
  const from = (await go(5, 9, 2)).at(-1).s, leg = await row(6, 60), open = leg.filter(p => p.s > from + 16 && p.s < leg.at(-1).s - 14).map(p => p.v);
  assert.ok(open.length > 10 && Math.min(...open) > 21 && Math.max(...open) < 27, `one pace: ${open.map(v => v.toFixed(1))}`);
}));

test('a town starts to paint when its card appears, also for a boat that stops short of it', () => valley(browser, '/?lang=en', {}, async page => {
  // Looks twenty times a second: when does the card show, and when is there paint?
  const visit = (stop, town) => page.evaluate(([f, town]) => {
    scrollTo({ top: f * (document.body.scrollHeight - innerHeight), behavior: 'instant' }); dispatchEvent(new Event('scroll')); let card = -1, paint = -1;
    for (let i = 0; i < 160; i++) { window.world.advance(0.05); const now = window.world.state(); if (card < 0 && now.place === town && document.documentElement.classList.contains('peek')) card = i; if (paint < 0 && now.awake[town] > 0) paint = i; }
    return { card, paint };
  }, [stop / 7, town]);
  for (const [stop, town] of [[0.8, 0], [2, 1]]) {
    const { card, paint } = await visit(stop, town);
    // The first hundredth of the paint takes a few looks to show.
    assert.ok(card >= 0 && paint >= card && paint - card <= 6, `stop ${stop}: card at ${card}, paint at ${paint}`);
  }
}));

test('Reset washes the painting off, and it starts again where the visitor is', () => valley(browser, '/?lang=en', {}, async (page, world) => {
  await world.paddle(1, 8); await world.paddle(2, 9); assert.equal(await world.awake(), 2); const was = await world.state();
  await page.click('#yours summary'); await page.click('#wash'); assert.equal(await page.textContent('#awake'), '0 of 7 towns awake'); await page.keyboard.press('Escape'); assert.equal(await world.awake(), 0, 'all seven sleep again'); await world.wait(1.8);
  const bare = await world.state(); assert.ok(bare.awake.every(n => n < 0.1), `the paint is gone: ${bare.awake}`); assert.ok(Math.abs(bare.s - was.s) < 0.5, 'the boat stays');
  await world.wait(8); const again = await world.state(); assert.ok(again.awake[1] > 0.5 && again.awake[0] < 0.1, `only this town is painted again: ${again.awake}`); assert.equal(await world.awake(), 1);
}));

test('the season is the one outside, until another is picked', async () => {
  const on = (day, latitude) => seasonOn(new Date(`${day}T12:00`), latitude);
  assert.deepEqual(['2026-03-19', '2026-03-20', '2026-06-21', '2026-09-22', '2026-12-20', '2026-12-21', '2027-01-15'].map(d => on(d, 48)), ['winter', 'spring', 'summer', 'autumn', 'autumn', 'winter', 'winter']);
  assert.equal(on('2026-12-25', -33), 'summer'); assert.equal(on('2026-06-25', -33), 'winter'); assert.equal(on('2026-12-25', 1), 'summer');
  await valley(browser, '/?lang=en', {}, async (page, world) => {
    const order = ['spring', 'summer', 'autumn', 'winter'], now = async () => { await world.wait(8); const { season } = await world.state(); return order[season.findIndex(n => n > 0.95)]; };
    assert.equal(await now(), seasonOn(new Date()));
    for (const name of ['autumn', 'spring']) { await page.click('#yours summary'); await page.click(`.chip[value="${name}"]`); await page.click('#yours summary'); assert.equal(await now(), name); }
    // The whole year goes by.
    await page.evaluate(() => document.querySelector('.chip[data-set="season"][value="cycle"]').click()); await world.wait(38); assert.equal(await now(), 'summer');
  });
});

test('the panel changes the sky, and the note brings the one outside back', () => valley(browser, '/?lang=en', { weather: { temperature_2m: 3.4, weather_code: 73, cloud_cover: 90, wind_speed_10m: 9 } }, async (page, world) => {
  const pressed = () => page.evaluate(() => [...document.querySelectorAll('#yours [aria-pressed=true]')].map(c => c.textContent)), note = () => page.getAttribute('#sky-note', 'aria-pressed');
  await page.waitForFunction(() => /snow, 3°C in Paris/i.test(document.querySelector('#sky-says').textContent)); assert.deepEqual(await pressed(), ['Days pass', 'Live', 'Now']); assert.equal(await note(), 'true');
  await page.click('#yours summary'); await page.click('.chip[value=fog]'); await page.click('.chip[value=spring]'); await page.fill('#hour', '21.5'); await world.wait(6);
  assert.deepEqual(await pressed(), ['Fog', 'Spring']); assert.match(await page.textContent('#hour-says'), /^9:30\sPM$/); assert.equal(await note(), 'false');
  const night = await world.state(); assert.ok(night.hour === 21.5 && night.season[0] > 0.9); await page.keyboard.press('Escape'); assert.equal(await page.isVisible('#hour'), false);
  await page.click('#sky-note'); assert.deepEqual(await pressed(), ['Days pass', 'Live', 'Now']); await page.click('#sky-note'); assert.deepEqual(await pressed(), ['Fog', 'Spring'], 'and back to what was picked');
  // In flight the arrows steer, but not while they move the slider.
  await page.click('#swap'); await page.click('#yours summary'); await page.focus('#hour'); await page.keyboard.press('ArrowRight');
  assert.equal(await page.inputValue('#hour'), '21.75'); await page.keyboard.press('Escape');
  await page.click('#still'); assert.equal(await page.getAttribute('#still', 'aria-label'), 'Play motion');
}));
