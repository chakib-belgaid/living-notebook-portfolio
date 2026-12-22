// "Make the valley yours": the sky note, and the panel behind the sprout, laid
// out like the garden's before it. Play with the sky: the hour and the weather.
// Tend the valley: the season, and a clean sheet. Both start as they are where
// the visitor is; the exact position is only asked for when they press for it.
import { currentWeather, placeFromDevice, placeFromTimeZone, presets, type Place, type WeatherKind } from "../src/weather";
import { say, sky as skyName } from "./say";
import { seasonOn, type Season } from "./season";
import type { openWorld } from "./world";

type Chosen = { hour: number | "cycle" | "now"; weather: WeatherKind | "live"; season: Season | "now" | "cycle" };
const $ = <E extends HTMLElement>(s: string) => document.querySelector<E>(s)!;
const names: Record<Season, [string, string]> = { spring: ["Spring", "Printemps"], summer: ["Summer", "Été"], autumn: ["Autumn", "Automne"], winter: ["Winter", "Hiver"] };
const REFRESH = 15 * 60_000;

export function makeYours(world: ReturnType<typeof openWorld>, wash: () => void) {
  const slider = $<HTMLInputElement>("#hour"), note = $("#sky-note"), chips = [...document.querySelectorAll<HTMLButtonElement>("#yours .chip[data-set]")];
  const outside: Chosen = { hour: "cycle", weather: "live", season: "now" };
  let now = { ...outside }, before: Chosen | null = null, place: Place | null = null, live: Awaited<ReturnType<typeof currentWeather>> | null = null, trouble = say("Looking outside…", "Un œil dehors…");
  const clock = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
  const told = (h: number) => new Intl.DateTimeFormat(document.documentElement.lang, { hour: "numeric", minute: "2-digit" }).format(new Date(2000, 0, 1, Math.floor(h), Math.round((h % 1) * 60)));
  const degrees = () => `${Math.round(live!.temperature ?? 0)}${say("°C", " °C")}`;
  const here = () => place!.name === "your location" ? say("your location", "votre position") : place!.name;
  function showHour(h: number) { slider.value = String(h); $("#hour-says").textContent = told(h); slider.setAttribute("aria-valuetext", told(h)); }

  function show() {
    for (const c of chips) c.ariaPressed = String(String(now[c.dataset.set as keyof Chosen]) === c.value);
    const w = now.weather === "live" ? live ?? presets.partly : presets[now.weather], cap = (s: string) => s[0].toUpperCase() + s.slice(1);
    $("#sky-says").textContent = now.weather !== "live" ? say(`Trying out: ${skyName(w.label)}.`, `À l’essai : ${skyName(w.label)}.`) : live ? say(`${cap(skyName(w.label))}, ${degrees()} in ${here()}.`, `${cap(skyName(w.label))}, ${degrees()}, ${here()}.`) : trouble;
    const s = now.season === "now" ? seasonOn(new Date(), place?.latitude) : now.season, name = s === "cycle" ? "" : say(...names[s]);
    $("#season-says").textContent = now.season === "cycle" ? say("One season after another.", "Une saison après l’autre.") : now.season !== "now" ? say(`Trying out: ${name.toLowerCase()}.`, `À l’essai : ${name.toLowerCase()}.`) : place ? say(`${name} in ${here()}.`, `${name}, ${here()}.`) : `${name}.`;
    // The note reads the sky outside, and is pressed while the valley shows it.
    const mine = now.weather === "live" && now.season === "now" && typeof now.hour !== "number";
    note.ariaPressed = String(mine);
    note.querySelector("b")!.textContent = live ? degrees() : told(clock());
    note.querySelector("span")!.textContent = live ? say(`${here()} now`, here()) : say("your time", "chez vous");
    note.title = mine ? before ? say("Back to the sky you had picked", "Revenir au ciel que vous aviez choisi") : say("The valley has the sky outside", "La vallée a le ciel du dehors") : say("Bring the sky outside to the valley", "Donner à la vallée le ciel du dehors");
  }
  function apply(to: Partial<Chosen>) {
    now = { ...now, ...to };
    if (to.weather) world.setWeather(now.weather === "live" ? live ?? presets.partly : presets[now.weather]);
    if (to.season) world.setSeason(now.season === "now" ? seasonOn(new Date(), place?.latitude) : now.season === "cycle" ? null : now.season);
    if (to.hour !== undefined) { const h = typeof now.hour === "number" ? now.hour : clock(); world.setHour(h, now.hour === "cycle"); showHour(h); }
    show();
  }
  /** Looks up the weather. A newer request wins over an older one. */
  let asked = 0;
  async function look(where: () => Promise<Place | null>) {
    const mine = ++asked, at = await where();
    if (!at) throw Error("No city in the time zone");
    const w = await currentWeather(at);
    if (mine !== asked) return;
    place = at; live = w; apply({ weather: now.weather, season: now.season });
  }

  for (const c of chips) c.onclick = () => { before = null; apply({ [c.dataset.set!]: c.value }); };
  slider.oninput = () => { before = null; apply({ hour: Number(slider.value) }); };
  note.onclick = () => {
    if (note.ariaPressed !== "true") { before = now; apply(outside); }
    else if (before) { const back = before; before = null; apply(back); }
    // Nothing to go back to yet: the panel is where to pick something else.
    else setTimeout(() => { $<HTMLDetailsElement>("#yours").open = true; });
  };
  $("#locate").onclick = async () => {
    $("#sky-says").textContent = say("Finding your location…", "Recherche de votre position…");
    try { await look(placeFromDevice); before = null; apply({ weather: "live", season: "now" }); }
    catch { show(); $("#sky-says").textContent = say("Your location wasn’t shared.", "Votre position n’a pas été partagée."); }
  };
  $("#wash").onclick = wash;

  apply(now);
  const lost = () => { trouble = say("Live weather isn’t available here, so this is a sample sky.", "La météo en direct n’est pas disponible ici, ce ciel est donc un exemple."); show(); };
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) lost();
  else look(placeFromTimeZone).catch(lost);
  setInterval(() => { if (place && !document.hidden && now.weather === "live") look(async () => place).catch(() => {}); }, REFRESH);

  return {
    /** Days pass: the slider goes along. */
    hour(h: number) { if (now.hour === "cycle") showHour(h); },
    awake(n: number, of: number) { $("#awake").textContent = say(`${n} of ${of} towns awake`, `${n} village${n > 1 ? "s" : ""} éveillé${n > 1 ? "s" : ""} sur ${of}`); },
  };
}
