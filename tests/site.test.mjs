// The files that go live. Needs a build in dist (or DIST), but no browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

const dist = process.env.DIST ?? 'dist', site = 'https://chakibbelgaid.com';
const read = path => readFile(join(dist, path.endsWith('/') ? path + 'index.html' : path), 'utf8');
const files = (await readdir(dist, { recursive: true })).filter(f => f.endsWith('.html')), html = new Map(await Promise.all(files.map(async f => ['/' + f.replace(/(^|\/)index\.html$/, '$1'), await read('/' + f)])));
const all = (text, pattern) => [...text.matchAll(pattern)].map(m => m[1]), plain = s => s.replace(/&#38;|&amp;/g, '&');
const visible = s => s.slice(s.indexOf('<body')).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
const studies = await readdir(join(dist, 'work'));
// Pages that only lead somewhere else.
const forwards = path => /\/(live|wayrune)\/$/.test(path);

test('every address from before still answers', async () => {
  const cv = l => ['html', 'pdf'].map(x => `/resume/chakib-belgaid-product-engineer-${l}.${x}`);
  for (const path of ['/', '/live/', '/fr/live/', '/writing/rattle-zlib-tokens/', '/404.html', '/CNAME', '/.nojekyll', '/robots.txt', '/sitemap.xml', '/llms.txt', '/llm.txt', '/sw.js', '/favicon.svg', '/resume/resume.css', ...cv('en'), ...cv('fr'), ...['whispbook', 'wattch', 'mcq-scan'].flatMap(s => [`/work/${s}/`, `/fr/work/${s}/`])])
    assert.ok((await stat(join(dist, path.endsWith('/') ? path + 'index.html' : path))).isFile(), path);
  assert.equal((await read('/CNAME')).trim(), 'chakibbelgaid.com');
  // Sections that are linked from the profile README.
  for (const l of ['', '/fr']) for (const id of ['agentdiet', 'store-chat']) assert.match(html.get(`${l}/work/mcq-scan/`), new RegExp(`id="${id}"`));
});

test('/wayrune/ leads straight to the game, and stays out of search results', () => {
  const page = html.get('/wayrune/');
  assert.match(page, /http-equiv="refresh" content="0;url=https:\/\/wayrune-playtest\.chakib-belgaid\.workers\.dev\/"/);
  assert.match(page, /name="robots" content="noindex"/);
});

test('every internal link and file resolves, with its section', async () => {
  const broken = [];
  for (const [page, text] of html) for (const raw of [...all(text, /(?:href|src|srcset|data-when)="([^"]+)"/g), ...all(text, /property="og:image" content="([^"]+)"/g)]) {
    if (/^(mailto|data):/.test(raw)) continue;
    const to = new URL(plain(raw), site + page);
    // Other projects live on the same domain, from their own repositories.
    if (to.origin !== site || /^\/(wattch|borrowed-wings|borrowed-shapes-game|fractal-brushes|one-drop|town-of-three-shadows|a-flame-has-no-shadow)\//.test(to.pathname)) continue;
    const there = await stat(join(dist, decodeURIComponent(to.pathname), to.pathname.endsWith('/') ? 'index.html' : '')).catch(() => null);
    if (!there?.isFile()) broken.push(`${page} -> ${raw}`);
    else if (to.hash && html.has(to.pathname) && !html.get(to.pathname).includes(`id="${decodeURIComponent(to.hash.slice(1))}"`)) broken.push(`${page} -> ${raw} (no such section)`);
  }
  assert.deepEqual(broken, []);
});

test('each page names itself, and its other language names it back', () => {
  for (const [path, text] of html) {
    if (path.endsWith('.html') || forwards(path)) continue;
    assert.deepEqual(all(text, /rel="canonical" href="([^"]+)"/g), [site + path], path);
    assert.equal(all(text, /<html lang="(\w+)"/g)[0], path.startsWith('/fr/') ? 'fr' : 'en', path);
    assert.equal(all(text, /<h1[ >]/g).length, 1, `${path} has one h1`);
    assert.ok(all(text, /name="description" content="([^"]+)"/g)[0].length > 40, `${path} needs a longer description, for search results`);
    if (path.startsWith('/writing/')) continue;
    const en = path.replace(/^\/fr\//, '/'), pair = { en: site + en, fr: `${site}/fr${en}`, 'x-default': site + en };
    assert.deepEqual(Object.fromEntries([...text.matchAll(/rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map(m => [m[1], m[2]])), pair, path);
    assert.ok(html.has(`/fr${en}`), `${path} exists in French`);
  }
});

test('the sitemap lists every page once', async () => {
  const listed = all(await read('/sitemap.xml'), /<loc>([^<]+)<\/loc>/g).map(u => u.replace(site, '')), pages = [...html.keys()].filter(p => p !== '/404.html' && !forwards(p) && !p.endsWith('resume/'));
  assert.deepEqual(listed.toSorted(), pages.toSorted());
});

test('link previews have a 1200 x 630 picture of their own', async () => {
  const seen = new Map();
  for (const [path, text] of html) {
    if (path.endsWith('.html') || forwards(path) || path === '/writing/') continue;
    const [card] = all(text, /property="og:image" content="([^"]+)"/g), file = await readFile(join(dist, new URL(card).pathname));
    assert.ok(file.length < 300 * 1024, `${card} is under 300 KB`);
    // The size stands in the JPEG's start-of-frame marker.
    for (let i = 2; ;) { const kind = file[i + 1]; if (kind >= 0xc0 && kind <= 0xc2) { assert.deepEqual([file.readUInt16BE(i + 7), file.readUInt16BE(i + 5)], [1200, 630], card); break; } i += 2 + file.readUInt16BE(i + 2); }
    // A new post shows the valley until its own card is drawn.
    if (path.startsWith('/writing/') && card.endsWith('/home-en.jpg')) continue;
    assert.equal(seen.get(card), undefined, `${path} shares a card with ${seen.get(card)}`); seen.set(card, path);
  }
});

test('the French says the same: same figures, links and steps', () => {
  // 98.6 and 98,6 are the same number, and so are 2,628 and 2 628.
  const numbers = (s, comma) => (visible(s).replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#\w+;/g, ' ').replace(comma ? /(?<=\d)[\u202f\u00a0](?=\d{3})/g : /(?<=\d),(?=\d{3})/g, '').replace(comma ? /(?<=\d),(?=\d)/g : /$^/, '.').match(/\d+(\.\d+)*/g) ?? []).toSorted();
  const count = (s, tag) => all(visible(s), new RegExp(`<(${tag})[ >]`, 'g')).length, out = s => all(visible(s), /href="(https?:[^"]+)"/g);
  for (const path of ['/', '/map/', ...studies.map(s => `/work/${s}/`)]) {
    const en = html.get(path), fr = html.get('/fr' + path);
    assert.deepEqual(numbers(fr, true), numbers(en, false), path);
    assert.deepEqual(out(fr), out(en), path);
    for (const tag of ['h2', 'h3', 'p', 'li', 'figure', 'details', 'svg', 'button', 'input']) assert.equal(count(fr, tag), count(en, tag), `${path} ${tag}`);
  }
});

test('every project is in Places, on the map, in llms.txt and next to its neighbours', async () => {
  const llms = await read('/llms.txt');
  for (const path of ['/', '/fr/']) {
    const text = html.get(path), nav = text.slice(text.indexOf('id="places"'), text.indexOf('</nav>')), ids = all(text, /<article id="([^"]+)"/g);
    assert.ok(ids.length >= 13); assert.equal(new Set(ids).size, ids.length, 'no name is used twice');
    assert.deepEqual(all(nav, /href="#([^"]+)"/g).toSorted(), ids.toSorted(), path);
    const map = html.get(`${path}map/`); for (const id of ids) if (id !== 'notebook') assert.ok(all(map, /<a href="\/(?:fr\/)?#([^"]+)"/g).includes(id), `${id} is on ${path}map/, or listed under it`);
    for (const id of ids) if (id !== 'notebook') assert.ok(llms.includes(`${site}/#${id}`), `${id} is in llms.txt`);
  }
});
