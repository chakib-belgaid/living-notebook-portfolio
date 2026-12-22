// The painting so far: a small river with seven towns on it. Each fills with
// its own color when it wakes, and all seven open the view from above.
import { progressOf, towns } from "./ground";
import { say } from "./say";

const paints = ["#6f8fc4", "#9384bd", "#d694ac", "#d8ab55", "#cd7c5c", "#df8f55", "#76aa70"];
const WIDE = 400, y = (x: number) => 20 + 8 * Math.sin(x * 0.047 + 0.6), x = (p: number) => 14 + p * (WIDE - 28);
const line = Array.from({ length: 75 }, (_, i) => { const u = x(i / 74); return `${i ? "L" : "M"}${u.toFixed(1)} ${y(u).toFixed(1)}`; }).join("");
type Kept = { awake: number[]; at: number };

export function openTrail(box: HTMLElement, names: string[], on: { go: (town: number) => void; finish: () => void; write: () => void }) {
  box.innerHTML = `<div class="river"><svg viewBox="0 0 ${WIDE} 40" aria-hidden="true"><path class="bed" d="${line}"/><path class="run" pathLength="1" d="${line}"/></svg>${towns.map((_, i) => `<button type="button" title="${names[i]}" style="--paint:${paints[i]};left:${(x(progressOf(i)) / WIDE) * 100}%;top:${(y(x(progressOf(i))) / 40) * 100}%"></button>`).join("")}<svg class="over" viewBox="0 0 ${WIDE} 40" aria-hidden="true"><path class="boat" d="M-11 -3Q-7 5 0 5Q7 5 11 -3Q0 1 -11 -3Z"/></svg></div><p><span></span><button type="button" class="view" hidden>${say("See what you painted", "Voir ce que vous avez peint")}</button></p><div class="steps"><button type="button" class="prev"><span aria-hidden="true">‹</span></button><button type="button" class="next"><b></b><span aria-hidden="true">›</span></button></div>`;
  const dots = [...box.querySelectorAll<HTMLButtonElement>(".river button")], run = box.querySelector<SVGElement>(".run")!, boat = box.querySelector<SVGElement>(".boat")!, says = box.querySelector("span")!, view = box.querySelector<HTMLButtonElement>(".view")!;
  const prev = box.querySelector<HTMLButtonElement>(".prev")!, next = box.querySelector<HTMLButtonElement>(".next")!, label = next.querySelector("b")!;
  const awake = new Set<number>(); let p = 0, later = 0;
  /* On a phone, two buttons lead from town to town. Between two towns, they lead to the ones on either side. */
  const stop = () => p * towns.length, ahead = () => Math.floor(stop() + 0.05), behind = () => Math.ceil(stop() - 0.05) - 2;
  const steps = () => {
    const to = ahead(), from = behind(), end = to >= towns.length, first = stop() < 0.05;
    if (end) label.textContent = view.hidden ? say("Write to me", "M’écrire") : say("See your painting", "Voir votre tableau");
    else if (first) label.textContent = `${say("Start:", "Départ\u{a0}:")} ${names[to]}`;
    else label.innerHTML = `<i>${say("Next:", "Suivant\u{a0}:")} </i>${names[to]}`;
    box.classList.toggle("end", end);
    if (first && document.activeElement === prev) next.focus({ preventScroll: true });
    prev.hidden = first; prev.ariaLabel = from < 0 ? say("Back to the start", "Retour au départ") : say(`Back to ${names[from]}`, `Retour : ${names[from]}`);
  };
  prev.onclick = () => on.go(Math.max(-1, behind()));
  next.onclick = () => { const to = ahead(); if (to < towns.length) on.go(to); else if (view.hidden) on.write(); else on.finish(); };
  const count = () => { const all = awake.size === towns.length; view.hidden = !all; says.hidden = all; says.textContent = awake.size ? say(`${awake.size} of ${towns.length} towns awake`, `${awake.size} ${awake.size > 1 ? "villages éveillés" : "village éveillé"} sur ${towns.length}`) : say("Seven towns to wake", "Sept villages à éveiller"); box.classList.toggle("whole", all); steps(); };
  const mark = () => dots.forEach((d, i) => { d.classList.toggle("awake", awake.has(i)); d.ariaLabel = `${names[i]}, ${awake.has(i) ? say("awake", "en éveil") : say("asleep", "en sommeil")}`; });
  const keep = () => { try { sessionStorage.setItem("painting", JSON.stringify({ awake: [...awake], at: p } satisfies Kept)); } catch { /* storage can be off */ } };
  dots.forEach((d, i) => { d.onclick = () => on.go(i); });
  view.onclick = () => on.finish();
  addEventListener("pagehide", keep);
  mark(); count();
  return {
    at(to: number) { p = to; run.style.strokeDashoffset = String(1 - p); boat.style.transform = `translate(${x(p)}px, ${y(x(p)) - 9}px)`; steps(); },
    wake(n: number) {
      if (awake.has(n)) return;
      awake.add(n); mark(); keep(); clearTimeout(later);
      says.textContent = say(`${names[n]} is awake`, `${names[n]} : en éveil`);
      // The last town finishes painting before the view opens.
      later = window.setTimeout(count, awake.size === towns.length ? 7000 : 3200);
    },
    awake: () => awake.size,
    /** The painting was washed off: all seven sleep again. */
    clear() { awake.clear(); clearTimeout(later); mark(); count(); keep(); },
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
