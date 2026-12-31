// Seven towns. Each is built out of the project it holds: its gauges, its
// books, its gates, its board. Nothing here is scenery for its own sake.
import * as T from "three";
import { group, lit, random, range, Sheet, TAU, type Point } from "../book/paper";
import { gate, greenhouse, lantern, observatory, pavilion, phone, postbox, tower, workbench } from "../book/scenes";
import type { Fold } from "../book/sheet";
import { at as riverAt, bounds, heading, height, LENGTH, toRiver, towns } from "./ground";
import { ink, inked } from "./ink";
import type { Arrival, Shelf } from "./places";
import { bins, bush, cypress, flowers, greens, mover, olives, pinks, pour, reeds, reds, set, topiary, tree, type Make } from "./kit";

/** Something alive: touch it and its page opens. */
export type Living = { id: string; town: number; at: T.Vector3; pin: number; fold: Fold; sheet: T.Vector3; size: number };
export type Mote = { at: T.Vector3; kind: "smoke" | "glow" | "fly" | "petal"; town: number };
export type Resident = { town: number; path: T.Vector3[]; size: number };

const c = { lime: 0xf6efe0, chalk: 0xe9e3d8, clay: 0xd98f72, tile: 0xcf7f63, blue: 0x7d9cc4, deep: 0x5d78a8, sage: 0x9dbd98, plum: 0xa893bf, straw: 0xe6c987, rose: 0xe3a59d, wood: 0xa57f62, gold: 0xe3b04b, stone: 0xcfc9bd, iron: 0x6d7785, ink: 0x4b5b63, coral: 0xe5836b };
type Q = [number, number, number];
const glass = 0xffd98f;

/* ---- homes ---- */
type Home = { wall?: number; roof: number; door?: number; book?: boolean; dial?: number; stack?: number };
const home = (seed: number, o: Home): Make => (g) => {
  const r = random(seed * 97 + 5), s = new Sheet(), w = new Sheet();
  const W = 1.15 + r() * 0.4, D = 1 + r() * 0.25, H = 0.85 + r() * 0.45, R = 0.55 + r() * 0.2, wall = o.wall ?? c.lime, e = 0.14;
  s.box(0, 0, 0, W, H, D, wall);
  for (const x of [-W / 2, W / 2]) s.tri([x, H, D / 2], [x, H, -D / 2], [x, H + R - 0.05, 0], wall, 0.94);
  for (const q of [-1, 1]) {
    const lo = (k: number, x: number): Point => [x, H - 0.1 + k, q * (D / 2 + e)], hi = (k: number, x: number): Point => [x, H + R + k, 0], L = W / 2 + e;
    if (o.book) {
      // The roof is a book left open, face down: pages below, cover above.
      s.quad(lo(0, -L), lo(0, L), hi(0, L), hi(0, -L), 0xfbf4e2).quad(lo(0.15, -L - 0.06), lo(0.15, L + 0.06), hi(0.17, L + 0.06), hi(0.17, -L - 0.06), o.roof);
      s.quad(lo(0, -L), lo(0, L), lo(0.15, L), lo(0.15, -L), 0xf3e8cf);
      for (const x of [-L, L]) s.quad(lo(0, x), hi(0, x), hi(0.17, x), lo(0.15, x), 0xf0e4ca);
      s.quad([-L * 0.5, H + R * 0.62, q * (D / 2 + e) * 0.42], [L * 0.5, H + R * 0.62, q * (D / 2 + e) * 0.42], [L * 0.5, H + R * 0.78, q * (D / 2 + e) * 0.27], [-L * 0.5, H + R * 0.78, q * (D / 2 + e) * 0.27], c.gold);
    } else s.quad(lo(0, -L), lo(0, L), hi(0, L), hi(0, -L), o.roof, q > 0 ? 1.05 : 0.94);
  }
  s.quad([-0.14, 0, D / 2 + 0.012], [0.14, 0, D / 2 + 0.012], [0.14, 0.5, D / 2 + 0.012], [-0.14, 0.5, D / 2 + 0.012], o.door ?? c.blue);
  for (const x of [-W * 0.33, W * 0.33]) w.quad([x - 0.11, H * 0.44, D / 2 + 0.014], [x + 0.11, H * 0.44, D / 2 + 0.014], [x + 0.11, H * 0.8, D / 2 + 0.014], [x - 0.11, H * 0.8, D / 2 + 0.014], glass);
  if (o.stack) for (let i = 0; i < o.stack; i++) s.box(W * 0.3, H + R * 0.4 + i * 0.24, -0.14, 0.24, 0.2, 0.24, [c.sage, c.straw, c.coral, c.clay][Math.min(3, i)]);
  else s.box(W * 0.28, H + R * 0.35, -0.12, 0.18, R * 0.95, 0.18, c.stone);
  if (o.dial !== undefined) dial(s, [0, H + 0.12, D / 2 + e + 0.06], 0.3, o.dial);
  s.mesh(g); w.mesh(g, lit);
};
/** A gauge face with its needle at `v`, 0 to 1. */
function dial(s: Sheet, [x, y, z]: Q, r: number, v: number, needle = true) {
  const n = 14;
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, p = (t: number, q: number, d: number): Point => [x + Math.cos(t) * q, y + Math.sin(t) * q, z + d]; s.tri([x, y, z + 0.02], p(a, r, 0.02), p(b, r, 0.02), 0xfdf9ee).quad(p(a, r, 0), p(b, r, 0), p(b, r * 1.16, 0.03), p(a, r * 1.16, 0.03), c.iron); }
  for (let i = 0; i <= 6; i++) { const a = Math.PI * (1.15 - (i / 6) * 1.3); s.quad([x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74 - 0.012, z + 0.03], [x + Math.cos(a) * r * 0.93, y + Math.sin(a) * r * 0.93 - 0.012, z + 0.03], [x + Math.cos(a) * r * 0.93, y + Math.sin(a) * r * 0.93 + 0.012, z + 0.03], [x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74 + 0.012, z + 0.03], i > 4 ? c.coral : c.ink); }
  if (needle) { const a = Math.PI * (1.15 - v * 1.3); s.tri([x + Math.sin(a) * 0.03, y - Math.cos(a) * 0.03, z + 0.045], [x - Math.sin(a) * 0.03, y + Math.cos(a) * 0.03, z + 0.045], [x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, z + 0.045], c.coral); }
}
const segments: Record<string, string> = { 0: "abcdef", 1: "bc", 2: "abdeg", 3: "abcdg", 4: "bcfg", 5: "acdfg", 6: "acdefg", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
function digit(s: Sheet, d: string, at: (x: number, y: number) => Point, x: number, y: number, h: number, color: number) {
  const w = h * 0.52, t = h * 0.12, bar = (a: number, b: number, p: number, q: number) => s.quad(at(a, b), at(p, b), at(p, q), at(a, q), color);
  for (const k of segments[d]) {
    if (k === "a") bar(x, y + h - t, x + w, y + h); if (k === "g") bar(x, y + h / 2 - t / 2, x + w, y + h / 2 + t / 2); if (k === "d") bar(x, y, x + w, y + t);
    if (k === "f") bar(x, y + h / 2, x + t, y + h); if (k === "b") bar(x + w - t, y + h / 2, x + w, y + h); if (k === "e") bar(x, y, x + t, y + h / 2); if (k === "c") bar(x + w - t, y, x + w, y + h / 2);
  }
}

/* ---- Wattch: everything is on the meter ---- */
const meterTower: Make = (g) => {
  const s = new Sheet(), w = new Sheet();
  s.box(0, 0, 0, 1.15, 0.3, 1.15, c.stone).box(0, 0.3, 0, 0.9, 2.5, 0.9, c.lime).box(0, 2.8, 0, 1.15, 0.14, 1.15, c.wood).box(0, 2.94, 0, 0.95, 1.05, 0.95, c.lime);
  s.rod([0, 3.99, 0], [0, 4.85, 0], 0.8, 0.02, c.deep, 4);
  dial(s, [0, 3.46, 0.49], 0.4, 0, false);
  for (const y of [0.9, 1.8]) w.quad([-0.12, y, 0.462], [0.12, y, 0.462], [0.12, y + 0.45, 0.462], [-0.12, y + 0.45, 0.462], glass);
  s.mesh(g); w.mesh(g, lit);
};
const needle: Make = (g) => { new Sheet().tri([-0.045, -0.08, 0], [0.045, -0.08, 0], [0, 0.36, 0], c.coral).mesh(g); };
/** The shape of a load arriving and going idle, clipped into a hedge. An illustration, not data. */
const load = [0.35, 0.42, 0.38, 0.8, 1.45, 1.2, 1.7, 1.35, 0.8, 0.5, 0.4, 0.45, 0.36];
const hedge = topiary(4, [0x86ab74, 0x9cbb7c, 0x739b6d], 150, 0.24, (r) => { const u = r() * 12, i = Math.min(11, Math.floor(u)), h = load[i] + (load[i + 1] - load[i]) * (u - i); return { p: [(u / 12 - 0.5) * 5.4, 0.12 + Math.sqrt(r()) * h, (r() - 0.5) * 0.45], n: [0, 0.6, 0.8] }; });
const mill: Make = (g) => {
  new Sheet().rod([0, 0, 0], [0, 2.3, 0], 0.74, 0.44, c.lime, 10).rod([0, 2.3, 0], [0, 2.95, 0], 0.56, 0.02, c.deep, 10).rod([0, 2.35, 0.3], [0, 2.35, 0.72], 0.06, 0.06, c.wood, 5)
    .quad([-0.17, 0, 0.72], [0.17, 0, 0.72], [0.15, 0.62, 0.66], [-0.15, 0.62, 0.66], c.blue).mesh(g);
};
const sails: Make = (g) => {
  const s = new Sheet();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU, p = (x: number, y: number, z: number): Point => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
    s.quad(p(-0.03, 0, 0), p(0.03, 0, 0), p(0.03, 1.55, 0), p(-0.03, 1.55, 0), c.wood).quad(p(0.04, 0.35, 0), p(0.42, 0.35, 0.08), p(0.42, 1.5, 0.02), p(0.04, 1.5, -0.05), c.lime);
  }
  s.mesh(g);
};
/** One pennant for each independent study that used the libraries. */
const pennants = (n: number, span: number): Make => (g) => {
  const s = new Sheet(), y = (t: number) => 2.1 - Math.sin(t * Math.PI) * 0.5, x = (t: number) => (t - 0.5) * span, col = [c.coral, c.blue, c.straw, c.sage, c.plum];
  for (const e of [-1, 1]) s.rod([(e * span) / 2, 0, 0], [(e * span) / 2, 2.2, 0], 0.05, 0.04, c.wood, 5);
  for (let i = 0; i < 24; i++) s.rod([x(i / 24), y(i / 24), 0], [x((i + 1) / 24), y((i + 1) / 24), 0], 0.012, 0.012, c.ink, 3);
  for (let i = 0; i < n; i++) { const t = (i + 0.8) / (n + 0.6), d = 0.5 / n; s.tri([x(t - d * 0.8), y(t), 0], [x(t + d * 0.8), y(t), 0], [x(t), y(t) - 0.34, 0.03], col[i % 5]); }
  s.mesh(g);
};
/** A line from the one privileged reader to everyone who asks. */
const wires = (ends: [number, number][]): Make => (g) => {
  const s = new Sheet();
  for (const [x, z] of ends) { s.rod([x, 0, z], [x, 1.9, z], 0.045, 0.035, c.wood, 5).box(x, 1.8, z, 0.4, 0.06, 0.06, c.wood); for (let i = 0; i < 8; i++) { const p = (t: number): Point => [x * t, 1.86 + (1 - t) * 0.7 - Math.sin(t * Math.PI) * 0.35, z * t]; s.rod(p(i / 8), p((i + 1) / 8), 0.013, 0.013, c.ink, 3); } }
  s.mesh(g);
};

