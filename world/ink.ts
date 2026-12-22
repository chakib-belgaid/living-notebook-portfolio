// One look for the whole world. Every surface is a pencil drawing until paint
// reaches it, then a soft wash. Uniforms are shared, so the weather and the
// hour change all of it at once.
import * as T from "three";
import { bounds, mask } from "./ground";

export const ink = {
  uMask: { value: mask as T.Texture },
  uGrain: { value: null as T.Texture | null },
  uPaper: { value: new T.Color(0xf1efe8) },
  uPencil: { value: new T.Color(0x7f8997) },
  uHaze: { value: new T.Color(0xe9edf0) },
  uTime: { value: 0 },
  uWind: { value: 0.4 },
  uSnow: { value: 0 },
  uWet: { value: 0 },
};
type Kind = "card" | "lamp" | "ground" | "water" | "line";

export function inked<M extends T.Material>(m: M, kind: Kind): M {
  m.customProgramCacheKey = () => "ink-" + kind;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, ink);
    const where = `(${kind === "line" ? "vW" : "vW"}.xz - vec2(${bounds.X0.toFixed(1)}, ${bounds.Z0.toFixed(1)})) / vec2(${(bounds.X1 - bounds.X0).toFixed(1)}, ${(bounds.Z1 - bounds.Z0).toFixed(1)})`;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>
        attribute float aSway; varying vec3 vW;
        uniform sampler2D uMask; uniform float uTime, uWind;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vW = (modelMatrix * vec4(transformed, 1.0)).xyz;
        float alive = smoothstep(0.35, 0.8, texture2D(uMask, ${where}).r);
        transformed.x += aSway * alive * uWind * 0.11 * sin(uTime * 1.5 + vW.x * 0.6 + vW.z * 0.45);
        transformed.z += aSway * alive * uWind * 0.06 * sin(uTime * 1.1 + vW.z * 0.7);
        ${kind === "water" ? "transformed.y += alive * (0.03 + 0.02 * uWind) * (sin(vW.z * 1.9 + uTime * 1.6) + sin(vW.x * 2.3 - uTime * 1.2));" : ""}`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vW;
        uniform sampler2D uMask, uGrain; uniform vec3 uPaper, uPencil, uHaze; uniform float uSnow, uWet, uTime;`)
      .replace("#include <opaque_fragment>", `#include <opaque_fragment>
        float soak = texture2D(uMask, ${where}).r;
        float grain = texture2D(uGrain, vW.xz * 0.16 + vW.y * 0.09).r;
        float k = smoothstep(0.42, 0.6, soak + (grain - 0.5) * 0.55 * (1.0 - abs(soak * 2.0 - 1.0)));
        ${kind === "line" ? "gl_FragColor = vec4(uPencil, mix(0.62, 0.13, k));" : `
        vec3 wash = gl_FragColor.rgb;
        float lum = dot(wash, vec3(0.3, 0.59, 0.11));
        ${kind === "lamp" ? "" : `
        vec3 up = normalize(cross(dFdx(vW), dFdy(vW)));
        wash = mix(wash, vec3(0.86, 0.9, 0.95) * (0.75 + 0.3 * lum), uSnow * smoothstep(0.35, 0.8, abs(up.y)) * ${kind === "water" ? "0.22" : "0.85"});
        wash *= 1.0 - 0.12 * uWet;`}
        // Watercolour: less chroma, lifted shadows, pigment gathered at the rim.
        wash = mix(vec3(lum), wash, 0.95) * 1.1;
        wash = mix(wash, uHaze, 0.17);
        wash *= 1.0 - 0.22 * k * (1.0 - k) * 4.0;
        float shade = 1.0 - smoothstep(0.1, 0.6, lum / dot(uPaper, vec3(0.34)));
        float hatch = smoothstep(0.35, 0.75, sin((gl_FragCoord.x + gl_FragCoord.y * 0.8) * 0.55 + grain * 5.0));
        vec3 drawn = mix(uPaper * (0.94 + 0.1 * grain), uPencil, ${kind === "lamp" ? "0.12" : "shade * hatch * 0.3"});
        ${kind === "ground" ? "float c = abs(fract(vW.y * 1.6 + 0.5) - 0.5) / fwidth(vW.y * 1.6); drawn = mix(uPencil, drawn, 0.62 + 0.38 * smoothstep(0.4, 1.3, c));" : ""}
        ${kind === "water" ? "float q = (vW.z + sin(vW.x * 1.7) * 0.16) * 1.25; float row = floor(q); float f = abs(fract(q) - 0.5) / fwidth(q); float dash = step(0.6, fract(sin(row * 12.9 + floor(vW.x * 0.8 + row * 0.37) * 4.1) * 43.7)); drawn = mix(drawn, uPencil, 0.5 * dash * (1.0 - smoothstep(0.3, 1.2, f)));" : ""}
        gl_FragColor.rgb = mix(drawn, wash, k);`}`);
  };
  return m;
}
