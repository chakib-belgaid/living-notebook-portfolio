// Watercolour with ink lines. Every surface is a pencil sketch until paint
// reaches it, stroke by stroke. Light falls in two flat glazes with soft,
// uneven borders, the way washes dry. `easel` then finishes the whole picture:
// wobbling lines, bleeding, dark wet edges and the grain of the paper.
import * as T from "three";
import { random } from "../book/paper";
import { bounds, mask, towns } from "./ground";
import { clockMap, rootMap } from "./roots";

/* Tileable noise: R broad, G fine, B brush streaks, A the tooth of the paper. */
function noiseTexture() {
  const N = 256, data = new Uint8Array(N * N * 4), r = random(2024);
  const layer = (cx: number, cy: number) => {
    const g = Array.from({ length: cx * cy }, () => r());
    return (x: number, y: number) => {
      const u = (x / N) * cx, v = (y / N) * cy, i = Math.floor(u), j = Math.floor(v), f = u - i, h = v - j;
      const a = f * f * (3 - 2 * f), b = h * h * (3 - 2 * h), at = (p: number, q: number) => g[(q % cy) * cx + (p % cx)];
      return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
    };
  };
  const fbm = (cx: number, cy: number, n: number) => {
    const ls = Array.from({ length: n }, (_, i) => layer(cx << i, cy << i));
    return (x: number, y: number) => { let s = 0, w = 0.5; for (const l of ls) { s += l(x, y) * w; w /= 2; } return s / (1 - 2 * w + w); };
  };
  const ch = [fbm(4, 4, 4), fbm(12, 12, 4), fbm(3, 32, 3), fbm(48, 48, 3)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let c = 0; c < 4; c++) data[(y * N + x) * 4 + c] = Math.min(255, Math.max(0, ((ch[c](x, y) - 0.5) * 1.7 + 0.5) * 255));
  const t = new T.DataTexture(data, N, N, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

export const ink = {
  uRoots: { value: rootMap as T.Texture }, uClock: { value: clockMap as T.Texture },
  uMask: { value: mask as T.Texture }, uNoise: { value: noiseTexture() as T.Texture },
  /** How awake each town is, 0 to 1. The last is the country between them. */
  uTown: { value: new Float32Array(towns.length + 1) },
  uPaper: { value: new T.Color(0xf4f1e8) }, uPencil: { value: new T.Color(0x8a94a3) }, uHaze: { value: new T.Color(0xe9edf0) },
  /** What sunlight and shade do to a pigment. */
  uSun: { value: new T.Color(1, 1, 1) }, uShade: { value: new T.Color(0.6, 0.67, 0.82) }, uKey: { value: 1 },
  uNight: { value: 0 }, uTime: { value: 0 }, uWind: { value: 0.4 }, uSnow: { value: 0 }, uWet: { value: 0 },
  /** How much of each season there is: spring, summer, autumn, winter. */
  uSeason: { value: new T.Vector4(0, 1, 0, 0) },
};
const color = (hex: number) => `vec3(${new T.Color(hex).toArray().map((x) => x.toFixed(4)).join(", ")})`;
/* The year, mixed into the pigments themselves. Summer is the colors as they were picked. */
const year = {
  // Every tree turns in its own way: some blossom in spring, and in autumn each has its own gold or rust.
  dab: `
    float turn1 = vDrop.x, own = aCorner.w;
    if (aHabit > 0.5 && aHabit < 1.5) {
      vec3 bloom = own < 0.4 ? ${color(0xf6d3da)} : own < 0.75 ? ${color(0xeaa7bb)} : ${color(0xfbeeea)};
      vColor = mix(vColor, turn1 > 0.5 && own < 0.8 ? bloom : mix(vColor, ${color(0xb4d67c)}, 0.45), uSeason.x);
      float h = clamp(turn1 + (own - 0.5) * 0.4, 0.0, 1.0);
      vec3 turned = h < 0.18 ? ${color(0xb3ac5c)} : h < 0.5 ? ${color(0xe6b751)} : h < 0.78 ? ${color(0xdd8c48)} : ${color(0xc65f43)};
      vColor = mix(vColor, turned, 0.9 * uSeason.z);
      // A haze of twigs, some with a few leaves or berries left on them.
      vColor = mix(vColor, turn1 > 0.72 && own < 0.3 ? ${color(0xc98a68)} : turn1 < 0.3 && own < 0.12 ? ${color(0xcf5648)} : own < 0.28 ? ${color(0xa99cb4)} : ${color(0xc4b8c6)}, 0.95 * uSeason.w);
    } else if (aHabit < 0.5) vColor = mix(vColor, vColor * vec3(0.72, 0.84, 0.95), 0.6 * uSeason.w);`,
  // Grass and reeds dry to straw.
  card: `if (aPart.z > 0.0 && color.g > color.r * 1.08 && color.g > color.b * 1.2) vColor = mix(vColor, ${color(0xd3b87c)}, 0.75 * max(uSeason.z, uSeason.w));`,
  ground: `
    float grass = smoothstep(0.0, 0.1, color.g - max(color.r * 0.92, color.b));
    vColor = mix(vColor, ${color(0xbadb8a)}, 0.4 * grass * uSeason.x);
    vColor = mix(vColor, mix(vColor * vec3(1.02, 0.93, 0.82), ${color(0xe0ca90)}, 0.5 * grass), uSeason.z);
    // Snow is painted in blue: the white is the paper's. On the red town it stays thin.
    float red = smoothstep(0.25, 0.5, color.r - color.b); vRed = red;
    vColor = mix(vColor, mix(vColor, ${color(0xbccde4)}, 0.78 - 0.5 * red), uSeason.w);`,
};
export type Kind = "card" | "lamp" | "ground" | "water" | "line" | "dab" | "pet";

const { X0, X1, Z0, Z1 } = bounds;
const place = (p: string) => `(${p} - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / vec2(${(X1 - X0).toFixed(1)}, ${(Z1 - Z0).toFixed(1)})`;

export function inked<M extends T.Material>(m: M, kind: Kind): M {
  const rooted = kind === "card" || kind === "lamp" || kind === "line" || kind === "dab";
  const pieced = kind === "card" || kind === "lamp";
  m.customProgramCacheKey = () => "ink-" + kind;
  // The alpha channel carries how painted a pixel is, for the easel to read.
  if (kind === "line") Object.assign(m, { blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, ink);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>
        attribute vec4 aRoot; attribute vec3 aPart; ${pieced ? "attribute vec4 aPiece;" : ""} ${kind === "dab" ? "attribute vec4 aCorner; attribute float aHabit; varying vec3 vDab;" : ""} ${kind === "water" ? "attribute vec2 aFlow; varying vec2 vFlow;" : ""}
        varying vec3 vW, vRel, vDrop; varying vec2 vSoak; ${kind === "ground" ? "varying float vRed;" : ""}
        uniform sampler2D uMask, uClock; uniform float uTime, uWind; uniform vec4 uSeason;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vW = (modelMatrix * vec4(transformed, 1.0)).xyz;
        ${kind === "water" ? "vFlow = aFlow;" : ""}
        ${kind === "card" || kind === "ground" ? year[kind] : ""}
        ${kind === "dab" ? "vDab = aCorner.xyw;" : ""}
        ${rooted ? `
        // Nothing happens until a root reaches its foot.
        vDrop = fract(sin(aRoot.x * vec3(12.99, 39.35, 73.16) + aRoot.y * vec3(78.23, 11.14, 52.24)) * 43758.5);
        ${kind === "dab" ? year.dab : ""}
        vRel = vec3(vW.x - aRoot.x, vW.y - aRoot.z, vW.z - aRoot.y) / max(aRoot.w, 0.5);
        float since = max(texture2D(uClock, vec2(aPart.x, 0.5)).r - aPart.y, texture2D(uMask, ${place("aRoot.xy")}).r * 5.0 - 1.0);
        ${pieced ? `// Built piece by piece: each drops in, a little askew, and settles.
        float land = clamp((since - aPiece.w) / 0.62, 0.0, 1.0), back = land - 1.0, in1 = 1.0 + back * back * (2.4 * back + 1.4);
        { vec3 q = transformed - aPiece.xyz; float tilt = (1.0 - in1) * (vDrop.x - 0.5) * 2.4; q.xy = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt)) * q.xy; transformed = aPiece.xyz + q * step(0.001, land) * (0.35 + 0.65 * in1); }
        transformed.y += (1.0 - in1) * 1.5;
        float soak = clamp((since - aPiece.w - 0.3) / 1.3, 0.0, 1.0);` : kind === "line" ? "float soak = clamp((since - 0.9) / 1.8, 0.0, 1.0);" : "float soak = clamp((since - aCorner.w * 0.5) / 1.5, 0.0, 1.0);"}
        vSoak = vec2(soak, clamp((vW.y - aRoot.z) / max(aRoot.w, 0.2), 0.0, 1.0));
        float sway = aPart.z * smoothstep(0.5, 1.0, soak) * uWind;
        transformed.x += sway * 0.1 * sin(uTime * 1.4 + aRoot.x * 0.6 + aRoot.y * 0.45 + vW.y * 0.5);
        transformed.z += sway * 0.06 * sin(uTime * 1.05 + aRoot.y * 0.7 + vW.x);` : ""}`)
      .replace("#include <project_vertex>", `#include <project_vertex>
        ${kind === "dab" ? `{
          // In winter leaves go one by one and leave a haze of twigs. Flowers sleep, and are out in force in spring.
          float gone = smoothstep(aCorner.w * 0.5, aCorner.w * 0.5 + 0.5, uSeason.w), grown = aHabit < 0.5 ? 1.0 : aHabit > 1.5 ? (1.0 + 0.5 * uSeason.x) * (1.0 - 0.5 * uSeason.z) * (1.0 - gone) : 1.0 - gone * (aCorner.w < 0.45 ? 0.42 : 1.0);
          float turn = aCorner.w * 6.283 + 0.14 * sin(uTime * 1.7 + aCorner.w * 40.0) * smoothstep(0.5, 1.0, vSoak.x) * uWind;
          mvPosition.xy += mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * aCorner.xy * aCorner.z * grown * (0.55 + 0.45 * smoothstep(aCorner.w * 0.6, aCorner.w * 0.6 + 0.4, vSoak.x));
          gl_Position = projectionMatrix * mvPosition;
        }` : ""}`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vW, vRel, vDrop; varying vec2 vSoak; ${kind === "ground" ? "varying float vRed;" : ""} ${kind === "dab" ? "varying vec3 vDab;" : ""} ${kind === "water" ? "varying vec2 vFlow;" : ""}
        uniform sampler2D uMask, uNoise, uRoots, uClock; uniform vec3 uPaper, uPencil, uHaze, uSun, uShade; uniform float uKey, uNight, uSnow, uWet, uTime; uniform vec4 uSeason;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }`)
      .replace("#include <opaque_fragment>", `#include <opaque_fragment>
        vec4 n = texture2D(uNoise, vW.xz * 0.043 + vW.y * 0.06);
        vec4 fine = texture2D(uNoise, vW.xz * 0.19 + vW.y * vec2(0.13, 0.21));
        ${kind === "dab" ? `
        // One touch of a loaded brush, never quite round.
        float rim = length(vDab.xy) - 0.78 - (texture2D(uNoise, vDab.xy * 0.13 + vDab.z * 7.3).g - 0.5) * 0.6;
        if (rim > 0.0) discard;` : ""}
        ${kind === "dab" || kind === "card" ? "if (smoothstep(4.0, 9.0, distance(cameraPosition, vW)) < 0.15 + fine.g * 0.8) discard;" : ""}
        float soak = ${kind === "pet" ? "1.0" : rooted ? "vSoak.x" : "0.0"}, wet = 0.0;
        ${kind === "ground" || kind === "water" ? `
        // Paint runs along the roots, thin and dark at first, then swells until neighbours touch.
        vec2 feed = texture2D(uRoots, ${place("vW.xz")} + (fine.rg - 0.5) * 0.0022).rg;
        float since = texture2D(uClock, vec2(feed.r, 0.5)).r - feed.g + (fine.g - 0.5) * 0.7, dab = texture2D(uMask, ${place("vW.xz")}).r;
        float k = max(smoothstep(0.0, 0.16, since), smoothstep(0.3, 0.42, dab - (fine.g - 0.5) * 0.4)); wet = 1.0 - smoothstep(0.3, 3.2, max(since, dab * 3.2));` : ""}
        float deep = 1.0;
        ${kind === "line" ? `
        float k = smoothstep(0.4, 0.95, soak);
        // Pencil first; once painted, a broken ink line that comes and goes.
        gl_FragColor = vec4(mix(uPencil, mix(uShade * 0.42, uPaper * 0.9, uNight * 0.25), k), mix(0.42, 0.12 + 0.5 * smoothstep(0.35, 0.7, fine.g), k));` : `
        ${kind === "ground" ? `
        // Broad strokes, each laid down whole, in no particular order.
        vec2 bp = vec2(vW.x * 0.88 + vW.z * 0.47, vW.z * 0.88 - vW.x * 0.47); bp.y += (n.r - 0.5) * 2.2;
                float lap = smoothstep(0.42, 0.5, abs(fract(bp.y * 1.15) - 0.5));` : kind === "water" ? "" : kind === "pet" ? "float k = 1.0;" : `
        // Colour blooms outward from two drops: a pale wash, then a deeper one inside it.
        float d1 = distance(vRel, vec3(vDrop.x - 0.5, vDrop.y, vDrop.z - 0.5) * 0.9), d2 = distance(vRel, vec3(vDrop.z - 0.5, vDrop.x, 0.5 - vDrop.y) * 0.9) + 0.3;
        float reach = soak * 2.9 - 0.42 - (1.0 - exp(-1.1 * min(d1, d2))) - (n.r - 0.5) * 0.5 - (fine.g - 0.5) * 0.34 ${kind === "dab" ? "- vDab.z * 0.6" : ""};
        float k = smoothstep(0.0, 0.1, reach); deep = smoothstep(0.1, 0.75, reach);`}
        vec3 pigment = diffuseColor.rgb; ${kind === "card" || kind === "dab" ? "pigment = mix(mix(vec3(dot(pigment, vec3(0.3, 0.59, 0.11))), pigment, 0.95), vec3(0.93, 0.89, 0.82), 0.08);" : ""} float lum = dot(pigment, vec3(0.3, 0.59, 0.11));
        ${kind === "lamp" ? `
        // Glass by day, lamplight by night.
        vec3 wash = mix(mix(pigment, vec3(0.6, 0.72, 0.8), 0.62) * uSun * 0.9, pigment * 1.12, smoothstep(0.12, 0.6, uNight));` : `
        float L = dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11)) / max(lum, 0.02) / uKey;
        vec3 slope = normalize(cross(dFdx(vW), dFdy(vW)));
        ${kind === "water" ? "" : `pigment = mix(pigment, ${kind === "ground" ? "mix(vec3(0.88, 0.92, 0.97), vec3(0.74, 0.82, 0.93), uSeason.w)" : "vec3(0.88, 0.92, 0.97)"}, uSnow * ${kind === "ground" ? "(1.0 - 0.6 * vRed * uSeason.w) * " : ""}${kind === "dab" ? "smoothstep(0.3, 0.75, vSoak.y + (fine.g - 0.5) * 0.5) * 0.8" : kind === "pet" ? "0.0" : "smoothstep(0.4, 0.75, abs(slope.y)) * 0.88"});`}
        float glaze = smoothstep(0.0, 0.12, L - 0.5 + (n.r - 0.5) * 0.3);
        float light = smoothstep(0.0, 0.16, L - 0.93 + (fine.g - 0.5) * 0.3);
        vec3 wash = pigment * mix(uShade, uSun, glaze);
        wash = mix(wash, uSun * vec3(0.98, 0.97, 0.93), light * ${kind === "ground" ? "0.12" : "0.2"});`}
        ${kind === "ground" ? "wash = mix(wash, wash * wash, lap * 0.22 * k); wash *= 1.0 - 0.16 * smoothstep(0.62, 0.75, fine.g) * step(-0.2, vW.y);" : ""}
        ${kind === "water" ? `
        float side = abs(vFlow.y * 2.0 - 1.0), drift = uTime * 0.35;
        float s1 = texture2D(uNoise, vec2(vFlow.x * 0.022 - drift * 0.02, vFlow.y * 1.1 + n.r * 0.12)).b;
        float s2 = texture2D(uNoise, vec2(vFlow.x * 0.05 - drift * 0.055 + 0.4, vFlow.y * 2.3 - n.g * 0.1)).b;
        wash = pigment * mix(uShade, uSun, 0.55 + 0.45 * glaze);
        wash = mix(wash, wash * wash * 1.12, smoothstep(0.5, 0.66, s1) * 0.2);
        wash = mix(wash, mix(uHaze, uSun, 0.5), smoothstep(0.66, 0.78, s2) * 0.4 * smoothstep(0.42, 0.6, n.r));
        wash = mix(wash, wash * wash, smoothstep(0.72, 0.98, side + (n.g - 0.5) * 0.3) * 0.5);` : ""}
        // Pigment pools in some places and thins out in others.
        float pool = 1.0 + (n.r - 0.5) * 0.6 + (fine.g - 0.5) * 0.26 + 0.25 * uWet;
        wash -= (wash - wash * wash) * (pool - 1.0) * ${kind === "lamp" ? "0.3" : "0.7"};
        ${kind === "ground" || kind === "water" ? "wash = mix(wash, wash * wash * 1.05, 0.55 * wet);" : ""}
        wash = mix(mix(wash, uPaper, 0.52), wash, deep);
        wash *= 1.0 - 0.3 * k * (1.0 - k) * 4.0;
        ${kind === "dab" ? "wash = mix(wash, wash * wash, 0.35 * smoothstep(-0.16, -0.02, rim));" : ""}
        float dark = 1.0 - smoothstep(0.1, 0.6, lum);
        float hatch = smoothstep(0.4, 0.8, sin((gl_FragCoord.x + gl_FragCoord.y * 0.8) * 0.42 + n.g * 9.0));
        vec3 drawn = mix(uPaper, uPencil, ${kind === "lamp" ? "0.1" : "dark * hatch * 0.26"});
        ${kind === "ground" ? "float c = abs(fract(vW.y * 1.1 + 0.5) - 0.5) / fwidth(vW.y * 1.1); drawn = mix(uPencil, drawn, 0.66 + 0.34 * smoothstep(0.4, 1.4, c));" : ""}
        ${kind === "water" ? "float wl = abs(fract(vFlow.y * 9.0 + n.g * 0.7) - 0.5) / fwidth(vFlow.y * 9.0 + n.g * 0.7); drawn = mix(drawn, uPencil, 0.45 * step(0.56, texture2D(uNoise, vec2(vFlow.x * 0.045, floor(vFlow.y * 9.0 + n.g * 0.7) * 0.13)).r) * (1.0 - smoothstep(0.3, 1.2, wl)));" : ""}
        ${kind === "dab" ? "drawn = mix(uPaper, uPencil, 0.62 * smoothstep(-0.16, -0.08, rim) * smoothstep(-0.2, 0.3, vDab.y));" : ""}
        gl_FragColor = vec4(mix(drawn, max(wash, 0.0), k), k);`}`);
  };
  return m;
}

