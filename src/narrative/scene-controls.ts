/** Motion, stills, and sound controls (markup in src/render.ts inside
 * `#campus-controls`, plus the direct pause button `[data-scene-remote]` on
 * the bottom dock). Every control mirrors the same state owned by the scene
 * mount; native `popover="auto"` handles opening and closing the controls panel. */
export type ControlName = "pause" | "stills" | "sound";

export interface ControlsView {
  paused: boolean;
  /** The system's setting holds motion still; the pause cannot be lifted. */
  systemReduced: boolean;
  stills: boolean;
  /** No live drawing can be offered (failed renderer): stills stay on. */
  stillsLocked: boolean;
  sound: boolean;
  soundSupported: boolean;
  status: string;
}

export interface SceneControls {
  show(view: ControlsView): void;
  destroy(): void;
}

export function createSceneControls(onToggle: (name: ControlName) => void, root: Document = document): SceneControls | null {
  const wrapper = root.querySelector<HTMLElement>("[data-scene-controls]");
  if (!wrapper) return null;
  const status = root.querySelector<HTMLElement>("[data-scene-status]");
  const shown = root.querySelector<HTMLElement>("[data-scene-status-shown]");
  const buttons = Object.fromEntries(
    [...wrapper.querySelectorAll<HTMLButtonElement>("[data-scene-control]")].map(b => [b.dataset.sceneControl, b]),
  ) as Partial<Record<ControlName, HTMLButtonElement>>;
  const remotes = [...root.querySelectorAll<HTMLButtonElement>("[data-scene-remote]")];

  const all = (name: ControlName) => [
    ...(buttons[name] ? [buttons[name]!] : []),
    ...remotes.filter(b => b.dataset.sceneRemote === name),
  ];

  const onGroupClick = (event: MouseEvent) => {
    const button = (event.target as Element).closest<HTMLButtonElement>("[data-scene-control]");
    if (!button || button.getAttribute("aria-disabled") === "true") return;
    onToggle(button.dataset.sceneControl as ControlName);
  };
  const onRemoteClick = (event: Event) => {
    const button = event.currentTarget as HTMLButtonElement;
    if (button.getAttribute("aria-disabled") === "true") return;
    onToggle(button.dataset.sceneRemote as ControlName);
  };

  wrapper.addEventListener("click", onGroupClick);
  remotes.forEach(b => b.addEventListener("click", onRemoteClick));

  let shownStatus = "";
  const press = (button: HTMLButtonElement, pressed: boolean, disabled: boolean) => {
    button.setAttribute("aria-pressed", String(pressed));
    if (disabled) button.setAttribute("aria-disabled", "true");
    else button.removeAttribute("aria-disabled");
  };

  return {
    show(view) {
      all("pause").forEach(b => press(b, view.paused || view.systemReduced, view.systemReduced));
      if (buttons.stills) press(buttons.stills, view.stills, view.stillsLocked);
      all("sound").forEach(b => {
        press(b, view.sound, false);
        b.hidden = !view.soundSupported;
      });
      if (shownStatus !== view.status) {
        shownStatus = view.status;
        if (status) status.textContent = view.status;
        if (shown) shown.textContent = view.status;
      }
    },
    destroy() {
      wrapper.removeEventListener("click", onGroupClick);
      remotes.forEach(b => b.removeEventListener("click", onRemoteClick));
    },
  };
}
