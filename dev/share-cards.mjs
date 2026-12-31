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

/** The observatory from the boat, in pencil on the left and painted on the right. The paint is filmed as it
 * grows, and the picture is put together from the film: the further right, the later. */
async function valley() {
  const page = await browser.newPage({ viewport: { width: 1000, height: 525 }, deviceScaleFactor: 1.6 });
  await page.goto(base + "/?lang=en"); await page.waitForFunction(() => window.world);
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await page.addStyleTag({ content: "header, footer, #cost, #trail, #hello, #pins, #place, #show, #pages, #finish { display: none !important } #scene { opacity: 1 !important; transition: none !important }" });
  await page.evaluate(() => {
    document.querySelector('.chip[value="clear"]').click(); document.querySelector('.chip[value="summer"]').click(); world.setHour(10, false);
    scrollTo({ top: (1 / 7) * (document.body.scrollHeight - innerHeight), behavior: "instant" }); dispatchEvent(new Event("scroll"));
    world.advance(12); world.rinse(); world.advance(0.05);
  });
  const film = [], shoot = async () => film.push((await page.screenshot({ type: "png" })).toString("base64"));
  await shoot(); for (let i = 1; i < 16; i++) { await page.evaluate(() => world.advance(0.5)); await shoot(); }
  // The last one has the whole valley painted, seen from the same place again.
  await page.evaluate(() => { world.rise(true); world.advance(14); world.rise(false); world.advance(16); }); await shoot();
  await page.close();

  const lab = await browser.newPage();
  const png = await lab.evaluate(async (film) => {
    const F = []; let w = 0, h = 0, x;
    for (const b of film) { const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${b}`)).blob()), c = new OffscreenCanvas(w = i.width, h = i.height); x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0); F.push(x.getImageData(0, 0, w, h).data); }
    const clamp = (v) => Math.min(1, Math.max(0, v)), all = F.pop(), out = x.createImageData(w, h), a = out.data;
    // Soft blots, `n` across the picture, so that no edge is straight.
    let seed = 1207; const random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const blots = (n) => { const v = Float32Array.from({ length: (n + 2) ** 2 }, () => random() - 0.5), s = (u) => u * u * (3 - 2 * u); return (px, py) => { const p = (px / w) * n, q = (py / w) * n, i = Math.floor(p), j = Math.floor(q), e = s(p - i), f = s(q - j), k = j * (n + 2) + i; return (v[k] * (1 - e) + v[k + 1] * e) * (1 - f) + (v[k + n + 2] * (1 - e) + v[k + n + 3] * e) * f; }; };
    const [big, mid, small, rough, fine] = [9, 14, 26, 70, 200].map(blots);
    // Which picture of the film shows, by how far along the slope a spot is.
    const when = [[0.42, 0], [0.52, 8], [0.6, 10], [0.78, 10], [0.84, 14]], frame = (d) => { const n = when.findIndex(([at]) => d < at); if (n < 0) return 14; if (!n) return 0; const [p, from] = when[n - 1], [q, to] = when[n]; return from + ((d - p) / (q - p)) * (to - from); };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const slope = i / w + 0.9 * (j / h - 0.2), t = frame(slope + 0.03 * mid(i, j) + 0.012 * small(i, j)), n = Math.floor(t), f = clamp((t - n - 0.5) * 2.5 + 0.5);
      const done = clamp((slope + 0.16 * (0.7 * big(i, j) + 0.7 * small(i, j) + 0.35 * rough(i, j) + 0.12 * fine(i, j)) - 0.8) / 0.006), k = (j * w + i) * 4;
      for (let c = 0; c < 3; c++) a[k + c] = (F[n][k + c] * (1 - f) + F[n + 1][k + c] * f) * (1 - done) + all[k + c] * done;
      a[k + 3] = 255;
    }
    // The pencil a little firmer, away from the paint, so that it survives a small preview.
    const most = (v, r) => { for (const [step, len, lines, next] of [[1, w, h, w], [w, h, w, 1]]) { const old = v.slice(); for (let l = 0; l < lines; l++) for (let i = 0; i < len; i++) { let m = 0; for (let d = Math.max(0, i - r); d <= Math.min(len - 1, i + r); d++) m = Math.max(m, old[l * next + d * step]); v[l * next + i * step] = m; } } return v; };
    const tone = new Float32Array(w * h), color = new Float32Array(w * h);
    for (let n = 0; n < w * h; n++) { const p = [a[n * 4], a[n * 4 + 1], a[n * 4 + 2]]; tone[n] = (p[0] + p[1] + p[2]) / 3; color[n] = Math.max(...p) - Math.min(...p); }
    const paper = most(tone.slice(), 7); most(color, 12);
    for (let n = 0; n < w * h; n++) { const by = 0.9 * Math.max(0, paper[n] - tone[n] - 5) * clamp((34 - color[n]) / 10) * clamp((0.62 - (n % w) / w) * 10); if (by) for (let c = 0; c < 3; c++) a[n * 4 + c] -= by; }
    x.putImageData(out, 0, 0);
    const bytes = new Uint8Array(await (await x.canvas.convertToBlob({ type: "image/png" })).arrayBuffer()); let s = ""; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(s);
  }, film);
  await lab.close();
  return `<img src="data:image/png;base64,${png}">`;
}
async function card(name, path, picture, words) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: "light" });
  await page.goto(base + path);
  const art = picture ?? await page.evaluate(() => { const t = document.querySelector(".town .paint"), m = document.querySelector(".map img"); return m ? `<img src="${m.currentSrc}" style="object-position: 50% 45%">` : t ? `<img src="${t.src}" style="object-position: 50% 74%">` : document.querySelector(".sprout").outerHTML + document.querySelector(".defs").outerHTML; });
  const [title, line] = words ?? await page.evaluate(() => [document.querySelector("h1").textContent, (document.querySelector(".study .ask") ?? { textContent: "" }).textContent]);
  await page.evaluate(({ art, title, line, post, home }) => {
    document.documentElement.innerHTML = `<head><style>
      @font-face { font-family: N; font-weight: 400 800; src: url(/fonts/newsreader-normal.woff2); } @font-face { font-family: N; font-style: italic; src: url(/fonts/newsreader-italic.woff2); }
      * { box-sizing: border-box; margin: 0; } body { width: 1200px; height: 630px; background: #f7f5ef; color: #35435a; font-family: N; display: grid; grid-template-rows: minmax(0, 1fr) auto; }
      .art { min-height: 0; overflow: hidden; padding: ${post ? "24px 56px 0" : 0}; } .art img { display: block; width: 100%; height: 100%; object-fit: cover; } .sprout { display: block; width: 100%; height: 100%; } .defs { position: absolute; width: 0; height: 0; }
      .sprout path { fill: none; stroke-linecap: round; stroke-linejoin: round; opacity: 0.86; } .sprout circle { opacity: 0.8; }
      ${["#6fa9c4", "#86ad74", "#d694ac", "#d8b066", "#9b8cc0"].map((c, i) => `path.c${i} { stroke: ${c} } circle.c${i} { fill: ${c} }`).join(" ")}
      .words { padding: 20px 56px 34px; } h1 { font-size: ${post ? 58 : 66}px; font-weight: 500; line-height: 1.06; letter-spacing: -0.015em; text-wrap: balance; }
      p { display: flex; justify-content: space-between; align-items: baseline; gap: 40px; margin-top: 10px; font-size: 32px; line-height: 1.2; font-style: italic; color: #56647b; } p b { flex: none; font-weight: 500; font-style: normal; color: #b34a33; }
      ${home ? `.art { position: absolute; inset: 0; } .art img { position: absolute; width: 118%; height: 118%; left: -11.2%; top: -5.8%; } .art::after { content: ""; position: absolute; inset: 0; background: linear-gradient(#f5f4ee, #f5f4eee0 26%, #f5f4ee00 39%); -webkit-mask: linear-gradient(90deg, #000 40%, #0000 60%); }
      .words { position: absolute; left: 0; top: 0; padding: 40px 58px; } h1 { font-size: 92px; line-height: 1; letter-spacing: -0.02em; } p { margin-top: 12px; font-size: 35px; color: #4c5a72; } p b { display: none; }` : ""}
    </style></head><body><div class="art">${art}</div><div class="words"><h1></h1><p><span></span><b></b></p></div></body>`;
    document.querySelector("h1").textContent = title; document.querySelector("span").textContent = line; document.querySelector("b").textContent = "Chakib Belgaid";
  }, { art, title, line, post: name.startsWith("writing-"), home: name.startsWith("home-") });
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
