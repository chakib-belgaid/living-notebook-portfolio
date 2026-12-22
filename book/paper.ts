// Folded-paper kit, carried over from Borrowed Wings: every model shares one
// fibrous, two-sided, flat-shaded material, so a crease is just a split normal.
import * as T from "three";
import fiberUrl from "./art/fibers.webp?url";

export type Point = [number, number, number];
export const TAU = Math.PI * 2;
export const clamp = (t: number) => Math.min(1, Math.max(0, t));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => { const u = clamp(t); return u * u * (3 - 2 * u); };
export const range = (x: number, a: number, b: number) => smooth((x - a) / (b - a));
export const vec = (a: Point) => new T.Vector3(...a);
const xyz = (v: T.Vector3): Point => [v.x, v.y, v.z];
export function random(seed: number) {
  let s = seed;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

export const paper = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.92, vertexColors: true, flatShading: true });
/** Lamplight behind a paper window: ignores the night around it. */
export const lit = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true });
let grain = () => {};
/** Settles once the paper has its grain; nothing should be drawn before. */
export const ready = new Promise<void>((done) => { grain = done; });
export const fibers = new T.TextureLoader().load(fiberUrl, () => grain(), undefined, () => {
  // Plain paper beats black paper: a map without an image draws as black.
  paper.map = paper.bumpMap = null;
  grain();
});
fibers.wrapS = fibers.wrapT = T.MirroredRepeatWrapping;
fibers.anisotropy = 4;
paper.map = fibers;
paper.bumpMap = fibers;
paper.bumpScale = 0.6;

export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

export class Sheet {
  private p: number[] = [];
  private uv: number[] = [];
  private c: number[] = [];
  tri(a: Point, b: Point, c: Point, color: number, light = 1) {
    const tint = new T.Color(color).multiplyScalar(light);
    for (const [x, y, z] of [a, b, c]) {
      this.p.push(x, y, z);
      this.uv.push(x * 0.55 + z * 0.16, y * 0.6 + z * 0.43);
      this.c.push(tint.r, tint.g, tint.b);
    }
    return this;
  }
  quad(a: Point, b: Point, c: Point, d: Point, color: number, light = 1) {
    return this.tri(a, b, c, color, light).tri(a, c, d, color, light * 0.96);
  }
  rod(a: Point, b: Point, r1: number, r2: number, color: number, n = 5, twist = 0) {
    const v = vec(b).sub(vec(a)).normalize();
    const u = v.clone().cross(Math.abs(v.z) > 0.94 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 0, 1)).normalize();
    const w = v.clone().cross(u);
    const ring = (p: Point, r: number, t: number) =>
      xyz(vec(p).addScaledVector(u, r * Math.cos(t)).addScaledVector(w, r * Math.sin(t)));
    for (let i = 0; i < n; i++) {
      const lo = (TAU * i) / n, hi = (TAU * (i + 1)) / n;
      const x = ring(a, r1, lo), y = ring(a, r1, hi), z = ring(b, r2, hi + twist), q = ring(b, r2, lo + twist);
      this.quad(x, y, z, q, color, i % 2 ? 0.86 : 1);
      if (r1) this.tri(a, y, x, color);
      if (r2) this.tri(b, q, z, color);
    }
    return this;
  }
  /** A box standing on y, centred on x and z. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number) {
    const [l, r, b, f, t] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + h];
    return this
      .quad([l, y, f], [r, y, f], [r, t, f], [l, t, f], color)
      .quad([r, y, f], [r, y, b], [r, t, b], [r, t, f], color, 0.86)
      .quad([l, y, b], [l, y, f], [l, t, f], [l, t, b], color, 0.8)
      .quad([r, y, b], [l, y, b], [l, t, b], [r, t, b], color, 0.75)
      .quad([l, t, f], [r, t, f], [r, t, b], [l, t, b], color, 1.12);
  }
  mesh(parent: T.Object3D, mat: T.Material = paper) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    const m = new T.Mesh(g, mat);
    m.castShadow = m.receiveShadow = mat === paper;
    parent.add(m);
    return m;
  }
}

export function bead(parent: T.Object3D, at: Point, r: number, color: number, glow = false) {
  const m = new T.Mesh(
    new T.IcosahedronGeometry(r, 1),
    glow ? new T.MeshBasicMaterial({ color }) : new T.MeshStandardMaterial({ color, roughness: 0.4, flatShading: true }),
  );
  m.position.set(...at);
  parent.add(m);
  return m;
}
