// Where everything is: a winding river, seven towns, and how much of the
// paper has been painted so far.
import * as T from "three";
import { clamp, mix, random, range, smooth } from "../book/paper";

export const bounds = { X0: -66, X1: 66, Z0: -146, Z1: 86 };
const { X0, X1, Z0, Z1 } = bounds;

/* ---- the river ---- */
const bends: [number, number][] = [
  [0, 80], [0, 66], [3, 52], [14, 37], [30, 26], [38, 9], [30, -9], [10, -15], [-14, -14], [-34, -24], [-42, -43], [-30, -60], [-8, -63],
  [16, -62], [36, -73], [41, -92], [27, -108], [5, -110], [-16, -108], [-32, -116], [-46, -132],
];
const river = new T.CatmullRomCurve3(bends.map(([x, z]) => new T.Vector3(x, 0, z)), false, "centripetal");
river.arcLengthDivisions = 1200;
export const LENGTH = river.getLength();
const STEPS = 900, trail = Array.from({ length: STEPS + 1 }, (_, i) => river.getPointAt(i / STEPS));
/** A point on the river, `s` units from its start. */
export const at = (s: number) => river.getPointAt(clamp(s / LENGTH));
export const heading = (s: number) => river.getTangentAt(clamp(s / LENGTH));

// Distance to the river, on a one-unit grid.
const DX = X1 - X0 + 1, DZ = Z1 - Z0 + 1, dist = new Float32Array(DX * DZ);
for (let j = 0; j < DZ; j++) for (let i = 0; i < DX; i++) {
  let best = 1e9;
  for (let n = 0; n <= STEPS; n += 2) { const p = trail[n], d = (p.x - X0 - i) ** 2 + (p.z - Z0 - j) ** 2; if (d < best) best = d; }
  dist[j * DX + i] = Math.sqrt(best);
}
export function toRiver(x: number, z: number) {
  const u = Math.min(DX - 1.001, Math.max(0, x - X0)), v = Math.min(DZ - 1.001, Math.max(0, z - Z0)), i = Math.floor(u), j = Math.floor(v), n = j * DX + i;
  return mix(mix(dist[n], dist[n + 1], u - i), mix(dist[n + DX], dist[n + DX + 1], u - i), v - j);
}

/* ---- the towns ---- */
export type Town = {
  id: string; name: string; side: 1 | -1; tint: number;
  /** How far along the river its jetty is. */
  s: number; centre: T.Vector3; yaw: number;
  /** From the town's own plan (x away from the river, z towards the visitor) to the world. */
  spot: (x: number, z: number) => T.Vector3;
};
const plan: [id: string, name: string, x: number, z: number, side: 1 | -1, tint: number][] = [
  ["wattch", "The observatory", 14, 37, 1, 0xdfd6a0],
  ["whisperbook", "The town of books", 38, 9, 1, 0xd9cfa6],
  ["bplog", "The reading garden", 10, -15, 1, 0xc3dcc4],
  ["leastward", "The three gates", -34, -24, -1, 0xe3cfa2],
  ["areobot", "The red quarter", -8, -63, -1, 0xdf9c7c],
  ["wings", "The pop-up valley", 41, -92, -1, 0xe6c6c0],
  ["contact", "The greenhouse", -16, -108, 1, 0xb5d3a2],
];
export const OFF = 10;
export const towns: Town[] = plan.map(([id, name, x, z, side, tint]) => {
  let n = 0;
  trail.forEach((p, i) => { if (Math.hypot(p.x - x, p.z - z) < Math.hypot(trail[n].x - x, trail[n].z - z)) n = i; });
  const s = (n / STEPS) * LENGTH, p = trail[n], d = heading(s), r = { x: -d.z * side, z: d.x * side };
  const spot = (a: number, b: number) => new T.Vector3(p.x + r.x * (OFF + a) - d.x * b, 0, p.z + r.z * (OFF + a) - d.z * b);
  return { id, name, side, tint, s, centre: spot(0, 0), yaw: Math.atan2(-d.x, -d.z), spot };
});

