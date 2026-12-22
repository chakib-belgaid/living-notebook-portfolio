// The one red sheet. It is a single 12 x 12 grid for the whole book: a new
// shape is the same paper, refolded, and it always costs the old shape.
import * as T from "three";
import { mix, paper, range, smooth, type Point } from "./paper";

const N = 12;
export type Fold = "flat" | "trace" | "heart" | "stairs" | "wings" | "plane" | "canoe" | "book" | "fan" | "globe";
type Shape = (i: number, j: number, time: number) => Point;

// Heights of a load arriving and going idle again. An illustration, not data.
const load = [0.5, 0.62, 0.55, 1.25, 1.95, 1.6, 2.15, 1.75, 1.1, 0.7, 0.58, 0.64, 0.5];
const lobe = [1.05, 1.5, 1.28, 1.85, 1.55, 2.2, 1.85, 2.4, 1.9, 2.05, 1.5, 1.6, 1.1];
const u = (i: number) => (i / N) * 2 - 1;

const shapes: Record<Fold, Shape> = {
  // Concentric square pleats: the classic study that bends paper by itself.
  flat: (i, j, t) => {
    const x = u(i), y = u(j), ring = Math.max(Math.abs(i - N / 2), Math.abs(j - N / 2));
    return [x * 1.15, (ring % 2 ? 0.13 : 0) + (0.2 + 0.07 * Math.sin(t * 1.1)) * (x * x - y * y) + 0.24, y * 1.15];
  },
  // Accordion pleats cut to the outline of an energy trace.
  trace: (i, j) => [u(i) * 2.15, (1 - j / N) * load[i], (i % 2 ? 0.2 : -0.2)],
  // Rings of the square become rings of a heart, domed towards the reader.
  heart: (i, j, t) => {
    const x = u(i), y = -u(j), r = Math.max(Math.abs(x), Math.abs(y)), a = Math.atan2(x, y);
    const beat = 1 + 0.045 * Math.max(0, Math.sin(t * 2.4)) ** 6;
    const hx = 16 * Math.sin(a) ** 3;
    const hy = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
    return [(hx / 16) * r * 1.02 * beat, 1.12 + (hy / 16) * r * beat, 0.5 * (1 - r * r) + 0.07 * ((i + j) % 2) * (1 - r)];
  },
  // Each step is narrower than the one below: a delegation can only shrink.
  stairs: (i, j) => {
    const k = N - j, rise = Math.ceil(k / 2), run = Math.floor(k / 2);
    return [u(i) * mix(1.25, 0.3, run / 6), rise * 0.3, 1.1 - run * 0.42];
  },
  // Two pleated maple wings, the shape the sheet takes in Borrowed Wings.
  // They grow from a crease along the back, not from a single point.
  wings: (i, j, t) => {
    const s = Math.abs(u(i)), side = Math.sign(u(i)), a = mix(-0.5, 0.95, j / N);
    const flap = 0.34 + 0.42 * Math.sin(t * 2.6), reach = s * lobe[j] * 1.02;
    const along = Math.cos(a) * reach, pleat = (j % 2 ? 0.1 : -0.1) * s;
    return [side * (along * Math.cos(flap) + 0.04), along * Math.sin(flap) + pleat, -Math.sin(a) * reach + mix(0.42, -0.12, j / N)];
  },
  // A dart with a keel, on its way out of the book.
  plane: (i, j, t) => {
    const x = u(i), k = j / N, keel = Math.max(0, 0.34 - Math.abs(x));
    return [x * k * 1.05, 0.16 * Math.abs(x) * k - keel * k * 1.7 + 0.03 * Math.sin(t * 2), (k - 0.5) * 2.7];
  },
  // A hull pinched at both ends, long enough for one passenger.
  canoe: (i, j) => {
    const x = u(i), v = u(j), beam = Math.sqrt(1 - Math.abs(v) ** 2.6);
    return [x * 0.62 * beam, 0.5 * Math.abs(x) ** 1.5 * (0.35 + 0.65 * beam) + 0.42 * v ** 4 + 0.03 * (j % 2), v * 1.6];
  },
  // An open book, leaning back to be read.
  book: (i, j, t) => {
    const x = u(i), a = Math.abs(x), lift = 0.34 * Math.sin(a * 2.5) + 0.02 * Math.sin(t * 1.4 + a * 3);
    return [x * 1.25, 0.55 - u(j) * 0.62 + lift * 0.5, u(j) * 0.5 + lift];
  },
  fan: (i, j) => {
    const a = (i / N - 0.5) * 2.3, r = 0.25 + (1 - j / N) * 1.6;
    return [Math.sin(a) * r, Math.cos(a) * r, (i % 2 ? 0.11 : -0.11) * (r / 1.85)];
  },
  globe: (i, j, t) => {
    const a = (i / N) * Math.PI * 2 + t * 0.35, b = (j / N) * Math.PI, r = 0.85 + 0.035 * ((i + j) % 2);
    return [Math.sin(b) * Math.cos(a) * r, 1.15 + Math.cos(b) * r, Math.sin(b) * Math.sin(a) * r];
  },
};

// Half way through, every fold passes through the same small packet.
const zig = (x: number) => Math.abs((((x * 1.5) % 2) + 2) % 2 - 1) - 0.5;
const packet: Shape = (i, j) => [zig(u(i)) * 0.62, 0.5 + i * 0.016 + j * 0.012, zig(u(j)) * 0.62];

export function redSheet(parent: T.Object3D) {
  const pos = new T.BufferAttribute(new Float32Array(N * N * 18), 3).setUsage(T.DynamicDrawUsage);
  const uv: number[] = [], corner: [number, number][] = [];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      // Mirror the diagonals so both halves of a symmetric fold match.
      const [a, b, c, d]: [number, number][] = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]];
      const tris = i < N / 2 === j < N / 2 ? [a, b, c, a, c, d] : [a, b, d, b, c, d];
      for (const p of tris) { corner.push(p); uv.push(p[0] / N, p[1] / N); }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", pos);
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const mat = new T.MeshStandardMaterial({
    color: 0xff4a2c, side: T.DoubleSide, roughness: 0.8, flatShading: true,
    map: paper.map, emissive: 0x9c1408, emissiveIntensity: 0.55,
  });
  const mesh = new T.Mesh(g, mat);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  parent.add(mesh);
  return {
    mesh,
    /** k goes 0 to 1 from one fold to the next. */
    pose(from: Fold, to: Fold, k: number, time: number) {
      const grid: Point[] = [];
      for (let j = 0; j <= N; j++)
        for (let i = 0; i <= N; i++) {
          if (k <= 0 || k >= 1) { grid.push(shapes[k <= 0 ? from : to](i, j, time)); continue; }
          // The crease runs across the sheet instead of moving it all at once.
          const late = (i / N) * 0.1 + (j / N) * 0.06;
          const [shape, e] = k < 0.5
            ? [shapes[from], range(k, late, 0.34 + late)] as const
            : [shapes[to], 1 - range(k, 0.5 + late, 0.84 + late)] as const;
          const p = shape(i, j, time), q = packet(i, j, time);
          const hop = Math.sin(Math.PI * smooth(e)) * 0.12;
          grid.push([mix(p[0], q[0], e), mix(p[1], q[1], e) + hop, mix(p[2], q[2], e)]);
        }
      corner.forEach(([i, j], n) => pos.setXYZ(n, ...grid[j * (N + 1) + i]));
      pos.needsUpdate = true;
      g.computeVertexNormals();
    },
  };
}
