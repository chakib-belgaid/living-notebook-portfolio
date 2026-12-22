import { ready } from "../book/paper";
import { estimateCompute } from "../src/compute";
import { createTransferEstimate, formatGrams } from "../src/transfer";
import { currentWeather, placeFromTimeZone, presets, type Weather, type WeatherKind } from "../src/weather";
import { progressOf, towns } from "./ground";
import { openMusic } from "./music";
import type { Arrival, Shelf } from "./places";
import { figure as amount, say, sky as skyName } from "./say";
import { seasonOn, type Season } from "./season";
import { openTrail } from "./trail";
import { openWorld, type Mode } from "./world";

const $ = <E extends HTMLElement>(s: string) => document.querySelector<E>(s)!;
const root = document.documentElement, reduced = matchMedia("(prefers-reduced-motion: reduce)");
const pageIds = [...document.querySelectorAll("#pages article")].map((a) => a.id);
const named = [...document.querySelectorAll("#places nav p")].map((p) => p.textContent!);
/** Projects that came after the valley was drawn bring a building from the shelf. */
const arrivals: Arrival[] = [...document.querySelectorAll<HTMLElement>("#pages article[data-stands]")].map((a) => ({ id: a.id, town: Number(a.dataset.town), stands: a.dataset.stands as Shelf }));
const labels = new Map([...document.querySelectorAll<HTMLAnchorElement>('#places a[href^="#"]')].map((a) => [a.hash.slice(1), a.textContent!]));

