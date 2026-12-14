import { areobotResults, chapters, chapter, cv, email, evidenceImages, identity, links, notebook, posterAlt, timeline } from "./narrative/content.ts";
import { fragmentAliases, nextChapterId, posterSrc, POSTER_SIZES, primaryNav, WIDE_LAYOUT_QUERY, type Action, type Chapter, type ChapterPreview } from "./narrative/model.ts";
import { CPU_WATTS, GPU_WATTS, GRID_INTENSITY } from "./compute.ts";

export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const e = escapeHtml;

const external = (href: string) => /^https?:/.test(href);
const icon = (glyph: string) => `<span class="action-icon" aria-hidden="true">${glyph}</span>`;
const localized = (a: { href: string; hrefFr?: string }) =>
  a.hrefFr ? ` hreflang="en" data-href-en="${e(a.href)}" data-href-fr="${e(a.hrefFr)}"` : "";

export function renderAction(a: Action, className = "action") {
  const classes = `${className} action-${a.type}${a.primary ? " action-primary" : ""}`;
  if (external(a.href)) {
    return `<a class="${classes}" href="${e(a.href)}" target="_blank" rel="noopener">${e(a.label)}${icon("↗")}<span class="sr-only"> (opens in a new tab)</span></a>`;
  }
  const glyph = a.type === "section" ? "↓" : a.type === "download" ? "↓" : a.type === "case" ? "→" : "";
  const pdf = a.type === "download" ? ` type="application/pdf"` : "";
  return `<a class="${classes}" href="${e(a.href)}"${localized(a)}${pdf}>${e(a.label)}${glyph ? icon(glyph) : ""}</a>`;
}
const actions = (list: Action[]) => list.length ? `<div class="chapter-actions">${list.map(a => renderAction(a)).join("")}</div>` : "";

const describedBy = (c: Chapter) => chapters.find(other => other.scene.poster === c.scene.poster)!.id === c.id;

function sceneHost(c: Chapter) {
  const { poster } = c.scene;
  const alt = describedBy(c) ? e(posterAlt[poster]) : "";
  const size = POSTER_SIZES.portrait;
  return `<div class="scene-host" data-scene-host="${c.id}" data-phase="${c.scene.phase}" data-poster="${poster}">
        <img class="scene-poster" src="${posterSrc(poster, "portrait")}" width="${size.width}" height="${size.height}" alt="${alt}" loading="lazy" decoding="async" />
      </div>`;
}

function sceneRail() {
  const poster = chapter("intro").scene.poster;
  const size = POSTER_SIZES.wide;
  return `<aside class="scene-rail" data-scene-host="rail" data-phase="${chapter("intro").scene.phase}" data-poster="${poster}" aria-hidden="true">
        <img class="scene-poster" src="${posterSrc(poster, "wide")}" width="${size.width}" height="${size.height}" alt="" loading="lazy" decoding="async" />
      </aside>${railPosterScript()}`;
}

function fragmentChapter(table: Record<string, unknown>) {
  const aliases = Object.fromEntries(Object.entries(fragmentAliases).map(([alias, { chapter }]) => [alias, chapter]));
  return `var p=${JSON.stringify(table)},a=${JSON.stringify(aliases)},h=decodeURIComponent(location.hash.slice(1));h=a[h]||h;var c=Object.prototype.hasOwnProperty.call(p,h)?p[h]:null;`;
}

export function posterPreloadScript() {
  const posters = Object.fromEntries(chapters.map(c => [c.id, c.scene.poster]));
  const sketch = JSON.stringify(chapter("intro").scene.poster);
  const code = `(function(){var k=${sketch};try{${fragmentChapter(posters)}if(c)k=c}catch(e){}try{var l=document.createElement("link");l.rel="preload";l.as="image";l.fetchPriority="high";l.href="/assets/stills/"+(matchMedia(${JSON.stringify(WIDE_LAYOUT_QUERY)}).matches?"wide":"portrait")+"/"+k+".webp";document.head.appendChild(l)}catch(e){}})()`;
  return `<script>${code}</script>`;
}

function railPosterScript() {
  const posters = Object.fromEntries(chapters.map(c => [c.id, { src: posterSrc(c.scene.poster, "wide"), poster: c.scene.poster, phase: c.scene.phase }]));
  const code = `(function(){try{${fragmentChapter(posters)}if(!c||h==="intro")return;var r=document.querySelector('[data-scene-host="rail"]');r.querySelector("img").src=c.src;r.setAttribute("data-poster",c.poster);r.setAttribute("data-phase",c.phase)}catch(e){}})()`;
  return `<script>${code}</script>`;
}

