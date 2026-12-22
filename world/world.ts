// The camera, the red sheet, the sky and the frame loop.
import * as T from "three";
import { fennec as foldFennec } from "../book/fennec";
import { clamp, group, mix, paper, random, range, smooth } from "../book/paper";
import { redSheet, type Fold } from "../book/sheet";
import type { ComputeWork } from "../src/compute";
import type { Weather } from "../src/weather";
import { buildWorld, type Living } from "./build";
import { along, bounds, centre, END, height, paintAt, painted, progressAt, riverX, START, villages } from "./ground";
import { ink } from "./ink";

export type Mode = "canoe" | "wings";
export type Pin = { id: string; label: string; x: number; y: number; show: boolean };
type Options = { still: boolean; onPins: (pins: Pin[]) => void; onPlace: (village: number) => void };

const col = (h: number) => new T.Color(h);
// Three quiet skies. Night keeps the blueprint look: pale lines on blue.
const skies = {
  day: { top: col(0xc3d7e3), low: col(0xeaeeec), paper: col(0xf1efe8), pencil: col(0x8a94a3), sun: col(0xfff3df), sunK: 2.05, fill: col(0xe2ebf2), under: col(0xcfcfc0), fillK: 2 },
  gold: { top: col(0xc6c4d6), low: col(0xf2e0d2), paper: col(0xf3ebe0), pencil: col(0x94909f), sun: col(0xffdcb8), sunK: 1.6, fill: col(0xe4def0), under: col(0xd6c3b8), fillK: 1.6 },
  night: { top: col(0x46587f), low: col(0x73839f), paper: col(0x62739a), pencil: col(0xc3d0e6), sun: col(0xc3d2f2), sunK: 1.05, fill: col(0x9badd6), under: col(0x5c6a8e), fillK: 1.35 },
};

