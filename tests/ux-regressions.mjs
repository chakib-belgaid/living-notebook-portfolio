import assert from 'node:assert/strict';
import { captureScene } from '../scripts/scene-capture.mjs';
import { chapterIds } from '../src/narrative/model.ts';

export async function headerLayout(page) {
  return page.evaluate(() => {
    const header = document.querySelector('.masthead');
    const controls = [...header.querySelectorAll('a, select')].filter(el => el.getBoundingClientRect().width);
    const boxes = controls.map(el => {
      const b = el.getBoundingClientRect();
      return { label: el.textContent || el.getAttribute('aria-label'), left: b.left, right: b.right, top: b.top, bottom: b.bottom };
    });
    const overlaps = boxes.flatMap((a, i) => boxes.slice(i + 1).filter(b => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1).map(b => [a.label, b.label]));
    return { boxes, overlaps, width: innerWidth, documentWidth: document.documentElement.scrollWidth,
      height: header.getBoundingClientRect().height,
      clearance: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-clearance')),
      sticky: getComputedStyle(header).position === 'sticky' };
  });
}

export async function assertHeader(page) {
  const layout = await headerLayout(page);
  assert.ok(layout.documentWidth <= layout.width + 1, JSON.stringify(layout));
  assert.deepEqual(layout.overlaps, [], JSON.stringify(layout));
  assert.ok(layout.boxes.every(b => b.left >= -1 && b.right <= layout.width + 1), JSON.stringify(layout));
  assert.ok(Math.abs(layout.clearance - (layout.sticky ? layout.height : 0)) < 1, JSON.stringify(layout));
  return layout;
}

export async function assertLanding(page, id) {
  await page.locator(`.nav-sections a[href="#${id}"]`).click();
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => document.activeElement.id), `${id}-title`);
  const landed = await page.evaluate(id => {
    const header = document.querySelector('.masthead');
    const edge = getComputedStyle(header).position === 'sticky' ? header.getBoundingClientRect().bottom : 0;
    return { top: document.getElementById(`${id}-title`).getBoundingClientRect().top, edge };
  }, id);
  assert.ok(landed.top >= landed.edge - 1, JSON.stringify(landed));
}

export async function assertMobilePriorities(page) {
  await assertLanding(page, 'mcq-scan');
  const work = await page.evaluate(() => {
    const lead = document.querySelector('#mcq-scan .chapter-lead');
    const scene = document.querySelector('#mcq-scan .scene-host');
    const box = lead.getBoundingClientRect();
    return {
      top: box.top, bottom: box.bottom, height: innerHeight,
      sceneAfter: !!(lead.compareDocumentPosition(scene) & Node.DOCUMENT_POSITION_FOLLOWING),
    };
  });
  assert.ok(work.top >= 0 && work.bottom <= work.height, JSON.stringify(work));
  assert.ok(work.sceneAfter, 'the flagship work lead precedes the scene');
  await assertLanding(page, 'contact');
  const contact = await page.evaluate(() => {
    const mail = document.querySelector('#contact a[href^="mailto:"]');
    const box = mail.getBoundingClientRect();
    return { top: box.top, bottom: box.bottom, height: innerHeight,
      sceneAfter: !!(mail.compareDocumentPosition(document.querySelector('#contact .scene-host')) & Node.DOCUMENT_POSITION_FOLLOWING) };
  });
  assert.ok(contact.top >= 0 && contact.bottom <= contact.height, JSON.stringify(contact));
  assert.ok(contact.sceneAfter, 'contact actions precede the scene');
}

/** Bottom dock & consolidated native popover: on wide screens the named chapter
 * rail sits beside the tools pill; on all layouts Explore 3D, Pause, and Controls
 * (with carbon tally) sit on screen and open `#campus-controls` popover cleanly. */
