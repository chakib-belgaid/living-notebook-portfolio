// Exercise the command and inspect what reaches a local Git remote. No GitHub or browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const command = fileURLToPath(new URL('../dev/article.mjs', import.meta.url));
const article = 'world/writing/one/index.mdx', card = 'world/public/assets/social/writing-one.jpg';
const draft = '---\ntitle: One\ndescription: A short description.\ndate: 2026-01-01\ndraft: true\n---\n\nText.\n';

function workspace(t, { check = '', previewOnly = false } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'article-')), cwd = join(root, 'post');
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(cwd);
  // Keep the caller's Git index, credentials and test runner out of the fixture.
  const env = { HOME: root, PATH: `${cwd}/bin:${process.env.PATH}`, GIT_CONFIG_NOSYSTEM: '1' };
  const git = (...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim();
  const write = (file, contents, mode) => {
    mkdirSync(dirname(join(cwd, file)), { recursive: true });
    writeFileSync(join(cwd, file), contents, { mode });
  };
  const read = file => readFileSync(join(cwd, file), 'utf8');
  git('init', '-q', '-b', 'post/one');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.invalid');
  git('init', '--bare', '-q', '../origin.git');
  git('remote', 'add', 'origin', '../origin.git');
  write('bin/gh', `#!/bin/sh\necho '[{"url":"https://example.invalid/1"}]'\n`, 0o755);
  write('package.json', JSON.stringify({ scripts: { build: 'node build.mjs' } }));
  write('build.mjs', `
    import { mkdirSync, writeFileSync } from 'node:fs';
    if (${previewOnly} && process.env.DRAFT !== 'one') process.exit(0);
    mkdirSync('dist/writing/one', { recursive: true });
    writeFileSync('dist/writing/one/index.html', process.env.DRAFT ? 'Preview' : 'Published');
  `);
  write('dev/share-cards.mjs', `
    import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
    if (!existsSync('dist/writing/one/index.html')) process.exit(0);
    mkdirSync('world/public/assets/social', { recursive: true });
    writeFileSync('${card}', 'New card');
  `);
  copyFileSync(new URL('../dev/serve.mjs', import.meta.url), join(cwd, 'dev/serve.mjs'));
  write('tests/articles.test.mjs', '');
  write('tests/site.test.mjs', check);
  git('add', '.');
  git('commit', '-qm', 'Site');
  git('push', '-q', 'origin', 'HEAD:main');
  write(article, draft);
  const run = (action, extra) => spawnSync(process.execPath, [command, action], { cwd, env: { ...env, ...extra }, encoding: 'utf8' });
  return { git, write, read, publish: extra => run('publish', extra), preview: () => run('check') };
}

test('publish pushes only this post, its pictures and its card', t => {
  const { git, write, read, publish } = workspace(t);
  const picture = 'world/writing/one/chart.svg';
  write(picture, '<svg/>');
  write('world/writing/two.md', draft);
  write('world/public/assets/social/writing-two.jpg', 'Unrelated card');
  const result = publish();
  assert.equal(result.status, 0, result.stderr);
  const files = git('diff', '--name-only', 'origin/main', 'origin/post/one').split('\n');
  assert.deepEqual(files, [article, picture, card].sort());
  assert.equal(read('dist/writing/one/index.html'), 'Published');
  assert.equal(git('diff', '--cached', '--name-only'), '');
});

test('publish stops before pushing and preserves unrelated staged work', t => {
  const { git, write, read, publish } = workspace(t);
  const other = 'world/writing/two.md';
  write(other, draft);
  git('add', other);
  const result = publish();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /staged.*two\.md/s);
  assert.equal(git('diff', '--cached', '--name-only'), other);
  assert.equal(read(article), draft);
  assert.equal(git('ls-remote', 'origin', 'refs/heads/post/one'), '');
});

test('another draft staged while the checks run stays local', t => {
  const { git, write, read, publish } = workspace(t, {
    check: `import { execFileSync } from 'node:child_process'; execFileSync('git', ['add', 'world/writing/two.md']);`,
  });
  write('world/writing/two.md', draft);
  const result = publish();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /staged.*two\.md/s);
  assert.equal(git('diff', '--cached', '--name-only'), 'world/writing/two.md');
  assert.equal(read(article), draft);
  assert.equal(git('ls-remote', 'origin', 'refs/heads/post/one'), '');
});

const correction = draft + 'A correction saved during the checks.\n';
const save = `import { writeFileSync } from 'node:fs'; writeFileSync('${article}', ${JSON.stringify(correction)});`;

test('a failed check leaves a correction saved during publication intact', t => {
  const { git, read, publish } = workspace(t, { check: save + 'process.exitCode = 1;' });
  const result = publish();
  assert.equal(result.status, 1);
  assert.equal(read(article), correction);
  assert.equal(git('diff', '--cached', '--name-only'), '');
  assert.equal(git('ls-remote', 'origin', 'refs/heads/post/one'), '');
});

test('passing checks cannot publish a later edit', t => {
  const { git, read, publish } = workspace(t, { check: save });
  const result = publish();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /changed during/i);
  assert.equal(read(article), correction);
  assert.equal(git('diff', '--cached', '--name-only'), '');
  assert.equal(git('rev-parse', 'HEAD'), git('rev-parse', 'origin/main'));
  assert.equal(git('ls-remote', 'origin', 'refs/heads/post/one'), '');
});

test('a failed check still restores an untouched draft', t => {
  const { read, publish } = workspace(t, { check: 'process.exitCode = 1;' });
  const result = publish();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /checks failed/);
  assert.equal(read(article), draft);
});

test('a stale card and draft preview cannot make up for a missing production page', t => {
  const { git, write, read, publish, preview } = workspace(t, { previewOnly: true });
  write(card, 'Old card');
  const result = publish({ DRAFT: 'one' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /no \/writing\/one\//);
  assert.equal(read(article), draft);
  assert.equal(read(card), 'Old card');
  assert.equal(git('ls-remote', 'origin', 'refs/heads/post/one'), '');
  const checked = preview();
  assert.equal(checked.status, 0, checked.stderr);
});
