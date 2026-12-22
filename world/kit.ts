// The paintbox: foliage made of brush touches, and the baking that turns a
// town of small models into a few draws.
import * as T from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { group, lit, mix, paper, random, Sheet, TAU, type Point } from "../book/paper";
import { inked, shadowed } from "./ink";
import { reaches } from "./roots";

export type Make = (g: T.Group) => void;
/** What a plant does over the year: keep its leaves, shed them, or flower. */
const KEEPS = 0, SHEDS = 1, FLOWERS = 2;
type Dab = { p: Point; n: Point; size: number; color: number; habit: number };
type Leafy = T.Object3D & { userData: { dabs?: Dab[]; shade?: [Point, Point][] } };

/* ---- plants ---- */
function crown(g: T.Group, seed: number, tones: number[], count: number, size: number, shape: (r: () => number) => { p: Point; n: Point }, shade: [Point, Point][], habit = KEEPS) {
  const r = random(seed * 131 + 17), dabs: Dab[] = [];
  for (let i = 0; i < count; i++) dabs.push({ ...shape(r), size: size * (0.75 + r() * 0.6), color: tones[Math.floor(r() * tones.length)], habit });
  const o = new T.Object3D() as Leafy; o.userData = { dabs, shade }; g.add(o);
}
const ball = (x: number, y: number, z: number, a: number, b: number) => (r: () => number) => {
  const u = r() * 2 - 1, t = r() * TAU, q = Math.sqrt(1 - u * u), n: Point = [q * Math.cos(t), u, q * Math.sin(t)], d = 0.62 + 0.38 * r();
  return { p: [x + n[0] * a * d, y + n[1] * b * d, z + n[2] * a * d] as Point, n };
};
const trunk = (g: T.Group, h: number, w: number, color = 0x8d6f5c) => { new Sheet().rod([0, 0, 0], [0.05, h, 0], w, w * 0.6, color, 6).mesh(g); };
export const greens = [0x92b57e, 0x7fa87d, 0xadc78a, 0x739d7c], olives = [0x9fae86, 0x8a9d7c, 0xb7c09a], pinks = [0xe9a9b4, 0xf2c4c6, 0xdd8fa3, 0xf7dcd8], reds = [0xd9704f, 0xe59a56, 0xc95a49, 0xeebb6b];
export const tree = (seed: number, tones = greens, w = 0.9): Make => (g) => { trunk(g, 1.25, 0.11); crown(g, seed, tones, 26, 0.46, ball(0, 1.95, 0, w, 0.82), [[[0, 1.95, 0], [w * 0.9, 0.75, w * 0.9]]], SHEDS); };
export const cypress = (seed: number): Make => (g) => {
  trunk(g, 0.5, 0.08);
  crown(g, seed, [0x6d9479, 0x5f8871, 0x84a784], 40, 0.33, (r) => { const v = r(), t = r() * TAU, q = 0.42 * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.88)) ** 0.7; return { p: [Math.cos(t) * q, 0.45 + v * 3, Math.sin(t) * q], n: [Math.cos(t), 0.25, Math.sin(t)] }; }, [[[0, 1.9, 0], [0.4, 1.5, 0.4]]]);
};
export const bush = (seed: number, tones = greens, size = 1): Make => (g) => crown(g, seed, tones, 9, 0.3 * size, ball(0, 0.26 * size, 0, 0.42 * size, 0.28 * size), [], SHEDS);
export const flowers = (seed: number, tones: number[], n = 9, spread = 0.7): Make => (g) => {
  const r = random(seed * 13 + 3), s = new Sheet(), spots = Array.from({ length: n }, () => [(r() - 0.5) * 2 * spread, 0.16 + r() * 0.24, (r() - 0.5) * 2 * spread] as Point);
  for (const [x, y, z] of spots) s.tri([x - 0.025, 0, z], [x + 0.025, 0, z], [x, y, z], 0x7f9f6c);
  s.mesh(g); let i = 0;
  crown(g, seed, tones, n, 0.1, () => ({ p: spots[i++], n: [0, 1, 0] }), [], FLOWERS);
};
export const reeds = (seed: number): Make => (g) => {
  const r = random(seed * 7 + 1), s = new Sheet();
  for (let i = 0; i < 8; i++) { const x = (r() - 0.5) * 0.7, z = (r() - 0.5) * 0.5, h = 0.5 + r() * 0.7, l = (r() - 0.5) * 0.4; s.tri([x - 0.035, 0, z], [x + 0.035, 0, z], [x + l, h, z], [0x8fa66f, 0xa8b67d, 0x7d9a74][i % 3]); }
  s.mesh(g);
};
/** Foliage cut to a shape: `inside` gives a height for each point of a row. */
export const topiary = (seed: number, tones: number[], count: number, size: number, shape: (r: () => number) => { p: Point; n: Point }): Make => (g) => crown(g, seed, tones, count, size, shape, []);

