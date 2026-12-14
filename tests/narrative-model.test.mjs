// Pure checks of the narrative model, URL helpers and return records.
// Run: node --test tests/narrative-model.test.mjs (Node strips the types).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chapterIds, resolveFragment, nextChapterId, activeNavHref, fragmentAliases, chapterOrder } from '../src/narrative/model.ts';
import { chapters } from '../src/narrative/content.ts';
import { hrefForTarget, inPageDestination, isCaseLink } from '../src/navigation.ts';
import { sceneCues } from '../src/narrative/scene-adapter.ts';
import { viewMode, motionPreference, liveByDefault, qualityChoice, qualityFor, detailFor } from '../src/narrative/preferences.ts';
import { parseReturnRecord, parseRestoreRecord, returnQuery, caseKey, CASE_PATH, RESTORE_TTL_MS } from '../src/narrative/return-state.ts';

test('resolveFragment: empty and #intro are the opening', () => {
  assert.deepEqual(resolveFragment(''), { chapter: 'intro', target: 'intro' });
  assert.deepEqual(resolveFragment('#'), { chapter: 'intro', target: 'intro' });
  assert.deepEqual(resolveFragment('#intro'), { chapter: 'intro', target: 'intro' });
});

test('resolveFragment: every canonical chapter, with or without #', () => {
  for (const id of chapterIds) {
    assert.deepEqual(resolveFragment(`#${id}`), { chapter: id, target: id });
    assert.deepEqual(resolveFragment(id), { chapter: id, target: id });
  }
});

test('resolveFragment: legacy aliases land on their chapters and their own anchors', () => {
  assert.deepEqual(resolveFragment('#work'), { chapter: 'mcq-scan', target: 'mcq-scan' });
  assert.deepEqual(resolveFragment('#wattch'), { chapter: 'energy-tools', target: 'wattch' });
  assert.deepEqual(resolveFragment('#bplog'), { chapter: 'about', target: 'bplog' });
  // #workshop opens the notebook at the Areobot experiment.
  assert.deepEqual(resolveFragment('#workshop'), { chapter: 'areobot', target: 'workshop' });
  assert.deepEqual(Object.keys(fragmentAliases).sort(), ['agentdiet', 'bplog', 'wattch', 'work', 'workshop']);
});

test('resolveFragment: unknown, case-only and prototype names resolve to nothing', () => {
  for (const hash of ['#nope', '#whispbook', '#Work', '#constructor', '#toString', '#__proto__', '#context']) {
    assert.equal(resolveFragment(hash), null, hash);
  }
  // A malformed escape names nothing and does not throw.
  for (const hash of ['#%zz', '#%', '#work%E0%A4%A']) assert.equal(resolveFragment(hash), null, hash);
  // Percent-encoded ids are decoded once.
  assert.deepEqual(resolveFragment('#energy%2Dtools'), { chapter: 'energy-tools', target: 'energy-tools' });
});

test('chapter order and nextChapterId', () => {
  assert.deepEqual([...chapterIds], ['intro', 'mcq-scan', 'leastward', 'whisperbook', 'energy-tools', 'areobot', 'innovation', 'mcpfs', 'about', 'contact']);
  assert.deepEqual(chapters.map(c => c.id), [...chapterIds]);
  assert.equal(nextChapterId('intro'), 'mcq-scan');
  assert.equal(nextChapterId('mcq-scan'), 'leastward');
  assert.equal(nextChapterId('whisperbook'), 'energy-tools');
  assert.equal(nextChapterId('about'), 'contact');
  assert.equal(nextChapterId('contact'), null);
  assert.equal(chapterOrder('mcq-scan'), 1);
});

test('activeNavHref: Work covers all project chapters', () => {
  assert.equal(activeNavHref('intro'), null);
  for (const id of ['mcq-scan', 'leastward', 'whisperbook', 'energy-tools', 'areobot', 'innovation', 'mcpfs']) assert.equal(activeNavHref(id), '#mcq-scan', id);
  assert.equal(activeNavHref('about'), '#about');
  assert.equal(activeNavHref('contact'), '#contact');
});

test('scene progress advances monotonically from Sketch through Blueprint and Build to Bloom', () => {
  const progress = Object.fromEntries(chapters.map(c => [c.id, c.scene.progress]));
  assert.deepEqual(progress, { intro: 0, 'mcq-scan': 0.3, leastward: 0.6, whisperbook: 0.78, 'energy-tools': 0.87, areobot: 0.89, innovation: 0.91, mcpfs: 0.93, about: 0.94, contact: 1 });
});

test('hrefForTarget keeps every query parameter and drops the hash for the opening', () => {
  const current = 'https://example.test/?view=garden&lang=fr&quality=low&utm_source=x#work';
  assert.equal(hrefForTarget(current, 'wattch'), 'https://example.test/?view=garden&lang=fr&quality=low&utm_source=x#wattch');
  assert.equal(hrefForTarget(current, 'intro'), 'https://example.test/?view=garden&lang=fr&quality=low&utm_source=x');
});

