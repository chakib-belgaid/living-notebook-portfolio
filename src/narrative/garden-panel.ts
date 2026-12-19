/** Island sky, weather, season, planting, quality, and Explore controls.
 * Widgets live inside the single consolidated `#campus-controls` popover; the
 * live weather chip (`[data-sky-note]`) and `Explore 3D` button (`[data-explore]`)
 * sit directly on the bottom dock.
 *
 * Reactive weather stays on by default: on load (except under Save-Data) this
 * module fetches live weather from Open-Meteo for the visitor's time-zone city
 * (or granted geolocation) and reflects that sky on the floating island. */
import { getLocale, onLocaleChange } from "../i18n";
import type { Season } from "../scene";
import { MAX_TREES } from "./model";
import { currentWeather, placeFromDevice, placeFromTimeZone, presets, type Place, type Weather, type WeatherKind } from "../weather";
import { saveDataOn, type QualityChoice } from "./preferences";
import type { GardenScene } from "./scene-mount";

export interface GardenPanel {
  destroy(): void;
}

/** Live weather is read again this often while active. */
const REFRESH_MS = 15 * 60 * 1000;

export function createGardenPanel(scene: GardenScene, root: Document = document): GardenPanel | null {
  const panel = root.getElementById("campus-controls");
  if (!panel) return null;
  const status = root.querySelector<HTMLElement>("[data-garden-status]");
  const hourInput = panel.querySelector<HTMLInputElement>("[data-hour]")!;
  const hourReadout = panel.querySelector<HTMLElement>("[data-hour-readout]")!;
  const skyReport = panel.querySelector<HTMLElement>("[data-sky-report]")!;
  const seasonReport = panel.querySelector<HTMLElement>("[data-season-report]")!;
  const treeCount = panel.querySelector<HTMLElement>("[data-tree-count]")!;
  const plantMode = panel.querySelector<HTMLButtonElement>("[data-plant-mode]")!;
  const plantOne = panel.querySelector<HTMLButtonElement>("[data-plant-one]")!;
  const turn = panel.querySelector<HTMLButtonElement>("[data-turn]")!;
  const weatherChips = [...panel.querySelectorAll<HTMLButtonElement>("button[data-weather]")];
  const seasonChips = [...panel.querySelectorAll<HTMLButtonElement>("button[data-season]")];
  const qualityChips = [...panel.querySelectorAll<HTMLButtonElement>("button[data-quality]")];
  const $ = <E extends HTMLElement>(selector: string) => panel.querySelector<E>(selector);

  const written = new WeakMap<HTMLElement, string>();
  const write = (el: HTMLElement | null, text: string) => {
    if (!el || written.get(el) === text) return;
    written.set(el, text);
    el.textContent = text;
  };
  const press = (buttons: HTMLButtonElement[], key: string, value: string) =>
    buttons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset[key] === value)));
  function announce(text: string) {
    if (!status) return;
    status.textContent = "";
    status.textContent = text;
  }

  /* ---------- The hour ---------- */
  function clockHour() {
    const d = new Date();
    const h = d.getHours() + d.getMinutes() / 60;
    return Math.round((h < 5 ? 23 : Math.min(h, 23)) * 4) / 4;
  }
  function formatHour(h: number) {
    const hh = Math.floor(h), mm = Math.round((h - hh) * 60);
    try {
      return new Intl.DateTimeFormat(getLocale(), { hour: "numeric", minute: "2-digit" }).format(new Date(2000, 0, 1, hh, mm));
    } catch {
      return `${hh}:${String(mm).padStart(2, "0")}`;
    }
  }
  function showHour(h: number) {
    hourInput.value = String(h);
    const text = formatHour(h);
    hourReadout.textContent = text;
    hourInput.setAttribute("aria-valuetext", text);
  }
  function setHour(h: number) {
    showHour(h);
    scene.setHour(h);
  }
  const onHourInput = () => { releaseNote(); setHour(Number(hourInput.value)); };
  const onHourNow = () => {
    releaseNote();
    setHour(clockHour());
    announce(`Light set to ${formatHour(clockHour())}.`);
  };
  hourInput.addEventListener("input", onHourInput);
  $("[data-hour-now]")?.addEventListener("click", onHourNow);
  showHour(scene.atmosphere().hour);

  /* ---------- The weather: a preset, or live from the visitor's place ---------- */
  let place: Place | null = null;
  let live: Weather | null = null;
  let weatherMode: "live" | WeatherKind = scene.atmosphere().weather.kind;
  let refresh = 0;
  function applyWeather() {
    const w = weatherMode === "live" ? (live ?? presets.partly) : presets[weatherMode];
    scene.setWeather(w);
    press(weatherChips, "weather", weatherMode);
    if (weatherMode !== "live") write(skyReport, `Previewing ${w.label.toLowerCase()}.`);
    else if (live && place) write(skyReport, `${live.label}, ${Math.round(live.temperature ?? 0)}°C in ${place.name}.`);
    clearInterval(refresh);
    if (weatherMode === "live" && place) refresh = window.setInterval(() => { if (place && !root.hidden) loadWeather(place).catch(() => {}); }, REFRESH_MS);
  }
  let generation = 0;
  async function loadWeather(from: Place, asked = generation) {
    const weather = await currentWeather(from);
    if (asked !== generation) return;
    live = weather;
    place = from;
    if (weatherMode === "live") applyWeather();
    if (weatherMode === "live" || seasonMode === "now") applySeason();
    showNote();
  }
  let lookup: Promise<"ok" | "no-city" | "failed"> | null = null;
  function lookUp() {
    return lookup ??= (async () => {
      const asked = generation;
      try {
        let granted = false;
        try {
          granted = (await navigator.permissions?.query({ name: "geolocation" }))?.state === "granted";
        } catch { /* Permissions API unavailable. */ }
        const from = granted ? await placeFromDevice() : await placeFromTimeZone();
        if (!from) return "no-city" as const;
        await loadWeather(from, asked);
        return "ok" as const;
      } catch {
        lookup = null;
        return "failed" as const;
      }
    })();
  }
  async function startWeather() {
    write(skyReport, "Looking up the weather");
    const result = await lookUp();
    if (weatherMode !== "live") return;
    if (result === "no-city") write(skyReport, "Your time zone doesn’t name a city. Use your exact location for live weather.");
    else if (result === "failed") write(skyReport, "Live weather isn’t available right now.");
    applyWeather();
    applySeason();
  }
  const onWeatherClick = (event: Event) => {
    const mode = (event.currentTarget as HTMLButtonElement).dataset.weather as "live" | WeatherKind;
    weatherMode = mode;
    releaseNote();
    if (mode === "live" && !live) void startWeather();
    else {
      applyWeather();
      if (mode === "live") applySeason();
    }
  };
  weatherChips.forEach(b => b.addEventListener("click", onWeatherClick));
  const onLocate = async () => {
    write(skyReport, "Finding your location");
    releaseNote();
    try {
      weatherMode = "live";
      const from = await placeFromDevice();
      await loadWeather(from, ++generation);
    } catch {
      write(skyReport, place ? `Location wasn’t shared. Showing ${place.name}.` : "Location wasn’t shared.");
      applyWeather();
    }
  };
  $("[data-locate]")?.addEventListener("click", onLocate);
  press(weatherChips, "weather", weatherMode);

  /* ---------- The season ---------- */
  let seasonMode: "now" | Season = scene.atmosphere().season;
  function seasonNow(): Season {
    const north: Season[] = ["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "autumn", "autumn", "autumn", "winter"];
    const s = north[new Date().getMonth()];
    if (!place || place.latitude >= 0) return s;
    return ({ spring: "autumn", summer: "winter", autumn: "spring", winter: "summer" } as const)[s];
  }
  function applySeason() {
    const s = seasonMode === "now" ? seasonNow() : seasonMode;
    scene.setSeason(s);
    press(seasonChips, "season", seasonMode);
    const name = s[0].toUpperCase() + s.slice(1);
    write(seasonReport, seasonMode !== "now" ? `Previewing ${s}.` : place ? `${name} in ${place.name}.` : `${name}.`);
  }
  const onSeasonClick = (event: Event) => {
    releaseNote();
    seasonMode = (event.currentTarget as HTMLButtonElement).dataset.season as typeof seasonMode;
    applySeason();
  };
  seasonChips.forEach(b => b.addEventListener("click", onSeasonClick));
  press(seasonChips, "season", seasonMode);

  /* ---------- Live reactive weather pill on the dock ---------- */
  const note = root.querySelector<HTMLButtonElement>("[data-sky-note]");
  const noteFigure = note?.querySelector<HTMLElement>("[data-sky-note-figure]") ?? null;
  const noteCaption = note?.querySelector<HTMLElement>("[data-sky-note-caption]") ?? null;
  let beforeNote: { hour: number; weather: "live" | WeatherKind; season: "now" | Season } | null = null;
  let noteReady = false;
  let touched = false;
  function showNote() {
    if (!note) return;
    noteReady = true;
    if (live && place) {
      write(noteFigure, `${Math.round(live.temperature ?? 0)}°C`);
      write(noteCaption, `${place.name} now`);
      note.setAttribute("aria-label", `Show the sky in ${place.name} now: ${live.label}, ${Math.round(live.temperature ?? 0)}°C`);
    } else {
      write(noteFigure, formatHour(clockHour()));
      write(noteCaption, "your time");
      note.setAttribute("aria-label", `Show the garden at your time: ${formatHour(clockHour())}`);
    }
    note.title = "Bring this sky to the garden";
    syncNote();
  }
  function syncNote() {
    if (!note) return;
    note.hidden = !noteReady || !scene.live();
    note.setAttribute("aria-pressed", String(!!beforeNote));
  }
  function releaseNote() {
    touched = true;
    if (!beforeNote) return;
    beforeNote = null;
    syncNote();
  }
  function bringSky(say: boolean) {
    beforeNote = { hour: Number(hourInput.value), weather: weatherMode, season: seasonMode };
    setHour(clockHour());
    if (live && place) {
      weatherMode = "live";
      seasonMode = "now";
      applyWeather();
      applySeason();
      if (say) announce(`The garden shows ${place.name} now: ${live.label}, ${Math.round(live.temperature ?? 0)}°C.`);
    } else if (say) announce(`Light set to ${formatHour(clockHour())}.`);
  }
  const onNote = () => {
    touched = true;
    if (beforeNote) {
      const back = beforeNote;
      beforeNote = null;
      weatherMode = back.weather;
      seasonMode = back.season;
      setHour(back.hour);
      applyWeather();
      applySeason();
      announce(`Back to ${formatHour(back.hour)} in the garden.`);
    } else bringSky(true);
    syncNote();
  };
  note?.addEventListener("click", onNote);
  if (note) {
    if (saveDataOn()) showNote();
    else void lookUp().then(() => {
      if (!touched && live && place) bringSky(false);
      showNote();
    });
  }

  /* ---------- Planting and turning ---------- */
  let plantingOn = false;
  function setPlanting(on: boolean) {
    plantingOn = on;
    plantMode.setAttribute("aria-pressed", String(on));
    write(plantMode, on ? "Planting: click a terrace" : "Plant by clicking");
    scene.setPlanting(on);
  }
  function counted(n: number, planted = true) {
    write(treeCount, `${n} of ${MAX_TREES} trees`);
    const full = n >= MAX_TREES;
    plantMode.disabled = full || !scene.live();
    plantOne.disabled = full || !scene.live();
    if (full) {
      if (plantingOn) setPlanting(false);
      if (planted) announce(`The garden is full. ${MAX_TREES} trees planted.`);
    } else if (planted) announce(`Tree planted. ${n} of ${MAX_TREES}.`);
  }
  const onPlantMode = () => setPlanting(!plantingOn);
  const onPlantOne = () => {
    const n = scene.plant();
    if (n !== null) counted(n);
  };
  const onTurn = () => scene.rotate();
  plantMode.addEventListener("click", onPlantMode);
  plantOne.addEventListener("click", onPlantOne);
  turn.addEventListener("click", onTurn);
  const offPlanted = scene.onPlanted(n => {
    if (n < 0) announce("That spot isn’t a terrace. Try a flat surface.");
    else counted(n);
  });

  /* ---------- Quality ---------- */
  const onQualityClick = (event: Event) => {
    scene.setQuality((event.currentTarget as HTMLButtonElement).dataset.quality as QualityChoice);
  };
  qualityChips.forEach(b => b.addEventListener("click", onQualityClick));

  /* ---------- Direct Explore 3D button on dock ---------- */
  const exploreButton = root.querySelector<HTMLButtonElement>("[data-explore]");
  const failed = () => document.documentElement.dataset.renderer === "failed";
  const onExplore = async () => {
    if (failed()) { announce("The island can’t be explored here. Still images are shown instead."); return; }
    if (exploreButton) exploreButton.disabled = true;
    try {
      await scene.explore(exploreButton ?? undefined);
    } finally {
      sync();
    }
    if (!scene.exploring()) announce("The island can’t be explored here. Still images are shown instead.");
  };
  exploreButton?.addEventListener("click", onExplore);

  /* ---------- Scene state sync ---------- */
  function sync() {
    const live = scene.live();
    press(qualityChips, "quality", scene.quality());
    counted(scene.trees(), false);
    turn.disabled = !live;
    if (exploreButton) exploreButton.disabled = failed() || scene.exploring();
    if (!live && plantingOn) setPlanting(false);
    syncNote();
  }
  const offState = scene.onState(sync);
  sync();

  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Escape" && plantingOn) setPlanting(false);
  };
  root.addEventListener("keydown", onKey);
  const offLocale = onLocaleChange(() => { showHour(Number(hourInput.value)); if (noteReady) showNote(); });

  return {
    destroy() {
      hourInput.removeEventListener("input", onHourInput);
      $("[data-hour-now]")?.removeEventListener("click", onHourNow);
      $("[data-locate]")?.removeEventListener("click", onLocate);
      weatherChips.forEach(b => b.removeEventListener("click", onWeatherClick));
      seasonChips.forEach(b => b.removeEventListener("click", onSeasonClick));
      qualityChips.forEach(b => b.removeEventListener("click", onQualityClick));
      plantMode.removeEventListener("click", onPlantMode);
      plantOne.removeEventListener("click", onPlantOne);
      turn.removeEventListener("click", onTurn);
      exploreButton?.removeEventListener("click", onExplore);
      note?.removeEventListener("click", onNote);
      root.removeEventListener("keydown", onKey);
      clearInterval(refresh);
      offPlanted();
      offState();
      offLocale();
      if (plantingOn) setPlanting(false);
    },
  };
}
