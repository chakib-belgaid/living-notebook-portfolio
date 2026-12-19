import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { phase, yieldTask } from "./performance";
import { buildProjectTerraces, gamePlots } from "./project-terraces";
import { gardenSpan } from "./framing";
import { MAX_TREES } from "./narrative/model";

export type Season = "spring" | "summer" | "autumn" | "winter";

export interface Garden {
  /** Whisperbook pavilion reacts while the widget narrates. */
  setNarrating: (on: boolean) => void;
  /** Inside Whisperbook: the pavilion's lamp is lit for a step (0 book, 1 chapters, 2 voices, 3 audio) and its rings sound from the voices on; null ends it. */
  explain: (step: number | null) => void;
  /** Highlight one step of the path: 0 ground (startup), 1 terrace (research), 2 observatory (energy), 3 roof (atelier); null clears. */
  highlightPath: (step: number | null) => void;
  /** A building's label is pointed at or focused: a ring of light around it. null clears. */
  hover: (spot: string | null) => void;
  /** Contact postbox: flag up while writing, a letter drop on send. */
  setPostbox: (state: "idle" | "writing" | "sent") => void;
  setProgress: (p: number, immediate?: boolean) => void;
  setMotion: (paused: boolean) => void;
  /** Ambient life: water, sway, animals, drones, the drum and the needle.
      Off is a guided reading hold: what moves on its own stops where it is,
      and once the build and the camera have reached their goals the loop
      sleeps and draws nothing until something changes. Moves toward new goals
      and the pencil draw-in still draw. Independent of setMotion (the
      visitor's pause) and of setProgress's `immediate`. On by default. */
  setAmbient: (on: boolean) => void;
  /** Caps the frames drawn for ambient life alone, in frames a second; null
      lifts the cap. A garden with nothing on its way to a goal and nothing
      newly changed draws no faster than this. Transitions, the visitor's own
      gestures, a tree growing in and a fennec's visit draw at the display's
      rate whatever the cap. */
  setFrameCap: (fps: number | null) => void;
  /** Jumps the build and the camera pose (progress, rotation, focus, shift,
      room, frame, zoom, pan) to their current goals; the next frame draws the
      destination once. Unlike setProgress(p, true) it sets no reduced-motion
      state: later changes ease as before. Call it after setting the goals. */
  snap: () => void;
  /** True once the build, the camera pose and the rooms' own fades have
      reached their goals, the draw-in is complete and that state has been
      drawn. Ambient life does not count: a Bloom garden with ambient on is
      settled while it sways. */
  isSettled: () => boolean;
  /** `callback` runs each time the garden comes to rest after its goals
      changed or it was snapped (see isSettled). Returns an unsubscribe. */
  onSettled: (callback: () => void) => () => void;
  setTheme: (dark: boolean) => void;
  rotate: () => void;
  rotateBy: (radians: number) => void;
  /** Plants a tree on the front terrace (keyboard planting). Returns the tree count. */
  plant: () => number;
  /** Plants a tree where a viewport point (relative to the container) meets a terrace. Returns the tree count, or -1 on a miss. */
  plantAt: (x: number, y: number) => number;
  /** How many trees the visitor has planted, of MAX_TREES. */
  trees: () => number;
  /** Local hour, 5–23. Moves the sun; lanterns and fireflies come out after dusk. */
  setHour: (hour: number) => void;
  /** Cloud cover and rain or snow, both 0–1. Clouds soften the sun and its shadows; snow settles on the foliage and terraces. */
  setWeather: (cloud: number, precip: number, snowing?: boolean) => void;
  /** Glide the camera to a named spot, or back to the whole garden. Shift moves the garden on screen as a fraction of the view; `room` below 1 draws it smaller, to fit a narrower space. */
  focus: (spot: string | null, shiftX?: number, shiftY?: number, room?: number) => void;
  /** The band of the view the garden is framed in, top and bottom as fractions of the container's height (0–1). The camera eases to a new frame. */
  frame: (top: number, bottom: number) => void;
  /** The visitor's own zoom, 1–4x, multiplied by `factor`. A point (relative to the container) stays under the fingers; without one the view zooms about its centre. */
  zoomBy: (factor: number, x?: number, y?: number) => void;
  /** Moves the garden on screen with the visitor's fingers, in pixels. */
  panBy: (dx: number, dy: number) => void;
  /** Back to the framed garden: no zoom or pan of the visitor's own. */
  resetView: () => void;
  /** The part of the view the places' labels must stay in: insets in
      pixels from each edge, for what covers the garden there (the masthead,
      the chapter card, the exploring toolbar). */
  fenceLabels: (fence: LabelFence) => void;
  /** `ms` is the smoothed CPU time to submit a frame; the totals cover every frame drawn so far. `gpuMs` is null without GPU timers. */
  stats: () => { triangles: number; calls: number; ms: number; gpuFrameMs: number | null; cpuMs: number; gpuMs: number | null; frames: number; visiting: boolean };
  /** Recolours foliage, flowers, fallen leaves, and drifting petals for the season. */
  setSeason: (season: Season) => void;
  /** 0–1 mist that hides the far side of the garden, in the page's paper colour. */
  setFog: (amount: number, color: number) => void;
  /** The visit's carbon so far in g CO₂e, rolled onto the register under the Wattch dial; null shows dashes. */
  setTally: (grams: number | null) => void;
  /** How the built garden is drawn: Full as designed, or Light (fewer pixels, 30 fps, cheaper shadows). What was built stays. */
  setQuality: (quality: Quality) => void;
  /** Draws the garden as it is on screen into a 2D canvas, once: a frame is
      rendered and copied in the same task, so no drawing buffer is kept.
      (A portrait slot the stage leaves keeps this copy of its pose.) */
  drawInto: (target: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => void;
  /** What a rebuilt garden should keep: the visitor's trees, turn, zoom and pan. */
  snapshot: () => GardenSnapshot;
  /** Carries a snapshot into a rebuilt garden, already drawn in. */
  restore: (snapshot: GardenSnapshot) => void;
  /** Shows the drawing complete at once, without the pencil draw-in: for a
      garden that opens on a later chapter (a deep link, a return) or that
      replaces one already on screen. Call before its first frame. */
  skipDrawIn: () => void;
  /** Resolves once the next frame has been drawn; asks for that frame. A
      garden off screen or in a hidden tab draws it when it is shown again. */
  nextFrame: () => Promise<void>;
  dispose: () => void;
}
export type GardenSnapshot = {
  rotation: number;
  trees: { x: number; y: number; z: number; seed: number }[];
  // The visitor's own zoom and pan, so a rebuilt garden keeps their view.
  zoom: number;
  pan: { x: number; y: number };
};
const smooth = (a: number, b: number, v: number) =>
  T.MathUtils.smoothstep(v, a, b);
const lerp = T.MathUtils.lerp;
// Frame-rate-independent exponential damping: smooth at 120Hz, 60Hz, and under heavy load.
const damp = (k: number, dt: number) => (dt <= 0 ? 0 : 1 - Math.exp(-k * dt));
// Fades a material in or out, only paying for transparency while it is partial.
function fade(material: T.Material, opacity: number) {
  material.opacity = opacity;
  const transparent = opacity < 0.995;
  if (material.transparent !== transparent) {
    material.transparent = transparent;
    material.needsUpdate = true;
  }
  material.depthWrite = opacity > 0.92;
  material.visible = opacity > 0.003;
}
let seed = 73;
function random() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}

export type Quality = "full" | "light";

export type LabelFence = { top: number; right: number; bottom: number; left: number };

// Preferred offsets from the projected landmarks in the default view.
// Screen-space collision checks still apply after turning or zooming.
const directions: Record<string, [number, number]> = {
  areobot: [-64, -64], innovation: [-76, 62], wattch: [-56, -62],
  about: [-96, -46], contact: [48, -56], whisperbook: [100, -58],
  "mcq-scan": [55, -66], leastward: [-75, -45], mcpfs: [0, 76],
};
const LABEL_GAP = 6;
type LabelSizeCache = Map<HTMLElement, { text: string; w: number; h: number }>;
function placeLabels(
  labels: HTMLElement[],
  anchors: Map<HTMLElement, [number, number]>,
  width: number,
  height: number,
  fence: LabelFence,
  sizeCache: LabelSizeCache,
) {
  const minX = fence.left + LABEL_GAP, maxX = width - fence.right - LABEL_GAP;
  const minY = fence.top + LABEL_GAP, maxY = height - fence.bottom - LABEL_GAP;
  const scale = T.MathUtils.clamp((maxX - minX) / 940, 0.62, 1.15);
  const boxes = labels.filter(h => !h.hidden).map(h => {
    const [x, y] = anchors.get(h)!;
    const text = h.textContent ?? "";
    let size = sizeCache.get(h);
    if (!size || size.text !== text || !size.w) {
      size = { text, w: h.offsetWidth, h: h.offsetHeight };
      sizeCache.set(h, size);
    }
    const [dx, dy] = directions[h.dataset.spot!];
    const left = T.MathUtils.clamp(x + dx * scale - size.w / 2, minX, Math.max(minX, maxX - size.w));
    const top = T.MathUtils.clamp(y + dy * scale - size.h / 2, minY, Math.max(minY, maxY - size.h));
    return { h, x, y, left, top, w: size.w, ht: size.h };
  });
  const placed: typeof boxes = [];
  for (const b of boxes.sort((a, c) => a.top - c.top)) {
    const fits = (left: number, top: number) => left >= minX && left + b.w <= maxX &&
      top >= minY && top + b.ht <= maxY && !placed.some(p =>
        left < p.left + p.w + 4 && left + b.w + 4 > p.left && top < p.top + p.ht + 4 && top + b.ht + 4 > p.top);
    if (!fits(b.left, b.top)) {
      // Try both sides of every occupied row. A dense cluster at the screen
      // edge can require a second column, especially on a rotated phone.
      const xs = [b.left, ...placed.flatMap(p => [p.left - b.w - 5, p.left + p.w + 5])];
      const ys = [b.top, ...placed.flatMap(p => [p.top - b.ht - 5, p.top + p.ht + 5])];
      let best = Infinity, nx = b.left, ny = b.top;
      for (const x of xs) for (const y of ys) {
        const d = (x - b.left) ** 2 + (y - b.top) ** 2;
        if (d < best && fits(x, y)) { best = d; nx = x; ny = y; }
      }
      b.left = nx;
      b.top = ny;
    }
    placed.push(b);
    const dx = Math.round(b.x - b.left - b.w / 2), dy = Math.round(b.y - b.top - b.ht / 2);
    const d = Math.hypot(dx, dy);
    const style = b.h.style;
    style.transform = `translate3d(${Math.round(b.left)}px,${Math.round(b.top)}px,0)`;
    // A clamped button should never point at an unrelated building when its
    // own landmark is offscreen.
    const show = d < 165 && b.x > minX && b.x < maxX && b.y > minY && b.y < maxY;
    style.setProperty("--leader", show ? `${d}px` : "0px");
    style.setProperty("--angle", `${Math.atan2(dy, dx)}rad`);
  }
}

export async function createGarden(
  container: HTMLElement,
  hotspots: HTMLElement[],
  detail: "full" | "low" = "full",
  quality: Quality = detail === "low" ? "light" : "full",
): Promise<Garden> {
  const before = container.dataset.detail;
  const started: { renderer?: T.WebGLRenderer } = {};
  try {
    return await buildGarden(container, hotspots, detail, quality, started);
  } catch (error) {
    // A garden that fails half built leaves the container as it found it, so
    // the garden already there carries on and the build can be tried again.
    const renderer = started.renderer;
    if (renderer) {
      renderer.domElement.remove();
      renderer.dispose();
      renderer.forceContextLoss();
    }
    if (before === undefined) delete container.dataset.detail;
    else container.dataset.detail = before;
    throw error;
  }
}