/* ---- Whisperbook: every house has a voice, except when it isn't sure ---- */
const books = (seed: number, n: number): Make => (g) => {
  const r = random(seed), s = new Sheet(); let y = 0;
  for (let i = 0; i < n; i++) { const h = 0.24 + r() * 0.14, w = 1.5 - i * 0.12 + r() * 0.2, x = (r() - 0.5) * 0.2, col = [c.deep, c.coral, c.sage, c.straw, c.plum][Math.floor(r() * 5)]; s.box(x, y, 0, w, 0.05, 1.1, col).box(x + 0.04, y + 0.05, 0, w - 0.1, h - 0.1, 1.02, 0xfaf2de).box(x, y + h - 0.05, 0, w, 0.05, 1.1, col).box(x - w / 2 + 0.03, y, 0, 0.06, h, 1.1, col); y += h; }
  s.mesh(g);
};
const horn: Make = (g) => {
  const s = new Sheet(); s.box(0, 0, 0, 0.8, 0.42, 0.7, c.wood).rod([0, 0.42, 0], [0, 0.47, 0], 0.3, 0.3, c.ink, 12).rod([0.2, 0.45, -0.1], [0.1, 1.0, -0.15], 0.05, 0.07, c.gold, 6);
  const ring = (k: number, a: number): Point => { const q = 0.08 + 0.62 * k ** 1.7, d = k * 0.85; return [0.1 - d * 0.5 + Math.cos(a) * q * 0.9, 1.0 + d * 0.55 + Math.sin(a) * q, -0.15 + d + Math.cos(a) * q * 0.4]; };
  for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) s.quad(ring(k / 4, (i / 9) * TAU), ring(k / 4, ((i + 1) / 9) * TAU), ring((k + 1) / 4, ((i + 1) / 9) * TAU), ring((k + 1) / 4, (i / 9) * TAU), k === 3 ? 0xf0cd84 : c.gold);
  s.mesh(g);
};
/** A speech bubble. An unsure one is left as an empty outline. */
const bubble = (color: number | null, lines: number): Make => (g) => {
  const s = new Sheet(), n = 16, p = (i: number, q = 1): Point => [Math.cos((i / n) * TAU) * 0.62 * q, Math.sin((i / n) * TAU) * 0.4 * q, 0];
  for (let i = 0; i < n; i++) color === null ? s.quad(p(i), p(i + 1), p(i + 1, 0.88), p(i, 0.88), 0xa9aeb5) : s.tri([0, 0, 0], p(i), p(i + 1), color);
  s.tri([-0.3, -0.32, 0], [-0.08, -0.38, 0], [-0.42, -0.68, 0], color ?? 0xa9aeb5);
  for (let i = 0; i < lines; i++) for (const z of [-0.015, 0.015]) s.quad([-0.36, 0.13 - i * 0.16, z], [0.36 - (i % 2) * 0.2, 0.13 - i * 0.16, z], [0.36 - (i % 2) * 0.2, 0.19 - i * 0.16, z], [-0.36, 0.19 - i * 0.16, z], 0xfffaf0);
  s.mesh(g);
};

/* ---- BP Log: a photo, a reading, and someone to check it ---- */
const monitor: Make = (g) => {
  const s = new Sheet(), w = new Sheet();
  s.box(0, 0, 0, 2.5, 0.22, 1.5, c.stone);
  const at = (x: number, y: number, e = 0.02): Point => [x, 0.22 + y * 1.85, 0.66 - y * 0.85 + e];
  s.quad(at(-1.15, 0, 0), at(1.15, 0, 0), at(1.15, 1, 0), at(-1.15, 1, 0), c.lime).quad([-1.15, 0.22, -0.65], [1.15, 0.22, -0.65], at(1.15, 1, 0), at(-1.15, 1, 0), c.chalk);
  for (const x of [-1.15, 1.15]) s.tri(at(x, 0, 0), [x, 0.22, -0.65], at(x, 1, 0), c.chalk);
  s.quad(at(-0.92, 0.12), at(0.5, 0.12), at(0.5, 0.92), at(-0.92, 0.92), 0xc2d4bd);
  [..."120"].forEach((d, i) => digit(s, d, (x, y) => at(x, y, 0.05), -0.78 + i * 0.4, 0.55, 0.3, c.ink));
  [..."80"].forEach((d, i) => digit(s, d, (x, y) => at(x, y, 0.05), -0.38 + i * 0.4, 0.17, 0.3, c.ink));
  for (const y of [0.3, 0.68]) s.quad(at(0.68, y, 0.04), at(0.98, y, 0.04), at(0.98, y + 0.18, 0.04), at(0.68, y + 0.18, 0.04), y > 0.5 ? c.coral : c.blue);
  s.mesh(g); w.mesh(g, lit);
};
const camera: Make = (g) => {
  const s = new Sheet();
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; s.rod([Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5], [0, 1.25, 0], 0.045, 0.035, c.wood, 5); }
  s.box(0, 1.25, 0, 0.72, 0.5, 0.42, c.ink).box(0.15, 1.75, 0, 0.26, 0.12, 0.25, c.ink).rod([0, 1.5, -0.2], [0, 1.5, -0.55], 0.19, 0.22, c.iron, 10).rod([0, 1.5, -0.55], [0, 1.5, -0.56], 0.17, 0, 0xbcd6e4, 10);
  s.mesh(g);
};
const heart = topiary(9, pinks, 90, 0.2, (r) => { const a = r() * TAU, k = Math.sqrt(r()), x = Math.sin(a) ** 3, y = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16; return { p: [x * k * 1.05, 1.55 + y * k * 1.05, (r() - 0.5) * 0.35], n: [x * 0.5, y * 0.5 + 0.3, 0.8] }; });
const heartStem: Make = (g) => { new Sheet().rod([0, 0, 0], [0, 0.7, 0], 0.09, 0.06, c.wood, 6).mesh(g); heart(g); };
const stele = (d: string, color: number): Make => (g) => { const s = new Sheet(); s.box(0, 0, 0, 0.78, 1.12, 0.2, c.lime); digit(s, d, (x, y) => [x, y, 0.115], -0.2, 0.2, 0.76, color); s.mesh(g); };
const slip: Make = (g) => {
  const s = new Sheet(), p = (y: number): Point => [0, y, Math.sin(y * 2.2) * 0.12];
  for (let i = 0; i < 6; i++) { const a = p(i * 0.28), b = p((i + 1) * 0.28); s.quad([-0.42, a[1], a[2]], [0.42, a[1], a[2]], [0.42, b[1], b[2]], [-0.42, b[1], b[2]], 0xfffbf0); }
  for (let i = 0; i < 3; i++) { const y = 0.45 + i * 0.36, z = p(y)[2] + 0.02; s.quad([-0.02, y, z], [0.3, y, z], [0.3, y + 0.07, z], [-0.02, y + 0.07, z], c.iron).tri([-0.3, y + 0.06, z], [-0.22, y - 0.03, z], [-0.21, y + 0.03, z], c.sage).tri([-0.22, y - 0.03, z], [-0.08, y + 0.17, z], [-0.21, y + 0.05, z], c.sage); }
  s.mesh(g);
};

