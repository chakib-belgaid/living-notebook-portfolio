// The painted sky, and the small things in the air: smoke, lamplight,
// fireflies, petals, rain and snow.
import * as T from "three";
import { random } from "../book/paper";
import { towns } from "./ground";
import { ink } from "./ink";
import type { Mote } from "./towns";

const over = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor } as const;

export function paintSky(scene: T.Scene) {
  const u = { uNoise: ink.uNoise, uTime: ink.uTime, uNight: ink.uNight, uPaper: ink.uPaper, uTop: { value: new T.Color() }, uLow: { value: new T.Color() }, uCloud: { value: 0.2 }, uWind: ink.uWind, uDisc: { value: new T.Vector3(0, 0.1, -1) }, uGlow: { value: new T.Color() }, uSoak: { value: 0.5 }, uDull: { value: 0 } };
  const dome = new T.Mesh(new T.SphereGeometry(118, 32, 20), new T.ShaderMaterial({
    uniforms: u, side: T.BackSide, depthWrite: false,
    vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      varying vec3 vD; uniform sampler2D uNoise; uniform float uTime, uNight, uCloud, uWind, uSoak, uDull; uniform vec3 uTop, uLow, uDisc, uGlow, uPaper;
      void main() {
        vec3 d = normalize(vD); float el = d.y, az = atan(d.x, -d.z) / 6.2832;
        vec2 p = vec2(az * 3.0 + uTime * 0.0012 * (0.4 + uWind), el * 1.6);
        vec4 n = texture2D(uNoise, p), m = texture2D(uNoise, p * vec2(3.0, 4.0) + 0.2);
        // A wash that runs down the page, wet into wet.
        float fall = smoothstep(0.0, 0.34, el + (n.r - 0.5) * 0.16);
        vec3 c = mix(uLow, uTop, fall);
        c -= (c - c * c) * ((n.r - 0.5) * 0.7 + (m.g - 0.5) * 0.25);
        // Sun or moon: a disc left as bare paper, with its colour bleeding out.
        float a = distance(d, normalize(uDisc)), bare = 1.0 - smoothstep(0.046, 0.05, a + (m.g - 0.5) * 0.006);
        c = mix(c, uGlow, (1.0 - smoothstep(0.03, 0.36, a + (n.g - 0.5) * 0.08)) * 0.6 * (1.0 - uDull));
        c = mix(c, mix(vec3(1.0, 0.95, 0.82), vec3(0.95, 0.95, 0.88), uNight), bare * (1.0 - uDull * 0.8));
        // Stars are flecks of masking fluid.
        vec2 g = vec2(az * 260.0, el * 90.0), cell = floor(g); float h = fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.5);
        float star = step(0.93, h) * (1.0 - smoothstep(0.08, 0.2, distance(fract(g), vec2(0.3 + 0.4 * h)))) * (0.6 + 0.4 * sin(uTime * 1.5 + h * 90.0));
        c = mix(c, vec3(0.96, 0.96, 0.9), star * uNight * (1.0 - uCloud) * smoothstep(0.02, 0.1, el));
        // Clouds: lifted out with a tissue, darker where they sit.
        float body = n.g * 0.62 + m.r * 0.38, edge = 0.74 - uCloud * 0.44;
        float puff = smoothstep(edge, edge + 0.07, body) * smoothstep(0.0, 0.05, el);
        vec3 fluff = mix(uPaper, uTop, 0.18 + 0.5 * uDull) * (1.0 - 0.2 * uDull);
        c = mix(c, mix(fluff, fluff * mix(vec3(0.8, 0.85, 0.94), vec3(0.7), uDull * 0.4), smoothstep(0.03, 0.2, body - edge) * 0.75), puff * 0.9);
        c = mix(mix(uPaper, c, 0.55), c, uSoak);
        gl_FragColor = vec4(c, 0.85);
      }`,
  }));
  dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
  return { dome, u };
}

export function paintAir(scene: T.Scene, motes: Mote[], view: { uPx: { value: number } }) {
  const r = random(505), p: number[] = [], k: number[] = [], KIND = { smoke: 0, glow: 1, fly: 2, petal: 3 };
  for (const m of motes) for (let i = 0; i < (m.kind === "smoke" ? 7 : 1); i++) { p.push(m.at.x, m.at.y, m.at.z); k.push(KIND[m.kind], m.kind === "smoke" ? i / 7 + r() * 0.05 : r(), m.town, 0); }
  const g = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(p, 3)).setAttribute("aKind", new T.Float32BufferAttribute(k, 4));
  const pts = new T.Points(g, new T.ShaderMaterial({
    uniforms: { ...ink, ...view }, ...over,
    vertexShader: `
      attribute vec4 aKind; uniform float uTime, uWind, uNight, uPx; uniform float uTown[${towns.length + 1}]; varying float vA, vK, vS;
      void main() {
        vec3 q = position; float s = aKind.y, live = smoothstep(0.55, 0.95, uTown[int(aKind.z + 0.5)]), size = 0.4; vK = aKind.x; vS = s; vA = 0.0;
        if (vK < 0.5) { float f = fract(uTime * 0.09 + s); q += vec3(f * uWind * 0.8 + 0.12 * sin(f * 9.0 + s * 20.0), f * 2.3, 0.1 * sin(f * 7.0)); size = 0.35 + f * 1.1; vA = 0.34 * sin(f * 3.14) * (1.0 - f * 0.4); }
        else if (vK < 1.5) { size = 5.2; vA = 0.62 * smoothstep(0.15, 0.7, uNight) * (0.92 + 0.08 * sin(uTime * 3.0 + s * 30.0)); }
        else if (vK < 2.5) { q += vec3(sin(uTime * 0.5 + s * 40.0) * 0.9, sin(uTime * 0.8 + s * 70.0) * 0.4, cos(uTime * 0.4 + s * 55.0) * 0.9); size = 0.2; vA = smoothstep(0.35, 0.8, uNight) * smoothstep(0.1, 0.7, sin(uTime * 1.3 + s * 60.0)); }
        else { float f = fract(uTime * 0.07 + s); q += vec3(f * (1.0 + uWind) + 0.35 * sin(f * 11.0 + s * 9.0), -f * 2.5, 0.3 * cos(f * 8.0 + s * 30.0)); size = 0.2; vA = smoothstep(0.0, 0.1, f) * (1.0 - smoothstep(0.9, 1.0, f)); }
        vA *= live; vec4 v = viewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = size * uPx / max(1.0, -v.z);
      }`,
    fragmentShader: `
      varying float vA, vK, vS; uniform sampler2D uNoise; uniform vec3 uPaper, uSun; uniform float uNight;
      void main() {
        vec2 q = gl_PointCoord - 0.5; float d = length(q), n = texture2D(uNoise, gl_PointCoord * 0.12 + vS).g; vec3 c = mix(uPaper, vec3(1.0), 0.3); float a = 1.0 - smoothstep(0.3, 0.48, d + (n - 0.5) * 0.3);
        if (vK > 2.5) { c = mix(vec3(0.72, 0.2, 0.12), vec3(0.8, 0.42, 0.12), vS) * uSun; } else if (vK > 1.5) { c = vec3(1.0, 0.86, 0.45); } else if (vK > 0.5) { c = vec3(1.0, 0.68, 0.32); a = pow(max(0.0, 1.0 - d * 2.0 + (n - 0.5) * 0.12), 2.2); }
        if (a * vA < 0.01) discard; gl_FragColor = vec4(c, a * vA);
      }`,
  }));
  pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);

  const BOX = 28, drops = 2400, seeds = new Float32Array(drops * 6), end = new Float32Array(drops * 2);
  for (let i = 0; i < drops; i++) { const a = [r() * BOX, r() * BOX, r() * BOX]; seeds.set([...a, ...a], i * 6); end.set([0, 1], i * 2); }
  const fallG = new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(seeds, 3)).setAttribute("aEnd", new T.BufferAttribute(end, 1));
  const at = { value: new T.Vector3() }, tint = { value: new T.Color() }, slant = { value: 0 };
  const make = (flake: boolean) => ({ uTime: ink.uTime, uFall: { value: flake ? 1.5 : 14 }, uSlant: slant, uAt: at, uAmount: { value: 0 }, uTint: flake ? { value: new T.Color(0xffffff) } : tint, ...view });
  const shader = (flake: boolean, uniforms: ReturnType<typeof make>) => new T.ShaderMaterial({ uniforms, ...over, vertexShader: `
    attribute float aEnd; uniform float uTime, uFall, uSlant, uAmount, uPx; uniform vec3 uAt; varying float vA;
    void main() {
      vec3 p = position; float n = fract(p.x * 7.13 + p.z * 3.7);
      p.y = mod(p.y - uTime * uFall * (0.8 + n * 0.4), ${BOX}.0) + aEnd * ${flake ? "0.0" : "0.7"};
      p.x = mod(p.x - uAt.x + uTime * uSlant ${flake ? "+ sin(uTime + n * 40.0) * 0.6" : ""}, ${BOX}.0) - ${BOX / 2}.0 + aEnd * -uSlant * 0.03;
      p.z = mod(p.z - uAt.z, ${BOX}.0) - ${BOX / 2}.0; p += vec3(uAt.x, -1.0, uAt.z);
      vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; ${flake ? "gl_PointSize = min((0.07 + n * 0.08) * uPx / max(1.0, -v.z), uPx * 0.011);" : ""}
      vA = ${flake ? "(1.0 - aEnd) * " : ""}step(n, uAmount) * (1.0 - smoothstep(20.0, 40.0, -v.z));
    }`, fragmentShader: `uniform vec3 uTint; varying float vA; void main() { if (vA < 0.01) discard; ${flake ? "float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(uTint, 0.9 * vA * (1.0 - smoothstep(0.3, 0.5, d)));" : "gl_FragColor = vec4(uTint, 0.62 * vA);"} }` });
  const rainU = make(false), snowU = make(true), rain = new T.LineSegments(fallG, shader(false, rainU)), snow = new T.Points(fallG, shader(true, snowU));
  rain.frustumCulled = snow.frustumCulled = false; rain.renderOrder = snow.renderOrder = 6; scene.add(rain, snow);

  /* what the season lets go: petals, seeds, leaves */
  const loose = 260, spot = new Float32Array(loose * 3).map(() => r() * BOX), leafU = { uTime: ink.uTime, uSun: ink.uSun, uSeason: ink.uSeason, uNoise: ink.uNoise, uAt: at, uSlant: slant, uAmount: { value: 0 }, ...view };
  const leaves = new T.Points(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(spot, 3)), new T.ShaderMaterial({ uniforms: leafU, ...over, vertexShader: `
    uniform float uTime, uSlant, uAmount, uPx; uniform vec3 uAt; uniform vec4 uSeason; varying float vA, vN, vTurn;
    void main() {
      vec3 p = position; float n = fract(p.x * 7.13 + p.z * 3.7), m = fract(n * 17.3); vN = n; vTurn = uTime * (0.6 + m) + n * 40.0;
      float many = dot(uSeason, vec4(0.75, 0.22, 0.6, 0.0));
      p.y = mod(p.y - uTime * (0.35 + 0.4 * m) * (1.0 - 0.7 * uSeason.y), ${BOX}.0) * 0.45;
      p.x = mod(p.x - uAt.x + uTime * (0.3 + uSlant * 0.5) + sin(uTime * 0.7 + n * 40.0) * 0.9, ${BOX}.0) - ${BOX / 2}.0;
      p.z = mod(p.z - uAt.z + cos(uTime * 0.5 + n * 25.0) * 0.6, ${BOX}.0) - ${BOX / 2}.0; p += vec3(uAt.x, -0.6, uAt.z);
      vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = min(mix(0.17, 0.2, uSeason.z) * (0.7 + 0.6 * m) * uPx / max(1.0, -v.z), uPx * 0.016);
      vA = step(m, many) * uAmount * smoothstep(5.0, 10.0, -v.z) * (1.0 - smoothstep(22.0, 38.0, -v.z)) * smoothstep(0.0, 1.2, p.y + 0.6);
    }`, fragmentShader: `
    uniform vec4 uSeason; uniform vec3 uSun; varying float vA, vN, vTurn;
    void main() {
      // A small leaf that tumbles: an ellipse that turns, and narrows as it shows its edge.
      vec2 q = gl_PointCoord - 0.5; float c = cos(vTurn * 0.7), s = sin(vTurn * 0.7); q = mat2(c, s, -s, c) * q; q.y /= 0.35 + 0.5 * abs(sin(vTurn));
      float a = (1.0 - smoothstep(0.34, 0.46, length(q))) * vA; if (a < 0.02) discard;
      vec3 petal = mix(${"vec3(0.92, 0.55, 0.65)"}, vec3(0.98, 0.86, 0.86), vN), leaf = vN < 0.4 ? vec3(0.86, 0.6, 0.18) : vN < 0.75 ? vec3(0.8, 0.38, 0.14) : vec3(0.66, 0.2, 0.12);
      gl_FragColor = vec4((petal * uSeason.x + vec3(0.97, 0.96, 0.88) * uSeason.y + leaf * uSeason.z + vec3(0.9) * uSeason.w) * uSun, a * 0.9);
    }` }));
  leaves.frustumCulled = false; leaves.renderOrder = 6; scene.add(leaves);
  return { set(centre: T.Vector3, wet: number, flakes: number, wind: number, color: T.Color, paint: number) { leafU.uAmount.value = paint * (1 - wet * 0.6); leaves.visible = paint > 0.02 && ink.uSeason.value.w < 0.98; at.value.copy(centre).setY(0); rainU.uAmount.value = wet * 0.75; snowU.uAmount.value = flakes * 0.8; slant.value = wind * 0.12; tint.value.copy(color); rain.visible = wet > 0.02; snow.visible = flakes > 0.02; } };
}
