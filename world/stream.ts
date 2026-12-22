// The river beside the text. The canoe comes down it as you read, and each
// heading it passes sends out a root.
const text = document.querySelector<HTMLElement>(".text")!, NS = "http://www.w3.org/2000/svg";
const box = document.createElementNS(NS, "svg"), wide = 90;
box.setAttribute("class", "stream"); box.setAttribute("aria-hidden", "true"); text.prepend(box);
const bend = (y: number) => 34 + 15 * Math.sin(y / 105) + 7 * Math.sin(y / 47 + 1);
let tall = 0, stops: { y: number; el: SVGElement }[] = [], runs: SVGPathElement[] = [], boat: SVGElement;

function lay() {
  const h = text.offsetHeight; if (Math.abs(h - tall) < 2) return;
  tall = h; box.setAttribute("viewBox", `0 0 ${wide} ${h}`); box.style.height = `${h}px`;
  let d = `M${bend(0).toFixed(1)} 0`; for (let y = 12; y <= h; y += 12) d += `L${bend(y).toFixed(1)} ${y}`;
  const heads = [...text.querySelectorAll<HTMLElement>("h2")].map((e) => e.offsetTop + e.offsetHeight / 2);
  const root = (y: number) => { const x = bend(y - 34), end = wide - 2; return `<g class="root"><path pathLength="1" d="M${x} ${y - 34}Q${x + 8} ${y + 3} ${end} ${y}"/><path pathLength="1" d="M${x + 14} ${y - 9}Q${x + 22} ${y - 20} ${x + 38} ${y - 19}"/><path pathLength="1" d="M${x + 22} ${y - 3}Q${x + 28} ${y + 12} ${x + 44} ${y + 13}"/></g>`; };
  box.innerHTML = `<path class="bed" d="${d}"/>${heads.map(root).join("")}<path class="run soak" pathLength="1" d="${d}"/><path class="run" pathLength="1" d="${d}"/><g class="boat"><path d="M0 -17C8 -8 8 8 0 17C-8 8 -8 -8 0 -17Z"/><path class="fold" d="M0 -12V12"/></g>`;
  stops = heads.map((y, i) => ({ y: y - 34, el: box.querySelectorAll<SVGElement>(".root")[i] })); runs = [...box.querySelectorAll<SVGPathElement>(".run")]; boat = box.querySelector(".boat")!;
  go();
}
let asked = false;
function go() {
  asked = false; if (!tall) return;
  const r = text.getBoundingClientRect(), k = Math.min(1, Math.max(0, (innerHeight * 0.45 - r.top) / r.height)), y = Math.max(18, Math.min(tall - 18, k * tall));
  for (const run of runs) run.style.strokeDashoffset = String(1 - y / tall);
  boat.style.transform = `translate(${bend(y)}px, ${y}px) rotate(${-Math.atan2(bend(y + 6) - bend(y - 6), 12)}rad)`;
  for (const s of stops) s.el.classList.toggle("grown", s.y <= y);
}
addEventListener("scroll", () => { if (!asked) { asked = true; requestAnimationFrame(go); } }, { passive: true });
new ResizeObserver(lay).observe(text);
lay();