/* ---- Leastward: each gate lets through a little less ---- */
const wall = (w: number, h: number, color: number, seal: number): Make => (g) => {
  gate(w, h, color)(g);
  const s = new Sheet(), len = 2.1;
  for (const q of [-1, 1]) { s.box(q * (w / 2 + 0.25 + len / 2), 0, 0, len, h * 0.55, 0.34, c.straw); for (let i = 0; i < 4; i++) s.box(q * (w / 2 + 0.5 + i * 0.55), h * 0.55, 0, 0.28, 0.2, 0.34, c.straw); }
  token(s, [0, h + 0.62, 0.05], seal);
  s.mesh(g);
};
function token(s: Sheet, [x, y, z]: Q, r: number) {
  const n = 12;
  for (let i = 0; i < n; i++) { const p = (t: number, q: number, d: number): Point => [x + Math.cos((t / n) * TAU) * q, y + Math.sin((t / n) * TAU) * q, z + d]; for (const e of [-0.05, 0.05]) s.tri([x, y, z + e], p(i, r, e), p(i + 1, r, e), c.gold, i % 2 ? 1.05 : 0.95).tri([x, y, z + e * 1.3], p(i, r * 0.6, e * 1.3), p(i + 1, r * 0.6, e * 1.3), 0xf3d489); s.quad(p(i, r, -0.05), p(i + 1, r, -0.05), p(i + 1, r, 0.05), p(i, r, 0.05), 0xb9893a); }
}
const booth: Make = (g) => {
  const s = new Sheet(), w = new Sheet();
  s.box(0, 0, 0, 0.8, 1.35, 0.8, c.deep).rod([0, 1.35, 0], [0, 1.9, 0], 0.72, 0.02, c.clay, 4).box(0, 0, 0.5, 0.95, 0.62, 0.22, c.wood);
  w.quad([-0.25, 0.7, 0.405], [0.25, 0.7, 0.405], [0.25, 1.15, 0.405], [-0.25, 1.15, 0.405], glass);
  s.mesh(g); w.mesh(g, lit);
};

/* ---- Areobot and the card table ---- */
const hexes: Make = (g) => {
  const s = new Sheet(), R = 0.86, kinds = "rrgrroocrrgogrrcroggrrr"; let k = 0;
  for (let q = -2; q <= 2; q++) for (let p = Math.max(-2, -q - 2); p <= Math.min(2, -q + 2); p++) {
    const x = R * 1.74 * (q + p / 2), z = R * 1.5 * p, t = kinds[k++ % kinds.length], h = t === "o" ? 0.05 : 0.13, col = { r: 0xd98b69, g: 0x9dbd7e, o: 0x8fbdd2, c: 0xd8d2c8 }[t]!;
    const e = (i: number, y: number): Point => [x + Math.sin((i / 6) * TAU) * R * 0.94, y, z + Math.cos((i / 6) * TAU) * R * 0.94];
    for (let i = 0; i < 6; i++) s.tri([x, h, z], e(i, h), e(i + 1, h), col, i % 2 ? 1 : 1.04).quad(e(i, 0), e(i + 1, 0), e(i + 1, h), e(i, h), 0xb9714f);
    if (t === "c") for (const [a, b, y] of [[-0.25, 0, 0.7], [0.2, 0.15, 0.95], [0.05, -0.3, 0.5]]) s.box(x + a, h, z + b, 0.24, y, 0.24, c.chalk);
    if (t === "g") s.rod([x, h, z], [x, h + 0.75, z], 0.32, 0.01, 0x7fa86c, 6).rod([x + 0.38, h, z + 0.2], [x + 0.38, h + 0.5, z + 0.2], 0.22, 0.01, 0x92b87a, 6);
  }
  s.mesh(g);
};
const dome = (r: number): Make => (g) => {
  const s = new Sheet(), w = new Sheet(), n = 10, p = (i: number, j: number): Point => { const a = (i / n) * TAU, b = (j / 4) * (Math.PI / 2); return [Math.cos(a) * Math.cos(b) * r, 0.2 + Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r]; };
  s.rod([0, 0, 0], [0, 0.2, 0], r * 1.08, r * 1.02, c.chalk, n);
  for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) (j === 0 && i % 2 ? w : s).quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), j === 0 && i % 2 ? glass : i % 2 ? 0xd4e4e8 : 0xbfd8e0);
  s.mesh(g); w.mesh(g, lit);
};
const rocket: Make = (g) => {
  const s = new Sheet(); s.rod([0, 0.45, 0], [0, 1.9, 0], 0.3, 0.32, c.lime, 9).rod([0, 1.9, 0], [0, 2.75, 0], 0.32, 0.02, c.coral, 9).rod([0, 0.2, 0], [0, 0.45, 0], 0.24, 0.18, c.iron, 8);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.4, x = Math.cos(a), z = Math.sin(a); s.tri([x * 0.28, 1.0, z * 0.28], [x * 0.75, 0, z * 0.75], [x * 0.28, 0.45, z * 0.28], c.coral); }
  s.mesh(g);
};
const stand: Make = (g) => { const s = new Sheet().rod([0, 0, 0], [0, 0.18, 0], 0.7, 0.58, c.wood, 10).rod([0, 0.18, 0], [0, 0.75, 0], 0.1, 0.07, c.gold, 6); for (let i = 0; i < 14; i++) { const p = (t: number): Point => { const a = (t / 14) * Math.PI - Math.PI / 2; return [Math.cos(a) * 1.02, 1.7 + Math.sin(a) * 1.02, 0]; }; s.rod(p(i), p(i + 1), 0.035, 0.035, c.gold, 4); } s.mesh(g); };
const mars: Make = (g) => {
  const s = new Sheet(), n = 14, m = 9, r = random(8), at = (i: number, j: number): Point => { const a = (i / n) * TAU, b = (j / m) * Math.PI; return [Math.sin(b) * Math.cos(a) * 0.88, Math.cos(b) * 0.88, Math.sin(b) * Math.sin(a) * 0.88]; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) s.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), j === 0 || j === m - 1 ? 0xf4ebe0 : r() > 0.88 ? 0x9dbd7e : r() > 0.9 ? 0x8fbdd2 : [0xd99a7c, 0xcf8260, 0xe3ae90][Math.floor(r() * 3)]);
  s.mesh(g);
};
function card(s: Sheet, m: T.Matrix4, face: number, mark: number | null, w = 0.46, h = 0.66) {
  const p = (x: number, y: number, z = 0): Point => { const v = new T.Vector3(x, y, z).applyMatrix4(m); return [v.x, v.y, v.z]; };
  s.quad(p(-w / 2, 0), p(w / 2, 0), p(w / 2, h), p(-w / 2, h), 0xfffaf0);
  for (const z of [-0.012, 0.012]) s.quad(p(-w * 0.4, h * 0.07, z), p(w * 0.4, h * 0.07, z), p(w * 0.4, h * 0.93, z), p(-w * 0.4, h * 0.93, z), face);
  if (mark !== null) s.quad(p(0, h * 0.28, 0.02), p(w * 0.22, h * 0.5, 0.02), p(0, h * 0.72, 0.02), p(-w * 0.22, h * 0.5, 0.02), mark);
}
const table: Make = (g) => {
  const s = new Sheet(); s.rod([0, 0, 0], [0, 0.85, 0], 0.16, 0.1, c.wood, 7).rod([0, 0.85, 0], [0, 0.97, 0], 1.35, 1.35, c.wood, 16).rod([0, 0.97, 0], [0, 0.985, 0], 1.22, 1.22, 0x86ad92, 16);
  // A hand of cards: you see the one you drew. The others only show their backs.
  for (let i = 0; i < 5; i++) card(s, new T.Matrix4().makeRotationZ((2 - i) * 0.26).setPosition((i - 2) * 0.24, 1.0 - Math.abs(i - 2) * 0.05, 0.62 + i * 0.012), i === 2 ? 0xfffaf0 : c.deep, i === 2 ? c.coral : c.blue, 0.5, 0.74);
  // And a house of them.
  for (let l = 0; l < 3; l++) for (let i = 0; i < 3 - l; i++) for (const q of [-1, 1]) { const m = new T.Matrix4().makeRotationZ(q * 0.32).setPosition((i - (2 - l) / 2) * 0.46 + q * 0.11, 0.99 + l * 0.6, -0.4); card(s, m, q > 0 ? c.rose : c.blue, 0xfffaf0, 0.02, 0.62); const n = m.clone().multiply(new T.Matrix4().makeRotationY(Math.PI / 2)); card(s, n, q > 0 ? c.rose : c.blue, null, 0.42, 0.62); }
  s.mesh(g);
};