/** Minimal architectural schematics for private client AI systems (zero client visuals/secrets). */
function architectureDiagram(id: "mcq-scan" | "leastward") {
  const nodes = id === "mcq-scan"
    ? ["Workflow DAG", "Model router", "Constrained LLM", "Serverless GCP"]
    : ["Signed Biscuit", "Narrowed scope", "Local Datalog", "Tool allowed"];
  return `<div class="arch-flow" aria-hidden="true">${nodes.map((label, i) => `${i > 0 ? `<span class="arch-arrow">→</span>` : ""}<span class="arch-node">${e(label)}</span>`).join("")}</div>`;
}

function renderPreview(preview?: ChapterPreview) {
  if (!preview) return "";
  if (preview.kind === "image" && preview.evidenceKey) {
    const img = evidenceImages[preview.evidenceKey];
    if (!img) return "";
    return `<figure class="chapter-preview chapter-preview-media">
      <a class="preview-trigger" href="${e(img.image)}" data-evidence="${e(preview.evidenceKey)}" aria-label="View full size: ${e(img.title)}">
        <img src="${e(img.image)}" alt="${e(img.alt)}" width="${img.width}" height="${img.height}" loading="lazy" decoding="async" />
        <span class="preview-zoom">View full size</span>
      </a>
      <figcaption>${e(preview.caption)}</figcaption>
    </figure>`;
  }
  if (preview.kind === "diagram" && preview.diagramId) {
    return `<figure class="chapter-preview chapter-preview-diagram">
      ${architectureDiagram(preview.diagramId)}
      <figcaption>${e(preview.caption)}</figcaption>
    </figure>`;
  }
  return "";
}

