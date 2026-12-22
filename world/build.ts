// The five villages, the river and the hills. Models come from the pop-up
// book's paper kit and are baked down to a handful of draws.
import * as T from "three";
import { group, lit, paper, random, range, Sheet, TAU, type Point } from "../book/paper";
import { blossom, C, gate, greenhouse, lantern, observatory, pavilion, phone, postbox, tower, tree, tuft, workbench } from "../book/scenes";
import type { Fold } from "../book/sheet";
import { bounds, centre, height, painted, riverX, villages } from "./ground";
import { ink, inked } from "./ink";

const white = new T.Color(0xffffff);

type Make = (g: T.Group) => void;
/** Something alive: touch it and its page opens. */
export type Living = { id: string; label: string; village: number; at: T.Vector3; pin: number; fold: Fold; sheet: T.Vector3; size: number };

const soft = { cream: 0xf3ead9, rose: 0xe8b9ae, sage: 0xa9c4a4, slate: 0x9db1cc, straw: 0xe6cf9f, plum: 0xb9a7c9, stone: 0xd9d6d0, wood: 0xb98f73 };

/* ---- new models ---- */
const cottage = (seed: number): Make => (g) => {
  const r = random(seed * 97 + 5), s = new Sheet(), w = new Sheet();
  const W = 1.05 + r() * 0.5, D = 0.95 + r() * 0.3, H = 0.72 + r() * 0.45, R = 0.6 + r() * 0.25;
  const wall = [soft.cream, soft.stone, 0xf0ddcf][Math.floor(r() * 3)], roof = [soft.rose, soft.slate, soft.sage, soft.plum, soft.straw][Math.floor(r() * 5)];
  s.box(0, 0, 0, W, H, D, wall);
  const n = 6, L = W + 0.24;
  for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
    const a = (i / n - 0.5) * L, b = ((i + 1) / n - 0.5) * L;
    s.quad([a, H - 0.08, side * (D / 2 + 0.15)], [b, H - 0.08, side * (D / 2 + 0.15)], [b, H + R, 0], [a, H + R, 0], roof, i % 2 ? 0.93 : 1.05);
  }
  for (const x of [-W / 2, W / 2]) s.tri([x, H, D / 2], [x, H, -D / 2], [x, H + R - 0.06, 0], wall);
  s.box(W * 0.28, H + R * 0.35, -0.12, 0.17, R * 0.95, 0.17, soft.stone);
  s.quad([-0.13, 0, D / 2 + 0.01], [0.13, 0, D / 2 + 0.01], [0.13, 0.45, D / 2 + 0.01], [-0.13, 0.45, D / 2 + 0.01], soft.wood);
  for (const x of [-W * 0.32, W * 0.32]) w.quad([x - 0.1, H * 0.42, D / 2 + 0.012], [x + 0.1, H * 0.42, D / 2 + 0.012], [x + 0.1, H * 0.76, D / 2 + 0.012], [x - 0.1, H * 0.76, D / 2 + 0.012], 0xffdf9e);
  s.mesh(g); w.mesh(g, lit);
};
const mill: Make = (g) => {
  const s = new Sheet();
  s.rod([0, 0, 0], [0, 2.3, 0], 0.72, 0.42, soft.cream, 8).rod([0, 2.3, 0], [0, 2.95, 0], 0.52, 0.02, soft.slate, 8).rod([0, 2.35, 0.3], [0, 2.35, 0.72], 0.06, 0.06, soft.wood, 5);
  s.quad([-0.16, 0, 0.7], [0.16, 0, 0.7], [0.15, 0.6, 0.64], [-0.15, 0.6, 0.64], soft.wood);
  s.mesh(g);
};
const sails: Make = (g) => {
  const s = new Sheet();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU, p = (x: number, y: number, z: number): Point => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
    s.quad(p(-0.03, 0, 0), p(0.03, 0, 0), p(0.03, 1.55, 0), p(-0.03, 1.55, 0), soft.wood);
    for (let k = 0; k < 4; k++) s.quad(p(0.03, 0.35 + k * 0.3, 0), p(0.4, 0.35 + k * 0.3, 0.1), p(0.4, 0.62 + k * 0.3, 0.02), p(0.03, 0.62 + k * 0.3, -0.05), soft.cream, k % 2 ? 0.95 : 1.05);
  }
  s.mesh(g);
};
const monitor: Make = (g) => {
  const s = new Sheet(), w = new Sheet();
  s.box(0, 0, 0, 1.5, 0.18, 1, soft.stone);
  s.quad([-0.7, 0.18, 0.42], [0.7, 0.18, 0.42], [0.7, 1.25, -0.2], [-0.7, 1.25, -0.2], soft.cream).quad([-0.7, 0.18, -0.4], [0.7, 0.18, -0.4], [0.7, 1.25, -0.2], [-0.7, 1.25, -0.2], soft.stone);
  for (const x of [-0.7, 0.7]) s.tri([x, 0.18, 0.42], [x, 0.18, -0.4], [x, 1.25, -0.2], soft.stone);
  const at = (x: number, y: number, e = 0.012): Point => [x, 0.18 + y * 1.07, 0.42 - y * 0.62 + e];
  w.quad(at(-0.56, 0.16), at(0.56, 0.16), at(0.56, 0.9), at(-0.56, 0.9), 0xb9cbb8);
  // Seven-segment figures, the kind BP Log learned to read.
  const seg: Record<string, string> = { "1": "bc", "2": "abged", "0": "abcdef", "8": "abcdefg" };
  const digit = (d: string, x: number, y: number, h: number) => {
    const wd = h * 0.5, t = h * 0.1, bar = (x0: number, y0: number, x1: number, y1: number) => w.quad(at(x0, y0, 0.03), at(x1, y0, 0.03), at(x1, y1, 0.03), at(x0, y1, 0.03), 0x4b5b63);
    for (const c of seg[d]) {
      if (c === "a") bar(x, y + h - t, x + wd, y + h); if (c === "g") bar(x, y + h / 2 - t / 2, x + wd, y + h / 2 + t / 2); if (c === "d") bar(x, y, x + wd, y + t);
      if (c === "f") bar(x, y + h / 2, x + t, y + h); if (c === "b") bar(x + wd - t, y + h / 2, x + wd, y + h); if (c === "e") bar(x, y, x + t, y + h / 2); if (c === "c") bar(x + wd - t, y, x + wd, y + h / 2);
    }
  };
  [..."120"].forEach((d, i) => digit(d, -0.3 + i * 0.24, 0.55, 0.28));
  [..."80"].forEach((d, i) => digit(d, -0.06 + i * 0.24, 0.2, 0.28));
  s.mesh(g); w.mesh(g, lit);
};
const lighthouse: Make = (g) => {
  const s = new Sheet(), w = new Sheet();
  s.rod([0, 0, 0], [0, 0.35, 0], 0.85, 0.7, soft.stone, 8);
  for (let i = 0; i < 4; i++) s.rod([0, 0.35 + i * 0.6, 0], [0, 0.95 + i * 0.6, 0], 0.56 - i * 0.07, 0.49 - i * 0.07, i % 2 ? soft.slate : soft.cream, 8);
  s.rod([0, 2.75, 0], [0, 2.85, 0], 0.45, 0.45, soft.wood, 8).rod([0, 3.25, 0], [0, 3.65, 0], 0.42, 0.02, soft.slate, 8);
  w.rod([0, 2.85, 0], [0, 3.25, 0], 0.27, 0.27, 0xffe2a3, 8);
  s.mesh(g); w.mesh(g, lit);
};
const stand: Make = (g) => { new Sheet().rod([0, 0, 0], [0, 0.16, 0], 0.6, 0.5, soft.wood, 8).rod([0, 0.16, 0], [0, 0.7, 0], 0.09, 0.07, soft.straw, 6).mesh(g); };
const mars: Make = (g) => {
  const s = new Sheet(), n = 10, at = (i: number, j: number): Point => { const a = (i / n) * TAU, b = (j / 7) * Math.PI; return [Math.sin(b) * Math.cos(a) * 0.72, Math.cos(b) * 0.72, Math.sin(b) * Math.sin(a) * 0.72]; };
  const r = random(8);
  for (let j = 0; j < 7; j++) for (let i = 0; i < n; i++) s.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), [0xd99a7c, 0xcf8768, 0xe3ae90][Math.floor(r() * 3)]);
  s.mesh(g);
};
const kite: Make = (g) => {
  const s = new Sheet();
  s.tri([0, 0.8, 0], [-0.55, 0.1, 0.05], [0, 0.1, 0.16], soft.rose).tri([0, 0.8, 0], [0.55, 0.1, 0.05], [0, 0.1, 0.16], soft.straw).tri([0, -0.8, 0], [-0.55, 0.1, 0.05], [0, 0.1, 0.16], soft.slate).tri([0, -0.8, 0], [0.55, 0.1, 0.05], [0, 0.1, 0.16], soft.sage);
  for (let i = 0; i < 4; i++) s.tri([-0.12, -1 - i * 0.28, 0], [0.12, -1.1 - i * 0.28, 0], [0, -0.92 - i * 0.28, 0], i % 2 ? soft.rose : soft.straw);
  s.mesh(g);
};
const bridge: Make = (g) => {
  const s = new Sheet(), n = 10;
  for (let i = 0; i < n; i++) {
    const p = (q: number, z: number): Point => { const t = q / n; return [(t - 0.5) * 9.4, 0.15 + Math.sin(t * Math.PI) * 1.75, z]; };
    s.quad(p(i, 0.5), p(i + 1, 0.5), p(i + 1, -0.5), p(i, -0.5), soft.wood, i % 2 ? 0.95 : 1.06);
    for (const z of [-0.5, 0.5]) { const a = p(i, z), b = p(i + 1, z); s.rod([a[0], a[1], z], [a[0], a[1] + 0.42, z], 0.035, 0.035, soft.cream, 4).rod([a[0], a[1] + 0.42, z], [b[0], b[1] + 0.42, z], 0.03, 0.03, soft.cream, 4); }
  }
  s.mesh(g);
};
const jetty: Make = (g) => {
  const s = new Sheet();
  for (let i = 0; i < 7; i++) s.box(-1.5 + i * 0.5, 0.02, 0, 0.44, 0.08, 1.1, soft.wood);
  for (const x of [-1.6, -0.2, 1.4]) for (const z of [-0.5, 0.5]) s.box(x, -0.9, z, 0.1, 1.25, 0.1, soft.wood);
  s.mesh(g);
};

