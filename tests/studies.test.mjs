// The case studies, the writing and the missing page.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { base, launch, visit } from './browser.mjs';

let browser;
before(async () => { browser = await launch(); });
after(() => browser?.close());
const say = page => page.textContent('.try .say'), at = { en: '', fr: '/fr' };
/** Two voices on the device per language, and one that needs the network. */
const voices = () => {
  const v = ['en', 'fr'].flatMap(l => [['A', true], ['B', true], ['C', false]].map(([n, localService]) => ({ name: l + n, lang: `${l}-XX`, localService })));
  window.spoken = []; window.SpeechSynthesisUtterance = function (text) { this.text = text; };
  Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => v, speak(u) { spoken.push(u); setTimeout(() => u.onstart?.(), 5); }, cancel() {}, addEventListener() {} } });
};
const told = {
  en: { nobody: /named nobody/, right: /named 2 of 6 and got them all right\. You left 4/, wrong: /named 3 of 6 and got 2 right, so 1/, verdict: /Wrong voice.*Mr\. Bennet/, little: /0\.90 J, and that’s too little/, much: /3\.00 J, and that’s too much.*0\.90 J was counted twice/, full: /^2\.10 J\. That’s it/, more: /^2\.52 J/, none: /Pick a counter/, yes: /^Allowed/, helper: /stopped before it reached the helper/, agent: /reached your agent/, never: /You never had/ },
  fr: { nobody: /nommé personne/, right: /nommé 2 sur 6, sans vous tromper\. Vous en avez laissé 4 inconnues/, wrong: /nommé 3 sur 6, dont 2 justes\. 1 serait lue/, verdict: /Mauvaise voix.*M\. Bennet/, little: /0,90 J, et c’est trop peu/, much: /3,00 J, et c’est trop.*0,90 J ont été comptés deux fois/, full: /^2,10 J\. C’est ça/, more: /^2,52 J/, none: /Choisissez un compteur/, yes: /^Autorisé/, helper: /avant d’arriver à l’aide/, agent: /d’arriver à votre agent/, never: /jamais eu le droit/ },
};

for (const lang of ['en', 'fr']) {
  test(`${lang}: naming who speaks`, () => visit(browser, `${at[lang]}/work/whispbook/`, { init: voices }, async page => {
    const pick = (line, who) => page.click(`.guess li:nth-child(${line}) label:has(input[value="${who}"])`), check = async () => { await page.click('.guess [type=submit]'); return say(page); };
    assert.match(await check(), told[lang].nobody); await pick(1, 'Mr.'); await pick(4, 'Mrs.');
    assert.equal(await page.isVisible('.guess li:nth-child(1) .truth'), false, 'a new answer clears the verdict'); assert.match(await check(), told[lang].right);
    await pick(3, 'Mrs.'); assert.match(await check(), told[lang].wrong); assert.match(await page.textContent('.guess li:nth-child(3) .truth'), told[lang].verdict);
    const label = await page.textContent('.hear'); await page.click('.hear'); await page.waitForTimeout(60);
    assert.equal(await page.evaluate(() => spoken.map(u => u.voice.name).join(' ')), 'A A A B A B'.replace(/\w/g, n => lang + n), 'two voices of this device, in this language');
    assert.notEqual(await page.textContent('.hear'), label); await page.click('.hear'); assert.equal(await page.textContent('.hear'), label, 'stops');
    await page.click('[data-zoom] >> nth=1'); await page.waitForSelector('.zoom[open] img', { state: 'visible' }); await page.keyboard.press('Escape'); assert.equal(await page.isVisible('.zoom'), false);
  }));
  test(`${lang}: adding up counters`, () => visit(browser, `${at[lang]}/work/wattch/`, {}, async page => {
    assert.match(await say(page), told[lang].little); await page.check('[name=package]'); assert.match(await say(page), told[lang].much);
    await page.uncheck('[name=core]'); await page.uncheck('[name=memory]'); assert.match(await say(page), told[lang].full);
    await page.focus('.meter [type=range]'); await page.keyboard.press('ArrowRight'); assert.match(await say(page), told[lang].more); await page.uncheck('[name=package]'); assert.match(await say(page), told[lang].none);
  }));
  test(`${lang}: handing a token down`, () => visit(browser, `${at[lang]}/work/mcq-scan/`, {}, async page => {
    const box = (step, right) => page.locator(`.token fieldset:nth-of-type(${step}) [name=${right}]`), use = async right => { await page.click(`.do button[value=${right}]`); return say(page); }, own = '.token fieldset:nth-of-type(1) label:has([name=read])';
    assert.ok(await box(3, 'send').isDisabled(), 'the helper can’t hold what the agent lacks');
    assert.match(await use('read'), told[lang].yes); assert.match(await use('write'), told[lang].helper); assert.match(await use('send'), told[lang].agent);
    await page.click(own); assert.ok(await box(2, 'read').isDisabled()); assert.equal(await box(3, 'read').isChecked(), false); assert.match(await use('read'), told[lang].never);
    await page.click(own); assert.equal(await box(2, 'read').isChecked(), false, 'a right given back is not handed down by itself');
  }));
}

test('the town is painted, or shown painted', async () => {
  await visit(browser, '/work/wattch/', {}, async page => { await page.waitForSelector('.town canvas', { state: 'attached' }); await page.waitForSelector('.town.done', { timeout: 25000 }); assert.equal(await page.locator('.town canvas').count(), 0); });
  await visit(browser, '/work/wattch/', { reducedMotion: 'reduce' }, async page => { await page.waitForSelector('.town.done'); assert.equal(await page.locator('.town canvas').count(), 0); });
  await visit(browser, '/fr/work/wattch/', { javaScriptEnabled: false }, async page => { assert.equal(await page.isVisible('.try'), false); assert.ok(await page.isVisible('.steps')); });
});

test('from one case study to the next, to its town, and to the other language', () => visit(browser, '/work/wattch/', {}, async page => {
  await page.click('.next a >> nth=0'); await page.waitForURL(/\/work\/whispbook\/$/); await page.click('header [hreflang=fr]'); await page.waitForURL(/\/fr\/work\/whispbook\/$/);
  await page.click('.next a >> nth=1'); await page.waitForURL(/\/fr\/#whisperbook$/); await page.waitForFunction(() => window.world, null, { timeout: 60000 }); assert.equal(await page.textContent('#town'), 'La ville des livres');
}));

test('no page is wider than a phone', async () => {
  for (const path of ['/work/whispbook/', '/work/wattch/', '/work/mcq-scan/', '/writing/', '/writing/rattle-zlib-tokens/', '/404.html'].flatMap(p => p.startsWith('/work') ? [p, '/fr' + p] : p))
    await visit(browser, path, { viewport: { width: 360, height: 780 }, isMobile: true }, async page => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, path));
});

test('a wrong address gets the 404 page', async () => {
  const answer = await fetch(base + '/nothing/here/'); assert.equal(answer.status, 404); assert.match(answer.headers.get('content-type'), /html/); assert.match(await answer.text(), /This branch ends here/);
});
