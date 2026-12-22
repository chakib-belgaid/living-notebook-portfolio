// How the paint travels: like roots. A trunk follows the boat, shoots leave it,
// split, and thicken until they touch and the paper is full. The whole tree is
// grown once, here. What is kept is one map: for every spot, which point of the
// river feeds it, and how many seconds after the boat passes the paint arrives.
import * as T from "three";
import { mix, random } from "../book/paper";
import { at as riverAt, bounds, heading, LENGTH, START, toRiver, towns } from "./ground";

const { X0, X1, Z0, Z1 } = bounds, FINE = 4, W = (X1 - X0) * FINE, H = (Z1 - Z0) * FINE;
/** The thing each project is about, on its town's plan. The tap root runs straight to it. */
export const hearts: [number, number][] = [[0.2, -1.4], [0.2, -1.2], [0.4, -1.6], [0.4, 0.4], [-2.2, 2.2], [0.4, -1.4], [0.8, -1.6]];
/** Units a second for a root of ordinary vigour. */
const PACE = 4.4;

type Knot = { x: number; z: number; s: number; t: number; cost: number; up: number; flow: number; kids: number[] };
const knots: Knot[] = [], r = random(1207);
const knot = (x: number, z: number, s = 0, t = 0, up = -1, cost = Infinity) => knots.push({ x, z, s, t, cost, up, flow: 1, kids: [] }) - 1;

/* soil: loose points, each belonging to a town or to the open country */
const CELL = 1.7, NX = Math.floor((X1 - X0) / CELL), NZ = Math.floor((Z1 - Z0) / CELL), owner: number[] = [];
// Every stop feeds the land around it from one point: the boat. The first stop is the opening view.
const first = riverAt(START), ahead = heading(START);
const stops = [...towns.map((t, i) => ({ s: t.s, c: t.centre, side: t.spot(1, 0).sub(t.spot(0, 0)), tap: t.spot(...hearts[i]), reach: 15, back: -12.5 })), { s: START, c: first.clone().addScaledVector(ahead, 5), side: ahead, tap: first.clone().addScaledVector(ahead, 9), reach: 13, back: -9 }];
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  const x = X0 + (i + 0.5 + (r() - 0.5) * 0.85) * CELL, z = Z0 + (j + 0.5 + (r() - 0.5) * 0.85) * CELL;
  knot(x, z);
  owner.push(stops.findIndex(({ c, side, reach, back }) => { const dx = x - c.x, dz = z - c.z, a = Math.atan2(dz, dx); return Math.hypot(dx, dz) < reach + 2 * Math.sin(a * 5 + c.x) + 1.4 * Math.sin(a * 11 + c.z) && dx * side.x + dz * side.z > back; }));
}
const SOIL = knots.length;
function around(x: number, z: number, reach: number, visit: (n: number, d: number) => void) {
  const c = Math.floor((x - X0) / CELL), e = Math.floor((z - Z0) / CELL);
  for (let j = Math.max(0, e - 2); j <= Math.min(NZ - 1, e + 2); j++) for (let i = Math.max(0, c - 2); i <= Math.min(NX - 1, c + 2); i++) { const n = j * NX + i, d = Math.hypot(knots[n].x - x, knots[n].z - z); if (d > 0 && d < reach) visit(n, d); }
}