/** Shadows of things under construction, moved like the things themselves. */
export const shadowed = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
shadowed.onBeforeCompile = (s) => {
  s.uniforms.uClock = ink.uClock;
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aPart; attribute vec4 aPiece; uniform sampler2D uClock;")
    .replace("#include <begin_vertex>", `#include <begin_vertex>
      float land = clamp((texture2D(uClock, vec2(aPart.x, 0.5)).r - aPart.y - aPiece.w) / 0.62, 0.0, 1.0);
      transformed = aPiece.xyz + (transformed - aPiece.xyz) * land; transformed.y += (1.0 - land) * (1.0 - land) * 1.5;`);
};

/* ---- the easel: the finished picture on a sheet of paper ---- */
export function easel(renderer: T.WebGLRenderer) {
  const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 2 });
  const uniforms = { tScene: { value: target.texture }, uNoise: ink.uNoise, uPaper: ink.uPaper, uSize: { value: new T.Vector2() }, uScale: { value: 1 } };
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `
      varying vec2 vUv; uniform sampler2D tScene, uNoise; uniform vec3 uPaper; uniform vec2 uSize; uniform float uScale;
      float lum(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
      void main() {
        vec2 q = vUv * uSize, px = 1.0 / uSize;
        vec2 slow = texture2D(uNoise, q * 0.0013).rg - 0.5, quick = texture2D(uNoise, q * 0.0062 + 0.3).rg - 0.5;
        vec4 grain = texture2D(uNoise, q * 0.0056);
        // The hand is never perfectly steady.
        vec2 uv = vUv + (slow * 4.0 + quick * 1.4) * px;
        vec4 here = texture2D(tScene, uv);
        float k = here.a, wet = 0.8 + 1.2 * smoothstep(0.42, 0.72, slow.r + 0.5);
        vec3 near = here.rgb, wide = vec3(0.0);
        for (int i = 0; i < 6; i++) {
          float a = float(i) * 1.0472 + 0.4; vec2 d = vec2(cos(a), sin(a));
          near += texture2D(tScene, uv + d * px * wet).rgb;
          wide += texture2D(tScene, uv + d.yx * px * 5.5).rgb;
        }
        near /= 7.0; wide /= 6.0;
        vec3 c = mix(here.rgb, near, 0.35 * k);
        // Pigment is pushed to the border of a wash and dries darker there.
        float rim = clamp((lum(wide) - lum(c)) * 2.0, 0.0, 0.42);
        float density = k * (rim + (grain.a - 0.5) * 0.2 + (slow.g) * 0.2);
        c -= (c - c * c) * density;
        // Dry brush: the tooth of the paper shows through thin paint and pencil.
        c = mix(c, uPaper, smoothstep(0.6, 0.95, grain.a) * mix(0.3, 0.03, k));
        // The sheet has a torn edge, and the page shows around it.
        vec2 e = min(q, uSize - q); float border = min(e.x, e.y) - 5.0 - (texture2D(uNoise, q * 0.004).g - 0.3) * 14.0;
                c *= 0.993 + 0.014 * grain.a;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        gl_FragColor *= smoothstep(0.0, 1.6, border);
      }`,
  }));
  const stage = new T.Scene(), eye = new T.Camera();
  quad.frustumCulled = false; stage.add(quad);
  const load = { calls: 0, triangles: 0 };
  return {
    load,
    size(w: number, h: number, scale: number) { target.setSize(Math.round(w * scale), Math.round(h * scale)); uniforms.uSize.value.set(w, h); uniforms.uScale.value = scale; },
    draw(scene: T.Scene, camera: T.Camera) {
      renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, camera);
      load.calls = renderer.info.render.calls; load.triangles = renderer.info.render.triangles;
      renderer.setRenderTarget(null); renderer.render(stage, eye);
    },
  };
}
