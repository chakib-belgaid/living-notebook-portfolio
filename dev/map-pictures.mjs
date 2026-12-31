// Draws the map: the whole valley from almost straight above, already painted,
// wide and tall, by day and by night. Run it again when the valley changes:
//   npm run build && npm run map-pictures
// It also says where each town is in each picture, in %, for the table at the
// top of world/pages/[...lang]/map.astro.
// Set CHROMIUM to use another browser than Playwright's own.
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const port = 5322, server = spawn(process.execPath, [fileURLToPath(new URL("./serve.mjs", import.meta.url)), "--port", port], { stdio: ["ignore", "pipe", "inherit"] });
await new Promise((go, stop) => { server.stdout.once("data", go); server.once("exit", () => stop(Error(`Port ${port} is taken`))); });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
async function draw(name, viewport, deviceScaleFactor, view) {
  const page = await browser.newPage({ viewport, deviceScaleFactor });
  await page.goto(`http://127.0.0.1:${port}/?lang=en`); await page.waitForFunction(() => window.world);
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await page.addStyleTag({ content: "header, footer, #cost, #trail, #hello, #pins, #place, #show, #pages, #finish { display: none !important } #scene { opacity: 1 !important; transition: none !important }" });
  // The paper around the torn edge is the page's own: writing.css.
  for (const [when, hour, paper] of [["", 9.5, "#f7f5ef"], ["-night", 21.5, "#2c3a5a"]]) {
    const spots = await page.evaluate(([view, hour, paper]) => {
      document.documentElement.style.setProperty("--page", paper);
      document.querySelector('.chip[value="clear"]').click(); document.querySelector('.chip[value="summer"]').click(); world.setHour(hour, false);
      const spots = world.chart(view); world.advance(28); return spots;
    }, [view, hour, paper]);
    const png = (await page.screenshot({ type: "png" })).toString("base64");
    const webp = await page.evaluate(async (b) => { const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${b}`)).blob()), c = document.createElement("canvas"); c.width = i.width; c.height = i.height; c.getContext("2d").drawImage(i, 0, 0); return c.toDataURL("image/webp", 0.74).split(",")[1]; }, png);
    const out = Buffer.from(webp, "base64"); await writeFile(new URL(`../world/art/map-${name}${when}.webp`, import.meta.url), out);
    console.log(`map-${name}${when}.webp`, Math.round(out.length / 1024), "KB", when ? "" : JSON.stringify(spots));
  }
  await page.close();
}
try {
  // Across the valley on a wide screen, down along the river on a phone.
  await Promise.all([
    draw("wide", { width: 1440, height: 818 }, 1.25, { x: 2, z: -28, turn: Math.PI / 2, tilt: 0.45, tall: 118 }),
    draw("tall", { width: 520, height: 915 }, 1.6, { x: 2, z: -34, turn: Math.PI, tilt: 0.35, tall: 201 }),
  ]);
} finally { await browser.close(); server.kill(); }
