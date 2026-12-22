// An article from its first line to its pull request, each in its own worktree.
//   npm run article -- new "My title"   a branch, a folder next to this one, and a draft
//   npm run article -- check            what CI checks for an article
//   npm run article -- publish          no longer a draft: card, checks, push, pull request
//   npm run article -- clean            removes the worktrees of merged articles
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { slugOf, today } from "../world/slug.mjs";

/** Runs a command and shows it working. */
function run(command, args, cwd, env) {
  const r = spawnSync(command, args, { cwd, stdio: "inherit", env: { ...process.env, ...env } });
  if (r.status !== 0) throw Error(`${command} ${args.join(" ")} failed`);
}
/** Runs a command quietly and gives back what it said. */
function ask(command, args, cwd) {
  const r = spawnSync(command, args, { cwd, encoding: "utf8" });
  if (r.status !== 0) throw Error(r.stderr?.trim() || r.error?.message || `${command} ${args.join(" ")} failed`);
  return r.stdout.trimEnd();
}
/** Every worktree of the repository, the main one first. */
const worktrees = () => ask("git", ["worktree", "list", "--porcelain"]).split("\n\n").map((w) => ({ path: w.match(/^worktree (.+)$/m)?.[1], tip: w.match(/^HEAD (.+)$/m)?.[1], branch: w.match(/^branch refs\/heads\/(.+)$/m)?.[1] }));
const homes = (slug) => [`${slug}.md`, `${slug}.mdx`, `${slug}/index.md`, `${slug}/index.mdx`].map((f) => `world/writing/${f}`);
/** What belongs to an article. The two workflows in .github divide the work along the same line. */
const ofArticle = (path) => /^world\/(writing\/|public\/assets\/social\/writing-[^/]+\.jpg$)/.test(path);

/** The text of a draft as it goes out: dated today, without its draft line. A page that is out already stays as it is. */
export function ready(text, date) {
  const [head] = text.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/) ?? [];
  if (!head) throw Error("The article doesn't open with its title, description and date between two lines of ---.");
  if (/^description: "One or two sentences on what it says\."$/m.test(head)) throw Error("The description is still the one it came with.");
  if (["", "Start here."].includes(text.slice(head.length).trim())) throw Error("The article is still empty.");
  const flag = /^draft[ \t]*:[ \t]+(?:true|True|TRUE)[ \t]*(?:#.*)?\r?\n/m;
  if (!flag.test(head)) return text;
  return head.replace(flag, "").replace(/^date[ \t]*:[ \t]+.*$/m, `date: ${date}`) + text.slice(head.length);
}
/** The title as written in the front matter, with or without quotes. */
export function titleOf(text) {
  const t = text.match(/^title: (.+)$/m)?.[1].trim() ?? "";
  return /^".*"$/.test(t) ? JSON.parse(t) : t.replace(/^'(.*)'$/, (_, s) => s.replaceAll("''", "'"));
}

function start(title) {
  const slug = slugOf(title);
  if (!slug) throw Error('It needs a title: npm run article -- new "My title"');
  const branch = `post/${slug}`, folder = `${worktrees()[0].path}-post-${slug}`;
  run("git", ["fetch", "--quiet", "origin", "main"]);
  if (ask("git", ["ls-tree", "--full-tree", "--name-only", "origin/main", "--", ...homes(slug)])) throw Error(`There is an article at /writing/${slug}/ already.`);
  // Without --no-track, a plain push would aim at main.
  ask("git", ["worktree", "add", "--no-track", "-b", branch, folder, "origin/main"]);
  ask(process.execPath, ["world/new.mjs", "article", title], folder);
  run("npm", ["ci", "--prefer-offline", "--no-audit", "--no-fund", "--loglevel=error"], folder);
  console.log(`\nYour draft: ${folder}/world/writing/${slug}.md\n\n1. cd "${folder}"\n2. npm run dev, then http://127.0.0.1:4321/writing/${slug}/\n3. npm run article -- publish\n\nIt stays on this machine until you publish.`);
}

const freePort = () => new Promise((go, no) => { const s = createServer().once("error", no).listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => go(port)); }); });
/** The article of this branch, if it is an article's. */
const current = () => ask("git", ["branch", "--show-current"]).match(/^post\/(.+)$/)?.[1];
function build(slug, { preview = false } = {}) {
  // Only a standalone check can include a draft. Publish must see the page as it goes live.
  run("npm", ["run", "build", "--silent"], undefined, { DRAFT: preview ? slug : undefined, FOLDER: undefined });
  if (slug && !existsSync(`dist/writing/${slug}/index.html`)) throw Error(`The build has no /writing/${slug}/, so there is nothing to check.`);
}

async function check() {
  build(current(), { preview: true });
  await testPages();
}

