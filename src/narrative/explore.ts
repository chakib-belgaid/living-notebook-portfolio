/** Explore the island: interactive 3D orbit/zoom/pan mode, loaded on demand.
 * - Wide layouts explore in place behind the chapter card.
 * - Stacked/mobile layouts move the stage into a native modal `<dialog>`
 *   (`.explore-host`) via `.showModal()`, providing top-layer modality, focus
 *   containment, and inert background without manual DOM loops.
 * - Project building pins (`.hotspot`) remain wired by `scene-mount.ts` in both
 *   reading and explore modes. */
import type { Garden } from "../scene";
import type { ChapterId } from "./model";

export type ExitReason = "escape" | "button" | "hotspot" | "layout" | "lost" | "navigation";

export interface ExploreDeps {
  garden(): Garden | null;
  stage(): HTMLElement | null;
  hotspots(): HTMLButtonElement[];
  kind(): "wide" | "portrait";
  /** Pause or reduced motion: changes are drawn at once. */
  still(): boolean;
  /** The mount enters: whole island, ambient life, stage into `host` (stacked layouts). */
  begin(host: HTMLElement | null): void;
  /** The mount leaves: stage back on the chapter's pose, pins & reading fence restored. */
  end(reason: ExitReason): void;
  /** The reading controller's explicit visit (push, focus). */
  visit(chapter: ChapterId): void;
}

export interface Explorer {
  enter(returnTo?: HTMLElement): void;
  exit(reason: ExitReason): void;
  active(): boolean;
}

const TURN = Math.PI / 6;
const ZOOM = 1.25;
const MOVE = 0.1;
const DRAG = 0.008;
const TEXT = { entered: "Exploring the island. Escape returns to reading." } as const;

