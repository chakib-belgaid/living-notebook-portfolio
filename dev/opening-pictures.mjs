// Draws what shows while the valley loads: its first view, still in pencil,
// wide and tall, by day and by night. Run it again when that view changes:
//   npm run build && npm run preview -- --port 5320
//   npm run opening-pictures -- "http://127.0.0.1:5320/?lang=en"
// Set CHROMIUM to use another browser than Playwright's own.
import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";

const base = process.argv[2], EDGE = 22; // the sheet's own torn edge is cut off: the page tears it again
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
async function draw(name, viewport, deviceScaleFactor) {
  const page = await browser.newPage({ viewport, deviceScaleFactor });
  await page.goto(base); await page.waitForFunction(() => window.world);
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await page.addStyleTag({ content: "header, footer, #cost, #trail, #hello, #pins, #place, #show, #pages, #finish { display: none !important } #scene { opacity: 1 !important; transition: none !important }" });
  for (const [when, hour, paper] of [["", 11, "#f7f5ef"], ["-night", 22.5, "#3a4a6d"]]) {
    await page.evaluate(([hour, paper]) => {
      document.documentElement.style.setProperty("--page", paper);
      document.querySelector('.chip[value="cloudy"]').click(); document.querySelector('.chip[value="summer"]').click(); world.setHour(hour, false);
      world.advance(6); world.rinse(); world.advance(0.05);
    }, [hour, paper]);
    const clip = { x: EDGE, y: EDGE, width: viewport.width - 2 * EDGE, height: viewport.height - 2 * EDGE };
    const png = (await page.screenshot({ type: "png", clip })).toString("base64");
    const webp = await page.evaluate(async (b) => { const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${b}`)).blob()), c = document.createElement("canvas"); c.width = i.width; c.height = i.height; c.getContext("2d").drawImage(i, 0, 0); return c.toDataURL("image/webp", 0.72).split(",")[1]; }, png);
    const out = Buffer.from(webp, "base64"); await writeFile(new URL(`../world/art/opening-${name}${when}.webp`, import.meta.url), out);
    console.log(name + when, Math.round(out.length / 1024), "KB");
  }
  await page.close();
}
await Promise.all([draw("wide", { width: 1440, height: 860 }, 1), draw("tall", { width: 412, height: 800 }, 1.6)]);
await browser.close();