const wobble = (x: number, z: number) => 0.5 + 0.25 * Math.sin(x * 0.19 + z * 0.11) + 0.25 * Math.sin(z * 0.17 - x * 0.13 + 2);
export function height(x: number, z: number) {
  const d = toRiver(x, z);
  let open = 1;
  for (const t of towns) open = Math.min(open, range(Math.hypot(x - t.centre.x, z - t.centre.z), 9, 18));
  const edge = range(Math.max(Math.abs(x) - 44, Z0 + 16 - z), 0, 20);
  const hills = range(d, 9, 24) * (1 + 4.4 * wobble(x, z)) * open + edge * 6 * wobble(z, x) * open;
  return -1 + 1.2 * range(d, 2.7, 4.6) + hills + 0.1 * wobble(x * 5, z * 5) * range(d, 4, 6);
}

/* ---- the painted mask ---- */
const COLS = X1 - X0, ROWS = Z1 - Z0, FINE = 2;
const W = COLS * FINE, H = ROWS * FINE, amount = new Float32Array(W * H), bytes = new Uint8Array(W * H);
export const mask = new T.DataTexture(bytes, W, H, T.RedFormat);
mask.minFilter = mask.magFilter = T.LinearFilter;
mask.needsUpdate = true;
/** Lets paint soak in around a point: full in the middle, thin at the rim. */
export function paintAt(x: number, z: number, radius: number, flow: number, most = 1) {
  const i0 = Math.max(0, Math.floor((x - radius - X0) * FINE)), i1 = Math.min(W - 1, Math.ceil((x + radius - X0) * FINE));
  const j0 = Math.max(0, Math.floor((z - radius - Z0) * FINE)), j1 = Math.min(H - 1, Math.ceil((z + radius - Z0) * FINE));
  let touched = false;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const d = Math.hypot(X0 + (i + 0.5) / FINE - x, Z0 + (j + 0.5) / FINE - z) / radius;
    const want = most * (1 - smooth((d - 0.25) / 0.75)), n = j * W + i;
    if (want <= amount[n]) continue;
    amount[n] = Math.min(want, amount[n] + flow);
    bytes[n] = amount[n] * 255;
    touched = true;
  }
  if (touched) mask.needsUpdate = true;
}
/** Drops of paint waiting to fall, each at its own distance from the traveller. */
type Drop = { x: number; z: number; r: number; near: number; age: number };
const drops: Drop[] = [], falling: Drop[] = [];
{
  const r = random(77);
  for (let i = 0; i < 2600; i++) {
    const x = mix(X0, X1, r()), z = mix(Z0, Z1, r());
    if (towns.every((t) => Math.hypot(x - t.centre.x, z - t.centre.z) > 12)) drops.push({ x, z, r: 1.6 + r() ** 2 * 5.4, near: 3 + r() ** 1.6 * 12, age: 0 });
  }
}
/** Lets the drops near a traveller land, and those that landed spread. */
export function rain(x: number, z: number, dt: number, flow: number, now: boolean) {
  for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; if (Math.hypot(d.x - x, d.z - z) < d.near) { falling.push(d); drops.splice(i, 1); } }
  for (let i = falling.length - 1; i >= 0; i--) {
    const d = falling[i]; d.age = now ? 1 : Math.min(1, d.age + dt / (0.8 + d.r * 0.22));
    paintAt(d.x, d.z, d.r * Math.sqrt(d.age), now ? 1 : flow * 1.6); if (d.age >= 1 && (now || painted(d.x, d.z) > 0.98)) falling.splice(i, 1);
  }
}
export const painted = (x: number, z: number) =>
  amount[Math.round(clamp((z - Z0) / ROWS) * (H - 1)) * W + Math.round(clamp((x - X0) / COLS) * (W - 1))];

/* ---- the journey ---- */
export const START = 15;
const stops = [START, ...towns.map((t) => t.s)];
/** Scroll progress to a place on the river. It eases into every town. */
export function along(p: number) {
  const q = clamp(p) * (stops.length - 1), n = Math.min(stops.length - 2, Math.floor(q)), f = q - n;
  return mix(stops[n], stops[n + 1], mix(f, smooth(f), 0.8));
}
export function progressAt(s: number) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (along(m) < s) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export const progressOf = (town: number) => (town + 1) / (stops.length - 1);
export function nearestOnRiver(x: number, z: number) {
  let n = 0;
  trail.forEach((p, i) => { if (Math.hypot(p.x - x, p.z - z) < Math.hypot(trail[n].x - x, trail[n].z - z)) n = i; });
  return (n / STEPS) * LENGTH;
}
