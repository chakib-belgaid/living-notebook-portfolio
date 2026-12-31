// What the browser tests share. They run against a served build:
//   npm run build && npm run preview     then, in another terminal, npm test
// TEST_URL is another address to test; CHROMIUM is another browser to use.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

export const base = process.env.TEST_URL || 'http://127.0.0.1:5199';
export const launch = () => chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });

/** Opens a page, runs `use`, and fails on any error the page throws. */
export async function visit(browser, path, options, use) {
  const { weather, init, ...context } = options, own = await browser.newContext({ viewport: { width: 1280, height: 800 }, timezoneId: 'Europe/Paris', locale: 'en-US', ...context }), errors = [], pending = new Set();
  let page;
  // Without a graphics card every frame is drawn by the processor. On a slow CI machine, leaving the valley alone has taken over 30 seconds, the usual limit.
  own.setDefaultTimeout(90000);
  try {
    // The weather never depends on the network or on the day.
    await own.route(/open-meteo\.com/, r => weather ? r.fulfill({ json: r.request().url().includes('geocoding') ? { results: [{ name: 'Paris', latitude: 48.85, longitude: 2.35 }] } : { current: weather } }) : r.abort());
    page = await own.newPage(); page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => pending.add(r)); for (const done of ['requestfinished', 'requestfailed']) page.on(done, r => pending.delete(r));
    // The world draws a sixteenth of the pixels: no test looks at the painting, and CI would spend nearly all its time on it.
    await page.addInitScript(() => Object.defineProperty(window, 'devicePixelRatio', { value: 0.25, configurable: true }));
    if (init) await page.addInitScript(init);
    await page.goto(base + path);
    await use(page);
    assert.deepEqual(errors, [], 'no page errors');
  } catch (error) {
    // What a slow run was waiting for, when it can't be repeated elsewhere.
    if (page) console.error(`  at ${page.url()}, page errors: ${errors.join('; ') || 'none'}, requests pending: ${[...pending].map(r => r.url()).join(' ') || 'none'}`);
    throw error;
  } finally { await own.close(); }
}
/** The valley, once it can be driven. `world.advance` moves time, however slow the machine draws. */
export const valley = (browser, path, options, use) => visit(browser, path, options, async page => {
  await page.waitForFunction(() => window.world, null, { timeout: 60000 });
  await use(page, {
    state: () => page.evaluate(() => world.state()),
    wait: seconds => page.evaluate(s => world.advance(s), seconds),
    /** Paddles to a stop, 0 to 7, and gives the town time to wake. */
    paddle: (stop, seconds = 6) => page.evaluate(([f, s]) => { scrollTo({ top: f * (document.body.scrollHeight - innerHeight), behavior: 'instant' }); dispatchEvent(new Event('scroll')); world.advance(s); }, [stop / 7, seconds]),
    awake: () => page.locator('#trail .awake').count(),
    /** Waits for a state of the world, moving time along. */
    until: async (test, what) => { for (let i = 0; i < 40; i++) { if (test(await page.evaluate(() => { world.advance(0.5); return world.state(); }))) return; await page.waitForTimeout(100); } assert.fail(`never: ${what} ${JSON.stringify(await page.evaluate(() => world.state()))}`); },
  });
});
/** Eleven in the morning, whatever the clock says. */
export const day = page => page.evaluate(() => { const h = document.querySelector('#hour'); h.value = '11'; h.oninput(); });
/** Waits until the panel of a town or a project shows. */
export const opened = page => page.waitForFunction(() => document.querySelector('#pages').getBoundingClientRect().width > 0 && getComputedStyle(document.querySelector('#pages')).visibility === 'visible' && getComputedStyle(document.querySelector('#pages')).opacity > 0.5, null, { timeout: 15000 });
