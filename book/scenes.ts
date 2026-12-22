// The rooms of the house, as pop-ups. Each piece stands on its own crease and
// folds flat along it; the flattened outline is also what gets printed on the
// page, so the drawing and the model are the same thing.
import * as T from "three";
import { group, lit, mix, random, range, Sheet, TAU, type Point } from "./paper";
import type { Fold } from "./sheet";

export const PAGE_W = 5.2, PAGE_D = 6.4;
const SLOPE = 0.62;
const C = {
  wall: 0xc9d6ee, shade: 0x8fa6d2, deep: 0x4c68a6, dusk: 0x34508c, night: 0x243b70,
  ivory: 0xf4ead6, sand: 0xd9b487, clay: 0xc27a52, lamp: 0xffc877, glow: 0xffe3ad,
  leaf: 0x3f8f7c, moss: 0x2c6f6a, pine: 0x1f5560, bloom: 0xf2c9d2, water: 0x5fb6d6, foam: 0xcdeef7,
};

type Piece = { root: T.Group; at: T.Vector3; turn: number; size: number; order: number };
export type Scene = {
  root: T.Group;
  name: string;
  fold: Fold;
  sheet: { at: Point; turn: number; size: number; tilt?: number };
  fennec: { at: Point; turn: number };
  lamp: Point;
  lift: (k: number) => void;
  tick?: (time: number) => void;
  outline: () => [number, number, number, number][];
};

const m1 = new T.Matrix4(), m2 = new T.Matrix4();
function stand(p: Piece, a: number) {
  // Height folds back along the page: at zero every point lies on the paper.
  m1.set(1, 0, 0, p.at.x, 0, Math.max(a, 0.0005), 0, p.at.y, 0, -SLOPE * (1 - a), 1, p.at.z, 0, 0, 0, 1);
  p.root.matrix.copy(m1).multiply(m2.makeRotationY(p.turn)).scale(new T.Vector3(p.size, p.size, p.size));
  p.root.matrixWorldNeedsUpdate = true;
}

function build(name: string, fold: Fold, rest: Omit<Scene, "root" | "name" | "fold" | "lift" | "outline">, fill: (put: Put) => void): Scene {
  const root = new T.Group(), pieces: Piece[] = [];
  fill((x, z, make, o = {}) => {
    const g = new T.Group();
    g.matrixAutoUpdate = false;
    root.add(g);
    make(g);
    pieces.push({ root: g, at: new T.Vector3(x, 0.012, z), turn: o.turn ?? 0, size: o.size ?? 1, order: o.order ?? range(z, 3, -3) });
  });
  return {
    root, name, fold, ...rest,
    lift(k) {
      root.visible = k > 0.001;
      for (const p of pieces) {
        const t = range(k, (1 - p.order) * 0.45, (1 - p.order) * 0.45 + 0.55);
        stand(p, t + Math.sin(t * Math.PI) * 0.07 * t);
      }
    },
    outline() {
      const out: [number, number, number, number][] = [], a = new T.Vector3(), b = new T.Vector3();
      for (const p of pieces) {
        stand(p, 0);
        p.root.updateMatrixWorld(true);
        p.root.traverse((o) => {
          if (!(o instanceof T.Mesh)) return;
          const e = new T.EdgesGeometry(o.geometry, 24).getAttribute("position");
          for (let i = 0; i < e.count; i += 2) {
            a.fromBufferAttribute(e, i).applyMatrix4(o.matrixWorld);
            b.fromBufferAttribute(e, i + 1).applyMatrix4(o.matrixWorld);
            out.push([a.x, a.z, b.x, b.z]);
          }
        });
      }
      return out;
    },
  };
}
type Put = (x: number, z: number, make: (g: T.Group) => void, o?: { turn?: number; size?: number; order?: number }) => void;