async function buildGarden(
  container: HTMLElement,
  hotspots: HTMLElement[],
  detail: "full" | "low",
  quality: Quality,
  started: { renderer?: T.WebGLRenderer },
): Promise<Garden> {
  const constructionDone = phase("scene-construction");
  let batchDone = phase("construction:renderer");
  const checkpoint = async (name: string) => {
    batchDone();
    await yieldTask();
    batchDone = phase(`construction:${name}`);
  };
  seed = 73;
  // Phones build a lighter garden: no gardener, animals or small props,
  // simpler foliage and fewer lights. That is fixed once built; how it is
  // drawn (see setQuality) can change at any time.
  const lite = detail === "low";
  const scene = new T.Scene();
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  started.renderer = renderer;
  renderer.debug.checkShaderErrors = !!import.meta.env?.DEV;
  container.dataset.detail = detail;
  renderer.setClearColor(0xfafbf8, 0);
  renderer.shadowMap.enabled = true;
  // Hardware PCF shadow sampling on a tight island frustum cuts per-pixel shadow
  // cost dramatically compared to 9-tap PCFSoftShadowMap while staying clean.
  renderer.shadowMap.type = T.PCFShadowMap;
  // Shadows are redrawn only when shadow-casting geometry changes, and periodically
  // for slowly moving living elements (see render and applyQuality).
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.domElement.setAttribute("aria-hidden", "true");
  container.appendChild(renderer.domElement);
  const camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 100);
  const world = new T.Group();
  scene.add(world);
  const sky = new T.HemisphereLight(0xf7fbff, 0x839073, 2.5);
  scene.add(sky);
  const sun = new T.DirectionalLight(0xffefd4, 3.3);
  sun.position.set(-6, 15, 8);
  sun.castShadow = true;
  // Tight frustum hugging the floating island keeps 1024×1024 shadows sharp at 4× lower fill cost.
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -8.5;
  sun.shadow.camera.right = 9.5;
  sun.shadow.camera.top = 8.5;
  sun.shadow.camera.bottom = -8.5;
  sun.shadow.camera.near = 2;
  sun.shadow.normalBias = 0.025;
  sun.shadow.bias = -0.00015;
  sun.shadow.radius = 2.5;
  sun.shadow.camera.far = 36;
  scene.add(sun);
  const fillLight = new T.DirectionalLight(0xd6e8ff, 0.7);
  fillLight.position.set(8, 6, -6);
  scene.add(fillLight);
  const shadowMaterial = new T.ShadowMaterial({ opacity: 0 });
  const ground = new T.Mesh(new T.PlaneGeometry(80, 80), shadowMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.27;
  ground.receiveShadow = true;
  // Floating island: keep the flat floor hidden so the rocky keel hangs freely in the sky.
  ground.visible = false;
  scene.add(ground);

  const colors = {
    iron: 0x263645,
    mars: 0xc6532f,
    felt: 0x206b53,
    lamp: 0xffd074,
    stone: 0xe6ddc7,
    light: 0xf1e9d7,
    trim: 0xc9baa0,
    wood: 0xa8794e,
    dark: 0x4c6861,
    soil: 0x6e7050,
    leaf: 0x819953,
    leafLight: 0xa6b970,
    leafDark: 0x4e7551,
    grass: 0xa2b782,
    flower: 0xe7b763,
    coral: 0xce8265,
    glass: 0xa7cac1,
    // Props painted in the flower and coral tones. Not foliage, so they keep
    // their colour all year and don't sway.
    ochre: 0xe7b763,
    terracotta: 0xce8265,
    // The warm, rosy stone of Mansourah, and its shade for carved relief.
    sandstone: 0xd8a87c,
    sandstoneDark: 0xb98559,
    // A pharmacy green for signs and screens: a prop colour, so it neither
    // sways nor turns with the seasons like the leaves.
    signGreen: 0x5f9b6e,
  };
  type ColorName = keyof typeof colors;
  const batches = new Map<ColorName, T.BufferGeometry[]>();
  const edgeParts: T.BufferGeometry[] = [];
  const foliageKeys: ColorName[] = [
    "leaf",
    "leafLight",
    "leafDark",
    "grass",
    "flower",
    "coral",
  ];
  const temp = new T.Object3D();
  // Fixed per-prop variation that leaves the shared random sequence alone.
  const vary = (i: number, k = 0) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  function add(
    geometry: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    color: ColorName,
    rot: [number, number, number] = [0, 0, 0],
    outline = true,
  ) {
    temp.position.set(x, y, z);
    temp.rotation.set(...rot);
    temp.scale.set(1, 1, 1);
    temp.updateMatrix();
    geometry.applyMatrix4(temp.matrix);
    if (outline) edgeParts.push(new T.EdgesGeometry(geometry, 26));
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (g !== geometry) geometry.dispose();
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    if (!g.getAttribute("uv")) {
      g.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array(g.getAttribute("position").count * 2), 2));
    }
    if (!batches.has(color)) batches.set(color, []);
    batches.get(color)!.push(g);
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: ColorName = "stone",
    outline = true,
  ) {
    add(new T.BoxGeometry(w, h, d), x, y, z, c, [0, 0, 0], outline);
  }
  function cylinder(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: ColorName = "stone",
    rTop = r,
    outline = true,
  ) {
    add(new T.CylinderGeometry(rTop, r, h, 12), x, y, z, c, [0, 0, 0], outline);
  }
  function beam(
    a: T.Vector3,
    b: T.Vector3,
    r: number,
    c: ColorName = "wood",
    outline = true,
  ) {
    const d = b.clone().sub(a);
    const g = new T.CylinderGeometry(r * 0.68, r, d.length(), 7);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        d.normalize(),
      ),
    );
    const m = a.clone().add(b).multiplyScalar(0.5);
    add(g, m.x, m.y, m.z, c, [0, 0, 0], outline);
  }
  function rail(
    x: number,
    y: number,
    z: number,
    w: number,
    axis: "x" | "z" = "x",
  ) {
    const n = Math.ceil(w / 0.5);
    for (let i = 0; i <= n; i++) {
      const d = -w / 2 + (w * i) / n;
      box(
        x + (axis === "x" ? d : 0),
        y + 0.28,
        z + (axis === "z" ? d : 0),
        0.035,
        0.55,
        0.035,
        "dark",
      );
    }
    box(
      x,
      y + 0.56,
      z,
      axis === "x" ? w : 0.045,
      0.045,
      axis === "z" ? w : 0.045,
      "wood",
    );
  }
  function planter(x: number, y: number, z: number, w: number, d: number) {
    box(x, y + 0.13, z, w, 0.26, d, "light");
    box(x, y + 0.27, z, w - 0.1, 0.035, d - 0.1, "soil", false);
    for (let i = 0; i < Math.ceil(w * d * 11); i++) {
      const px = x + (random() - 0.5) * (w - 0.14),
        pz = z + (random() - 0.5) * (d - 0.14);
      add(
        new T.IcosahedronGeometry(0.1 + random() * 0.12, 0),
        px,
        y + 0.34 + random() * 0.09,
        pz,
        random() > 0.5 ? "leaf" : "leafLight",
        [random(), random(), 0],
        false,
      );
    }
  }
  function tree(x: number, y: number, z: number, size: number) {
    beam(
      new T.Vector3(x, y, z),
      new T.Vector3(x + 0.05 * size, y + size * 1.05, z),
      size * 0.055,
    );
    for (let j = 0; j < 5; j++) {
      const angle = j * 2.4;
      const dx = Math.cos(angle) * size * 0.35,
        dz = Math.sin(angle) * size * 0.35;
      beam(
        new T.Vector3(x, y + size * 0.55, z),
        new T.Vector3(x + dx, y + size * (1.02 + j * 0.04), z + dz),
        size * 0.023,
      );
    }
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4;
      const r = size * (0.12 + random() * 0.38);
      const px = x + Math.cos(a) * r,
        pz = z + Math.sin(a) * r,
        py = y + size * (1.02 + random() * 0.43);
      const g = new T.IcosahedronGeometry(size * (0.25 + random() * 0.16), 0);
      g.scale(1, 0.75 + random() * 0.35, 1);
      add(
        g,
        px,
        py,
        pz,
        ["leaf", "leafLight", "leafDark"][i % 3] as ColorName,
        [random(), random(), random()],
        false,
      );
    }
    // Three quiet contours keep the tree visible in the pencil and blueprint phases.
    for (let j = 0; j < 3; j++) {
      const points = [];
      for (let k = 0; k <= 30; k++) {
        const a = (k / 30) * Math.PI * 2;
        const rr = size * (0.47 + Math.sin(a * 7 + j) * 0.03);
        points.push(
          new T.Vector3(
            x + Math.cos(a) * rr,
            y + size * 1.2 + Math.sin(a) * rr * (j === 2 ? 0.5 : 1),
            z + (j - 1) * size * 0.18,
          ),
        );
      }
      const geo = new T.BufferGeometry().setFromPoints(points);
      const positions = geo.getAttribute("position");
      const segments = [];
      for (let k = 0; k < positions.count - 1; k++)
        segments.push(
          positions.getX(k),
          positions.getY(k),
          positions.getZ(k),
          positions.getX(k + 1),
          positions.getY(k + 1),
          positions.getZ(k + 1),
        );
      edgeParts.push(
        new T.BufferGeometry().setAttribute(
          "position",
          new T.Float32BufferAttribute(segments, 3),
        ),
      );
      geo.dispose();
    }
  }
  function arch(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    depth: number,
    rotation = 0,
  ) {
    const shape = new T.Shape();
    const r = w / 2;
    shape.moveTo(-r, 0);
    shape.lineTo(-r, h - r);
    shape.absarc(0, h - r, r, Math.PI, 0, true);
    shape.lineTo(r, 0);
    shape.lineTo(r - 0.18, 0);
    shape.lineTo(r - 0.18, h - r);
    shape.absarc(0, h - r, r - 0.18, 0, Math.PI, false);
    shape.lineTo(-r + 0.18, 0);
    shape.closePath();
    add(
      new T.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: false,
        curveSegments: 12,
      }),
      x,
      y,
      z,
      "light",
      [0, rotation, 0],
    );
  }
  function steps(
    x: number,
    y: number,
    z: number,
    w: number,
    count: number,
    dir = 1,
  ) {
    for (let i = 0; i < count; i++)
      box(x, y + i * 0.13, z - i * 0.22 * dir, w, 0.14, 0.26, "light");
  }

  await checkpoint("terraces");
  // Individual notebook plots become connected stone terraces.
  box(0, -0.03, 0, 10.8, 0.38, 8.7, "stone");
  box(-3.85, 0.23, 0.2, 3.2, 0.28, 5.3, "light");
  box(3.5, 0.32, -0.3, 3.2, 0.46, 5.2, "light");
  box(0.05, 0.24, -2.1, 3.2, 0.46, 3.9, "light");
  box(0.4, 0.25, 3.05, 4.9, 0.42, 1.8, "light");
  for (let x = -5; x < 5.3; x += 0.44) {
    box(x, 0.172, 4.3, 0.025, 0.014, 0.18, "trim", false);
  }
  // The top of the ground at a point, so loose props stand on it instead of floating.
  const levels: [number, number, number, number, number][] = [
    [-5.4, 5.4, -4.35, 4.35, 0.16],
    [-5.22, -2.08, 5.13, 8.27, 0.16],
    [-2.11, 0.95, 5.97, 9.13, 0.16],
    [7.78, 9.56, 1.83, 4.27, 0.16],
    [-5.45, -2.25, -2.45, 2.85, 0.37],
    [1.9, 5.1, -2.9, 2.3, 0.55],
    [-1.55, 1.65, -4.05, -0.15, 0.47],
    [-2.05, 2.85, 2.15, 3.95, 0.46],
    [5.6, 7.8, -4.35, -1.6, 0.16],
    [5.6, 7.8, -1.4, 1.35, 0.16],
    [5.6, 7.8, 1.55, 4.3, 0.16],
  ];
  const groundAt = (x: number, z: number) =>
    Math.max(
      ...levels
        .filter(([x0, x1, z0, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1)
        .map((l) => l[4]),
    );
  // The canal runs from the foot of the waterfall to the front cliff lip,
  // where it spills off the floating island into the sky.
  box(0.01, 0.315, 2.15, 1.25, 0.31, 4.3, "light");
  box(-1.7075, 0.315, 2.61, 2.185, 0.31, 0.8, "light");
  box(0.675, 0.355, 2.15, 0.08, 0.39, 4.38, "stone");
  box(-0.655, 0.355, 1.065, 0.08, 0.39, 2.21, "stone");
  box(-0.655, 0.355, 3.69, 0.08, 0.39, 1.28, "stone");
  box(0.01, 0.355, -0.04, 1.41, 0.39, 0.08, "stone");
  for (const z of [2.17, 3.05]) box(-1.7475, 0.355, z, 2.185, 0.39, 0.08, "stone");
  box(-2.84, 0.355, 2.61, 0.08, 0.39, 0.96, "stone");
  // Stepping stones across the branch.
  for (const z of [2.37, 2.61, 2.85]) box(-1.9, 0.5, z, 0.22, 0.06, 0.18, "light");
  // Central atelier: open arches, successive terraces, a rooftop tree.
  for (const x of [-1.13, 1.13])
    for (const z of [-2.9, -0.7]) box(x, 1.57, z, 0.3, 2.55, 0.3, "stone");
  for (const x of [-0.74, 0.74]) arch(x, 0.36, -0.5, 1.38, 2.55, 0.18);
  box(0, 2.92, -1.8, 3.1, 0.26, 3.1, "light");
  box(0.13, 3.14, -1.86, 2.85, 0.13, 2.85, "trim");
  for (const x of [-0.92, 1.02])
    for (const z of [-2.75, -1.05]) box(x, 4.05, z, 0.2, 1.9, 0.2, "stone");
  box(0.08, 5.04, -1.9, 2.75, 0.23, 2.65, "light");
  box(0.08, 3.95, -2.85, 1.8, 1.8, 0.13, "stone");
  // The tower reads from the ground up, one level per step of the path.
  // Ground, the startup: a game table standing in the left arch, beside the canal.
  box(-0.78, 0.75, -0.42, 0.4, 0.04, 0.5, "wood");
  for (const x of [-0.95, -0.61])
    for (const z of [-0.64, -0.2]) box(x, 0.6, z, 0.03, 0.27, 0.03, "wood");
  box(-0.78, 0.78, -0.47, 0.36, 0.02, 0.36, "light");
  if (!lite) {
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++)
      if ((i + j) % 2)
        box(-0.915 + i * 0.09, 0.792, -0.605 + j * 0.09, 0.09, 0.006, 0.09, "dark", false);
  for (const [x, z, c] of [
    [-0.87, -0.56, "ochre"],
    [-0.69, -0.56, "ochre"],
    [-0.78, -0.38, "terracotta"],
    [-0.69, -0.38, "terracotta"],
  ] as const)
    cylinder(x, 0.815, z, 0.026, 0.045, c);
  add(new T.BoxGeometry(0.045, 0.045, 0.045), -0.88, 0.792, -0.23, "light", [0, 0.4, 0]);
  add(new T.BoxGeometry(0.045, 0.045, 0.045), -0.74, 0.792, -0.22, "light", [0, -0.3, 0]);
  }
  // Terrace, the research: a chalkboard, a desk with papers, a reading lamp.
  box(0.08, 4.12, -2.77, 1.4, 0.8, 0.02, "dark");
  for (const y of [3.7, 4.54]) box(0.08, y, -2.76, 1.5, 0.05, 0.04, "wood");
  for (const x of [-0.65, 0.81]) box(x, 4.12, -2.76, 0.05, 0.89, 0.04, "wood");
  box(0.25, 3.63, -2.42, 0.72, 0.04, 0.34, "wood");
  for (const x of [-0.08, 0.58]) box(x, 3.41, -2.42, 0.03, 0.4, 0.3, "dark");
  if (!lite) {
  for (let i = 0; i < 5; i++)
    add(
      new T.BoxGeometry(0.17, 0.007, 0.23),
      0.42,
      3.655 + i * 0.008,
      -2.42,
      "light",
      [0, (vary(i, 9) - 0.5) * 0.35, 0],
      i === 4,
    );
  cylinder(0.02, 3.66, -2.5, 0.05, 0.02, "dark");
  beam(new T.Vector3(0.02, 3.66, -2.5), new T.Vector3(0.06, 3.92, -2.45), 0.012, "dark");
  cylinder(0.08, 3.9, -2.42, 0.1, 0.09, "ochre", 0.04);
  }
  // Roof, the atelier: a Mediterranean pergola. Slim stone posts with old
  // vines twisting up them carry a leafy roof over the back half, shading a
  // wicker sofa; the front is open, with an armchair, a low table, terracotta
  // pots, and the gardener's clothesline on the right.
  const pergolaTop = 6.02;
  const postXs = [-1.15, 0.05, 1.25],
    postZs = [-3.1, -1.62];
  planter(0.06, 5.19, -2.86, 2.4, 0.34);
  for (const x of postXs)
    for (const z of postZs) {
      cylinder(x, (5.16 + pergolaTop) / 2, z, 0.042, pergolaTop - 5.16, "stone", 0.036);
      if (lite) continue;
      // Two old vine trunks wind round each other up the post...
      for (let k = 0; k < 2; k++) {
        let from = new T.Vector3(x + 0.05, 5.17, z);
        for (let i = 1; i <= 14; i++) {
          const a = i * 0.62 + k * Math.PI + x * 2 + z,
            r = 0.05 + Math.sin(i * 1.3 + k) * 0.012;
          const to = new T.Vector3(
            x + Math.cos(a) * r,
            5.17 + (i / 14) * (pergolaTop - 5.1),
            z + Math.sin(a) * r,
          );
          beam(from, to, 0.021 - i * 0.0007, "wood", false);
          from = to;
        }
      }
      // ...and branch out over the rafters at the top.
      for (let j = 0; j < 3; j++) {
        const a = j * 2.1 + x + z * 1.7;
        beam(
          new T.Vector3(x, pergolaTop + 0.1, z),
          new T.Vector3(
            T.MathUtils.clamp(x + Math.cos(a) * 0.4, -1.2, 1.3),
            pergolaTop + 0.17,
            T.MathUtils.clamp(z + Math.sin(a) * 0.4, -3.15, -1.62),
          ),
          0.013,
          "wood",
          false,
        );
      }
    }
  // Weathered beams along the posts, close rafters across, a purlin on top.
  for (const z of postZs) box(0.05, pergolaTop + 0.04, z, 2.68, 0.07, 0.06, "trim");
  for (let i = 0; i < 13; i++)
    box(-1.2 + i * 0.205, pergolaTop + 0.1, -2.36, 0.035, 0.05, 1.86, "trim");
  for (const z of [-2.85, -2.36, -1.87])
    box(0.05, pergolaTop + 0.14, z, 2.7, 0.025, 0.03, "trim", false);
  // The leafy roof: flat clumps, mostly fresh green, with gaps for the sun to
  // fall through in patches. Leaves spill over the front and right edges.
  // Fewer, larger clumps on phones.
  for (let i = 0; i < (lite ? 80 : 230); i++) {
    const x = -1.28 + vary(i, 1) * 2.68,
      z = -3.22 + vary(i, 2) * 1.62;
    add(
      new T.IcosahedronGeometry((0.07 + vary(i, 3) * 0.07) * (lite ? 1.6 : 1), 0).scale(1, 0.5, 1),
      x,
      pergolaTop + 0.17 + vary(i, 4) * 0.05,
      z,
      (["leafLight", "leaf", "leafLight", "leafDark"] as const)[i % 4],
      [0, vary(i, 6) * 3, (vary(i, 5) - 0.5) * 0.4],
      false,
    );
  }
  for (let i = 0; i < (lite ? 0 : 22); i++) {
    const front = i < 14;
    const x = front ? -1.2 + i * 0.185 + (vary(i, 11) - 0.5) * 0.1 : 1.33,
      z = front ? -1.6 : -3.0 + (i - 14) * 0.2,
      n = 1 + Math.floor(vary(i, 12) * 4);
    for (let k = 0; k < n; k++)
      add(
        new T.IcosahedronGeometry(0.05 - k * 0.006, 0).scale(1, 0.8, 1),
        x + Math.sin(k * 1.7 + i) * 0.02,
        pergolaTop + 0.05 - k * 0.075,
        z + Math.cos(k + i) * 0.02,
        k % 2 ? "leaf" : "leafLight",
        [k, i, 0],
        false,
      );
  }
  // A few clusters of bloom hang through the rafters.
  for (let i = 0; i < (lite ? 0 : 10); i++) {
    const length = 0.12 + vary(i, 9) * 0.08;
    add(
      new T.ConeGeometry(0.03, length, 5).rotateX(Math.PI),
      -1.0 + vary(i, 7) * 2.1,
      pergolaTop + 0.07 - length / 2,
      -3.0 + vary(i, 8) * 1.3,
      i % 3 ? "coral" : "flower",
      [0, vary(i, 10) * 3, 0],
      false,
    );
  }
  // Wicker furniture with cream cushions. Parts are placed in the piece's
  // own frame, turned by its yaw.
  function wicker(
    cx: number,
    cz: number,
    yaw: number,
    parts: [number, number, number, number, number, number, ColorName][],
  ) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    for (const [w, h, d, lx, ly, lz, color] of parts)
      add(
        new T.BoxGeometry(w, h, d),
        cx + lx * c + lz * s,
        5.16 + ly,
        cz - lx * s + lz * c,
        color,
        [0, yaw, 0],
        color === "wood",
      );
  }
  const sofa = { x: -0.45, z: -2.05 },
    chair = { x: 0.45, z: -1.0, yaw: -0.6 };
  wicker(sofa.x, sofa.z, 0, [
    [0.92, 0.14, 0.34, 0, 0.1, 0, "wood"],
    [0.42, 0.06, 0.28, -0.215, 0.2, 0.02, "light"],
    [0.42, 0.06, 0.28, 0.215, 0.2, 0.02, "light"],
    [0.92, 0.26, 0.06, 0, 0.28, -0.15, "wood"],
    [0.4, 0.17, 0.06, -0.215, 0.31, -0.105, "light"],
    [0.4, 0.17, 0.06, 0.215, 0.31, -0.105, "light"],
    [0.06, 0.12, 0.34, -0.46, 0.24, 0, "wood"],
    [0.06, 0.12, 0.34, 0.46, 0.24, 0, "wood"],
  ]);
  wicker(chair.x, chair.z, chair.yaw, [
    [0.36, 0.14, 0.34, 0, 0.1, 0, "wood"],
    [0.28, 0.06, 0.28, 0, 0.2, 0.02, "light"],
    [0.36, 0.26, 0.06, 0, 0.28, -0.15, "wood"],
    [0.28, 0.17, 0.06, 0, 0.31, -0.105, "light"],
    [0.05, 0.12, 0.34, -0.155, 0.24, 0, "wood"],
    [0.05, 0.12, 0.34, 0.155, 0.24, 0, "wood"],
  ]);
  // A rustic low table with a pot of flowers.
  const table = { x: -0.3, z: -0.88 };
  box(table.x, 5.32, table.z, 0.42, 0.035, 0.27, "wood");
  for (const dx of [-0.17, 0.17])
    for (const dz of [-0.1, 0.1]) box(table.x + dx, 5.235, table.z + dz, 0.035, 0.15, 0.035, "wood");
  // Terracotta pots of flowers.
  function pot(x: number, z: number, r: number) {
    const h = r * 1.3;
    cylinder(x, 5.16 + h / 2, z, r * 0.75, h, "terracotta", r);
    for (let i = 0; i < (lite ? 3 : 6); i++) {
      const a = i * 2.4 + x * 5;
      add(
        new T.IcosahedronGeometry(r * (0.5 + vary(i, x + z) * 0.25), 0),
        x + Math.cos(a) * r * 0.45,
        5.16 + h + r * 0.35 + vary(i, z) * r * 0.3,
        z + Math.sin(a) * r * 0.45,
        i % 2 ? "leaf" : "leafLight",
        [a, i, 0],
        false,
      );
      add(
        new T.IcosahedronGeometry(r * 0.28, 0),
        x + Math.cos(a + 1) * r * 0.6,
        5.16 + h + r * 0.75 + vary(i, x) * r * 0.25,
        z + Math.sin(a + 1) * r * 0.6,
        i % 3 ? "coral" : "flower",
        [0, 0, 0],
        false,
      );
    }
  }
  const pots = [
    [-0.95, -1.45, 0.09],
    [0.25, -1.45, 0.08],
    [1.05, -1.48, 0.085],
  ];
  pots.forEach(([x, z, r]) => pot(x, z, r));
  pot(-1.12, -0.78, 0.11);
  pot(1.2, -2.6, 0.1);
  pot(table.x + 0.08, table.z, 0.045);
  // The gardener's clothesline, basket and lantern.
  if (!lite) {
  for (const z of [-1.6, -0.66]) {
    beam(new T.Vector3(1.32, 5.16, z), new T.Vector3(1.32, 5.82, z), 0.022, "dark");
    box(1.32, 5.8, z, 0.03, 0.03, 0.16, "wood");
  }
  beam(new T.Vector3(1.32, 5.79, -1.6), new T.Vector3(1.32, 5.79, -0.66), 0.006, "light", false);
  // A wicker basket below the line, and a lantern hung over the sofa.
  cylinder(1.0, 5.22, -0.72, 0.13, 0.12, "wood", 0.15);
  cylinder(1.0, 5.285, -0.72, 0.12, 0.012, "light", 0.12, false);
  beam(new T.Vector3(sofa.x, pergolaTop, -1.62), new T.Vector3(sofa.x, 5.8, -1.62), 0.005, "dark", false);
  cylinder(sofa.x, 5.795, -1.62, 0.012, 0.03, "dark", 0.045);
  cylinder(sofa.x, 5.72, -1.62, 0.032, 0.12, "glass", 0.032);
  cylinder(sofa.x, 5.65, -1.62, 0.045, 0.02, "dark");
  }
  // A rill crosses the terrace from a small basin to the spout over the canal.
  // The rail opens around the spout; the right planter opens for the bridge.
  rail(-0.91, 3.12, -0.46, 0.58);
  rail(1.02, 3.12, -0.46, 0.76);
  cylinder(0.01, 3.27, -1.95, 0.2, 0.13, "light");
  for (const x of [-0.18, 0.2]) box(x, 3.23, -1.09, 0.04, 0.05, 1.32, "light");
  planter(-1.19, 3.15, -1.65, 0.42, 1.7);
  planter(1.26, 3.15, -2.25, 0.4, 0.5);
  planter(1.3, 3.15, -0.85, 0.32, 0.5);
  await checkpoint("observatory");
  // Pavilion 02: circular energy observatory around a drum recorder.
  const ringX = -3.55,
    ringZ = 0.2;
  cylinder(ringX, 0.62, ringZ, 1.47, 0.2, "light");
  add(new T.TorusGeometry(1.25, 0.15, 5, 52), ringX, 2.42, ringZ, "light", [
    Math.PI / 2,
    0,
    0,
  ]);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const x = ringX + Math.cos(a) * 1.25,
      z = ringZ + Math.sin(a) * 1.25;
    cylinder(x, 1.5, z, 0.09, 1.8, "stone");
  }
  cylinder(ringX, 0.81, ringZ, 1.09, 0.13, "dark");
  cylinder(ringX, 0.9, ringZ, 0.87, 0.1, "glass");
  // Wattch Core's measuring station. A drum recorder on a plinth keeps the raw
  // trace on paper (the paper and pen come with the build); a cable runs from
  // it through the daemon (with its two clients) to a meter post and dial.
  const drumY = 1.53,
    drumRadius = 0.36,
    paperHeight = 0.56;
  cylinder(ringX, 1.06, ringZ, 0.44, 0.22, "light");
  cylinder(ringX, 1.195, ringZ, 0.42, 0.05, "wood");
  cylinder(ringX, drumY, ringZ, drumRadius - 0.07, paperHeight, "dark");
  for (const y of [drumY - 0.295, drumY + 0.295])
    cylinder(ringX, y, ringZ, drumRadius + 0.02, 0.03, "dark");
  cylinder(ringX, drumY + 0.335, ringZ, 0.07, 0.05, "ochre", 0.05);
  // The pen arm pivots on a post beside the drum and rests on the paper.
  const penAngle = 2.0,
    penLength = 0.48,
    pivot = new T.Vector3(
      ringX + Math.sin(penAngle) * (drumRadius + penLength),
      drumY - 0.06,
      ringZ + Math.cos(penAngle) * (drumRadius + penLength),
    );
  box(pivot.x, (0.95 + pivot.y) / 2, pivot.z, 0.05, pivot.y - 0.95, 0.05, "dark");
  box(pivot.x, pivot.y, pivot.z, 0.07, 0.07, 0.07, "ochre");
  const daemon = new T.Vector3(-3.2, 1.03, 0.8);
  box(daemon.x, daemon.y, daemon.z, 0.26, 0.16, 0.2, "dark");
  box(daemon.x, 1.07, daemon.z + 0.102, 0.18, 0.025, 0.006, "glass", false);
  const dialCenter = new T.Vector3(-2.92, 1.52, 1.07);
  const cable = [
    new T.Vector3(ringX + 0.22, 0.97, ringZ + 0.37),
    new T.Vector3(daemon.x - 0.05, 0.97, daemon.z - 0.1),
    new T.Vector3(daemon.x + 0.13, 0.97, daemon.z + 0.02),
    new T.Vector3(-2.97, 0.9, 1.0),
    new T.Vector3(dialCenter.x, 0.9, dialCenter.z),
  ];
  for (let i = 0; i < cable.length - 1; i++)
    beam(cable[i], cable[i + 1], 0.016, "dark", false);
  box(dialCenter.x, 1.1, dialCenter.z, 0.05, 0.44, 0.05, "dark");
  // Under the dial, a register with digit wheels totals the visit's carbon,
  // like an electricity meter, over a plate painted with its unit.
  const tallyY = 1.2;
  add(new T.BoxGeometry(0.5, 0.14, 0.07), dialCenter.x, tallyY, dialCenter.z, "dark", [0, 0.75, 0]);
  add(
    new T.BoxGeometry(0.22, 0.05, 0.02).translate(0, 0, 0.025),
    dialCenter.x,
    tallyY - 0.1,
    dialCenter.z,
    "light",
    [0, 0.75, 0],
  );
  add(
    new T.CylinderGeometry(0.2, 0.2, 0.035, 24).rotateX(Math.PI / 2).rotateY(0.75),
    dialCenter.x,
    dialCenter.y,
    dialCenter.z,
    "light",
  );
  for (let i = 0; i < (lite ? 0 : 7); i++) {
    const a = -Math.PI / 2 + (i / 6) * Math.PI;
    add(
      new T.BoxGeometry(0.012, i % 3 ? 0.035 : 0.055, 0.008)
        .rotateZ(-a)
        .translate(Math.sin(a) * 0.15, Math.cos(a) * 0.15, 0.021)
        .rotateY(0.75),
      dialCenter.x,
      dialCenter.y,
      dialCenter.z,
      "dark",
      [0, 0, 0],
      false,
    );
  }
  // Two client screens on low stands, wired to the daemon.
  for (const [x, z] of lite ? [] : [
    [-3.52, 0.86],
    [-3.78, 0.7],
  ]) {
    box(x, 1.01, z, 0.025, 0.12, 0.025, "dark");
    add(new T.BoxGeometry(0.17, 0.11, 0.015), x, 1.12, z, "dark", [0, 0.75, 0]);
    add(
      new T.PlaneGeometry(0.14, 0.085),
      x + Math.sin(0.75) * 0.009,
      1.12,
      z + Math.cos(0.75) * 0.009,
      "glass",
      [0, 0.75, 0],
      false,
    );
    beam(
      new T.Vector3(daemon.x - 0.13, 0.97, daemon.z),
      new T.Vector3(x, 0.97, z),
      0.01,
      "dark",
      false,
    );
  }
  tree(-4.4, groundAt(-4.4, -1.9), -1.9, 0.8);
  planter(-5.0, groundAt(-5.0, 1.7), 1.7, 0.55, 1.1);
  steps(-3.55, 0.3, 2.24, 1.3, 4);
  await checkpoint("reading-room");
  // Pavilion 01: Whisperbook's reading room. The roof is a book lying open,
  // its pages lined with text and a ribbon left in; the side wall is a
  // bookcase, and the back wall a shelf of spines.
  box(3.33, 0.73, -0.75, 2.6, 0.28, 3.3, "trim");
  // The spine runs along x at z = -0.75; u is the distance from it.
  const spineY = 2.84,
    coverSlope = Math.tan(0.09),
    pageW = 1.69;
  const coverUnder = (u: number) => spineY + Math.abs(u) * coverSlope;
  const pageBase = (u: number) => coverUnder(u) + 0.07;
  const pageTop = (u: number) =>
    pageBase(u) + 0.04 + 0.2 * (1 - (1 - Math.min(u / 0.6, 1)) ** 2);
  // An outline in the (u, y) plane, run along x.
  function profile(
    pts: [number, number][],
    length: number,
    x: number,
    color: ColorName,
    outline = true,
  ) {
    const shape = new T.Shape(pts.map(([u, y]) => new T.Vector2(u, y)));
    add(
      new T.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false }).translate(
        0,
        0,
        -length / 2,
      ),
      x,
      0,
      -0.75,
      color,
      [0, -Math.PI / 2, 0],
      outline,
    );
  }
  const along = (from: number, to: number, f: (u: number) => number, n = 16) =>
    Array.from({ length: n + 1 }, (_, i): [number, number] => {
      const u = from + ((to - from) * i) / n;
      return [u, f(Math.abs(u))];
    });
  for (const side of [-1, 1]) {
    profile(
      [
        [0, spineY],
        [side * 1.75, coverUnder(1.75)],
        [side * 1.75, coverUnder(1.75) + 0.07],
        [0, spineY + 0.07],
      ],
      2.9,
      3.33,
      "terracotta",
    );
    profile(
      [...along(0, side * pageW, pageBase, 1), ...along(side * pageW, 0, pageTop)],
      2.76,
      3.33,
      "light",
    );
    // Lines of text on the flat of each page, ragged at the end. Each is also
    // a single pencil line, so the open book reads in the drawing stages.
    const segment = (a: T.Vector3, b: T.Vector3) =>
      edgeParts.push(
        new T.BufferGeometry().setAttribute(
          "position",
          new T.Float32BufferAttribute([...a.toArray(), ...b.toArray()], 3),
        ),
      );
    segment(
      new T.Vector3(1.95, pageTop(0.6), -0.75 + side * 0.6),
      new T.Vector3(4.71, pageTop(0.6), -0.75 + side * 0.6),
    );
    for (let i = 0; i < (lite ? 0 : 21); i++) {
      if (vary(i, side + 20) < 0.12) continue;
      const len = 0.5 + vary(i, side + 21) * 0.3,
        u = 0.72 + len / 2,
        x = 2.13 + i * 0.12;
      segment(
        new T.Vector3(x, pageTop(0.72) + 0.007, -0.75 + side * 0.72),
        new T.Vector3(x, pageTop(0.72 + len) + 0.007, -0.75 + side * (0.72 + len)),
      );
      add(
        new T.BoxGeometry(0.024, 0.006, len),
        x,
        pageTop(u) + 0.004,
        -0.75 + side * u,
        "dark",
        [-side * 0.09, 0, 0],
        false,
      );
    }
  }
  add(
    new T.CylinderGeometry(0.08, 0.08, 2.9, 12).rotateZ(Math.PI / 2),
    3.33,
    spineY + 0.02,
    -0.75,
    "terracotta",
  );
  // A ribbon marks the place and hangs over the front edge.
  const ribbonEnd = pageTop(pageW);
  profile(
    [
      ...along(0.04, pageW, (u) => pageTop(u) + 0.002),
      [1.756, ribbonEnd + 0.002],
      [1.756, ribbonEnd + 0.01],
      ...along(pageW, 0.04, (u) => pageTop(u) + 0.01),
    ],
    0.06,
    3.87,
    "ochre",
    false,
  );
  box(3.87, ribbonEnd - 0.17, 1.01, 0.06, 0.36, 0.008, "ochre", false);
  // Pillars and the back wall rise to meet the covers.
  for (const x of [2.18, 4.48])
    for (const z of [-2.18, 0.62]) {
      const top = coverUnder(z + 0.75);
      box(x, (0.7 + top) / 2, z, 0.22, top - 0.7, 0.22, "stone");
    }
  const wallTop = coverUnder(1.45);
  box(3.33, (0.75 + wallTop) / 2, -2.2, 2.5, wallTop - 0.75, 0.17, "stone");
  for (const y of [0.92, 2.47]) box(3.33, y, -1.985, 2.34, 0.05, 0.26, "wood");
  for (let i = 0, x = 2.2; x < 4.38; i++) {
    const w = Math.min(0.11 + vary(i) * 0.1, 4.44 - x),
      h = 1.0 + vary(i, 1) * 0.47,
      d = 0.17 + vary(i, 2) * 0.07;
    box(x + w / 2, 0.945 + h / 2, -2.115 + d / 2, w, h, d, (["wood", "trim", "dark"] as const)[i % 3]);
    x += w + 0.012;
  }
  // The side wall is a bookcase, its spines turned to the garden.
  box(4.39, 1.78, -0.78, 0.04, 1.82, 2.54, "stone");
  for (const z of [-2.04, 0.48]) box(4.515, 1.78, z, 0.25, 1.82, 0.04, "wood");
  for (const y of [0.9, 1.79, 2.67]) box(4.515, y, -0.78, 0.25, 0.04, 2.5, "wood");
  for (const [shelf, y0] of [
    [0, 0.92],
    [1, 1.81],
  ]) {
    for (let i = 0, z = -2.02; z < 0.42; i++) {
      const k = i + shelf * 50;
      if (vary(k, 8) > 0.9) {
        z += 0.1;
        continue;
      }
      const w = Math.min(0.07 + vary(k, 5) * 0.08, 0.46 - z),
        h = 0.5 + vary(k, 6) * 0.3,
        d = 0.17 + vary(k, 7) * 0.05;
      box(
        4.62 - d / 2,
        y0 + h / 2,
        z + w / 2,
        d,
        h,
        w,
        (["wood", "trim", "dark", "terracotta", "light", "ochre"] as const)[i % 6],
      );
      z += w + 0.008;
    }
  }
  // The reading table stands at the open front, where it can be seen under the roof.
  box(3.25, 1.36, 0.05, 1.7, 0.1, 0.7, "wood");
  for (const x of [2.7, 3.8]) box(x, 1.03, 0.05, 0.07, 0.65, 0.55, "dark");
  // On the table: a phone on its stand between two small speakers, the two narrators.
  box(3.25, 1.43, -0.03, 0.14, 0.04, 0.11, "dark");
  add(new T.BoxGeometry(0.15, 0.28, 0.022), 3.25, 1.58, -0.07, "dark", [-0.22, 0, 0]);
  add(
    new T.PlaneGeometry(0.12, 0.24),
    3.25,
    1.58 + 0.013 * Math.sin(0.22),
    -0.07 + 0.013 * Math.cos(0.22),
    "glass",
    [-0.22, 0, 0],
    false,
  );
  for (const [x, c] of [
    [2.8, "ochre"],
    [3.7, "terracotta"],
  ] as const) {
    cylinder(x, 1.43, 0.02, 0.07, 0.04, "dark");
    add(new T.SphereGeometry(0.075, 14, 10).scale(1, 0.85, 1), x, 1.5, 0.02, c, [0, 0, 0], false);
  }
  // At the end of the table, an open laptop: Whispbook's web studio, where a
  // book's voices are assigned and its chapters rendered. A waveform runs
  // across its screen.
  const studioX = 3.96,
    studioZ = 0.1;
  box(studioX, 1.42, studioZ, 0.25, 0.014, 0.17, "dark");
  add(new T.BoxGeometry(0.25, 0.16, 0.01), studioX, 1.5, studioZ - 0.1, "dark", [-0.2, 0, 0]);
  add(new T.PlaneGeometry(0.22, 0.13), studioX, 1.5 + 0.006 * Math.sin(0.2), studioZ - 0.1 + 0.006 * Math.cos(0.2), "glass", [-0.2, 0, 0], false);
  if (!lite)
    for (let i = 0; i < 9; i++) {
      const h = 0.02 + 0.07 * Math.abs(Math.sin(i * 1.7 + 0.4));
      add(new T.PlaneGeometry(0.012, h), studioX - 0.088 + i * 0.022, 1.5 + 0.008 * Math.sin(0.2), studioZ - 0.1 + 0.008 * Math.cos(0.2), "ochre", [-0.2, 0, 0], false);
    }
  steps(3.35, 0.34, 1.6, 1.8, 4);
  await checkpoint("greenhouse");
  // Bridges connect the plots; slatted surfaces catch moving light. A footbridge
  // runs from the observatory's plinth to the atelier's arcade, on two posts.
  box(-1.9, 0.65, -0.3, 0.8, 0.14, 0.6, "wood");
  for (let i = 0; i < 8; i++)
    box(-2.25 + i * 0.1, 0.74, -0.3, 0.065, 0.04, 0.58, "light");
  rail(-1.9, 0.74, -0.62, 0.8);
  rail(-1.9, 0.74, 0.02, 0.8);
  for (const z of [-0.55, -0.05]) box(-1.6, 0.37, z, 0.06, 0.42, 0.06, "dark");
  // From the atelier terrace, a walkway out onto the open book.
  box(1.82, 3.15, -1.6, 0.74, 0.12, 0.62, "wood");
  rail(1.82, 3.2, -1.93, 0.74);
  rail(1.82, 3.2, -1.28, 0.74);
  // A small greenhouse in the foreground.
  box(2.02, 0.585, 3.11, 1.75, 0.25, 1.8, "light");
  for (const x of [1.26, 2.78])
    for (const z of [2.34, 3.88]) box(x, 1.28, z, 0.045, 1.2, 0.045, "dark");
  for (const z of [2.34, 3.88]) {
    beam(
      new T.Vector3(1.26, 1.9, z),
      new T.Vector3(2.02, 2.47, z),
      0.035,
      "dark",
    );
    beam(
      new T.Vector3(2.78, 1.9, z),
      new T.Vector3(2.02, 2.47, z),
      0.035,
      "dark",
    );
  }
  box(2.02, 2.47, 3.11, 0.055, 0.05, 1.6, "dark");
  for (const x of [1.26, 2.78]) {
    box(x, 1.91, 3.11, 0.04, 0.04, 1.6, "dark");
    box(x, 1.2, 3.11, 0.025, 0.025, 1.6, "dark");
  }
  // A post office for seeds: one planter, a potting bench, and a postbox outside.
  planter(1.55, 0.72, 3.12, 0.43, 1.28);
  box(2.43, 1.1, 3.12, 0.46, 0.04, 1.3, "wood");
  for (const x of [2.24, 2.62])
    for (const z of [2.52, 3.72]) box(x, 0.895, z, 0.035, 0.37, 0.035, "dark");
  for (const z of [2.72, 3.12]) {
    box(2.43, 1.145, z, 0.34, 0.05, 0.34, "dark");
    for (let i = 0; i < (lite ? 0 : 3); i++)
      for (let j = 0; j < 3; j++)
        add(
          new T.ConeGeometry(0.02, 0.07, 4),
          2.33 + i * 0.1,
          1.2,
          z - 0.1 + j * 0.1,
          "grass",
          [0, vary(i * 3 + j, z) * 3, 0],
          false,
        );
  }
  cylinder(2.43, 1.195, 3.5, 0.065, 0.15, "trim");
  beam(new T.Vector3(2.48, 1.17, 3.5), new T.Vector3(2.62, 1.3, 3.5), 0.015, "trim");
  add(new T.TorusGeometry(0.05, 0.009, 4, 12, Math.PI), 2.4, 1.27, 3.5, "trim");
  if (!lite) (["light", "ochre", "terracotta", "light"] as const).forEach((c, k) =>
    add(new T.BoxGeometry(0.07, 0.1, 0.012), 2.28 + k * 0.1, 1.17, 3.72, c, [-0.12, 0, 0]),
  );
  box(3.05, 0.47, 3.95, 0.05, 0.62, 0.05, "dark");
  box(3.05, 0.88, 3.95, 0.26, 0.2, 0.2, "terracotta");
  add(new T.CylinderGeometry(0.1, 0.1, 0.26, 14).rotateZ(Math.PI / 2), 3.05, 0.98, 3.95, "terracotta");
  box(3.05, 0.93, 4.052, 0.13, 0.016, 0.006, "dark", false);
  const roofGlass = new T.PlaneGeometry(0.95, 1.54);
  add(roofGlass, 1.64, 2.185, 3.11, "glass", [-Math.PI / 2, 0, -0.643], false);
  add(
    new T.PlaneGeometry(0.95, 1.54),
    2.4,
    2.185,
    3.11,
    "glass",
    [-Math.PI / 2, 0, 0.643],
    false,
  );
  await checkpoint("planting");
  // Banks, pocket gardens, stone paths, and warm little flowers.
  // Each planter sits wholly on one level, clear of the water and the buildings.
  const trees: [number, number, number][] = [
    [-4.45, 3.25, 1.15],
    [-2.95, 3.5, 0.75],
    [-1.66, 3.5, 1.0],
    [4.4, 1.72, 1.1],
    [4.62, 3.42, 0.83],
    [-1.08, 1.73, 0.9],
    [-3.5, -3.4, 0.83],
    [2.08, -3.53, 0.8],
  ];
  trees.forEach(([x, z, size]) => {
    const g = groundAt(x, z);
    planter(x, g, z, 0.75, 0.72);
    tree(x, g + 0.29, z, size);
  });
  for (const [x, z, w, d] of [
    [0.22, -3.85, 2.4, 0.37],
    [4.7, -2.65, 0.4, 0.45],
    [-5.1, -0.95, 0.42, 0.9],
    [1.2, 1.45, 0.6, 0.7],
  ])
    planter(x, groundAt(x, z), z, w, d);
  // Grass keeps off the canal, the floors and the steps.
  const bare = (x: number, z: number) =>
    Math.hypot(x - ringX, z - ringZ) < 1.6 ||
    (
      [
        [-0.85, 0.87, -0.3, 4.15],
        [-3.05, -0.6, 2.0, 3.25],
        [2.0, 4.7, -2.45, 0.95],
        [2.4, 4.3, 0.8, 1.75],
        [1.1, 2.95, 2.15, 4.05],
        [-4.25, -2.85, 1.45, 2.4],
      ] as const
    ).some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
  for (let i = 0; i < 90; i++) {
    const x = (random() - 0.5) * 10,
      z = (random() - 0.5) * 8;
    if (Math.abs(x) < 1.25 || Math.abs(z) < 0.8 || bare(x, z) || (lite && i % 2)) continue;
    const y = groundAt(x, z) + 0.1;
    add(
      new T.ConeGeometry(0.05, 0.22, 4),
      x,
      y,
      z,
      "grass",
      [0, random() * 4, 0.2],
      false,
    );
    if (i % 3 === 0)
      add(
        new T.IcosahedronGeometry(0.065, 0),
        x,
        y + 0.15,
        z,
        i % 2 ? "flower" : "coral",
        [0, 0, 0],
        false,
      );
  }
  // Small terrace bench and a lamp.
  box(-0.98, 0.92, 3.525, 0.3, 0.07, 0.75, "wood");
  for (const z of [3.25, 3.8]) box(-0.98, 0.68, z, 0.24, 0.48, 0.05, "dark");
  cylinder(4.36, 1.4, 0.75, 0.027, 1.6, "dark");
  cylinder(4.36, 2.21, 0.75, 0.13, 0.19, "flower");

  await checkpoint("mansourah");
  // A tile of its own beside the garden: the Mansourah minaret of Tlemcen.
  // Only its front half still stands, so the gate faces forward and the
  // side walls break off in steps towards the back. Uses vary(), not
  // random(), so the rest of the garden keeps its sequence.
  const tileX = 6.7,
    tileZ = -2.975;
  box(tileX, -0.03, tileZ, 2.2, 0.38, 2.75, "stone");
  box(5.5, 0.13, tileZ + 0.6, 0.3, 0.06, 0.46, "light");
  // Up one side of a pointed horseshoe arch and down the other, from the
  // foot of its jambs at (x, y), springing at y + h with half-width r.
  const horseshoe = (x: number, y: number, r: number, h: number) => {
    const R = r * 1.25,
      o = R - r,
      turn = 0.3,
      top = Math.acos(-o / R),
      jamb = R * Math.cos(turn) - o,
      side: [number, number][] = [];
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI + turn - (i / 8) * (Math.PI + turn - top);
      side.push([o + R * Math.cos(a), h + R * Math.sin(a)]);
    }
    return [
      [-jamb, 0],
      ...side,
      ...side.reverse().map(([u, v]) => [-u, v]),
      [jamb, 0],
    ].map(([u, v]) => new T.Vector2(x + u, y + v));
  };
  const minX = tileX + 0.2,
    minZ = tileZ + 0.05,
    minY = 0.16,
    minH = 4,
    front = minZ + 0.5;
  // The gate's façade, with the balcony's three arches and two windows.
  const facade = new T.Shape([
    new T.Vector2(-0.36, 0),
    ...horseshoe(0, 0, 0.24, 0.95),
    new T.Vector2(0.36, 0),
    new T.Vector2(0.36, minH - 0.1),
    new T.Vector2(0.2, minH),
    new T.Vector2(0.02, minH - 0.06),
    new T.Vector2(-0.18, minH + 0.03),
    new T.Vector2(-0.36, minH - 0.05),
  ]);
  for (const x of [-0.15, 0, 0.15])
    facade.holes.push(new T.Path(horseshoe(x, 1.66, 0.055, 0.18)));
  for (const x of [-0.11, 0.11])
    facade.holes.push(new T.Path(horseshoe(x, 2.42, 0.07, 0.22)));
  add(
    new T.ExtrudeGeometry(facade, { depth: 0.14, bevelEnabled: false }),
    minX,
    minY,
    front - 0.14,
    "sandstone",
  );
  // The side walls, measured back from the façade, end in a ragged edge.
  const ruin: [number, number][][] = [
    [[0.86, 0], [0.86, 0.45], [0.7, 0.62], [0.62, 1.3], [0.68, 1.5], [0.55, 2.1],
      [0.5, 2.8], [0.42, 3.1], [0.4, 3.6], [0.3, minH - 0.05], [0, minH - 0.1]],
    [[0.8, 0], [0.8, 0.7], [0.66, 0.9], [0.66, 1.6], [0.52, 1.9], [0.56, 2.5],
      [0.44, 3.0], [0.38, 3.5], [0.26, minH - 0.08], [0, minH - 0.05]],
  ];
  ruin.forEach((edge, k) => {
    const wall = new T.Shape(
      [[0, 0], ...edge].map(([u, v]) => new T.Vector2(u, v)),
    );
    for (const y of [1.7, 2.7])
      wall.holes.push(new T.Path(horseshoe(0.25, y, 0.06, 0.2)));
    add(
      new T.ExtrudeGeometry(wall, { depth: 0.14, bevelEnabled: false }),
      k ? minX - 0.5 : minX + 0.36,
      minY,
      front,
      "sandstone",
      [0, Math.PI / 2, 0],
    );
  });
  // What is left of the back wall.
  box(minX, minY + 0.14, minZ - 0.43, 0.72, 0.28, 0.14, "sandstone");
  box(minX - 0.25, minY + 0.25, minZ - 0.43, 0.22, 0.5, 0.14, "sandstone");
  // Carved relief on the façade: the frame round the gate, a cornice and
  // the balcony's ledge, the lozenge net of the sebka panel, and the band
  // of green and white tiles near the top.
  const relief = (x: number, y: number, w: number, h: number, d = 0.025) =>
    box(minX + x, minY + y, front + d / 2, w, h, d, "sandstoneDark");
  for (const x of [-0.33, 0.33]) relief(x, 0.71, 0.045, 1.42);
  relief(0, 1.42, 0.7, 0.045);
  relief(0, 1.52, 0.72, 0.06, 0.05);
  relief(0, 1.63, 0.5, 0.04, 0.12);
  for (const x of [-0.29, 0.29]) relief(x, 2.94, 0.04, 1.24);
  for (const y of [2.32, 3.56]) relief(0, y, 0.62, 0.04);
  for (let row = 0; row < (lite ? 0 : 5); row++)
    for (let col = 0; col < 4 + (row % 2); col++)
      add(
        new T.BoxGeometry(0.08, 0.08, 0.02),
        minX - 0.18 - (row % 2) * 0.06 + col * 0.12,
        minY + 2.84 + row * 0.14,
        front + 0.01,
        "sandstoneDark",
        [0, 0, Math.PI / 4],
        false,
      );
  for (let i = 0; i < (lite ? 0 : 9); i++)
    box(minX - 0.32 + i * 0.08, minY + 3.76, front + 0.008, 0.07, 0.09, 0.016,
      i % 2 ? "light" : "dark", false);
  // Mansourah's rammed-earth rampart behind, with a square tower and merlons.
  box(tileX + 0.05, minY + 0.2, tileZ - 1.15, 1.9, 0.4, 0.16, "sandstoneDark");
  box(tileX - 0.8, minY + 0.32, tileZ - 1.1, 0.36, 0.64, 0.36, "sandstoneDark");
  for (let i = 0; i < 8; i++)
    if (i !== 4 && i !== 5)
      box(tileX - 0.6 + i * 0.22, minY + 0.46, tileZ - 1.15, 0.1, 0.12, 0.16,
        "sandstoneDark");
  // Fallen blocks, an old olive tree and a little grass.
  for (const [x, z, s] of [
    [0.75, -0.55, 0.16],
    [-0.25, -0.6, 0.13],
    [0.9, 0.4, 0.12],
    [-0.45, -0.25, 0.1],
  ])
    add(new T.BoxGeometry(s * 1.4, s, s), tileX + x, minY + s / 2, tileZ + z, "sandstone", [
      0,
      vary(x, z) * 3,
      0,
    ]);
  const olive = new T.Vector3(tileX - 0.7, minY, tileZ + 0.6);
  beam(olive, olive.clone().add(new T.Vector3(0.07, 0.6, -0.04)), 0.07);
  beam(
    olive.clone().add(new T.Vector3(0.04, 0.35, 0)),
    olive.clone().add(new T.Vector3(-0.2, 0.7, 0.1)),
    0.035,
  );
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      r = 0.12 + vary(i, 7) * 0.2;
    const g = new T.IcosahedronGeometry(0.17 + vary(i, 8) * 0.08, lite ? 0 : 1);
    g.scale(1, 0.7, 1);
    add(
      g,
      olive.x + Math.cos(a) * r,
      olive.y + 0.72 + vary(i, 9) * 0.22,
      olive.z + Math.sin(a) * r,
      i % 2 ? "leaf" : "leafDark",
      [vary(i, 10), vary(i, 11), 0],
      false,
    );
  }
  for (let i = 0; i < (lite ? 4 : 10); i++)
    add(
      new T.ConeGeometry(0.05, 0.22, 4),
      tileX - 1.0 + vary(i, 12) * 2.0,
      minY + 0.1,
      tileZ - 0.75 + vary(i, 13) * 1.6,
      "grass",
      [0, vary(i, 14) * 4, 0.2],
      false,
    );

  await checkpoint("ai-hub");
  // Two prominent east plots in front of Mansourah:
  // 1) MCQ Scan — AI Operations Hub (glass-and-stone command pavilion + 3D multi-agent DAG)
  // 2) Leastward — Vault Permission Gate (security archway + 3 descending golden Biscuit token seals)
  const siteZ = tileZ + 2.95,
    siteY = 0.22;
  const gateZ = siteZ + 2.95;
  box(tileX, -0.03, siteZ, 2.2, 0.38, 2.75, "stone");
  box(tileX, -0.03, gateZ, 2.2, 0.38, 2.75, "stone");
  // Stone walkways linking Mansourah, MCQ Scan Hub, Leastward Gate, and the main terrace.
  box(tileX - 0.45, 0.13, tileZ + 1.475, 0.56, 0.06, 0.3, "light");
  box(tileX - 0.45, 0.13, siteZ + 1.475, 0.56, 0.06, 0.3, "light");
  box(5.5, 0.13, siteZ + 0.55, 0.34, 0.06, 0.56, "light");
  box(5.5, 0.13, gateZ - 0.4, 0.34, 0.06, 0.52, "light");

  // --- Plot 1: MCQ Scan — AI Operations Hub ---
  box(tileX, 0.25, siteZ, 1.94, 0.18, 2.38, "light");
  box(tileX, 0.355, siteZ, 1.82, 0.04, 2.24, "trim");
  const hubFloor = 0.375;
  const hubTop = 2.42;
  // Four sleek steel corner columns carrying an illuminated glass roof canopy.
  for (const dx of [-0.78, 0.78])
    for (const dz of [-0.94, 0.94])
      box(tileX + dx, (hubFloor + hubTop) / 2, siteZ + dz, 0.11, hubTop - hubFloor, 0.11, "dark");
  // Perimeter roof frame + warm ochre architectural trim + translucent glass roof panes.
  for (const dz of [-0.94, 0.94]) box(tileX, hubTop, siteZ + dz, 1.82, 0.09, 0.11, "dark");
  for (const dx of [-0.78, 0.78]) box(tileX + dx, hubTop, siteZ, 0.11, 0.09, 2.02, "dark");
  box(tileX, hubTop + 0.06, siteZ + 0.96, 1.86, 0.035, 0.05, "ochre");
  box(tileX, hubTop + 0.06, siteZ - 0.96, 1.86, 0.035, 0.05, "ochre");
  for (let i = -2; i <= 2; i++)
    box(tileX, hubTop + 0.01, siteZ + i * 0.38, 1.62, 0.04, 0.045, "dark", false);
  add(new T.PlaneGeometry(1.56, 1.84), tileX, hubTop + 0.04, siteZ, "glass", [-Math.PI / 2, 0, 0], false);
  // Back server & structured-output telemetry wall.
  box(tileX, hubFloor + 0.78, siteZ - 0.92, 1.54, 1.56, 0.12, "stone");
  for (let i = -1; i <= 1; i++) {
    const bx = tileX + i * 0.44;
    box(bx, hubFloor + 0.78, siteZ - 0.84, 0.34, 1.16, 0.06, "dark");
    add(new T.PlaneGeometry(0.26, 0.88), bx, hubFloor + 0.82, siteZ - 0.805, "glass", [0, 0, 0], false);
    if (!lite) {
      box(bx, hubFloor + 1.14, siteZ - 0.798, 0.2, 0.04, 0.01, "ochre", false);
      box(bx - 0.03, hubFloor + 0.96, siteZ - 0.798, 0.14, 0.035, 0.01, "signGreen", false);
      box(bx + 0.02, hubFloor + 0.78, siteZ - 0.798, 0.18, 0.035, 0.01, "light", false);
    }
  }
  // Sculptural 3D Multi-Agent Dependency Graph (5 nodes + branching conduit beams).
  box(tileX, hubFloor + 0.14, siteZ + 0.12, 1.24, 0.28, 1.16, "dark");
  box(tileX, hubFloor + 0.295, siteZ + 0.12, 1.16, 0.035, 1.08, "trim");
  const dagNodes: { pos: T.Vector3; r: number; color: ColorName }[] = [
    { pos: new T.Vector3(tileX - 0.4, hubFloor + 0.78, siteZ + 0.44), r: 0.14, color: "ochre" },
    { pos: new T.Vector3(tileX, hubFloor + 1.22, siteZ + 0.06), r: 0.21, color: "terracotta" },
    { pos: new T.Vector3(tileX - 0.44, hubFloor + 0.96, siteZ - 0.34), r: 0.13, color: "glass" },
    { pos: new T.Vector3(tileX + 0.44, hubFloor + 0.98, siteZ - 0.26), r: 0.14, color: "glass" },
    { pos: new T.Vector3(tileX + 0.38, hubFloor + 0.76, siteZ + 0.46), r: 0.14, color: "signGreen" },
  ];
  for (const n of dagNodes) {
    beam(new T.Vector3(n.pos.x, hubFloor + 0.31, n.pos.z), n.pos, 0.018, "dark", false);
    add(new T.OctahedronGeometry(n.r, 0), n.pos.x, n.pos.y, n.pos.z, n.color, [0, 0.4, 0]);
  }
  // Framing ring around the central orchestrator node.
  add(
    new T.TorusGeometry(0.32, 0.022, 6, 20),
    dagNodes[1].pos.x,
    dagNodes[1].pos.y,
    dagNodes[1].pos.z,
    "ochre",
    [Math.PI / 2, 0, 0],
    false,
  );
  const hubDagEdges: [T.Vector3, T.Vector3][] = [
    [dagNodes[0].pos, dagNodes[1].pos],
    [dagNodes[1].pos, dagNodes[2].pos],
    [dagNodes[1].pos, dagNodes[3].pos],
    [dagNodes[2].pos, dagNodes[4].pos],
    [dagNodes[3].pos, dagNodes[4].pos],
    [dagNodes[0].pos, dagNodes[4].pos],
  ];
  for (const [a, b] of hubDagEdges) beam(a, b, 0.017, "light", false);

  // --- Plot 2: Leastward — Vault Permission Gate ---
  box(tileX, 0.25, gateZ, 1.94, 0.18, 2.38, "light");
  box(tileX, 0.355, gateZ, 1.78, 0.04, 2.2, "trim");
  const gateFloor = 0.375;
  const gatePlaneZ = gateZ - 0.18;
  // Twin stepped architectural gate piers + dark security frame + heavy top lintel.
  for (const side of [-1, 1]) {
    const px = tileX + side * 0.74;
    box(px, gateFloor + 0.96, gatePlaneZ, 0.36, 1.92, 0.44, "stone");
    box(px, gateFloor + 0.96, gatePlaneZ + 0.23, 0.14, 1.88, 0.05, "dark");
    box(px, gateFloor + 0.14, gatePlaneZ, 0.44, 0.28, 0.52, "trim");
  }
  box(tileX, gateFloor + 2.04, gatePlaneZ, 2.04, 0.28, 0.52, "stone");
  box(tileX, gateFloor + 2.22, gatePlaneZ, 1.88, 0.1, 0.44, "dark");
  // Glowing verification ring centered in the open checkpoint doorway.
  add(
    new T.TorusGeometry(0.54, 0.045, 8, 28),
    tileX,
    gateFloor + 1.04,
    gatePlaneZ,
    "glass",
    [0, 0, 0],
    false,
  );
  add(
    new T.TorusGeometry(0.46, 0.018, 6, 24),
    tileX,
    gateFloor + 1.04,
    gatePlaneZ,
    "ochre",
    [0, 0, 0],
    false,
  );
  // Threshold scanner strip across the doorway floor.
  box(tileX, gateFloor + 0.025, gatePlaneZ, 1.12, 0.05, 0.14, "dark");
  box(tileX, gateFloor + 0.055, gatePlaneZ, 1.0, 0.015, 0.05, "signGreen", false);
  // Three prominent descending golden Biscuit Token Seals suspended across the crest
  // (large -> medium -> small: attenuated delegations that can only narrow).
  const crestY = gateFloor + 2.06;
  const crestZ = gatePlaneZ + 0.34;
  box(tileX, crestY, crestZ - 0.05, 1.62, 0.05, 0.05, "dark");
  ([
    [-0.5, 0.23],
    [0.02, 0.165],
    [0.44, 0.115],
  ] as const).forEach(([dx, r]) => {
    const sy = crestY - 0.12 - r;
    beam(new T.Vector3(tileX + dx, crestY, crestZ), new T.Vector3(tileX + dx, sy + r, crestZ), 0.012, "dark", false);
    add(new T.CylinderGeometry(r, r, 0.055, 16), tileX + dx, sy, crestZ, "ochre", [Math.PI / 2, 0, 0]);
    add(
      new T.CylinderGeometry(r * 0.46, r * 0.46, 0.065, 12),
      tileX + dx,
      sy,
      crestZ + 0.004,
      "terracotta",
      [Math.PI / 2, 0, 0],
      false,
    );
  });
  // Front local-Datalog verifier pedestal beside the checkpoint walkway.
  const pedX = tileX - 0.56,
    pedZ = gateZ + 0.72;
  box(pedX, gateFloor + 0.34, pedZ, 0.24, 0.68, 0.24, "trim");
  add(new T.BoxGeometry(0.32, 0.04, 0.24), pedX, gateFloor + 0.71, pedZ, "dark", [0.48, 0, 0]);
  add(
    new T.CylinderGeometry(0.08, 0.08, 0.024, 14),
    pedX,
    gateFloor + 0.735,
    pedZ + 0.015,
    "signGreen",
    [0.48, 0, 0],
    false,
  );
  // Compact stone bollard & planter balancing the opposite corner.
  box(tileX + 0.56, gateFloor + 0.24, gateZ + 0.72, 0.36, 0.48, 0.36, "stone");
  add(new T.IcosahedronGeometry(0.22, lite ? 0 : 1).scale(1, 1.15, 1), tileX + 0.56, gateFloor + 0.66, gateZ + 0.72, "leaf", [0, 0.5, 0], false);

  await checkpoint("game-terrace");
  buildProjectTerraces({ box, add });

  await checkpoint("floating-island");
  // Watertight sculpted floating-island underside (~260 triangles, 0 extra draw calls):
  // every rock crag is a single closed manifold solid whose consecutive strata share
  // identical seam vertices, with a solid top cap tucked into the stone terrace slab
  // and a closed bottom apex — zero cracks or empty polygons from any 360° angle.
  function rockCluster(
    cx: number,
    cz: number,
    yTop: number,
    tiers: readonly { rx: number; rz: number; y: number; color: ColorName }[],
    yTip: number,
    tipColor: ColorName,
    sides: number,
    seedKey: number,
    topColor: ColorName,
    squareness = 1,
  ) {
    const shaped = (v: number, p: number) => Math.sign(v) * Math.pow(Math.abs(v), p);
    const makeRing = (rx: number, rz: number, y: number, tierIdx: number, p: number) => {
      const pts: [number, number, number][] = [];
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2 + 0.18;
        const jitter = tierIdx === 0 ? 0.94 + vary(i + seedKey * 17, 1) * 0.08 : 0.84 + vary(i + seedKey * 19, tierIdx + 2) * 0.28;
        const jy = tierIdx === 0 ? 0 : (vary(i + seedKey * 29, tierIdx + 7) - 0.5) * 0.22;
        pts.push([
          cx + shaped(Math.cos(a), p) * rx * jitter,
          y + jy,
          cz + shaped(Math.sin(a), p) * rz * jitter,
        ]);
      }
      return pts;
    };
    const emitBand = (positions: number[], color: ColorName) => {
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
      geo.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array((positions.length / 3) * 2), 2));
      geo.computeVertexNormals();
      add(geo, 0, 0, 0, color, [0, 0, 0], true);
    };
    const pushTri = (arr: number[], a: [number, number, number], b: [number, number, number], c: [number, number, number]) => {
      arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    };

    // Build shared rings from top slab underside down to lower keel.
    const rings: [number, number, number][][] = [];
    rings.push(makeRing(tiers[0].rx, tiers[0].rz, yTop, 0, squareness));
    for (let t = 0; t < tiers.length; t++) {
      const frac = (t + 1) / (tiers.length + 1);
      const p = lerp(squareness, 1, frac);
      const nextRx = t + 1 < tiers.length ? tiers[t + 1].rx : tiers[t].rx * 0.45;
      const nextRz = t + 1 < tiers.length ? tiers[t + 1].rz : tiers[t].rz * 0.45;
      rings.push(makeRing(nextRx, nextRz, tiers[t].y, t + 1, p));
    }

    // Solid top closure cap (CCW from +Y) so nothing can ever look into a hollow top.
    const topPos: number[] = [];
    const topCenter: [number, number, number] = [cx, yTop, cz];
    for (let i = 0; i < sides; i++) {
      const n = (i + 1) % sides;
      pushTri(topPos, topCenter, rings[0][n], rings[0][i]);
    }
    emitBand(topPos, topColor);

    // Side bands sharing exact seam vertices between rings[t] and rings[t + 1].
    for (let t = 0; t < tiers.length; t++) {
      const bandPos: number[] = [];
      const upper = rings[t], lower = rings[t + 1];
      for (let i = 0; i < sides; i++) {
        const n = (i + 1) % sides;
        pushTri(bandPos, upper[i], upper[n], lower[i]);
        pushTri(bandPos, upper[n], lower[n], lower[i]);
      }
      emitBand(bandPos, tiers[t].color);
    }

    // Solid bottom cone closing the final ring to one shared keel apex.
    const tipPos: number[] = [];
    const lastRing = rings[rings.length - 1];
    const tip: [number, number, number] = [cx + (vary(seedKey, 11) - 0.5) * 0.35, yTip, cz + (vary(seedKey, 13) - 0.5) * 0.35];
    for (let i = 0; i < sides; i++) {
      const n = (i + 1) % sides;
      pushTri(tipPos, lastRing[i], lastRing[n], tip);
    }
    emitBand(tipPos, tipColor);
  }

  // Main island rock hull hugging the full rectangular terrace slab (x: -5.4..+8.0, z: -4.35..+4.35).
  rockCluster(
    1.25,
    0.0,
    -0.18,
    [
      { rx: 6.45, rz: 4.15, y: -1.35, color: "stone" },
      { rx: 5.05, rz: 3.25, y: -2.75, color: "sandstone" },
      { rx: 3.15, rz: 2.05, y: -3.95, color: "trim" },
    ],
    -5.15,
    "sandstoneDark",
    12,
    1,
    "stone",
    0.45,
  );
  for (const [i, plot] of Object.values(gamePlots).entries()) {
    const radius = plot === gamePlots.mcpfs ? 0.88 : 1.49;
    rockCluster(plot.x, plot.z, -0.15,
      [{ rx: radius, rz: radius, y: -0.88, color: "trim" },
       { rx: radius * 0.72, rz: radius * 0.8, y: -1.5, color: "iron" }],
      -2.35, "iron", 9, 23 + i, "stone", 0.65);
  }
  // West crag spur beneath the Energy Observatory.
  rockCluster(
    -3.55,
    0.2,
    -0.18,
    [
      { rx: 2.15, rz: 2.55, y: -1.55, color: "sandstone" },
    ],
    -3.2,
    "sandstoneDark",
    8,
    5,
    "stone",
    0.65,
  );
  // East crag spur beneath the MCQ Scan AI Hub & Leastward Permission Gate.
  rockCluster(
    6.45,
    0.45,
    -0.18,
    [
      { rx: 1.55, rz: 3.55, y: -1.55, color: "sandstone" },
    ],
    -3.1,
    "sandstoneDark",
    8,
    7,
    "stone",
    0.65,
  );
  // Front canal cliff brow beneath the spillover waterfall & Postbox Terrace.
  rockCluster(
    1.55,
    2.85,
    -0.18,
    [
      { rx: 2.45, rz: 1.45, y: -1.45, color: "stone" },
    ],
    -2.75,
    "sandstone",
    8,
    9,
    "stone",
    0.7,
  );
  // Hanging cliff-rim moss/foliage ledges (merged into foliage batches so they sway).
  for (const [x, y, z, s] of [
    [-5.15, -0.34, 2.4, 0.36],
    [-4.2, -0.42, 4.15, 0.32],
    [-2.0, -0.38, 4.25, 0.34],
    [1.35, -0.36, 4.22, 0.3],
    [4.4, -0.4, 4.1, 0.35],
    [7.45, -0.35, 3.4, 0.32],
    [7.55, -0.38, -0.8, 0.34],
    [7.35, -0.34, -3.5, 0.3],
    [-4.9, -0.38, -3.4, 0.35],
    [-1.4, -0.42, -4.2, 0.34],
  ]) {
    add(
      new T.IcosahedronGeometry(s, 0).scale(1.15, 0.65, 1.15),
      x,
      y,
      z,
      (x + z) % 2 > 0 ? "leaf" : "leafDark",
      [0, x, 0],
      false,
    );
  }

  await checkpoint("geometry-batches");
  const solidMeshes: T.Mesh[] = [];
  const materials: {
    material: T.MeshStandardMaterial;
    flora: boolean;
    glass: boolean;
    key: ColorName;
  }[] = [];
  for (const [color, geometries] of batches) {
    const material = new T.MeshStandardMaterial({
      color: colors[color],
      emissive: color === "lamp" ? 0xffae41 : color === "mars" ? 0x471501 : 0x000000,
      roughness: 0.86,
      metalness: 0,
      transparent: true,
      opacity: 0,
      side: color === "glass" ? T.DoubleSide : T.FrontSide,
    });
    const flora = foliageKeys.includes(color);
    if (flora)
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = timeUniform;
        shader.uniforms.uLife = lifeUniform;
        shader.vertexShader =
          "uniform float uTime; uniform float uLife;\n" + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\ntransformed.x += sin(position.y*2.1 + position.z + uTime*.85)*.022*uLife; transformed.z += cos(position.x*1.6 + uTime*.7)*.018*uLife;",
        );
      };
    await checkpoint(`merge-${color}`);
    const geometry = mergeGeometries(geometries)!;
    geometries.forEach((g) => g.dispose());
    const mesh = new T.Mesh(geometry, material);
    mesh.castShadow = color !== "glass";
    mesh.receiveShadow = true;
    world.add(mesh);
    if (color !== "glass") solidMeshes.push(mesh);
    materials.push({ material, flora, glass: color === "glass", key: color });
  }
  const lineMaterial = new T.LineBasicMaterial({
    color: 0x777b7d,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  const outlines = new T.LineSegments(
    mergeGeometries(edgeParts)!,
    lineMaterial,
  );
  edgeParts.forEach((g) => g.dispose());
  world.add(outlines);
  const ghostMaterial = lineMaterial.clone();
  ghostMaterial.opacity = 0.06;
  const ghost = new T.LineSegments(outlines.geometry, ghostMaterial);
  ghost.position.set(0.019, 0.008, -0.013);
  world.add(ghost);
  // Dashed measured construction axes stay on the same sheet as the scene (single batched draw call).
  const guideMaterial = new T.LineDashedMaterial({
    color: 0x698bb5,
    transparent: true,
    opacity: 0,
    dashSize: 0.16,
    gapSize: 0.12,
    depthWrite: false,
  });
  const guidePoints: T.Vector3[] = [];
  for (let i = -6; i <= 6; i++) {
    guidePoints.push(
      new T.Vector3(-6, 0.04, i), new T.Vector3(6, 0.04, i),
      new T.Vector3(i, 0.04, -5), new T.Vector3(i, 0.04, 5),
    );
  }
  for (const [x, z] of [
    [-1.55, -3.35],
    [1.55, -3.35],
    [-1.55, -0.25],
    [1.55, -0.25],
  ]) {
    guidePoints.push(new T.Vector3(x, 0, z), new T.Vector3(x, 7.6, z));
  }
  const guides = new T.LineSegments(
    new T.BufferGeometry().setFromPoints(guidePoints),
    guideMaterial,
  );
  guides.computeLineDistances();
  guides.visible = false;
  world.add(guides);
  const timeUniform = { value: 0 },
    lifeUniform = { value: 0 };
  const waterMaterial = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: timeUniform, uOpacity: { value: 0 } },
    vertexShader:
      "varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform float uTime;uniform float uOpacity;varying vec2 vUv;void main(){float w=sin(vUv.y*92.-uTime*1.6+sin(vUv.x*24.)*1.4);float line=smoothstep(.9,1.,w);vec3 c=mix(vec3(.29,.56,.58),vec3(.70,.84,.77),vUv.x*.45+line*.4);gl_FragColor=vec4(c,uOpacity*.88);}`,
  });
  const waterGeos: T.BufferGeometry[] = [];
  function water(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    vertical = false,
  ) {
    const g = new T.PlaneGeometry(w, d);
    if (!vertical) g.rotateX(-Math.PI / 2);
    g.translate(x, y, z);
    waterGeos.push(g.index ? g.toNonIndexed() : g);
    if (g.index) g.dispose();
  }
  water(0.01, 0.495, 2.15, 1.25, 4.3);
  water(-1.7075, 0.495, 2.61, 2.185, 0.8);
  // The rill on the atelier terrace.
  water(0.01, 3.213, -1.09, 0.34, 1.32);
  const basinGeo = new T.CircleGeometry(0.17, 16).rotateX(-Math.PI / 2).translate(0.01, 3.34, -1.95);
  waterGeos.push(basinGeo.toNonIndexed());
  basinGeo.dispose();
  // A broad, front-facing cascade falls from the atelier terrace into the
  // head of the canal; its centre line is the canal's.
  const waterfallLip = new T.Mesh(
    new T.BoxGeometry(1.18, 0.3, 0.78),
    new T.MeshStandardMaterial({
      color: colors.light,
      transparent: true,
      opacity: 0,
    }),
  );
  waterfallLip.position.set(0.01, 3.06, -0.04);
  world.add(waterfallLip);
  water(0.01, 3.216, -0.04, 0.96, 0.8);
  const waterSurface = new T.Mesh(mergeGeometries(waterGeos)!, waterMaterial);
  waterGeos.forEach((g) => g.dispose());
  world.add(waterSurface);
  const waterfallOpacity = { value: 0 };
  const waterfallMaterial = new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    uniforms: { uTime: timeUniform, uOpacity: waterfallOpacity },
    vertexShader: `uniform float uTime;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;p.z+=sin(uv.y*13.+uTime*3.+uv.x*9.)*.014;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uTime;uniform float uOpacity;varying vec2 vUv;void main(){float streams=sin(vUv.x*58.+sin(vUv.y*8.+uTime*2.)*.7);float drops=sin(vUv.y*39.+uTime*5.8+sin(vUv.x*16.)*3.);float streak=smoothstep(.20,1.,streams)*.45+smoothstep(.65,1.,drops)*.22;vec3 water=mix(vec3(.27,.59,.63),vec3(.91,.98,.93),streak+pow(1.-vUv.y,7.)*.5);float edge=smoothstep(0.,.08,vUv.x)*smoothstep(0.,.08,1.-vUv.x);gl_FragColor=vec4(water,uOpacity*edge*.92);}`,
  });
  const waterfall = new T.Mesh(
    new T.PlaneGeometry(1.03, 2.72, 12, 36),
    waterfallMaterial,
  );
  waterfall.position.set(0.01, 1.855, 0.37);
  world.add(waterfall);
  // Cliffside spillover: the front canal spills cleanly off the floating island edge.
  const cliffFall = new T.Mesh(
    new T.PlaneGeometry(0.92, 2.95, 8, 24),
    waterfallMaterial,
  );
  cliffFall.position.set(0.01, -0.97, 4.36);
  world.add(cliffFall);
  const rippleMaterial = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: timeUniform, uOpacity: waterfallOpacity },
    vertexShader:
      "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform float uTime;uniform float uOpacity;varying vec2 vUv;void main(){float r=length((vUv-.5)*vec2(1.,1.35));float rings=smoothstep(.77,1.,sin(r*58.-uTime*3.));float fade=(1.-smoothstep(.23,.49,r));gl_FragColor=vec4(.86,.97,.92,(rings*.6+.12)*fade*uOpacity);}`,
  });
  const ripples = new T.Mesh(new T.PlaneGeometry(1.22, 1.1), rippleMaterial);
  ripples.rotation.x = -Math.PI / 2;
  ripples.position.set(0.01, 0.505, 0.85);
  world.add(ripples);
  const sprayGeometry = new T.BufferGeometry();
  const sprayPositions = [];
  for (let i = 0; i < 44; i++)
    sprayPositions.push((random() - 0.5) * 0.95, random(), random());
  sprayGeometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(sprayPositions, 3),
  );
  const sprayMaterial = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: timeUniform, uOpacity: waterfallOpacity },
    vertexShader: `uniform float uTime;void main(){float t=fract(position.y+uTime*.5);vec3 p=vec3(.01+position.x*(1.+t*.25),.55+sin(t*3.14159)*.32,.39+position.z*.52+t*.25);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=2.4;}`,
    fragmentShader:
      "uniform float uOpacity;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(.9,.99,.95,(1.-d*2.)*uOpacity*.8);}",
  });
  world.add(new T.Points(sprayGeometry, sprayMaterial));
  await checkpoint("drones");
  // Three quiet survey drones. Shared geometry keeps the flight detail inexpensive.
  const droneBodyGeometries: T.BufferGeometry[] = [],
    droneTrimGeometries: T.BufferGeometry[] = [],
    droneRotorGeometries: T.BufferGeometry[] = [];
  function dronePart(
    g: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    batch: T.BufferGeometry[],
  ) {
    g.translate(x, y, z);
    batch.push(g.index ? g.toNonIndexed() : g);
    if (g.index) g.dispose();
  }
  dronePart(
    new T.SphereGeometry(0.21, 12, 7).scale(1, 0.42, 1.2),
    0,
    0,
    0,
    droneBodyGeometries,
  );
  dronePart(
    new T.BoxGeometry(0.12, 0.045, 0.13),
    0,
    0.065,
    0.04,
    droneTrimGeometries,
  );
  dronePart(
    new T.SphereGeometry(0.055, 8, 6),
    0,
    -0.02,
    0.22,
    droneTrimGeometries,
  );
  for (const x of [-0.31, 0.31])
    for (const z of [-0.29, 0.29]) {
      const arm = new T.BoxGeometry(0.4, 0.025, 0.035);
      arm.rotateY(-Math.atan2(z, x));
      dronePart(arm, x * 0.5, 0, z * 0.5, droneTrimGeometries);
      const cage = new T.TorusGeometry(0.15, 0.016, 5, 20);
      cage.rotateX(Math.PI / 2);
      dronePart(cage, x, 0.016, z, droneBodyGeometries);
      dronePart(
        new T.CylinderGeometry(0.028, 0.028, 0.065, 7),
        x,
        0.025,
        z,
        droneTrimGeometries,
      );
      dronePart(
        new T.CircleGeometry(0.125, 16).rotateX(-Math.PI / 2),
        x,
        0.051,
        z,
        droneRotorGeometries,
      );
    }
  const bodyGeo = mergeGeometries(droneBodyGeometries)!,
    trimGeo = mergeGeometries(droneTrimGeometries)!,
    rotorGeo = mergeGeometries(droneRotorGeometries)!;
  [
    ...droneBodyGeometries,
    ...droneTrimGeometries,
    ...droneRotorGeometries,
  ].forEach((g) => g.dispose());
  // Moonlight is weak, so the shell carries a faint cool emissive after dusk.
  const droneBodyMaterial = new T.MeshStandardMaterial({
    color: 0xf2e9d3,
    emissive: 0x9fb4d8,
    emissiveIntensity: 0,
    roughness: 0.7,
    transparent: true,
    opacity: 0,
  });
  const droneTrimMaterial = new T.MeshStandardMaterial({
    color: 0x496c67,
    emissive: 0x6f8fa8,
    emissiveIntensity: 0,
    roughness: 0.55,
    transparent: true,
    opacity: 0,
  });
  const rotorMaterial = new T.MeshBasicMaterial({
    color: 0x778778,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const droneLineMaterial = new T.LineBasicMaterial({
    color: 0x5983ad,
    transparent: true,
    opacity: 0,
  });
  const droneEdges = new T.EdgesGeometry(bodyGeo, 28);
  // Navigation lights, so the drones still read against the night sky: red
  // port, green starboard, and two white strobes at the tail.
  const navGeometry = new T.BufferGeometry();
  navGeometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [-0.42, 0.03, 0.39, 0.42, 0.03, 0.39, -0.42, 0.03, -0.39, 0.42, 0.03, -0.39],
      3,
    ),
  );
  navGeometry.setAttribute(
    "aColor",
    new T.Float32BufferAttribute([1, 0.25, 0.2, 0.3, 1, 0.45, 1, 1, 1, 1, 1, 1], 3),
  );
  navGeometry.setAttribute("aBlink", new T.Float32BufferAttribute([0, 0, 1, 1], 1));
  const navOpacity = { value: 0 };
  const navMaterial = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { uTime: timeUniform, uOpacity: navOpacity, uScale: { value: renderer.getPixelRatio() } },
    // Each drone strobes on its own beat, keyed off where it is.
    vertexShader: `uniform float uTime;uniform float uScale;attribute vec3 aColor;attribute float aBlink;varying vec3 vColor;varying float vOn;void main(){vColor=aColor;float k=fract(uTime*.8+modelMatrix[3][0]*.31);vOn=aBlink>.5?step(.86,k):.75+.25*sin(uTime*2.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=(aBlink>.5?13.:11.)*uScale;}`,
    fragmentShader:
      "uniform float uOpacity;varying vec3 vColor;varying float vOn;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;float a=pow(1.-d*2.,1.6);gl_FragColor=vec4(mix(vColor,vec3(1.),smoothstep(.22,0.,d)*.7),a*vOn*uOpacity);}",
  });
  const drones: T.Group[] = [];
  for (let i = 0; i < (lite ? 1 : 3); i++) {
    const drone = new T.Group();
    drone.add(
      new T.Mesh(bodyGeo, droneBodyMaterial),
      new T.Mesh(trimGeo, droneTrimMaterial),
      new T.Mesh(rotorGeo, rotorMaterial),
      new T.LineSegments(droneEdges, droneLineMaterial),
      new T.Points(navGeometry, navMaterial),
    );
    world.add(drone);
    drones.push(drone);
  }
  await checkpoint("room-details");
  /* The rooms' moving parts. They fade in with the build. */
  // Whisperbook: rings of sound spread over the table while the widget reads.
  const ringGeometry = new T.TorusGeometry(1, 0.045, 3, 48);
  const ringMaterials = [0, 1, 2].map(
    () =>
      new T.MeshBasicMaterial({
        color: 0xfff0c4,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
  );
  const soundRings = ringMaterials.map((m) => {
    const ring = new T.Mesh(ringGeometry, m);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(3.25, 1.418, -0.02);
    ring.visible = false;
    world.add(ring);
    return ring;
  });
  // Whisperbook's warm lamp shares the scene's single dynamic focusLight to keep PBR light count low.
  // Wattch: the dial's needle follows the page's own render cost.
  const needleMaterial = new T.MeshStandardMaterial({
    color: 0x2f3b38,
    roughness: 0.6,
    transparent: true,
    opacity: 0,
  });
  const dial = new T.Group();
  dial.position.copy(dialCenter);
  dial.rotation.y = 0.75;
  world.add(dial);
  const needle = new T.Group();
  needle.position.z = 0.024;
  needle.add(
    new T.Mesh(
      new T.BoxGeometry(0.014, 0.15, 0.008).translate(0, 0.065, 0),
      needleMaterial,
    ),
  );
  dial.add(
    needle,
    new T.Mesh(
      new T.CylinderGeometry(0.022, 0.022, 0.02, 10)
        .rotateX(Math.PI / 2)
        .translate(0, 0, 0.025),
      needleMaterial,
    ),
  );
  let needleAngle = -Math.PI / 2;
  // ...and the drum recorder writes the same cost on paper as the drum turns.
  // The paper keeps most of a turn, so the last half-minute can be read back.
  // Drawn at 1024 × 256; phones keep it at half that, as it is redrawn and
  // uploaded every few hundred milliseconds.
  const paperScale = lite ? 0.5 : 1;
  const paperCanvas = document.createElement("canvas");
  paperCanvas.width = 1024 * paperScale;
  paperCanvas.height = 256 * paperScale;
  const paperContext = paperCanvas.getContext("2d")!;
  const paperTexture = new T.CanvasTexture(paperCanvas);
  paperTexture.colorSpace = T.SRGBColorSpace;
  paperTexture.anisotropy = 4;
  const paperMaterial = new T.MeshStandardMaterial({
    map: paperTexture,
    roughness: 0.9,
    transparent: true,
    opacity: 0,
  });
  const drum = new T.Group();
  drum.position.set(ringX, drumY, ringZ);
  world.add(drum);
  drum.add(
    new T.Mesh(
      new T.CylinderGeometry(drumRadius, drumRadius, paperHeight, 40, 1, true),
      paperMaterial,
    ),
    // The clip that holds the paper, so the drum reads as turning before any ink.
    new T.Mesh(
      new T.BoxGeometry(0.02, paperHeight, 0.012).translate(0, 0, drumRadius + 0.004),
      needleMaterial,
    ),
  );
  const pen = new T.Group();
  pen.position.copy(pivot);
  pen.rotation.y = penAngle - Math.PI / 2;
  pen.add(
    new T.Mesh(
      new T.BoxGeometry(penLength, 0.014, 0.014).translate(-penLength / 2, 0, 0),
      needleMaterial,
    ),
    new T.Mesh(
      new T.BoxGeometry(0.022, 0.045, 0.022).translate(-penLength + 0.011, 0, 0),
      needleMaterial,
    ),
  );
  world.add(pen);
  // Drum angle at each sample, and the pen's height above the drum's centre.
  const paperSamples: { angle: number; level: number }[] = [];
  let drumAngle = 0,
    penLevel = -0.2;
  function drawPaper() {
    const c = paperContext,
      w = 1024,
      h = 256;
    c.setTransform(paperScale, 0, 0, paperScale, 0, 0);
    c.fillStyle = "#f6efdf";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(206, 130, 101, 0.35)";
    c.lineWidth = 4;
    c.beginPath();
    for (let x = 0; x < w; x += 64) c.moveTo(x, 0), c.lineTo(x, h);
    for (let y = 32; y < h; y += 32) c.moveTo(0, y), c.lineTo(w, y);
    c.stroke();
    // The pen touches the paper at u = (penAngle - drumAngle) / 2π, so the line
    // wraps past the clip at u = 0.
    // Thick enough to read at garden scale, where the drum is a few dozen pixels.
    c.strokeStyle = "#2f3b38";
    c.lineWidth = 14;
    c.lineJoin = "round";
    c.beginPath();
    let lastX = 0,
      lastY = 0;
    paperSamples.forEach((s, i) => {
      const u = (penAngle - s.angle) / (Math.PI * 2);
      const x = (u - Math.floor(u)) * w,
        y = h / 2 - (s.level / paperHeight) * h;
      if (i === 0) c.moveTo(x, y);
      else if (x < lastX) {
        c.lineTo(x + w, y);
        c.moveTo(lastX - w, lastY);
        c.lineTo(x, y);
      } else c.lineTo(x, y);
      lastX = x;
      lastY = y;
    });
    c.stroke();
    paperTexture.needsUpdate = true;
  }
  drawPaper();
  // ...and the register under the dial totals the visit's carbon on digit
  // wheels, grams to two decimals. One canvas holds the wheels' face (the top
  // two thirds) and the unit plate (the bottom left), each on its own plane.
  const tallyCanvas = document.createElement("canvas");
  tallyCanvas.width = 512;
  tallyCanvas.height = 192;
  const tallyContext = tallyCanvas.getContext("2d")!;
  const tallyTexture = new T.CanvasTexture(tallyCanvas);
  tallyTexture.colorSpace = T.SRGBColorSpace;
  tallyTexture.anisotropy = 4;
  const tallyMaterial = new T.MeshStandardMaterial({
    map: tallyTexture,
    roughness: 0.7,
    transparent: true,
    opacity: 0,
  });
  // A w × h plane that shows the canvas from (u0, v0) to (u1, v1).
  function facePlane(w: number, h: number, u0: number, v0: number, u1: number, v1: number) {
    const g = new T.PlaneGeometry(w, h);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, lerp(u0, u1, uv.getX(i)), lerp(v0, v1, uv.getY(i)));
    return g;
  }
  const register = new T.Group();
  register.position.set(dialCenter.x, tallyY, dialCenter.z);
  register.rotation.y = 0.75;
  register.add(
    new T.Mesh(facePlane(0.48, 0.12, 0, 1 / 3, 1, 1).translate(0, 0, 0.0365), tallyMaterial),
    new T.Mesh(
      facePlane(0.2, 0.04, 0, 0, 320 / 512, 1 / 3).translate(0, -0.1, 0.0365),
      tallyMaterial,
    ),
  );
  world.add(register);
  // The figure the wheels are turning toward, the figure they show, and the
  // figure last drawn on the canvas (undefined before the first drawing).
  let tallyGoal: number | null = null,
    tallyShown: number | null = null,
    tallyDrawn: number | null | undefined;
  const tallyStale = () =>
    tallyDrawn === undefined ||
    (tallyShown === null) !== (tallyDrawn === null) ||
    (tallyShown !== null && Math.abs(tallyShown - tallyDrawn!) >= 0.0005);
  function drawTally() {
    const c = tallyContext;
    c.fillStyle = "#e3dccb";
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = "#f1e9d7";
    c.fillRect(0, 128, 320, 64);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#2f3b38";
    c.font = '600 40px "Helvetica Neue", Arial, sans-serif';
    c.fillText("g CO₂e", 160, 162);
    // A dot between the grams and the hundredths.
    c.beginPath();
    c.arc(303, 108, 9, 0, Math.PI * 2);
    c.fill();
    c.font = 'bold 96px "Helvetica Neue", Arial, sans-serif';
    // In hundredths of a gram: 000.00 to 999.99. Wheel k = 0 is the last one.
    // It turns with the figure; each wheel to its left turns only while the
    // one to its right rolls from 9 to 0, like an odometer.
    const value =
      tallyShown === null ? null : Math.min(Math.max(tallyShown, 0), 999.99) * 100;
    let carry = 0;
    for (let k = 0; k < 5; k++) {
      const i = 4 - k;
      const x = 18 + i * 94 + (i >= 3 ? 16 : 0),
        y = 10,
        w = 84,
        h = 108;
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      // Red wheels for the decimals, as on an electricity meter.
      c.fillStyle = k < 2 ? "#7e3326" : "#2f3b38";
      c.fillRect(x, y, w, h);
      c.fillStyle = "#fbf6ea";
      if (value === null) c.fillText("–", x + w / 2, y + h / 2 + 4);
      else {
        const turn = k === 0 ? value % 10 : (Math.floor(value / 10 ** k) % 10) + carry;
        carry = Math.max(0, turn - 9);
        const at = Math.floor(turn);
        for (let j = at - 1; j <= at + 2; j++)
          c.fillText(String(((j % 10) + 10) % 10), x + w / 2, y + h / 2 + 4 + (j - turn) * h * 0.95);
      }
      // Shade the window's top and bottom so the wheel reads as round.
      const shade = c.createLinearGradient(0, y, 0, y + h);
      shade.addColorStop(0, "rgba(0, 0, 0, 0.4)");
      shade.addColorStop(0.2, "rgba(0, 0, 0, 0)");
      shade.addColorStop(0.8, "rgba(0, 0, 0, 0)");
      shade.addColorStop(1, "rgba(0, 0, 0, 0.4)");
      c.fillStyle = shade;
      c.fillRect(x, y, w, h);
      c.restore();
    }
    tallyDrawn = tallyShown;
    tallyTexture.needsUpdate = true;
  }
  drawTally();
  // The path: one shared outline that moves to the highlighted level.
  const highlight = new T.Group();
  highlight.visible = false;
  world.add(highlight);
  const highlightLineMaterial = new T.LineBasicMaterial({
    color: 0x3b6b3a,
    transparent: true,
    opacity: 0,
    depthTest: false,
  });
  const highlightGlowMaterial = new T.MeshBasicMaterial({
    color: 0x3b6b3a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const levelBox = new T.Group();
  levelBox.add(
    new T.LineSegments(
      new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)),
      highlightLineMaterial,
    ),
    new T.Mesh(new T.BoxGeometry(1, 1, 1), highlightGlowMaterial),
  );
  const ringBox = new T.Group();
  ringBox.add(
    new T.LineSegments(
      new T.EdgesGeometry(new T.CylinderGeometry(1, 1, 1, 48), 30),
      highlightLineMaterial,
    ),
    new T.Mesh(new T.CylinderGeometry(1, 1, 1, 48), highlightGlowMaterial),
  );
  highlight.add(levelBox, ringBox);
  highlight.traverse((o) => (o.renderOrder = 3));
  const pathLevels: [number, number, number, number, number, number][] = [
    [0, 1.66, -1.75, 2.75, 2.4, 2.75],
    [0.08, 4.05, -1.86, 3.0, 1.95, 3.0],
    [ringX, 1.6, ringZ, 2.9, 2.0, 2.9],
    [0.08, 5.85, -1.9, 2.95, 1.5, 2.85],
  ];
  function placeHighlight(step: number) {
    const [x, y, z, w, h, d] = pathLevels[step];
    highlight.position.set(x, y, z);
    levelBox.visible = step !== 2;
    ringBox.visible = step === 2;
    (step === 2 ? ringBox : levelBox).scale.set(
      step === 2 ? w / 2 : w,
      h,
      step === 2 ? d / 2 : d,
    );
  }
  const stageInk = {
    light: [0x7c8085, 0x2a5c9a, 0x8a6f4e, 0x3b6b3a],
    dark: [0x8eaac2, 0x8cc8f2, 0xd8c6a6, 0xa6d79b],
  };
  let pathStep: number | null = null,
    pathGlow = 0;
  // Contact: the postbox flag rises while a note is written; a letter drops in on send.
  const flagMaterial = new T.MeshStandardMaterial({
    color: 0xd9694f,
    roughness: 0.6,
    transparent: true,
    opacity: 0,
  });
  const flag = new T.Group();
  flag.position.set(3.185, 0.9, 3.9);
  flag.add(
    new T.Mesh(
      new T.BoxGeometry(0.012, 0.2, 0.012).translate(0, 0.1, 0),
      needleMaterial,
    ),
    new T.Mesh(
      new T.BoxGeometry(0.008, 0.06, 0.085).translate(0, 0.17, 0.042),
      flagMaterial,
    ),
  );
  world.add(flag);
  const letterMaterial = new T.MeshStandardMaterial({
    color: 0xfaf6ec,
    roughness: 0.8,
    transparent: true,
    opacity: 0,
  });
  const letter = new T.Mesh(new T.BoxGeometry(0.11, 0.075, 0.006), letterMaterial);
  letter.visible = false;
  world.add(letter);
  let postbox: "idle" | "writing" | "sent" = "idle",
    flagLift = 0,
    letterTime = -1;
  let narrating = false,
    narration = 0,
    // Inside Whisperbook: the step on show (0 book … 3 audio), and the lamp
    // over the reading table that is lit through it.
    explaining: number | null = null,
    lamp = 0,
    ringTime = 0,
    built = 0;
  const approach = (value: number, goal: number, step: number) =>
    value < goal ? Math.min(goal, value + step) : Math.max(goal, value - step);
  function roomsSettling() {
    return (
      narration !== (voiced() ? 1 : 0) ||
      lamp !== (lampOn() ? 1 : 0) ||
      pathGlow !== (pathStep === null ? 0 : 1) ||
      flagLift !== (postbox === "idle" ? 0 : 1) ||
      letterTime >= 0 ||
      hoverGlow !== (hoverSpot ? 1 : 0)
      // The register's turning wheels are not a reason to keep drawing: they
      // snap to the figure when the garden is still (updateRooms) and roll
      // only in frames drawn anyway.
    );
  }
  // The rings sound out while narrating, and from the voices step on; the
  // lamp is lit with them, and through the whole of Inside Whisperbook.
  const voiced = () => narrating || (explaining ?? -1) >= 2;
  const lampOn = () => voiced() || explaining !== null;
  function updateRooms(dt: number, solid: number, drawn: number, blue: number) {
    built = solid;
    // Held (ambient off) stops the drum, pen, needle and rings like a pause.
    const still = paused || reduced || !ambient;
    narration = approach(narration, voiced() ? 1 : 0, reduced ? 1 : dt / 0.3);
    lamp = approach(lamp, lampOn() ? 1 : 0, reduced ? 1 : dt / 0.3);
    if (narration > 0.001) {
      if (!still) ringTime += dt;
      soundRings.forEach((ring, k) => {
        const t = (ringTime * 0.55 + k / 3) % 1;
        const s = 0.06 + t * 0.5;
        ring.scale.set(s, s, 1);
        ringMaterials[k].opacity = (1 - t) * narration * solid * 0.9;
        ring.visible = ringMaterials[k].opacity > 0.01;
      });
    } else if (soundRings[0].visible) {
      soundRings.forEach((ring) => (ring.visible = false));
    }
    if (!still) {
      const goal = lerp(-Math.PI / 2, Math.PI / 2, Math.min(renderMs / 8, 1));
      needleAngle = lerp(needleAngle, goal, Math.min(dt * 3, 1));
    }
    needle.rotation.z = -needleAngle;
    needleMaterial.opacity = solid;
    needleMaterial.visible = solid > 0.01;
    paperMaterial.opacity = solid;
    paperMaterial.visible = solid > 0.01;
    tallyMaterial.opacity = solid;
    tallyMaterial.visible = solid > 0.01;
    // The wheels turn toward a new figure; the first figure, a pause or
    // reduced motion sets them at once.
    if (tallyGoal === null || tallyShown === null || still) tallyShown = tallyGoal;
    else {
      tallyShown = lerp(tallyShown, tallyGoal, Math.min(dt * 3, 1));
      if (Math.abs(tallyGoal - tallyShown) < 0.0002) tallyShown = tallyGoal;
    }
    if (solid > 0.01 && tallyStale()) drawTally();
    if (!still) {
      // The square root spreads the usual few milliseconds over the paper.
      const goal = lerp(-0.2, 0.2, Math.sqrt(Math.min(renderMs / 8, 1)));
      penLevel = lerp(penLevel, goal, Math.min(dt * 3, 1));
      drumAngle -= dt * 0.22 * solid;
    }
    drum.rotation.y = drumAngle;
    pen.rotation.z = -Math.asin((penLevel + drumY - pivot.y) / penLength);
    // A sample for every 0.066 rad of paper (300 ms at full speed); ink older
    // than most of a turn is dropped, leaving clean paper ahead of the pen.
    const last = paperSamples[paperSamples.length - 1];
    if (!last || last.angle - drumAngle >= 0.066) {
      paperSamples.push({ angle: drumAngle, level: penLevel });
      while (paperSamples[0].angle - drumAngle > Math.PI * 1.7) paperSamples.shift();
      drawPaper();
    }
    const step = progress >= 0.6 ? 2 : progress >= 0.28 ? 1 : 0;
    pathGlow = approach(pathGlow, pathStep === null ? 0 : 1, reduced ? 1 : dt / 0.25);
    // Lit from the blue drawing on, so Blueprint can walk up the tower.
    const lit = Math.max(solid, blue) * drawn;
    highlight.visible = pathGlow * lit > 0.01;
    const ink = (darkTheme ? stageInk.dark : stageInk.light)[
      progress >= 0.96 ? 3 : progress >= 0.6 ? 2 : step
    ];
    highlightLineMaterial.color.setHex(ink);
    highlightGlowMaterial.color.setHex(ink);
    highlightLineMaterial.opacity = pathGlow * lit * 0.95;
    highlightGlowMaterial.opacity = pathGlow * lit * 0.22;
    hoverGlow = approach(hoverGlow, hoverSpot ? 1 : 0, reduced ? 1 : dt / 0.18);
    // Keep landmark rings visible even during Sketch & Blueprint phases (tinted cool blueprint cyan until built).
    const markVis = Math.max(solid, blue * 0.85, 0.55) * drawn;
    hoverLineMaterial.color.setHex(solid > 0.35 ? 0xffd892 : 0x9fd8ff);
    hoverGlowMaterial.color.setHex(solid > 0.35 ? 0xffd28a : 0x8cc8f2);
    hoverLineMaterial.opacity = hoverGlow * markVis * 0.92;
    hoverGlowMaterial.opacity = hoverGlow * markVis * 0.25;
    hoverMark.visible = hoverGlow * markVis > 0.01;
    if (focusLight) {
      if (hoverGlow > 0.01) {
        focusLight.intensity = hoverGlow * solid * 3.0;
      } else if (lamp > 0.01) {
        focusLight.position.set(3.25, 2.1, 0.1);
        focusLight.intensity = lamp * solid * 2.4;
      } else {
        focusLight.intensity = 0;
      }
    }
    const hubVis = Math.max(solid, blue * 0.85) * drawn;
    hubPulseMaterial.opacity = hubVis * 0.95;
    hubPulseMaterial.visible = hubVis > 0.05;
    if (hubPulseMaterial.visible) {
      hubPulses.forEach((p, idx) => {
        const u = (elapsed * 0.4 + idx * 0.5) % 1;
        const eIdx = Math.floor((elapsed * 0.4 + idx * 0.5)) % hubDagEdges.length;
        const [a, b] = hubDagEdges[eIdx];
        p.position.lerpVectors(a, b, u);
      });
    }
    flagLift = approach(flagLift, postbox === "idle" ? 0 : 1, reduced ? 1 : dt / 0.35);
    flag.rotation.x = lerp(-Math.PI / 2, 0, 1 - (1 - flagLift) ** 2);
    flagMaterial.opacity = solid;
    flagMaterial.visible = solid > 0.01;
    if (letterTime >= 0) {
      letterTime = Math.min(1, letterTime + dt / 0.8);
      const t = letterTime;
      // Falls to the slot, then slides in through it.
      const fall = Math.min(t / 0.7, 1);
      const slide = Math.max(0, (t - 0.7) / 0.3);
      letter.position.set(3.05, lerp(1.45, 0.93, fall * fall), lerp(4.08, 3.98, slide));
      letter.rotation.set(0, 0, (1 - fall) * 0.5);
      letterMaterial.opacity = solid;
      letter.visible = true;
      if (letterTime >= 1) {
        letterTime = -1;
        letter.visible = false;
        postbox = "idle";
      }
    }
  }
  const butterflies: T.Group[] = [];
  const butterflyMaterial = new T.MeshBasicMaterial({
    color: 0xcfa254,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0,
  });
  for (let i = 0; i < (lite ? 0 : 5); i++) {
    const butterfly = new T.Group();
    for (const sign of [-1, 1]) {
      const wing = new T.Mesh(new T.CircleGeometry(0.09, 4), butterflyMaterial);
      wing.position.x = sign * 0.065;
      wing.rotation.y = sign * 0.3;
      butterfly.add(wing);
    }
    world.add(butterfly);
    butterflies.push(butterfly);
  }
  await checkpoint("lighting");
  // Luminous data pulses traveling along the MCQ Scan multi-agent DAG conduits.
  const hubPulseMaterial = new T.MeshBasicMaterial({
    color: 0xffdfa0,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const hubPulseGeo = new T.SphereGeometry(0.055, 8, 6);
  const hubPulses = [0, 1].map(() => {
    const p = new T.Mesh(hubPulseGeo, hubPulseMaterial);
    world.add(p);
    return p;
  });
  // Four low-poly floating satellite rock shards flanking the island cliff edges (single instanced draw call).
  const shardMaterial = new T.MeshStandardMaterial({
    color: colors.trim,
    roughness: 0.9,
    metalness: 0,
    transparent: true,
    opacity: 0,
  });
  const shardSpecs: [number, number, number, number, number][] = [
    [-6.35, -1.25, 1.85, 0.42, 0.2],
    [8.55, -1.05, 1.65, 0.38, 1.7],
    [4.45, -2.35, 4.85, 0.34, 3.1],
    [-4.35, -2.05, -4.55, 0.36, 4.6],
  ];
  const shardGeo = new T.OctahedronGeometry(1, 0);
  const shardsMesh = new T.InstancedMesh(shardGeo, shardMaterial, shardSpecs.length);
  const updateShards = (t: number, solidVis: number) => {
    for (let i = 0; i < shardSpecs.length; i++) {
      const [x, baseY, z, s, phase] = shardSpecs[i];
      temp.position.set(x, baseY + (t ? Math.sin(t * 0.55 + phase) * 0.09 * solidVis : 0), z);
      temp.scale.set(s * 1.1, s * 1.45, s * 0.95);
      temp.rotation.set(phase * 0.4, phase + (t ? t * 0.06 : 0), phase * 0.2);
      temp.updateMatrix();
      shardsMesh.setMatrixAt(i, temp.matrix);
    }
    shardsMesh.instanceMatrix.needsUpdate = true;
  };
  updateShards(0, 0);
  world.add(shardsMesh);
  // After dusk: warm lanterns in every flagship building and a few fireflies.
  const lanternSpots: [number, number, number][] = [
    [4.36, 2.21, 0.75],
    [3.3, 1.7, -1.2],
    [-3.55, 1.25, 0.2],
    [0.05, 1.6, -1.8],
    [2.02, 1.3, 3.11],
    [tileX, 1.75, siteZ],
    [tileX, 1.65, gateZ],
    [-3.72, 0.52, 7.99], [0.65, 0.52, 8.78], [8.84, 1.8, 3.22],
  ];
  // Every PBR material evaluates every PointLight per pixel, so desktop uses four warm
  // cluster lights + 1 shared focusLight (five in total); phones keep only the glow spheres.
  const lanternClusters: [number, number, number][] = [
    [-0.1, 2.15, -0.35],
    [4.4, 2.15, 0.85],
    [-1.62, 3.45, 8.9],
    [9.4, 2.9, 5.2],
  ];
  const lanternLights = (lite ? [] : lanternClusters).map(([x, y, z]) => {
    const light = new T.PointLight(0xffb565, 0, 7.8, 1.35);
    light.position.set(x, y, z);
    world.add(light);
    return light;
  });
  // Active building spotlight (also doubles as Whisperbook reading lamp): follows whichever landmark is focused or hovered.
  const focusLight = lite ? null : new T.PointLight(0xffdfa0, 0, 5.6, 1.35);
  if (focusLight) world.add(focusLight);
  const glowMaterial = new T.MeshBasicMaterial({
    color: 0xffd28a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const glowGeometry = new T.SphereGeometry(0.075, 8, 6);
  const glowMesh = new T.InstancedMesh(glowGeometry, glowMaterial, lanternSpots.length);
  lanternSpots.forEach(([x, y, z], i) => {
    temp.position.set(x, y + (x === 4.36 ? 0 : 0.35), z);
    temp.rotation.set(0, 0, 0);
    temp.scale.setScalar(1);
    temp.updateMatrix();
    glowMesh.setMatrixAt(i, temp.matrix);
  });
  glowMesh.instanceMatrix.needsUpdate = true;
  world.add(glowMesh);
  const fireflyGeometry = new T.BufferGeometry();
  const fireflySeeds: number[] = [];
  for (let i = 0; i < (lite ? 25 : 70); i++)
    fireflySeeds.push(
      (random() - 0.5) * 10,
      0.7 + random() * 2.6,
      (random() - 0.5) * 8,
    );
  fireflyGeometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(fireflySeeds, 3),
  );
  const fireflyOpacity = { value: 0 };
  const fireflyMaterial = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { uTime: timeUniform, uOpacity: fireflyOpacity },
    vertexShader: `uniform float uTime;varying float vBlink;void main(){vec3 p=position;float s=position.x*1.7+position.z*2.3;p.x+=sin(uTime*.45+s)*.35;p.y+=sin(uTime*.7+s*1.3)*.22;p.z+=cos(uTime*.38+s)*.35;vBlink=smoothstep(.15,1.,sin(uTime*1.6+s*4.)*.5+.5);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=7.;}`,
    fragmentShader:
      "uniform float uOpacity;varying float vBlink;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;float a=pow(1.-d*2.,2.);gl_FragColor=vec4(1.,.86,.48,a*vBlink*uOpacity);}",
  });
  world.add(new T.Points(fireflyGeometry, fireflyMaterial));

  /* The visitor's trees (the garden panel). A tree springs up where it is
     planted and keeps its size; a rebuilt garden draws the same trees again
     from their seeds (see snapshot and restore). */
  const planted: { group: T.Group; age: number; grown: boolean }[] = [];
  const plantMaterial = new T.MeshStandardMaterial({
    color: 0x8ca360,
    roughness: 1,
  });
  const plantLeaves = [0x8ca360, 0x6f9455, 0xa6b970, 0x4e7551].map(
    (color) => new T.MeshStandardMaterial({ color, roughness: 1 }),
  );
  const trunkGeometry = new T.CylinderGeometry(0.025, 0.035, 0.45, 6);
  const leafGeometry = new T.IcosahedronGeometry(0.19, 0);
  // Until the garden is built, a planted tree is only drawn: a bare stick
  // with a few forked branches, in the same ink as the rest of the drawing.
  const stickMaterial = new T.LineBasicMaterial({
    transparent: true,
    depthWrite: false,
  });
  const stickGeometry = new T.BufferGeometry().setFromPoints(
    [
      [0, 0, 0], [0, 0.62, 0],
      [0, 0.3, 0], [-0.14, 0.5, 0.03],
      [0, 0.36, 0], [0.15, 0.56, -0.04],
      [0, 0.44, 0], [0.04, 0.6, 0.13],
      [0, 0.48, 0], [-0.05, 0.62, -0.12],
    ].map(([x, y, z]) => new T.Vector3(x, y, z)),
  );
  // `grown` plants a tree at its full size, as when replanting a rebuilt garden.
  function makeTree(local: T.Vector3, grown = reduced || paused) {
    const g = new T.Group();
    // The seed it was drawn from, to draw the same tree again (see snapshot).
    g.userData.seed = seed;
    g.add(new T.LineSegments(stickGeometry, stickMaterial));
    const trunk = new T.Mesh(trunkGeometry, plantMaterial);
    trunk.position.y = 0.23;
    trunk.castShadow = true;
    g.add(trunk);
    // Clumps mix the season's shades, like the garden's own trees: a winter
    // tree is snow over a dark core rather than one solid green.
    const first = Math.floor(random() * plantLeaves.length);
    const clumps = 2 + Math.floor(random() * 3);
    for (let i = 0; i < clumps; i++) {
      const leaves = plantLeaves[(first + i) % plantLeaves.length];
      const m = new T.Mesh(leafGeometry, leaves);
      m.position.set(
        (random() - 0.5) * 0.28,
        0.42 + random() * 0.18,
        (random() - 0.5) * 0.22,
      );
      m.scale.setScalar(0.75 + random() * 0.5);
      m.castShadow = true;
      g.add(m);
    }
    g.position.copy(local);
    g.rotation.y = random() * Math.PI * 2;
    g.userData.size = 1.15 + random() * 0.6;
    g.scale.setScalar(grown ? g.userData.size : 0.001);
    world.add(g);
    planted.push({ group: g, age: grown ? 1 : 0, grown });
    shadowDirty = true;
    invalidate();
    return planted.length;
  }
  const raycaster = new T.Raycaster();
  const pointer = new T.Vector2();

  await checkpoint("seasons");
  /* Seasons. Foliage colours per batch, how many flowers are out, what lies
     on the terraces, and what drifts down through the garden. */
  const seasonColors: Record<
    Season,
    Partial<Record<ColorName, number>> & { plants: number[] }
  > = {
    spring: {
      leaf: 0x8fb35a,
      leafLight: 0xf2d3de,
      leafDark: 0x5a8a55,
      grass: 0xa9c886,
      flower: 0xf2bfd2,
      coral: 0xf8ecf1,
      plants: [0x9cc062, 0xf0bfd0, 0xbfd77e, 0x5a8a55],
    },
    summer: {
      leaf: 0x6f9448,
      leafLight: 0x97b35e,
      leafDark: 0x3f6b46,
      grass: 0x93ad6e,
      flower: 0xf0b94a,
      coral: 0xd9694f,
      plants: [0x6f9448, 0x97b35e, 0x4e7551, 0x3f6b46],
    },
    autumn: {
      leaf: 0xc9772f,
      leafLight: 0xe0a640,
      leafDark: 0x5d6e3f,
      grass: 0xb5a46a,
      flower: 0xd88a3a,
      coral: 0xb8452f,
      plants: [0xd2812f, 0xe5ad45, 0xa8452b, 0x5d6e3f],
    },
    winter: {
      leaf: 0xdbe3e1,
      leafLight: 0xf2f5f4,
      leafDark: 0x4f6a5c,
      grass: 0xd2d9d1,
      flower: 0xe7eceb,
      coral: 0xe7eceb,
      plants: [0xe3eae8, 0x4f6a5c, 0xf2f5f4, 0x5d7767],
    },
  };
  const flowerAmount: Record<Season, number> = {
    spring: 1,
    summer: 1,
    autumn: 0.45,
    winter: 0,
  };
  const litterColors: Record<Season, number[]> = {
    spring: [0xf6cadb, 0xfbeef3, 0xf2b5ca],
    summer: [],
    autumn: [0xd2812f, 0xe5ad45, 0xa8452b, 0xc25f2a],
    winter: [0xf7f9fa, 0xeef3f5],
  };
  let season: Season = "summer";
  let litter: T.InstancedMesh | null = null;
  const litterMaterial = new T.MeshStandardMaterial({
    roughness: 1,
    transparent: true,
    opacity: 0,
    side: T.DoubleSide,
  });
  // Scatter fallen leaves (or petals, or snow) on the flat tops of the terraces.
  async function buildLitter() {
    const saved = { s: world.scale.clone(), r: world.rotation.y };
    world.scale.set(1, 1, 1);
    world.rotation.y = 0;
    world.updateMatrixWorld(true);
    const down = new T.Vector3(0, -1, 0);
    const spots: T.Vector3[] = [];
    for (let i = 0; i < (lite ? 120 : 260) && spots.length < (lite ? 80 : 170); i++) {
      if (i && i % 8 === 0) await yieldTask();
      raycaster.set(
        new T.Vector3((random() - 0.5) * 10.4, 12, (random() - 0.5) * 8.4),
        down,
      );
      const hit = raycaster.intersectObjects(solidMeshes, false)[0];
      if (hit?.face && hit.face.normal.y > 0.7) spots.push(hit.point.clone());
    }
    world.scale.copy(saved.s);
    world.rotation.y = saved.r;
    world.updateMatrixWorld(true);
    const mesh = new T.InstancedMesh(
      new T.CircleGeometry(0.05, 7).rotateX(-Math.PI / 2),
      litterMaterial,
      spots.length,
    );
    const m = new T.Matrix4();
    spots.forEach((p, i) => {
      temp.position.set(p.x, p.y + 0.012, p.z);
      temp.rotation.set(0, random() * Math.PI, 0);
      const k = 0.7 + random() * 0.8;
      temp.scale.set(k * 1.6, 1, k);
      temp.updateMatrix();
      m.copy(temp.matrix);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, new T.Color(0xffffff));
    });
    mesh.receiveShadow = true;
    mesh.userData.total = spots.length;
    world.add(mesh);
    litter = mesh;
  }
  // Snow on the ground: when it lies thick enough, the terraces turn white
  // whatever the season.
  let snowLying = false;
  function paintLitter() {
    if (!litter) return;
    const colors = litterColors[snowLying ? "winter" : season];
    const c = new T.Color();
    for (let i = 0; i < litter.userData.total; i++) {
      c.setHex(colors.length ? colors[i % colors.length] : 0xffffff);
      litter.setColorAt(i, c);
    }
    litter.instanceColor!.needsUpdate = true;
    // Petals are sparser than autumn leaves; summer terraces stay swept.
    litter.count = Math.round(
      litter.userData.total *
        (snowLying || season === "winter" || season === "autumn"
          ? 1
          : season === "spring"
            ? 0.45
            : 0),
    );
  }
  const fallGeometry = new T.BufferGeometry();
  const fallSeeds: number[] = [];
  for (let i = 0; i < (lite ? 30 : 70); i++)
    fallSeeds.push((random() - 0.5) * 11, random(), (random() - 0.5) * 9);
  fallGeometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(fallSeeds, 3),
  );
  const fallOpacity = { value: 0 },
    fallSize = { value: 12 },
    fallColor = { value: new T.Color(0xd2812f) };
  const fallMaterial = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: timeUniform,
      uOpacity: fallOpacity,
      uColor: fallColor,
      uSize: fallSize,
    },
    vertexShader: `uniform float uTime;uniform float uSize;varying float vSpin;void main(){vec3 p=position;float t=fract(p.y+uTime*.045);p.y=6.8-t*6.6;p.x+=sin(uTime*.6+position.z*2.)*.45+t*1.2;p.z+=cos(uTime*.5+position.x)*.3;vSpin=uTime*2.+position.x*3.;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uSize;}`,
    fragmentShader:
      "uniform float uOpacity;uniform vec3 uColor;varying float vSpin;void main(){vec2 q=gl_PointCoord-.5;float c=cos(vSpin),s=sin(vSpin);q=mat2(c,-s,s,c)*q;q.x*=1.9*(.55+.45*abs(sin(vSpin*.7)));if(length(q)>.5)discard;gl_FragColor=vec4(uColor*(.85+.3*q.y),uOpacity);}",
  });
  world.add(new T.Points(fallGeometry, fallMaterial));

  await checkpoint("animals");
  /* Life on the terraces: bushes, and a few animals going about their day. */
  async function surfaceSpots(count: number, accept: (p: T.Vector3) => boolean) {
    const saved = { s: world.scale.clone(), r: world.rotation.y };
    world.scale.set(1, 1, 1);
    world.rotation.y = 0;
    world.updateMatrixWorld(true);
    const down = new T.Vector3(0, -1, 0);
    const spots: T.Vector3[] = [];
    for (let i = 0; i < count * 8 && spots.length < count; i++) {
      if (i && i % 8 === 0) await yieldTask();
      raycaster.set(
        new T.Vector3((random() - 0.5) * 10.4, 12, (random() - 0.5) * 8.4),
        down,
      );
      const hit = raycaster.intersectObjects(solidMeshes, false)[0];
      if (hit?.face && hit.face.normal.y > 0.7 && accept(hit.point))
        spots.push(world.worldToLocal(hit.point.clone()));
    }
    world.scale.copy(saved.s);
    world.rotation.y = saved.r;
    world.updateMatrixWorld(true);
    return spots;
  }
  const inWater = (p: T.Vector3) =>
    (p.x > -0.8 && p.x < 0.85 && p.z > -2.25 && p.z < 4.35) ||
    (p.x > -3.35 && p.x < 0.25 && p.z > 2.0 && p.z < 3.2);
  const onBridge = (p: T.Vector3) =>
    p.x > -2.4 && p.x < -1.4 && p.z > -0.75 && p.z < 0.15;
  const onGround = (p: T.Vector3) => p.y < 0.75 && !inWater(p) && !onBridge(p);
  // Foliage sways with the same breeze as the trees.
  function sway<M extends T.Material>(material: M): M {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = timeUniform;
      shader.uniforms.uLife = lifeUniform;
      shader.vertexShader =
        "uniform float uTime; uniform float uLife;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\ntransformed.x += sin(position.y*9. + uTime*1.1)*.012*uLife; transformed.z += cos(position.x*7. + uTime*.9)*.01*uLife;",
        );
    };
    return material;
  }
  const lifeMaterials: T.Material[] = [];
  const alive = <M extends T.Material>(m: M) => {
    m.transparent = true;
    m.opacity = 0;
    lifeMaterials.push(m);
    return m;
  };
  const mat = (color: number, roughness = 0.9) =>
    alive(new T.MeshStandardMaterial({ color, roughness }));
  function shape(
    g: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    sx = 1,
    sy = 1,
    sz = 1,
  ) {
    g.scale(sx, sy, sz).translate(x, y, z);
    return g.index ? g.toNonIndexed() : g;
  }

  // Bushes: a few clumps each, with flowers, berries, or frost by season.
  const bushMaterials = [0x6f9448, 0x3f6b46].map((c) =>
    sway(mat(c, 0.95)),
  );
  const berryMaterial = sway(mat(0xd9694f, 0.6));
  const bushGeometry = mergeGeometries([
    shape(new T.IcosahedronGeometry(0.17, 0), 0, 0.13, 0),
    shape(new T.IcosahedronGeometry(0.13, 0), 0.14, 0.09, 0.05),
    shape(new T.IcosahedronGeometry(0.12, 0), -0.13, 0.08, -0.04),
    shape(new T.IcosahedronGeometry(0.11, 0), 0.03, 0.22, 0.08),
  ])!;
  const berryGeometry = mergeGeometries(
    [
      [0.08, 0.24, 0.12],
      [-0.1, 0.17, 0.08],
      [0.17, 0.15, 0.1],
      [0.0, 0.27, -0.07],
      [-0.16, 0.1, 0.06],
      [0.12, 0.07, -0.12],
    ].map(([x, y, z]) => shape(new T.IcosahedronGeometry(0.03, 0), x, y, z)),
  )!;
  const bushSpots = await surfaceSpots(lite ? 24 : 48, onGround);
  const bushMeshes = bushMaterials.map(
    (m) => new T.InstancedMesh(bushGeometry, m, bushSpots.length),
  );
  const berries = new T.InstancedMesh(
    berryGeometry,
    berryMaterial,
    bushSpots.length,
  );
  const counts = [0, 0];
  bushSpots.forEach((p, i) => {
    temp.position.copy(p);
    temp.rotation.set(0, random() * Math.PI * 2, 0);
    temp.scale.setScalar(0.65 + random() * 0.6);
    temp.updateMatrix();
    const k = i % 2;
    bushMeshes[k].setMatrixAt(counts[k]++, temp.matrix);
    berries.setMatrixAt(i, temp.matrix);
  });
  bushMeshes.forEach((m, k) => {
    m.count = counts[k];
    m.castShadow = true;
    m.receiveShadow = true;
    world.add(m);
  });
  world.add(berries);

  // Birds: a loose flock circling high over the garden.
  const birdMaterial = alive(
    new T.MeshBasicMaterial({ color: 0x3a4150, side: T.DoubleSide }),
  );
  const wingGeometry = new T.BufferGeometry().setFromPoints([
    new T.Vector3(0, 0, 0.05),
    new T.Vector3(0, 0, -0.05),
    new T.Vector3(0.26, 0.02, -0.03),
  ]);
  wingGeometry.computeVertexNormals();
  // Phones leave the animals out: they would be a few pixels across.
  const birds = Array.from({ length: lite ? 0 : 7 }, (_, i) => {
    const bird = new T.Group();
    const body = new T.Mesh(
      new T.ConeGeometry(0.035, 0.18, 5).rotateX(Math.PI / 2),
      birdMaterial,
    );
    const left = new T.Mesh(wingGeometry, birdMaterial);
    const right = new T.Mesh(wingGeometry, birdMaterial);
    right.scale.x = -1;
    bird.add(body, left, right);
    bird.userData = {
      phase: i * 0.45 + random() * 0.3,
      radius: 5.2 + random() * 1.4,
      height: 7 + random() * 1.2,
      flap: 8 + random() * 3,
    };
    world.add(bird);
    return bird;
  });

  // Ducks paddle up and down the canal.
  const duckBody = mat(0xf3eee2, 0.8),
    duckHead = mat(0x2f5a45, 0.5),
    duckBeak = mat(0xe39a3b, 0.6);
  const ducks = Array.from({ length: lite ? 0 : 3 }, (_, i) => {
    const duck = new T.Group();
    const size = i === 2 ? 1 : 1.6;
    const body = new T.Mesh(
      new T.SphereGeometry(0.1, 10, 7).scale(0.85, 0.6, 1.35),
      duckBody,
    );
    const head = new T.Mesh(new T.SphereGeometry(0.055, 9, 7), duckHead);
    head.position.set(0, 0.1, 0.11);
    const beak = new T.Mesh(new T.BoxGeometry(0.035, 0.02, 0.05), duckBeak);
    beak.position.set(0, 0.095, 0.17);
    const tail = new T.Mesh(new T.ConeGeometry(0.035, 0.08, 4), duckBody);
    tail.position.set(0, 0.05, -0.14);
    tail.rotation.x = -1.1;
    duck.add(body, head, beak, tail);
    [body, head].forEach((m) => (m.castShadow = true));
    // Drawn after the transparent canal so the water doesn't cover them.
    duck.children.forEach((m) => (m.renderOrder = 2));
    duck.scale.setScalar(size);
    duck.userData = { phase: i * 1.7, speed: 0.11 + i * 0.015 };
    world.add(duck);
    return duck;
  });

  // Fennecs trot between spots on the same terrace, then sit for a while.
  // They are night animals: out after dark too, with a faint moonlit sheen
  // so they read against the night garden, and kept in the light drawing.
  const fennecFur = mat(0xd9b98a),
    fennecPale = mat(0xf3e6cf),
    fennecDark = mat(0x4a3426);
  fennecFur.emissive.setHex(0x8a6c48);
  fennecPale.emissive.setHex(0x8a6c48);
  const groundSpots = await surfaceSpots(lite ? 40 : 70, onGround);
  const fennecs = Array.from({ length: 3 }, (_, index) => {
    const fennec = new T.Group();
    const body = new T.Mesh(
      new T.SphereGeometry(0.09, 10, 8).scale(0.7, 0.7, 1.3),
      fennecFur,
    );
    body.position.y = 0.12;
    const head = new T.Mesh(new T.SphereGeometry(0.05, 9, 7), fennecFur);
    head.position.set(0, 0.175, 0.12);
    const snout = new T.Mesh(new T.ConeGeometry(0.024, 0.07, 6), fennecPale);
    snout.position.set(0, 0.165, 0.175);
    snout.rotation.x = Math.PI / 2;
    const nose = new T.Mesh(new T.SphereGeometry(0.009, 6, 4), fennecDark);
    nose.position.set(0, 0.165, 0.21);
    // The big ears, splayed outward, with pale insides.
    const ears = [-1, 1].map((s) => {
      const ear = new T.Mesh(new T.ConeGeometry(0.04, 0.13, 8), fennecFur);
      const inner = new T.Mesh(
        new T.ConeGeometry(0.028, 0.095, 8).scale(1, 1, 0.4),
        fennecPale,
      );
      inner.position.set(0, -0.01, 0.022);
      ear.add(inner);
      ear.position.set(s * 0.055, 0.265, 0.105);
      ear.rotation.set(-0.15, 0, -s * 0.4);
      return ear;
    });
    // A bushy tail with a dark tip, pivoting where it meets the body.
    const tail = new T.Group();
    const brush = new T.Mesh(new T.CapsuleGeometry(0.032, 0.1, 3, 7), fennecFur);
    brush.position.y = 0.08;
    const tip = new T.Mesh(new T.SphereGeometry(0.033, 7, 5), fennecDark);
    tip.position.y = 0.155;
    tail.add(brush, tip);
    tail.position.set(0, 0.12, -0.12);
    tail.rotation.x = -2.1;
    const legs = [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ].map(([sx, sz]) => {
      const leg = new T.Mesh(
        new T.CylinderGeometry(0.011, 0.009, 0.085, 5).translate(0, -0.0425, 0),
        fennecFur,
      );
      leg.position.set(sx * 0.035, 0.085, sz * 0.07);
      return leg;
    });
    fennec.add(body, head, snout, nose, ...ears, tail, ...legs);
    fennec.scale.setScalar(1.35);
    body.castShadow = true;
    // Keep one animal on the open strip beside the keyboard planting row.
    // Random terrace samples can leave this level entirely out of reach.
    const start = index === 0
      ? new T.Vector3(-3.6, groundAt(-3.6, 3.8), 3.8)
      : groundSpots[Math.floor(random() * groundSpots.length)];
    fennec.position.copy(start);
    fennec.userData = {
      from: start.clone(),
      to: start.clone(),
      t: 1,
      rest: random() * 3,
      ear: ears[0],
      tail,
      legs,
    };
    world.add(fennec);
    return fennec;
  });
  function nextTrot(r: T.Group) {
    const here = r.userData.to as T.Vector3;
    const options = groundSpots.filter(
      (p) =>
        (r !== fennecs[0] || (p.x < -2.9 && p.z > 3.65)) &&
        Math.abs(p.y - here.y) < 0.03 &&
        p.distanceTo(here) > 0.4 &&
        p.distanceTo(here) < 1.8,
    );
    if (!options.length) return;
    r.userData.from = here.clone();
    r.userData.to = options[Math.floor(random() * options.length)].clone();
    r.userData.t = 0;
  }

  /* A tree planted on purpose (plant, plantAt) is noticed by the nearest
     fennec on its level: it looks up, trots over by a clear route, settles
     beneath the tree for a while, then goes back to its day (decision 42).
     One visit at a time, not again for a while, and never on its own;
     nothing starts while motion is paused or reduced. A visit counts as
     moving (see moving()), so a held garden (ambient off) keeps drawing
     until the visit ends, then settles once and sleeps. It runs on the
     loop's own dt, not the ambient clock: during a hold only the visitor
     moves, and the rest of the garden stays where it stopped. */
  type Visit = {
    fennec: T.Group;
    route: T.Vector3[];
    leg: number;
    t: number;
    phase: "notice" | "approach" | "settle";
    time: number;
    tree: T.Vector3;
  };
  let visit: Visit | null = null,
    // When the next visit may start, in seconds of wall time: the ambient
    // clock (elapsed) stands still during a hold.
    nextVisit = 0;
  const probe = new T.Vector3(),
    down = new T.Vector3(0, -1, 0);
  // Every point along the way must be open ground on the fennec's own level:
  // no water, bridge, building or step in between.
  function clearWay(a: T.Vector3, b: T.Vector3) {
    world.updateMatrixWorld();
    const samples = Math.max(1, Math.ceil(a.distanceTo(b) / 0.15));
    for (let i = 1; i <= samples; i++) {
      probe.lerpVectors(a, b, i / samples);
      if (inWater(probe) || onBridge(probe)) return false;
      probe.y = 12;
      world.localToWorld(probe);
      raycaster.set(probe, down);
      const hit = raycaster.intersectObjects(solidMeshes, false)[0];
      if (!hit?.face || hit.face.normal.y < 0.7) return false;
      if (Math.abs(world.worldToLocal(hit.point).y - a.y) > 0.03) return false;
    }
    return true;
  }
  function visitTree(tree: T.Vector3) {
    const now = performance.now() / 1000;
    if (!fennecs.length || visit || paused || reduced || now < nextVisit) return;
    // Only a fennec that can be seen: not in the rain, or unbuilt.
    if (fennecFur.opacity < 0.5) return;
    // A tree on its own level, or up to a planter's or curb's height above it.
    const near = fennecs
      .filter((f) => tree.y - f.position.y > -0.05 && tree.y - f.position.y < 0.25 && f.position.distanceTo(tree) < 3.5)
      .sort((a, b) => a.position.distanceTo(tree) - b.position.distanceTo(tree))[0];
    if (!near) return;
    const from = near.position.clone();
    // A fennec caught mid-stride stands on its own level, not on its bob.
    from.y = (near.userData.to as T.Vector3).y;
    // At the foot of the tree, on open ground on the fennec's level: its own
    // side of the trunk first, then around it.
    const toward = Math.atan2(from.x - tree.x, from.z - tree.z);
    const goal = new T.Vector3();
    const open = [0, 0.8, -0.8, 1.6, -1.6].some((turn) => {
      goal.set(tree.x + Math.sin(toward + turn) * 0.3, from.y, tree.z + Math.cos(toward + turn) * 0.3);
      return !inWater(goal) && !onBridge(goal) && clearWay(goal, goal);
    });
    if (!open) return;
    let route: T.Vector3[] | null = clearWay(from, goal) ? [from, goal] : null;
    if (!route) {
      // One turn by way of a known ground spot, the shortest that is clear.
      // Few are tried, so a visit costs a few dozen short raycasts at most.
      const turns = groundSpots
        .filter((p) => Math.abs(p.y - from.y) < 0.03)
        .sort((a, b) => a.distanceTo(from) + a.distanceTo(goal) - b.distanceTo(from) - b.distanceTo(goal))
        .slice(0, 6);
      const turn = turns.find((p) => clearWay(from, p) && clearWay(p, goal));
      if (turn) route = [from, turn.clone(), goal];
    }
    if (!route) return;
    visit = { fennec: near, route, leg: 0, t: 0, phase: "notice", time: 0, tree: tree.clone() };
    nextVisit = now + 20;
    show("visitor", "notice");
    invalidate();
  }
  // The visit is over: the fennec picks up its own day from where it is.
  function endVisit() {
    if (!visit) return;
    const f = visit.fennec,
      u = f.userData;
    f.position.y = visit.route[Math.min(visit.leg, visit.route.length - 1)].y;
    (u.legs as T.Mesh[]).forEach((l) => (l.rotation.x = 0));
    (u.tail as T.Group).rotation.set(-2.1, 0, 0);
    (u.ear as T.Mesh).rotation.x = -0.15;
    u.from = f.position.clone();
    u.to = f.position.clone();
    u.t = 1;
    u.rest = 1 + random() * 2;
    visit = null;
    show("visitor", "none");
  }
  function updateVisitor(dt: number) {
    if (!visit) return;
    /* Motion paused (the visitor's pause or reduced motion) mid-visit: the
       visit ends where the fennec stands. Freezing it would keep a held loop
       awake for good, since a visit counts as moving, and finishing it by
       placing the fennec at the tree would be a jump the visitor asked not to
       see. Its legs straighten and it sits; nothing else changes. */
    if (paused || reduced) {
      endVisit();
      return;
    }
    const v = visit,
      f = v.fennec,
      u = f.userData;
    const legs = u.legs as T.Mesh[],
      tail = u.tail as T.Group,
      ear = u.ear as T.Mesh;
    v.time += dt;
    const facing = Math.atan2(v.tree.x - f.position.x, v.tree.z - f.position.z);
    if (v.phase === "notice") {
      // Ears up, legs still, and a turn toward the new tree.
      f.position.y = v.route[0].y;
      f.rotation.y = turnToward(f.rotation.y, facing, dt * 5);
      ear.rotation.x = -0.45;
      legs.forEach((l) => (l.rotation.x = 0));
      if (v.time > 0.7) {
        v.phase = "approach";
        v.time = 0;
        show("visitor", "approach");
      }
    } else if (v.phase === "approach") {
      const a = v.route[v.leg],
        b = v.route[v.leg + 1];
      const distance = a.distanceTo(b);
      const strides = Math.max(1, Math.round(distance / 0.2));
      v.t = Math.min(1, v.t + dt / (strides * 0.26));
      const k = v.t * strides,
        frac = k - Math.floor(k);
      f.position.lerpVectors(a, b, v.t);
      f.position.y = a.y + Math.abs(Math.sin(Math.PI * 2 * frac)) * 0.02;
      f.rotation.y = turnToward(f.rotation.y, Math.atan2(b.x - a.x, b.z - a.z), dt * 8);
      const swing = Math.sin(Math.PI * 2 * frac) * 0.6;
      legs.forEach((l, i) => (l.rotation.x = i === 0 || i === 3 ? swing : -swing));
      tail.rotation.set(-1.75, 0, 0);
      if (v.t >= 1) {
        v.t = 0;
        if (++v.leg >= v.route.length - 1) {
          v.phase = "settle";
          v.time = 0;
          show("visitor", "settle");
        }
      }
    } else {
      // Sits beneath the tree: an ear twitch and a slow tail, on the visit's
      // own clock (the ambient one stands still during a hold).
      f.position.y = v.route[v.route.length - 1].y;
      f.rotation.y = turnToward(f.rotation.y, facing, dt * 3);
      legs.forEach((l) => (l.rotation.x = 0));
      ear.rotation.x = -0.15 + Math.max(0, Math.sin(v.time * 2)) * 0.1;
      tail.rotation.set(-2.1, Math.sin(v.time * 0.6) * 0.3, 0);
      if (v.time > 6) endVisit();
    }
  }


  // A ginger cat asleep on the terrace bench.
  const catFur = mat(0xd38b4c, 0.85);
  const cat = new T.Group();
  const catBody = new T.Mesh(
    new T.SphereGeometry(0.1, 12, 8).scale(1.35, 0.7, 1),
    catFur,
  );
  const catHead = new T.Mesh(new T.SphereGeometry(0.06, 10, 8), catFur);
  catHead.position.set(0.13, 0.02, 0.03);
  const catEars = [-1, 1].map((s) => {
    const ear = new T.Mesh(new T.ConeGeometry(0.022, 0.05, 4), catFur);
    ear.position.set(0.14, 0.075, 0.03 + s * 0.03);
    return ear;
  });
  const catTail = new T.Mesh(
    new T.CapsuleGeometry(0.018, 0.16, 2, 6).rotateZ(Math.PI / 2),
    catFur,
  );
  catTail.position.set(-0.12, -0.03, 0.08);
  catTail.rotation.y = 0.6;
  cat.add(catBody, catHead, ...catEars, catTail);
  catBody.castShadow = true;
  cat.position.set(-0.98, 1.02, 3.48);
  cat.rotation.y = -Math.PI / 2 + 0.3;
  if (!lite) world.add(cat);

  /* The gardener on the roof keeps a day: watering the pots in the cool of
     the morning and evening, hanging the washing out when it's sunny,
     reading in the armchair in between (on the sofa, under the leaves, when
     it rains), and asleep on the sofa after dark. */
  type Chore = "read" | "shelter" | "water" | "hang" | "sleep";
  const skin = mat(0xd9a97f, 0.8),
    shirt = mat(0xc4704f, 0.85),
    trousers = mat(0x3f5560, 0.9),
    hair = mat(0x3b2a21, 0.9),
    cover = mat(0x4c6861, 0.8),
    pages = mat(0xe9dfc8, 0.95),
    tin = mat(0x7d9a8f, 0.5);
  const limb = (r: number, length: number, material: T.Material) => {
    const m = new T.Mesh(
      new T.CapsuleGeometry(r, length, 2, 7).translate(0, -length / 2 - r * 0.4, 0),
      material,
    );
    m.castShadow = true;
    return m;
  };
  // Every joint is a group; the figure faces +z with its feet at the origin.
  const gardener = new T.Group();
  const hips = new T.Group();
  hips.position.y = 0.3;
  const spine = new T.Group();
  const torso = new T.Mesh(
    new T.CapsuleGeometry(0.07, 0.12, 2, 8).scale(1.15, 1, 0.8).translate(0, 0.13, 0),
    shirt,
  );
  torso.castShadow = true;
  const neck = new T.Group();
  neck.position.y = 0.27;
  const head = new T.Mesh(new T.SphereGeometry(0.06, 10, 8).translate(0, 0.06, 0), skin);
  const crown = new T.Mesh(
    new T.SphereGeometry(0.064, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55)
      .rotateX(-0.35)
      .translate(0, 0.07, -0.006),
    hair,
  );
  head.castShadow = true;
  neck.add(head, crown);
  const arms = [-1, 1].map((side) => {
    const shoulder = new T.Group();
    shoulder.position.set(side * 0.09, 0.22, 0);
    const elbow = new T.Group();
    elbow.position.y = -0.12;
    const hand = new T.Group();
    hand.position.y = -0.11;
    const fist = new T.Mesh(new T.SphereGeometry(0.024, 7, 5), skin);
    hand.add(fist);
    elbow.add(limb(0.022, 0.08, skin), hand);
    shoulder.add(limb(0.026, 0.08, shirt), elbow);
    spine.add(shoulder);
    return { shoulder, elbow, hand };
  });
  const legs = [-1, 1].map((side) => {
    const hip = new T.Group();
    hip.position.x = side * 0.043;
    const knee = new T.Group();
    knee.position.y = -0.15;
    const shoe = new T.Mesh(new T.BoxGeometry(0.05, 0.035, 0.09).translate(0, -0.14, 0.02), hair);
    knee.add(limb(0.028, 0.1, trousers), shoe);
    hip.add(limb(0.033, 0.1, trousers), knee);
    hips.add(hip);
    return { hip, knee };
  });
  spine.add(torso, neck);
  hips.add(spine);
  gardener.add(hips);
  gardener.scale.setScalar(1.2);
  // The book: a cover and a block of pages, opened or shut by its two halves.
  const book = new T.Group();
  const bookHalves = [-1, 1].map((side) => {
    const half = new T.Group();
    half.add(
      new T.Mesh(new T.BoxGeometry(0.075, 0.006, 0.1).translate(side * 0.0375, 0, 0), cover),
      new T.Mesh(new T.BoxGeometry(0.068, 0.012, 0.09).translate(side * 0.036, 0.009, 0), pages),
    );
    book.add(half);
    return half;
  });
  // The watering can rests by the planter until it is wanted.
  const can = new T.Group();
  const canSpout = new T.Object3D();
  canSpout.position.set(0, 0.11, 0.17);
  can.add(
    new T.Mesh(new T.CylinderGeometry(0.05, 0.055, 0.1, 10).translate(0, 0.05, 0), tin),
    new T.Mesh(
      new T.CylinderGeometry(0.008, 0.013, 0.15, 6).rotateX(1.0).translate(0, 0.08, 0.1),
      tin,
    ),
    new T.Mesh(new T.TorusGeometry(0.04, 0.007, 4, 10, Math.PI).translate(0, 0.1, 0).rotateY(Math.PI / 2), tin),
    canSpout,
  );
  can.traverse((o) => (o.castShadow = true));
  const drops = new T.Points(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.Float32BufferAttribute(new Array(24).fill(0), 3),
    ),
    alive(new T.PointsMaterial({ color: 0xb9e2ec, size: 3, sizeAttenuation: false })),
  );
  drops.frustumCulled = false;
  // Washing on the line: one instanced cloth, a colour for each piece.
  const cloth = new T.InstancedMesh(
    new T.PlaneGeometry(0.16, 0.2, 1, 2).translate(0, -0.1, 0).rotateY(Math.PI / 2),
    alive(new T.MeshStandardMaterial({ roughness: 0.95, side: T.DoubleSide })),
    4,
  );
  [0xf1e9d7, 0x7fa3c0, 0xe7b763, 0xce8265].forEach((c, i) =>
    cloth.setColorAt(i, new T.Color(c)),
  );
  cloth.castShadow = true;
  const roofY = 5.16;
  const lanternGlow = new T.Mesh(new T.SphereGeometry(0.05, 8, 6), glowMaterial);
  lanternGlow.position.set(sofa.x, 5.72, -1.62);
  // Phones leave the gardener out, with the props only the gardener uses.
  if (!lite) world.add(gardener, book, can, drops, cloth, lanternGlow);
  // Facing the pot from here keeps the can's side of the body to the camera.
  const potFacing = Math.PI - 0.5;
  const waterSpots = pots.map(([x, z]): [number, number, number] => [
    x - Math.sin(potFacing) * 0.27,
    z - Math.cos(potFacing) * 0.27,
    potFacing,
  ]);
  // Where each chore is done, and which way the gardener faces there.
  const choreSpots: Record<Chore, [number, number, number]> = {
    read: [chair.x - Math.sin(chair.yaw) * 0.03, chair.z - Math.cos(chair.yaw) * 0.03, chair.yaw],
    // Rain sends the book to the sofa, under the leaves.
    shelter: [sofa.x + 0.2, sofa.z - 0.02, 0],
    // Lying along the sofa, head to the left; the feet are the figure's origin.
    sleep: [sofa.x + 0.38, sofa.z + 0.02, Math.PI / 2],
    water: waterSpots[0],
    hang: [1.06, -1.1, Math.PI / 2],
  };

  // Joint angles per pose: spine, neck, shoulders, elbows, hips, knees, the
  // hips' height, the whole body's pitch, and its lift off the roof.
  type Pose = number[];
  const poses: Record<"stand" | "sit" | "lie" | "water" | "hang", Pose> = {
    //      spine  neck  lSh   rSh   lEl   rEl   lHip  rHip  lKn  rKn  hipsY pitch lift
    stand: [0, 0, 0.05, 0.05, -0.1, -0.1, 0, 0, 0, 0, 0.3, 0, 0],
    sit: [-0.18, 0.32, -0.75, -0.75, -1.25, -1.25, -1.57, -1.57, 1.35, 1.35, 0.225, 0, 0],
    lie: [0, 0.1, -0.45, -0.55, -1.5, -1.4, 0.03, -0.05, 0.08, 0.15, 0.3, -Math.PI / 2, 0.29],
    water: [0.22, 0.3, -0.95, 0.1, -0.25, -0.15, 0, 0, 0, 0, 0.29, 0, 0],
    hang: [-0.05, -0.35, -2.7, -2.5, -0.35, -0.5, 0, 0, 0, 0, 0.3, 0, 0],
  };
  gardener.rotation.order = "YXZ";
  const pose = poses.stand.slice();
  const goalPose: Pose = poses.stand.slice();
  let chore: Chore = "read",
    choreTime = 0,
    walking = 0;
  const choreFor = (): Chore => {
    if (night > 0.5) return "sleep";
    if (weatherPrecip > 0.15) return "shelter";
    if (hour < 9.5 || (hour >= 17 && hour < 19)) return "water";
    if (hour < 11.5 && weatherCloud < 0.45) return "hang";
    return "read";
  };
  const sunnyLine = () =>
    weatherCloud < 0.45 && weatherPrecip < 0.05 && hour >= 9.5 && hour < 18.5;
  const spot = new T.Vector3(),
    handPoint = new T.Vector3(),
    spoutPoint = new T.Vector3();
  const lineZ = [-1.44, -1.21, -0.98, -0.75];
  gardener.position.set(choreSpots.read[0], roofY, choreSpots.read[1]);
  function updateGardener(dt: number, still: boolean) {
    const next = choreFor();
    if (next !== chore) {
      chore = next;
      choreTime = 0;
    }
    choreTime += dt;
    const t = elapsed;
    // Pours a while at each pot, then moves on to the next.
    if (chore === "water")
      choreSpots.water = waterSpots[still ? 0 : Math.floor(choreTime / 6) % waterSpots.length];
    const [sx, sz, facing] = choreSpots[chore];
    spot.set(sx, gardener.position.y, sz);
    const away = gardener.position.distanceTo(spot);
    // Walk over before starting a chore; snap there when motion is off.
    if (still || away < 0.02) {
      gardener.position.copy(spot);
      walking = 0;
    } else {
      const stepLength = Math.min(away, dt * 0.38);
      const heading = Math.atan2(spot.x - gardener.position.x, spot.z - gardener.position.z);
      gardener.position.x += Math.sin(heading) * stepLength;
      gardener.position.z += Math.cos(heading) * stepLength;
      gardener.rotation.y = turnToward(gardener.rotation.y, heading, dt * 6);
      walking = 1;
    }
    if (!walking) gardener.rotation.y = still ? facing : turnToward(gardener.rotation.y, facing, dt * 4);
    const seated = !walking && (chore === "read" || chore === "shelter" || chore === "sleep");
    const reading = seated && chore !== "sleep";
    const base = walking
      ? poses.stand
      : chore === "sleep"
        ? poses.lie
        : reading
          ? poses.sit
          : poses[chore as "water" | "hang"];
    for (let i = 0; i < base.length; i++) goalPose[i] = base[i];
    // A little life on top of each pose.
    if (walking) {
      const swing = Math.sin(t * 9) * 0.55;
      goalPose[6] = swing;
      goalPose[7] = -swing;
      goalPose[8] = Math.max(0, -swing) * 0.8;
      goalPose[9] = Math.max(0, swing) * 0.8;
      goalPose[2] = -swing * 0.6;
      goalPose[3] = swing * 0.6;
      goalPose[10] = 0.3 + Math.abs(Math.cos(t * 9)) * 0.012;
    } else if (reading) {
      // Eyes down the page, and now and then a page turned.
      goalPose[1] += Math.sin(t * 0.6) * 0.05;
      goalPose[4] -= Math.max(0, Math.sin(t * 0.45) - 0.92) * 6;
    } else if (chore === "water") {
      goalPose[2] += Math.sin(t * 1.4) * 0.12;
    } else if (chore === "hang") {
      const reach = Math.sin(t * 2.2);
      goalPose[2] += reach * 0.2;
      goalPose[3] -= reach * 0.2;
    }
    const ease = still ? 1 : Math.min(1, dt * 5);
    for (let i = 0; i < pose.length; i++) pose[i] = lerp(pose[i], goalPose[i], ease);
    const breath = chore === "sleep" && !walking ? Math.sin(t * 1.3) * 0.03 : Math.sin(t * 2) * 0.01;
    spine.rotation.x = pose[0];
    spine.scale.set(1, 1 + breath, 1 + breath);
    neck.rotation.set(pose[1], 0, chore === "sleep" && !walking ? 0.3 : 0);
    arms[0].shoulder.rotation.set(pose[2], 0, -0.08);
    arms[1].shoulder.rotation.set(pose[3], 0, 0.08);
    arms[0].elbow.rotation.x = pose[4];
    arms[1].elbow.rotation.x = pose[5];
    legs[0].hip.rotation.set(pose[6], 0, 0.04);
    legs[1].hip.rotation.set(pose[7], 0, -0.04);
    legs[0].knee.rotation.x = pose[8];
    legs[1].knee.rotation.x = pose[9];
    hips.position.y = pose[10];
    gardener.rotation.x = pose[11];
    gardener.position.y = roofY + pose[12];
    gardener.updateMatrixWorld(true);
    // The book is held open to read, shut on the chest asleep, and otherwise
    // left on the table.
    if (seated) {
      arms[0].hand.getWorldPosition(handPoint);
      arms[1].hand.getWorldPosition(spoutPoint);
      world.worldToLocal(handPoint.add(spoutPoint).multiplyScalar(0.5));
      book.position.copy(handPoint);
      book.position.y += chore === "sleep" ? 0.01 : 0.03;
      book.rotation.set(chore === "sleep" ? 0 : -0.95, gardener.rotation.y, 0, "YXZ");
    } else {
      book.position.set(table.x - 0.08, 5.34, table.z);
      book.rotation.set(0, 0.4, 0);
    }
    // Open in a shallow V to read; otherwise the right half folds shut over the left.
    bookHalves[0].rotation.z = reading ? -0.3 : 0;
    bookHalves[1].rotation.z = reading ? 0.3 : Math.PI - 0.06;
    // The can: in hand while watering, by the planter otherwise.
    const pouring = chore === "water" && !walking;
    if (pouring) {
      arms[0].hand.getWorldPosition(handPoint);
      world.worldToLocal(handPoint);
      can.position.set(handPoint.x, handPoint.y - 0.13, handPoint.z);
      can.rotation.set(0.55 + Math.sin(t * 1.4) * 0.12, gardener.rotation.y, 0, "YXZ");
    } else if (chore === "water") {
      arms[0].hand.getWorldPosition(handPoint);
      world.worldToLocal(handPoint);
      can.position.set(handPoint.x, handPoint.y - 0.13, handPoint.z);
      can.rotation.set(0, gardener.rotation.y, 0, "YXZ");
    } else {
      can.position.set(-0.72, roofY, -1.5);
      can.rotation.set(0, -0.6, 0);
    }
    can.updateMatrixWorld(true);
    // Water falls from the spout in a short arc.
    const water = drops.geometry.attributes.position as T.BufferAttribute;
    canSpout.getWorldPosition(spoutPoint);
    world.worldToLocal(spoutPoint);
    const forward = gardener.rotation.y;
    for (let i = 0; i < 8; i++) {
      const k = (t * 1.6 + i / 8) % 1;
      water.setXYZ(
        i,
        spoutPoint.x + Math.sin(forward) * k * 0.06,
        spoutPoint.y - k * k * 0.32,
        spoutPoint.z + Math.cos(forward) * k * 0.06,
      );
    }
    water.needsUpdate = true;
    drops.visible = pouring && !still;
    // Washing appears piece by piece while it's hung, and stays out while sunny.
    const pieces = !sunnyLine()
      ? 0
      : chore === "hang"
        ? still
          ? 4
          : walking
            ? 0
            : Math.min(4, Math.floor(choreTime / 2.5) + 1)
        : 4;
    cloth.count = pieces;
    for (let i = 0; i < pieces; i++) {
      temp.position.set(1.32, 5.785, lineZ[i]);
      temp.rotation.set(0, 0, Math.sin(t * 1.3 + i) * 0.12 * (1 - weatherCloud));
      temp.scale.setScalar(1);
      temp.updateMatrix();
      cloth.setMatrixAt(i, temp.matrix);
    }
    cloth.instanceMatrix.needsUpdate = true;
    cloth.visible = pieces > 0;
  }
  function turnToward(from: number, to: number, step: number) {
    let d = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (d < -Math.PI) d += Math.PI * 2;
    return Math.abs(d) <= step ? to : from + Math.sign(d) * step;
  }

  // Sandy all year; the winter coat is a little paler.
  const fennecColors: Record<Season, number> = {
    spring: 0xd9b98a,
    summer: 0xdcbc86,
    autumn: 0xcfaa78,
    winter: 0xe4cda6,
  };
  function updateLife(dt: number, life: number) {
    const day = 1 - night;
    const dry = 1 - Math.min(weatherPrecip * 1.4, 1);
    lifeMaterials.forEach((m) => (m.opacity = life));
    berryMaterial.opacity = life * flowerAmount[season] * (season === "autumn" ? 2 : 1);
    birdMaterial.opacity =
      life * day * dry * (season === "winter" ? 0.6 : 1) * (1 - fogAmount * 0.7);
    fennecFur.opacity = fennecPale.opacity = fennecDark.opacity = life * dry;
    fennecFur.emissiveIntensity = fennecPale.emissiveIntensity = night * 0.3;
    lifeMaterials.forEach((m) => (m.visible = m.opacity > 0.01));
    // Nothing alive is drawn yet: the animals wait where they are.
    if (life <= 0.01) return;
    const t = elapsed;
    birds.forEach((b, i) => {
      const u = b.userData;
      if (season === "winter" && i > 3) b.visible = false;
      else b.visible = birdMaterial.visible;
      const a = t * 0.16 + u.phase;
      b.position.set(
        Math.cos(a) * u.radius,
        u.height + Math.sin(t * 0.7 + i) * 0.25,
        Math.sin(a) * u.radius * 0.8,
      );
      b.rotation.set(0, -a, Math.sin(a) * 0.15);
      const flap = Math.sin(t * u.flap + i) * 0.55;
      b.children[1].rotation.z = flap;
      b.children[2].rotation.z = -flap;
    });
    ducks.forEach((d, i) => {
      const u = d.userData;
      // Ducks keep still at night.
      const s = t * u.speed * (0.25 + 0.75 * day);
      const z = 2.3 + Math.sin(s + u.phase) * 1.4;
      const dz = Math.cos(s + u.phase);
      const x = 0.01 + Math.sin(s * 2.3 + i) * 0.28 + (i - 1) * 0.12;
      d.position.set(x, 0.505 + Math.sin(t * 2.2 + i) * 0.008, z);
      d.rotation.y = dz >= 0 ? 0 : Math.PI;
      d.rotation.z = Math.sin(t * 1.7 + i) * 0.05;
    });
    fennecs.forEach((r) => {
      // A fennec visiting a new tree follows its own steps (updateVisitor).
      if (visit?.fennec === r) return;
      const u = r.userData;
      const legs = u.legs as T.Mesh[],
        tail = u.tail as T.Group;
      if (u.t >= 1) {
        u.rest -= dt;
        if (u.rest <= 0) {
          nextTrot(r);
          u.rest = 1.5 + random() * 3.5;
        }
        // An ear twitch and a lazy tail sway while sitting.
        (u.ear as T.Mesh).rotation.x =
          -0.15 + Math.max(0, Math.sin(t * 3 + u.rest)) * 0.25;
        legs.forEach((l) => (l.rotation.x = 0));
        tail.rotation.set(-2.1, Math.sin(t * 0.8 + u.rest) * 0.25, 0);
        return;
      }
      const from = u.from as T.Vector3,
        to = u.to as T.Vector3;
      const distance = from.distanceTo(to);
      const strides = Math.max(1, Math.round(distance / 0.2));
      u.t = Math.min(1, u.t + dt / (strides * 0.26));
      const k = u.t * strides;
      const frac = k - Math.floor(k);
      r.position.lerpVectors(from, to, u.t);
      r.position.y = from.y + Math.abs(Math.sin(Math.PI * 2 * frac)) * 0.02;
      r.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
      // A trot: diagonal legs swing together, the tail held out behind.
      const swing = Math.sin(Math.PI * 2 * frac) * 0.6;
      legs.forEach((l, i) => (l.rotation.x = i === 0 || i === 3 ? swing : -swing));
      tail.rotation.set(-1.75, 0, 0);
    });
    // The cat breathes and its tail drifts.
    catBody.scale.y = 1 + Math.sin(t * 1.6) * 0.04;
    catTail.rotation.y = 0.6 + Math.sin(t * 0.7) * 0.35;
  }

  /* Snow settles on the foliage over a few seconds and melts more slowly.
     Dark shades keep some colour, so trees read as snow over leaves. */
  const snowColor = new T.Color(0xeef3f2);
  const snowWeight: Partial<Record<ColorName, number>> = {
    leaf: 0.78,
    leafLight: 0.92,
    leafDark: 0.5,
    grass: 0.9,
    flower: 0.8,
    coral: 0.8,
  };
  const plantSnowWeight = [0.82, 0.55, 0.92, 0.55];
  function paintFoliage() {
    const palette = seasonColors[season];
    const snow = (m: T.MeshStandardMaterial, hex: number, weight: number) =>
      m.color.setHex(hex).lerp(snowColor, weight * snowCover);
    materials.forEach(({ material, key }) => {
      const hex = palette[key];
      if (hex !== undefined) snow(material, hex, snowWeight[key] ?? 0);
    });
    snow(bushMaterials[0], palette.leaf!, snowWeight.leaf!);
    snow(bushMaterials[1], palette.leafDark!, snowWeight.leafDark!);
    plantLeaves.forEach((m, i) => snow(m, palette.plants[i], plantSnowWeight[i]));
    const lying = snowCover > 0.35;
    if (lying !== snowLying) {
      snowLying = lying;
      paintLitter();
    }
  }
  function applySeason() {
    const palette = seasonColors[season];
    paintFoliage();
    berryMaterial.color.setHex(season === "autumn" ? 0xb8302a : palette.flower!);
    fennecFur.color.setHex(fennecColors[season]);
    // Litter positions are prepared in yielding batches before the renderer starts.
    paintLitter();
    fallColor.value.setHex(season === "spring" ? 0xf4c3d5 : 0xd2812f);
    styled.stale = true;
    invalidate();
  }
  await checkpoint("renderer-state");
  let targetProgress = 0,
    progress = 0,
    paused = false,
    reduced = false,
    // Ambient life (see setAmbient); off during a guided reading hold.
    ambient = true,
    // Frames a second for ambient life alone (see setFrameCap); 0 is no cap.
    ambientCap = 0,
    // True from a change of goals or a snap until the garden has settled.
    settling = false,
    visible = true,
    rotation = 0,
    rotationTarget = 0,
    frame = 0,
    // -1 after the loop has slept: its next frame restarts the clock.
    last = -1,
    elapsed = 0,
    disposed = false,
    // The loop starts once the garden is built (see the end of createGarden).
    constructed = false,
    dirty = true;
  // What the materials and the camera were last set from (see render).
  const styled = { progress: NaN, snow: NaN, fog: NaN, night: NaN, shadow: NaN, stale: true };
  const framed = new Float64Array(19).fill(NaN);
  /* The loop runs only while there is something to draw. It stops off screen,
     in a hidden tab, and once a paused or unfinished garden has settled; any
     change wakes it. */
  function wake() {
    if (!frame && !disposed && constructed) frame = requestAnimationFrame(render);
  }
  function invalidate() {
    dirty = true;
    wake();
  }
  const settleListeners = new Set<() => void>();
  // Waiting for the next drawn frame (see nextFrame).
  let frameWaiters: (() => void)[] = [];
  // The world is drawn smaller and flatter on the sketch; it reaches full size by Build.
  function worldScaleAt(p: number, out: T.Vector3) {
    const s = lerp(0.77, 1, smooth(0, 0.62, p));
    return out.set(s, s * lerp(0.72, 1, smooth(0.1, 0.55, p)), s);
  }
  const onVisibility = () => {
    if (!document.hidden) wake();
  };
  document.addEventListener("visibilitychange", onVisibility);
  /* Quality: how the built garden is drawn. Full draws crisp shadows and smooth
     adaptive resolution; Light caps at 30 fps with a smaller shadow map that
     redraws only when shadow-casting geometry changes. */
  let light = false,
    shadowEvery = 4,
    shadowDirty = true,
    baseDpr = 1,
    dprScale = 1,
    slowStreak = 0,
    fastStreak = 0;
  // Meshes too small for their shadow to matter at island scale: birds,
  // gardener limbs, tiny props. Collected once the garden is built.
  const smallCasters: T.Mesh[] = [];
  function applyDpr() {
    const floor = (devicePixelRatio || 1) >= 1.5 ? 1.0 : 0.85;
    const next = Math.round(Math.max(floor, baseDpr * dprScale) * 20) / 20;
    if (Math.abs(renderer.getPixelRatio() - next) > 0.04) {
      renderer.setPixelRatio(next);
      framed.fill(NaN);
    }
  }
  function applyQuality(value: Quality) {
    light = value === "light";
    baseDpr = Math.min(devicePixelRatio || 1, light ? 1.15 : 1.35);
    dprScale = 1;
    slowStreak = 0;
    fastStreak = 0;
    applyDpr();
    // In Full, slowly moving animals/gardener/drones recast shadows every 4th
    // frame (adaptive up to 6 under load); camera pans/zooms skip shadow passes.
    shadowEvery = light || lite ? Infinity : 4;
    const size = light ? 768 : 1024;
    if (sun.shadow.mapSize.x !== size) {
      sun.shadow.mapSize.set(size, size);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    smallCasters.forEach((m) => (m.castShadow = false));
    shadowDirty = true;
    container.dataset.quality = value;
    invalidate();
  }
  let darkTheme = false;
  let drawIn = 0;
  let hour = 13;
  let night = 0;
  const focusPoint = new T.Vector3(0, 2.4, 0);
  const focusTarget = new T.Vector3(0, 2.4, 0);
  // focusZoom is how much closer the camera gets at full focus (0.4: 1.4x).
  let focusAmount = 0,
    focusGoal = 0,
    focusZoom = 0.4,
    focusZoomGoal = 0.4,
    shift = new T.Vector2(),
    shiftGoal = new T.Vector2();
  // How much of its usual size the garden is drawn at, to fit beside the controls.
  let room = 1,
    roomGoal = 1;
  // The band the garden is framed in: top and bottom, as fractions.
  const view = new T.Vector2(0, 1),
    viewGoal = new T.Vector2(0, 1);
  // The visitor's zoom, and how far they have moved the garden, as
  // fractions of the view. They follow the fingers closely.
  let userZoom = 1,
    userZoomGoal = 1;
  const pan = new T.Vector2(),
    panGoal = new T.Vector2();
  function clampPan() {
    // Enough to bring any edge of the garden to the middle, no further.
    const limit = 0.15 + 0.5 * (userZoomGoal - 1);
    panGoal.clampScalar(-limit, limit);
  }
  let renderMs = 0;
  /* What drawing costs the visitor's device: main-thread time for every frame
     drawn (animation updates included) and, where the browser exposes GPU
     timer queries, the GPU time of the render itself. Not every frame gets a
     query, so the GPU total scales the measured mean to all frames. */
  let workMs = 0,
    framesDrawn = 0,
    gpuSum = 0,
    gpuSamples = 0,
    gpuFrameMs = 0;
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const gpuTimer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  const gpuPending: WebGLQuery[] = [];
  function readGpuTimers() {
    if (!gpuTimer) return;
    // A disjoint event (power state, context switch) spoils every query in flight.
    const disjoint = gl.getParameter(gpuTimer.GPU_DISJOINT_EXT);
    while (gpuPending.length) {
      const query = gpuPending[0];
      if (!disjoint && !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) break;
      gpuPending.shift();
      if (!disjoint) {
        const ms = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
        gpuSum += ms;
        gpuSamples++;
        gpuFrameMs = lerp(gpuFrameMs || ms, ms, 0.1);
      }
      gl.deleteQuery(query);
    }
  }
  let shadowStrength = 1;
  let fogAmount = 0,
    fogTarget = 0;
  const mist = new T.Fog(0xf1f2ee, 30, 60);
  let weatherCloud = 0,
    weatherPrecip = 0;
  // How white the foliage is under snow (0–1), and where it is heading.
  let snowCover = 0,
    snowGoal = 0;
  const observer = new IntersectionObserver(
    (entries) => {
      visible = entries[0].isIntersecting;
      invalidate();
    },
    { rootMargin: "80px" },
  );
  observer.observe(container);
  let width = 1,
    height = 1;
  const labelSizes: LabelSizeCache = new Map();
  const resize = () => {
    width = container.clientWidth;
    height = container.clientHeight;
    labelSizes.clear();
    renderer.setSize(width, height);
    shadowDirty = true;
    invalidate();
    // Resizing clears the canvas. Draw again in this same frame (the observer
    // runs after layout, before paint), so a new host size or a rotation
    // never shows one blank frame.
    if (constructed && !disposed) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = -1;
      render(performance.now());
    }
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();
  // The light set is the warm-paper sketchbook (P1): graphite rather than a
  // cool grey, so the opening drawing holds on ivory #f5f0e5 at phone size.
  const pencilColor = new T.Color(0x605f59),
    blueColor = new T.Color(0x447cba),
    finalColor = new T.Color(0x7b8277);
  const projected = new T.Vector3();
  const anchors = new Map<HTMLElement, [number, number]>();
  let labelFence: LabelFence = { top: 0, right: 0, bottom: 0, left: 0 };
  const { areobot, innovation, mcpfs } = gamePlots;
  const points: Record<string, T.Vector3> = {
    areobot: new T.Vector3(areobot.x, 2.28, areobot.z),
    innovation: new T.Vector3(innovation.x, 0.93, innovation.z + 0.44),
    mcpfs: new T.Vector3(mcpfs.x + 0.36, 0.88, mcpfs.z + 0.36),
    "mcq-scan": new T.Vector3(tileX, 1.95, siteZ),
    leastward: new T.Vector3(tileX, 1.9, gateZ),
    whisperbook: new T.Vector3(3.35, 3.06, -0.65),
    wattch: new T.Vector3(-3.55, 2.22, 0.2),
    about: new T.Vector3(0.08, 5.79, -1.9),
    contact: new T.Vector3(2.05, 1.89, 3.15),
  };
  // Each project frames directly into its landmark architecture at clear spotlight scale.
  const rooms: Record<string, { at: T.Vector3; zoom: number }> = {
    areobot: { at: new T.Vector3(areobot.x, 1.24, areobot.z), zoom: 2.21 },
    innovation: { at: new T.Vector3(innovation.x, 1.05, innovation.z), zoom: 2.48 },
    mcpfs: { at: new T.Vector3(mcpfs.x, 1.1, mcpfs.z), zoom: 2.46 },
    "mcq-scan": { at: new T.Vector3(tileX, 1.25, siteZ), zoom: 1.85 },
    leastward: { at: new T.Vector3(tileX, 1.2, gateZ), zoom: 1.85 },
    whisperbook: { at: new T.Vector3(3.35, 1.65, -0.65), zoom: 1.7 },
    wattch: { at: new T.Vector3(-3.5, 1.45, 0.25), zoom: 1.8 },
    about: { at: new T.Vector3(0.08, 3.05, -1.8), zoom: 0.95 },
    contact: { at: new T.Vector3(2.2, 1.15, 3.25), zoom: 1.5 },
  };
  /* A building answers being active, pointed at, or focused: a luminous ground ring
     plus a soft spotlight overhead so the eye goes straight to that landmark. */
  const hoverRadius: Record<string, number> = {
    areobot: 1.41,
    innovation: 1.45,
    mcpfs: 0.85,
    "mcq-scan": 1.32,
    leastward: 1.28,
    whisperbook: 1.58,
    wattch: 1.52,
    about: 1.72,
    contact: 1.18,
  };
  const hoverFloorY: Partial<Record<string, number>> = {
    whisperbook: 0.9,
    about: 0.52,
  };
  const hoverLineMaterial = new T.MeshBasicMaterial({
    color: 0xffd892,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const hoverGlowMaterial = new T.MeshBasicMaterial({
    color: 0xffd28a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const hoverMark = new T.Group();
  hoverMark.add(
    new T.Mesh(new T.RingGeometry(0.94, 1, 64).rotateX(-Math.PI / 2), hoverLineMaterial),
    new T.Mesh(new T.CircleGeometry(1, 48).rotateX(-Math.PI / 2), hoverGlowMaterial),
  );
  hoverMark.traverse((o) => (o.renderOrder = 4));
  hoverMark.visible = false;
  world.add(hoverMark);
  let hoverSpot: string | null = null,
    hoverGlow = 0;
  function placeHover(spot: string) {
    const p = rooms[spot]?.at ?? points[spot];
    const ground = hoverFloorY[spot] ?? groundAt(p.x, p.z);
    const y = (Number.isFinite(ground) ? ground : 0.16) + 0.03;
    hoverMark.position.set(p.x, y, p.z);
    hoverMark.scale.setScalar(hoverRadius[spot] ?? 1);
    if (focusLight) focusLight.position.set(p.x, y + 2.35, p.z);
  }
  // Centred slightly lower to reveal the sculpted floating rock keel & shards above the dock.
  const lookDefault = new T.Vector3(0.52, 0.72, 1.36);
  const sunColor = new T.Color();
  function applyLight() {
    // 6:00 sunrise, 13:00 high sun, 20:00 sunset.
    const arc = T.MathUtils.clamp((hour - 6) / 14, 0, 1);
    const height = Math.sin(arc * Math.PI);
    night = smooth(19.2, 21.5, hour) + (1 - smooth(5, 6.6, hour));
    night = T.MathUtils.clamp(night, 0, 1);
    // The sun never drops low enough to throw shadows off the sheet.
    sun.position.set(lerp(-9, 9, arc), 8 + height * 8, lerp(9, 6, height));
    const overcast = weatherCloud * 0.6 + weatherPrecip * 0.25;
    shadowStrength =
      (0.35 + 0.65 * height) * (1 - night * 0.7) * (1 - overcast * 0.9);
    sunColor.setHex(0xff9d5c).lerp(new T.Color(0xffefd4), smooth(0, 0.55, height));
    sunColor.lerp(new T.Color(0x9fb4e8), night);
    sun.color.copy(sunColor);
    sun.intensity =
      (0.9 + 2.4 * height) * (1 - night * 0.59) * (1 - overcast * 0.7);
    sunColor.lerp(new T.Color(0xdfe5ec), overcast * 0.6);
    sun.color.copy(sunColor);
    sky.intensity = (1.4 + 1.1 * height) * (1 - night * 0.25);
    sky.color.setHex(0xf7fbff).lerp(new T.Color(0xa6b8eb), night);
    sky.groundColor.setHex(0x839073).lerp(new T.Color(0x485474), night);
    fillLight.intensity = 0.7 * (1 - night * 0.6);
    shadowDirty = true;
    invalidate();
  }
  applyLight();
  const onLost = (event: Event) => {
    event.preventDefault();
    // Queries die with the context.
    gpuPending.length = 0;
    container.dispatchEvent(new Event("garden-context-lost"));
    hotspots.forEach((h) => {
      h.style.visibility = "hidden";
      h.tabIndex = -1;
    });
  };
  const onRestored = () => {
    container.dispatchEvent(new Event("garden-context-restored"));
    hotspots.forEach((h) => (h.style.visibility = ""));
    styled.stale = true;
    shadowDirty = true;
    framed.fill(NaN);
    invalidate();
  };
  renderer.domElement.addEventListener("webglcontextlost", onLost);
  renderer.domElement.addEventListener("webglcontextrestored", onRestored);
  let firstRender = true,
    restored = false;
  // What the materials, outlines and camera were last set from. Each is
  // updated only when one of its inputs changes.
  let drawnShown = -1;
  const look = new T.Vector3();
  const frameInputs = new Float64Array(19);
  function cameraMoved(drawn: number) {
    const k = frameInputs;
    k[0] = width; k[1] = height; k[2] = view.x; k[3] = view.y;
    k[4] = shift.x; k[5] = shift.y; k[6] = focusAmount; k[7] = focusZoom;
    k[8] = userZoom; k[9] = pan.x; k[10] = pan.y; k[11] = focusPoint.x;
    k[12] = focusPoint.y; k[13] = focusPoint.z; k[14] = progress; k[15] = drawn;
    k[16] = rotation; k[17] = renderer.getPixelRatio(); k[18] = room;
    let moved = false;
    for (let i = 0; i < k.length; i++)
      if (k[i] !== framed[i]) {
        framed[i] = k[i];
        moved = true;
      }
    return moved;
  }
  function styleStale() {
    return (
      styled.stale ||
      styled.progress !== progress ||
      styled.snow !== snowCover ||
      styled.fog !== fogAmount ||
      styled.night !== night ||
      styled.shadow !== shadowStrength
    );
  }
  // Data attributes are only written when their text changes.
  const shown: Record<string, string> = {};
  function show(key: string, value: string) {
    if (shown[key] === value) return;
    shown[key] = value;
    container.dataset[key] = value;
  }
  let shadowFrame = 0;
  // Shadow-casting geometry that actually moves (excludes pure camera pans/zooms/focuses).
  function shadowMoving() {
    return (
      (Math.abs(targetProgress - progress) > 0.0001 && (progress < 0.66 || targetProgress < 0.66)) ||
      Math.abs(rotationTarget - rotation) > 0.0001 ||
      planted.some((p) => p.age < 1)
    );
  }
  // Whether anything is still on its way to a goal (ambient life aside).
  function moving() {
    return (
      Math.abs(targetProgress - progress) > 0.0001 ||
      Math.abs(rotationTarget - rotation) > 0.0001 ||
      Math.abs(focusGoal - focusAmount) > 0.0005 ||
      Math.abs(focusZoomGoal - focusZoom) > 0.0005 ||
      // The camera's aim point eases with shift and room; without it a held
      // garden could sleep (and report settled) a few pixels short.
      focusPoint.distanceTo(focusTarget) > 0.0005 ||
      Math.abs(fogTarget - fogAmount) > 0.002 ||
      shift.distanceTo(shiftGoal) > 0.0005 ||
      Math.abs(roomGoal - room) > 0.0005 ||
      view.distanceTo(viewGoal) > 0.0005 ||
      Math.abs(userZoomGoal - userZoom) > 0.0005 ||
      pan.distanceTo(panGoal) > 0.0005 ||
      Math.abs(snowGoal - snowCover) > 0.001 ||
      roomsSettling() ||
      planted.some((p) => p.age < 1) ||
      // A fennec's visit to a new tree: a held garden draws it to its end.
      visit !== null
    );
  }
  function render(now: number) {
    frame = 0;
    if (disposed) return;
    if (!visible || document.hidden) {
      last = -1;
      return;
    }
    const changed = moving();
    // Light drawing keeps to 30 frames a second, and ambient life on its own
    // (nothing moving to a goal, nothing newly changed) to its cap.
    const rate = light ? 30 : ambientCap && !changed && !dirty && drawIn >= 1 ? ambientCap : 0;
    if (rate && last >= 0 && now - last < 1000 / rate - 4) {
      wake();
      return;
    }
    // The first frame after a sleep starts the clock again instead of jumping.
    const frameGap = last < 0 ? 0 : now - last;
    const dt = last < 0 ? 0 : Math.min(frameGap / 1000, 0.05);
    last = now;
    if (drawIn < 1) {
      drawIn = reduced || paused ? 1 : Math.min(1, drawIn + dt / 3.2);
      dirty = true;
    }
    // Settling is reported once, from the first frame with nothing left to move.
    if (changed || drawIn < 1) settling = true;
    else if (settling) {
      settling = false;
      settleListeners.forEach((f) => queueMicrotask(f));
    }
    // Paused, held, or before the garden is built, a settled garden sleeps.
    if ((paused || !ambient || progress < 0.5) && !changed && !dirty) {
      last = -1;
      return;
    }
    wake();
    // Adaptive dynamic resolution guard: when the visitor's machine is heavily
    // loaded during uncapped active animation, scale pixelRatio smoothly down
    // so transitions and exploration remain responsive without rebuilding geometry.
    if (!light && !reduced && !rate && framesDrawn > 20 && frameGap > 0) {
      if (frameGap > 42) {
        slowStreak++;
        fastStreak = 0;
        if (slowStreak >= 8 && dprScale > 0.72) {
          dprScale = Math.max(0.72, dprScale - 0.14);
          applyDpr();
          slowStreak = 0;
        }
      } else if (frameGap < 22 && dprScale < 1) {
        fastStreak++;
        slowStreak = 0;
        if (fastStreak >= 45) {
          dprScale = Math.min(1, dprScale + 0.14);
          applyDpr();
          fastStreak = 0;
        }
      } else {
        slowStreak = 0;
      }
    }
    dirty = false;
    const work = performance.now();
    // A rebuilt garden opens where the one it replaces was.
    if (firstRender && restored) {
      progress = targetProgress;
      focusAmount = focusGoal;
      focusZoom = focusZoomGoal;
      focusPoint.copy(focusTarget);
    }
    const progEase = reduced ? 1 : damp(7.2, dt);
    progress = lerp(progress, targetProgress, progEase);
    if (Math.abs(targetProgress - progress) <= 0.0001) progress = targetProgress;
    rotation = lerp(rotation, rotationTarget, reduced ? 1 : damp(4.5, dt));
    if (Math.abs(rotationTarget - rotation) <= 0.0001) rotation = rotationTarget;
    // Ambient life keeps its own clock; it stops while paused or held.
    const resting = paused || !ambient;
    if (!resting) elapsed += dt;
    const ease = reduced ? 1 : damp(4.0, dt);
    // The drawing starts in its frame, where the loading still was, rather
    // than sliding over from the centre.
    if (firstRender) {
      shift.copy(shiftGoal);
      room = roomGoal;
      view.copy(viewGoal);
    }
    focusAmount = lerp(focusAmount, focusGoal, ease);
    focusZoom = lerp(focusZoom, focusZoomGoal, ease);
    shift.lerp(shiftGoal, ease);
    room = lerp(room, roomGoal, ease);
    view.lerp(viewGoal, ease);
    const quick = reduced ? 1 : damp(14, dt);
    userZoom = lerp(userZoom, userZoomGoal, quick);
    pan.lerp(panGoal, quick);
    focusPoint.lerp(focusTarget, ease);
    const drawn = drawIn * drawIn * (3 - 2 * drawIn);
    if (drawn !== drawnShown) {
      drawnShown = drawn;
      const count = outlines.geometry.attributes.position.count;
      outlines.geometry.setDrawRange(0, Math.floor((count * drawn) / 2) * 2);
    }
    timeUniform.value = elapsed;
    // The story holds at 0, 0.33, 0.66 and 1. Each stage is complete by its
    // hold: blue lines by 0.3, stone and water by 0.64, and only then life.
    const life = smooth(0.69, 0.96, progress);
    lifeUniform.value = paused ? 0 : life;
    const blueprint = smooth(0.07, 0.3, progress),
      solid = smooth(0.35, 0.6, progress);
    // Only redraw the directional shadow map once solids appear and shadow-casting
    // geometry actually changed (or periodically for slowly moving life).
    const effectiveShadowEvery = dprScale < 0.95 ? Math.max(shadowEvery, 6) : shadowEvery;
    if (solid >= 0.04 && (shadowDirty || shadowMoving() || (!resting && ++shadowFrame >= effectiveShadowEvery))) {
      shadowFrame = 0;
      shadowDirty = false;
      renderer.shadowMap.needsUpdate = true;
    }
    worldScaleAt(progress, world.scale);
    world.rotation.y = rotation;
    // Serene, slow floating-island drift in normal motion; rests cleanly at 0 when paused or reduced.
    world.position.y = resting || reduced ? 0 : Math.sin(elapsed * 0.42) * 0.06 * solid;
    if (solid > 0.01) updateShards(resting || reduced ? 0 : elapsed, solid);
    if (snowCover !== snowGoal) {
      const step = snowGoal - snowCover;
      snowCover =
        reduced || paused
          ? snowGoal
          : snowCover + T.MathUtils.clamp(step, -dt * 0.12, dt * 0.3);
      paintFoliage();
    }
    fogAmount = lerp(fogAmount, fogTarget, reduced ? 1 : damp(1.6, dt));
    if (fogAmount > 0.002) {
      scene.fog = mist;
      mist.near = lerp(30, 9.5, fogAmount);
      mist.far = lerp(60, 27, fogAmount);
    } else scene.fog = null;
    if (styleStale()) {
      styled.stale = false;
      styled.progress = progress;
      styled.snow = snowCover;
      styled.fog = fogAmount;
      styled.night = night;
      styled.shadow = shadowStrength;
      materials.forEach(({ material, flora, glass, key }) => {
        const bloom =
          key === "flower" || key === "coral" ? flowerAmount[season] : 1;
        fade(material, flora ? life * bloom : solid * (glass ? 0.38 : 1));
      });
      fade(plantMaterial, solid);
      fade(shardMaterial, solid);
      plantLeaves.forEach((m) => fade(m, life));
      lineMaterial.color
        .copy(pencilColor)
        .lerp(blueColor, blueprint)
        .lerp(finalColor, solid);
      // On warm paper the pencil needs more weight than the old 0.21 to read
      // in a 45vh phone slot (P1 stills); the night set is unchanged.
      lineMaterial.opacity =
        lerp(darkTheme ? 0.38 : 0.44, darkTheme ? 0.85 : 0.66, blueprint) *
        (1 - solid * 0.92);
      stickMaterial.color.copy(lineMaterial.color);
      stickMaterial.opacity = lineMaterial.opacity * (1 - solid);
      stickMaterial.visible = stickMaterial.opacity > 0.003;
      ghostMaterial.opacity = 0.055 * (1 - blueprint);
      ghostMaterial.visible = ghostMaterial.opacity > 0.003;
      guideMaterial.opacity =
        smooth(0.06, 0.3, progress) * (1 - smooth(0.45, 0.62, progress)) * 0.38;
      guideMaterial.visible = guideMaterial.opacity > 0.003;
      guides.visible = guideMaterial.visible;
      shadowMaterial.opacity = solid * 0.15 * shadowStrength;
      waterfallLip.material.opacity = solid;
      waterfallLip.visible = solid > 0.003;
      waterMaterial.uniforms.uOpacity.value = smooth(0.46, 0.63, progress);
      waterMaterial.visible = waterMaterial.uniforms.uOpacity.value > 0.003;
      const glow = night * solid;
      lanternLights.forEach((l) => (l.intensity = glow * 5.2));
      glowMaterial.opacity = glow * 0.95;
      glowMaterial.visible = glow > 0.01;
      fireflyOpacity.value = night * life;
      fireflyMaterial.visible = fireflyOpacity.value > 0.003;
      butterflyMaterial.opacity =
        life * (season === "summer" || season === "spring" ? 1 - snowCover : 0);
      butterflyMaterial.visible = butterflyMaterial.opacity > 0.003;
      litterMaterial.opacity = life;
      litterMaterial.visible = life > 0.01;
      fallOpacity.value =
        life *
        (season === "autumn" ? 0.95 : season === "spring" ? 0.85 : 0) *
        (1 - fogAmount * 0.65) *
        (1 - snowCover);
      fallMaterial.visible = fallOpacity.value > 0.003;
      waterfallOpacity.value = smooth(0.52, 0.64, progress);
      waterfallMaterial.visible = rippleMaterial.visible = waterfallOpacity.value > 0.003;
      droneBodyMaterial.opacity = life;
      droneTrimMaterial.opacity = life;
      rotorMaterial.opacity = life * 0.21;
      droneBodyMaterial.visible = droneTrimMaterial.visible = rotorMaterial.visible = life > 0.003;
      droneBodyMaterial.emissiveIntensity = night * 0.5;
      droneTrimMaterial.emissiveIntensity = night * 0.35;
      navOpacity.value = life * (0.3 + 0.7 * night);
      navMaterial.visible = navOpacity.value > 0.003;
      // The blueprint outline, and at night a pale rim around the shell.
      droneLineMaterial.opacity =
        smooth(0.15, 0.3, progress) * (1 - life) * 0.46 + life * night * 0.55;
      droneLineMaterial.visible = droneLineMaterial.opacity > 0.003;
      const dronesShown = life > 0.003 || droneLineMaterial.visible;
      drones.forEach((d) => (d.visible = dronesShown));
    }
    if (life > 0.01 || blueprint > 0.01) {
      drones.forEach((drone, i) => {
        const phase = elapsed * 0.065 * life + i * 2.08;
        drone.position.set(
          Math.cos(phase) * (3.6 + i * 0.22),
          3.35 + i * 0.62 + Math.sin(phase * 2 + i) * 0.16,
          Math.sin(phase) * (2.95 + i * 0.2),
        );
        drone.rotation.set(
          Math.sin(phase * 2) * 0.04 * life,
          -phase + 0.5,
          Math.cos(phase) * 0.055 * life,
        );
      });
    }
    updateRooms(dt, solid, drawn, blueprint);
    updateLife(resting || reduced ? 0 : dt, life);
    // The gardener is only drawn with the life of the garden.
    if (!lite && life > 0.01) updateGardener(resting || reduced ? 0 : dt, resting || reduced);
    // The visit keeps the loop's own dt through a hold; a pause ends it.
    updateVisitor(dt);
    if (butterflyMaterial.visible)
      butterflies.forEach((b, i) => {
        b.position.set(
          Math.cos(elapsed * 0.14 + i * 1.9) * (2 + i * 0.25),
          1.5 + Math.sin(elapsed * 0.28 + i) * 0.28 + i * 0.4,
          Math.sin(elapsed * 0.14 + i * 1.9) * 2,
        );
        b.rotation.y = elapsed * 0.14 + i;
        b.children.forEach(
          (wing, j) =>
            (wing.rotation.y =
              Math.sin(elapsed * 6.5 + i) * 0.65 * (j === 0 ? 1 : -1)),
        );
      });
    for (const p of planted) {
      // A grown tree keeps its final size; only growing ones are rescaled.
      if (p.grown) continue;
      p.age = reduced ? 1 : Math.min(1, p.age + dt * 1.6);
      // A small overshoot, as if the tree springs up.
      const t = p.age,
        back = 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
      p.group.scale.setScalar(Math.max(0.001, back * p.group.userData.size));
      p.grown = p.age >= 1;
    }
    // The garden is fitted to its frame, as if the frame were the whole
    // view; the rest of the view shows more of the same scene around it.
    // The camera and the labels move only when what frames them changes.
    if (cameraMoved(drawn)) {
      const band = Math.max(0.05, view.y - view.x);
      const aspect = width / (height * band);
      // Fit the whole map beside the opaque reading column. User pan and zoom
      // still act on the resulting frame. A portrait slot has no column.
      const column = labelFence.left > 80 ? labelFence.left : 0;
      const span = column ? Math.max(14.4, 19.8 * height / Math.max(1, width - column)) : gardenSpan(aspect, width);
      const center = column ? column / (2 * width) : shift.x;
      const half = span / 2 / (1 + focusAmount * focusZoom) / userZoom / room;
      const full = half / band;
      camera.left = -half * aspect - (center * half + pan.x * half) * aspect * 2;
      camera.right = half * aspect - (center * half + pan.x * half) * aspect * 2;
      camera.top = (view.x + view.y) * full - shift.y * half * 2 + pan.y * full * 2;
      camera.bottom = camera.top - 2 * full;
      // Leaves and petals keep the same size relative to the garden.
      fallSize.value = (height / (2 * full)) * 0.2 * renderer.getPixelRatio();
      const angle =
        lerp(0.69, 0.78, smooth(0.3, 1, progress)) - (1 - drawn) * 0.45;
      look.copy(lookDefault).lerp(focusPoint, focusAmount);
      camera.position.set(
        look.x + Math.sin(angle) * 15,
        look.y - 2.4 + lerp(14, 12, solid),
        look.z + Math.cos(angle) * 15,
      );
      camera.lookAt(look);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      world.updateMatrixWorld();
      for (const h of hotspots) {
        projected
          .copy(points[h.dataset.spot!])
          .applyMatrix4(world.matrixWorld)
          .project(camera);
        anchors.set(h, [(projected.x * 0.5 + 0.5) * width, (-projected.y * 0.5 + 0.5) * height]);
      }
      placeLabels(hotspots, anchors, width, height, labelFence, labelSizes);
    }
    readGpuTimers();
    const query = gpuTimer && gpuPending.length < 4 ? gl.createQuery() : null;
    if (query) gl.beginQuery(gpuTimer!.TIME_ELAPSED_EXT, query);
    const before = performance.now();
    renderer.render(scene, camera);
    if (query) {
      gl.endQuery(gpuTimer!.TIME_ELAPSED_EXT);
      gpuPending.push(query);
    }
    if (firstRender) { firstRender = false; performance.mark("notebook:first-render"); performance.measure("notebook:scene-to-first-render", "notebook:scene-construction:start", "notebook:first-render"); }
    renderMs = lerp(renderMs || 1, performance.now() - before, 0.1);
    show("progress", progress.toFixed(3));
    // How much of the pencil drawing is drawn in (1: complete).
    show("drawn", drawn.toFixed(2));
    show("drawCalls", String(renderer.info.render.calls));
    show("triangles", String(renderer.info.render.triangles));
    show("geometries", String(renderer.info.memory.geometries));
    show("textures", String(renderer.info.memory.textures));
    show("waterfall", waterfallOpacity.value.toFixed(2));
    show("drones", String(drones.length));
    show("animationTime", elapsed.toFixed(3));
    show("rotation", rotation.toFixed(3));
    show("shift", shift.x.toFixed(3));
    // 0 is the needle hard left (0 ms), 1 hard right (8 ms or more).
    show("meter", ((needleAngle + Math.PI / 2) / Math.PI).toFixed(3));
    show("narrating", narration.toFixed(2));
    show("explaining", explaining === null ? "none" : String(explaining));
    show("path", pathStep === null ? "none" : String(pathStep));
    show("postbox", postbox);
    show("flag", flagLift.toFixed(2));
    show("hover", hoverSpot ?? "none");
    workMs += performance.now() - work;
    framesDrawn++;
    if (frameWaiters.length) {
      const waiting = frameWaiters;
      frameWaiters = [];
      waiting.forEach((resolve) => resolve());
    }
  }
  await checkpoint("ground-litter");
  await buildLitter();
  world.updateMatrixWorld(true);
  const bounds = new T.Sphere();
  world.traverse((o) => {
    if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh || !o.castShadow) return;
    o.geometry.boundingSphere ?? o.geometry.computeBoundingSphere();
    bounds.copy(o.geometry.boundingSphere!).applyMatrix4(o.matrixWorld);
    if (bounds.radius < 0.2) smallCasters.push(o);
  });
  // The washing is instanced, and sways and comes and goes with the chores.
  smallCasters.push(cloth);
  container.dataset.smallCasters = String(smallCasters.length);
  applyQuality(quality);
  batchDone();
  constructionDone();
  constructed = true;
  wake();
  /* Most of the garden's materials are first drawn at Build and Bloom, and
     three compiles a shader program on first draw, blocking the page while
     the driver works. Compile them all in the background while the visitor
     is still on the sketch: every material as it is now, the opaque variants
     the built terraces switch to, and the shadow pass. */
  async function warmShaders() {
    if (disposed) return;
    const done = phase("shader-warmup");
    const pending = [renderer.compileAsync(scene, camera)];
    await yieldTask();
    if (disposed) return;
    // Precompile the opposite transparency variant (opaque ↔ transparent) for every
    // fadeable material so crossing Sketch ↔ Build ↔ Bloom never stalls mid-scroll.
    const flipping = [
      ...materials.map(({ material }) => material),
      shardMaterial,
      plantMaterial,
      ...plantLeaves,
    ].filter((m) => !m.side);
    const prevTransparent = flipping.map((m) => m.transparent);
    flipping.forEach((m, i) => {
      m.transparent = !prevTransparent[i];
      m.needsUpdate = true;
    });
    pending.push(renderer.compileAsync(scene, camera));
    flipping.forEach((m, i) => {
      m.transparent = prevTransparent[i];
      m.needsUpdate = true;
    });
    await yieldTask();
    if (disposed) return;
    // Prepare the fog variant too, without changing the visible weather.
    const visibleFog = scene.fog;
    scene.fog = mist;
    pending.push(renderer.compileAsync(scene, camera));
    scene.fog = visibleFog;
    await yieldTask();
    if (disposed) return;
    // The shadow pass draws casters with one shared depth material, back
    // faces, no fog, into a render target (so without tone mapping).
    const depth = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
      side: T.BackSide,
    });
    const box = new T.BoxGeometry();
    const probe = new T.Group();
    probe.add(new T.Mesh(box, depth), new T.InstancedMesh(box, depth, 1));
    const target = new T.WebGLRenderTarget(1, 1);
    const fog = scene.fog;
    scene.fog = null;
    renderer.setRenderTarget(target);
    pending.push(renderer.compileAsync(probe, camera, scene));
    renderer.setRenderTarget(null);
    scene.fog = fog;
    await Promise.all(pending);
    done();
    target.dispose();
    box.dispose();
    // The probe's depth material is kept: disposing it would release the
    // very programs the shadow pass is about to reuse.
    // A program's first use checks it for errors with blocking driver
    // queries. Do that now too, one program per idle moment, so the sketch
    // keeps drawing smoothly.
    const programs = [...(renderer.info.programs ?? [])];
    const next = () => {
      const program = programs.pop();
      if (disposed) return;
      if (!program) { performance.mark("notebook:shader-first-use-complete"); return; }
      const checked = phase("shader-first-use");
      program.getUniforms();
      checked();
      idle(next, { timeout: 1000 });
    };
    next();
  }
  const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 200));
  // Compiling runs in parallel in the driver, so start right after the first frame.
  requestAnimationFrame(() => warmShaders().catch(error => console.warn("Garden shader warm-up failed.", error)));
  return {
    setNarrating(on) {
      narrating = on;
      invalidate();
    },
    explain(step) {
      explaining = step;
      invalidate();
    },
    hover(spot) {
      if (spot && points[spot]) {
        hoverSpot = spot;
        placeHover(spot);
      } else hoverSpot = null;
      invalidate();
    },
    highlightPath(step) {
      if (step !== null) placeHighlight(step);
      pathStep = step;
      invalidate();
    },
    setPostbox(state) {
      if (state === "sent") {
        // No drop without motion, or before the postbox is built.
        if (paused || reduced || built < 0.5) state = "idle";
        else letterTime = 0;
      }
      // A letter already on its way settles the flag itself.
      if (state === "idle" && letterTime >= 0) return;
      postbox = state;
      invalidate();
    },
    setProgress(p, immediate = false) {
      targetProgress = p;
      reduced = immediate;
      settling = true;
      if (immediate) {
        progress = p;
        shadowDirty = true;
      }
      invalidate();
    },
    setTheme(dark) {
      darkTheme = dark;
      pencilColor.setHex(dark ? 0x8fbcda : 0x605f59);
      blueColor.setHex(dark ? 0xc0eaff : 0x447cba);
      guideMaterial.color.setHex(dark ? 0x71b3e4 : 0x698bb5);
      ghostMaterial.color.setHex(dark ? 0x94c8e9 : 0x777b7d);
      droneLineMaterial.color.setHex(dark ? 0xc0eaff : 0x5983ad);
      renderer.toneMappingExposure = dark ? 0.95 : 1.2;
      styled.stale = true;
      invalidate();
    },
    setMotion(value) {
      // Setting the motion the garden already has (a hold re-applies it)
      // draws nothing; a change does, so unpausing resumes and pausing
      // completes the draw-in.
      if (paused === value) return;
      paused = value;
      invalidate();
    },
    setAmbient(on) {
      ambient = on;
      // Off stops the clocks and draws nothing new: a running loop sleeps at
      // its next frame, so a hold settles without one more draw. On wakes it.
      if (on) invalidate();
    },
    setFrameCap(fps) {
      ambientCap = fps && fps > 0 ? fps : 0;
    },
    snap() {
      progress = targetProgress;
      rotation = rotationTarget;
      focusAmount = focusGoal;
      focusZoom = focusZoomGoal;
      focusPoint.copy(focusTarget);
      shift.copy(shiftGoal);
      room = roomGoal;
      view.copy(viewGoal);
      userZoom = userZoomGoal;
      pan.copy(panGoal);
      fogAmount = fogTarget;
      hoverGlow = hoverSpot ? 1 : 0;
      pathGlow = pathStep === null ? 0 : 1;
      settling = true;
      shadowDirty = true;
      invalidate();
    },
    isSettled() {
      // `settling` is cleared by the frame that draws the destination, so a
      // snap is not settled until that frame (an offscreen garden waits).
      return !settling && !moving() && drawIn >= 1;
    },
    onSettled(callback) {
      settleListeners.add(callback);
      return () => settleListeners.delete(callback);
    },
    rotate() {
      rotationTarget += Math.PI / 6;
      invalidate();
    },
    rotateBy(radians) {
      rotationTarget += radians;
      invalidate();
    },
    plant() {
      if (planted.length >= MAX_TREES) return MAX_TREES;
      // Keyboard planting fills the front terrace from left to right.
      const i = planted.length % 12;
      const at = new T.Vector3(-4.3 + i * 0.78 + (random() - 0.5) * 0.2, 0.36, 3.95);
      const count = makeTree(at);
      // Deliberate planting only: a restored garden's trees bring no visit.
      visitTree(at);
      return count;
    },
    plantAt(x, y) {
      if (planted.length >= MAX_TREES) return MAX_TREES;
      pointer.set((x / width) * 2 - 1, -(y / height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(solidMeshes, false)[0];
      if (!hit?.face || hit.face.normal.y < 0.7) return -1;
      const at = world.worldToLocal(hit.point.clone());
      const count = makeTree(at);
      visitTree(at);
      return count;
    },
    trees() {
      return planted.length;
    },
    setSeason(value) {
      season = value;
      applySeason();
    },
    setFog(amount, color) {
      fogTarget = amount;
      mist.color.setHex(color);
      invalidate();
    },
    setTally(grams) {
      // The register never wakes a sleeping garden: a pause, a reading hold
      // and the unbuilt house draw no frame for it (the ruler is the live
      // readout). Its wheels catch up in the next frame drawn for any other
      // reason, and turn in the frames the loop draws anyway after Bloom.
      tallyGoal = grams;
    },
    setWeather(cloud, precip, snowing = false) {
      weatherCloud = cloud;
      weatherPrecip = precip;
      snowGoal = snowing ? Math.min(1, 0.55 + precip * 0.5) : 0;
      applyLight();
    },
    setHour(value) {
      hour = value;
      applyLight();
    },
    frame(top, bottom) {
      viewGoal.set(top, bottom);
      settling = true;
      invalidate();
    },
    zoomBy(factor, x, y) {
      const zoom = T.MathUtils.clamp(userZoomGoal * factor, 1, 4);
      const f = zoom / userZoomGoal;
      if (x !== undefined && y !== undefined) {
        // The view zooms about the middle of its band; the pan is adjusted
        // so the point under the fingers stays there.
        const sx = x / width - 0.5,
          sy = y / height - (viewGoal.x + viewGoal.y) / 2;
        panGoal.set(sx - (sx - panGoal.x) * f, sy - (sy - panGoal.y) * f);
      } else panGoal.multiplyScalar(f);
      userZoomGoal = zoom;
      clampPan();
      invalidate();
    },
    panBy(dx, dy) {
      panGoal.x += dx / width;
      panGoal.y += dy / height;
      clampPan();
      invalidate();
    },
    resetView() {
      userZoomGoal = 1;
      panGoal.set(0, 0);
      invalidate();
    },
    fenceLabels(fence) {
      labelFence = fence;
      labelSizes.clear();
      // Placed again on the next frame, even with the camera still.
      framed.fill(NaN);
      invalidate();
    },
    focus(spot, shiftX = 0, shiftY = 0, roomX = 1) {
      if (spot && points[spot]) {
        const room = rooms[spot];
        // Aimed where the spot will stand once the build reaches its goal,
        // not where the still-growing world has it now (P1: a focus set with
        // a new progress otherwise lands short on the sketch's smaller world).
        focusTarget
          .copy(room?.at ?? points[spot])
          .multiply(worldScaleAt(targetProgress, new T.Vector3()))
          .applyAxisAngle(new T.Vector3(0, 1, 0), rotation);
        focusGoal = 1;
        focusZoomGoal = room?.zoom ?? 0.4;
      } else focusGoal = 0;
      shiftGoal.set(shiftX, shiftY);
      roomGoal = roomX;
      settling = true;
      invalidate();
    },
    stats() {
      return {
        triangles: renderer.info.render.triangles,
        calls: renderer.info.render.calls,
        ms: renderMs,
        gpuFrameMs: gpuTimer && gpuSamples ? gpuFrameMs : null,
        cpuMs: workMs,
        gpuMs: gpuTimer ? (gpuSamples ? (gpuSum / gpuSamples) * framesDrawn : 0) : null,
        frames: framesDrawn,
        // A fennec is on its way to, or sitting under, a newly planted tree.
        visiting: visit !== null,
      };
    },
    setQuality(value) {
      applyQuality(value);
    },
    snapshot() {
      return {
        rotation: rotationTarget,
        trees: planted.map(({ group: g }) => ({ x: g.position.x, y: g.position.y, z: g.position.z, seed: g.userData.seed })),
        zoom: userZoomGoal,
        pan: { x: panGoal.x, y: panGoal.y },
      };
    },
    restore(snapshot) {
      // The same trees, drawn from the seeds they were drawn from.
      const keep = seed;
      for (const t of snapshot.trees.slice(0, MAX_TREES - planted.length)) {
        seed = t.seed;
        makeTree(new T.Vector3(t.x, t.y, t.z), true);
      }
      seed = keep;
      rotation = rotationTarget = snapshot.rotation;
      userZoom = userZoomGoal = snapshot.zoom;
      pan.copy(panGoal.set(snapshot.pan.x, snapshot.pan.y));
      shadowDirty = true;
      // A rebuilt garden replaces one already on screen: no drawing in.
      drawIn = 1;
      restored = true;
      invalidate();
    },
    skipDrawIn() {
      drawIn = 1;
      invalidate();
    },
    drawInto(target, x, y, w, h) {
      renderer.render(scene, camera);
      target.drawImage(renderer.domElement, x, y, w, h);
    },
    nextFrame() {
      return new Promise<void>((resolve) => {
        frameWaiters.push(resolve);
        invalidate();
      });
    },
    dispose() {
      disposed = true;
      settleListeners.clear();
      cancelAnimationFrame(frame);
      frame = 0;
      document.removeEventListener("visibilitychange", onVisibility);
      gpuPending.forEach((q) => gl.deleteQuery(q));
      observer.disconnect();
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      renderer.domElement.removeEventListener(
        "webglcontextrestored",
        onRestored,
      );
      const geometries = new Set<T.BufferGeometry>(),
        mats = new Set<T.Material>();
      scene.traverse((o) => {
        if (
          o instanceof T.Mesh ||
          o instanceof T.Line ||
          o instanceof T.Points
        ) {
          geometries.add(o.geometry);
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) =>
            mats.add(m),
          );
        }
      });
      geometries.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      paperTexture.dispose();
      tallyTexture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
