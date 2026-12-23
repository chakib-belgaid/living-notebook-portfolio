// The home page: the river, the towns, the glass panel and the controls.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { launch, valley, visit } from './browser.mjs';
import { seasonOn } from '../world/season.ts';

let browser;
before(async () => { browser = await launch(); });
after(() => browser?.close());
const day = page => page.evaluate(() => { const h = document.querySelector('#hour'); h.value = '11'; h.oninput(); });
const opened = page => page.waitForFunction(() => document.querySelector('#pages').getBoundingClientRect().width > 0 && getComputedStyle(document.querySelector('#pages')).visibility === 'visible' && getComputedStyle(document.querySelector('#pages')).opacity > 0.5, null, { timeout: 15000 });
const sideways = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test('a town opens its short panel, then its full page', () => valley(browser, '/?lang=en', { init: () => {
  // What shows at the very moment the valley opens, before any frame is drawn.
  new MutationObserver((_, o) => { if (document.documentElement.classList.contains('live')) { o.disconnect(); window.first = getComputedStyle(document.querySelector('#pages')).visibility; } }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
} }, async (page, world) => {
  assert.equal(await page.evaluate(() => window.first), 'hidden', 'the text page goes at once');
  await day(page);
  await world.paddle(1, 8); await opened(page);
  assert.ok(await page.isVisible('#wattch figure')); assert.equal(await page.isVisible('#wattch .honest'), false, 'details wait');
  assert.ok(await page.evaluate(() => document.activeElement === document.body), 'scrolling keeps the focus');
  await page.click('#hide'); await page.waitForSelector('#pages', { state: 'hidden' });
  await world.paddle(2, 8); await page.waitForSelector('#show', { state: 'visible' }); assert.equal(await page.isVisible('#pages'), false, 'stays hidden at the next town');
  await page.click('#show'); await page.waitForSelector('#whisperbook h2', { state: 'visible' });
  await page.click('#whisperbook .open a'); await page.waitForSelector('#whisperbook .figure', { state: 'visible' });
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Whisperbook'); assert.match(page.url(), /#whisperbook$/);
  await page.click('#whisperbook .path'); await world.until(s => s.open === 'decoding', 'the path leads next door');
  await page.goBack(); await world.until(s => s.open === 'whisperbook', 'Back returns');
  await page.keyboard.press('Escape'); await world.until(s => s.open === null, 'Escape closes');
}));

test('what stands in a town can be clicked, and Places goes anywhere', () => valley(browser, '/?lang=en', {}, async (page, world) => {
  await day(page); await world.paddle(1, 8); await opened(page);
  const spot = await page.evaluate(() => { const at = []; for (let y = 100; y < 700; y += 20) for (let x = 20; x < 1270; x += 20) if (world.pick(x, y) === 'pyjoules' && document.elementFromPoint(x, y).id === 'stage') at.push([x, y]); return at[at.length >> 1]; });
  assert.ok(spot, 'the mill is in view'); await page.mouse.click(...spot); await page.waitForURL(/#pyjoules$/);
  await page.keyboard.press('Escape'); await page.click('#places summary'); await page.click('#places a[href="#areobot"]');
  await world.until(s => s.open === 'areobot' && s.place === 4, 'Areobot opens in its town');
}));

test('the painting is remembered, and seven towns open the view from above', () => valley(browser, '/?lang=en', {}, async (page, world) => {
  assert.equal(await world.awake(), 0); await world.paddle(1); await world.paddle(2); assert.equal(await world.awake(), 2);
  await page.locator('#trail .river button').nth(4).click(); await world.until(s => s.place === 4, 'a dot travels to its town'); await world.wait(4); assert.equal(await world.awake(), 3, 'towns passed over stay asleep');
  await page.click('header a[href$="/writing/"]'); await page.waitForURL(/writing/); await page.goBack(); await page.waitForFunction(() => window.world, null, { timeout: 60000 }); await world.wait(1);
  // Over a painted valley the welcome stays on paper of its own.
  assert.match(await page.evaluate(() => getComputedStyle(document.querySelector('#hello')).backgroundImage), /url/);
  const kept = await world.state(); assert.equal(await world.awake(), 3); assert.deepEqual([kept.awake[1], kept.awake[2], kept.awake[4], kept.place], [1, 0, 1, 4]);
  for (const stop of [3, 4, 6, 7]) await world.paddle(stop, 8); assert.equal(await world.awake(), 7);
  await page.waitForSelector('#trail .view', { state: 'visible', timeout: 20000 }); await page.click('#trail .view'); await world.wait(8);
  await page.waitForSelector('#finish h2', { state: 'visible', timeout: 15000 }); assert.equal(await page.evaluate(() => document.activeElement.id), 'finish-title');
  await page.keyboard.press('Escape'); assert.equal(await page.evaluate(() => document.documentElement.classList.contains('high')), false, 'Escape comes down');
}));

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

test('in French: words, weather, figures and the way back to English', () => valley(browser, '/fr/', { weather: { temperature_2m: 3.4, weather_code: 73, cloud_cover: 90, wind_speed_10m: 9 } }, async (page, world) => {
  await page.waitForFunction(() => /^3.°CParis$/.test(document.querySelector('#sky-note').textContent));
  assert.equal(await page.textContent('#trail span'), 'Sept villages à éveiller'); assert.match(await page.textContent('#grams'), /^(Moins de )?\d+(,\d+)? m?g CO₂e$/);
  await page.click('#music'); assert.equal(await page.getAttribute('#music', 'aria-label'), 'Couper la musique'); await page.click('#music'); assert.equal(await page.getAttribute('#music', 'aria-label'), 'Jouer la musique');
  await page.click('#swap'); assert.equal(await page.textContent('#swap'), 'Reprendre le canoë'); await page.click('#swap'); await world.paddle(1, 8); await opened(page);
  assert.equal(await page.textContent('#town'), 'L’observatoire'); await page.click('#wattch .open a'); await world.until(s => s.open === 'wattch', 'opens');
  assert.equal(await page.getAttribute('#wattch .links a', 'href'), '/fr/work/wattch/');
  // Nothing on screen or read aloud is left in English.
  const words = await page.evaluate(() => { document.querySelectorAll('[lang=en]').forEach(e => e.remove()); return document.body.innerText + [...document.querySelectorAll('[aria-label],[title]')].map(e => `${e.ariaLabel} ${e.title}`).join(' '); });
  assert.deepEqual(words.match(/\b(the|with|your|and|town|awake|asleep|music|weather|read)\b/gi), null);
}, ).then(() => valley(browser, '/fr/#leastward', {}, async page => { await page.click('header > [data-tongue]'); await page.waitForURL(/\/\?lang=en#leastward$/); await page.waitForFunction(() => window.world); assert.equal(await page.textContent('#town'), 'The three gates'); })));

test('a French browser starts in French, unless English was chosen', async () => {
  await visit(browser, '/#bplog', { locale: 'fr-FR' }, async page => { await page.waitForURL(/\/fr\/#bplog$/); });
  await visit(browser, '/?lang=fr', {}, async page => { await page.waitForURL(/\/fr\/$/); });
  await visit(browser, '/?lang=en', { locale: 'fr-FR' }, async page => { assert.equal(await page.getAttribute('html', 'lang'), 'en'); await page.goto(new URL('/', page.url()).href); await page.waitForLoadState(); assert.equal(await page.getAttribute('html', 'lang'), 'en', 'the choice is kept'); });
});

test('French chosen in the header is kept, through the pages in English too', () => visit(browser, '/?lang=en', {}, async page => {
  await page.click('a.wide[hreflang="fr"]'); await page.waitForURL(/\/fr\/$/); await page.goto(new URL('/writing/', page.url()).href);
  await page.click('nav a[href="/"]'); await page.waitForURL(/\/fr\/$/);
}));

test('links to sections of the old site land in their town', () => valley(browser, '/?view=read&lang=en#energy-tools', {}, async (page, world) => {
  assert.equal((await world.state()).open, 'wattch'); assert.match(page.url(), /#wattch$/);
}));

test('reduced motion opens a deep link at once, already painted', () => valley(browser, '/?lang=en#bplog', { reducedMotion: 'reduce' }, async (page, world) => {
  await page.waitForSelector('#bplog .figure', { state: 'visible' }); const s = await world.state(); assert.ok(s.still); assert.equal(s.awake[2], 1);
}));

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

test('without JavaScript, every project reads in full, in both languages', async () => {
  for (const path of ['/?lang=en', '/fr/']) await visit(browser, path, { javaScriptEnabled: false }, async page => {
    const all = await page.locator('#pages article').count(); assert.ok(all >= 13);
    assert.equal(await page.locator('#pages article:visible').count(), all); assert.equal(await page.locator('.more:visible').count(), all);
    assert.equal(await page.isVisible('#trail') || await page.isVisible('#finish'), false);
    assert.equal(await page.isVisible('.wait span') || await page.isVisible('#enter'), false, 'and nobody waits for a valley');
  });
});

test('a project from the shelf finds its own place, in any town', () => valley(browser, '/?lang=en', { init: () => {
  // One more in each town, as the build would write them.
  const shelf = ['books', 'camera', 'cards', 'dome', 'gate', 'rocket', 'workbench'];
  document.addEventListener('readystatechange', () => { if (document.readyState === 'interactive') shelf.forEach((s, i) => document.querySelector('#pages').insertAdjacentHTML('beforeend', `<article id="new-${i}" data-town="${i}" data-stands="${s}"><h2>New</h2></article>`)); });
} }, async (page, world) => {
  const seen = await page.evaluate(() => {
    const flat = l => [l.at.x, l.at.z], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), all = world.living;
    return { count: all.length, articles: document.querySelectorAll('#pages article').length, close: all.filter(l => all.some(o => o !== l && far(flat(l), flat(o)) < 1.4)).map(l => l.id) };
  });
  assert.equal(seen.count, seen.articles, 'every panel has its place'); assert.deepEqual(seen.close, [], 'nothing stands inside something else');
  await page.click('#places summary'); await page.click('#places a[href="#funecs"]'); await world.until(s => s.open === 'funecs' && s.place === 5, 'Funecs opens in its town');
  assert.ok(await page.isVisible('#funecs figure svg'));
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

test('with a project open, scrolling anywhere scrolls the project and the boat waits', () => valley(browser, '/?lang=en#wattch', { viewport: { width: 1280, height: 560 } }, async (page, world) => {
  await world.until(s => s.open === 'wattch', 'the project opens'); await opened(page); await world.wait(3);
  const look = () => page.evaluate(() => ({ river: scrollY, page: document.querySelector('#pages').scrollTop, s: Math.round(world.state().s) }));
  // Its text unfolds first, so there is something to scroll.
  await page.waitForFunction(() => { const p = document.querySelector('#pages'); return p.scrollHeight > p.clientHeight + 250; });
  const from = await look();
  const spot = await page.evaluate(() => { for (let x = innerWidth - 60; x > 0; x -= 40) if (document.elementFromPoint(x, 330)?.id === 'stage') return [x, 330]; });
  const moved = async what => { const was = (await look()).page; await what(); await page.waitForFunction(was => document.querySelector('#pages').scrollTop > was, was); await world.wait(2); const now = await look(); assert.deepEqual([now.river, now.s], [from.river, from.s], 'the boat waits'); };
  await page.mouse.move(...spot);
  await moved(() => page.mouse.wheel(0, 120));
  await page.evaluate(() => document.activeElement.blur()); await moved(() => page.keyboard.press('ArrowDown'));
  await page.keyboard.press('Escape'); await world.until(s => !s.open, 'it closes');
  await page.mouse.wheel(0, 300); await page.waitForFunction(was => scrollY > was, from.river);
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

test('a slow browser gets the drawing and the words first, and a reader is not interrupted', async () => {
  let open; const gate = new Promise(go => open = go);
  await visit(browser, '/writing/', {}, async page => {
    await page.route(/\.js$/, async r => { await gate; await r.continue(); });
    let first = 0; page.on('response', r => { if (/\/\?lang=en$|\.css$/.test(r.url())) r.body().then(b => first += b.length); });
    await page.goto(new URL('/?lang=en', page.url()).href, { waitUntil: 'commit' });
    await page.waitForSelector('.wait span'); assert.match(await page.innerText('#hello'), /curious[^]*being drawn/);
    assert.match(await page.evaluate(() => getComputedStyle(document.querySelector('#opening')).backgroundImage), /opening-wide/);
    await page.waitForTimeout(500); assert.ok(first > 0 && first < 130_000, `${first} bytes before the first words`);
    const card = () => page.evaluate(() => { const b = document.querySelector('#hello').getBoundingClientRect(); return [b.x, b.y, b.width].map(Math.round); }), was = await card();
    await page.mouse.move(700, 400); await page.mouse.wheel(0, 900); await page.waitForFunction(() => scrollY > 800); open();
    await page.waitForSelector('#enter', { state: 'visible', timeout: 30000 }); assert.equal(await page.evaluate(() => !window.world && scrollY > 800), true, 'still reading');
    await page.click('#enter'); await page.waitForFunction(() => window.world, null, { timeout: 60000 }); await page.waitForSelector('.drawn', { state: 'attached', timeout: 30000 });
    assert.equal(await page.isVisible('#enter'), false); assert.deepEqual(await card(), was, 'the card stays where it was');
  });
});
