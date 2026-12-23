// The camera, the red sheet, the hours and the frame loop.
import * as T from "three";
import { fennec as foldFennec } from "../book/fennec";
import { clamp, group, mix, paper, range, smooth } from "../book/paper";
import { redSheet, type Fold } from "../book/sheet";
import type { ComputeWork } from "../src/compute";
import type { Weather } from "../src/weather";
import { along, at, bounds, dry, heading, height, LENGTH, nearestOnRiver, OFF, paintAt, painted, progressAt, START, towns } from "./ground";
import { easel, ink, inked } from "./ink";
import type { Arrival } from "./places";
import { clockAt, flow, NEAR, recall, rinse, wash } from "./roots";
import { seasons, type Season } from "./season";
import { paintAir, paintSky } from "./sky";
import { buildWorld, type Living } from "./towns";

export type Mode = "canoe" | "wings";
export type Pin = { id: string; x: number; y: number; show: boolean };
type Options = { still: boolean; arrivals: Arrival[]; onPins: (pins: Pin[]) => void; onPlace: (town: number) => void; onStay: () => void; onWake: (town: number) => void; onHour: (hour: number, night: boolean) => void };
/** A map: the middle of it, the side it is seen from, how far from straight down, and how much of the valley fits from top to bottom. */
type Chart = { x: number; z: number; turn: number; tilt: number; tall: number };
/** Far enough up for a map to look flat. */
const FAR = 250;
/** Seconds for a whole day and night. */
const DAY = 240;
/** And for one season, when the whole year goes by. */
const SEASON = 40;

const col = (h: number) => new T.Color(h), rgb = (r: number, g: number, b: number) => new T.Color(r, g, b);
const skies = {
  day: { top: col(0xa9c8dc), low: col(0xecefe9), paper: col(0xf4f1e8), pencil: col(0x8791a1), sun: rgb(1.03, 1.01, 0.95), shade: rgb(0.55, 0.64, 0.8), glow: col(0xffe9b8) },
  gold: { top: col(0xb7abc9), low: col(0xf7d6b8), paper: col(0xf6ebdc), pencil: col(0x93889a), sun: rgb(1.06, 0.84, 0.64), shade: rgb(0.7, 0.58, 0.68), glow: col(0xffb27a) },
  night: { top: col(0x2f4370), low: col(0x6478a0), paper: col(0x54668f), pencil: col(0xc3d0e6), sun: rgb(0.34, 0.44, 0.68), shade: rgb(0.13, 0.19, 0.38), glow: col(0x9db4dc) },
};
type Tone = keyof typeof skies.day;