export async function assertRuler(page, wide) {
  await page.waitForFunction(() => /CO₂e|Unavailable/.test(document.querySelector('[data-carbon-figure]')?.textContent ?? ''));
  const layout = await page.evaluate(() => {
    const box = el => { const b = el.getBoundingClientRect(); return { left: b.left, top: b.top, right: b.right, bottom: b.bottom, width: b.width, height: b.height }; };
    const current = document.querySelector('.rail-link[aria-current="true"]')?.dataset.railChapter ?? 'intro';
    const remote = document.querySelector('[data-scene-remote="pause"]');
    return {
      width: innerWidth, height: innerHeight,
      header: document.querySelector('.masthead').getBoundingClientRect().bottom,
      railShown: getComputedStyle(document.querySelector('.chapter-rail')).display !== 'none',
      railChapters: [...document.querySelectorAll('.rail-link')].map(link => link.dataset.railChapter),
      current,
      pauseShown: getComputedStyle(remote).display !== 'none',
      pauseMirrored: remote.getAttribute('aria-pressed') === document.querySelector('[data-scene-control="pause"]').getAttribute('aria-pressed'),
      bar: box(document.querySelector('.ruler')),
      tools: box(document.querySelector('.dock-tools')),
      controlsBtn: box(document.querySelector('[data-controls-trigger]')),
      card: box(document.querySelector(`.chapter[data-chapter="${current}"] .chapter-card`)),
      figure: document.querySelector('[data-carbon-figure]').textContent,
    };
  });
  assert.deepEqual(layout.railChapters, [...chapterIds]);
  if (wide && layout.width >= 1440) assert.equal(layout.railShown, true, JSON.stringify(layout));
  assert.equal(layout.pauseShown, true, JSON.stringify(layout));
  assert.ok(layout.pauseMirrored, 'the dock pause button mirrors the controls state');
  assert.match(layout.figure, /CO₂e|Unavailable/);
  const within = b => b.left >= -1 && b.right <= layout.width + 1 && b.top >= layout.header - 1 && b.bottom <= layout.height + 1;
  assert.ok(within(layout.tools), JSON.stringify(layout));
  if (wide) {
    const { bar, card } = layout;
    assert.ok(within(bar), JSON.stringify(layout));
    assert.ok(!(bar.left < card.right && bar.right > card.left && bar.top < card.bottom && bar.bottom > card.top), `the dock clears the card: ${JSON.stringify(layout)}`);
  }
  await page.locator('[data-controls-trigger]').click();
  const pop = await page.evaluate(() => {
    const el = document.getElementById('campus-controls');
    const b = el.getBoundingClientRect();
    return {
      open: el.matches(':popover-open') || el.classList.contains(':popover-open'),
      left: b.left, top: b.top, right: b.right, bottom: b.bottom,
      chips: el.querySelectorAll('.chip').length,
      weather: el.querySelector('[data-weather][aria-pressed="true"]')?.dataset.weather,
      season: el.querySelector('[data-season][aria-pressed="true"]')?.dataset.season,
      quality: el.querySelector('[data-quality][aria-pressed="true"]')?.dataset.quality,
      hour: document.querySelector('[data-hour-readout]').textContent,
      trees: document.querySelector('[data-tree-count]').textContent,
    };
  });
  assert.ok(pop.open && within(pop), JSON.stringify({ pop, layout }));
  assert.equal(pop.chips, 21, 'live + 6 weathers, now + 4 seasons, 3 plant/turn, 3 scene toggles, 3 qualities');
  assert.ok(['live', 'clear'].includes(pop.weather) && ['now', 'summer'].includes(pop.season) && pop.quality === 'auto', JSON.stringify(pop));
  assert.ok(pop.hour.trim() && /24/.test(pop.trees), JSON.stringify(pop));
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => {
    const el = document.getElementById('campus-controls');
    return el.matches(':popover-open') || el.classList.contains(':popover-open');
  }), false);
}

export async function assertSceneIsolation(page, portrait = false) {
  await page.setContent(`<style>body{margin:0}.scene-stage{position:${portrait ? 'absolute' : 'fixed'};inset:0;background:#123456}.scene-stage span{display:block;background:#abcdef;width:70px;height:80px}.chapter{position:relative;height:300px}.overlay{position:fixed;z-index:10;inset:0 50% 50% 0;background:red}</style><div class="chapter"><div class="scene-stage"><span></span></div></div><header class="overlay">Fake navigation and copy</header>`);
  const stage = page.locator('.scene-stage');
  const before = await stage.boundingBox();
  const isolated = await captureScene(stage);
  assert.deepEqual(await stage.boundingBox(), before, 'capture must not change scene geometry');
  assert.equal(await page.locator('.overlay').isVisible(), true, 'capture restores real page UI');
  await page.locator('.overlay').evaluate(el => el.style.visibility = 'hidden');
  const expected = await stage.screenshot();
  assert.deepEqual(isolated, expected, 'all captured pixels match the unobstructed scene, including its children');
}