/* ---- Borrowed Wings and Borrowed Shapes ---- */
const openBook: Make = (g) => {
  const s = new Sheet(), W = 2.9, D = 2.3;
  for (const q of [-1, 1]) {
    s.box(q * W / 2, 0, 0, W + 0.12, 0.09, D * 2 + 0.24, c.deep);
    for (let i = 0; i < 6; i++) { const y = (t: number) => 0.16 + 0.26 * Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 0.8 * (1 - t * 0.6), a = i / 6, b = (i + 1) / 6; s.quad([q * a * W, y(a), D], [q * b * W, y(b), D], [q * b * W, y(b), -D], [q * a * W, y(a), -D], 0xfcf5e4, 1 - i * 0.008).quad([q * a * W, 0.09, D], [q * b * W, 0.09, D], [q * b * W, y(b), D], [q * a * W, y(a), D], 0xeadfc8); }
  }
  s.mesh(g);
};
const maple: Make = (g) => {
  const s = new Sheet(); s.rod([0, 0, 0], [0.1, 1.5, 0], 0.17, 0.11, 0x8d6a5a, 7);
  for (const [x, y, z] of [[-1, 2.3, 0.1], [0.9, 2.5, -0.2], [0.1, 2.9, 0.3]] as Point[]) s.rod([0.1, 1.45, 0], [x, y, z], 0.09, 0.04, 0x8d6a5a, 5);
  s.mesh(g);
  topiary(21, reds, 46, 0.42, (r) => { const u = r() * 2 - 1, t = r() * TAU, q = Math.sqrt(1 - u * u); return { p: [q * Math.cos(t) * 1.55, 2.65 + u * 0.75, q * Math.sin(t) * 1.1], n: [q * Math.cos(t), u, q * Math.sin(t)] }; })(g);
};
const stairway: Make = (g) => { const s = new Sheet(); for (let i = 0; i < 7; i++) s.box(0, 0, -i * 0.26, 0.85, 0.24 + i * 0.24, 0.26, i % 2 ? c.coral : 0xeb9a82); s.mesh(g); };
const crescent: Make = (g) => {
  const s = new Sheet(), w = new Sheet(), n = 12;
  for (let i = 0; i < n; i++) { const p = (t: number, inner: boolean): Point => { const a = -0.55 + (t / n) * (Math.PI + 1.1) + Math.PI / 2, k = Math.sin((t / n) * Math.PI); return [Math.cos(a) * 0.55 + (inner ? 0.36 * k : 0), Math.sin(a) * 0.55, 0]; }; w.quad(p(i, false), p(i + 1, false), p(i + 1, true), p(i, true), 0xffe7a6); }
  s.rod([0, 0.5, 0], [0, 1.6, 0], 0.012, 0.012, c.ink, 3); s.mesh(g); w.mesh(g, lit);
};
const lighthouse: Make = (g) => {
  const s = new Sheet(), w = new Sheet(); s.rod([0, 0, 0], [0, 0.35, 0], 0.9, 0.74, c.stone, 10);
  for (let i = 0; i < 4; i++) s.rod([0, 0.35 + i * 0.65, 0], [0, 1 + i * 0.65, 0], 0.6 - i * 0.07, 0.53 - i * 0.07, i % 2 ? c.deep : c.lime, 10);
  s.rod([0, 2.95, 0], [0, 3.05, 0], 0.5, 0.5, c.wood, 10).rod([0, 3.5, 0], [0, 3.95, 0], 0.46, 0.02, c.deep, 10); w.rod([0, 3.05, 0], [0, 3.5, 0], 0.29, 0.29, 0xffe2a3, 8);
  s.mesh(g); w.mesh(g, lit);
};
/** Shadow, holding the outline of a spoon it borrowed. */
const shadow: Make = (g) => {
  const s = new Sheet(), n = 12, k = 0x55607a;
  for (let i = 0; i < n; i++) { const p = (t: number): Point => [Math.cos((t / n) * TAU) * 0.33, 1.42 + Math.sin((t / n) * TAU) * 0.46, 0]; s.tri([0, 1.42, 0], p(i), p(i + 1), k); }
  s.quad([-0.06, 0, 0], [0.06, 0, 0], [0.05, 1.05, 0], [-0.05, 1.05, 0], k).tri([-0.3, 0, 0], [0.3, 0, 0], [0, 0.22, 0], k); s.mesh(g);
};
const kite: Make = (g) => {
  const s = new Sheet(); s.tri([0, 0.8, 0], [-0.55, 0.1, 0.05], [0, 0.1, 0.16], c.rose).tri([0, 0.8, 0], [0.55, 0.1, 0.05], [0, 0.1, 0.16], c.straw).tri([0, -0.8, 0], [-0.55, 0.1, 0.05], [0, 0.1, 0.16], c.blue).tri([0, -0.8, 0], [0.55, 0.1, 0.05], [0, 0.1, 0.16], c.sage);
  for (let i = 0; i < 4; i++) s.tri([-0.12, -1 - i * 0.28, 0], [0.12, -1.1 - i * 0.28, 0], [0, -0.92 - i * 0.28, 0], i % 2 ? c.rose : c.straw); s.mesh(g);
};

/* ---- the greenhouse ---- */
const washing: Make = (g) => {
  const s = new Sheet(); for (const e of [-1, 1]) s.rod([e * 2, 0, 0], [e * 2, 1.7, 0], 0.05, 0.04, c.wood, 5); s.rod([-2, 1.62, 0], [2, 1.62, 0], 0.012, 0.012, c.ink, 3);
  for (let i = 0; i < 5; i++) { const x = -1.5 + i * 0.75; s.quad([x - 0.26, 0.85, 0.06], [x + 0.26, 0.88, 0.1], [x + 0.26, 1.6, 0], [x - 0.26, 1.6, 0], 0xfffaf0); for (let l = 0; l < 3; l++) s.quad([x - 0.18, 1.42 - l * 0.14, 0.05], [x + 0.18 - (l % 2) * 0.1, 1.42 - l * 0.14, 0.055], [x + 0.18 - (l % 2) * 0.1, 1.46 - l * 0.14, 0.05], [x - 0.18, 1.46 - l * 0.14, 0.045], [c.blue, c.coral, c.sage, c.plum, c.straw][i]); }
  s.mesh(g);
};
const plot = (): Make => (g) => { const s = new Sheet(); s.box(0, 0, 0, 2.2, 0.16, 0.6, 0xa98468); for (let i = 0; i < 6; i++) { const x = -0.9 + i * 0.36, h = 0.12 + i * 0.075; s.rod([x, 0.16, 0], [x, 0.16 + h, 0], 0.02, 0.015, 0x7fa86c, 4).tri([x, 0.16 + h * 0.6, 0], [x + 0.16, 0.2 + h, 0.05], [x, 0.16 + h, 0], 0x9dbd7e).tri([x, 0.16 + h * 0.6, 0], [x - 0.16, 0.2 + h, 0.05], [x, 0.16 + h, 0], 0x8fb374); } s.mesh(g); };
const plane: Make = (g) => { new Sheet().tri([0, 0, 0.55], [-0.36, 0.06, -0.4], [0, 0, -0.4], 0xfffaf0).tri([0, 0, 0.55], [0.36, 0.06, -0.4], [0, 0, -0.4], 0xf3ead8).tri([0, 0, 0.55], [0, -0.16, -0.4], [0, 0, -0.4], c.coral).mesh(g); };
const belfry: Make = (g) => { const s = new Sheet(); for (const x of [-0.45, 0.45]) s.box(x, 0, 0, 0.13, 1.8, 0.13, c.wood); s.box(0, 1.8, 0, 1.25, 0.12, 0.3, c.wood); [[-0.24, 0.2], [0.06, 0.15], [0.28, 0.11]].forEach(([x, r]) => s.rod([x, 1.75, 0], [x, 1.7 - r * 2.2, 0], r * 0.4, r, c.gold, 9)); s.mesh(g); };

/* ---- in between ---- */
const bridge: Make = (g) => {
  const s = new Sheet(), n = 10;
  for (let i = 0; i < n; i++) {
    const p = (q: number, z: number): Point => { const t = q / n; return [(t - 0.5) * 10, 0.1 + Math.sin(t * Math.PI) * 2.1, z]; };
    s.quad(p(i, 0.5), p(i + 1, 0.5), p(i + 1, -0.5), p(i, -0.5), c.wood);
    for (const z of [-0.5, 0.5]) { const a = p(i, z), b = p(i + 1, z); s.rod([a[0], a[1], z], [a[0], a[1] + 0.42, z], 0.035, 0.035, c.lime, 4).rod([a[0], a[1] + 0.42, z], [b[0], b[1] + 0.42, z], 0.03, 0.03, c.lime, 4); }
  }
  s.mesh(g);
};
const jetty: Make = (g) => { const s = new Sheet(); for (let i = 0; i < 7; i++) s.box(-1.5 + i * 0.5, 0.02, 0, 0.44, 0.08, 1.1, c.wood); for (const x of [-1.4, 0]) for (const z of [-0.5, 0.5]) s.box(x, -0.9, z, 0.1, 1.25, 0.1, c.wood); s.mesh(g); };