/** Consolidated bottom dock: named scrollspy chapter rail + live weather pill + Explore 3D + Pause + Controls popover. */
function islandDock() {
  const navLinks = chapters.map(c =>
    `<a class="rail-link" href="#${c.id}" data-rail-chapter="${c.id}"${c.id === "intro" ? ' aria-current="true"' : ""}>${e(c.short)}</a>`
  ).join("");
  const pauseSvg = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path class="icon-pause" d="M8 5.5v13M16 5.5v13"/><path class="icon-play" d="M8 5.5v13l10-6.5Z"/></svg>`;
  const soundSvg = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z"/><path class="icon-sound-on" d="M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/><path class="icon-sound-off" d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></svg>`;
  const slidersSvg = `<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3 6h9M15 6h2M3 14h3M9 14h8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"/><circle cx="13.5" cy="6" r="1.9" stroke="currentColor" stroke-width="1.6" fill="none"/><circle cx="7.5" cy="14" r="1.9" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>`;
  const method = [
    "Data transfer: reported bytes × 0.3 kWh/GB × 494 g CO₂e/kWh, computed with co2.js using the Sustainable Web Design Model v4, which includes operational and embodied estimates for data centres, networks, and devices. Unknown sizes are excluded, and cached resources add no reported network bytes.",
    `Rendering and animation: the main-thread time spent updating and drawing the garden and sky at an assumed ${CPU_WATTS} W, plus the GPU time of each garden frame at an assumed ${GPU_WATTS} W, × ${Math.round(GRID_INTENSITY)} g CO₂e/kWh, co2.js’s world average grid intensity. GPU time is counted only where the browser exposes GPU timers; elsewhere this part is a CPU-only lower bound. Browsers report time, not power, so the wattages are assumptions, and the model’s device share of transfer may overlap a little with this measured rendering.`,
    "Garden sounds, when on, are made by the browser’s audio engine. Their small cost isn’t measured here.",
  ].map(text => `<p>${e(text)}</p>`).join("");
  const link = (href: string, label: string) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${e(label)}<span class="sr-only"> (opens in a new tab)</span></a>`;
  const chip = (attr: string, value: string, label: string, pressed = false) =>
    `<button type="button" class="chip" data-${attr}="${value}" aria-pressed="${pressed}">${e(label)}</button>`;
  const toggle = (name: string, label: string) =>
    `<button type="button" class="chip" data-scene-control="${name}" aria-pressed="false">${e(label)}</button>`;
  const weather: [string, string][] = [["clear", "Clear"], ["cloudy", "Clouds"], ["rain", "Rain"], ["snow", "Snow"], ["storm", "Storm"], ["fog", "Fog"]];
  const seasons: [string, string][] = [["spring", "Spring"], ["summer", "Summer"], ["autumn", "Autumn"], ["winter", "Winter"]];
  const qualities: [string, string][] = [["auto", "Auto"], ["full", "Full"], ["light", "Light"]];

  return `<div class="ruler-dock" hidden>
      <div class="ruler" data-phase="sketch">
        <nav class="chapter-rail" aria-label="Chapters">${navLinks}</nav>
        <div class="dock-tools">
          <button type="button" class="sky-note" data-sky-note aria-pressed="false" hidden>
            <span class="sky-note-figure" data-sky-note-figure dir="ltr"></span>
            <span class="sky-note-caption" data-sky-note-caption></span>
          </button>
          <button type="button" class="dock-btn" data-explore>Explore 3D</button>
          <button type="button" class="dock-icon-btn ruler-sound" data-scene-remote="sound" aria-pressed="false" aria-label="Sound" title="Sound">${soundSvg}</button>
          <button type="button" class="dock-icon-btn ruler-motion" data-scene-remote="pause" aria-pressed="false" aria-label="Pause motion" title="Pause motion">${pauseSvg}</button>
          <button type="button" class="dock-btn dock-controls-btn" popovertarget="campus-controls" aria-controls="campus-controls" aria-expanded="false" data-controls-trigger>
            ${slidersSvg}
            <span class="dock-btn-label">Controls</span>
            <span class="tally-figure" dir="ltr" data-carbon-figure></span>
          </button>
        </div>
        <div id="campus-controls" class="controls-popover" popover="auto" role="region" aria-label="Island controls">
          <section class="widget" aria-labelledby="carbon-label">
            <div class="widget-head">
              <h3 id="carbon-label">Carbon footprint</h3>
              <span class="widget-sub">this visit</span>
            </div>
            <dl class="carbon-split">
              <div><dt>Data transfer</dt><dd data-carbon-transfer></dd></div>
              <div><dt>Rendering</dt><dd data-carbon-compute></dd></div>
            </dl>
            <p class="carbon-source" data-carbon-source></p>
            <p class="carbon-source" data-compute-source></p>
            <button type="button" class="link-button" data-meter-open aria-expanded="false" aria-controls="render-meter">Show rendering detail</button>
            <div class="render-meter" id="render-meter" data-render-meter hidden></div>
            <details class="carbon-details"><summary>Details</summary>${method}${link("https://sustainablewebdesign.org/estimating-digital-emissions/", "Read the transfer methodology ↗")} ${link("https://developers.thegreenwebfoundation.org/co2js/overview/", "About co2.js ↗")}</details>
          </section>
          <section class="widget" aria-labelledby="sky-title">
            <div class="widget-head"><h3 id="sky-title">Play with the sky</h3><output data-hour-readout for="garden-hour" dir="auto"></output></div>
            <p class="widget-report" data-sky-report aria-live="polite"></p>
            <input type="range" class="garden-hour" id="garden-hour" data-hour min="5" max="23" step="0.25" value="22" aria-label="Time of day" />
            <div class="chips" role="group" aria-label="Weather">${chip("weather", "live", "Live")}${weather.map(([k, label]) => chip("weather", k, label, k === "clear")).join("")}</div>
            <p class="widget-foot"><button type="button" class="link-button" data-hour-now>Use my clock</button><button type="button" class="link-button" data-locate>Use my exact location</button></p>
            <p class="widget-foot credit"><a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Weather data by Open-Meteo<span class="sr-only"> (opens in a new tab)</span></a></p>
          </section>
          <section class="widget" aria-labelledby="garden-title">
            <div class="widget-head"><h3 id="garden-title">Tend the island</h3><output data-tree-count dir="auto"></output></div>
            <p class="widget-report" data-season-report aria-live="polite"></p>
            <div class="chips" role="group" aria-label="Season">${chip("season", "now", "Now")}${seasons.map(([k, label]) => chip("season", k, label, k === "summer")).join("")}</div>
            <div class="chips">${chip("plant-mode", "", "Plant by clicking")}<button type="button" class="chip" data-plant-one>Plant one</button><button type="button" class="chip" data-turn>Turn</button></div>
            <div class="chips" role="group" aria-label="Motion and sound" data-scene-controls>${toggle("pause", "Pause motion")}${toggle("stills", "Still images")}${toggle("sound", "Sound")}</div>
            <p class="scene-status" data-scene-status-shown aria-hidden="true"></p>
            <p class="quality-label" id="quality-label">Drawing quality</p>
            <div class="chips" role="group" aria-labelledby="quality-label">${qualities.map(([k, label]) => chip("quality", k, label)).join("")}</div>
          </section>
        </div>
        <p class="sr-only" data-scene-status role="status" aria-live="polite"></p>
        <p class="sr-only" data-garden-status role="status" aria-live="polite"></p>
      </div>
    </div>
    ${exploreBar()}`;
}

function exploreBar() {
  const button = (attr: string, label: string) => `<button type="button" class="chip" ${attr}>${e(label)}</button>`;
  const move = (way: string, label: string, glyph: string) =>
    `<button type="button" class="chip explore-move" data-explore-move="${way}" aria-label="${e(label)}" title="${e(label)}"><span aria-hidden="true">${glyph}</span></button>`;
  return `<div class="explore-bar" data-explore-bar hidden role="group" aria-label="Exploring the island">
      <p class="explore-help" id="explore-help" data-explore-help>Drag to turn, scroll or pinch to zoom, two fingers to move. <span class="explore-keys">Arrow keys turn and zoom, Shift and an arrow moves. Escape returns to reading.</span></p>
      <div class="explore-actions">${button("data-explore-exit", "Back to reading")}${button("data-explore-reset", "Reset view")}${button('data-explore-turn="left"', "Turn left")}${button('data-explore-turn="right"', "Turn right")}${button('data-explore-zoom="in"', "Zoom in")}${button('data-explore-zoom="out"', "Zoom out")}<span class="explore-pad" role="group" aria-label="Move the island">${move("left", "Move left", "←")}${move("up", "Move up", "↑")}${move("down", "Move down", "↓")}${move("right", "Move right", "→")}</span></div>
    </div>`;
}

function gardenInvite() {
  const speaker = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path d="M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/></svg>`;
  return `<p class="garden-invite" data-garden-invite hidden><button type="button" class="garden-invite-button">${speaker}<span data-garden-invite-label>Turn the sound on and explore the island</span></button></p>`;
}

