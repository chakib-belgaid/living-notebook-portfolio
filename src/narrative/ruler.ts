/** Bottom dock controller (markup in src/render.ts `islandDock()`):
 * - Named chapter scrollspy rail (`.chapter-rail`), syncing `aria-current="true"`
 *   and `.target-current` alongside native CSS `scroll-target-group: auto`.
 * - Header `.scroll-progress` JS fallback for engines without CSS
 *   `animation-timeline: scroll()`.
 * - Native `#campus-controls` `popover="auto"` state sync (with progressive
 *   fallback when `HTMLElement.prototype.popover` is unavailable).
 * - Live visit carbon footprint odometer (co2.js transfer + measured CPU/GPU
 *   drawing time) and lazy rendering detail meter. */
import { estimateCompute, type ComputeWork } from "../compute";
import { createTransferEstimate, formatGrams } from "../transfer";
import type { MeterStats } from "./render-meter";
import { chapter as chapterContent } from "./content";
import type { NarrativeController } from "./controller";
import { chapterIds, type ChapterId } from "./model";

export interface RulerScene {
  /** Drawing done so far by every renderer of this visit; null when none ran. */
  work(): ComputeWork | null;
  /** The visit's total, for the register drawn in the observatory. */
  setTally(grams: number | null): void;
  /** The live garden's frame statistics, null while no garden is live. */
  frameStats(): MeterStats | null;
}

export interface Ruler {
  destroy(): void;
}

/** How often the odometer is read. */
export const TALLY_INTERVAL_MS = 500;