/* ---- baking ---- */
type Bin = { p: number[]; c: number[]; uv: number[]; s: number[] };
const bin = (): Bin => ({ p: [], c: [], uv: [], s: [] });
const cards = inked(new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true, flatShading: true }), "card");
const lamps = inked(new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }), "lamp");
const land = inked(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), "ground");
const water = inked(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), "water");
const pencil = inked(new T.LineBasicMaterial({ transparent: true, depthWrite: false }), "line");

function pour(root: T.Object3D, card: Bin, lamp: Bin, line: Bin, sway: number) {
  root.updateMatrixWorld(true);
  const base = root.getWorldPosition(new T.Vector3()).y, v = new T.Vector3();
  const weigh = (y: number) => sway * Math.max(0, y - base) ** 1.3;
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const b = o.material === lit ? lamp : card, pos = o.geometry.getAttribute("position"), col = o.geometry.getAttribute("color"), uv = o.geometry.getAttribute("uv");
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      b.p.push(v.x, v.y, v.z); b.c.push(col.getX(i), col.getY(i), col.getZ(i)); b.uv.push(uv.getX(i), uv.getY(i)); b.s.push(weigh(v.y));
    }
    const e = new T.EdgesGeometry(o.geometry, 26).getAttribute("position");
    for (let i = 0; i < e.count; i++) { v.fromBufferAttribute(e, i).applyMatrix4(o.matrixWorld); line.p.push(v.x, v.y, v.z); line.s.push(weigh(v.y)); }
  });
}
function geometry(b: Bin) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(b.p, 3));
  g.setAttribute("aSway", new T.Float32BufferAttribute(b.s, 1));
  if (b.c.length) { g.setAttribute("color", new T.Float32BufferAttribute(b.c, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(b.uv, 2)); g.computeVertexNormals(); }
  return g;
}
function set(parent: T.Object3D, card: Bin, lamp: Bin, line: Bin) {
  if (card.p.length) { const m = new T.Mesh(geometry(card), cards); m.castShadow = m.receiveShadow = true; parent.add(m); }
  if (lamp.p.length) parent.add(new T.Mesh(geometry(lamp), lamps));
  if (line.p.length) parent.add(new T.LineSegments(geometry(line), pencil));
}
/** A model that moves on its own: baked around its own origin. */
function mover(parent: T.Object3D, make: Make, x: number, y: number, z: number, size = 1) {
  const g = group(parent, x, y, z), src = new T.Group(), b = [bin(), bin(), bin()] as const;
  make(src); pour(src, ...b, 0); set(g, ...b);
  g.scale.setScalar(size);
  return g;
}

