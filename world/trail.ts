// The painting so far: a small river with seven towns on it. Each fills with
// its own color when it wakes, and all seven open the view from above.
import { progressOf, towns } from "./ground";

const paints = ["#6f8fc4", "#9384bd", "#d694ac", "#d8ab55", "#cd7c5c", "#df8f55", "#76aa70"];
const WIDE = 400, y = (x: number) => 20 + 8 * Math.sin(x * 0.047 + 0.6), x = (p: number) => 14 + p * (WIDE - 28);
const line = Array.from({ length: 75 }, (_, i) => { const u = x(i / 74); return `${i ? "L" : "M"}${u.toFixed(1)} ${y(u).toFixed(1)}`; }).join("");
type Kept = { awake: number[]; at: number };

export function openTrail(box: HTMLElement, on: { go: (town: number) => void; finish: () => void }) {
  box.innerHTML = `<div class="river"><svg viewBox="0 0 ${WIDE} 40" aria-hidden="true"><path class="bed" d="${line}"/><path class="run" pathLength="1" d="${line}"/></svg>${towns.map((t, i) => `<button type="button" title="${t.name}" style="--paint:${paints[i]};left:${(x(progressOf(i)) / WIDE) * 100}%;top:${(y(x(progressOf(i))) / 40) * 100}%"></button>`).join("")}<svg class="over" viewBox="0 0 ${WIDE} 40" aria-hidden="true"><path class="boat" d="M-11 -3Q-7 5 0 5Q7 5 11 -3Q0 1 -11 -3Z"/></svg></div><p><span></span><button type="button" class="view" hidden>See what you painted</button></p>`;
  const dots = [...box.querySelectorAll<HTMLButtonElement>(".river button")], run = box.querySelector<SVGElement>(".run")!, boat = box.querySelector<SVGElement>(".boat")!, says = box.querySelector("span")!, view = box.querySelector<HTMLButtonElement>(".view")!;
  const awake = new Set<number>(); let p = 0, later = 0;
  const count = () => { const all = awake.size === towns.length; view.hidden = !all; says.hidden = all; says.textContent = awake.size ? `${awake.size} of ${towns.length} towns awake` : "Seven towns to wake"; box.classList.toggle("whole", all); };
  const mark = () => dots.forEach((d, i) => { d.classList.toggle("awake", awake.has(i)); d.ariaLabel = `${towns[i].name}, ${awake.has(i) ? "awake" : "asleep"}`; });
  const keep = () => { try { sessionStorage.setItem("painting", JSON.stringify({ awake: [...awake], at: p } satisfies Kept)); } catch { /* storage can be off */ } };
  dots.forEach((d, i) => { d.onclick = () => on.go(i); });
  view.onclick = () => on.finish();
  addEventListener("pagehide", keep);
  mark(); count();
  return {
    at(to: number) { p = to; run.style.strokeDashoffset = String(1 - p); boat.style.transform = `translate(${x(p)}px, ${y(x(p)) - 9}px)`; },
    wake(n: number) {
      if (awake.has(n)) return;
      awake.add(n); mark(); keep(); clearTimeout(later);
      says.textContent = `${towns[n].name} is awake`;
      // The last town finishes painting before the view opens.
      later = window.setTimeout(count, awake.size === towns.length ? 7000 : 3200);
    },
    /** What this tab had painted before, for someone back from a page. */
    recall(): Kept | null {
      try {
        const was = JSON.parse(sessionStorage.getItem("painting") ?? "null") as Kept | null;
        if (!was || !Array.isArray(was.awake) || typeof was.at !== "number") return null;
        for (const n of was.awake) if (towns[n]) awake.add(n);
        mark(); count(); return { awake: [...awake], at: Math.min(1, Math.max(0, was.at)) };
      } catch { return null; }
    },
  };
}