export function createRuler(controller: NarrativeController, scene: RulerScene, root: Document = document): Ruler | null {
  const dock = root.querySelector<HTMLElement>(".ruler-dock");
  if (!dock) return null;
  const bar = dock.querySelector<HTMLElement>(".ruler")!;
  const railLinks = new Map(
    chapterIds.map(id => [id, bar.querySelector<HTMLAnchorElement>(`.rail-link[data-rail-chapter="${id}"]`)]),
  );
  const progressBar = root.querySelector<HTMLElement>(".scroll-progress");
  const controlsPopover = root.getElementById("campus-controls");
  const controlsTrigger = bar.querySelector<HTMLButtonElement>("[data-controls-trigger]");

  const fields = {
    figure: bar.querySelector<HTMLElement>("[data-carbon-figure]"),
    transfer: bar.querySelector<HTMLElement>("[data-carbon-transfer]"),
    compute: bar.querySelector<HTMLElement>("[data-carbon-compute]"),
    transferSource: bar.querySelector<HTMLElement>("[data-carbon-source]"),
    computeSource: bar.querySelector<HTMLElement>("[data-compute-source]"),
  };

  // Track last English written so i18n text rewrites do not force redundant DOM updates.
  const written = new WeakMap<HTMLElement, string>();
  const write = (el: HTMLElement | null, text: string) => {
    if (!el || written.get(el) === text) return;
    written.set(el, text);
    el.textContent = text;
  };

  /* ---------- Named chapter scrollspy rail ---------- */
  function mark(chapter: ChapterId) {
    const cue = chapterContent(chapter);
    bar.dataset.phase = cue.scene.phase;
    for (const [id, link] of railLinks) {
      if (!link) continue;
      const current = id === chapter;
      link.classList.toggle("target-current", current);
      if (current) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
  }
  const offChange = controller.onChapterChange(chapter => mark(chapter));
  mark(controller.activeChapter());

  /* ---------- Scroll-progress fallback (when animation-timeline: scroll() is absent) ---------- */
  const nativeScrollTimeline =
    typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("animation-timeline", "scroll()");
  let progressFrame = 0;
  function syncProgress() {
    progressFrame = 0;
    if (!progressBar) return;
    const max = Math.max(1, root.documentElement.scrollHeight - innerHeight);
    const ratio = Math.min(1, Math.max(0, scrollY / max));
    progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  }
  const scheduleProgress = () => { if (!progressFrame) progressFrame = requestAnimationFrame(syncProgress); };
  if (progressBar && !nativeScrollTimeline) {
    addEventListener("scroll", scheduleProgress, { passive: true });
    addEventListener("resize", scheduleProgress);
    syncProgress();
  }

  /* ---------- Carbon tally ---------- */
  const transfer = createTransferEstimate();
  function draw() {
    const moved = transfer.read();
    const drawn = estimateCompute(scene.work());
    const parts = [moved.grams, drawn.grams].filter((g): g is number => g !== null);
    const total = parts.length ? parts.reduce((a, b) => a + b, 0) : null;
    write(fields.figure, total === null ? "Unavailable" : formatGrams(total));
    scene.setTally(total);
    write(fields.transfer, moved.figure);
    write(fields.compute, drawn.figure);
    write(fields.transferSource, `Transfer: ${moved.source}`);
    write(fields.computeSource, `Rendering: ${drawn.source}`);
  }
  draw();
  const timer = setInterval(() => { if (!root.hidden) draw(); }, TALLY_INTERVAL_MS);
  const onVisibility = () => { if (!root.hidden) draw(); };
  root.addEventListener("visibilitychange", onVisibility);

  /* ---------- Lazy rendering detail meter ---------- */
  const meterButton = bar.querySelector<HTMLButtonElement>("[data-meter-open]");
  const meterBox = bar.querySelector<HTMLElement>("[data-render-meter]");
  let meter: { destroy(): void } | null = null;
  let meterOpening = false;
  function hideMeter() {
    meter?.destroy();
    meter = null;
    meterOpening = false;
    if (meterBox) meterBox.hidden = true;
    if (meterButton) {
      meterButton.setAttribute("aria-expanded", "false");
      meterButton.textContent = "Show rendering detail";
    }
  }
  async function showMeter() {
    if (!meterBox || !meterButton) return;
    meterOpening = true;
    const { mountRenderMeter } = await import("./render-meter");
    if (!meterOpening) return;
    meterOpening = false;
    meter = mountRenderMeter(meterBox, scene);
    meterBox.hidden = false;
    meterButton.setAttribute("aria-expanded", "true");
    meterButton.textContent = "Hide rendering detail";
  }
  const onMeterButton = () => { if (meter || meterOpening) hideMeter(); else void showMeter(); };
  meterButton?.addEventListener("click", onMeterButton);

  /* ---------- Consolidated Controls popover (native + fallback) ---------- */
  const nativePopover = !!controlsPopover && Object.hasOwn(HTMLElement.prototype, "popover");
  let fallbackOpen = false;
  const onPopoverToggle = (event: Event) => {
    const open = (event as ToggleEvent).newState === "open";
    controlsTrigger?.setAttribute("aria-expanded", String(open));
    if (!open) hideMeter();
  };
  const setFallbackOpen = (open: boolean) => {
    if (!controlsPopover) return;
    fallbackOpen = open;
    controlsPopover.classList.toggle(":popover-open", open);
    controlsTrigger?.setAttribute("aria-expanded", String(open));
    if (!open) hideMeter();
  };
  const onFallbackClick = () => setFallbackOpen(!fallbackOpen);
  const onFallbackKey = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !fallbackOpen) return;
    setFallbackOpen(false);
    controlsTrigger?.focus();
  };
  const onFallbackOutside = (event: Event) => {
    if (!fallbackOpen || !controlsPopover) return;
    const target = event.target as Node;
    if (!controlsPopover.contains(target) && !controlsTrigger?.contains(target)) setFallbackOpen(false);
  };

  if (controlsPopover && nativePopover) {
    controlsPopover.addEventListener("toggle", onPopoverToggle);
  } else if (controlsPopover && controlsTrigger) {
    controlsTrigger.addEventListener("click", onFallbackClick);
    root.addEventListener("keydown", onFallbackKey);
    root.addEventListener("pointerdown", onFallbackOutside, true);
  }

  dock.hidden = false;

  return {
    destroy() {
      clearInterval(timer);
      cancelAnimationFrame(progressFrame);
      root.removeEventListener("visibilitychange", onVisibility);
      if (progressBar && !nativeScrollTimeline) {
        removeEventListener("scroll", scheduleProgress);
        removeEventListener("resize", scheduleProgress);
      }
      if (controlsPopover && nativePopover) {
        controlsPopover.removeEventListener("toggle", onPopoverToggle);
      } else if (controlsPopover && controlsTrigger) {
        controlsTrigger.removeEventListener("click", onFallbackClick);
        root.removeEventListener("keydown", onFallbackKey);
        root.removeEventListener("pointerdown", onFallbackOutside, true);
      }
      meterButton?.removeEventListener("click", onMeterButton);
      hideMeter();
      offChange();
      transfer.dispose();
      dock.hidden = true;
    },
  };
}