/* ---- things that grow ---- */
const tree = (seed: number, tones = [C.leaf, C.moss, C.pine]) => (g: T.Group) => {
  const r = random(seed), s = new Sheet(), h = 1.1 + r() * 0.5;
  s.rod([0, 0, 0], [0.05, h, 0], 0.1, 0.05, 0x6a4a44, 5);
  for (let k = 0; k < 4; k++) {
    // Pleated parasol canopies, as in the maple valley.
    const y = h * 0.6 + k * 0.4, w = (0.92 - k * 0.19) * (0.9 + r() * 0.2), n = 14, tone = tones[(k + seed) % tones.length];
    const cx = (r() - 0.5) * 0.24, cz = (r() - 0.5) * 0.2;
    for (let i = 0; i < n; i++) {
      const at = (q: number): Point => {
        const d = w * (q % 2 ? 0.84 : 1), t = (q / n) * TAU;
        return [cx + Math.cos(t) * d, y - (q % 2 ? 0.02 : 0.14), cz + Math.sin(t) * d];
      };
      s.tri([cx, y + 0.27, cz], at(i), at(i + 1), tone, i % 2 ? 0.8 : 1.12);
    }
  }
  s.mesh(g);
};
const blossom = (seed: number) => tree(seed, [C.bloom, 0xe9a9b8, 0xf7dde0]);
const tuft = (seed: number, color = C.leaf) => (g: T.Group) => {
  const r = random(seed), s = new Sheet();
  for (let i = 0; i < 9; i++) {
    const t = r() * TAU, l = 0.2 + r() * 0.24, x = Math.cos(t), z = Math.sin(t);
    s.tri([x * 0.05 - z * 0.04, 0, z * 0.05 + x * 0.04], [x * 0.05 + z * 0.04, 0, z * 0.05 - x * 0.04], [x * l * 0.7, l, z * l * 0.7], i % 3 ? color : C.ivory, 0.8 + r() * 0.4);
  }
  s.mesh(g);
};
/** A cut-out ridge: one card with a pleated face. */
const ridge = (seed: number, w: number, h: number, color: number) => (g: T.Group) => {
  const r = random(seed), s = new Sheet(), n = 9;
  const top = Array.from({ length: n + 1 }, (_, i) => h * Math.sin((i / n) * Math.PI) ** 0.7 * (0.55 + 0.45 * r()));
  for (let i = 0; i < n; i++) {
    const x = (i / n - 0.5) * w, y = ((i + 1) / n - 0.5) * w, z = (q: number) => (q % 2 ? 0.16 : 0);
    s.quad([x, 0, z(i)], [y, 0, z(i + 1)], [y, top[i + 1], z(i + 1)], [x, top[i], z(i)], color, i % 2 ? 0.86 : 1.1);
  }
  s.mesh(g);
};
const lantern = (g: T.Group) => {
  new Sheet().rod([0, 0, 0], [0, 1, 0], 0.035, 0.03, C.night, 4).rod([0, 0.98, 0], [0, 1.03, 0], 0.17, 0.17, C.night, 6).rod([0, 1.36, 0], [0, 1.5, 0], 0.19, 0.02, C.night, 6).mesh(g);
  new Sheet().rod([0, 1.03, 0], [0, 1.36, 0], 0.13, 0.17, C.lamp, 6).mesh(g, lit);
};