function chapterFoot(c: Chapter) {
  if (c.id === "intro") return "";
  const next = nextChapterId(c.id);
  const link = next
    ? `<a class="next-link" href="#${next}"><span class="next-label">Next</span> ${e(chapter(next).short)}${icon("↓")}</a>`
    : `<a class="next-link" href="#intro">Back to top${icon("↑")}</a>`;
  return `<footer class="chapter-foot">${link}</footer>`;
}

function areobotChart() {
  const bar = (label: string, rate: number) =>
    `<div style="--rate:${rate}%"><dt>${label}</dt><dd>${rate.toFixed(1)}%</dd></div>`;
  const choices = areobotResults.map(({ players, draft, noDraft }) => `
    <input class="sr-only" type="radio" name="players" value="${players}" id="players-${players}"
      aria-describedby="rates-${players}"${players === 4 ? " checked" : ""} />
    <label for="players-${players}" data-no-translate>${players}</label>
    <dl id="rates-${players}">
      ${bar("With draft", draft)}
      ${bar("Without draft", noDraft)}
      ${bar("Equal odds", 100 / players)}
    </dl>`).join("");
  return `<fieldset class="win-rates">
    <legend>Players at the table</legend>
    <div class="table-sizes">${choices}</div>
  </fieldset>`;
}

function renderNotebook() {
  const source = (label: string, href: string) => renderAction({ label, type: "source", href });
  const entries = notebook.entries.map(n => `
    <article class="lab-note">
      <h4>${e(n.title)}</h4><p>${e(n.text)}</p>
      ${source(n.label, n.href)}
    </article>`).join("");
  const archive = notebook.archive.map(n => `
    <li${"id" in n ? ` id="${n.id}"` : ""}>
      <div class="lab-entry-head"><h4>${e(n.title)}</h4>${source(n.label, n.href)}</div>
      <p>${e(n.text)}</p>
    </li>`).join("");
  return `<section class="lab-notebook" aria-labelledby="more-notes">
    <h3 id="more-notes">${e(notebook.heading)}</h3>
    ${entries}
    <details class="chapter-scope"><summary>Earlier experiments</summary><ul class="lab-list">${archive}</ul></details>
  </section>`;
}

function aboutExtras() {
  const years = timeline.map(t =>
    `<li class="timeline-step" data-path-step="${t.step}" tabindex="0">
      <div class="timeline-head"><h3>${e(t.place)}</h3><span class="timeline-years">${e(t.years)}</span></div>
      <p>${e(t.text)}</p>
    </li>`
  ).join("");
  return `<ol class="timeline" aria-label="Career">${years}</ol>`;
}

