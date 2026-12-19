import * as T from "three";

// Coordinates shared by the stone bases, camera targets and label anchors.
export const gamePlots = {
  areobot: { x: -3.65, z: 6.7 },
  innovation: { x: -0.58, z: 7.55 },
  mcpfs: { x: 8.67, z: 3.05 },
};

type Paint = "stone" | "light" | "wood" | "dark" | "trim" | "ochre" | "terracotta" |
  "leaf" | "leafDark" | "sandstoneDark" | "iron" | "felt" | "mars" | "lamp" | "glass";
type Rotation = [number, number, number];
interface Masonry {
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: Paint, outline?: boolean): void;
  add(g: T.BufferGeometry, x: number, y: number, z: number, color: Paint, rot?: Rotation, outline?: boolean): void;
}

/** Everything joins the island's static material and pencil-line batches. */
export function buildProjectTerraces({ box, add }: Masonry) {
  const { areobot: mars, innovation: table, mcpfs: panel } = gamePlots;
  const yaw = Math.PI / 4;

  // Two stone landings joined across the front of the canal by a low footbridge.
  box(mars.x, -0.03, mars.z, 3.14, 0.38, 3.14, "stone");
  box(table.x, -0.03, table.z, 3.06, 0.38, 3.16, "stone");
  for (let i = 0; i < 7; i++) {
    const z = 4.4 + i * 0.115;
    box(mars.x, 0.14 + 0.07 * Math.sin(i * Math.PI / 6), z, 1.05, 0.12, 0.12, "wood");
  }
  for (const x of [mars.x - 0.52, mars.x + 0.52]) {
    box(x, 0.48, 4.75, 0.05, 0.055, 0.92, "iron");
    for (const z of [4.32, 5.17]) {
      box(x, 0.32, z, 0.09, 0.55, 0.09, "iron");
      box(x, 0.62, z, 0.115, 0.085, 0.115, "lamp", false);
    }
  }
  for (const [x, z] of [[-4.9, 5.5], [-4.93, 7.84], [-2.4, 5.54], [0.58, 6.33], [-1.76, 8.72]]) {
    box(x, 0.28, z, 0.48, 0.24, 0.48, "trim");
    box(x, 0.55, z, 0.07, 0.48, 0.07, "wood", false);
    add(new T.DodecahedronGeometry(0.31), x, 0.72, z, "leafDark", [0.1, x, 0], false);
    add(new T.IcosahedronGeometry(0.24), x + 0.08, 0.87, z, "leaf", [0, z, 0], false);
  }
  for (const [x, z] of [[-3.72, 7.99], [-2.35, 7.95], [0.65, 8.78], [0.69, 7.4]]) {
    box(x, 0.31, z, 0.1, 0.32, 0.1, "iron");
    box(x, 0.52, z, 0.11, 0.14, 0.11, "lamp", false);
  }

  // Areobot. A faceted globe, a brass meridian and axle on a stepped plinth.
  box(mars.x, 0.24, mars.z, 1.82, 0.16, 1.82, "iron");
  box(mars.x, 0.34, mars.z, 1.71, 0.06, 1.71, "ochre");
  box(mars.x, 0.48, mars.z, 1.56, 0.23, 1.56, "iron");
  add(new T.CylinderGeometry(0.21, 0.42, 0.31, 12), mars.x, 0.745, mars.z, "ochre");
  const globe = new T.IcosahedronGeometry(0.96, 2);
  globe.computeVertexNormals();
  add(globe, mars.x, 1.94, mars.z, "mars");
  const meridian = new T.TorusGeometry(1.115, 0.046, 7, 44, Math.PI)
    .rotateZ(-Math.PI / 2).rotateZ(-0.49).rotateY(yaw);
  add(meridian, mars.x, 1.94, mars.z, "ochre");
  add(new T.CylinderGeometry(0.054, 0.054, 2.49, 10).rotateZ(-0.49).rotateY(yaw),
    mars.x, 1.94, mars.z, "ochre");
  add(new T.TorusGeometry(1.01, 0.024, 6, 40).rotateX(Math.PI / 2).rotateZ(-0.49).rotateY(yaw),
    mars.x, 1.94, mars.z, "ochre", undefined, false);

  // Innovation. Mount the marks in each card's local frame so they stay
  // attached when the fan tilts toward the reader.
  for (const dx of [-0.69, 0.69]) for (const dz of [-0.69, 0.69]) {
    box(table.x + dx, 0.44, table.z + dz, 0.155, 0.56, 0.155, "iron");
    box(table.x + dx, 0.26, table.z + dz, 0.165, 0.09, 0.165, "ochre", false);
  }
  for (const [r, h, y, color] of [[1.27, 0.17, 0.76, "iron"], [1.32, 0.06, 0.86, "ochre"], [1.23, 0.045, 0.9, "felt"]] as const) {
    add(new T.CylinderGeometry(r, r, h, 8), table.x, y, table.z, color, [0, Math.PI / 8, 0]);
  }
  for (const i of [-1, 0, 1]) {
    const card = (g: T.BufferGeometry, color: Paint, face = false) => {
      g.rotateZ(-i * 0.32).translate(0.59 * i, i ? 0.57 : 0.7, i ? -0.1 : 0)
        .rotateX(-0.28).rotateY(yaw);
      add(g, table.x, 0.93, table.z, color, undefined, !face);
    };
    const outline = new T.Shape();
    outline.moveTo(-0.27, -0.55).lineTo(0.27, -0.55).quadraticCurveTo(0.34, -0.55, 0.34, -0.48)
      .lineTo(0.34, 0.48).quadraticCurveTo(0.34, 0.55, 0.27, 0.55)
      .lineTo(-0.27, 0.55).quadraticCurveTo(-0.34, 0.55, -0.34, 0.48)
      .lineTo(-0.34, -0.48).quadraticCurveTo(-0.34, -0.55, -0.27, -0.55);
    card(new T.ExtrudeGeometry(outline, { depth: 0.052, bevelEnabled: false, curveSegments: 3 }), "light");
    const symbol = i < 0 ? new T.CircleGeometry(0.178, 16) :
      i === 0 ? new T.CircleGeometry(0.225, 3).rotateZ(Math.PI / 2) : new T.PlaneGeometry(0.28, 0.28).rotateZ(yaw);
    card(symbol.translate(0, 0.12, 0.055), i < 0 ? "mars" : i ? "felt" : "sandstoneDark", true);
    card(new T.PlaneGeometry(0.31, 0.028).translate(0, -0.17, 0.055), "wood", true);
  }

  // mcpfs. Three short patch leads loop between individual sockets.
  box(panel.x, -0.03, panel.z, 1.78, 0.38, 2.44, "stone");
  const part = (g: T.BufferGeometry, color: Paint, outline = true) =>
    add(g, panel.x, 0.16, panel.z, color, [0, yaw * 1.52, 0], outline);
  part(new T.BoxGeometry(1.5, 0.18, 0.8).translate(0, 0.09, 0), "trim");
  part(new T.BoxGeometry(1.34, 1.81, 0.37).translate(0, 1.08, 0), "iron");
  part(new T.BoxGeometry(1.18, 0.55, 0.08).translate(0, 1.56, 0.19), "dark");
  for (let i = 0; i < 5; i++) {
    part(new T.CircleGeometry(0.056, 10).translate((i - 2) * 0.21, 1.65, 0.235), i === 4 ? "glass" : "lamp", false);
  }
  for (const x of [-0.4, 0, 0.4]) {
    for (const y of [0.47, 1.09]) {
      part(new T.CylinderGeometry(0.091, 0.091, 0.11, 10).rotateX(Math.PI / 2).translate(x, y, 0.24), "ochre");
    }
    const lead = new T.CubicBezierCurve3(
      new T.Vector3(x, 1.09, 0.29), new T.Vector3(x + 0.11, 1.16, 0.96),
      new T.Vector3(x + 0.14, -0.03, 0.82), new T.Vector3(x, 0.47, 0.29),
    );
    part(new T.TubeGeometry(lead, 14, 0.036, 6), x ? "terracotta" : "ochre", false);
  }
}