/* ---- the house ---- */
/** An arched wall: a frame of two piers and a pleated arch, open in the middle. */
function arch(s: Sheet, x: number, y: number, z: number, w: number, h: number, t: number, color: number, d = 0.16) {
  const n = 8, R = w / 2, spring = h - R - t;
  s.box(x - R - t / 2, y, z, t, spring, d, color).box(x + R + t / 2, y, z, t, spring, d, color);
  for (let i = 0; i < n; i++) {
    const p = (q: number, r: number, zz: number): Point => { const a = Math.PI * (1 - q / n); return [x + Math.cos(a) * r, y + spring + Math.sin(a) * r, zz]; };
    const f = z + d / 2, b = z - d / 2, O = R + t;
    s.quad(p(i, R, f), p(i + 1, R, f), p(i + 1, O, f), p(i, O, f), color, i % 2 ? 0.92 : 1.05)
      .quad(p(i, O, f), p(i + 1, O, f), p(i + 1, O, b), p(i, O, b), color, 1.1)
      .quad(p(i, R, b), p(i + 1, R, b), p(i + 1, R, f), p(i, R, f), color, 0.7);
  }
}
const observatory = (g: T.Group) => {
  const s = new Sheet(), w = new Sheet(), n = 12, R = 1.35, H = 1.5;
  const at = (i: number, r: number, y: number): Point => { const a = (i / n) * TAU + TAU / 24; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  for (let i = 0; i < n; i++) {
    s.quad(at(i, R * 1.14, 0), at(i + 1, R * 1.14, 0), at(i + 1, R * 1.1, 0.24), at(i, R * 1.1, 0.24), C.shade, i % 2 ? 0.9 : 1)
      .quad(at(i, R * 1.1, 0.24), at(i + 1, R * 1.1, 0.24), at(i + 1, R, 0.24), at(i, R, 0.24), C.wall)
      .quad(at(i, R, 0.24), at(i + 1, R, 0.24), at(i + 1, R, H), at(i, R, H), C.wall, i % 2 ? 0.86 : 1)
      .quad(at(i, R * 1.09, H), at(i + 1, R * 1.09, H), at(i + 1, R * 1.09, H + 0.13), at(i, R * 1.09, H + 0.13), C.ivory)
      .quad(at(i, R * 1.09, H + 0.13), at(i + 1, R * 1.09, H + 0.13), at(i + 1, R, H + 0.13), at(i, R, H + 0.13), C.ivory);
    const inset = (q: number, y: number) => { const a = at(i, R * 1.012, y), b = at(i + 1, R * 1.012, y); return [mix(a[0], b[0], q), y, mix(a[2], b[2], q)] as Point; };
    w.quad(inset(0.3, 0.55), inset(0.7, 0.55), inset(0.7, 1.18), inset(0.3, 1.18), i % 3 ? C.lamp : C.glow).tri(inset(0.3, 1.18), inset(0.7, 1.18), inset(0.5, 1.33), C.lamp);
    // The dome leaves one gore open for the telescope.
    if (i === 0) continue;
    for (let k = 0; k < 4; k++) {
      const y = (q: number) => H + 0.13 + Math.sin((q / 4) * (Math.PI / 2)) * 1.2, r = (q: number) => Math.cos((q / 4) * (Math.PI / 2)) * R;
      s.quad(at(i, r(k), y(k)), at(i + 1, r(k), y(k)), at(i + 1, r(k + 1), y(k + 1)), at(i, r(k + 1), y(k + 1)), C.deep, (i % 2 ? 0.85 : 1.1) + k * 0.05);
    }
  }
  s.rod([0.1, H + 0.35, 0.15], [0.72, H + 1.35, 1.5], 0.2, 0.27, C.ivory, 7).rod([0.7, H + 1.32, 1.46], [0.76, H + 1.42, 1.6], 0.31, 0.31, C.sand, 7);
  s.mesh(g);
  w.mesh(g, lit);
};
/** The Mansourah tower, half standing, as it does at home. */
const tower = (g: T.Group) => {
  const s = new Sheet(), w = new Sheet();
  arch(s, 0, 0, 0.36, 0.62, 1.5, 0.3, C.sand, 0.2);
  s.box(-0.5, 0, -0.06, 0.22, 1.5, 0.7, C.sand).box(0.5, 0, -0.06, 0.22, 1.5, 0.7, C.sand).box(0, 1.5, 0, 1.24, 0.12, 0.94, C.ivory);
  s.box(0, 1.62, 0, 1.12, 1.35, 0.82, C.sand).box(0, 2.97, 0, 1.2, 0.1, 0.9, C.ivory).box(-0.12, 3.07, 0, 0.84, 0.62, 0.74, C.sand);
  s.box(-0.36, 3.69, 0, 0.34, 0.3, 0.7, C.sand).box(0.06, 3.69, 0.1, 0.26, 0.14, 0.5, C.sand);
  for (const x of [-0.27, 0.27]) {
    w.quad([x - 0.13, 1.9, 0.418], [x + 0.13, 1.9, 0.418], [x + 0.13, 2.5, 0.418], [x - 0.13, 2.5, 0.418], C.lamp).tri([x - 0.13, 2.5, 0.418], [x + 0.13, 2.5, 0.418], [x, 2.68, 0.418], C.lamp);
    s.box(x, 1.82, 0.43, 0.36, 0.07, 0.08, C.clay);
  }
  s.mesh(g);
  w.mesh(g, lit);
};
const pavilion = (g: T.Group) => {
  const s = new Sheet(), w = new Sheet(), r = random(31);
  s.box(0, 0, 0, 3.5, 0.2, 2, C.shade).box(0, 0.2, 0, 3.2, 0.08, 1.8, C.ivory);
  s.quad([-1.5, 0.28, -0.8], [1.5, 0.28, -0.8], [1.5, 1.95, -0.8], [-1.5, 1.95, -0.8], C.dusk);
  w.quad([-1.42, 0.34, -0.785], [1.42, 0.34, -0.785], [1.42, 1.9, -0.785], [-1.42, 1.9, -0.785], 0xd98a45);
  for (let k = 0; k < 3; k++) {
    const y = 0.34 + k * 0.52;
    s.box(0, y - 0.05, -0.64, 2.95, 0.05, 0.32, C.clay);
    for (let x = -1.38; x < 1.35;) {
      const t = 0.06 + r() * 0.08, h = 0.28 + r() * 0.14;
      if (r() > 0.1) s.box(x + t / 2, y, -0.6, t * 0.9, h, 0.22, [C.ivory, C.deep, C.leaf, C.sand, C.water, C.bloom][Math.floor(r() * 6)]);
      x += t;
    }
  }
  for (const x of [-1.48, -0.5, 0.5, 1.48]) s.rod([x, 0.28, 0.78], [x, 1.95, 0.78], 0.075, 0.06, C.ivory, 6);
  // A gable that opens like a book laid face down.
  for (const side of [-1, 1])
    for (let i = 0; i < 10; i++) {
      const a = (i / 10 - 0.5) * 3.9, b = ((i + 1) / 10 - 0.5) * 3.9, y = (q: number) => (q % 2 ? 0.05 : 0);
      s.quad([a, 1.88 + y(i), side * 1.2], [b, 1.88 + y(i + 1), side * 1.2], [b, 2.75 + y(i + 1), 0], [a, 2.75 + y(i), 0], C.deep, i % 2 ? 0.86 : 1.1);
    }
  for (const x of [-1.6, 1.6]) s.tri([x, 1.95, 0.95], [x, 1.95, -0.95], [x, 2.7, 0], C.wall);
  // A reading chair and a low table.
  s.box(0.85, 0.28, 0.15, 0.5, 0.26, 0.46, C.clay).box(1.06, 0.28, 0.15, 0.1, 0.72, 0.46, C.clay).box(0.1, 0.5, 0.2, 0.62, 0.05, 0.42, C.ivory).box(0.1, 0.28, 0.2, 0.1, 0.22, 0.1, C.shade);
  s.mesh(g);
  w.mesh(g, lit);
};
/** The phone that narrates: a small stage with sound waves printed on it. */
const phone = (g: T.Group) => {
  const s = new Sheet(), w = new Sheet();
  s.box(0, 0, 0, 0.98, 1.8, 0.12, C.night);
  w.quad([-0.41, 0.12, 0.064], [0.41, 0.12, 0.064], [0.41, 1.68, 0.064], [-0.41, 1.68, 0.064], 0x2f5aa6);
  [0.16, 0.34, 0.22, 0.5, 0.3, 0.42, 0.18, 0.28, 0.12].forEach((h, i) => {
    const x = -0.32 + i * 0.08;
    w.quad([x - 0.024, 0.95 - h / 2, 0.07], [x + 0.024, 0.95 - h / 2, 0.07], [x + 0.024, 0.95 + h / 2, 0.07], [x - 0.024, 0.95 + h / 2, 0.07], i < 5 ? C.glow : 0x88aee0);
  });
  for (const [y, l] of [[1.52, 0.5], [1.42, 0.34], [0.38, 0.6], [0.29, 0.44]])
    w.quad([-0.32, y, 0.07], [-0.32 + l, y, 0.07], [-0.32 + l, y + 0.04, 0.07], [-0.32, y + 0.04, 0.07], 0xb8cdf0);
  s.mesh(g);
  w.mesh(g, lit);
};
/** Three gates, each one only as wide as the last allows. */
const gate = (w: number, h: number, color: number) => (g: T.Group) => {
  const s = new Sheet();
  arch(s, 0, 0, 0, w, h, 0.2, color, 0.24);
  s.box(-w / 2 - 0.1, 0, 0, 0.3, 0.12, 0.36, C.shade).box(w / 2 + 0.1, 0, 0, 0.3, 0.12, 0.36, C.shade);
  s.mesh(g);
};
const workbench = (g: T.Group) => {
  const s = new Sheet(), w = new Sheet();
  s.box(0, 0.62, 0, 1.7, 0.08, 0.8, C.sand);
  for (const x of [-0.75, 0.75]) for (const z of [-0.3, 0.3]) s.box(x, 0, z, 0.09, 0.62, 0.09, C.clay);
  // A hand of cards from the Innovation engine, fanned on the bench.
  [C.ivory, C.water, C.bloom, C.leaf, C.lamp].forEach((c, i) => {
    const a = (i - 2) * 0.24, x = -0.4 + Math.sin(a) * 0.62, y = 0.72 + Math.cos(a) * 0.62 - 0.4;
    const p = (dx: number, dy: number): Point => [x + dx * Math.cos(a) + dy * Math.sin(a), y - dx * Math.sin(a) + dy * Math.cos(a), 0.06 + i * 0.018];
    s.quad(p(-0.14, -0.2), p(0.14, -0.2), p(0.14, 0.24), p(-0.14, 0.24), c);
  });
  s.box(0.48, 0.7, 0, 0.6, 0.04, 0.4, C.night);
  s.quad([0.18, 0.74, -0.2], [0.78, 0.74, -0.2], [0.78, 1.14, -0.32], [0.18, 1.14, -0.32], C.night);
  w.quad([0.22, 0.78, -0.2], [0.74, 0.78, -0.2], [0.74, 1.1, -0.3], [0.22, 1.1, -0.3], 0x9cc4f2);
  s.mesh(g);
  w.mesh(g, lit);
};
const river = (g: T.Group) => {
  // Lies on the page, so only its ripples have any height to fold.
  const s = new Sheet(), n = 22, mid = (z: number) => 0.55 * Math.sin(z * 0.9) + 0.25;
  for (let i = 0; i < n; i++) {
    const a = -3.05 + (i / n) * 6.1, b = -3.05 + ((i + 1) / n) * 6.1, y = (q: number) => (q % 2 ? 0.05 : 0.015);
    for (let k = 0; k < 3; k++) {
      const x = (q: number, z: number) => mid(z) + (q / 3 - 0.5) * 1.75;
      s.quad([x(k, a), y(i + k), a], [x(k + 1, a), y(i + k + 1), a], [x(k + 1, b), y(i + k), b], [x(k, b), y(i + k + 1), b], (i * 7 + k * 3) % 11 ? C.water : C.foam, 0.62 + ((i * 5 + k * 8) % 7) * 0.035);
    }
  }
  s.mesh(g);
};
const greenhouse = (g: T.Group) => {
  const s = new Sheet(), w = new Sheet();
  s.box(0, 0, 0, 2.3, 0.16, 1.5, C.shade);
  for (const x of [-1.05, -0.35, 0.35, 1.05]) {
    for (const z of [-0.65, 0.65]) s.box(x, 0.16, z, 0.06, 1.1, 0.06, C.ivory);
    s.rod([x, 1.26, 0.65], [x, 1.85, 0], 0.035, 0.035, C.ivory, 4).rod([x, 1.26, -0.65], [x, 1.85, 0], 0.035, 0.035, C.ivory, 4);
  }
  s.rod([-1.08, 1.86, 0], [1.08, 1.86, 0], 0.045, 0.045, C.ivory, 4).rod([-1.08, 1.27, 0.65], [1.08, 1.27, 0.65], 0.035, 0.035, C.ivory, 4);
  w.quad([-1.02, 0.18, -0.63], [1.02, 0.18, -0.63], [1.02, 1.24, -0.63], [-1.02, 1.24, -0.63], 0xe0974e).quad([-1.02, 1.24, -0.63], [1.02, 1.24, -0.63], [1.02, 1.83, -0.02], [-1.02, 1.83, -0.02], C.lamp);
  s.mesh(g);
  w.mesh(g, lit);
  for (const [x, k] of [[-0.7, 3], [0, 8], [0.68, 5]]) { const t = group(g, x, 0.16, 0.05); t.scale.setScalar(0.42); tree(k)(t); }
};
const postbox = (g: T.Group) => {
  const s = new Sheet();
  s.box(0, 0, 0, 0.12, 0.85, 0.12, C.clay).box(0, 0.85, 0, 0.5, 0.42, 0.72, C.ivory).box(0, 1.27, 0, 0.56, 0.06, 0.78, C.deep).box(0, 1.08, 0.365, 0.32, 0.05, 0.02, C.night);
  s.mesh(g);
};

/* ---- the spreads ---- */
export const spreads: Scene[] = [
  build("The observatory", "trace", { sheet: { at: [1.75, 0.02, 1.75], turn: -0.14, size: 1.05 }, fennec: { at: [-2.5, 0, 2.05], turn: 0.1 }, lamp: [0.2, 1.2, 1.5] }, (put) => {
    put(-2.9, -2.6, ridge(5, 4.4, 2.5, C.dusk));
    put(2.7, -2.7, ridge(9, 4.8, 3.1, C.night));
    put(3.4, -2.1, ridge(14, 3.2, 1.6, C.deep));
    put(-0.15, -0.9, observatory, { size: 1.12 });
    put(-3.9, -1.2, tree(3), { size: 1.15 });
    put(-2.75, -1.75, tree(8), { size: 0.95 });
    put(3.3, -0.9, tree(6), { size: 1.05 });
    put(4.4, 0.1, tree(2), { size: 0.75 });
    put(-4.2, 0.9, tuft(4)); put(-3.5, 1.4, tuft(11, C.moss)); put(4.5, 1.2, tuft(7)); put(-1.4, 1.6, tuft(9));
    put(-1.75, 0.95, lantern);
  }),
  build("The reading pavilion", "heart", { sheet: { at: [3.35, 0.05, 1.15], turn: -0.32, size: 1.02 }, fennec: { at: [0.75, 0, 2.05], turn: 0.05 }, lamp: [-0.9, 1.5, 0.5] }, (put) => {
    put(-3.2, -2.75, ridge(21, 4, 2.2, C.night));
    put(2.6, -2.75, ridge(26, 4.8, 2.5, C.dusk));
    put(-0.75, -0.85, pavilion, { size: 1.18 });
    put(-3.4, 1.35, phone, { turn: 0.3, size: 1.05 });
    put(2.35, -1.7, blossom(4), { size: 1.1 });
    put(3.95, -1, tree(12), { size: 0.95 });
    put(-4.2, -0.9, blossom(7), { size: 0.95 });
    put(-1.5, 1.9, tuft(3)); put(-4.5, 1.9, tuft(8)); put(1.9, 0.9, tuft(5, C.moss)); put(4.6, 0.4, tuft(6));
    put(1.75, 0.4, lantern, { size: 0.95 });
  }),
  build("The workshop", "stairs", { sheet: { at: [0.75, 0.02, 1.2], turn: 0.32, size: 1.02 }, fennec: { at: [-1.35, 0, 2.2], turn: 0.2 }, lamp: [0.6, 1.4, 0.7] }, (put) => {
    put(-2.6, -2.75, ridge(33, 5, 2.6, C.dusk));
    put(3, -2.75, ridge(38, 4.2, 2, C.night));
    put(-3.1, -1.15, tower, { turn: 0.22, size: 1.1 });
    put(0.1, -0.65, gate(1.5, 2.55, C.wall), { turn: 0.32 });
    put(-0.18, -1.45, gate(1.05, 2.05, C.shade), { turn: 0.32 });
    put(-0.45, -2.2, gate(0.65, 1.6, C.deep), { turn: 0.32 });
    put(3.35, 0.35, workbench, { turn: -0.28, size: 1.1 });
    put(3.1, -1.55, tree(9), { size: 1.05 });
    put(4.5, -1.1, tree(15), { size: 0.7 });
    put(-4.4, 0.7, tuft(2)); put(-2.3, 0.9, tuft(13)); put(4.5, 1.7, tuft(7, C.moss)); put(2.4, 1.9, tuft(1));
    put(-3.4, 1.5, lantern);
  }),
  build("The garden", "wings", { sheet: { at: [0.7, 2.25, -0.1], turn: 0.12, size: 1.12, tilt: 0.42 }, fennec: { at: [-2.35, 0, 1.75], turn: 0.25 }, lamp: [-1.8, 1.5, 0.4] }, (put) => {
    put(-2.9, -2.8, ridge(41, 4.6, 2.9, C.night));
    put(2.7, -2.8, ridge(47, 5, 2.4, C.dusk));
    put(0, 0, river, { order: 1 });
    put(-3.9, -1.4, tree(3), { size: 1.35 });
    put(-2.4, -1.9, blossom(5), { size: 1.1 });
    put(-4.4, 0.3, tree(8), { size: 0.85 });
    put(3, -1.6, tree(6), { size: 1.3 });
    put(4.4, -0.6, blossom(2), { size: 1 });
    put(2.9, 0.9, tree(13), { size: 0.8 });
    put(-1.5, 0.5, tuft(1)); put(-3.6, 1.6, tuft(2)); put(1.9, 1.9, tuft(3)); put(4.2, 1.6, tuft(4)); put(-1.1, 2.4, tuft(5, C.moss)); put(2, -0.4, tuft(6));
    put(-1.9, -0.5, lantern);
  }),
  build("The greenhouse", "plane", { sheet: { at: [1.95, 2.25, 0.9], turn: 0.75, size: 0.85, tilt: -0.28 }, fennec: { at: [1.1, 0, 1.95], turn: 0.35 }, lamp: [-0.8, 1.2, 0.4] }, (put) => {
    put(-2.9, -2.75, ridge(51, 4.4, 2.3, C.dusk));
    put(2.8, -2.75, ridge(57, 4.6, 3, C.night));
    put(-1.05, -0.5, greenhouse, { turn: 0.16, size: 1.35 });
    put(3, 0.45, postbox, { turn: -0.35, size: 1.05 });
    put(-3.9, -1.2, blossom(9), { size: 1.2 });
    put(2.5, -1.7, tree(4), { size: 1.2 });
    put(4.2, -0.9, blossom(6), { size: 0.95 });
    put(-3.6, 1.2, tuft(8)); put(-2, 1.9, tuft(9)); put(4.4, 1.2, tuft(10)); put(2.3, 1.8, tuft(2, C.moss));
    put(-3, 0.95, lantern);
  }),
];

/* ---- printing ---- */
const DOT = 170;
function leaf(draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = PAGE_W * DOT; c.height = PAGE_D * DOT;
  const g = c.getContext("2d")!;
  draw(g, c.width, c.height);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function ground(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = "#3c527f";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(190,214,255,.09)";
  g.lineWidth = 1;
  for (let x = 0; x < w; x += DOT / 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let y = 0; y < h; y += DOT / 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = "rgba(214,229,255,.6)";
  g.lineWidth = 2;
  g.strokeRect(24, 24, w - 48, h - 48);
  g.lineWidth = 1;
  g.strokeRect(32, 32, w - 64, h - 64);
}
/** Prints a spread's own outline on its two pages: the blueprint of the pop-up. */
export function print(s: Scene, n: number) {
  const lines = s.outline();
  const page = (side: -1 | 1) => leaf((g, w, h) => {
    ground(g, w, h);
    g.save();
    g.beginPath(); g.rect(34, 34, w - 68, h - 68); g.clip();
    g.strokeStyle = "rgba(214,229,255,.42)";
    g.lineWidth = 1.3;
    const px = (x: number) => (side < 0 ? x + PAGE_W : x) * DOT, py = (z: number) => (z + PAGE_D / 2) * DOT;
    g.beginPath();
    for (const [a, b, c, d] of lines) { g.moveTo(px(a), py(b)); g.lineTo(px(c), py(d)); }
    g.stroke();
    g.restore();
    g.fillStyle = "#dbe7ff";
    g.font = `italic 34px Newsreader, Georgia, serif`;
    g.textAlign = side < 0 ? "left" : "right";
    g.fillText(side < 0 ? s.name : String(n * 2 + 2), side < 0 ? 56 : w - 56, h - 56);
  });
  return { left: page(-1), right: page(1) };
}
export const endpaper = () => leaf((g, w, h) => { g.fillStyle = "#33486f"; g.fillRect(0, 0, w, h); });
export const board = () => leaf((g, w, h) => {
  g.fillStyle = "#263a66"; g.fillRect(0, 0, w, h);
  g.strokeStyle = g.fillStyle = "#dce8ff";
  g.lineWidth = 4; g.strokeRect(40, 40, w - 80, h - 80);
  g.lineWidth = 1.5; g.strokeRect(54, 54, w - 108, h - 108);
  g.textAlign = "center";
  g.font = "500 104px Newsreader, Georgia, serif";
  g.fillText("A living", w / 2, 190); g.fillText("notebook", w / 2, 288);
  g.font = "italic 44px Newsreader, Georgia, serif";
  g.fillText("Chakib Belgaid", w / 2, h - 96);
});
export { arch, blossom, C, greenhouse, lantern, observatory, pavilion, phone, postbox, tower, tree, tuft, workbench, gate };