/** A phone with a number puzzle on it: tiles have piled up, and a seven is on its way down. */
const game: Make = (g) => {
  const s = new Sheet(), face = (x: number, y: number, w: number, h: number, z: number, color: number) => s.quad([x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z], color);
  s.box(0, 0.1, 0, 1.5, 2.5, 0.16, c.deep).rod([0, 0.1, -0.1], [0, 0, -0.5], 0.06, 0.06, c.iron, 5); face(-0.66, 0.3, 1.32, 2.14, 0.09, 0xf4f0e2);
  const pile = [[c.coral, "3"], [c.sage, "2"], [c.straw, "4"], [c.plum, "5"], [c.straw, "1"], [c.plum, "6"], null, [c.coral, "2"], [c.sage, "4"], null, null, null] as ([number, string] | null)[];
  const tile = (x: number, y: number, color: number, d: string) => { s.box(x + 0.15, y, 0.13, 0.29, 0.29, 0.08, color); digit(s, d, (a, b) => [a, b, 0.18], x + 0.1, y + 0.06, 0.18, 0xfffaf0); };
  pile.forEach((t, i) => t && tile(-0.64 + (i % 4) * 0.325, 0.33 + Math.floor(i / 4) * 0.32, t[0], t[1])); tile(0.01, 1.72, c.blue, "7");
  s.mesh(g);
};
/** A hedge maze on a tilted board. One wire finds its way through, from a battery to a light. */
const maze: Make = (g) => {
  const s = new Sheet(), w = new Sheet(), k = 0.44, W = 6, H = 4, lean = 0.62, C = Math.cos(lean), S = Math.sin(lean);
  /** A point on the board: along it, up it, and off its face. */
  const on = (u: number, v: number, off: number): Point => [(u - W / 2) * k, 0.28 + v * k * S + off * C, (H / 2 - v) * k * C + off * S];
  const slab = (u: number, v: number, a: number, b: number, lo: number, hi: number, color: number) => {
    const q = [[u, v], [u + a, v], [u + a, v + b], [u, v + b]], at = (i: number, h: number) => on(q[i % 4][0], q[i % 4][1], h);
    s.quad(at(0, hi), at(1, hi), at(2, hi), at(3, hi), color, 1.05); for (let i = 0; i < 4; i++) s.quad(at(i, lo), at(i + 1, lo), at(i + 1, hi), at(i, hi), color, i % 2 ? 0.86 : 0.93);
  };
  slab(-0.22, -0.22, W + 0.44, H + 0.44, -0.14, 0, c.wood); slab(-0.1, -0.1, W + 0.2, H + 0.2, 0, 0.02, 0xf4f0e2);
  for (const u of [0.2, W - 0.2]) { const top = on(u, H, -0.1); s.rod([top[0], 0, top[2] - 0.1], top, 0.07, 0.07, c.wood, 5); }
  const way: [number, number][] = [[0, 0], [1, 0], [1, 1], [1, 2], [0, 2], [0, 3], [1, 3], [2, 3], [2, 2], [2, 1], [3, 1], [3, 0], [4, 0], [5, 0], [5, 1], [4, 1], [4, 2], [4, 3], [5, 3]];
  const key = (a: number[], b: number[]) => [a, b].map(String).sort().join("|"), open = new Set(way.slice(1).map((p, i) => key(way[i], p)));
  for (const [a, b] of [[[0, 1], [0, 0]], [[2, 0], [2, 1]], [[3, 2], [3, 1]], [[3, 3], [3, 2]], [[5, 2], [5, 3]]]) open.add(key(a, b)); // dead ends
  const t = 0.16, hedge = (u: number, v: number, a: number, b: number) => slab(u - t / 2, v - t / 2, a + t, b + t, 0.02, 0.24, (u * 3 + v * 5) % 2 ? c.sage : 0x86ab86);
  hedge(0, 0, W, 0); hedge(0, H, W, 0); hedge(0, 0, 0, H); hedge(W, 0, 0, H);
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) { if (x + 1 < W && !open.has(key([x, y], [x + 1, y]))) hedge(x + 1, y, 0, 1); if (y + 1 < H && !open.has(key([x, y], [x, y + 1]))) hedge(x, y + 1, 1, 0); }
  way.slice(1).forEach((p, i) => { const q = way[i], u = Math.min(p[0], q[0]) + 0.43, v = Math.min(p[1], q[1]) + 0.43; slab(u, v, Math.abs(p[0] - q[0]) + 0.14, Math.abs(p[1] - q[1]) + 0.14, 0.02, 0.07, c.coral); });
  slab(0.2, 0.26, 0.5, 0.48, 0.02, 0.42, c.deep); slab(0.7, 0.4, 0.1, 0.2, 0.1, 0.32, c.gold);
  const foot = on(5.5, 3.5, 0.02), bulb = on(5.5, 3.5, 0.34); s.rod(foot, bulb, 0.13, 0.13, c.iron, 7);
  const [x, y, z] = bulb; w.rod([x, y, z], [x, y + 0.26, z], 0.13, 0.3, glass, 9).rod([x, y + 0.26, z], [x, y + 0.5, z], 0.3, 0.2, glass, 9).rod([x, y + 0.5, z], [x, y + 0.6, z], 0.2, 0.02, glass, 9);
  s.mesh(g); w.mesh(g, lit);
};
/** A red drop in front of a lamp. Turned the right way, its shadow on the screen is a heart. */
const drop: Make = (g) => {
  const s = new Sheet(), w = new Sheet(), n = 28;
  s.box(0, 0, 0, 2.1, 0.16, 1.7, c.wood).box(0, 0.16, -0.62, 1.9, 1.95, 0.1, c.lime);
  for (const x of [-1, 1]) s.box(x, 0.16, -0.62, 0.1, 2.05, 0.16, c.wood); s.box(0, 2.11, -0.62, 2.1, 0.1, 0.16, c.wood);
  const edge = (i: number): Point => { const a = (i / n) * TAU; return [Math.sin(a) ** 3 * 0.66, 1.2 + ((13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16) * 0.64, -0.555]; };
  for (let i = 0; i < n; i++) s.tri([0, 1.2, -0.555], edge(i + 1), edge(i), 0x6f6470);
  // The drop on its wire, and the lamp low in front, off to one side.
  s.rod([0.5, 0.16, 0.2], [0.5, 0.56, 0.2], 0.025, 0.025, c.iron, 5);
  const wide = [0.02, 0.2, 0.29, 0.3, 0.24, 0.14, 0.05, 0]; wide.slice(1).forEach((r, i) => s.rod([0.5, 0.52 + i * 0.115, 0.2], [0.5, 0.52 + (i + 1) * 0.115, 0.2], wide[i], r, 0xc9402f, 10));
  s.rod([-0.62, 0.16, 0.55], [-0.62, 0.52, 0.55], 0.15, 0.05, c.iron, 8).rod([-0.62, 0.62, 0.72], [-0.5, 0.68, 0.42], 0.1, 0.2, c.deep, 9); w.rod([-0.5, 0.68, 0.42], [-0.49, 0.685, 0.4], 0.18, 0.1, glass, 9);
  s.mesh(g); w.mesh(g, lit);
};
/** Three houses under one lamp, and the blue, pink and yellow shadows they throw. */
const houses: Make = (g) => {
  const s = new Sheet(), w = new Sheet();
  s.box(0, 0, 0, 2.5, 0.16, 2, c.chalk);
  for (const [x, z, h, roof, shade] of [[-0.75, -0.45, 0.75, c.deep, 0x86a9d6], [0.05, -0.6, 1.15, c.coral, 0xe7a3b6], [0.8, -0.4, 0.6, c.straw, 0xecc968]]) {
    s.box(x, 0.16, z, 0.5, h, 0.5, c.lime).rod([x, 0.16 + h, z], [x, 0.56 + h, z], 0.42, 0.02, roof, 4);
    w.quad([x - 0.08, 0.16 + h * 0.5, z + 0.256], [x + 0.08, 0.16 + h * 0.5, z + 0.256], [x + 0.08, 0.36 + h * 0.5, z + 0.256], [x - 0.08, 0.36 + h * 0.5, z + 0.256], glass);
    const far = Math.min(0.96, z + 0.28 + h * 1.15), lean = x * 0.28;
    s.quad([x - 0.25, 0.175, z + 0.26], [x + 0.25, 0.175, z + 0.26], [x + 0.25 + lean, 0.175, far - 0.16], [x - 0.25 + lean, 0.175, far - 0.16], shade).tri([x - 0.25 + lean, 0.175, far - 0.16], [x + 0.25 + lean, 0.175, far - 0.16], [x + lean * 1.2, 0.175, far], shade);
  }
  s.rod([1.1, 0.16, -0.85], [1.1, 2.3, -0.85], 0.04, 0.03, c.iron, 5).rod([1.1, 2.3, -0.85], [0.05, 2.5, -0.75], 0.03, 0.025, c.iron, 5).rod([0.05, 2.5, -0.75], [0.05, 2.3, -0.75], 0.04, 0.2, c.iron, 8); w.rod([0.05, 2.3, -0.75], [0.05, 2.2, -0.75], 0.16, 0.08, glass, 8);
  s.mesh(g); w.mesh(g, lit);
};

/** What a new project can put up: how tall it is, the room it needs and what the red sheet folds into there. */
const objects: Record<Shelf, { make: Make; pin: number; room: number; fold: Fold; size?: number }> = {
  books: { make: books(21, 7), pin: 2.3, room: 0.9, fold: "book", size: 1.1 }, camera: { make: camera, pin: 2.2, room: 0.8, fold: "flat", size: 1.1 }, cards: { make: table, pin: 3.2, room: 1.3, fold: "fan", size: 1.1 },
  chart: { make: (g) => { meterTower(g); const h = new T.Group(); h.position.set(0, 3.29, 0.51); h.rotation.z = -0.5; needle(h); g.add(h); }, pin: 4.6, room: 0.9, fold: "trace" },
  dome: { make: dome(1.2), pin: 2.1, room: 1.2, fold: "globe" }, drop: { make: drop, pin: 2.9, room: 1.15, fold: "flat", size: 1.1 }, game: { make: game, pin: 3, room: 0.95, fold: "fan" }, gate: { make: wall(1.1, 2.1, c.plum, 0.31), pin: 3.3, room: 1.4, fold: "stairs" }, horn: { make: horn, pin: 2.7, room: 0.9, fold: "fan", size: 1.2 }, houses: { make: houses, pin: 3.1, room: 1.35, fold: "flat" }, lighthouse: { make: lighthouse, pin: 4.6, room: 1, fold: "flat", size: 1.05 },
  maze: { make: maze, pin: 2.7, room: 1.15, fold: "trace" }, monitor: { make: monitor, pin: 2.7, room: 1.4, fold: "heart" }, phone: { make: phone, pin: 2.5, room: 0.8, fold: "fan" }, rocket: { make: rocket, pin: 3.6, room: 0.8, fold: "plane", size: 1.2 }, tower: { make: tower, pin: 4.2, room: 1.2, fold: "stairs" }, workbench: { make: workbench, pin: 2.4, room: 1.2, fold: "plane" },
};

export function buildWorld(scene: T.Scene, arrivals: Arrival[] = []) {
  const live: ((time: number, wind: number, hour: number) => void)[] = [], living: Living[] = [], motes: Mote[] = [], residents: Resident[] = [];
  const paths: { a: T.Vector3; b: T.Vector3; w: number }[] = [];
  const awake = (n: number) => ink.uTown.value[n];

  towns.forEach((v, n) => {
    const b = bins(), r = random(n * 31 + 9), taken: [number, number, number][] = [];
    const spot = (x: number, z: number, up = 0) => { const p = v.spot(x, z); return p.setY(Math.max(0.12, height(p.x, p.z)) - 0.03 + up); };
    const put = (x: number, z: number, make: Make, size = 1, turn = 0, sway = 0, room = 1) => { const g = new T.Group(); g.position.copy(spot(x, z)); g.rotation.y = v.yaw + turn; g.scale.setScalar(size); make(g); r(); pour(g, b, { sway }); taken.push([x, z, room * size]); return g.position; };
    const move = (x: number, z: number, up: number, make: Make, size = 1, turn = 0, forward = 0) => { r(); const p = spot(x, z, up); p.x += Math.sin(v.yaw + turn) * forward; p.z += Math.cos(v.yaw + turn) * forward; return mover(scene, make, p, v.yaw + turn, size); };
    const alight = (id: string, x: number, z: number, pin: number, fold: Fold, sx: number, sz: number, size = 1, up = 0) => { living.push({ id, town: n, at: spot(x, z), pin, fold, sheet: spot(sx, sz, up), size }); taken.push([sx, sz, 1.3]); };
    const walk = (size: number, ...points: [number, number][]) => { residents.push({ town: n, path: points.map(([x, z]) => spot(x, z)), size }); for (const [x, z] of points) taken.push([x, z, 0.5]); };
    const ways: [number, number][] = [], lamps = [[-4.3, 3], [-4.2, -1.2], [2.4, 4.9]];
    const road = (w: number, ...points: [number, number][]) => { for (let i = 1; i < points.length; i++) for (let t = 0; t <= 1; t += 0.1) ways.push([points[i - 1][0] + (points[i][0] - points[i - 1][0]) * t, points[i - 1][1] + (points[i][1] - points[i - 1][1]) * t]); for (let i = 1; i < points.length; i++) paths.push({ a: spot(...points[i - 1]), b: spot(...points[i]), w }); };
    const f = -v.side * 0.35;
    let homes: Home[] = [{ roof: c.clay }, { roof: c.tile }, { roof: c.rose }];

    if (n === 0) {
      put(0.2, -1.4, observatory, 1.15, f * 0.6, 0, 2); alight("wattch", 0.2, -1.4, 4.3, "trace", -2.6, 2.4, 0.8);
      put(0.2, -1.4, wires([[3.6, 1.2], [-3.1, -2.2], [3.1, -4.2]].map(([x, z]) => [x * Math.cos(v.side < 0 ? Math.PI : 0), z] as [number, number])), 1, 0, 0, 0);
      put(-3.2, -4.6, meterTower, 0.95, f, 0, 0.9); const hand = move(-3.2, -4.6, 3.29, needle, 0.95, f, 0.51);
      live.push((time, wind) => { hand.rotation.z = 1.75 - awake(0) * (2.1 + 0.5 * Math.sin(time * 0.7) + 0.02 * wind + 0.12 * Math.sin(time * 5)); });
      put(1.5, 3.2, hedge, 0.95, f * 0.4, 0.2, 1.6);
      put(-1.2, -5.8, pennants(19, 5.4), 1, 0.1, 0.35, 1);
      put(5.4, 0.4, mill, 1.1, f, 0, 1.1); alight("pyjoules", 5.4, 0.4, 3.9, "trace", 3.4, 2.5, 0.7);
      const s = move(5.4, 0.4, 2.55, sails, 1.05, f, 0.82); let turn = 0.4, before = 0;
      live.push((time, wind) => { turn += Math.min(0.1, Math.max(0, time - before)) * wind * 0.05 * awake(0); before = time; s.rotation.z = turn; });
      homes = [{ roof: c.deep, dial: 0.3, stack: 2 }, { roof: c.clay, dial: 0.75, stack: 4 }, { roof: c.sage, dial: 0.5, stack: 3 }, { roof: c.straw, dial: 0.15, stack: 1 }];
      walk(0.42, [-3.8, 0.4], [-1.8, 0.8], [0.2, 1.6], [-2.4, 0.2]); road(0.8, [-5, 1.2], [-1, 1], [5, 1.8]);
    }
    if (n === 1) {
      put(0.2, -1.2, pavilion, 1.15, f * 0.4, 0, 2.1); alight("whisperbook", 0.2, -1.2, 3.9, "book", -2.5, 2, 0.85);
      put(3.2, 1.5, horn, 1.25, f, 0, 0.9); put(4.9, -0.6, books(5, 5), 1.05, 0.3, 0, 1); put(-3.4, -3.4, books(12, 7), 0.9, -0.2, 0, 1); put(1, 3.1, books(31, 2), 0.7, 0.5, 0, 0.7);
      put(5.6, 2.2, phone, 1, f, 0, 0.8); alight("decoding", 5.6, 2.2, 2.5, "fan", 3.9, 3.5, 0.55);
      // Every home speaks in its own colour. One isn’t sure who is talking, and stays blank.
      [[-2.2, 2.9, c.coral], [2.2, 2.8, c.blue], [4.6, 2.6, c.sage], [-4, 3.3, c.plum], [6.4, 3.5, null]].forEach(([x, up, color], i) => { const z = [-3.4, -4.6, -3.2, -2.2, -1.8][i], g = move(x as number, z, up as number, bubble(color as number | null, color === null ? 0 : 2), 0.95, f * 0.5), y = g.position.y; live.push((time) => { const k = range(awake(1), 0.55 + i * 0.07, 0.75 + i * 0.05); g.position.y = y + Math.sin(time * 0.9 + i * 1.7) * 0.1; g.scale.setScalar(0.95 * k * (color === null ? 1 : 1 + 0.05 * Math.sin(time * 2.4 + i * 2))); g.visible = k > 0.01; }); });
      homes = [{ roof: c.coral, book: true, door: c.deep }, { roof: c.deep, book: true, door: c.coral }, { roof: c.sage, book: true, door: c.wood }, { roof: c.plum, book: true, door: c.deep }];
      walk(0.42, [-1.6, 1.5]); walk(0.3, [-3.6, 0.6], [-2.8, 1], [-3.2, 1.8]); walk(0.3, [0.4, 1.7]); road(0.8, [-5, 1.4], [0, 1.2], [6, 0.8]);
    }
    if (n === 2) {
      put(0.4, -1.6, monitor, 1.15, f, 0, 1.6); alight("bplog", 0.4, -1.6, 2.8, "heart", -2.8, 1.8, 0.8);
      put(1.8, 2, camera, 1.1, f - 0.3, 0, 0.7); put(4.6, 0.6, heartStem, 1.15, f, 0.3, 1);
      [..."1257"].forEach((d, i) => put(-3.4 + i * 1.25, -4.6 - (i % 2) * 0.4, stele(d, [c.coral, c.deep, c.wood, c.plum][i]), 1, f * 0.6, 0, 0.6));
      put(3.4, 3.1, slip, 0.85, f, 0, 0.6);
      for (let i = 0; i < 6; i++) put(-1.4 + i * 1.2, 3.8 + (i % 2) * 0.4, bush(i + 40, pinks, 0.9), 1, 0, 0.4, 0.3);
      homes = [{ roof: c.sage, wall: 0xf3f4ea }, { roof: c.blue, wall: 0xf3f4ea }, { roof: c.rose, wall: 0xf3f4ea }];
      walk(0.42, [-1.4, 0.9], [0.4, 1], [1.2, 1.4]); road(0.8, [-5, 1.2], [-1, 0.9], [4, 1.6]);
    }
    if (n === 3) {
      const gates = [[2.4, 1.55, 2.6, 0.42], [-0.6, 1.1, 2.1, 0.31], [-3.4, 0.7, 1.65, 0.21]]; gates.forEach(([z, w, h, k], i) => put(0.4, z, wall(w, h, [c.clay, c.plum, c.deep][i], k), 1.1, 0, 0, 1.5));
      alight("leastward", 0.4, 0.4, 3.6, "stairs", -3, 3.4, 0.7);
      put(4.6, -4.8, tower, 1.15, f * 0.5, 0, 1.3); put(2.7, 4, booth, 0.95, f, 0, 0.7);
      // A token loses a little of itself at each gate. One that asks for too much turns back.
      const coin: Make = (g) => { const s = new Sheet(); token(s, [0, 0, 0], 0.36); s.mesh(g); }, good = move(0.4, 5, 0.75, coin), bad = move(0.4, 5, 0.9, coin, 1.5), a = spot(0.4, 5), z = spot(0.4, -5);
      live.push((time) => { const k = awake(3), p = (time * 0.055) % 1, g = p * 10; good.position.lerpVectors(a, z, p).setY(0.95 - p * 0.4); good.scale.setScalar(Math.max(0.01, k * (1 - 0.27 * range(g, 2.3, 2.8) - 0.25 * range(g, 5.3, 5.8) - 0.2 * range(g, 8.1, 8.6)) * range(p, 0, 0.05) * (1 - range(p, 0.94, 1)))); good.rotation.y = v.yaw + time * 1.3;
        const q = (time * 0.055 + 0.5) % 1, s = q < 0.42 ? q / 0.42 : 1 - (q - 0.42) / 0.58; bad.position.lerpVectors(a, z, s * 0.5).setY(1.05); bad.scale.setScalar(Math.max(0.01, 1.5 * k * (0.86 + 0.14 * (1 - range(s, 0.2, 0.3))) * range(q, 0, 0.05) * (1 - range(q, 0.94, 1)))); bad.rotation.y = v.yaw + Math.sin(time * 9) * 0.25 * range(s, 0.94, 1); });
      homes = [{ roof: c.clay, wall: 0xefdcb8 }, { roof: c.tile, wall: 0xf3e4c6 }, { roof: c.straw, wall: 0xefdcb8 }];
      walk(0.42, [2, 5], [-1.6, 4.4], [-3.6, 1.6]); road(0.9, [-5, 1.5], [-2, 4.4], [0.4, 4.6], [0.4, -5]);
    }
    if (n === 4) {
      put(0.6, -2.2, hexes, 1.1, 0.2, 0, 3.6); put(-3.6, -4.4, dome(1.1), 1, f, 0, 1.1); put(5.4, -4.6, dome(1.35), 1, f, 0, 1.3); put(3.6, -6.6, dome(0.8), 1, f, 0, 0.8); put(5.4, -0.6, rocket, 1.25, 0.3, 0, 0.8);
      put(-2.2, 2.2, stand, 1.1, f, 0, 0.9); alight("areobot", -2.2, 2.2, 3.4, "globe", -3.9, 3.8, 0.55);
      const ball = move(-2.2, 2.2, 1.87, mars, 1.1); live.push((time) => ball.rotation.set(0.35, time * 0.25, 0));
      put(2.8, 3, table, 1.15, f, 0, 1.4); alight("innovation", 2.8, 3, 3.3, "fan", 0.4, 4.4, 0.62);
      homes = [];
      walk(0.42, [1, 2.2]); walk(0.34, [-3.8, -1.2], [-3.4, 0.4], [-4, 1]); road(0.7, [-5, 1.4], [-1, 1.4], [5, 1.6]);
    }
    if (n === 5) {
      put(0.4, -1.4, openBook, 1.15, f * 0.5, 0, 3.3); const deck = 0.3;
      const on = (x: number, z: number, make: Make, size: number, turn = 0, sway = 0) => { const g = new T.Group(); g.position.copy(spot(x, z, deck)); g.rotation.y = v.yaw + turn; g.scale.setScalar(size); make(g); r(); pour(g, b, { sway }); return g.position; };
      on(-1, -1.8, maple, 1.15, f, 0.5); on(2.3, -1.6, stairway, 1, f + 0.4); on(1, 0.2, bush(77, reds, 0.8), 1);
      const moon = move(2.3, -3, 4, crescent, 1.1, f); live.push((time) => { moon.rotation.z = Math.sin(time * 0.6) * 0.08; });
      alight("wings", -0.4, -1.4, 4.7, "wings", -3, 2.6, 0.62, 1.2);
      put(5.4, -3.6, lighthouse, 1.1, 0, 0, 1); alight("shapes", 5.4, -3.6, 4.6, "flat", 4.6, 2.2, 0.62, 0.5);
      put(3.9, 1.4, shadow, 1, f, 0, 0.4); motes.push({ at: spot(3.4, 1.8, 1.7), kind: "glow", town: 5 });
      const fly = move(-3.4, -4.6, 4.2, kite, 0.95), k0 = fly.position.clone(); live.push((time, wind) => { const a = awake(5); fly.position.set(k0.x + a * Math.sin(time * 0.7) * 0.7, k0.y + a * (0.4 + 0.02 * wind + Math.sin(time * 1.1) * 0.25), k0.z); fly.rotation.z = 0.25 + a * Math.sin(time * 0.9) * 0.25; });
      homes = [{ roof: c.deep }, { roof: c.rose }, { roof: c.plum }]; for (let i = 0; i < 26; i++) motes.push({ at: spot(-1 + (r() - 0.5) * 4, -1.6 + (r() - 0.5) * 4, 2.4 + r()), kind: "petal", town: 5 });
      walk(0.42, [-3.4, 0.6], [-2.6, 2], [0.4, 2.8]); road(0.8, [-5, 1.4], [-2.6, 1.6], [4.4, 2]);
    }
    if (n === 6) {
      put(0.8, -1.6, greenhouse, 1.45, f * 0.6, 0, 2.2); put(4.8, 0.4, washing, 1, f, 0.3, 1.6); alight("notebook", 4.8, 0.4, 2.4, "book", 3, 2.6, 0.62);
      put(-2, 2.6, postbox, 1.3, f, 0, 0.8); alight("contact", -2, 2.6, 2.4, "plane", -0.2, 3.6, 0.7, 1.1);
      for (let i = 0; i < 3; i++) put(-0.6 + i * 0.1, -4.6 - i * 0.9, plot(), 1.1, 0, 0.2, 0.8); put(-3.2, -2.6, belfry, 1.05, f, 0, 0.8);
      for (let i = 0; i < 3; i++) { const g = move(-1.5, 0, 3.4, plane, 0.8), o = spot(-1.5, 0, 3.6); live.push((time) => { const a = time * 0.32 + i * 2.1, q = 3.4 + i * 0.7; g.position.set(o.x + Math.cos(a) * q, o.y + i * 0.5 + Math.sin(a * 2) * 0.35, o.z + Math.sin(a) * q); g.rotation.set(0.1 * Math.cos(a * 2), -a, 0.3); g.visible = awake(6) > 0.5; }); }
      homes = [{ roof: c.sage }, { roof: c.clay }]; for (let i = 0; i < 10; i++) put(-3.6 + r() * 9, 4.2 + r() * 1.2, flowers(i + 60, [c.coral, c.straw, 0xf7f0e0, c.plum]), 1, 0, 0.5, 0.2);
      walk(0.42, [-3.2, 0.8], [-1.4, 1], [0.8, 1.4]); road(0.8, [-5, 1.4], [-1, 1.2], [5, 2]);
    }

    /* newer projects take the freest spot beside the older ones, off the road */
    for (const a of arrivals) if (a.town === n) {
      const o = objects[a.stands], size = o.size ?? 1, room = o.room * size;
      const gap = (x: number, z: number) => Math.min(...taken.map(([p, q, w]) => Math.hypot(p - x, q - z) - w), ...ways.map(([p, q]) => Math.hypot(p - x, q - z) - 0.3), ...lamps.map(([p, q]) => Math.hypot(p - x, q - z) - 0.4));
      const best = (from: [number, number], to: [number, number], score: (x: number, z: number) => number) => { let top = -Infinity, at: [number, number] = from; for (let x = from[0]; x <= to[0]; x += 0.4) for (let z = from[1]; z <= to[1]; z += 0.4) { const s = score(x, z); if (s > top) { top = s; at = [x, z]; } } return at; };
      // Further back or far to the side, it would be hidden or out of the picture.
      const [x, z] = best([-3.6, -4.4], [6.2, 6.4], (x, z) => Math.min(0.3, gap(x, z) - room) * 4 + z * 0.12 - Math.abs(x - 1) * 0.16 - Math.max(0, x - 4) * 0.35 - Math.max(0, z - 4.4) * Math.max(0, x + 0.6) * 0.3);
      const g = new T.Group(); g.position.copy(spot(x, z)); g.rotation.y = v.yaw + f; g.scale.setScalar(size); o.make(g); pour(g, b); taken.push([x, z, room]);
      const [sx, sz] = best([x - 2.4, z + 0.4], [x + 2.4, z + 2.2], (p, q) => Math.min(0.2, gap(p, q) - 0.6) * 4 - Math.abs(Math.abs(p - x) - 1.9) - Math.abs(q - z - 1) * 0.4);
      living.push({ id: a.id, town: n, at: spot(x, z), pin: o.pin * size, fold: o.fold, sheet: spot(sx, sz), size: 0.6 }); taken.push([sx, sz, 1]);
    }

    /* homes and plants fill in around what matters, never in front of it */
    const free = (x: number, z: number, room: number) => taken.every(([a, d, q]) => Math.hypot(a - x, d - z) > q + room);
    for (let i = 0, made = 0; i < 160 && made < 6 && homes.length; i++) {
      const a = r() * TAU, q = 3.4 + r() * 5.4, x = Math.cos(a) * q, z = Math.sin(a) * q;
      if (x < -4 || z > (x > 6.4 ? 0.8 : -2.4) || !free(x, z, 0.85)) continue;
      const p = put(x, z, home(n * 10 + made, homes[made % homes.length]), 1 + r() * 0.25, f * (0.4 + r() * 0.8), 0, 0.95); motes.push({ at: p.clone().add(new T.Vector3(0, 2.1, 0)), kind: "smoke", town: n }); made++;
    }
    const leaf = [greens, greens, pinks, olives, olives, reds, greens][n];
    for (let i = 0, made = 0; i < 200 && made < 17; i++) {
      const a = r() * TAU, q = 5 + r() * 10, x = Math.cos(a) * q, z = Math.sin(a) * q;
      if (x < -3.8 || z > (x > 8.5 ? 3 : -2) || !free(x, z, 0.75)) continue; const p = spot(x, z); if (toRiver(p.x, p.z) < 5.6) continue;
      put(x, z, n === 4 && made % 3 ? bush(made, [0xc98d6a, 0xdba486], 1.2) : made % 4 === 1 ? cypress(made + n) : tree(made * 3 + n, made % 3 === 0 ? leaf : greens), 0.85 + r() * 0.5, 0, 0.8, 0.8); made++;
    }
    for (let i = 0; i < 26; i++) { const x = -4.4 + r() * 11, z = -7 + r() * 12.5; if (free(x, z, 0.25)) put(x, z, i % 3 ? flowers(i + n * 40, [[c.straw, 0xf7f0e0, c.blue], [c.plum, 0xf7f0e0], [c.rose, 0xf7f0e0], [c.straw, c.coral], [c.clay, 0xf0d2b8], [c.coral, c.straw], [c.coral, c.plum, 0xf7f0e0]][n], 7, 0.5) : bush(i + n, n === 4 ? [0xc98d6a, 0xdba486] : greens, 0.8), 1, 0, 0.6, 0.15); }
    for (const [x, z] of lamps) { const p = put(x, z, lantern, 1.05, 0, 0, 0.3); motes.push({ at: p.clone().setY(p.y + 1.5), kind: "glow", town: n }); }
    for (let i = 0; i < 9; i++) motes.push({ at: spot(-4 + r() * 10, -4 + r() * 8, 0.6 + r() * 1.6), kind: "fly", town: n });
    { const g = new T.Group(), p = riverAt(v.s + -1.4), d = heading(v.s - 1.4); g.position.set(p.x - d.z * v.side * 3.5, 0.06, p.z + d.x * v.side * 3.5); g.rotation.y = v.yaw + (v.side > 0 ? 0 : Math.PI); jetty(g); pour(g, b); }
    set(scene, b);
  });

  /* the land */
  {
    const step = 1.3, nx = Math.floor((bounds.X1 - bounds.X0) / step), nz = Math.floor((bounds.Z1 - bounds.Z0) / step), p = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array(p.length), ix: number[] = [], tint = new T.Color(), near = new T.Color(), sand = new T.Color(0xeedfbd), lane = new T.Color(0xefdfc2), far = new T.Color(0xaebfcb);
    const tones = [0xc4d6a4, 0xb3cc9b, 0xd3dcab, 0xa8c69c].map((h) => new T.Color(h));
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = bounds.X0 + i * step, z = bounds.Z0 + j * step, y = height(x, z), n = j * (nx + 1) + i, d = toRiver(x, z), m = 1.5 + 1.49 * Math.sin(x * 0.21 + Math.sin(z * 0.17) * 2), q = Math.floor(m);
      tint.copy(tones[q]).lerp(tones[q + 1], m - q);
      for (const t of towns) tint.lerp(near.set(t.tint), (1 - range(Math.hypot(x - t.centre.x, z - t.centre.z), 7, 14)) * (t.id === "areobot" ? 0.95 : 0.6));
      tint.lerp(far, range(y, 2, 9) * 0.8).lerp(sand, 1 - range(d, 3.2, 5.2));
      for (const { a, b, w } of paths) { const ex = b.x - a.x, ez = b.z - a.z, u = Math.min(1, Math.max(0, ((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez))); tint.lerp(lane, (1 - range(Math.hypot(a.x + ex * u - x, a.z + ez * u - z), w * 0.6, w * 1.9)) * 0.9); }
      p.set([x, y, z], n * 3); col.set([tint.r, tint.g, tint.b], n * 3);
      if (i < nx && j < nz) ix.push(n, n + nx + 1, n + 1, n + 1, n + nx + 1, n + nx + 2);
    }
    const g = new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(p, 3)).setAttribute("color", new T.BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals();
    const m = new T.Mesh(g, inked(new T.MeshLambertMaterial({ vertexColors: true }), "ground")); m.receiveShadow = true; scene.add(m);
  }
  /* the river, which knows how far along and how far across it is */
  {
    const n = 420, across = 8, p: number[] = [], flow: number[] = [], ix: number[] = [], normal: number[] = [];
    for (let i = 0; i <= n; i++) { const s = (i / n) * LENGTH, o = riverAt(s), d = heading(s); for (let j = 0; j <= across; j++) { const w = (j / across - 0.5) * 8.2; p.push(o.x - d.z * w, -0.26, o.z + d.x * w); flow.push(s, j / across); normal.push(0, 1, 0); if (i < n && j < across) { const a = i * (across + 1) + j; ix.push(a, a + 1, a + across + 1, a + 1, a + across + 2, a + across + 1); } } }
    const g = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(p, 3)).setAttribute("aFlow", new T.Float32BufferAttribute(flow, 2)).setAttribute("normal", new T.Float32BufferAttribute(normal, 3)); g.setIndex(ix);
    const m = new T.Mesh(g, inked(new T.MeshLambertMaterial({ color: 0xa9cdd8, side: T.DoubleSide }), "water")); m.receiveShadow = true; scene.add(m);
  }
  /* the country between towns */
  const b = bins(), r = random(404);
  for (let i = 0; i < 900; i++) {
    const x = bounds.X0 + 4 + r() * (bounds.X1 - bounds.X0 - 8), z = bounds.Z0 + 4 + r() * (bounds.Z1 - bounds.Z0 - 8), d = toRiver(x, z), y = height(x, z);
    if (d < 6.4 || (d > 17 && i % 3) || towns.some((t) => Math.hypot(x - t.centre.x, z - t.centre.z) < 14)) continue;
    const g = new T.Group(); g.position.set(x, y - 0.05, z); g.scale.setScalar(0.85 + r() * 0.65);
    (i % 9 === 0 ? tree(i, pinks) : i % 5 === 0 ? cypress(i) : i % 4 === 0 ? bush(i, greens, 1.3) : tree(i, i % 3 ? greens : olives))(g); pour(g, b, { sway: 0.8 });
  }
  for (let s = 6; s < LENGTH - 4; s += 1.7) { const o = riverAt(s), d = heading(s), q = r() > 0.5 ? 1 : -1, w = 4.2 + r() * 1.3; if (towns.some((t) => t.side === q && Math.abs(t.s - s) < 7)) continue; const g = new T.Group(), x = o.x - d.z * q * w, z = o.z + d.x * q * w; g.position.set(x, Math.max(-0.25, height(x, z)) - 0.05, z); (r() > 0.4 ? reeds(s) : flowers(s, [c.straw, 0xf7f0e0, c.blue], 8, 0.6))(g); pour(g, b, { sway: 0.9 }); }
  for (const [i, k] of [[0, 0.5], [2, 0.55], [4, 0.5]]) { const s = towns[i].s + (towns[i + 1].s - towns[i].s) * k, o = riverAt(s), d = heading(s), g = new T.Group(); g.position.set(o.x, 0, o.z); g.rotation.y = Math.atan2(-d.x, -d.z); bridge(g); pour(g, b); }
  set(scene, b);

  /* birds */
  for (let i = 0; i < 9; i++) {
    const g = group(scene), wings = [-1, 1].map((s) => mover(g, (q) => { new Sheet().tri([0, 0, 0.12], [0, 0, -0.16], [s * 0.42, 0.02, -0.08], c.iron).mesh(q); }, new T.Vector3())), o = towns[i % towns.length].centre;
    live.push((t, _w, hour) => { const a = t * 0.22 + i * 2.1; g.visible = awake(i % towns.length) > 0.5 && hour > 6 && hour < 20; g.position.set(o.x + Math.cos(a) * (4 + (i % 3)), 5.4 + Math.sin(t * 0.5 + i) * 0.5 + (i % 3) * 0.5, o.z + Math.sin(a) * 5); g.rotation.y = -a + Math.PI; wings.forEach((w, s) => { w.rotation.z = (s ? 1 : -1) * Math.sin(t * 6 + i) * 0.55; }); });
  }
  return { living, motes, residents, tick(time: number, wind: number, hour: number) { for (const f of live) f(time, wind, hour); } };
}
