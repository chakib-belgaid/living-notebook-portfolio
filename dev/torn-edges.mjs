// Draws the torn paper around the cards: one strip per side, as a mask and as
// the line where the paint dried. Run it again only to change the shape:
//   node dev/torn-edges.mjs
import { mkdirSync, writeFileSync } from "node:fs";
const out = new URL("../world/art/", import.meta.url), LONG = 320, DEEP = 7, FAR = 3000;
mkdirSync(out, { recursive: true });
const seeded = (s) => () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
/** A tear that meets itself again after LONG pixels: slow waves, then small nicks. */
function tear(seed) {
  const next = seeded(seed), waves = [3, 5, 8, 13, 21, 34, 55].map((n) => [n, next() * 6.283, 1 / n ** 0.62]), top = waves.reduce((s, w) => s + w[2], 0) * 0.62, pts = [];
  for (let x = 0; x <= LONG; x += 2.5) {
    const h = waves.reduce((s, [n, at, a]) => s + a * Math.sin((x / LONG) * 6.28318 * n + at), 0) / top;
    pts.push([x, +(1 + (DEEP - 1) * Math.min(1, Math.max(0, 0.42 + h * 0.5))).toFixed(1)]);
  }
  return pts;
}
["top", "right", "bottom", "left"].forEach((side, i) => {
  const flat = side === "top" || side === "bottom", far = side === "right" || side === "bottom", pts = tear(77 + i * 1013);
  const draw = (deep) => "M" + pts.map(([along, d]) => { const at = +(far ? deep - d : d).toFixed(1); return flat ? `${along} ${at}` : `${at} ${along}`; }).join("L");
  const svg = (deep, body) => { const [w, h] = flat ? [LONG, deep] : [deep, LONG]; return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>\n`; };
  const back = far ? 0 : FAR, close = flat ? `V${back}H0Z` : `H${back}V0Z`;
  writeFileSync(new URL(`torn-${side}.svg`, out), svg(FAR, `<path d="${draw(FAR)}${close}"/>`));
  writeFileSync(new URL(`rim-${side}.svg`, out), svg(16, `<g fill="none" stroke="#6f8fae" stroke-linejoin="round"><path stroke-width="9" stroke-opacity=".07" d="${draw(16)}"/><path stroke-width="4" stroke-opacity=".12" d="${draw(16)}"/><path stroke-width="1.8" stroke-opacity=".5" d="${draw(16)}"/></g>`));
});
writeFileSync(new URL("grain.svg", out), `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><filter id="g" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".11 .16" numOctaves="4" seed="8" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .43 0 0 0 0 .54 0 0 0 0 .66 0 0 0 .9 -.36"/></filter><rect width="220" height="220" filter="url(#g)" opacity=".26"/></svg>\n`);