/* ---- baking ---- */
type Bin = { p: number[]; c: number[]; r: number[]; a: number[]; w: number[] };
type DabBin = Bin & { n: number[]; k: number[]; h: number[] };
export type Bins = { card: Bin; lamp: Bin; line: Bin; dab: DabBin; shade: Bin };
const bin = (): Bin => ({ p: [], c: [], r: [], a: [], w: [] });
export const bins = (): Bins => ({ card: bin(), lamp: bin(), line: bin(), dab: { ...bin(), n: [], k: [], h: [] }, shade: bin() });

const cards = inked(new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }), "card");
const lamps = inked(new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }), "lamp");
const pencil = inked(new T.LineBasicMaterial({ transparent: true, depthWrite: false }), "line");
const dabs = inked(new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }), "dab");
const shades = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

const corners = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
/** Which corners belong to one solid piece: corners that share a place do. */
function pieces(pos: T.BufferAttribute | T.InterleavedBufferAttribute) {
  const n = pos.count, up = Int32Array.from({ length: n }, (_, i) => i), seen = new Map<number, number>();
  const top = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < n; i++) {
    const key = (Math.round(pos.getX(i) * 500) + 50000) * 1e10 + (Math.round(pos.getY(i) * 500) + 50000) * 1e5 + Math.round(pos.getZ(i) * 500) + 50000, was = seen.get(key);
    if (was === undefined) seen.set(key, i); else up[top(i)] = top(was);
    if (i % 3) up[top(i)] = top(i - 1);
  }
  return Array.from({ length: n }, (_, i) => top(i));
}
export function pour(root: T.Object3D, b: Bins, opts: { sway?: number; root?: T.Vector3 } = {}) {
  root.updateMatrixWorld(true);
  const { sway = 0 } = opts, foot = opts.root ?? root.getWorldPosition(new T.Vector3()), v = new T.Vector3(), q = new T.Vector3(), tint = new T.Color();
  const [feed, delay] = reaches(foot.x, foot.z); let top = 0.3;
  root.traverse((o) => { if (o instanceof T.Mesh) { const p = o.geometry.getAttribute("position"); for (let i = 0; i < p.count; i += 3) top = Math.max(top, v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).y - root.position.y); } for (const d of (o as Leafy).userData.dabs ?? []) top = Math.max(top, v.set(...d.p).applyMatrix4(o.matrixWorld).y - root.position.y); });
  const at = opts.root ? 0 : foot.y, tag = (t: Bin, y: number, extra = 0) => { t.r.push(foot.x, foot.z, opts.root ? foot.y : at, top); t.a.push(feed, delay + 0.15, sway * Math.max(0, y - at) ** 1.2 + extra); };
  root.traverse((o) => {
    const leafy = (o as Leafy).userData;
    if (leafy.dabs) {
      const scale = o.getWorldScale(q).x;
      for (const d of leafy.dabs) {
        v.set(...d.p).applyMatrix4(o.matrixWorld); const n = new T.Vector3(...d.n).transformDirection(o.matrixWorld), seed = Math.abs(Math.sin(v.x * 12.9 + v.y * 78.2 + v.z * 37.7) * 43758.5) % 1; tint.set(d.color);
        for (const [x, y] of corners) { b.dab.p.push(v.x, v.y, v.z); b.dab.c.push(tint.r, tint.g, tint.b); b.dab.n.push(n.x, n.y, n.z); b.dab.k.push(x, y, d.size * scale, seed); b.dab.h.push(d.habit); tag(b.dab, v.y); }
      }
      for (const [c, r] of leafy.shade ?? []) { const g = new T.IcosahedronGeometry(1, 1).scale(...r).translate(...c).applyMatrix4(o.matrixWorld).getAttribute("position"); for (let i = 0; i < g.count; i++) { b.shade.p.push(g.getX(i), g.getY(i), g.getZ(i)); b.shade.w.push(foot.x, at, foot.z, 0.3); tag(b.shade, at); } }
    }
    if (!(o instanceof T.Mesh)) return;
    const t = o.material === lit ? b.lamp : b.card, pos = o.geometry.getAttribute("position"), col = o.geometry.getAttribute("color");
    const part = pieces(pos), mid = new Map<number, number[]>();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); t.p.push(v.x, v.y, v.z); t.c.push(col.getX(i), col.getY(i), col.getZ(i)); tag(t, v.y); const m = mid.get(part[i]) ?? [0, 0, 0, 0]; m[0] += v.x; m[1] += v.y; m[2] += v.z; m[3]++; mid.set(part[i], m); }
    // From the ground up, with a little disorder. Glass goes in last.
    const at3 = new Map([...mid].map(([k, [x, y, z, n]]) => [k, [x / n, y / n, z / n, Math.min(2.6, Math.max(0, y / n - at) * 0.62) + (Math.abs(Math.sin(x * 3.1 + y * 7.7 + z * 5.3)) % 1) * 0.35 + (t === b.lamp ? 0.5 : 0)]] as const));
    for (let i = 0; i < pos.count; i++) t.w.push(...at3.get(part[i])!);
    const e = new T.EdgesGeometry(o.geometry, 28).getAttribute("position");
    for (let i = 0; i < e.count; i++) { v.fromBufferAttribute(e, i).applyMatrix4(o.matrixWorld); b.line.p.push(v.x, v.y, v.z); tag(b.line, v.y); }
  });
}
export function geometry(b: { p: number[]; c?: number[]; r?: number[]; a?: number[]; w?: number[]; n?: number[]; k?: number[]; h?: number[] }, crease = 0.9) {
  const f = (a: number[], n: number) => new T.Float32BufferAttribute(a, n);
  let g = new T.BufferGeometry().setAttribute("position", f(b.p, 3));
  if (b.r?.length) { g.setAttribute("aRoot", f(b.r, 4)); g.setAttribute("aPart", f(b.a!, 3)); }
  if (b.w?.length) g.setAttribute("aPiece", f(b.w, 4));
  if (b.c?.length) g.setAttribute("color", f(b.c, 3));
  if (b.k) { g.setAttribute("aCorner", f(b.k, 4)); g.setAttribute("aHabit", f(b.h!, 1)); g.setAttribute("normal", f(b.n!, 3)); }
  else if (b.c?.length) g = toCreasedNormals(g, crease);
  return g;
}
export function set(parent: T.Object3D, b: Bins) {
  if (b.card.p.length) { const m = new T.Mesh(geometry(b.card), cards); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = shadowed; parent.add(m); }
  if (b.lamp.p.length) parent.add(new T.Mesh(geometry(b.lamp), lamps));
  if (b.dab.p.length) { const m = new T.Mesh(geometry(b.dab), dabs); m.receiveShadow = true; parent.add(m); }
  if (b.shade.p.length) { const m = new T.Mesh(geometry(b.shade), shades); m.castShadow = true; m.customDepthMaterial = shadowed; parent.add(m); }
  if (b.line.p.length) { const m = new T.LineSegments(geometry(b.line), pencil); m.renderOrder = 2; parent.add(m); }
}
/** A part that moves on its own, baked around its own origin. */
export function mover(parent: T.Object3D, make: Make, at: T.Vector3, turn = 0, size = 1) {
  const g = group(parent, at.x, at.y, at.z), src = new T.Group(), b = bins();
  make(src); pour(src, b, { root: at }); set(g, b);
  g.rotation.y = turn; g.scale.setScalar(size);
  return g;
}
export { mix, paper };