export function openWorld(canvas: HTMLCanvasElement, opts: Options) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "low-power" });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.setClearColor(0x000000, 0);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(38, 1, 0.5, 420), fog = new T.Fog(0xe9edf0, 26, 84), view = { uPx: { value: 1000 } };
  scene.fog = fog;
  const fill = new T.HemisphereLight(0xffffff, 0xb8b8b8, 1), sun = new T.DirectionalLight(0xffffff, 2);
  ink.uKey.value = 0.8;
  sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.radius = 3; sun.shadow.bias = -0.001; sun.shadow.normalBias = 0.06;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 80 });
  scene.add(fill, sun, sun.target);
  const world = buildWorld(scene, opts.arrivals), dome = paintSky(scene), air = paintAir(scene, world.motes, view), picture = easel(renderer);

  /* ---- hours and weather ---- */
  const sky = { cloud: 0.2, rain: 0, snow: 0, fog: 0, wind: 8, storm: 0 };
  let year: Season | null = "summer", month = 1;
  let goal = { ...sky }, flash = 0, seen = false, quiet = false, hour = 11, turning = true, high = false, lift = 0, chart: Chart | null = null, dark = false, told = -1;
  const S = { top: col(0), low: col(0), g: col(0), t: col(0) }, grey = col(0xbfc7ce), greyNight = col(0x4b587a), dir = new T.Vector3();
  function light() {
    const day = range(hour, 5, 7) * (1 - range(hour, 18.6, 20.4)), gold = Math.max(range(hour, 5.2, 6.6) * (1 - range(hour, 7.2, 9)), range(hour, 16.4, 18.2) * (1 - range(hour, 18.9, 20))) * 0.9;
    const blend = (k: Tone, out: T.Color) => out.copy(skies.night[k]).lerp(skies.day[k], day).lerp(skies.gold[k], gold);
    const dull = clamp(sky.cloud * 0.55 + sky.rain * 0.45 + sky.fog * 0.3), g = S.g.copy(greyNight).lerp(grey, day);
    blend("top", S.top).lerp(g, dull * 0.75); blend("low", S.low).lerp(g, dull * 0.35);
    blend("paper", ink.uPaper.value).lerp(g, dull * 0.16); blend("pencil", ink.uPencil.value);
    blend("sun", ink.uSun.value).multiplyScalar(1 - dull * 0.1 + flash * 0.4); blend("shade", ink.uShade.value).lerp(S.t.copy(ink.uSun.value).multiplyScalar(0.8), dull * 0.45);
    ink.uHaze.value.copy(S.low); fog.color.copy(S.low); fog.near = mix(mix(26, 7, sky.fog), 260, lift); fog.far = mix(mix(84, 36, sky.fog), 520, lift);
    ink.uNight.value = 1 - clamp(day + gold * 0.35); ink.uSnow.value = clamp(Math.max(sky.snow * 1.6, ink.uSeason.value.w * 0.42));
    // Low, golden light in autumn; a thin, cool one in winter.
    ink.uSun.value.multiply(S.t.setRGB(1 + 0.03 * ink.uSeason.value.z, 1 - 0.01 * ink.uSeason.value.z, 1 - 0.07 * ink.uSeason.value.z + 0.03 * ink.uSeason.value.w)); ink.uWet.value = sky.rain; ink.uWind.value = 0.45 + sky.wind / 16;
    // One arc for the sun, and the same for the moon twelve hours later.
    const up = hour > 6 && hour < 18.5, a = up ? ((hour - 6) / 12.5) * Math.PI : ((((hour - 18.5) + 24) % 24) / 11.5) * Math.PI;
    dir.set(Math.cos(a) * 0.85, 0.55 + 0.6 * Math.sin(a), 0.42).normalize();
    sun.intensity = 2 * smooth(Math.sin(a) * 13) * (1 - dull * 0.55);
    dome.u.uTop.value.copy(S.top); dome.u.uLow.value.copy(S.low); blend("glow", dome.u.uGlow.value); dome.u.uCloud.value = sky.cloud; dome.u.uDull.value = dull;
    const face = Math.atan2(look.x - eye.x, look.z - eye.z), side = Math.cos(a) * 0.24, el = 0.02 + 0.075 * Math.sin(a);
    dome.u.uDisc.value.set(Math.sin(face - side), el, Math.cos(face - side));
    const n = ink.uNight.value > 0.52; if (n !== dark || Math.abs(hour - told) > 0.2) { dark = n; told = hour; opts.onHour(hour, n); }
  }

  /* ---- the traveller ---- */
  const sheetRoot = group(scene), sheet = redSheet(sheetRoot), friend = foldFennec(scene), pet = inked(new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true, flatShading: true }), "pet");
  const dress = (root: T.Object3D) => root.traverse((o) => { if (o instanceof T.Mesh && o.material === paper) o.material = pet; });
  (sheet.mesh as T.Mesh).material = inked(new T.MeshLambertMaterial({ color: 0xe98a72, side: T.DoubleSide, flatShading: true }), "pet"); dress(friend.root);
  const locals = world.residents.map((q) => { const f = foldFennec(scene); dress(f.root); let long = 0; const legs = q.path.slice(1).map((p, i) => { const l = p.distanceTo(q.path[i]); long += l; return l; }); return { ...q, f, legs, long }; });
  /** Units a second for the boat. */
  const PACE = 24;
  let mode: Mode = "canoe", still = opts.still, time = 0, target = 0, s = START, drift = 0, row = PACE, washing = false, open: Living | null = null, place = -2, stay = -1, stayed = 0, peek = false;
  const fly = { x: 0, z: 0, yaw: Math.PI, v: 0, spin: 0 }, steer = { x: 0, y: 0, on: false }, keys = new Set<string>();
  type Seat = { fold: Fold; at: T.Vector3; turn: number; tilt: number; size: number };
  const boat = (): Seat => { const p = at(s), d = heading(s), rock = 0.03 + ink.uWind.value * 0.014; return { fold: "canoe", at: p.setY(-0.1 + 0.03 * Math.sin(time * 1.4)), turn: Math.atan2(d.x, d.z), tilt: rock * Math.sin(time * 1.1), size: 0.92 }; };
  const wings = (): Seat => ({ fold: "wings", at: new T.Vector3(fly.x, flyY + 0.15 * Math.sin(time * 1.3), fly.z), turn: fly.yaw, tilt: 0.12, size: 0.8 });
  const page = (l: Living): Seat => ({ fold: l.fold, at: l.sheet, turn: towns[l.town].yaw + (l.fold === "wings" || l.fold === "plane" ? 0.3 : 0.1), tilt: l.fold === "flat" ? 0.7 : 0, size: l.size });
  let flyY = 5, seat = boat(), was = boat(), k = 1, key = "canoe";
  const wanted = () => (open ? page(open) : mode === "wings" ? wings() : boat());
  function refold() { const next = open ? open.id : mode; if (next === key) return; key = next; was = { ...seat, at: seat.at.clone() }; k = still ? 1 : 0; }

  /* ---- camera ---- */
  const UP = new T.Vector3(0, 1, 0), eye = new T.Vector3(), look = new T.Vector3(), eyeTo = new T.Vector3(), lookTo = new T.Vector3(), face = new T.Vector3(0, 0, -1), faceTo = new T.Vector3();
  let W = 1, H = 1, side = 0, up = 0;
  const clear = (v: T.Vector3, least: number) => { v.y = Math.max(v.y, height(v.x, v.z) + least); };
  function aim(e: number) {
    const tall = clamp(1.25 - camera.aspect), far = 1 + tall * 0.55;
    if (chart) {
      const { x, z, turn, tilt } = chart, out = Math.sin(tilt) * FAR;
      lookTo.set(x, 0, z); eyeTo.set(x + Math.sin(turn) * out, Math.cos(tilt) * FAR, z + Math.cos(turn) * out);
    } else if (high) {
      // The whole painting, seen from above: across it on a wide screen, along it on a tall one.
      const wide = camera.aspect > 1, half = Math.tan((camera.fov * Math.PI) / 360), z = (bounds.Z0 + bounds.Z1) / 2;
      const d = Math.min(260, Math.max(165, (wide ? 104 : 62) / (half * camera.aspect)));
      lookTo.set(wide ? 6 : 0, 0, wide ? z : z + 8); eyeTo.set(wide ? 6 + d * 0.6 : 0, d * 0.8, wide ? z : z + 8 + d * 0.6);
    } else if (open) {
      const v = towns[open.town], mid = open.at.clone().lerp(open.sheet, 0.45), fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), q = v.side * 2.6;
      lookTo.set(mid.x, mid.y + 1.5, mid.z); eyeTo.set(mid.x + fx * 11 * far - fz * q, mid.y + 4.2 * far, mid.z + fz * 11 * far + fx * q); clear(eyeTo, 2.4);
    } else if (mode === "wings") {
      const fx = Math.sin(fly.yaw), fz = Math.cos(fly.yaw);
      lookTo.set(fly.x + fx * 6, flyY - 1.6, fly.z + fz * 6); eyeTo.set(fly.x - fx * 12 * far, flyY + 4.6 * far, fly.z - fz * 12 * far); clear(eyeTo, 2.6);
    } else {
      // Look along the river, a little across it, and turn to each town.
      let lean = 0, hold = 0, turn = 0.2 * Math.sin(s * 0.055 + 1.2);
      faceTo.copy(heading(s + 3));
      for (const v of towns) { const n = smooth(1 - range(Math.abs(s - v.s), 3, 15)); lean += v.side * n; hold = Math.max(hold, n); if (n > 0) faceTo.lerp(v3.set(-Math.sin(v.yaw), 0, -Math.cos(v.yaw)), n); }
      const start = 1 - range(s, START, START + 10);
      turn = mix(turn, -0.42, start) * (1 - hold) + lean * 0.5;
      faceTo.normalize().applyAxisAngle(UP, -turn);
      face.lerp(faceTo, Math.min(1, e * 0.8)).normalize();
      const p = at(s), rx = -face.z, rz = face.x, back = 12.6 + hold * 3.4, off = lean * (4.4 - tall * 0.6) - start * 2.2;
      lookTo.set(p.x + face.x * 5 + rx * off, 2.5 - start * 0.2, p.z + face.z * 5 + rz * off);
      eyeTo.set(p.x - face.x * back * far + rx * off, (5.6 + hold * 0.7) * far, p.z - face.z * back * far + rz * off); clear(eyeTo, 2.6);
    }
  }
  function frameView() {
    const wide = W >= 900, v = open && towns[open.town];
    const gx = v && wide ? -v.side * W * 0.16 : 0, gy = wide ? (v ? 0 : H * 0.05) : v ? -H * 0.24 : peek ? -H * 0.26 : H * 0.06;
    if (high) { side = up = 0; camera.setViewOffset(W, H, 0, 0, W, H); return; }
    side = still ? gx : side + (gx - side) * 0.06; up = still ? gy : up + (gy - up) * 0.06;
    camera.setViewOffset(W, H, side, up, W, H);
  }
  let ratio = Math.min(devicePixelRatio, 1.6), pinned = false;
  function resize() {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
    renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); picture.size(W, H, ratio);
    camera.aspect = W / H; camera.fov = chart ? (Math.atan(chart.tall / 2 / FAR) * 360) / Math.PI : 38 + clamp(1.25 - camera.aspect) * 17; camera.updateProjectionMatrix();
    view.uPx.value = (H * ratio) / 2 / Math.tan((camera.fov * Math.PI) / 360);
    draw(0);
  }

  const v3 = new T.Vector3(), S3 = new T.Vector3(), ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), -0.3), brush = { x: 0, y: 0, on: false };
  const show = towns.map(() => 0), called = towns.map(() => false);
  function soakIn(dt: number) {
    const now = still, wet = now ? 1 : dt * 0.6;
    const p = mode === "canoe" ? at(s) : v3.set(fly.x, 0, fly.z).clone();
    if (washing) {
      washing = !now && wash(dt); if (now) { rinse(); dry(1); } else dry(dt * 0.8);
      towns.forEach((v, i) => { show[i] = clamp(clockAt(v.s) / 11); ink.uTown.value[i] = show[i]; });
      if (washing) return;
    }
    if (mode === "wings") paintAt(p.x, p.z, 3.2, wet);
    // The roots breathe: they run, then rest.
    flow(p.x, p.z, mode === "canoe" ? s : null, stay, dt * (0.85 + 0.3 * Math.sin(time * 1.15) ** 2), now, high);
    towns.forEach((v, i) => {
      show[i] = clamp(clockAt(v.s) / 11); ink.uTown.value[i] = show[i];
      if (show[i] > 0.22 && !called[i]) { called[i] = true; opts.onWake(i); }
    });
    if (brush.on && !open) {
      ray.setFromCamera(new T.Vector2((brush.x / W) * 2 - 1, 1 - (brush.y / H) * 2), camera);
      if (ray.ray.intersectPlane(plane, v3) && v3.distanceTo(camera.position) < 60) paintAt(v3.x, v3.z, 3, wet * 2.4);
      brush.on = false;
    }
  }
  function flight(dt: number) {
    let ax = 0, go = 0;
    if (keys.has("a") || keys.has("arrowleft")) ax++; if (keys.has("d") || keys.has("arrowright")) ax--;
    if (keys.has("w") || keys.has("arrowup")) go++; if (keys.has("s") || keys.has("arrowdown")) go -= 0.6;
    if (steer.on) { ax -= Math.sign(steer.x) * clamp(Math.abs(steer.x) * 1.6 - 0.12); go += steer.y > 0.55 ? -0.5 : 1; }
    if (ax && !go) go = 0.45;
    const e = 1 - Math.exp(-dt * 2.2);
    fly.v += (go * 8.5 - fly.v) * e; fly.spin += (ax * 1.05 - fly.spin) * e; fly.yaw += fly.spin * dt;
    fly.x = Math.min(bounds.X1 - 12, Math.max(bounds.X0 + 12, fly.x + Math.sin(fly.yaw) * fly.v * dt)); fly.z = Math.min(bounds.Z1 - 12, Math.max(bounds.Z0 + 12, fly.z + Math.cos(fly.yaw) * fly.v * dt));
    flyY += (Math.max(5, height(fly.x, fly.z) + 4) - flyY) * e;
  }
  function draw(dt: number) {
    const now = still || dt === 0, ease = (rate: number) => (now ? 1 : 1 - Math.exp(-dt * rate));
    for (const n of Object.keys(sky) as (keyof typeof sky)[]) sky[n] += (goal[n] - sky[n]) * ease(0.9);
    if (sky.storm > 0.5 && !still) { flash = Math.max(0, flash - dt * 0.9); if (Math.random() < dt * 0.05) flash = 1; } else flash = 0;
    if (turning && !still) hour = (hour + (dt / DAY) * 24) % 24;
    if (!year && !still) month = (month + dt / SEASON) % 4;
    { const u = ink.uSeason.value, i = Math.floor(month), f = year ? 0 : range(month % 1, 0.7, 1), e = ease(1.1); for (let n = 0; n < 4; n++) { const want = n === i ? 1 - f : n === (i + 1) % 4 ? f : 0; u.setComponent(n, u.getComponent(n) + (want - u.getComponent(n)) * e); } }
    ink.uTime.value = time;

    if (!open || mode === "canoe") {
      // The boat rows at one constant pace, however fast the scroll, and fades to a drift at each town.
      // Only a jump of two towns or more gets a faster one, so that it ends within seconds.
      const to = along(target), gap = Math.abs(to - s), town = Math.min(...towns.map((t) => Math.abs(t.s - s)));
      if (gap > 90) row = Math.max(row, gap / 4); else if (gap < 2) row = PACE;
      drift += (Math.sign(to - s) * Math.min(gap * 2.2, row * mix(0.25, 1, range(town, 2, 11))) - drift) * ease(7);
      if (now || (gap < 0.002 && Math.abs(drift) < 0.01)) { s = to; drift = 0; } else s += drift * dt;
    }
    if (mode === "wings" && !open) flight(dt);
    soakIn(dt); world.tick(time, sky.wind, hour);

    const to = wanted(), m = smooth(range(k, 0.08, 0.92));
    let spin = to.turn - was.turn; spin = Math.atan2(Math.sin(spin), Math.cos(spin));
    seat = k >= 1 ? to : { ...to, at: was.at.clone().lerp(to.at, m), turn: was.turn + spin * m, tilt: mix(was.tilt, to.tilt, m), size: mix(was.size, to.size, m) };
    sheetRoot.position.copy(seat.at); if (k < 1) sheetRoot.position.y += Math.sin(Math.PI * m) * 2;
    sheetRoot.rotation.set(seat.fold === "canoe" ? 0 : seat.tilt, seat.turn + (k < 1 && !(mode === "wings" && !open) ? Math.PI * 2 * m : 0), seat.fold === "canoe" ? seat.tilt : mode === "wings" ? -fly.spin * 0.3 : 0, "YXZ");
    sheetRoot.scale.setScalar(seat.size); sheet.pose(was.fold, to.fold, k, time);
    const soaring = mode === "wings" && !open, held = soaring ? smooth(range(k, 0.3, 0.75)) : 0;

    // The fennec rides along, and waits on the jetty while the sheet is away.
    const f = friend.root, b = boat();
    friend.pose(time, 1, 0.12 + 0.1 * Math.sin(time * 0.5), 0.3 * held, time * 2.6, 0.75 * (1 - held));
    f.rotation.set(0, 0, 0, "YXZ");
    if (soaring) {
      // Level in the air, with the crease of the wings along its back.
      f.position.copy(seat.at).y += Math.sin(Math.PI * m) * 2 * (k < 1 ? 1 : 0) - 0.3 * held;
      f.rotation.set(-fly.spin * 0.3 * held, seat.turn - Math.PI / 2, -0.1 * held);
      const back = v3.set(0.02, 0.84, 0).multiplyScalar(0.566).applyEuler(f.rotation).add(f.position);
      sheetRoot.position.lerp(back.sub(S3.set(0, 0, 0.15).applyEuler(sheetRoot.rotation)), held);
    } else if (mode === "wings") f.rotation.y = fly.yaw - Math.PI / 2;
    else if (open || (key === "canoe" && k < 1)) { const v = towns[open?.town ?? Math.max(0, place)], p = v.spot(3.9 - OFF, 1.4); f.position.set(p.x, 0.1, p.z); f.rotation.y = v.yaw + (v.side > 0 ? 0 : Math.PI); }
    else { f.position.copy(b.at).y += 0.02; f.rotation.y = b.turn - Math.PI / 2; }
    f.scale.multiplyScalar(0.56);
    for (const [i, q] of locals.entries()) {
      const up = range(show[q.town], 0.6, 0.95), r = q.f.root;
      if (up < 0.02 || q.path[0].distanceTo(look) > 36) { r.visible = false; continue; }
      // There and back along its path, with a rest at each end.
      let pace = 0, sit = 0.75, turn = towns[q.town].yaw - Math.PI / 2 - towns[q.town].side * -0.6; const p = v3.copy(q.path[0]);
      if (q.long) {
        const full = q.long * 2 + 6, w = (time * 0.75 + i * 3) % full, out = w < q.long + 3, d = Math.min(q.long, out ? w : Math.max(0, full - 3 - w)); let left = d, n = 0;
        while (n < q.legs.length - 1 && left > q.legs[n]) left -= q.legs[n++];
        p.lerpVectors(q.path[n], q.path[n + 1], left / q.legs[n]); const go = q.path[n + 1].clone().sub(q.path[n]).multiplyScalar(out ? 1 : -1);
        pace = d > 0.02 && d < q.long - 0.02 ? 1 : 0; sit = pace ? 0 : 0.7; turn = Math.atan2(-go.z, go.x);
      }
      q.f.pose(time + i * 2, up, 0.1 + 0.12 * Math.sin(time * 0.6 + i), pace, time * 7 + i, sit);
      r.position.copy(p); r.rotation.y = turn; r.scale.multiplyScalar(q.size);
    }

    if (dt > 0 || still) k = Math.min(1, k + dt / 1.5);
    const rise = lift; lift += ((high ? 1 : 0) - lift) * ease(high ? 0.8 : 2); if (Math.abs(lift - (high ? 1 : 0)) < 0.002) lift = high ? 1 : 0;
    if (lift !== rise) { const c = sun.shadow.camera, w = mix(24, 135, lift); Object.assign(c, { left: -w, right: w, top: w, bottom: -w, far: mix(80, 420, lift) }); c.updateProjectionMatrix(); }
    const e = ease(high ? 0.75 : open ? 1.9 : 2.4);
    aim(now ? 9 : e); eye.lerp(eyeTo, e); look.lerp(lookTo, e);
    camera.position.copy(eye); camera.lookAt(look); frameView();
    light();
    sun.target.position.set(look.x, 0, look.z); sun.position.copy(dir).multiplyScalar(mix(38, 190, lift)).add(sun.target.position);
    dome.dome.position.copy(eye); dome.u.uSoak.value = 0.2 + 0.8 * clamp((clockAt(START) / 12) * 0.35 + show.reduce((a, b) => a + b, 0) * 0.5);
    air.set(look, sky.rain, sky.snow, sky.wind, S.t.copy(ink.uPencil.value).lerp(S.low, 0.25), clamp(painted(look.x, look.z) * 2 + clockAt(s) / 6));
    if (!quiet) picture.draw(scene, camera);

    let here = -1;
    towns.forEach((v, i) => { if (mode === "canoe" ? Math.abs(s - v.s) < NEAR : Math.hypot(fly.x - v.centre.x, fly.z - v.centre.z) < 11) here = i; });
    if (here !== place) { place = here; stay = -1; stayed = 0; opts.onPlace(here); }
    // Once the traveller has actually stopped by, the town's card and its paint start together.
    if (here >= 0 && stay < 0 && (still || (stayed += dt) >= 0.45)) { stay = here; opts.onStay(); wake(); }
    opts.onPins(world.living.map((l) => { v3.copy(l.at).setY(l.at.y + l.pin).project(camera); return { id: l.id, x: ((v3.x + 1) / 2) * W, y: ((1 - v3.y) / 2) * H, show: Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1 && !open && !high && l.town === here && v3.z < 1 && show[l.town] > 0.4 }; }));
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
  let last = 0, spent = 0, pending = 0, dirty = true, slow = 0;
  function loop(now: number) {
    requestAnimationFrame(loop);
    const gap = now - last, dt = Math.min(0.06, gap / 1000); last = now;
    if (document.hidden) return;
    spent += dt;
    if (still) { const flying = mode === "wings" && (steer.on || keys.size > 0); if (dirty || flying) { if (flying) flight(dt); dirty = false; measured(0); } spent = 0; return; }
    // A device that struggles gets a slightly smaller canvas, not a slower world.
    slow = gap > 40 && gap < 400 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 45 && ratio > 0.8 && !pinned) { ratio = Math.max(0.8, ratio * 0.8); slow = -60; resize(); }
    // A calm world needs half the frames a moving one does.
    const busy = washing || k < 1 || (high && lift < 1) || mode === "wings" || Math.abs(along(target) - s) > 0.03 || eye.distanceTo(eyeTo) > 0.05;
    if (!busy && spent < 0.031) return;
    time += spent; measured(spent); spent = 0;
  }
  new ResizeObserver(resize).observe(canvas);
  aim(9); eye.copy(eyeTo); look.copy(lookTo); resize();
  requestAnimationFrame((t) => { last = t; loop(t); });

  const wake = () => { dirty = true; };
  return {
    living: world.living, work, weather: sky,
    scroll(p: number) { target = p; wake(); },
    setMode(m: Mode) {
      if (m === mode) return 0;
      if (m === "wings") { const p = at(s), d = heading(s); Object.assign(fly, { x: p.x, z: p.z, yaw: Math.atan2(d.x, d.z), v: 0, spin: 0 }); }
      else { s = Math.min(along(1), Math.max(START, nearestOnRiver(fly.x, fly.z))); target = progressAt(s); drift = 0; }
      mode = m; refold(); wake(); return target;
    },
    open(id: string | null) {
      open = world.living.find((l) => l.id === id) ?? null;
      if (open && mode === "wings") { const v = towns[open.town], p = v.spot(-1, 5); fly.x = p.x; fly.z = p.z; fly.yaw = v.yaw + Math.PI; fly.v = 0; }
      refold(); wake();
    },
    /** Up above the finished painting, or back down. */
    rise(on: boolean) { if (high === on) return; high = on; wake(); },
    /** Come back to a painting left earlier: which towns were awake, and where the canoe was. */
    restore(awake: number[], p: number) { for (const i of awake) { recall(towns[i].s); called[i] = true; } target = p; s = along(p); drift = 0; wake(); },
    peek(on: boolean) { peek = on; wake(); },
    steer(on: boolean, x = 0, y = 0) { steer.on = on; steer.x = x; steer.y = y; wake(); },
    key(name: string, down: boolean) { if (down) keys.add(name); else keys.delete(name); wake(); },
    brush(x: number, y: number) { brush.x = x; brush.y = y; brush.on = true; if (still) wake(); },
    setWeather(w: Weather) {
      const wet = w.kind === "rain" || w.kind === "drizzle" || w.kind === "storm";
      goal = { cloud: w.cloud, rain: wet ? w.precip : 0, snow: w.kind === "snow" ? w.precip : 0, fog: w.kind === "fog" ? 1 : 0, wind: Math.min(45, w.wind), storm: w.kind === "storm" ? 1 : 0 };
      if (!seen) { seen = true; Object.assign(sky, goal); } wake();
    },
    /** Sets the hour; the day then carries on from there, or holds. */
    /** A season to turn to, or null to let the whole year go by. */
    setSeason(to: Season | null) { year = to; if (to) month = seasons.indexOf(to); wake(); },
    setHour(h: number, moves: boolean) { hour = h; turning = moves; wake(); },
    setStill(v: boolean) { still = v; wake(); },
    /** The living thing under a point on screen, if any. */
    pick(x: number, y: number) {
      let best = "", reach = 1;
      for (const l of world.living) {
        if (open || high || l.town !== place || show[l.town] < 0.35) continue;
        v3.copy(l.at).setY(l.at.y + l.pin * 0.42); const px = H / 2 / Math.tan((camera.fov * Math.PI) / 360) / v3.distanceTo(camera.position); v3.project(camera);
        const d = Math.hypot(((v3.x + 1) / 2) * W - x, ((1 - v3.y) / 2) * H - y) / (px * l.pin * 0.5);
        if (d < reach) { reach = d; best = l.id; }
      }
      return best;
    },
    /** For the map of dev/map-pictures.mjs: all of it painted, from almost straight above. Tells where each town is in the picture, in %. */
    chart(c: Chart) {
      chart = c; high = true; lift = 1; resize();
      return towns.map((v) => { v3.copy(v.centre).project(camera); return [(v3.x + 1) * 50, (1 - v3.y) * 50].map(Math.round); });
    },
    /** For the stills of dev/town-pictures.mjs: a clean sheet, then it paints again. */
    /** The paint runs back the way it came. Then the place the visitor is at starts again. */
    wash() { washing = true; called.fill(false); wake(); },
    rinse() { rinse(); show.fill(0); called.fill(false); },
    /** For checks on slow machines: live through some seconds without drawing them. */
    advance(seconds: number) { quiet = pinned = true; for (let t = 0; t < seconds; t += 0.05) { time += 0.05; draw(0.05); } quiet = false; draw(0.001); },
    state: () => ({ mode, season: ink.uSeason.value.toArray().map((n) => +n.toFixed(2)), open: open?.id ?? null, place, s, k, still, hour, ratio, length: LENGTH, awake: show.map((n) => +n.toFixed(2)), calls: picture.load.calls, triangles: picture.load.triangles, painted: painted(look.x, look.z) }),
  };
}
