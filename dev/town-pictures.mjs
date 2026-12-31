// Paints the town at the top of each case study: the pencil sketch, the
// finished watercolor, both again at night, and a map of when the roots
// reach each spot, so the page can replay them without 3D.
// `npm run pictures` runs it for new case studies. By hand:
//   npm run build && npm run preview -- --port 5320
//   npm run town-pictures -- "http://127.0.0.1:5320/?lang=en" [slug ...]
// Set CHROMIUM to use another browser than Playwright's own.
import { chromium } from "playwright";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { places } from "../world/places.ts";

const [base, ...only] = process.argv.slice(2);
const work = new URL("../world/work/", import.meta.url), towns = {}; // each case study's stop along the river
for (const d of await readdir(work, { withFileTypes: true })) if (d.isDirectory()) { const id = /^town: \{ id: (\w+)/m.exec(await readFile(new URL(`${d.name}/en.mdx`, work), "utf8"))?.[1]; towns[d.name] = places.findIndex((p) => p.id === id) + 1; }
const size = { width: 1280, height: 560 }, FRAMES = 17, STEP = 0.8;

async function paint(browser, slug) {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: 1.25 });
  await page.goto(base); await page.waitForFunction(() => window.world);
  // Time only moves when asked, so nothing is drawn between two pictures.
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await page.addStyleTag({ content: "header, footer, #cost, #trail, #hello, #pins, #place, #show, #pages, #finish { display: none !important } #scene { opacity: 1 !important; transition: none !important }" });
  const shot = () => page.screenshot({ type: "png" }).then((b) => b.toString("base64"));
  const set = (hour, paper) => page.evaluate(([hour, paper, stop]) => {
    document.documentElement.style.setProperty("--page", paper); document.body.style.background = paper;
    document.querySelector('.chip[value="clear"]').click(); document.querySelector('.chip[value="summer"]').click(); world.setHour(hour, false);
    scrollTo({ top: (stop / 7) * (document.body.scrollHeight - innerHeight), behavior: "instant" }); dispatchEvent(new Event("scroll"));
    world.advance(9); world.rinse(); world.advance(0.05);
  }, [hour, paper, towns[slug]]);
  await set(11, "#f7f5ef");
  const day = [await shot()];
  for (let i = 1; i < FRAMES; i++) { await page.evaluate((s) => world.advance(s), STEP); day.push(await shot()); }
  await set(21.5, "#2c3a5a");
  const night = [await shot()]; await page.evaluate((s) => world.advance(s), FRAMES * STEP); night.push(await shot());
  await page.close();

  const lab = await browser.newPage();
  const files = await lab.evaluate(async ({ day, night }) => {
    const load = async (b) => createImageBitmap(await (await fetch(`data:image/png;base64,${b}`)).blob());
    const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d", { willReadFrequently: true })]; };
    const webp = async (c, q) => { const u = c.toDataURL("image/webp", q); return u.slice(u.indexOf(",") + 1); };
    const keep = async (b) => { const i = await load(b), [c, x] = canvas(i.width, i.height); x.drawImage(i, 0, 0); return webp(c, 0.8); };
    // When does each spot go from its first color to its last?
    const w = 480, h = 210, seen = [];
    for (const b of day) { const [, x] = canvas(w, h); x.imageSmoothingQuality = "high"; x.drawImage(await load(b), 0, 0, w, h); seen.push(x.getImageData(0, 0, w, h).data); }
    const a = seen[0], z = seen.at(-1), when = new Float32Array(w * h).fill(-1);
    for (let i = 0; i < w * h; i++) {
      const d = [0, 1, 2].map((c) => z[i * 4 + c] - a[i * 4 + c]), all = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
      if (all < 260) continue;
      let before = 0;
      for (let f = 1; f < seen.length; f++) {
        const now = [0, 1, 2].reduce((s, c) => s + (seen[f][i * 4 + c] - a[i * 4 + c]) * d[c], 0) / all;
        if (now >= 0.5) { when[i] = f - 1 + (0.5 - before) / Math.max(0.01, now - before); break; }
        before = now;
      }
    }
    // Spots that barely change take the time of their neighbors.
    for (let round = 0; round < 400 && when.includes(-1); round++) { const old = when.slice(); for (let i = 0; i < w * h; i++) if (old[i] < 0) { let n = 0, s = 0; for (const j of [i % w ? i - 1 : i, (i + 1) % w ? i + 1 : i, i - w, i + w]) if (old[j] >= 0) { n++; s += old[j]; } if (n) when[i] = s / n; } }
    // Stretched, so the last roots arrive at white.
    const end = when.slice().sort()[Math.floor(w * h * 0.985)], [c, x] = canvas(w, h), out = x.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = Math.round(Math.min(1, when[i] / end) * 255); out.data.set([v, v, v, 255], i * 4); }
    x.putImageData(out, 0, 0);
    return { sketch: await keep(day[0]), paint: await keep(day.at(-1)), "sketch-night": await keep(night[0]), "paint-night": await keep(night[1]), when: await webp(c, 0.9) };
  }, { day, night });
  await lab.close();
  const dir = fileURLToPath(new URL(`../world/work/${slug}/`, import.meta.url)); await mkdir(dir, { recursive: true });
  for (const [name, b] of Object.entries(files)) await writeFile(`${dir}${name}.webp`, Buffer.from(b, "base64"));
  console.log(slug, Object.entries(files).map(([n, b]) => `${n} ${Math.round(b.length * 0.75 / 1024)} KB`).join(", "));
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
await Promise.all((only.length ? only : Object.keys(towns)).map((slug) => paint(browser, slug)));
await browser.close();