test('inPageDestination takes over same-document chapter links only', () => {
  const here = 'https://example.test/?lang=ar#intro';
  assert.deepEqual(inPageDestination('#whisperbook', here), { chapter: 'whisperbook', target: 'whisperbook' });
  assert.deepEqual(inPageDestination('/?lang=ar#workshop', here), { chapter: 'areobot', target: 'workshop' });
  assert.equal(inPageDestination('/?lang=fr#work', here), null, 'another query is another document');
  assert.equal(inPageDestination('/work/whispbook/', here), null);
  assert.equal(inPageDestination('https://github.com/x#work', here), null);
  assert.equal(inPageDestination('#unknown', here), null);
});

test('case links: the retained routes in both languages, same origin only', () => {
  const here = 'https://example.test/';
  for (const path of ['/work/whispbook/', '/fr/work/whispbook/', '/work/wattch/', '/fr/work/mcq-scan/', '/work/mcq-scan']) assert.ok(isCaseLink(path, here), path);
  for (const path of ['/resume/x.pdf', 'https://evil.test/work/whispbook/', '/work/', '/ar/work/whispbook/']) assert.ok(!isCaseLink(path, here), path);
  assert.ok(CASE_PATH.test('/work/wattch/'));
  assert.equal(caseKey('/fr/work/whispbook'), 'notebook:return:/fr/work/whispbook/');
});

test('return records are validated, never trusted', () => {
  const good = { v: 1, chapter: 'whisperbook', offset: 0.4, query: '?view=garden&lang=fr' };
  assert.deepEqual(parseReturnRecord(JSON.stringify(good)), good);
  assert.equal(parseReturnRecord(null), null);
  assert.equal(parseReturnRecord('{oops'), null);
  for (const bad of [
    { ...good, v: 2 }, { ...good, chapter: 'whispbook' }, { ...good, offset: 1.5 }, { ...good, offset: -0.1 },
    { ...good, offset: 'NaN' }, { ...good, query: 'https://evil.test/' }, { ...good, query: '?' + 'x'.repeat(600) },
  ]) assert.equal(parseReturnRecord(JSON.stringify(bad)), null, JSON.stringify(bad).slice(0, 80));
  assert.equal(returnQuery(''), '');
  assert.equal(returnQuery('?'), '');
  assert.equal(returnQuery('?lang=fr'), '?lang=fr');
  assert.equal(returnQuery('?' + 'x'.repeat(600)), '');
});

test('restore records expire', () => {
  const now = 1_000_000;
  const record = { v: 1, chapter: 'whisperbook', offset: 0.25, t: now - 1000 };
  assert.deepEqual(parseRestoreRecord(JSON.stringify(record), now), record);
  assert.equal(parseRestoreRecord(JSON.stringify({ ...record, t: now - RESTORE_TTL_MS - 1 }), now), null);
  assert.equal(parseRestoreRecord(JSON.stringify({ ...record, t: now + 5000 }), now), null);
  assert.equal(parseRestoreRecord(JSON.stringify({ ...record, chapter: 'garden' }), now), null);
});

test('the model and the scene adapter agree on progress and phase for every chapter', () => {
  for (const c of chapters) {
    assert.equal(sceneCues[c.id].progress, c.scene.progress, `${c.id} progress`);
    assert.equal(sceneCues[c.id].stage, c.scene.phase, `${c.id} phase`);
  }
  assert.equal(sceneCues.about.stage, 'build', 'Bloom is held back for Contact');
});

test('view: bare, garden and unknown values are guided; read and stills show stills', () => {
  const at = q => viewMode(`https://example.test/${q}`);
  assert.equal(at(''), 'guided');
  assert.equal(at('?view=garden'), 'guided');
  assert.equal(at('?view=explore'), 'guided');
  assert.equal(at('?view=read#whisperbook'), 'stills');
  assert.equal(at('?lang=fr&view=stills'), 'stills');
});

test('motion: system reduced wins over the visitor\'s pause, and neither is a snap', () => {
  assert.equal(motionPreference(false, false), 'normal');
  assert.equal(motionPreference(false, true), 'user-paused');
  assert.equal(motionPreference(true, false), 'system-reduced');
  assert.equal(motionPreference(true, true), 'system-reduced');
});

test('the live scene loads by default only in guided mode without reduced motion or save-data, unless asked', () => {
  const base = { mode: 'guided', systemReduced: false, saveData: false, asked: false };
  assert.equal(liveByDefault(base), true);
  assert.equal(liveByDefault({ ...base, systemReduced: true }), false);
  assert.equal(liveByDefault({ ...base, saveData: true }), false);
  assert.equal(liveByDefault({ ...base, systemReduced: true, asked: true }), true);
  assert.equal(liveByDefault({ ...base, mode: 'stills', asked: true }), false, 'stills mode is left through the control, which changes the mode');
});

test('quality: ?quality=low asks for the light build on any screen; auto follows the screen', () => {
  const url = q => `https://example.test/${q}`;
  assert.equal(qualityChoice(url('?quality=low'), 'full'), 'light');
  assert.equal(qualityChoice(url('?quality=full'), 'light'), 'full');
  assert.equal(qualityChoice(url(''), 'light'), 'light');
  assert.equal(qualityChoice(url(''), 'bogus'), 'auto');
  assert.equal(qualityFor('auto', true), 'light');
  assert.equal(qualityFor('auto', false), 'full');
  assert.equal(detailFor('light', false, url('?quality=low')), 'low');
  assert.equal(detailFor('light', false, url('')), 'full');
  assert.equal(detailFor('light', true, url('')), 'low');
  assert.equal(detailFor('full', true, url('')), 'full');
});