export function openWorld(canvas: HTMLCanvasElement, opts: Options) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  ink.uGrain.value = paper.map;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, 0.5, 130);
  const fog = new T.Fog(0xe9edf0, 22, 74);
  scene.fog = fog;
  const fill = new T.HemisphereLight(0xe2ebf2, 0xcfcfc0, 1.7), sun = new T.DirectionalLight(0xfff3df, 1.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 6; sun.shadow.intensity = 0.5;
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 70 });
  scene.add(fill, sun, sun.target);

  const world = buildWorld(scene);

  /* ---- paper clouds, rain and snow ---- */
  const r = random(61), clouds: { g: T.Mesh; x: number; z: number; at: number }[] = [];
  const cloudM = new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  for (let i = 0; i < 16; i++) {
    const parts = new T.Group();
    const g = new T.Mesh(new T.IcosahedronGeometry(1, 1), cloudM);
    for (let k = 0; k < 3; k++) { const p = new T.Mesh(g.geometry, cloudM); p.position.set((k - 1) * 1.1, -0.1, (r() - 0.5) * 0.7); p.scale.setScalar(0.62 + r() * 0.3); parts.add(p); }
    g.add(parts); g.scale.set(1.5 + r(), 0.62 + r() * 0.2, 1);
    scene.add(g); clouds.push({ g, x: r() * 70 - 35, z: -r() * 56 - 4, at: i / 16 });
  }
  const BOX = 28, drops = 2600;
  const fall = { uTime: ink.uTime, uFall: { value: 14 }, uSlant: { value: 0 }, uAt: { value: new T.Vector3() }, uAmount: { value: 0 }, uTint: { value: col(0x8fa6bd) }, uFlake: { value: 0 }, uLine: { value: 0 } };
  const seedsL = new Float32Array(drops * 6), endL = new Float32Array(drops * 2);
  for (let i = 0; i < drops; i++) { const a = [r() * BOX, r() * BOX, r() * BOX]; seedsL.set([...a, ...a], i * 6); endL.set([0, 1], i * 2); }
  const fallG = new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(seedsL, 3)).setAttribute("aEnd", new T.BufferAttribute(endL, 1));
  const vertex = (flake: boolean) => `
    attribute float aEnd; uniform float uTime, uFall, uSlant, uAmount; uniform vec3 uAt; varying float vA;
    void main() {
      vec3 p = position; float n = fract(p.x * 7.13 + p.z * 3.7);
      p.y = mod(p.y - uTime * uFall * (0.8 + n * 0.4), ${BOX}.0) + aEnd * ${flake ? "0.0" : "0.7"};
      p.x = mod(p.x + uAt.x * -1.0 + uTime * uSlant ${flake ? "+ sin(uTime + n * 40.0) * 0.6" : ""}, ${BOX}.0) - ${BOX / 2}.0 + aEnd * -uSlant * 0.03;
      p.z = mod(p.z - uAt.z, ${BOX}.0) - ${BOX / 2}.0;
      p += vec3(uAt.x, -1.0, uAt.z);
      vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v;
      ${flake ? "gl_PointSize = (46.0 + n * 50.0) / -v.z * 2.0;" : ""}
      vA = ${flake ? "(1.0 - aEnd) * " : ""}step(n, uAmount) * (1.0 - smoothstep(20.0, 40.0, -v.z));
    }`;
  const drawFall = (a: string) => `uniform vec3 uTint; varying float vA; void main() { if (vA < 0.01) discard; ${a} \n#include <colorspace_fragment>\n }`;
  const rain = new T.LineSegments(fallG, new T.ShaderMaterial({ uniforms: fall, transparent: true, depthWrite: false, vertexShader: vertex(false), fragmentShader: drawFall("gl_FragColor = vec4(uTint, 0.75 * vA);") }));
  const snowFall = { ...fall, uFall: { value: 1.5 }, uAmount: { value: 0 }, uTint: { value: col(0xffffff) } };
  const snow = new T.Points(fallG, new T.ShaderMaterial({ uniforms: snowFall, transparent: true, depthWrite: false, vertexShader: vertex(true), fragmentShader: drawFall("float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(uTint, 0.9 * vA * (1.0 - smoothstep(0.3, 0.5, d)));") }));
  rain.frustumCulled = snow.frustumCulled = false;
  scene.add(rain, snow);

  /* ---- weather and hour, eased ---- */
  const sky = { cloud: 0.2, rain: 0, snow: 0, fog: 0, wind: 8, storm: 0, day: 1, gold: 0 };
  let goal = { ...sky }, flash = 0, seen = false, quiet = false;
  const S = { top: col(0), low: col(0), a: col(0) }, grey = col(0xc6ced6), greyNight = col(0x5e6b84);
  function light() {
    const blend = (k: "top" | "low" | "paper" | "pencil" | "sun" | "fill" | "under", out: T.Color) => out.copy(skies.night[k]).lerp(skies.day[k], sky.day).lerp(skies.gold[k], sky.gold);
    const num = (k: "sunK" | "fillK") => mix(mix(skies.night[k], skies.day[k], sky.day), skies.gold[k], sky.gold);
    const dull = clamp(sky.cloud * 0.6 + sky.rain * 0.4 + sky.fog * 0.3), g = S.a.copy(greyNight).lerp(grey, sky.day);
    blend("top", S.top).lerp(g, dull * 0.6); blend("low", S.low).lerp(g, dull * 0.35);
    if (flash > 0) S.top.lerp(ink.uPaper.value, flash * 0.35);
    blend("paper", ink.uPaper.value).lerp(S.low, 0.25).lerp(g, dull * 0.3); blend("pencil", ink.uPencil.value);
    ink.uHaze.value.copy(S.low); fog.color.copy(S.low);
    fog.near = mix(22, 7, sky.fog); fog.far = mix(74, 34, sky.fog);
    blend("sun", sun.color); sun.intensity = num("sunK") * (1 - dull * 0.5) + flash * 0.5;
    blend("fill", fill.color); blend("under", fill.groundColor); fill.intensity = num("fillK") * (1 + dull * 0.12);
    ink.uSnow.value = sky.snow > 0.02 ? clamp(sky.snow * 1.6) : 0; ink.uWet.value = sky.rain; ink.uWind.value = 0.45 + sky.wind / 16;
    fall.uAmount.value = sky.rain * 0.75; fall.uSlant.value = sky.wind * 0.12; snowFall.uAmount.value = sky.snow * 0.8;
    fall.uTint.value.setHex(0x8fa6bd).lerp(ink.uPencil.value, 1 - sky.day);
    rain.visible = sky.rain > 0.02; snow.visible = sky.snow > 0.02;
    cloudM.color.copy(S.low).lerp(skies.day.paper, 0.55 * sky.day + 0.12).lerp(g, sky.rain * 0.5);
    const css = canvas.parentElement!.style;
    css.setProperty("--sky-top", "#" + S.top.getHexString()); css.setProperty("--sky-low", "#" + S.low.getHexString());
  }

  /* ---- the traveller ---- */
  const sheetRoot = group(scene), sheet = redSheet(sheetRoot), friend = foldFennec(scene);
  (sheet.mesh.material as T.MeshStandardMaterial).setValues({ color: 0xf0a08b, emissive: 0xa85a48, emissiveIntensity: 0.32 });
  let mode: Mode = "canoe", still = opts.still, time = 0, target = 0, z = START, open: Living | null = null, place = -2;
  const fly = { x: 0, z: START, vx: 0, vz: 0, turn: Math.PI }, steer = { x: 0, z: 0, on: false }, keys = new Set<string>();
  type Seat = { fold: Fold; at: T.Vector3; turn: number; tilt: number; size: number };
  const boat = (): Seat => {
    const slope = (riverX(z - 0.6) - riverX(z + 0.6)) / 1.2, rock = 0.03 + ink.uWind.value * 0.014;
    return { fold: "canoe", at: new T.Vector3(riverX(z), -0.1 + 0.03 * Math.sin(time * 1.4), z), turn: -Math.atan(slope), tilt: rock * Math.sin(time * 1.1), size: 0.92 };
  };
  const wings = (): Seat => ({ fold: "wings", at: new T.Vector3(fly.x, flyY + 0.15 * Math.sin(time * 1.3), fly.z), turn: fly.turn, tilt: 0.12, size: 0.8 });
  const page = (l: Living): Seat => ({ fold: l.fold, at: l.sheet, turn: l.fold === "wings" || l.fold === "plane" ? 0.3 : 0.12, tilt: l.fold === "flat" ? 0.7 : 0, size: l.size });
  let flyY = 5, seat = boat(), was = boat(), k = 1;
  const wanted = () => (open ? page(open) : mode === "wings" ? wings() : boat());
  let key = "canoe";
  function refold() {
    const next = open ? open.id : mode;
    if (next === key) return;
    key = next; was = { ...seat, at: seat.at.clone() }; k = still ? 1 : 0;
  }

  /* ---- camera ---- */
  const eye = new T.Vector3(), look = new T.Vector3(), eyeTo = new T.Vector3(), lookTo = new T.Vector3();
  let W = 1, H = 1, side = 0, up = 0;
  function aim() {
    const tall = clamp(1.25 - camera.aspect) , far = 1 + tall * 0.6;
    if (open) {
      const v = villages[open.village], mid = open.at.clone().lerp(open.sheet, 0.45);
      lookTo.set(mid.x, mid.y + 1.3, mid.z);
      eyeTo.set(mid.x - v.side * 2.6, mid.y + 4.6 * far, mid.z + 11.5 * far);
    } else if (mode === "wings") {
      lookTo.set(fly.x, flyY - 2.3, fly.z - 4);
      eyeTo.set(fly.x, flyY + 7 * far, fly.z + 14.5 * far);
    } else {
      // Lean towards a village while passing it, and back to the river after.
      let lean = 0;
      for (const v of villages) lean += v.side * (1 - range(Math.abs(z - v.z), 4, 14));
      const x = riverX(z), start = range(z, 2, START);
      lean *= 1 - tall * 0.3;
      lookTo.set(x + lean * 5.6, 1.7 + start * 0.3, z - 4.4);
      eyeTo.set(x - lean * 1.6, (6.6 - start * 0.9) * far, z + (14.4 - start * 1.5) * far);
    }
  }
  function frameView() {
    // Leave room for the words: beside them when wide, above them when tall.
    const wide = W >= 900, gx = open && wide ? -W * 0.19 : 0, gy = open ? (wide ? 0 : H * 0.24) : H * (wide ? 0.05 : 0.09);
    side = still ? gx : side + (gx - side) * 0.06; up = still ? gy : up + (gy - up) * 0.06;
    camera.setViewOffset(W, H, side, up, W, H);
  }
  function resize() {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    // A tall screen needs a wider lens to hold both the canoe and the village.
    camera.fov = 32 + clamp(1.25 - camera.aspect) * 20;
    camera.updateProjectionMatrix();
    draw(0);
  }

  const v3 = new T.Vector3(), ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), -0.4), brush = { x: 0, y: 0, on: false };
  const bloom = villages.map(() => 0);
  function soakIn(dt: number) {
    const flow = still ? 1 : dt * 1.5;
    if (mode === "canoe") paintAt(riverX(z), z, 7.6, flow); else paintAt(fly.x, fly.z, 7.2, flow);
    // Linger at a village and the colour spreads through all of it.
    villages.forEach((v, i) => {
      const c = centre(v), near = open?.village === i || (mode === "canoe" ? Math.abs(z - v.z) < 7 : Math.hypot(fly.x - c.x, fly.z - c.z) < 6);
      if (near && bloom[i] < 1) bloom[i] = Math.min(1, bloom[i] + (still ? 1 : dt * 0.36));
      if (near) paintAt(c.x, c.z, 3 + 13 * smooth(bloom[i]), flow);
    });
    if (brush.on && !open) {
      ray.setFromCamera(new T.Vector2((brush.x / W) * 2 - 1, 1 - (brush.y / H) * 2), camera);
      if (ray.ray.intersectPlane(plane, v3) && v3.distanceTo(camera.position) < 60) paintAt(v3.x, v3.z, 2.7, flow * 1.6);
      brush.on = false;
    }
  }
  function flight(dt: number) {
    let ax = 0, az = 0;
    if (keys.has("a") || keys.has("arrowleft")) ax--; if (keys.has("d") || keys.has("arrowright")) ax++;
    if (keys.has("w") || keys.has("arrowup")) az--; if (keys.has("s") || keys.has("arrowdown")) az++;
    if (steer.on) { ax += clamp(Math.abs(steer.x) * 2.2) * Math.sign(steer.x); az += clamp(Math.abs(steer.z) * 2.2) * Math.sign(steer.z); }
    const l = Math.max(1, Math.hypot(ax, az)), e = 1 - Math.exp(-dt * 2.4);
    fly.vx += ((ax / l) * 8.5 - fly.vx) * e; fly.vz += ((az / l) * 8.5 - fly.vz) * e;
    fly.x = Math.min(bounds.X1 - 9, Math.max(bounds.X0 + 9, fly.x + fly.vx * dt));
    fly.z = Math.min(16, Math.max(END - 8, fly.z + fly.vz * dt));
    if (Math.hypot(fly.vx, fly.vz) > 0.7) { let d = Math.atan2(fly.vx, fly.vz) - fly.turn; d = Math.atan2(Math.sin(d), Math.cos(d)); fly.turn += d * e; }
    flyY += (Math.max(4.6, height(fly.x, fly.z) + 3.6) - flyY) * e;
  }
  function draw(dt: number) {
    const ease = (rate: number) => (still || dt === 0 ? 1 : 1 - Math.exp(-dt * rate));
    for (const n of Object.keys(sky) as (keyof typeof sky)[]) sky[n] += (goal[n] - sky[n]) * ease(1.1);
    if (sky.storm > 0.5 && !still) { flash = Math.max(0, flash - dt * 0.9); if (Math.random() < dt * 0.05) flash = 1; } else flash = 0;
    light();
    ink.uTime.value = time;

    if (!open || mode === "canoe") { const to = along(target); z += (to - z) * ease(2.1); if (Math.abs(to - z) < 0.002) z = to; }
    if (mode === "wings" && !open) flight(dt);
    soakIn(dt);
    world.tick(time, sky.wind);

    const to = wanted(), m = smooth(range(k, 0.08, 0.92));
    seat = { ...to, at: was.at.clone().lerp(to.at, m), turn: mix(was.turn, to.turn, m), tilt: mix(was.tilt, to.tilt, m), size: mix(was.size, to.size, m) };
    if (k >= 1) seat = to;
    sheetRoot.position.copy(seat.at); if (k < 1) sheetRoot.position.y += Math.sin(Math.PI * m) * 2;
    sheetRoot.rotation.set(seat.fold === "canoe" ? 0 : seat.tilt, seat.turn + (k < 1 ? Math.PI * 2 * m : 0), seat.fold === "canoe" ? seat.tilt : 0);
    sheetRoot.scale.setScalar(seat.size);
    sheet.pose(was.fold, to.fold, k, time);

    // The fennec rides along, and waits in the river while the sheet is away.
    const f = friend.root, b = boat();
    friend.pose(time, 1, 0.12 + 0.1 * Math.sin(time * 0.5), 0, 0, 0.75);
    if (mode === "wings") { f.position.copy(k >= 1 && !open ? seat.at : f.position).y -= k >= 1 && !open ? 0.62 : 0; f.rotation.y = fly.turn - Math.PI / 2; }
    else if (open || key === "canoe" && k < 1) { const v = villages[open?.village ?? Math.max(0, place)], x = riverX(v.z + 1.4) + v.side * 3.7; f.position.set(x, 0.1, v.z + 1.4); f.rotation.y = v.side > 0 ? 0 : Math.PI; }
    else { f.position.copy(b.at).y += 0.02; f.rotation.y = b.turn + Math.PI / 2; }
    f.scale.multiplyScalar(0.56);

    if (dt > 0 || still) k = Math.min(1, k + dt / 1.5);
    aim();
    const e = ease(open ? 1.9 : 2.6);
    eye.lerp(eyeTo, e); look.lerp(lookTo, e);
    camera.position.copy(eye); camera.lookAt(look); frameView();
    sun.target.position.set(look.x, 0, look.z - 3); sun.position.set(look.x - 13, 26, look.z + 12);
    fall.uAt.value.set(look.x, 0, look.z + 2); snowFall.uAt.value.copy(fall.uAt.value);
    clouds.forEach((c, i) => {
      const s = smooth((sky.cloud * 1.15 + 0.12 - c.at) * 6), span = 76;
      c.g.visible = s > 0.01;
      const x = (((c.x + time * sky.wind * 0.02) % span) + span) % span - span / 2;
      c.g.position.set(look.x + x, 9 + (i % 4) * 1.5, look.z + c.z - 16);
      c.g.scale.set((1.5 + (i % 3) * 0.6) * s, 0.72 * s, s);
    });
    if (!quiet) renderer.render(scene, camera);

    let near = -1;
    villages.forEach((v, i) => { const c = centre(v); if (mode === "canoe" ? Math.abs(z - v.z) < 9 : Math.hypot(fly.x - c.x, fly.z - c.z) < 10) near = i; });
    if (near !== place) { place = near; opts.onPlace(near); }
    opts.onPins(world.living.map((l) => {
      v3.copy(l.at).setY(l.at.y + l.pin).project(camera);
      return { id: l.id, label: l.label, x: ((v3.x + 1) / 2) * W, y: ((1 - v3.y) / 2) * H, show: !open && l.village === near && v3.z < 1 && painted(l.at.x, l.at.z) > 0.55 };
    }));
  }

  /* ---- what drawing costs ---- */
  const gl = renderer.getContext() as WebGL2RenderingContext, timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  const work: ComputeWork = { cpuMs: 0, gpuMs: timer ? 0 : null }; let query: WebGLQuery | null = null;
  function measured(dt: number) {
    if (timer && query && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
      // One frame in flight at a time; frames skipped meanwhile count the same.
      if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) work.gpuMs! += (gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6) * pending;
      gl.deleteQuery(query); query = null; pending = 0;
    }
    const start = performance.now(), ask = timer && !query;
    if (ask) { query = gl.createQuery(); gl.beginQuery(timer.TIME_ELAPSED_EXT, query!); }
    draw(dt);
    if (ask) gl.endQuery(timer.TIME_ELAPSED_EXT);
    pending++; work.cpuMs += performance.now() - start;
  }
  let last = 0, spent = 0, pending = 0, dirty = true;
  function loop(now: number) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.06, (now - last) / 1000); last = now;
    if (document.hidden) return;
    spent += dt;
    if (still) { const flying = mode === "wings" && (steer.on || keys.size > 0); if (dirty || flying) { if (flying) { flight(dt); } dirty = false; measured(0); } spent = 0; return; }
    // A calm world needs half the frames a moving one does.
    const busy = k < 1 || mode === "wings" || Math.abs(along(target) - z) > 0.03 || eye.distanceTo(eyeTo) > 0.05;
    if (!busy && spent < 0.031) return;
    time += spent; measured(spent); spent = 0;
  }
  new ResizeObserver(resize).observe(canvas);
  aim(); eye.copy(eyeTo); look.copy(lookTo); resize();
  requestAnimationFrame((t) => { last = t; loop(t); });

  const wake = () => { dirty = true; };
  return {
    living: world.living, work,
    scroll(p: number) { target = p; wake(); },
    setMode(m: Mode) {
      if (m === mode) return 0;
      if (m === "wings") { fly.x = riverX(z); fly.z = z; fly.vx = fly.vz = 0; fly.turn = Math.PI; }
      else { z = Math.min(START, Math.max(along(1), fly.z)); target = progressAt(z); }
      mode = m; refold(); wake();
      return target;
    },
    open(id: string | null) {
      open = world.living.find((l) => l.id === id) ?? null;
      if (open && mode === "wings") { fly.x = open.sheet.x; fly.z = open.sheet.z + 2; }
      refold(); wake();
    },
    steer(on: boolean, x = 0, y = 0) { steer.on = on; steer.x = x; steer.z = y; wake(); },
    key(name: string, down: boolean) { if (down) keys.add(name); else keys.delete(name); wake(); },
    brush(x: number, y: number) { brush.x = x; brush.y = y; brush.on = true; if (!still) return; wake(); },
    setSky(w: Weather, hour: number) {
      const wet = w.kind === "rain" || w.kind === "drizzle" || w.kind === "storm";
      goal = { cloud: w.cloud, rain: wet ? w.precip : 0, snow: w.kind === "snow" ? w.precip : 0, fog: w.kind === "fog" ? 1 : 0, wind: Math.min(45, w.wind), storm: w.kind === "storm" ? 1 : 0,
        day: range(hour, 5.5, 8) * (1 - range(hour, 18.5, 21)), gold: Math.max(range(hour, 5.5, 7) * (1 - range(hour, 7, 9)), range(hour, 16.5, 18.5) * (1 - range(hour, 18.8, 20.5))) * 0.85 };
      // The page opens in the right hour. Later changes drift in.
      if (!seen) { seen = true; Object.assign(sky, goal); }
      wake();
      return goal.day < 0.45 && goal.gold < 0.4;
    },
    setStill(v: boolean) { still = v; wake(); },
    /** The living thing under a point on screen, if any. */
    pick(x: number, y: number) {
      let best = "", reach = 1;
      for (const l of world.living) {
        if (open || l.village !== place || painted(l.at.x, l.at.z) <= 0.55) continue;
        v3.copy(l.at).setY(l.at.y + l.pin * 0.42);
        const px = (H / 2 / Math.tan((camera.fov * Math.PI) / 360)) / v3.distanceTo(camera.position);
        v3.project(camera);
        const d = Math.hypot(((v3.x + 1) / 2) * W - x, ((1 - v3.y) / 2) * H - y) / (px * l.pin * 0.5);
        if (d < reach) { reach = d; best = l.id; }
      }
      return best;
    },
    /** For checks on slow machines: live through some seconds without drawing them. */
    advance(seconds: number) { quiet = true; for (let t = 0; t < seconds; t += 0.05) { time += 0.05; draw(0.05); } quiet = false; draw(0.001); },
    state: () => ({ mode, open: open?.id ?? null, place, z, k, still }),
  };
}