function renderChapter(c: Chapter) {
  const heading = c.id === "intro"
    ? `<h1 id="intro-title" tabindex="-1">${e(c.title)}</h1>`
    : `<h2 id="${c.id}-title" tabindex="-1">${e(c.title)}</h2>`;
  const meta = c.meta ? `<p class="chapter-meta">${e(c.meta)}</p>` : "";
  const summary = c.summary ? `<p class="chapter-summary">${e(c.summary)}</p>` : "";
  const paragraphs = c.body.map(text => {
    const prose = c.id === "energy-tools" ? e(text).replace(/pyRAPL|pyJoules/g, name =>
      `<a href="${name === "pyRAPL" ? links.pyRAPL : links.pyJoules}">${name}</a>`) : e(text);
    return `<p class="chapter-prose">${prose}</p>`;
  }).join("");
  const metrics = c.metrics?.length
    ? `<dl class="chapter-metrics">${c.metrics.map(m => `<div><dd>${e(m.value)}</dd><dt>${e(m.label)}</dt></div>`).join("")}</dl>`
    : "";
  const preview = renderPreview(c.preview);
  const scope = c.evidence
    ? `<details class="chapter-scope" data-evidence-kind="${c.evidence.kinds.join(" ")}"><summary>Scope & evidence</summary><p>${e(c.evidence.text)}</p>${c.id === "energy-tools" ? preview : ""}</details>`
    : "";

  const lead = [
    heading,
    c.titleLinks ? actions(c.titleLinks) : "",
    meta,
    summary,
    paragraphs,
    c.id === "intro" || c.id === "contact" ? actions(c.actions) : "",
    c.id === "contact" ? gardenInvite() : "",
  ].join("");

  let body = "";
  if (c.id === "about") {
    body += aboutExtras() + actions(c.actions) + renderNotebook();
  } else {
    if (c.id === "areobot") {
      const note = notebook.featured;
      body += `${areobotChart()}<p class="lab-caption">${e(note.caption)}</p><p class="chapter-prose">${e(note.detail)}</p>`;
    }
    body += metrics + (c.id === "energy-tools" ? "" : preview);
    if (c.id !== "intro" && c.id !== "contact") body += actions(c.actions);
    body += scope;
  }
  if (c.id === "contact") body += `<p class="contact-email" data-no-translate>${e(email)}</p>`;

  // BP Log has its own entry in the archive. Legacy project names
  // also need a native fragment target at the chapter start without JS.
  const alias = Object.entries(fragmentAliases)
    .filter(([id, entry]) => entry.chapter === c.id && id !== "bplog")
    .map(([id]) => `<span class="fragment-alias" id="${id}"></span>`).join("");
  const spotAttr = c.scene.focus ? ` data-spot="${c.scene.focus}"` : "";

  return `
    <section id="${c.id}" class="chapter chapter-${c.id}" data-chapter="${c.id}" data-phase="${c.scene.phase}"${spotAttr} aria-labelledby="${c.id}-title">${alias}
      <div class="chapter-card">
        <div class="chapter-lead">${lead}</div>
        ${sceneHost(c)}
        <div class="chapter-body">${body}${chapterFoot(c)}</div>
      </div>
    </section>`;
}

export function renderPortfolio() {
  const nav = primaryNav.map(item => `<a href="${item.href}">${e(item.label)}</a>`).join("");
  return `
    <a class="skip-link" href="#intro">Skip to portfolio</a>
    <header class="masthead">
      <a class="owner" href="#intro">${e(identity.name)}</a>
      <nav class="primary-nav" aria-label="Sections">
        <div class="nav-sections">${nav}</div>
        <a class="cv-link" href="${cv.en}" type="application/pdf" hreflang="en" data-href-en="${cv.en}" data-href-fr="${cv.fr}">CV</a>
      </nav>
      <label class="language-picker"><span class="sr-only">Language</span><select data-language aria-label="Language"><option value="en" lang="en" data-no-translate>EN</option><option value="fr" lang="fr" data-no-translate>FR</option></select></label>
      <div class="scroll-progress" aria-hidden="true"></div>
    </header>
    <main id="portfolio" class="narrative">${chapters.map(renderChapter).join("")}
      ${sceneRail()}
    </main>
    ${islandDock()}`;
}