export function buildWorld(scene: T.Scene) {
  cards.map = paper.map;
  const live: ((time: number, wind: number) => void)[] = [], living: Living[] = [], smoke: T.Vector3[] = [];
  const alive = (o: { x: number; z: number }) => range(painted(o.x, o.z), 0.35, 0.8);

  /* hills */
  {
    const step = 2, nx = (bounds.X1 - bounds.X0) / step, nz = (bounds.Z1 - bounds.Z0) / step, b = bin(), r = random(77), tint = new T.Color();
    const jit = Array.from({ length: (nx + 1) * (nz + 1) }, () => [(r() - 0.5) * 0.9, (r() - 0.5) * 0.9]);
    const at = (i: number, j: number): Point => { const [dx, dz] = jit[j * (nx + 1) + i], x = bounds.X0 + i * step + dx, z = bounds.Z0 + j * step + dz; return [x, height(x, z), z]; };
    const tones = [0xbcd0a6, 0xc7d8b0, 0xb2caa5, 0xd0dab4], far = new T.Color(0xaebccf), sand = new T.Color(0xeaddc0);
    const face = (...pts: Point[]) => {
      const y = (pts[0][1] + pts[1][1] + pts[2][1]) / 3, cx = pts[0][0], cz = pts[0][2], d = Math.abs(cx - riverX(cz));
      tint.set(tones[Math.floor(r() * 4)]).lerp(far, range(y, 1.5, 7) * 0.8).lerp(sand, 1 - range(d, 3.2, 5.4));
      for (const p of pts) { b.p.push(...p); b.c.push(tint.r, tint.g, tint.b); b.uv.push(0, 0); b.s.push(0); }
    };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = at(i, j), c = at(i + 1, j), d = at(i + 1, j + 1), e = at(i, j + 1);
      if ((i + j) % 2) { face(a, e, d); face(a, d, c); } else { face(a, e, c); face(c, e, d); }
    }
    const m = new T.Mesh(geometry(b), land); m.receiveShadow = true; scene.add(m);
  }
  /* river */
  {
    const b = bin(), n = 190, across = 7, r = random(3), tint = new T.Color();
    const at = (i: number, j: number): Point => { const z = 24 - j; return [riverX(z) + (i / across - 0.5) * 7.6 + (j % 2) * 0.28, -0.28, z]; };
    for (let j = 0; j < n; j++) for (let i = 0; i < across; i++) for (const t of [[at(i, j), at(i + 1, j), at(i, j + 1)], [at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]]) {
      tint.set(r() > 0.9 ? 0xd9ecef : [0x9fc6d4, 0xa9cdd9, 0x95bfd0][Math.floor(r() * 3)]);
      for (const p of t) { b.p.push(...p); b.c.push(tint.r, tint.g, tint.b); b.uv.push(0, 0); b.s.push(0); }
    }
    const m = new T.Mesh(geometry(b), water); m.receiveShadow = true; scene.add(m);
  }

  villages.forEach((v, n) => {
    const c = centre(v), b = [bin(), bin(), bin()] as const, r = random(n * 31 + 9), taken: [number, number, number][] = [];
    // x grows away from the river, so both banks share one plan.
    const spot = (x: number, z: number) => { const X = c.x + x * v.side, Z = c.z + z; return new T.Vector3(X, Math.max(0.15, height(X, Z)) - 0.02, Z); };
    const put = (x: number, z: number, make: Make, size = 1, turn = 0, sway = 0, room = 1.1) => {
      const g = new T.Group(); g.position.copy(spot(x, z)); g.rotation.y = turn; g.scale.setScalar(size); make(g);
      pour(g, ...b, sway); taken.push([x, z, room * size]); return g.position;
    };
    const alight = (id: string, label: string, x: number, z: number, pin: number, fold: Fold, sx: number, sz: number, size = 1, up = 0) =>
      living.push({ id, label, village: n, at: spot(x, z), pin, fold, sheet: spot(sx, sz).add(new T.Vector3(0, up, 0)), size });
    const face = -v.side * 0.35;

    if (n === 0) {
      put(0.5, -0.8, observatory, 1.15, face * 0.5, 0, 1.9); alight("wattch", "Wattch", 0.5, -0.8, 4.3, "trace", -2.9, 2.1, 0.85);
      const m = put(4.3, 2.4, mill, 1.05, 0, 0, 1.2); alight("pyjoules", "pyRAPL and pyJoules", 4.3, 2.4, 3.9, "trace", 1.6, 3.6, 0.8);
      const s = mover(scene, sails, m.x, m.y + 2.47, m.z + 0.78, 1.05); let turn = 0.4;
      // The sails turn at the real wind's pace once they are painted.
      live.push((_, w) => { turn += alive(m) * w * 0.028; s.rotation.z = turn; });
    }
    if (n === 1) {
      put(0.6, -1, pavilion, 1.12, 0, 0, 2.2); alight("whisperbook", "Whisperbook", 0.6, -1, 3.9, "book", -2.7, 1.6, 0.9);
      put(4.4, 2.3, monitor, 1.05, face * 0.6, 0, 1.2); alight("bplog", "BP Log", 4.4, 2.3, 2, "heart", 1.9, 3.2, 0.72);
      put(-2.4, -4, phone, 0.85, 0.2, 0, 0.8); alight("decoding", "Phone experiments", -2.4, -4, 2.2, "fan", -3.6, -1.9, 0.6);
    }
    if (n === 2) {
      put(4, -2.6, tower, 1.1, face * 0.5, 0, 1.3);
      for (const [i, w, h, col] of [[0, 1.5, 2.55, C.wall], [1, 1.05, 2.05, soft.plum], [2, 0.65, 1.6, soft.slate]]) put(0.2 - i * 0.12, 0.5 - i * 1.05, gate(w, h, col), 1.1, 0, 0, 1.2);
      alight("leastward", "Leastward", 0.1, -0.2, 3.4, "stairs", -2.7, 2, 0.78);
      put(3.6, 2.5, workbench, 1.1, face * 0.5, 0, 1.3); alight("innovation", "Innovation engine", 3.6, 2.5, 1.8, "fan", 0.9, 3.7, 0.72);
    }
    if (n === 3) {
      put(-2.6, -3.4, lighthouse, 1, 0, 0, 1); alight("shapes", "Borrowed Shapes", -2.6, -3.4, 4.1, "flat", -3.1, -0.7, 0.75, 0.5);
      const m = put(3.6, 1.9, stand, 1, 0, 0, 1); alight("areobot", "Areobot", 3.6, 1.9, 2.5, "globe", 1.2, 3.3, 0.72);
      const globe = mover(scene, mars, m.x, m.y + 1.35, m.z); live.push((t) => { globe.rotation.set(0.35, t * 0.3 * alive(m), 0); });
      const k = spot(0.4, -0.8), fly = mover(scene, kite, k.x, k.y + 3, k.z, 1); alight("wings", "Borrowed Wings", 0.4, -0.8, 4.3, "wings", -1.4, 1.5, 0.75, 1.3);
      put(0.4, -0.8, blossom(5), 1.25, 0, 0.7, 1.2);
      live.push((t, w) => { const a = alive(k); fly.position.set(k.x + a * Math.sin(t * 0.7) * 0.7, k.y + 3.1 + a * (0.4 + 0.02 * w + Math.sin(t * 1.1) * 0.25), k.z + 0.7); fly.rotation.z = 0.25 + a * Math.sin(t * 0.9) * 0.25; });
    }
    if (n === 4) {
      put(1, -1.4, greenhouse, 1.35, face * 0.3, 0, 2); alight("notebook", "Loose pages", 1, -1.4, 3.3, "book", -2.4, -0.7, 0.8);
      put(-1.2, 2.7, postbox, 1.2, face, 0, 0.8); alight("contact", "Write to me", -1.2, 2.7, 2.2, "plane", 0.7, 3.4, 0.7, 1.1);
    }
    // Cottages, trees and lanterns fill in around what matters, never in front of it.
    for (const l of living) if (l.village === n) taken.push([(l.sheet.x - c.x) * v.side, l.sheet.z - c.z, 1.5]);
    taken.push([-4.1, 3.4, 0.6], [-3.9, -2, 0.6]);
    const free = (x: number, z: number, room: number) => taken.every(([a, d, q]) => Math.hypot(a - x, d - z) > q + room);
    for (let i = 0, made = 0; i < 90 && made < 7; i++) {
      const a = r() * TAU, q = 3.4 + r() * 5, x = Math.cos(a) * q, z = Math.sin(a) * q;
      if (x < -4 || z > (x > 6 ? 1 : -2.2) || !free(x, z, 1)) continue;
      const p = put(x, z, cottage(n * 10 + made), 0.95 + r() * 0.25, face * r(), 0, 1); smoke.push(p.clone().add(new T.Vector3(0.3, 2, -0.1))); made++;
    }
    for (let i = 0, made = 0; i < 120 && made < 15; i++) {
      const a = r() * TAU, q = 5 + r() * 9, x = Math.cos(a) * q, z = Math.sin(a) * q;
      if (x < -4 || z > (x > 8.5 ? 3 : -0.5) || !free(x, z, 0.8)) continue;
      put(x, z, made % 3 === 0 || n === 3 && made % 2 ? blossom(made + n) : tree(made * 3 + n, [0x8fb59a, 0x7fa893, 0xa7c2a0]), 0.85 + r() * 0.5, 0, 0.7, 0.8); made++;
    }
    for (let i = 0; i < 14; i++) { const x = -4.6 + r() * 11, z = -7 + r() * 13; if (free(x, z, 0.2)) put(x, z, tuft(i + n, 0x9dba96), 0.9, 0, 1.2, 0.1); }
    put(-4.1, 3.4, lantern, 1.05, 0, 0, 0.3); put(-3.9, -2, lantern, 1.05, 0, 0, 0.3);
    const j = new T.Group(); j.position.set(riverX(v.z + 1.4) + v.side * 3.9, 0.02, v.z + 1.4); j.rotation.y = v.side > 0 ? 0 : Math.PI; jetty(j); pour(j, ...b, 0);
    set(scene, ...b);
  });

  /* the country between villages */
  const b = [bin(), bin(), bin()] as const, r = random(404);
  for (let i = 0; i < 210; i++) {
    const z = 20 - r() * 176, side = r() > 0.5 ? 1 : -1, x = riverX(z) + side * (5.5 + r() ** 1.4 * 17);
    if (villages.some((v) => Math.hypot(x - centre(v).x, z - v.z) < 10.5)) continue;
    const g = new T.Group(); g.position.set(x, height(x, z) - 0.05, z); g.scale.setScalar(0.8 + r() * 0.8);
    (i % 4 === 3 ? tuft(i, 0x9dba96) : i % 7 === 0 ? blossom(i) : tree(i, [0x8fb59a, 0x7fa893, 0xa7c2a0]))(g);
    pour(g, ...b, 0.7);
  }
  for (const z of [-34, -90]) { const g = new T.Group(); g.position.set(riverX(z), 0, z); bridge(g); pour(g, ...b, 0); }
  set(scene, ...b);

  /* birds and chimney smoke, which only exist where there is paint */
  Array.from({ length: 9 }, (_, i) => {
    const g = new T.Group(), wings: T.Group[] = [];
    for (const s of [-1, 1]) { const w = mover(g, (q) => { new Sheet().tri([0, 0, 0.12], [0, 0, -0.16], [s * 0.42, 0.02, -0.08], soft.cream).mesh(q); }, 0, 0, 0); wings.push(w); }
    scene.add(g);
    const c = centre(villages[i % 5]);
    live.push((t) => {
      const a = t * 0.22 + i * 2.1, k = alive(c);
      g.visible = k > 0.5;
      g.position.set(c.x + Math.cos(a) * (4 + (i % 3)), 5.2 + Math.sin(t * 0.5 + i) * 0.5 + (i % 3) * 0.5, c.z + Math.sin(a) * 5);
      g.rotation.y = -a + Math.PI; wings.forEach((w, s) => { w.rotation.z = (s ? 1 : -1) * Math.sin(t * 6 + i) * 0.55; });
    });
  });
  const puffs = new T.InstancedMesh(new T.IcosahedronGeometry(0.13, 1), new T.MeshBasicMaterial({ color: 0xfbf9f4, transparent: true, opacity: 0.32, depthWrite: false }), smoke.length * 4), m4 = new T.Matrix4();
  puffs.frustumCulled = false; scene.add(puffs);
  live.push((t, w) => {
    smoke.forEach((p, i) => { const k = alive(p); for (let q = 0; q < 4; q++) { const f = (t * 0.13 + q / 4 + i * 0.37) % 1; m4.makeScale(1, 1, 1).multiplyScalar(k * Math.sin(f * Math.PI) * (0.6 + f)).setPosition(p.x + f * w * 0.06, p.y + f * 1.7, p.z); m4.elements[15] = 1; puffs.setMatrixAt(i * 4 + q, m4); } });
    puffs.material.color.copy(ink.uHaze.value).lerp(white, 0.35);
    puffs.instanceMatrix.needsUpdate = true;
  });
  return { living, tick(time: number, wind: number) { for (const f of live) f(time, wind); } };
}
