// The home page: the towns, the glass panel, the projects and the two languages.
// The river and the sky are in river.test.mjs, and phones in phone.test.mjs.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { day, launch, opened, valley, visit } from './browser.mjs';

let browser;
before(async () => { browser = await launch(); });
after(() => browser?.close());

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