/* growth: the cheapest way through uneven soil, which is what makes it branch */
const heap: [number, number][] = [];
const push = (c: number, n: number) => { let i = heap.push([c, n]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
const pop = () => { const top = heap[0], end = heap.pop()!; if (heap.length) { heap[0] = end; for (let i = 0; ;) { let m = i; for (const k of [2 * i + 1, 2 * i + 2]) if (k < heap.length && heap[k][0] < heap[m][0]) m = k; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
function grow(land: number) {
  while (heap.length) {
    const [cost, n] = pop(), k = knots[n]; if (cost > k.cost) continue;
    around(k.x, k.z, 2.6, (m, d) => {
      if (owner[m] !== land) return;
      const c = cost + ((d / PACE) * (0.4 + 3 * r() ** 2.2)) / (1 + Math.max(0, toRiver(k.x, k.z) - 12) * 0.08);
      if (c < knots[m].cost) { Object.assign(knots[m], { cost: c, up: n, s: k.s }); push(c, m); }
    });
  }
}
const trunk: number[] = [];
let shoot = 3, last = -1;
for (let s = 0; s <= LENGTH; s += 1) {
  const p = riverAt(s), n = knot(p.x, p.z, s, 0, last, 0); trunk.push(n); last = n;
  if (s >= shoot) { push(0, n); shoot = s + 3 + r() * 5.5; }
}
grow(-1);
stops.forEach((t, i) => {
  const a = riverAt(t.s), b = t.tap, n = 14; let up = -1;
  for (let j = 0; j <= n; j++) { const k = j / n, w = Math.sin(k * 7 + i) * Math.sin(k * Math.PI) * 0.8, x = mix(a.x, b.x, k) + (b.z - a.z) * 0.08 * w, z = mix(a.z, b.z, k) - (b.x - a.x) * 0.08 * w, c = (k * a.distanceTo(b)) / (PACE * 1.5); up = knot(x, z, t.s, c, up, c); push(c, up); }
  grow(i);
});

/* a side shoot waits a little; the thickest child carries on */
const order = knots.map((_, i) => i).filter((i) => knots[i].cost < Infinity).sort((a, b) => knots[a].cost - knots[b].cost || a - b);
for (const n of order) if (n < SOIL && knots[n].up >= 0) knots[knots[n].up].kids.push(n);
for (const n of [...order].reverse()) if (n < SOIL) for (const k of knots[n].kids) knots[n].flow += knots[k].flow;
for (const n of order) {
  const k = knots[n], lead = k.kids.reduce((a, b) => (knots[b].flow > (knots[a]?.flow ?? 0) ? b : a), -1);
  for (const m of k.kids) knots[m].t = k.t + knots[m].cost - k.cost + (m === lead && n < SOIL ? 0 : 0.15 + r() * 0.75);
}

/* the map: when each spot is reached, from the branch that gets there first */
const when = new Float32Array(W * H).fill(1e6), from = new Float32Array(W * H);
/** Seconds until a branch of core width `core` has thickened out to `d`. */
const thicken = (d: number, core: number) => (d < core ? (d / core) * 0.6 : 0.6 + (Math.sqrt(0.0009 + 0.16 * (d - core)) - 0.03) / 0.08);
function limb(ax: number, az: number, at: number, bx: number, bz: number, bt: number, core: number, s: number, reach = 1.6) {
  const ex = bx - ax, ez = bz - az, l = ex * ex + ez * ez || 1e-6;
  const soonest = Math.min(at, bt), i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach - X0) * FINE)), i1 = Math.min(W - 1, Math.ceil((Math.max(ax, bx) + reach - X0) * FINE)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - reach - Z0) * FINE)), j1 = Math.min(H - 1, Math.ceil((Math.max(az, bz) + reach - Z0) * FINE));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const n = j * W + i; if (when[n] <= soonest) continue;
    const x = X0 + (i + 0.5) / FINE, z = Z0 + (j + 0.5) / FINE, u = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / l)), dx = ax + ex * u - x, dz = az + ez * u - z, d = Math.sqrt(dx * dx + dz * dz);
    if (d > reach) continue;
    const t = at + (bt - at) * u + thicken(d, core);
    if (t < when[n]) { when[n] = t; from[n] = s; }
  }
}
const thick = (flow: number) => Math.min(0.34, 0.035 + 0.026 * Math.sqrt(flow));
for (const n of order) {
  if (n >= SOIL) { const k = knots[n], p = knots[k.up]; if (p && !(k.t === 0 && stops.some((t) => k.s > t.s && k.s < t.s + 13))) limb(p.x, p.z, p.t, k.x, k.z, k.t, 0.24, k.s); continue; }
  // Each joint is rounded off, so branches bend instead of breaking.
  const k = knots[n], p = knots[k.up], w = p.kids.length && k.up < SOIL ? 0.5 : 0, ax = mix(p.x, k.x, w), az = mix(p.z, k.z, w), at = mix(p.t, k.t, w);
  for (const m of k.kids.length ? k.kids : [n]) {
    const c = knots[m], cx = mix(k.x, c.x, 0.5), cz = mix(k.z, c.z, 0.5), ct = mix(k.t, c.t, 0.5), core = thick(c.flow);
    let x = ax, z = az, t = at;
    for (let i = 1; i <= 2; i++) { const u = i / 2, a = (1 - u) ** 2, b = 2 * u * (1 - u), e = u * u, nx = a * ax + b * k.x + e * cx, nz = a * az + b * k.z + e * cz, nt = mix(at, ct, u); limb(x, z, t, nx, nz, nt, core, k.s); x = nx; z = nz; t = nt; }
  }
}
const data = new Uint16Array(W * H * 2), half = T.DataUtils.toHalfFloat;
for (let n = 0; n < W * H; n++) {
  if (when[n] > 1e5) { const k = knots[Math.min(NZ - 1, Math.floor(Math.floor(n / W) / FINE / CELL)) * NX + Math.min(NX - 1, Math.floor((n % W) / FINE / CELL))]; when[n] = k.t + 5; from[n] = k.s; }
  data[n * 2] = half(from[n] / LENGTH); data[n * 2 + 1] = half(Math.min(200, when[n]));
}
export const rootMap = new T.DataTexture(data, W, H, T.RGFormat, T.HalfFloatType);
rootMap.minFilter = rootMap.magFilter = T.LinearFilter; rootMap.needsUpdate = true;
/** What feeds a spot (0 to 1 along the river), and its delay in seconds. */
export function reaches(x: number, z: number): [number, number] {
  const n = Math.min(H - 1, Math.max(0, Math.floor((z - Z0) * FINE))) * W + Math.min(W - 1, Math.max(0, Math.floor((x - X0) * FINE)));
  return [from[n] / LENGTH, when[n]];
}

