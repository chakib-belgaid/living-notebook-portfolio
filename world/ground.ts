// Where everything is: one river, five villages, and how much of the sheet of
// paper has been painted so far.
import * as T from "three";
import { clamp, mix, smooth, range } from "../book/paper";

export const START = 9, END = -140;
const X0 = -36, X1 = 36, Z0 = -168, Z1 = 26;
export const bounds = { X0, X1, Z0, Z1 };

export type Village = { id: string; name: string; z: number; side: 1 | -1 };
export const villages: Village[] = [
  { id: "energy", name: "The observatory", z: -20, side: 1 },
  { id: "local", name: "The reading pavilion", z: -48, side: -1 },
  { id: "agents", name: "The workshop", z: -76, side: 1 },
  { id: "play", name: "The garden", z: -104, side: -1 },
  { id: "contact", name: "The greenhouse", z: -132, side: 1 },
];
export const riverX = (z: number) => 4.6 * Math.sin(z * 0.056) + 2.6 * Math.sin(z * 0.023 + 1);
export const centre = (v: Village) => new T.Vector3(riverX(v.z) + v.side * 9.6, 0.2, v.z);

const wobble = (x: number, z: number) =>
  0.5 + 0.25 * Math.sin(x * 0.23 + z * 0.11) + 0.25 * Math.sin(z * 0.19 - x * 0.13 + 2);
export function height(x: number, z: number) {
  const d = Math.abs(x - riverX(z));
  let open = 1;
  for (const v of villages) open = Math.min(open, range(Math.hypot(x - riverX(v.z) - v.side * 9.6, (z - v.z) * 0.9), 7.5, 15));
  const hills = range(d, 8, 27) * (2.2 + 6.2 * wobble(x, z)) * open;
  return -1 + 1.2 * range(d, 2.5, 4.3) + hills + 0.14 * wobble(x * 5, z * 5) * range(d, 4, 6);
}

/* ---- the painted mask ---- */
const COLS = 144, ROWS = 388;
const amount = new Float32Array(COLS * ROWS), bytes = new Uint8Array(COLS * ROWS);
export const mask = new T.DataTexture(bytes, COLS, ROWS, T.RedFormat);
mask.minFilter = mask.magFilter = T.LinearFilter;
mask.needsUpdate = true;
const cell = { x: (X1 - X0) / COLS, z: (Z1 - Z0) / ROWS };

/** Lets paint soak in around a point: full in the middle, thin at the rim. */
export function paintAt(x: number, z: number, radius: number, flow: number) {
  const i0 = Math.max(0, Math.floor((x - radius - X0) / cell.x)), i1 = Math.min(COLS - 1, Math.ceil((x + radius - X0) / cell.x));
  const j0 = Math.max(0, Math.floor((z - radius - Z0) / cell.z)), j1 = Math.min(ROWS - 1, Math.ceil((z + radius - Z0) / cell.z));
  let touched = false;
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const d = Math.hypot(X0 + (i + 0.5) * cell.x - x, Z0 + (j + 0.5) * cell.z - z) / radius;
      const want = 1 - smooth((d - 0.45) / 0.55), n = j * COLS + i;
      if (want <= amount[n]) continue;
      amount[n] = Math.min(want, amount[n] + flow * want);
      bytes[n] = amount[n] * 255;
      touched = true;
    }
  if (touched) mask.needsUpdate = true;
}
export function painted(x: number, z: number) {
  const i = clamp((x - X0) / (X1 - X0)) * (COLS - 1), j = clamp((z - Z0) / (Z1 - Z0)) * (ROWS - 1);
  return amount[Math.round(j) * COLS + Math.round(i)];
}

/* ---- the journey ---- */
const stops = [START, ...villages.map((v) => v.z + 1.5)];
/** Scroll progress to a place on the river. It eases into every village. */
export function along(p: number) {
  const q = clamp(p) * (stops.length - 1), n = Math.min(stops.length - 2, Math.floor(q));
  return mix(stops[n], stops[n + 1], smooth(q - n));
}
export function progressAt(z: number) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (along(m) > z) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export const progressOf = (village: number) => (village + 1) / (stops.length - 1);