export function createExplorer(deps: ExploreDeps, root: Document = document): Explorer {
  const html = root.documentElement;
  const bar = root.querySelector<HTMLElement>("[data-explore-bar]")!;
  const exitButton = bar.querySelector<HTMLButtonElement>("[data-explore-exit]")!;
  const status = root.querySelector<HTMLElement>("[data-garden-status]");
  const barHome = { parent: bar.parentElement!, next: bar.nextSibling };
  let host: HTMLDialogElement | null = null;
  let active = false;
  let stage: HTMLElement | null = null;
  let returnTo: HTMLElement | null = null;

  function announce(text: string) {
    if (!status) return;
    status.textContent = "";
    status.textContent = text;
  }
  const settle = () => { if (deps.still()) deps.garden()?.snap(); };
  const act = (f: (g: Garden) => void) => { const g = deps.garden(); if (g) { f(g); settle(); } };

  /* ---------- Toolbar ---------- */
  function onBar(event: Event) {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button");
    if (!button) return;
    if (button.hasAttribute("data-explore-exit")) exit("button");
    else if (button.hasAttribute("data-explore-reset")) act(g => g.resetView());
    else if (button.dataset.exploreTurn) act(g => g.rotateBy(button.dataset.exploreTurn === "left" ? -TURN : TURN));
    else if (button.dataset.exploreZoom) act(g => g.zoomBy(button.dataset.exploreZoom === "in" ? ZOOM : 1 / ZOOM));
    else if (button.dataset.exploreMove) act(moves[button.dataset.exploreMove]);
  }
  const by = (x: number, y: number) => (g: Garden) => {
    const el = stage ?? deps.stage();
    g.panBy(x * MOVE * (el?.clientWidth ?? 0), y * MOVE * (el?.clientHeight ?? 0));
  };
  const moves: Record<string, (g: Garden) => void> = { left: by(-1, 0), right: by(1, 0), up: by(0, -1), down: by(0, 1) };
  const turns: Record<string, (g: Garden) => void> = {
    ArrowLeft: g => g.rotateBy(-TURN), ArrowRight: g => g.rotateBy(TURN),
    ArrowUp: g => g.zoomBy(ZOOM), ArrowDown: g => g.zoomBy(1 / ZOOM),
    "+": g => g.zoomBy(ZOOM), "=": g => g.zoomBy(ZOOM), "-": g => g.zoomBy(1 / ZOOM),
  };
  const shifted: Record<string, (g: Garden) => void> = {
    ArrowLeft: moves.left, ArrowRight: moves.right, ArrowUp: moves.up, ArrowDown: moves.down,
  };
  function onStepKey(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const f = (event.shiftKey ? shifted : turns)[event.key];
    const target = event.target as HTMLElement | null;
    if (!f || target?.closest?.("input, select, textarea, [contenteditable], [role='slider']")) return;
    event.preventDefault();
    act(f);
  }
  bar.addEventListener("click", onBar);

  /* ---------- Gestures: on the stage, only while exploring ---------- */
  const fingers = new Map<number, { x: number; y: number }>();
  let drag: { x: number; last: number; y: number; moved: boolean } | null = null;
  let pinch: { distance: number; x: number; y: number } | null = null;
  let swallowClick = false;
  const local = (x: number, y: number) => {
    const r = stage!.getBoundingClientRect();
    return [x - r.left, y - r.top] as const;
  };
  function pinchNow() {
    const [a, b] = [...fingers.values()];
    return { distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }
  function onDown(event: PointerEvent) {
    if ((event.target as HTMLElement).closest(".hotspot") || event.button > 0) return;
    swallowClick = false;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (fingers.size === 2) {
      pinch = pinchNow();
      drag = null;
      swallowClick = true;
      return;
    }
    if (!pinch) drag = { x: event.clientX, y: event.clientY, last: event.clientX, moved: false };
  }
  function onMove(event: PointerEvent) {
    if (fingers.has(event.pointerId)) fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const g = deps.garden();
    if (!g) return;
    if (pinch && fingers.size === 2) {
      const now = pinchNow();
      g.zoomBy(now.distance / pinch.distance, ...local(now.x, now.y));
      g.panBy(now.x - pinch.x, now.y - pinch.y);
      pinch = now;
      settle();
      return;
    }
    if (!drag) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 5) {
      drag.moved = true;
      swallowClick = true;
      try { stage!.setPointerCapture(event.pointerId); } catch { /* Pointer may be gone. */ }
      html.classList.add("turning");
    }
    if (drag.moved) {
      g.rotateBy((event.clientX - drag.last) * DRAG);
      settle();
    }
    drag.last = event.clientX;
  }
  function onUp(event: PointerEvent) {
    fingers.delete(event.pointerId);
    if (fingers.size === 0) pinch = null;
    drag = null;
    html.classList.remove("turning");
  }
  function onClick(event: MouseEvent) {
    if (!swallowClick) return;
    swallowClick = false;
    event.stopImmediatePropagation();
    event.preventDefault();
  }
  function onWheel(event: WheelEvent) {
    event.preventDefault();
    const g = deps.garden();
    if (!g) return;
    const lines = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
    g.zoomBy(Math.exp(-event.deltaY * lines * (event.ctrlKey ? 0.01 : 0.002)), ...local(event.clientX, event.clientY));
    settle();
  }
  const onGesture = (event: Event) => event.preventDefault();
  function attach(el: HTMLElement) {
    stage = el;
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("click", onClick, true);
    el.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("gesturestart", onGesture, { passive: false });
    root.addEventListener("gesturechange", onGesture, { passive: false });
  }
  function detach() {
    const el = stage;
    if (el) {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("click", onClick, true);
      el.removeEventListener("wheel", onWheel);
    }
    root.removeEventListener("gesturestart", onGesture);
    root.removeEventListener("gesturechange", onGesture);
    fingers.clear();
    drag = pinch = null;
    swallowClick = false;
    html.classList.remove("turning");
    stage = null;
  }

  function onKey(event: KeyboardEvent) {
    if (!active) return;
    if (event.key !== "Escape") { onStepKey(event); return; }
    event.stopImmediatePropagation();
    event.preventDefault();
    exit("escape");
  }

  function fence() {
    const g = deps.garden();
    if (!active || !g || !stage) return;
    const s = stage.getBoundingClientRect();
    const toolbar = bar.getBoundingClientRect();
    const inPlace = !host || !host.open;
    const masthead = inPlace ? root.querySelector(".masthead")?.getBoundingClientRect() : undefined;
    const card = inPlace ? root.querySelector(".chapter-card")?.getBoundingClientRect() : undefined;
    g.fenceLabels({
      top: Math.max(0, (masthead?.bottom ?? s.top) - s.top) + 6,
      right: 12,
      bottom: toolbar.height ? Math.max(0, s.bottom - toolbar.top) + 10 : 12,
      left: card?.width ? Math.max(0, card.right - s.left) + 12 : 12,
    });
    settle();
  }

  /* ---------- Stacked layouts: native modal <dialog> ---------- */
  function dialog() {
    if (host) return host;
    host = root.createElement("dialog");
    host.className = "explore-host";
    host.dataset.sceneHost = "explore";
    host.setAttribute("aria-label", "Exploring the island");
    host.setAttribute("aria-describedby", "explore-help");
    host.addEventListener("cancel", event => {
      event.preventDefault();
      exit("escape");
    });
    root.body.append(host);
    return host;
  }
  function openDialog() {
    const el = dialog();
    el.append(bar);
    if (typeof el.showModal === "function") el.showModal();
    else el.setAttribute("open", "");
    html.classList.add("explore-locked");
    return el;
  }
  function barBack() {
    barHome.parent.insertBefore(bar, barHome.next && barHome.next.parentNode === barHome.parent ? barHome.next : null);
  }
  function closeDialog() {
    if (host?.open) {
      if (typeof host.close === "function") host.close();
      else host.removeAttribute("open");
    }
    html.classList.remove("explore-locked");
  }
  function closeControlsPopover() {
    const controls = root.getElementById("campus-controls") as (HTMLElement & { hidePopover?: () => void }) | null;
    if (!controls) return;
    try {
      if (controls.matches(":popover-open")) controls.hidePopover?.();
    } catch { /* Fallback mode. */ }
    controls.classList.remove(":popover-open");
  }

  function enter(from?: HTMLElement) {
    const el = deps.stage();
    if (active || !el || !deps.garden()) return;
    active = true;
    returnTo = from ?? null;
    closeControlsPopover();
    const into = deps.kind() === "portrait" ? openDialog() : null;
    deps.begin(into);
    if (!into) el.parentElement?.insertBefore(bar, el);
    bar.hidden = false;
    attach(el);
    addEventListener("keydown", onKey, true);
    addEventListener("resize", fence);
    fence();
    announce(TEXT.entered);
    exitButton.focus({ preventScroll: true });
  }

  function exit(reason: ExitReason) {
    if (!active) return;
    active = false;
    const spots = deps.hotspots();
    const focusWasOurs = !root.activeElement || root.activeElement === root.body || bar.contains(root.activeElement) || spots.includes(root.activeElement as HTMLButtonElement);
    detach();
    removeEventListener("keydown", onKey, true);
    removeEventListener("resize", fence);
    bar.hidden = true;
    const wasDialog = !!host?.open;
    barBack();
    if (wasDialog) closeDialog();
    deps.end(reason);
    if (reason === "hotspot" || reason === "navigation") return;
    if (reason === "escape" || reason === "button" || focusWasOurs) {
      if (returnTo?.isConnected && !returnTo.closest("[hidden]")) { returnTo.focus({ preventScroll: true }); return; }
      root.querySelector<HTMLButtonElement>("[data-explore]")?.focus({ preventScroll: true });
    }
  }

  return { enter, exit, active: () => active };
}
