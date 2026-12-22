// The book itself: a cover on a spine, one travelling leaf, five pop-up
// spreads and the red sheet that refolds between them.
import * as T from "three";
import { fennec as foldFennec } from "./fennec";
import { clamp, group, mix, range, random, smooth } from "./paper";
import { board, endpaper, PAGE_D, PAGE_W, print, spreads } from "./scenes";
import { redSheet, type Fold } from "./sheet";

const TURN = 2.3; // seconds for one page
const COVER = { at: [2.6, 0.12, 0.42], turn: 0.18, size: 0.92, tilt: 0 };

export function openBook(canvas: HTMLCanvasElement, opts: { still: boolean }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 0.1, 80);

  scene.add(new T.HemisphereLight(0xb9ceff, 0x23305e, 1.55));
  const moon = new T.DirectionalLight(0xe4edff, 2.7);
  moon.position.set(-5, 9, 5.5);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.radius = 5;
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.03;
  Object.assign(moon.shadow.camera, { left: -7, right: 7, top: 7, bottom: -6, near: 1, far: 22 });
  scene.add(moon);
  const lamp = new T.PointLight(0xffab52, 0, 7, 1.6);
  scene.add(lamp);

  // Stars behind the book, and a disc of moon.
  const r = random(17), dots = new Float32Array(210 * 3);
  for (let i = 0; i < 210; i++) dots.set([(r() - 0.5) * 46, r() * 22 - 6, -14 - r() * 6], i * 3);
  const stars = new T.Points(
    new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(dots, 3)),
    new T.PointsMaterial({ color: 0xcfe0ff, size: 0.055, transparent: true, opacity: 0.8 }),
  );
  scene.add(stars);

  const book = group(scene);
  const cloth = new T.MeshStandardMaterial({ color: 0x263a66, roughness: 0.85 });
  const edge = new T.MeshStandardMaterial({ color: 0xbfd0ee, roughness: 1 });
  const slab = (w: number, h: number, d: number, m: T.Material | T.Material[]) => {
    const o = new T.Mesh(new T.BoxGeometry(w, h, d), m);
    o.castShadow = o.receiveShadow = true;
    return o;
  };
  const page = (map: T.Texture) => new T.MeshStandardMaterial({ map, roughness: 0.95 });

  const prints = spreads.map((s, n) => { book.add(s.root); return print(s, n); });
  const ends = endpaper();
  // Right half: back board, then the block of pages.
  const back = slab(PAGE_W + 0.22, 0.09, PAGE_D + 0.3, cloth);
  back.position.set(PAGE_W / 2 + 0.05, -0.36, 0);
  const blockR = slab(PAGE_W, 0.3, PAGE_D, edge), blockL = slab(PAGE_W, 0.3, PAGE_D, edge);
  const topR = page(prints[0].right), topL = page(ends);
  const flat = new T.PlaneGeometry(PAGE_W, PAGE_D).rotateX(-Math.PI / 2);
  const right = new T.Mesh(flat, topR), left = new T.Mesh(flat, topL);
  right.position.set(PAGE_W / 2, 0.004, 0);
  left.position.set(-PAGE_W / 2, 0.004, 0);
  right.receiveShadow = left.receiveShadow = true;
  // The left pages ride the cover while it opens.
  const lefts = group(book);
  lefts.add(blockL, left);
  book.add(back, blockR, right);
  // The front board swings on the spine, carrying the title.
  const hinge = group(book, 0, -0.1, 0);
  const front = slab(PAGE_W + 0.22, 0.09, PAGE_D + 0.3, [cloth, cloth, page(board()), page(ends), cloth, cloth]);
  front.position.set(PAGE_W / 2 + 0.05, 0.16, 0);
  hinge.add(front);
  const spine = slab(0.3, 0.09, PAGE_D + 0.3, cloth);
  spine.position.set(0, -0.36, 0);
  book.add(spine);

  // The travelling leaf: two one-sided skins over the same bent geometry.
  const COLS = 26;
  const leafG = new T.PlaneGeometry(PAGE_W, PAGE_D, COLS, 1).rotateX(-Math.PI / 2);
  const leafB = leafG.clone();
  const uvB = leafB.getAttribute("uv") as T.BufferAttribute;
  for (let i = 0; i < uvB.count; i++) uvB.setX(i, 1 - uvB.getX(i));
  const faceA = page(prints[0].right), faceB = page(prints[0].left);
  faceB.side = T.BackSide;
  const leaf = group(book);
  for (const [g, m] of [[leafG, faceA], [leafB, faceB]] as const) {
    const o = new T.Mesh(g, m);
    o.castShadow = o.receiveShadow = true;
    leaf.add(o);
  }
  function bend(k: number) {
    const th = Math.PI * smooth(k), curl = Math.sin(th) * 0.95;
    const xs: number[] = [0], ys: number[] = [0];
    for (let i = 1; i <= COLS; i++) {
      const a = th - curl * (1 - i / COLS) * 0.2 - curl * (i / COLS) * 0.62;
      xs.push(xs[i - 1] + (Math.cos(a) * PAGE_W) / COLS);
      ys.push(ys[i - 1] + (Math.sin(a) * PAGE_W) / COLS);
    }
    for (const g of [leafG, leafB]) {
      const p = g.getAttribute("position") as T.BufferAttribute;
      for (let i = 0; i < p.count; i++) { const c = i % (COLS + 1); p.setX(i, xs[c]); p.setY(i, Math.max(0.01, ys[c] + 0.012)); }
      p.needsUpdate = true;
      g.computeVertexNormals();
    }
  }

  const sheetRoot = group(book), sheet = redSheet(sheetRoot);
  const friend = foldFennec(book);

  // -1 is the closed cover; 0.. are the spreads.
  let at = -1, from = -1, k = 1, queued: number | null = null, time = 0;
  const spot = (i: number) => (i < 0 ? COVER : { tilt: 0, ...spreads[i].sheet });
  const foldOf = (i: number): Fold => (i < 0 ? "flat" : spreads[i].fold);

  function pose() {
    const t = k >= 1 ? 1 : k, still = k >= 1;
    const cover = from < 0 || at < 0;
    const forward = at > from;
    // Fold away, turn, stand up.
    const down = 1 - range(t, 0, 0.32), up = range(t, 0.56, 1), turn = clamp((t - 0.2) / 0.5);
    spreads.forEach((s, i) => s.lift(i === at ? (still ? 1 : up) : i === from && !still ? down : 0));

    const open = at < 0 ? (still ? 0 : 1 - turn) : from < 0 && !still ? turn : 1;
    hinge.rotation.z = Math.PI * smooth(open);
    hinge.position.y = mix(0, -0.2, smooth(open));
    book.position.x = mix(-PAGE_W / 2, 0, smooth(open));
    lefts.visible = open > 0.02;
    lefts.rotation.z = -Math.PI * (1 - smooth(open));

    const lo = Math.max(0, still ? at : Math.min(at, from)), hi = Math.max(0, still ? at : Math.max(at, from));
    const flying = !still && !cover;
    leaf.visible = flying;
    topL.map = prints[flying ? lo : Math.max(0, at)].left;
    topR.map = prints[flying ? hi : Math.max(0, at < 0 ? from : at)].right;
    if (flying) {
      faceA.map = prints[lo].right;
      faceB.map = prints[hi].left;
      bend(forward ? turn : 1 - turn);
    }
    const read = clamp((Math.max(at, 0) + 0.5) / spreads.length);
    blockL.scale.y = Math.max(0.02, (0.25 + read * 0.7) * smooth(open)); blockR.scale.y = 1.05 - read * 0.6;
    blockL.position.set(-PAGE_W / 2, -0.15 * blockL.scale.y, 0);
    blockR.position.set(PAGE_W / 2, -0.15 * blockR.scale.y, 0);

    const a = spot(from), b = spot(at), m = smooth(range(t, 0.12, 0.88)), hop = Math.sin(Math.PI * m) * 2.3;
    const size = mix(a.size, b.size, m);
    sheetRoot.position.set(mix(a.at[0], b.at[0], m), mix(a.at[1], b.at[1], m) + hop, mix(a.at[2], b.at[2], m));
    sheetRoot.rotation.set(mix(a.tilt ?? 0, b.tilt ?? 0, m), mix(a.turn, b.turn, m) + (still ? 0 : (forward ? 1 : -1) * Math.PI * 2 * m), 0);
    if (still && b.at[1] > 1) sheetRoot.position.y += 0.12 * Math.sin(time * 1.3);
    sheetRoot.scale.setScalar(size);
    sheet.pose(foldOf(from), foldOf(at), t, time);

    const f = spreads[Math.max(0, !still && t < 0.4 && from >= 0 ? from : at)].fennec;
    friend.root.position.set(f.at[0], 0.02, f.at[2]);
    const alive = at < 0 && still ? 0 : still ? 1 : from >= 0 && t < 0.4 ? down : at >= 0 ? up : 0;
    friend.pose(time, alive, 0.1 + 0.1 * Math.sin(time * 0.5), 0, 0, 0.3);
    friend.root.rotation.y = f.turn;
    friend.root.scale.multiplyScalar(0.86);

    const l = spreads[Math.max(0, at)].lamp;
    lamp.position.set(...l);
    lamp.intensity = at < 0 ? 0 : 11 * (still ? 1 : up) * (1 + 0.04 * Math.sin(time * 7) * Math.sin(time * 3.1));
  }

  let sway = 0, nod = 0, aimX = 0, aimY = 0, wide = true;
  function frame() {
    const o = at < 0 ? 1 - (k >= 1 ? 1 : range(k, 0.1, 0.9)) : from < 0 && k < 1 ? range(k, 0.1, 0.9) : 1;
    const dist = (wide ? mix(17.5, Math.max(21.4, 34.5 / camera.aspect), o) : mix(Math.max(16, 15 / camera.aspect), Math.max(19, 23.5 / camera.aspect), o));
    const el = mix(0.93, 0.6, o) + nod * 0.12, az = mix(-0.2, 0, o) + sway * 0.22;
    camera.position.set(Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
    camera.lookAt(0, mix(0, 0.85, o), 0);
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    wide = w >= 900 && h >= 480;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // The words keep the left of a wide window; the book takes the rest.
    if (wide) camera.setViewOffset(w, h, -w * 0.178, 0, w, h); else camera.clearViewOffset();
    camera.fov = wide ? clamp((1.62 * h) / w) * 10 + 23 : 30;
    camera.updateProjectionMatrix();
    draw();
  }
  function draw() { pose(); frame(); renderer.render(scene, camera); }

  let last = 0, spent = 0, still = opts.still;
  function loop(now: number) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (document.hidden || (still && k >= 1)) return;
    // Ambient life needs half the frames a page turn does.
    spent += dt;
    if (k >= 1 && spent < 0.031) return;
    const step = spent; spent = 0;
    time += step;
    if (k < 1) {
      k = Math.min(1, k + step / TURN);
      if (k >= 1) { from = at; if (queued !== null && queued !== at) { const q = queued; queued = null; go(q); } }
    }
    sway += (aimX - sway) * 0.06; nod += (aimY - nod) * 0.06;
    draw();
  }
  function go(to: number) {
    if (k < 1) { queued = to; return; }
    if (to === at) return;
    from = at; at = to; queued = null;
    if (still) { from = at; k = 1; draw(); } else k = 0;
  }
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { aimX = (e.clientX / innerWidth) * 2 - 1; aimY = (e.clientY / innerHeight) * 2 - 1; } });
  new ResizeObserver(resize).observe(canvas);
  resize();
  requestAnimationFrame((t) => { last = t; loop(t); });
  return {
    go,
    setStill(v: boolean) { still = v; if (v && k < 1) { k = 1; from = at; if (queued !== null) at = from = queued; queued = null; } draw(); },
    /** Test hook: freeze any moment of a page turn. */
    at(a: number, b: number, t: number) { still = true; from = a; at = b; k = t; time = 0.9; draw(); },
  };
}
