import { ready } from "../book/paper";
import { estimateCompute } from "../src/compute";
import { createTransferEstimate, formatGrams } from "../src/transfer";
import { currentWeather, placeFromTimeZone, presets, type Weather, type WeatherKind } from "../src/weather";
import { progressOf, villages } from "./ground";
import { openWorld, type Mode } from "./world";

const $ = <E extends HTMLElement>(s: string) => document.querySelector<E>(s)!;
const root = document.documentElement, reduced = matchMedia("(prefers-reduced-motion: reduce)");
const pageIds = [...document.querySelectorAll("#pages article")].map((a) => a.id);

async function start() {
  await ready;
  root.classList.add("live");
  let world: ReturnType<typeof openWorld>, still = reduced.matches, mode: Mode = "canoe", back: HTMLElement | null = null;
  const pins = new Map<string, HTMLAnchorElement>(), pinBox = $("#pins"), place = $("#place");
  try {
    world = openWorld($<HTMLCanvasElement>("#stage"), {
      still,
      onPins(list) {
        for (const p of list) {
          let el = pins.get(p.id);
          if (!el) { el = document.createElement("a"); el.href = "#" + p.id; el.className = "pin"; el.textContent = p.label; pinBox.append(el); pins.set(p.id, el); }
          el.classList.toggle("on", p.show);
          // Keep a whole label on screen, even for something near the edge.
          const half = el.offsetWidth / 2 + 10;
          if (p.show) el.style.transform = `translate(-50%, -100%) translate(${Math.round(Math.min(innerWidth - half, Math.max(half, p.x)))}px, ${Math.round(Math.max(118, p.y))}px)`;
        }
      },
      onPlace(n) { place.textContent = n < 0 ? "" : villages[n].name; place.classList.toggle("on", n >= 0); },
    });
  } catch (error) {
    console.warn("The world could not be drawn", error);
    root.classList.remove("live");
    return;
  }
  Object.assign(window, { world });

  /* the journey */
  const reach = () => Math.max(1, document.body.scrollHeight - innerHeight);
  const progress = () => scrollY / reach();
  const scrolled = () => { root.classList.toggle("moving", progress() > 0.015 || mode === "wings"); if (mode === "canoe") world.scroll(progress()); };
  const travel = (p: number) => { scrollTo({ top: p * reach(), behavior: "instant" }); scrolled(); };
  addEventListener("scroll", scrolled, { passive: true });

  /* pages */
  const sheet = $("#pages");
  function route(focus = true) {
    const id = location.hash.slice(1), at = pageIds.includes(id) ? id : "";
    const wasOpen = root.classList.contains("reading");
    root.classList.toggle("reading", !!at);
    for (const p of pageIds) $("#" + p).classList.toggle("here", p === at);
    if (at) {
      const l = world.living.find((x) => x.id === at)!;
      if (mode === "canoe") travel(progressOf(l.village));
      world.open(at);
      sheet.scrollTop = 0;
      if (focus) { const h = $(`#${at} h2`); h.tabIndex = -1; h.focus({ preventScroll: true }); }
    } else {
      world.open(null);
      if (wasOpen && focus) (back?.isConnected ? back : $("#places summary")).focus({ preventScroll: true });
    }
  }
  const close = () => { history.pushState(null, "", location.pathname + location.search); route(); };
  document.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a) return;
    const id = a.hash.slice(1);
    if (!pageIds.includes(id)) return;
    e.preventDefault();
    if (!root.classList.contains("reading")) back = a.closest("#places") ? $("#places summary") : a;
    $<HTMLDetailsElement>("#places").open = false;
    if (location.hash !== a.hash) history.pushState(null, "", a.hash);
    route();
  });
  $("#close").onclick = close;
  addEventListener("popstate", () => route());
  addEventListener("hashchange", () => route());

  /* canoe or wings */
  const swap = $<HTMLButtonElement>("#swap");
  swap.onclick = () => {
    if (location.hash) close();
    mode = mode === "canoe" ? "wings" : "canoe";
    root.classList.toggle("flying", mode === "wings");
    swap.textContent = mode === "wings" ? "Back to the canoe" : "Fly freely";
    const p = world.setMode(mode);
    if (mode === "canoe") travel(p); else scrolled();
  };
  const stage = $("#stage"), centred = (e: PointerEvent) => [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1] as const;
  let held = false, down = { x: 0, y: 0, t: 0 };
  const visit = (e: MouseEvent) => { const id = world.pick(e.clientX, e.clientY); if (id) pins.get(id)?.click(); };
  stage.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, t: e.timeStamp }; if (mode !== "wings") return; held = true; stage.setPointerCapture(e.pointerId); world.steer(true, ...centred(e)); });
  stage.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { world.brush(e.clientX, e.clientY); if (!held) stage.style.cursor = world.pick(e.clientX, e.clientY) ? "pointer" : ""; } if (held) world.steer(true, ...centred(e)); });
  for (const n of ["pointerup", "pointercancel"] as const) stage.addEventListener(n, () => { held = false; world.steer(false); });
  // A short tap visits what it lands on. A longer press steers.
  stage.addEventListener("click", (e) => { if (e.timeStamp - down.t < 350 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12) visit(e); });
  const steers = ["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"];
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if ($<HTMLDetailsElement>("#places").open || $<HTMLDetailsElement>("#sky").open || $<HTMLDetailsElement>("#cost").open) document.querySelectorAll("details[open]").forEach((d) => d.removeAttribute("open")); else if (location.hash) close(); return; }
    if (mode !== "wings" || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest("select")) return;
    const n = e.key.toLowerCase();
    if (steers.includes(n)) { e.preventDefault(); world.key(n, true); }
  });
  addEventListener("keyup", (e) => world.key(e.key.toLowerCase(), false));
  addEventListener("blur", () => { steers.forEach((n) => world.key(n, false)); world.steer(false); });
  document.addEventListener("click", (e) => document.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((d) => { if (!d.contains(e.target as Node)) d.open = false; }));

  /* the sky outside */
  const kind = $<HTMLSelectElement>("#kind"), hour = $<HTMLSelectElement>("#hour"), says = $("#sky summary"), note = $("#sky-note");
  let outside: { w: Weather; name: string } | null = null;
  function sky() {
    const live = kind.value === "live", w = live ? outside?.w ?? presets.partly : presets[kind.value as WeatherKind], now = new Date();
    const night = world.setSky(w, hour.value === "now" ? now.getHours() + now.getMinutes() / 60 : Number(hour.value));
    root.classList.toggle("night", night);
    says.textContent = live && outside ? `${outside.name} ${Math.round(outside.w.temperature ?? 0)}°, ${w.label.toLowerCase()}` : live ? "Weather" : w.label;
  }
  kind.onchange = hour.onchange = sky;
  sky();
  const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  if (!saver) placeFromTimeZone().then(async (p) => {
    if (!p) throw Error("No city in the time zone");
    outside = { w: await currentWeather(p), name: p.name };
    note.textContent = `Live weather for ${p.name}, the city your time zone names. From Open-Meteo.`;
    sky();
  }).catch(() => { note.textContent = "Live weather isn’t available here, so this is a sample sky. Pick another below."; });

  /* the carbon cloud */
  const moved = createTransferEstimate(), figure = $("#grams"), puff = $("#cost svg");
  const tally = () => {
    if (document.hidden) return;
    const a = moved.read(), b = estimateCompute(world.work), g = [a.grams, b.grams].filter((x): x is number => x !== null).reduce((x, y) => x + y, 0);
    figure.textContent = formatGrams(g);
    puff.style.setProperty("--g", String(Math.min(1, g / 0.5)));
    $("#moved").textContent = `Download: ${a.figure}. ${a.source}`;
    $("#drawn").textContent = `Drawing: ${b.figure}. ${b.source}`;
  };
  tally(); setInterval(tally, 1000);

  const pause = $<HTMLButtonElement>("#still"), label = () => { pause.textContent = still ? "Play motion" : "Pause motion"; };
  pause.onclick = () => { still = !still; world.setStill(still); label(); };
  label();
  scrolled();
  route(false);
}
start();