/* ---- the clocks: seconds since the boat passed each point of the river ---- */
/** This close to a town along the river, the boat is there. */
export const NEAR = 7;
const N = 512, DONE = 60, clocks = new Float32Array(N).fill(-9), places = Array.from({ length: N }, (_, i) => riverAt((i / (N - 1)) * LENGTH));
export const clockMap = new T.DataTexture(clocks, N, 1, T.RedFormat, T.FloatType);
clockMap.needsUpdate = true;
export const clockAt = (s: number) => clocks[Math.round((s / LENGTH) * (N - 1))];
/** Paint a town as it was left, for someone coming back to it. */
export function recall(s: number) { for (let i = 0; i < N; i++) { const si = (i / (N - 1)) * LENGTH; if (si > s - 24 && si < s + 6) clocks[i] = DONE; } clockMap.needsUpdate = true; }
/** Back to the bare pencil drawing. */
export function rinse() { clocks.fill(-9); clockMap.needsUpdate = true; }
/** Runs the paint back into the river. True while there is some left. */
export function wash(dt: number) {
  let left = false;
  for (let i = 0; i < N; i++) if (clocks[i] > -9) { clocks[i] = Math.min(clocks[i], 13) - dt * 9; if (clocks[i] <= 0) clocks[i] = -9; else left = true; }
  clockMap.needsUpdate = true; return left;
}
/** Which town a clock feeds, or -1 for the river itself. */
const feeds = new Int8Array(N).fill(-1);
towns.forEach((t, i) => { const n = Math.round((t.s / LENGTH) * (N - 1)); feeds.fill(i, n - 1, n + 2); });
/** The paint sets off slowly and gathers speed: the ground it covers grows with the square of the time. */
const pace = (clock: number) => Math.min(3, Math.sqrt(0.2 + 0.36 * clock));
/** Time only runs for the paint near the traveller, so nobody misses it. At the end it runs everywhere.
 * A town starts when the traveller stops by (`stay`), with its card, or once they have rowed past it. */
export function flow(x: number, z: number, s: number | null, stay: number, dt: number, now: boolean, all = false) {
  if (all) { for (let i = 0; i < N; i++) if (clocks[i] < DONE) clocks[i] = now ? DONE : Math.max(0, clocks[i]) + dt * 2.2; clockMap.needsUpdate = true; return; }
  for (let i = 0; i < N; i++) {
    const p = places[i], d = Math.hypot(p.x - x, p.z - z), si = (i / (N - 1)) * LENGTH;
    if (clocks[i] < 0 && (feeds[i] >= 0 ? feeds[i] === stay || (s !== null && si < s - NEAR && si > s - 40) : s === null ? d < 13 : si < s + 1.5 && si > s - 40)) clocks[i] = 0;
    if (clocks[i] >= 0 && clocks[i] < DONE && d < 30) clocks[i] = now ? DONE : clocks[i] + dt * pace(clocks[i]);
  }
  clockMap.needsUpdate = true;
}