async function start() {
  await ready;
  // The text page goes at once. Only later does the panel it turns into fade in and out.
  root.classList.add("live", "opening");
  void getComputedStyle($("#pages")).visibility;
  root.classList.remove("opening");
  let world: ReturnType<typeof openWorld>, still = reduced.matches, mode: Mode = "canoe", back: HTMLElement | null = null, here = -1, roof = 118, awake = (_town: number) => {}, hours = (_night: boolean) => {}, settle = () => {}, trail: ReturnType<typeof openTrail> | null = null;
  const pins = new Map<string, HTMLAnchorElement>(), pinBox = $("#pins"), place = $("#place");
  try {
    world = openWorld($<HTMLCanvasElement>("#stage"), {
      still,
      arrivals,
      onPins(list) {
        // From the lowest up, a label that would cover another one moves above it.
        const set: { x: number; y: number; half: number }[] = [];
        for (const p of [...list].sort((a, b) => b.y - a.y)) {
          let el = pins.get(p.id);
          if (!el) { el = document.createElement("a"); el.href = "#" + p.id; el.className = "pin"; el.textContent = labels.get(p.id) ?? p.id; pinBox.append(el); pins.set(p.id, el); }
          el.classList.toggle("on", p.show);
          // Keep a whole label on screen, even for something near the edge.
          const half = el.offsetWidth / 2 + 10;
          if (!p.show) continue;
          const x = Math.min(innerWidth - half, Math.max(half, p.x)); let y = p.y;
          for (const o of set) if (Math.abs(o.x - x) < o.half + half - 14 && Math.abs(o.y - y) < 42) y = o.y - 42;
          y = Math.max(roof, y); set.push({ x, y, half });
          el.style.transform = `translate(-50%, -100%) translate(${Math.round(x)}px, ${Math.round(y)}px)`;
        }
      },
      onPlace(n) { here = n; if (n >= 0) place.textContent = named[n]; place.classList.toggle("on", n >= 0); settle(); },
      onWake(n) { awake(n); trail?.wake(n); },
      onHour(_, night) { root.classList.toggle("night", night); hours(night); },
    });
  } catch (error) {
    console.warn("The world could not be drawn", error);
    root.classList.remove("live");
    return;
  }
  Object.assign(window, { world, openMusic });

  /* the journey */
  const reach = () => Math.max(1, document.body.scrollHeight - innerHeight);
  const progress = () => scrollY / reach();
  const scrolled = () => { root.classList.toggle("moving", progress() > 0.015 || mode === "wings"); if (mode === "canoe") { rise(false); world.scroll(progress()); trail?.at(progress()); } };
  const travel = (p: number) => { scrollTo({ top: p * reach(), behavior: "instant" }); scrolled(); };
  addEventListener("scroll", scrolled, { passive: true });

  /* seven towns to wake, then the whole painting from above */
  const risen = () => root.classList.contains("high");
  function rise(on: boolean) {
    if (on === risen()) return;
    root.classList.toggle("high", on); world.rise(on); $("#finish").inert = !on;
    if (on) { root.classList.remove("peek"); $("#finish h2").focus({ preventScroll: true }); } else settle();
  }
  $("#finish").inert = true;
  trail = openTrail($("#trail"), named, { go(n) { if (location.hash) close(); if (mode === "wings") swap.click(); travel(progressOf(n)); }, finish() { if (location.hash) close(); rise(true); } });
  $("#land").onclick = () => { rise(false); $("#trail button").focus({ preventScroll: true }); };
  const kept = trail.recall();
  if (kept) { world.restore(kept.awake, mode === "canoe" && !location.hash ? kept.at : 0); if (!location.hash && kept.at > 0.015) travel(kept.at); }

  /* the glass panel: a short look at the town you are in, or its full page */
  const sheet = $("#pages"), show = $("#show"), reading = () => root.classList.contains("reading");
  let quiet = false, wait = 0;
  try { quiet = sessionStorage.getItem("notes") === "hidden"; } catch { /* storage can be off */ }
  const turnTo = (id: string) => { for (const p of pageIds) $("#" + p).classList.toggle("here", p === id); };
  function glance() {
    const on = here >= 0 && !reading() && !risen() && root.classList.contains("moving");
    root.classList.toggle("peek", on && !quiet); show.classList.toggle("on", on && quiet); world.peek(on && !quiet);
    roof = 118;
    if (!on) return;
    turnTo(towns[here].id); $("#town").textContent = named[here]; root.classList.toggle("east", towns[here].side < 0); sheet.scrollTop = 0;
    // On a phone the panel sits on top, so labels stay below it.
    if (!quiet && innerWidth < 900) roof = sheet.offsetTop + sheet.offsetHeight + 48;
  }
  // Wait until the traveller has actually stopped by.
  settle = () => { clearTimeout(wait); if (here < 0) glance(); else wait = window.setTimeout(glance, still ? 0 : 450); };
  const hush = (v: boolean) => { quiet = v; try { sessionStorage.setItem("notes", v ? "hidden" : "shown"); } catch { /* fine */ } glance(); (v ? show : $("#hide")).focus({ preventScroll: true }); };
  $("#hide").onclick = () => hush(true);
  show.onclick = () => hush(false);

  function route(focus = true) {
    const id = location.hash.slice(1), at = pageIds.includes(id) ? id : "";
    const wasOpen = root.classList.contains("reading");
    root.classList.toggle("reading", !!at);
    if (at) {
      rise(false);
      const l = world.living.find((x) => x.id === at)!, v = towns[l.town];
      root.classList.remove("peek"); show.classList.remove("on"); turnTo(at); $("#town").textContent = named[l.town]; root.classList.toggle("east", v.side < 0);
      if (mode === "canoe") travel(progressOf(l.town));
      world.open(at);
      sheet.scrollTop = 0;
      if (focus) { const h = $(`#${at} h2`); h.tabIndex = -1; h.focus({ preventScroll: true }); }
    } else {
      world.open(null); glance();
      if (wasOpen && focus) (back?.isConnected && back.offsetParent ? back : $("#places summary")).focus({ preventScroll: true });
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
    swap.innerHTML = mode === "wings" ? say("<i>Back to the </i>canoe", "<i>Reprendre le </i>canoë") : say("Fly<i> freely</i>", "Voler<i> librement</i>");
    const p = world.setMode(mode);
    if (mode === "canoe") travel(p); else scrolled();
  };
  // While a project is open the river keeps still, and scrolling anywhere scrolls the project.
  const beside = (e: Event) => reading() && !(e.target as Element).closest?.("#pages, details[open]");
  addEventListener("wheel", (e) => { if (beside(e) && !e.ctrlKey) sheet.scrollTop += e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? sheet.clientHeight : 1); }, { passive: true });
  let finger = 0;
  addEventListener("touchstart", (e) => { finger = e.touches[0].clientY; }, { passive: true });
  addEventListener("touchmove", (e) => { const y = e.touches[0].clientY; if (beside(e) && e.touches.length === 1) sheet.scrollTop += finger - y; finger = y; }, { passive: true });
  addEventListener("keydown", (e) => {
    if (!reading() || document.activeElement !== document.body || e.ctrlKey || e.metaKey || e.altKey) return;
    const screen = sheet.clientHeight * 0.85, by = ({ ArrowDown: 48, ArrowUp: -48, PageDown: screen, PageUp: -screen, " ": e.shiftKey ? -screen : screen, Home: -1e6, End: 1e6 } as Record<string, number>)[e.key];
    if (by) { e.preventDefault(); sheet.scrollTop += by; }
  });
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
    if (e.key === "Escape") { if ($<HTMLDetailsElement>("#places").open || $<HTMLDetailsElement>("#sky").open || $<HTMLDetailsElement>("#cost").open) document.querySelectorAll("details[open]").forEach((d) => d.removeAttribute("open")); else if (risen()) rise(false); else if (location.hash) close(); return; }
    // While a project is open, the arrows scroll it.
    if (mode !== "wings" || reading() || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest("select")) return;
    const n = e.key.toLowerCase();
    if (steers.includes(n)) { e.preventDefault(); world.key(n, true); }
  });
  addEventListener("keyup", (e) => world.key(e.key.toLowerCase(), false));
  addEventListener("blur", () => { steers.forEach((n) => world.key(n, false)); world.steer(false); });
  document.addEventListener("click", (e) => document.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((d) => { if (!d.contains(e.target as Node)) d.open = false; }));

  /* the season outside, by the date and the hemisphere */
  const season = $<HTMLSelectElement>("#season");
  let latitude = 48;
  const turn = () => world.setSeason(season.value === "live" ? seasonOn(new Date(), latitude) : season.value === "cycle" ? null : season.value as Season);
  season.onchange = turn; turn();

  /* the sky outside */
  const kind = $<HTMLSelectElement>("#kind"), hour = $<HTMLSelectElement>("#hour"), says = $("#sky summary"), note = $("#sky-note");
  let outside: { w: Weather; name: string } | null = null;
  function sky() {
    const live = kind.value === "live", w = live ? outside?.w ?? presets.partly : presets[kind.value as WeatherKind];
    world.setWeather(w);
    says.textContent = live && outside ? `${outside.name} ${Math.round(outside.w.temperature ?? 0)}°, ${skyName(w.label)}` : live ? say("Weather", "Météo") : kind.selectedOptions[0].text;
  }
  const clock = () => { const now = new Date(), real = hour.value === "cycle" || hour.value === "now"; world.setHour(real ? now.getHours() + now.getMinutes() / 60 : Number(hour.value), hour.value === "cycle"); };
  kind.onchange = sky; hour.onchange = clock;
  sky(); clock();
  const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  if (!saver) placeFromTimeZone().then(async (p) => {
    if (!p) throw Error("No city in the time zone");
    latitude = p.latitude; turn();
    outside = { w: await currentWeather(p), name: p.name };
    note.textContent = say(`Live weather for ${p.name}, the city your time zone names. From Open-Meteo.`, `Météo en direct pour ${p.name}, la ville que nomme votre fuseau horaire. Source : Open-Meteo.`);
    sky();
  }).catch(() => { note.textContent = say("Live weather isn’t available here, so this is a sample sky. Pick another below.", "La météo en direct n’est pas disponible ici, ce ciel est donc un exemple. Choisissez-en un autre ci-dessous."); });

  /* music, only when asked */
  const player = $<HTMLButtonElement>("#music");
  let audio: AudioContext | null = null, music: ReturnType<typeof openMusic> | null = null, on = false;
  const listen = () => { if (!on || !audio || document.hidden) return; music!.town(here); music!.air({ night: root.classList.contains("night"), rain: world.weather.rain, wind: world.weather.wind }); music!.ahead(audio.currentTime + 1.6); };
  setInterval(listen, 400);
  awake = () => { if (on) music?.call(); };
  hours = listen;
  player.onclick = async () => {
    on = !on; player.classList.toggle("playing", on); player.innerHTML = say(`<i>${on ? "Pause" : "Play"} </i>music`, `<i>${on ? "Couper" : "Jouer"} la </i>musique`); player.ariaLabel = on ? say("Pause music", "Couper la musique") : say("Play music", "Jouer la musique");
    if (on) { audio ??= new AudioContext(); music ??= openMusic(audio); await audio.resume(); music.fade(1, 1.2); listen(); }
    else { music!.fade(0, 0.5); setTimeout(() => { if (!on) void audio!.suspend(); }, 700); }
  };
  document.addEventListener("visibilitychange", () => { if (audio && on) void (document.hidden ? audio.suspend() : audio.resume()); });

  /* the carbon cloud */
  const moved = createTransferEstimate(), figure = $("#grams"), puff = $("#cost svg");
  const tally = () => {
    if (document.hidden) return;
    const a = moved.read(), b = estimateCompute(world.work), g = [a.grams, b.grams].filter((x): x is number => x !== null).reduce((x, y) => x + y, 0);
    figure.textContent = amount(formatGrams(g));
    puff.style.setProperty("--g", String(Math.min(1, g / 0.5)));
    $("#moved").textContent = `${say("Download:", "Téléchargement :")} ${amount(a.figure)}. ${amount(a.source)}`;
    $("#drawn").textContent = `${say("Drawing:", "Dessin :")} ${amount(b.figure)}. ${amount(b.source)}`;
  };
  tally(); setInterval(tally, 1000);

  const pause = $<HTMLButtonElement>("#still"), label = () => { pause.innerHTML = say(`<i>${still ? "Play" : "Pause"} </i>motion`, `<i>${still ? "Relancer" : "Figer"} le </i>mouvement`); pause.ariaLabel = still ? say("Play motion", "Relancer le mouvement") : say("Pause motion", "Figer le mouvement"); pause.classList.toggle("off", still); };
  $("#wash").onclick = () => { world.wash(); trail?.clear(); };
  pause.onclick = () => { still = !still; world.setStill(still); label(); };
  label();
  // Sections of the site before this one, for links that are still around.
  const before: Record<string, string> = { "#energy-tools": "#wattch", "#mcq-scan": "#leastward", "#about": "#contact", "#workshop": "#notebook" };
  if (before[location.hash]) history.replaceState(null, "", location.pathname + location.search + before[location.hash]);
  // The other language opens at the same place.
  for (const a of document.querySelectorAll<HTMLAnchorElement>("[data-tongue]")) a.addEventListener("click", () => { a.hash = location.hash; });
  scrolled();
  route(false);
}
start();