async function testPages() {
  const port = await freePort(), server = spawn(process.execPath, ["dev/serve.mjs", "--port", port], { stdio: ["ignore", "pipe", "inherit"] });
  try {
    await new Promise((go, no) => { server.stdout.once("data", go); server.once("exit", () => no(Error("The preview didn't start."))); });
    const tests = spawn(process.execPath, ["--test", "tests/site.test.mjs", "tests/articles.test.mjs"], { stdio: "inherit", env: { ...process.env, TEST_URL: `http://127.0.0.1:${port}` } });
    if (await new Promise((go) => tests.once("exit", go)) !== 0) throw Error("The checks failed.");
  } finally { server.kill(); }
}

async function publish() {
  const branch = ask("git", ["branch", "--show-current"]), slug = current();
  if (!slug) throw Error(`This is ${branch || "no branch"}, not an article's. Go to its folder first.`);
  const file = homes(slug).find((f) => existsSync(f)), card = `world/public/assets/social/writing-${slug}.jpg`;
  if (!file) throw Error(`No article in world/writing is called ${slug}, as the branch is.`);
  const changed = ask("git", ["status", "--porcelain", "-z", "--untracked-files=all", "--no-renames"]).split("\0").filter(Boolean).map((l) => l.slice(3));
  const strays = changed.filter((f) => !ofArticle(f));
  if (strays.length) throw Error(`These aren't part of the article. Commit them or put them back first:\n  ${strays.join("\n  ")}`);
  // Only folder articles bring their own pictures. Other drafts can share this worktree.
  const folder = `world/writing/${slug}/`;
  const pictures = changed.filter((f) => file.startsWith(folder) && f.startsWith(folder) && /\.(avif|gif|jpe?g|png|svg|webp)$/i.test(f));
  const paths = [file, ...pictures, card];
  function checkIndex() {
    const staged = ask("git", ["diff", "--cached", "--name-only", "--no-renames", "-z"]).split("\0");
    const other = staged.filter((f) => f && !paths.includes(f));
    if (other.length) throw Error(`Unrelated files are staged. Unstage them before publishing:\n  ${other.join("\n  ")}`);
  }
  checkIndex();
  const draft = readFileSync(file, "utf8"), text = ready(draft, today()), title = titleOf(text);
  const unchanged = () => existsSync(file) && readFileSync(file, "utf8") === text;
  if (text !== draft) writeFileSync(file, text);
  try {
    build(slug);
    run(process.execPath, ["dev/share-cards.mjs", slug]);
    build(slug);
    await testPages();
    checkIndex();
  } catch (error) {
    if (text !== draft && unchanged()) writeFileSync(file, draft);
    throw error;
  }
  if (!unchanged()) throw Error(`${file} changed during the checks. Your edits are still local. Run publish again to check them.`);
  ask("git", ["--literal-pathspecs", "add", "--", ...paths]);
  if (ask("git", ["diff", "--cached", "--name-only"])) ask("git", ["--literal-pathspecs", "commit", "--only", "-m", `add [writing]: ${title}`, "--", ...paths]);
  const code = ask("git", ["diff", "--name-only", "origin/main...HEAD"]).split("\n").filter((f) => f && !ofArticle(f));
  if (code.length) console.log(`\nThe full tests will run too, because of:\n  ${code.join("\n  ")}`);
  run("git", ["push", "--set-upstream", "origin", branch]);
  const open = JSON.parse(ask("gh", ["pr", "list", "--head", branch, "--state", "open", "--json", "url"]))[0]?.url;
  const url = open ?? ask("gh", ["pr", "create", "--base", "main", "--head", branch, "--title", `Article: ${title}`, "--body", `Goes live at https://chakibbelgaid.com/writing/${slug}/ when it is merged.`]);
  console.log(`\n${url}\nMerging it puts it online. After that: npm run article -- clean`);
}

function clean() {
  const [main, ...others] = worktrees(), here = ask("git", ["rev-parse", "--show-toplevel"]);
  const posts = others.filter((w) => w.branch?.startsWith("post/"));
  for (const { path, tip, branch } of posts) {
    // Only what was merged as it stands here: a commit made since would be lost.
    const merged = JSON.parse(ask("gh", ["pr", "list", "--head", branch, "--state", "merged", "--json", "headRefOid"], main.path)).some((p) => p.headRefOid === tip);
    const why = !merged ? "not merged as it stands here" : path === here ? "you are in it" : ask("git", ["status", "--porcelain"], path) ? "it has changes that aren't committed" : null;
    if (why) { console.log(`Kept ${branch}: ${why}`); continue; }
    ask("git", ["worktree", "remove", path], main.path); ask("git", ["branch", "-D", branch], main.path);
    console.log(`Removed ${branch}`);
  }
  ask("git", ["worktree", "prune"], main.path);
  if (!posts.length) console.log("No article has a worktree.");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [what, ...rest] = process.argv.slice(2), does = { new: () => start(rest.join(" ")), check, publish, clean }[what];
  try { if (!does) throw Error('npm run article -- new "My title" | check | publish | clean'); await does(); }
  catch (error) { console.error(`\n${error.message}`); process.exitCode = 1; }
}
