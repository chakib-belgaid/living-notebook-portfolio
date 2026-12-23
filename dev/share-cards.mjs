// Draws the 1200 x 630 pictures that links to the site show elsewhere: one
// for the valley and one per case study, in both languages, and one per post.
// The words and the pictures come from the built pages.
//   npm run build && npm run share-cards [-- home wattch my-post ...]
// Set CHROMIUM to use another browser than Playwright's own.
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdir, readdir, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const at = (p) => fileURLToPath(new URL(p, import.meta.url)), out = at("../world/public/assets/social/"), only = process.argv.slice(2);
const wanted = (n) => !only.length || only.includes(n), port = 5321, base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, [at("./serve.mjs"), "--port", port], { stdio: ["ignore", "pipe", "inherit"] });
await new Promise((go, stop) => { server.stdout.once("data", go); server.once("exit", () => stop(Error(`Port ${port} is taken`))); });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
await mkdir(out, { recursive: true });

/** The whole valley, painted, from above. */
async function valley() {
  const page = await browser.newPage({ viewport: { width: 1320, height: 620 } });
  await page.goto(base + "/?lang=en"); await page.waitForFunction(() => window.world);
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    document.querySelector('.chip[value="clear"]').click(); world.setSeason("summer"); world.setHour(11, false);
    for (let i = 1; i <= 7; i++) { scrollTo({ top: (i / 7) * (document.body.scrollHeight - innerHeight), behavior: "instant" }); dispatchEvent(new Event("scroll")); world.advance(9); }
    world.rise(true); world.advance(12);
  });
  await page.addStyleTag({ content: "header, footer, #cost, #trail, #hello, #pins, #place, #show, #pages, #finish { display: none !important } #scene { opacity: 1 !important; transition: none !important }" });
  const png = await page.screenshot({ type: "png" }); await page.close();
  return `<img src="data:image/png;base64,${png.toString("base64")}" style="object-position: 50% 62%">`;
}
async function card(name, path, picture, words) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: "light" });
  await page.goto(base + path);
  const art = picture ?? await page.evaluate(() => { const t = document.querySelector(".town .paint"), m = document.querySelector(".map img"); return m ? `<img src="${m.currentSrc}" style="object-position: 50% 45%">` : t ? `<img src="${t.src}" style="object-position: 50% 74%">` : document.querySelector(".sprout").outerHTML + document.querySelector(".defs").outerHTML; });
  const [title, line] = words ?? await page.evaluate(() => [document.querySelector("h1").textContent, (document.querySelector(".study .ask") ?? { textContent: "" }).textContent]);
  await page.evaluate(({ art, title, line, post }) => {
    document.documentElement.innerHTML = `<head><style>
      @font-face { font-family: N; font-weight: 400 800; src: url(/fonts/newsreader-normal.woff2); } @font-face { font-family: N; font-style: italic; src: url(/fonts/newsreader-italic.woff2); }
      * { box-sizing: border-box; margin: 0; } body { width: 1200px; height: 630px; background: #f7f5ef; color: #35435a; font-family: N; display: grid; grid-template-rows: minmax(0, 1fr) auto; }
      .art { min-height: 0; overflow: hidden; padding: ${post ? "24px 56px 0" : 0}; } .art img { display: block; width: 100%; height: 100%; object-fit: cover; } .sprout { display: block; width: 100%; height: 100%; } .defs { position: absolute; width: 0; height: 0; }
      .sprout path { fill: none; stroke-linecap: round; stroke-linejoin: round; opacity: 0.86; } .sprout circle { opacity: 0.8; }
      ${["#6fa9c4", "#86ad74", "#d694ac", "#d8b066", "#9b8cc0"].map((c, i) => `path.c${i} { stroke: ${c} } circle.c${i} { fill: ${c} }`).join(" ")}
      .words { padding: 20px 56px 34px; } h1 { font-size: ${post ? 58 : 66}px; font-weight: 500; line-height: 1.06; letter-spacing: -0.015em; text-wrap: balance; }
      p { display: flex; justify-content: space-between; align-items: baseline; gap: 40px; margin-top: 10px; font-size: 32px; line-height: 1.2; font-style: italic; color: #56647b; } p b { flex: none; font-weight: 500; font-style: normal; color: #b34a33; }
    </style></head><body><div class="art">${art}</div><div class="words"><h1></h1><p><span></span><b></b></p></div></body>`;
    document.querySelector("h1").textContent = title; document.querySelector("span").textContent = line; document.querySelector("b").textContent = title === "Chakib Belgaid" ? "chakibbelgaid.com" : "Chakib Belgaid";
  }, { art, title, line, post: name.startsWith("writing-") });
  await page.evaluate(async () => { await document.fonts.load("500 60px N"); await document.fonts.load("italic 30px N"); await Promise.all([...document.images].map((i) => i.decode())); });
  const spill = await page.evaluate(() => { const w = document.querySelector(".words").getBoundingClientRect(), a = document.querySelector(".art").getBoundingClientRect(), n = document.querySelector("b").getBoundingClientRect(); return w.bottom > 630.5 || document.body.scrollWidth > 1200 || a.height < 260 || n.right > 1145; });
  if (spill) throw Error(`The words of ${name} don't fit on its card`);
  const file = `${out}${name}.jpg`; await page.screenshot({ path: file, type: "jpeg", quality: 84 }); await page.close();
  console.log(`${name}.jpg ${Math.round((await stat(file)).size / 1024)} KB`);
}
try {
  const jobs = [];
  if (wanted("home")) jobs.push(valley().then(async (art) => { await card("home-en", "/work/wattch/", art, ["Chakib Belgaid", "Applied AI and product engineer, Ph.D."]); await card("home-fr", "/work/wattch/", art, ["Chakib Belgaid", "Ingénieur IA appliquée et produit, Ph.D."]); }));
  if (wanted("map")) jobs.push(card("map-en", "/map/", undefined, ["The whole valley, already painted", "Energy, local AI, agents and games on one map"]), card("map-fr", "/fr/map/", undefined, ["Toute la vallée, déjà peinte", "Énergie, IA locale, agents et jeux sur une carte"]));
  for (const s of await readdir(at("../dist/work"))) if (wanted(s)) jobs.push(card(`${s}-en`, `/work/${s}/`), card(`${s}-fr`, `/fr/work/${s}/`));
  for (const e of await readdir(at("../dist/writing"), { withFileTypes: true })) if (e.isDirectory() && wanted(e.name)) jobs.push(card(`writing-${e.name}`, `/writing/${e.name}/`));
  await Promise.all(jobs);
} finally { await browser.close(); server.kill(); }
