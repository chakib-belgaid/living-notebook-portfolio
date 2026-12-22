// npm run pictures   builds the site and draws what is still missing: the town
// at the top of a new case study, and the share cards of new pages.
// npm run pictures -- all   draws every share card again.
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readdir } from "node:fs/promises";

const node = (...args) => { const r = spawnSync(process.execPath, args, { stdio: "inherit" }); if (r.status) process.exit(r.status); };
const build = (env = {}) => { const r = spawnSync("npm", ["run", "build", "--silent"], { encoding: "utf8", env: { ...process.env, ...env } }); if (r.status) { console.error(r.stdout + r.stderr); process.exit(1); } };
const card = (n) => existsSync(`world/public/assets/social/${n}.jpg`);
console.log("Building…"); build({ DRAWING: "1" });
const cases = await readdir("dist/work"), towns = cases.filter((s) => !existsSync(`world/work/${s}/paint.webp`));
if (towns.length) {
  console.log(`Painting ${towns.join(", ")}…`);
  const server = spawn(process.execPath, ["dev/serve.mjs", "--port", "5320"], { stdio: ["ignore", "pipe", "inherit"] });
  await new Promise((go) => server.stdout.once("data", go));
  try { node("dev/town-pictures.mjs", "http://127.0.0.1:5320/?lang=en", ...towns); } finally { server.kill(); }
  build();
}
const posts = (await readdir("dist/writing", { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
const missing = [...cases.filter((s) => !card(`${s}-en`) || !card(`${s}-fr`)), ...posts.filter((s) => !card(`writing-${s}`))];
if (process.argv.includes("all")) node("dev/share-cards.mjs"); else if (missing.length) node("dev/share-cards.mjs", ...missing);
if (missing.length || process.argv.includes("all")) build();
console.log(missing.length || towns.length ? "Done. Commit the new pictures with your page." : "Nothing was missing.");
