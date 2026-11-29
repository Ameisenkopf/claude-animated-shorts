// Scenery of "The Fossil Feud": painted textures, the badlands (terrain with two quarries, banded mesas, hoodoos,
// rocks, sagebrush, two camps, the bone wagon, the plunger) and the museum hall (tiled floor, panelled walls,
// coffered ceiling, columns, plinths, the fossil table, the puzzle table, the archive cabinet with its drawer), plus a
// procedural skeleton builder for the mounted fossils. Everything is two-tone Lambert so the ink pass outlines it.
import * as THREE from "three";
import { Batch, boxGeo, V, lam } from "./build";
import { mergeVertices as mergeV } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, rng, jit } from "./paint";
import { twoTone } from "./shade";
import { PIT_A, PIT_B, PIT_HW, PIT_HD, PIT_DEPTH, HX, HALL_W, HALL_L, HALL_H, ELASMO, BRONTO, DRAWER, TABLE, PUZZLE, SCALE_AT, ROAD_Z, PLUNGER, SPY_ROCK, V3 } from "./story";

const TAU = Math.PI * 2;
const U = (r: () => number, a: number, b: number) => a + (b - a) * r();

// ---------------- textures ----------------
const blot = (g: CanvasRenderingContext2D, x: number, y: number, rad: number, rgb: string, a: number) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, rad);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(x - rad, y - rad, 2 * rad, 2 * rad);
};
/** dry badlands ground: warm ochre with paler and redder blotches, pebbles, hairline cracks */
export const sandHD = () => ctex("sandHD", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#dcb27c"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 26; i++) for (const [dx, dy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) {
    const x = (i * 397) % S + dx, y = (i * 211) % S + dy;
    blot(g, x + U(r, -40, 40), y + U(r, -40, 40), U(r, 120, 300), i % 3 ? "236,206,160" : "196,140,96", 0.35);
  }
  for (let i = 0; i < 900; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rr = U(r, 1.5, 4.5);
    g.fillStyle = jit(r, i % 4 ? "#b88a5a" : "#f2dcb4", 0.15); g.beginPath(); g.ellipse(x, y, rr, rr * 0.7, U(r, 0, 3), 0, TAU); g.fill();
  }
  g.strokeStyle = "rgba(120,80,50,0.35)"; g.lineWidth = 1.6;
  for (let i = 0; i < 40; i++) {
    let x = U(r, 0, S), y = U(r, 0, S); g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += U(r, -30, 30); y += U(r, -30, 30); g.lineTo(x, y); }
    g.stroke();
  }
});
const STRATA = ["#efd6a8", "#e2a868", "#c9734a", "#e8c094", "#b5603f", "#f1dcb8", "#a87a86", "#dca06a"];
/** banded sediment for mesas and quarry walls: wavy horizontal layers, v = 0..1 over 32 m */
export const strataHD = () => ctex("strataHD", 512, 1024, (g, r) => {
  let y = 0, i = 0;
  while (y < 1024) {
    const h = U(r, 30, 110), c = STRATA[i++ % STRATA.length];
    g.fillStyle = c; g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + 4 * Math.sin(x * 0.0245 + i));
    for (let x = 512; x >= 0; x -= 32) g.lineTo(x, y + h + 4 * Math.sin(x * 0.0245 + i + 1));
    g.closePath(); g.fill();
    g.strokeStyle = "rgba(90,50,40,0.35)"; g.lineWidth = 2; g.beginPath();
    for (let x = 0; x <= 512; x += 32) g[x ? "lineTo" : "moveTo"](x, y + h + 4 * Math.sin(x * 0.0245 + i + 1));
    g.stroke();
    y += h;
  }
  for (let k = 0; k < 220; k++) { g.fillStyle = "rgba(255,240,215,0.25)"; g.fillRect(U(r, 0, 512), U(r, 0, 1024), U(r, 2, 10), 2); }
});
/** marble checker floor: cream and sage tiles, 1 m, thin grout */
export const tilesHD = () => ctex("tilesHD", 1024, 1024, (g, r) => {
  const n = 4, s = 1024 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    g.fillStyle = jit(r, (i + j) % 2 ? "#e9dfc8" : "#9fb39a", 0.05); g.fillRect(i * s, j * s, s, s);
    for (let k = 0; k < 6; k++) { g.strokeStyle = "rgba(255,255,255,0.18)"; g.lineWidth = 2; g.beginPath(); g.moveTo(i * s + U(r, 0, s), j * s); g.quadraticCurveTo(i * s + U(r, 0, s), j * s + s / 2, i * s + U(r, 0, s), j * s + s); g.stroke(); }
  }
  g.strokeStyle = "#6f6458"; g.lineWidth = 4;
  for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 1024); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(1024, i * s); g.stroke(); }
});
/** hall wall, one 8 m bay x 11 m: wood wainscot, cream plaster, pilasters, a tall arched window with pale sky glass */
export const hallWallHD = () => ctex("hallWallHD", 768, 1056, (g, r) => {
  const W = 768, H = 1056, px = 96; // 96 px per metre
  g.fillStyle = "#efe3c6"; g.fillRect(0, 0, W, H);
  blot(g, 380, 300, 520, "255,248,230", 0.4);
  // pilasters at the bay edges
  for (const x of [0, W - 64]) { g.fillStyle = "#e3d3b0"; g.fillRect(x, 0, 64, H); g.fillStyle = "rgba(120,90,60,0.25)"; g.fillRect(x + (x ? 0 : 58), 0, 6, H); }
  // arched window
  const wx = 224, ww = 320, wy = 230, wh = 560;
  g.fillStyle = "#d9c7a0"; g.beginPath(); g.moveTo(wx - 22, wy + wh + 22); g.lineTo(wx - 22, wy + ww / 2); g.arc(wx + ww / 2, wy + ww / 2, ww / 2 + 22, Math.PI, 0); g.lineTo(wx + ww + 22, wy + wh + 22); g.closePath(); g.fill();
  const gl = g.createLinearGradient(0, wy, 0, wy + wh); gl.addColorStop(0, "#cfe3f5"); gl.addColorStop(1, "#9fc0e0");
  g.fillStyle = gl; g.beginPath(); g.moveTo(wx, wy + wh); g.lineTo(wx, wy + ww / 2); g.arc(wx + ww / 2, wy + ww / 2, ww / 2, Math.PI, 0); g.lineTo(wx + ww, wy + wh); g.closePath(); g.fill();
  g.strokeStyle = "#f6efe0"; g.lineWidth = 10;
  g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.stroke();
  for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(wx, wy + ww / 2 + (k * (wh - ww / 2)) / 4); g.lineTo(wx + ww, wy + ww / 2 + (k * (wh - ww / 2)) / 4); g.stroke(); }
  g.strokeStyle = "rgba(255,255,255,0.6)"; g.lineWidth = 6;
  for (const d of [0, 40]) { g.beginPath(); g.moveTo(wx + 40 + d, wy + wh - 60); g.lineTo(wx + 110 + d, wy + wh - 200); g.stroke(); }
  g.strokeStyle = "#3a2c2a"; g.lineWidth = 3; g.beginPath(); g.moveTo(wx, wy + wh); g.lineTo(wx, wy + ww / 2); g.arc(wx + ww / 2, wy + ww / 2, ww / 2, Math.PI, 0); g.lineTo(wx + ww, wy + wh); g.closePath(); g.stroke();
  // cornice band near the top
  g.fillStyle = "#d8c49c"; g.fillRect(0, 40, W, 34); g.fillStyle = "rgba(90,60,40,0.3)"; g.fillRect(0, 72, W, 4);
  // wainscot (1.2 m) with panels
  const wy0 = H - 1.2 * px;
  g.fillStyle = "#7a4b2e"; g.fillRect(0, wy0, W, H - wy0);
  g.fillStyle = "#5e3822"; g.fillRect(0, wy0, W, 10);
  for (let x = 40; x < W - 60; x += 172) { g.strokeStyle = "#5e3822"; g.lineWidth = 5; g.strokeRect(x, wy0 + 26, 140, H - wy0 - 52); }
});
export const ceilingHD = () => ctex("ceilingHD", 512, 512, (g) => {
  g.fillStyle = "#e6d8ba"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const x = i * 256, y = j * 256;
    g.fillStyle = "#d5c39e"; g.fillRect(x + 22, y + 22, 212, 212);
    g.fillStyle = "#eadfc6"; g.fillRect(x + 44, y + 44, 168, 168);
    g.strokeStyle = "rgba(90,60,40,0.35)"; g.lineWidth = 3; g.strokeRect(x + 22, y + 22, 212, 212);
  }
});
export const canvasHD = () => ctex("canvasHD", 512, 512, (g, r) => {
  g.fillStyle = "#efe6d2"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9; i++) blot(g, U(r, 0, 512), U(r, 0, 512), U(r, 80, 200), "214,196,160", 0.35);
  g.strokeStyle = "rgba(120,96,70,0.45)"; g.lineWidth = 3;
  for (const x of [128, 256, 384]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
});
/** cabinet front: 4 x 6 drawers with brass pulls and card holders (no writing) */
export const drawersHD = () => ctex("drawersHD", 512, 768, (g) => {
  g.fillStyle = "#6a3f26"; g.fillRect(0, 0, 512, 768);
  const cw = 512 / 4, ch = 768 / 6;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) {
    const x = i * cw, y = j * ch;
    g.fillStyle = "#8a5634"; g.fillRect(x + 8, y + 8, cw - 16, ch - 16);
    g.strokeStyle = "#3e2414"; g.lineWidth = 4; g.strokeRect(x + 8, y + 8, cw - 16, ch - 16);
    g.fillStyle = "#e8d9b0"; g.fillRect(x + cw / 2 - 22, y + 26, 44, 22); g.strokeStyle = "#c9a24a"; g.lineWidth = 3; g.strokeRect(x + cw / 2 - 22, y + 26, 44, 22);
    g.fillStyle = "#d9b04a"; g.beginPath(); g.ellipse(x + cw / 2, y + 82, 20, 8, 0, 0, TAU); g.fill(); g.strokeStyle = "#5a3a1a"; g.lineWidth = 2; g.stroke();
  }
});
const woodHD = () => ctex("woodHD", 512, 512, (g, r) => {
  g.fillStyle = "#8a5634"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${i % 2 ? "70,40,22" : "170,110,70"},0.3)`; g.lineWidth = U(r, 1, 3); const y = U(r, 0, 512); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + U(r, -8, 8), 340, y + U(r, -8, 8), 512, y); g.stroke(); }
});

// ---------------- materials ----------------
const selfMats = new Map<string, THREE.MeshBasicMaterial>();
const selfLit = (key: string, map: THREE.Texture, k: number) => {
  let m = selfMats.get(key);
  if (!m) { m = new THREE.MeshBasicMaterial({ map, color: new THREE.Color(k, k * 0.97, k * 0.93), side: THREE.DoubleSide }); selfMats.set(key, m); }
  return m;
};
const M = {
  sand: () => lam("sandM", () => ({ map: sandHD() })),
  strata: () => lam("strataM", () => ({ map: strataHD() })),
  tiles: () => lam("tilesM", () => ({ map: tilesHD() })),
  // walls + ceiling are self-lit: the room reads as evenly lit by its windows whatever the sun does
  wall: () => selfLit("hallWallM", hallWallHD(), 0.95),
  ceiling: () => selfLit("ceilingM", ceilingHD(), 0.85),
  canvas: () => lam("canvasM", () => ({ map: canvasHD(), side: THREE.DoubleSide })),
  wood: () => lam("woodM", () => ({ map: woodHD() })),
  drawers: () => lam("drawersM", () => ({ map: drawersHD() })),
  stone: () => lam("stoneM", () => ({ color: "#d9c2a0" })),
  marble: () => lam("marbleM", () => ({ color: "#efe7d6" })),
  rock: () => lam("rockM", () => ({ color: "#c98e62" })),
  rock2: () => lam("rock2M", () => ({ color: "#d9b088" })),
  sage: () => lam("sageM", () => ({ color: "#97a57a" })),
  sage2: () => lam("sage2M", () => ({ color: "#7c8f66" })),
  bone: () => lam("boneM", () => ({ color: "#f2e5c4" })),
  boneOld: () => lam("boneOldM", () => ({ color: "#d9c08f" })),
  iron: () => twoTone(new THREE.MeshPhongMaterial({ color: "#3d414c", specular: "#777777", shininess: 50 }), 0.15),
  brass: () => twoTone(new THREE.MeshPhongMaterial({ color: "#c9a24a", specular: "#fff0b0", shininess: 60 }), 0.15),
  red: () => lam("redM", () => ({ color: "#b5452f", side: THREE.DoubleSide })),
  green: () => lam("greenM", () => ({ color: "#3f7a5a", side: THREE.DoubleSide })),
  velvet: () => lam("velvetM", () => ({ color: "#8a2f36" })),
  felt: () => lam("feltM", () => ({ color: "#4f6a4a" })),
};
const ironM = M.iron(), brassM = M.brass();

// ---------------- geometry helpers ----------------
const mat4 = (p: THREE.Vector3, q = new THREE.Quaternion(), s = V(1, 1, 1)) => new THREE.Matrix4().compose(p, q, s);
const along = (a: THREE.Vector3, b: THREE.Vector3) => new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
/** cylinder (with optional end knobs: a cartoon bone) between two points */
const rod = (b: Batch, a: THREE.Vector3, c: THREE.Vector3, r: number, mat: THREE.Material, knobs = 0, seg = 8) => {
  const g = new THREE.CylinderGeometry(r, r, a.distanceTo(c), seg);
  b.add(g, mat, mat4(a.clone().add(c).multiplyScalar(0.5), along(a, c)));
  if (knobs) for (const e of [a, c]) b.add(new THREE.SphereGeometry(r * knobs, 10, 8), mat, mat4(e));
};
const sphere = (b: Batch, p: THREE.Vector3, s: THREE.Vector3, mat: THREE.Material, q = new THREE.Quaternion(), seg = 14) =>
  b.add(new THREE.SphereGeometry(1, seg, Math.max(6, seg - 4)), mat, mat4(p, q, s));
const boxAt = (b: Batch, c: THREE.Vector3, s: THREE.Vector3, mat: THREE.Material, yaw = 0) =>
  b.add(new THREE.BoxGeometry(s.x, s.y, s.z), mat, mat4(c, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), V(1, 1, 1)));

// ---------------- skeletons ----------------
export type SkullKind = "elasmo" | "camara" | "apato" | "raptor" | "horned";
export type Limb = { u: number; len: number; kind: "leg" | "arm" | "paddle"; spread?: number };
export type SkelSpec = {
  spine: V3[];           // control points, from the neck/front end (u = 0) to the tail end (u = 1)
  n: number;             // vertebrae
  r: (u: number) => number; // centrum radius along the spine
  ribs: [number, number]; ribLen: (u: number) => number;
  limbs: Limb[];
  skull?: { kind: SkullKind; at: 0 | 1; size: number };
  rods?: number[];       // u values where an iron mount rod goes down to the plinth top
  base: number;          // plinth top height
  mat?: THREE.Material;
};
const skullGeo = (b: Batch, kind: SkullKind, at: THREE.Vector3, fwd: THREE.Vector3, size: number, mat: THREE.Material) => {
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), fwd.clone().setY(fwd.y * 0.5).normalize());
  const P = (x: number, y: number, z: number) => at.clone().add(V(x, y, z).multiplyScalar(size).applyQuaternion(q));
  const S = (x: number, y: number, z: number) => V(x, y, z).multiplyScalar(size);
  const dark = lam("socketM", () => ({ color: "#3a2c2a" }));
  if (kind === "elasmo") {
    sphere(b, P(0, 0, 0.2), S(0.32, 0.22, 0.55), mat, q);
    boxAt(b, P(0, -0.12, 0.5), S(0.34, 0.08, 0.7), mat);
    for (const s of [-1, 1]) sphere(b, P(s * 0.2, 0.08, 0.1), S(0.09, 0.09, 0.09), dark, q, 8);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) rod(b, P(s * 0.12, -0.05, 0.35 + i * 0.13), P(s * 0.14, -0.22, 0.4 + i * 0.13), 0.018 * size, mat, 0, 5);
  } else if (kind === "camara") {
    // short, tall, boxy: the wrong head (a Camarasaurus-type skull)
    sphere(b, P(0, 0.1, 0), S(0.42, 0.42, 0.5), mat, q);
    sphere(b, P(0, -0.05, 0.42), S(0.36, 0.34, 0.36), mat, q);
    boxAt(b, P(0, -0.32, 0.3), S(0.6, 0.14, 0.8), mat);
    for (const s of [-1, 1]) { sphere(b, P(s * 0.33, 0.18, 0.12), S(0.12, 0.13, 0.12), dark, q, 8); sphere(b, P(s * 0.2, 0.28, 0.5), S(0.07, 0.1, 0.07), dark, q, 8); }
  } else if (kind === "apato") {
    // long, low, horse-like: the right head
    sphere(b, P(0, 0.05, 0), S(0.3, 0.3, 0.36), mat, q);
    sphere(b, P(0, -0.04, 0.55), S(0.22, 0.17, 0.55), mat, q);
    boxAt(b, P(0, -0.2, 0.5), S(0.36, 0.07, 0.8), mat);
    for (const s of [-1, 1]) sphere(b, P(s * 0.23, 0.12, 0.08), S(0.08, 0.09, 0.08), dark, q, 8);
  } else if (kind === "raptor") {
    sphere(b, P(0, 0, 0.2), S(0.22, 0.25, 0.45), mat, q);
    boxAt(b, P(0, -0.16, 0.42), S(0.24, 0.07, 0.6), mat);
    for (const s of [-1, 1]) sphere(b, P(s * 0.15, 0.08, 0.1), S(0.08, 0.08, 0.08), dark, q, 8);
  } else {
    sphere(b, P(0, 0.05, 0.2), S(0.4, 0.36, 0.5), mat, q);
    b.add(new THREE.CircleGeometry(0.75 * size, 18).rotateX(0), mat, mat4(P(0, 0.35, -0.2), q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, 0, 0)))));
    for (const [x, y] of [[-0.25, 0.5], [0.25, 0.5], [0, 0.1]]) rod(b, P(x, y, 0.3), P(x * 1.2, y + 0.15, 0.9), 0.05 * size, mat, 0, 6);
  }
};
/** a mounted skeleton (merged into the batch): vertebrae with neural spines, ribs, limbs, skull, iron rods */
export const skeleton = (b: Batch, sp: SkelSpec, offset: THREE.Vector3) => {
  const mat = sp.mat ?? M.bone();
  const curve = new THREE.CatmullRomCurve3(sp.spine.map((p) => V(...p).add(offset)), false, "centripetal");
  for (let i = 0; i < sp.n; i++) {
    const u = i / (sp.n - 1), p = curve.getPointAt(u), t = curve.getTangentAt(u), r = sp.r(u);
    const len = (curve.getLength() / sp.n) * 0.62;
    const q = along(V(0, 0, 0), t);
    b.add(new THREE.CylinderGeometry(r, r, len, 10), mat, mat4(p, q));
    // neural spine: up and a little back
    const up = V(0, 1, 0).sub(t.clone().multiplyScalar(t.y)).normalize();
    rod(b, p.clone().addScaledVector(up, r * 0.6), p.clone().addScaledVector(up, r * 2.3).addScaledVector(t, r * 0.5), r * 0.28, mat, 0, 6);
    if (u >= sp.ribs[0] && u <= sp.ribs[1] && i % 1 === 0) {
      const L = sp.ribLen(u), side = V(t.z, 0, -t.x).normalize();
      for (const s of [-1, 1]) {
        const pts = [0, 0.3, 0.65, 1].map((k) => p.clone().addScaledVector(side, s * (r + L * 0.55 * Math.sin(Math.PI * Math.min(1, k * 0.9)))).add(V(0, -L * k * 0.95 + r * 0.3, 0)));
        b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, r * 0.22, 6, false), mat);
      }
    }
  }
  for (const L of sp.limbs) {
    const p = curve.getPointAt(L.u), t = curve.getTangentAt(L.u), side = V(t.z, 0, -t.x).normalize(), r = sp.r(L.u);
    for (const s of [-1, 1]) {
      const sh = p.clone().addScaledVector(side, s * r * 1.4).add(V(0, -r * 0.4, 0));
      if (L.kind === "paddle") {
        const tip = sh.clone().addScaledVector(side, s * L.len * 0.7).add(V(0, -L.len * 0.35, 0)).addScaledVector(t, L.len * 0.35 * (L.spread ?? 1));
        rod(b, sh, sh.clone().lerp(tip, 0.35), r * 0.5, mat, 1.3, 8);
        for (let k = -2; k <= 2; k++) rod(b, sh.clone().lerp(tip, 0.38), tip.clone().addScaledVector(t, k * L.len * 0.06), r * 0.16, mat, 1.4, 5);
      } else {
        const foot = sh.clone().addScaledVector(side, s * r * 0.6); foot.y = sp.base + 0.06;
        const knee = sh.clone().lerp(foot, 0.5).addScaledVector(t, (L.kind === "leg" ? -1 : 1) * L.len * 0.08);
        rod(b, sh, knee, r * 0.42, mat, 1.35, 8); rod(b, knee, foot, r * 0.34, mat, 1.35, 8);
        for (let k = -1; k <= 1; k++) rod(b, foot, foot.clone().addScaledVector(t, -L.len * 0.12).addScaledVector(side, k * L.len * 0.05), r * 0.12, mat, 1.5, 5);
      }
    }
  }
  if (sp.skull) {
    const u = sp.skull.at, p = curve.getPointAt(u), t = curve.getTangentAt(u).multiplyScalar(u === 1 ? 1 : -1);
    skullGeo(b, sp.skull.kind, p.clone().addScaledVector(t, sp.skull.size * 0.35), t, sp.skull.size, mat);
  }
  for (const u of sp.rods ?? []) { const p = curve.getPointAt(u); rod(b, p, V(p.x, sp.base, p.z), 0.035, ironM, 0, 6); }
  return curve;
};
/** Cope's Elasmosaurus (1868): long neck at z0 ending in nothing, the skull put on the end of the short tail at z1 */
export const ELASMO_SPEC = (): SkelSpec => {
  const { x, z0, z1, y } = ELASMO, L = z1 - z0;
  const pts: V3[] = [];
  for (let k = 0; k <= 10; k++) {
    const u = k / 10, z = z0 + L * u;
    const h = u < 0.55 ? 1.9 + 0.55 * Math.sin(u * 9) * (1 - u / 0.55) + 0.25 * (u / 0.55) : 2.15 - 0.35 * ((u - 0.55) / 0.45) ** 1.5;
    pts.push([x + 0.25 * Math.sin(u * 5), y + h, z]);
  }
  return {
    spine: pts, n: 64, r: (u) => (u < 0.55 ? 0.07 + 0.08 * (u / 0.55) : u < 0.82 ? 0.17 : 0.17 - 0.1 * ((u - 0.82) / 0.18)),
    ribs: [0.58, 0.8], ribLen: (u) => 0.75 * Math.sin(((u - 0.56) / 0.26) * Math.PI) + 0.25,
    limbs: [{ u: 0.6, len: 1.6, kind: "paddle", spread: 1 }, { u: 0.78, len: 1.4, kind: "paddle", spread: 1 }],
    skull: { kind: "elasmo", at: 1, size: 1.05 }, rods: [0.08, 0.3, 0.52, 0.68, 0.9], base: y,
  };
};
/** Marsh's Brontosaurus: head end at z1 high up, tail sweeping down to z0 */
export const BRONTO_SPEC = (kind: SkullKind): SkelSpec => {
  const { x, z0, z1 } = BRONTO, L = z1 - z0;
  const pts: V3[] = [];
  for (let k = 0; k <= 12; k++) {
    const u = k / 12, z = z1 - L * u; // u = 0 at the head end
    const h = u < 0.32 ? 7.6 - 3.4 * Math.sin((u / 0.32) * Math.PI / 2) : u < 0.55 ? 4.2 + 0.25 * Math.sin(((u - 0.32) / 0.23) * Math.PI) : 4.2 - 3.5 * ((u - 0.55) / 0.45) ** 1.3;
    pts.push([x - 0.6 * Math.sin(u * 4), Math.max(0.6, h), z]);
  }
  return {
    spine: pts, n: 74, r: (u) => (u < 0.32 ? 0.09 + 0.16 * (u / 0.32) : u < 0.58 ? 0.28 : 0.28 - 0.24 * ((u - 0.58) / 0.42)),
    ribs: [0.34, 0.56], ribLen: (u) => 1.6 * Math.sin(((u - 0.33) / 0.24) * Math.PI) + 0.4,
    limbs: [{ u: 0.36, len: 3.6, kind: "arm" }, { u: 0.56, len: 3.9, kind: "leg" }],
    skull: { kind, at: 0, size: 0.8 }, rods: [0.12, 0.3, 0.7, 0.85], base: 0.55,
  };
};
const SMALL_SPECS = (): [SkelSpec, THREE.Vector3][] => [
  [{ spine: [[0, 1.5, 1.4], [0, 1.4, 0.6], [0, 1.25, 0], [0, 1.1, -0.9], [0, 0.95, -2.0]], n: 26, r: (u) => 0.07 - 0.04 * u, ribs: [0.25, 0.45], ribLen: () => 0.35,
    limbs: [{ u: 0.42, len: 1.2, kind: "leg" }], skull: { kind: "raptor", at: 0, size: 0.5 }, rods: [0.4], base: 0.5 }, V(HX + 6.5, 0, 9)],
  [{ spine: [[0, 1.2, 1.6], [0, 1.45, 0.6], [0, 1.4, -0.6], [0, 1.0, -1.8], [0, 0.6, -2.6]], n: 30, r: (u) => 0.14 - 0.08 * u, ribs: [0.15, 0.55], ribLen: () => 0.6,
    limbs: [{ u: 0.12, len: 1.0, kind: "arm" }, { u: 0.55, len: 1.1, kind: "leg" }], skull: { kind: "horned", at: 0, size: 0.6 }, rods: [0.3], base: 0.5 }, V(HX - 6.5, 0, 8)],
  [{ spine: [[0, 0.9, 0.9], [0, 1.0, 0.2], [0, 0.9, -0.5], [0, 0.7, -1.3]], n: 20, r: () => 0.06, ribs: [0.2, 0.5], ribLen: () => 0.28,
    limbs: [{ u: 0.18, len: 0.7, kind: "arm" }, { u: 0.5, len: 0.8, kind: "leg" }], skull: { kind: "raptor", at: 0, size: 0.35 }, rods: [], base: 0.5 }, V(HX + 6.5, 0, -6)],
];

// ---------------- terrain ----------------
const ss = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
/** pit depth at (x, z): a two-terrace quarry, 0 outside */
const pitAt = (x: number, z: number, c: V3) => {
  const dx = Math.abs(x - c[0]) - PIT_HW, dz = Math.abs(z - c[2]) - PIT_HD, d = Math.max(dx, dz);
  return -PIT_DEPTH * (0.45 * ss(1.2, -0.2, d) + 0.55 * ss(-1.6, -3.0, d));
};
export const groundY = (x: number, z: number) => {
  if (x > 300) return -0.6; // under the museum hall
  let y = pitAt(x, z, PIT_A) + pitAt(x, z, PIT_B);
  const r = Math.hypot(x - 20, z);
  y += 1.6 * ss(55, 110, r) * (0.5 + 0.5 * Math.sin(x * 0.05) * Math.cos(z * 0.06));
  y += 0.12 * Math.sin(x * 0.3 + z * 0.17) * ss(8, 16, Math.min(Math.hypot(x - PIT_A[0], z - PIT_A[2]), Math.hypot(x - PIT_B[0], z - PIT_B[2])));
  return y;
};
const terrainPatch = (x0: number, x1: number, z0: number, z1: number, step: number, tile: number, far = false) => {
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step);
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz);
  g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = far && x > -46 && x < 96 && z > -36 && z < 46 ? -4 : groundY(x, z);
    p.setY(i, y); uv.setXY(i, x / tile, z / tile - y / tile * 0.6);
  }
  g.computeVertexNormals();
  return g;
};

// ---------------- badlands ----------------
export type Dyn = {
  pitBBones: THREE.Object3D; wagon: THREE.Group; plungerT: THREE.Object3D; drawer: THREE.Group;
  wrongHead: THREE.Object3D; rightHead: THREE.Object3D; scorch: THREE.Object3D; elasmoTail: THREE.Vector3;
};
const tent = (b: Batch, x: number, z: number, yaw: number, w = 2.6, d = 3.2, h = 2.2) => {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), o = V(x, groundY(x, z), z);
  const P = (a: number, y: number, c: number) => V(a, y, c).applyQuaternion(q).add(o);
  const shape = new THREE.BufferGeometry();
  const A = P(-w / 2, 0, -d / 2), B = P(w / 2, 0, -d / 2), C = P(0, h, -d / 2), Dd = P(-w / 2, 0, d / 2), E = P(w / 2, 0, d / 2), F = P(0, h, d / 2);
  const tris = [A, C, F, A, F, Dd, B, E, F, B, F, C, A, B, C, Dd, F, E];
  shape.setAttribute("position", new THREE.Float32BufferAttribute(tris.flatMap((v) => [v.x, v.y, v.z]), 3));
  shape.setAttribute("uv", new THREE.Float32BufferAttribute(tris.flatMap((_, i) => [(i % 3) * 0.5, Math.floor(i / 3) % 2]), 2));
  shape.computeVertexNormals();
  b.add(shape, M.canvas());
  rod(b, P(0, 0, -d / 2 - 0.05), P(0, h + 0.25, -d / 2 - 0.05), 0.04, M.wood());
  rod(b, P(0, 0, d / 2 + 0.05), P(0, h + 0.25, d / 2 + 0.05), 0.04, M.wood());
};
const pennant = (b: Batch, x: number, z: number, mat: THREE.Material) => {
  const y = groundY(x, z);
  rod(b, V(x, y, z), V(x, y + 4.2, z), 0.045, M.wood());
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x, y + 4.1, z, x, y + 3.5, z, x + 1.1, y + 3.8, z + 0.1], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 0.5], 2)); g.computeVertexNormals();
  b.add(g, mat);
};
const rock = (b: Batch, x: number, z: number, s: number, r: () => number, mat: THREE.Material, flat = 0.7) => {
  const g = new THREE.DodecahedronGeometry(1, 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const k = 0.82 + 0.3 * Math.abs(Math.sin(p.getX(i) * 3.1 + p.getY(i) * 2.3 + p.getZ(i) * 1.7 + s)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * flat, p.getZ(i) * k); }
  g.deleteAttribute("normal"); const gm = mergeV(g); gm.computeVertexNormals();
  b.add(gm, mat, mat4(V(x, groundY(x, z) + s * 0.25 * flat / 0.7, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6, 0)), V(s, s, s)));
};
const sage = (b: Batch, x: number, z: number, s: number, r: () => number) => {
  const y = groundY(x, z);
  for (let k = 0; k < 5; k++) sphere(b, V(x + U(r, -0.4, 0.4) * s, y + U(r, 0.15, 0.4) * s, z + U(r, -0.4, 0.4) * s), V(1, 0.75, 1).multiplyScalar(U(r, 0.28, 0.42) * s), k % 2 ? M.sage() : M.sage2(), undefined, 8);
};
const mesa = (b: Batch, cx: number, cz: number, rad: number, h: number, r: () => number) => {
  const shape = new THREE.Shape(), n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, rr = rad * (0.75 + 0.35 * r());
    shape[i ? "lineTo" : "moveTo"](Math.cos(a) * rr, Math.sin(a) * rr * 0.6);
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + p.getZ(i)) / 40, p.getY(i) / 32);
  b.add(g, M.strata(), mat4(V(cx, -0.5, cz)));
  // a talus skirt
  const sk = new THREE.CylinderGeometry(rad * 0.95, rad * 1.25, h * 0.18, 18, 1, true);
  const pu = sk.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < pu.count; i++) pu.setXY(i, pu.getX(i) * 6, pu.getY(i) * 0.15);
  b.add(sk, M.strata(), mat4(V(cx, h * 0.09 - 0.5, cz), undefined, V(1, 1, 0.6)));
};
const hoodoo = (b: Batch, x: number, z: number, h: number, r: () => number) => {
  let y = groundY(x, z) - 0.2, w = U(r, 1.2, 2.0);
  for (let k = 0; k < 4; k++) {
    const seg = h / 4, g = new THREE.CylinderGeometry(w * 0.75, w, seg, 9);
    const uv = g.attributes.uv as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) uv.setXY(i, uv.getX(i) * 3, (p.getY(i) + y + seg / 2) / 32);
    b.add(g, M.strata(), mat4(V(x, y + seg / 2, z)));
    y += seg; w *= U(r, 0.65, 0.9);
  }
  sphere(b, V(x, y + 0.3, z), V(w * 1.7, 0.6, w * 1.7), M.rock(), undefined, 10);
};
const bone3D = (b: Batch, a: THREE.Vector3, c: THREE.Vector3, r: number, mat = M.boneOld()) => rod(b, a, c, r, mat, 1.5, 8);
/** half-buried bones on a quarry floor */
const pitBones = (b: Batch, c: V3, r: () => number, ribcage: boolean) => {
  const y = c[1] - PIT_DEPTH + 0.05;
  for (let k = 0; k < 7; k++) {
    const x = c[0] + U(r, -4, 4), z = c[2] + U(r, -2.2, 2.2), a = U(r, 0, 3), l = U(r, 0.6, 1.5);
    bone3D(b, V(x - Math.cos(a) * l / 2, y + 0.05, z - Math.sin(a) * l / 2), V(x + Math.cos(a) * l / 2, y + 0.1, z + Math.sin(a) * l / 2), U(r, 0.05, 0.09));
  }
  if (ribcage) {
    const x0 = c[0] - 1.5, z0 = c[2] - 0.5;
    for (let i = 0; i < 9; i++) { const z = z0 + i * 0.32; bone3D(b, V(x0, y + 0.15, z), V(x0 + 3, y + 0.15, z + 0.05), 0.08); }
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
      const z = z0 + i * 0.36, pts = [V(x0 + 1.5, y + 0.2, z), V(x0 + 1.5 + s * 0.9, y + 0.6, z), V(x0 + 1.5 + s * 1.4, y + 0.05, z)];
      b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.045, 6, false), M.boneOld());
    }
  }
};

export const buildBadlands = (root: THREE.Object3D, dyn: Partial<Dyn>) => {
  const r = rng(77), b = new Batch();
  b.add(terrainPatch(-60, 110, -50, 60, 0.35, 6), M.sand());
  // far ground: a big plane (slightly under the patch), hills folded in by groundY
  b.add(terrainPatch(-700, 700, -700, 700, 14, 6, true).translate(0, -0.06, 0), M.sand());
  // pit walls show strata: an inner skirt of bands just inside each pit edge
  for (const c of [PIT_A, PIT_B]) for (const [w, d, y0] of [[PIT_HW + 0.5, PIT_HD + 0.5, 0], [PIT_HW - 1.1, PIT_HD - 1.1, -PIT_DEPTH * 0.45]] as const) {
    const h = y0 === 0 ? PIT_DEPTH * 0.47 : PIT_DEPTH * 0.56;
    for (const [ax, az, len, yaw] of [[0, -d, 2 * w, 0], [0, d, 2 * w, Math.PI], [-w, 0, 2 * d, Math.PI / 2], [w, 0, 2 * d, -Math.PI / 2]] as const) {
      const g = new THREE.PlaneGeometry(len, h); const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len / 8, 0.3 + uv.getY(i) * h / 32);
      b.add(g, M.strata(), mat4(V(c[0] + ax * 0.985, y0 - h / 2 + 0.02, c[2] + az * 0.985), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0))));
    }
  }
  pitBones(b, PIT_A, r, true);
  // mesas and hoodoos on the horizon, none between the lens and the quarries
  const ring: [number, number, number, number][] = [[-120, -160, 46, 34], [10, -230, 60, 48], [140, -190, 50, 40], [240, -40, 55, 30], [210, 150, 48, 36],
    [60, 230, 60, 44], [-110, 200, 46, 30], [-230, 40, 52, 42], [-200, -90, 40, 26], [110, -95, 22, 18], [-60, -95, 20, 16]];
  for (const [x, z, rad, h] of ring) mesa(b, x, z, rad, h, r);
  for (const [x, z, h] of [[78, -30, 11], [-38, -36, 9], [86, 30, 13], [-34, 30, 8], [24, -44, 10]] as const) hoodoo(b, x, z, h, r);
  for (let i = 0; i < 70; i++) {
    const x = U(r, -55, 105), z = U(r, -45, 55);
    if (Math.abs(x - PIT_A[0]) < 9 && Math.abs(z - PIT_A[2]) < 7 || Math.abs(x - PIT_B[0]) < 9 && Math.abs(z - PIT_B[2]) < 7) continue;
    if (Math.abs(z - ROAD_Z) < 2.5 && x > -5 && x < 45) continue;
    if (Math.abs(z - 18) < 3 && x > -30 && x < 15) continue; // the race track
    if (i % 3) sage(b, x, z, U(r, 0.8, 1.4), r); else rock(b, x, z, U(r, 0.3, 0.9), r, i % 2 ? M.rock() : M.rock2());
  }
  rock(b, SPY_ROCK[0], SPY_ROCK[2], 1.35, r, M.rock(), 0.62);
  rock(b, SPY_ROCK[0] - 1.6, SPY_ROCK[2] + 0.6, 1.1, r, M.rock2());
  // camps: Cope's (rust pennant) west of pit A, Marsh's (green pennant) east of pit B
  tent(b, -14, 5, 0.3); tent(b, -17.5, 0, 0.1); pennant(b, -12, 8.5, M.red());
  tent(b, PIT_B[0] + 12, PIT_B[2] + 2, -0.4); tent(b, PIT_B[0] + 15, PIT_B[2] - 3, -0.2); pennant(b, PIT_B[0] + 10.5, PIT_B[2] + 6, M.green());
  for (const [x, z] of [[-11.5, 3], [-12.2, 2.2], [PIT_B[0] + 10, PIT_B[2] + 0.5], [PIT_B[0] + 10.8, PIT_B[2] - 0.4]] as const)
    boxAt(b, V(x, groundY(x, z) + 0.3, z), V(0.8, 0.6, 0.6), M.wood(), x);
  // tools leaning at the pits
  for (const [x, z] of [[PIT_A[0] + 6.6, PIT_A[2] - 2], [PIT_A[0] - 6.4, PIT_A[2] + 1.5], [PIT_B[0] - 6.5, PIT_B[2] + 2]] as const) {
    const y = groundY(x, z);
    rod(b, V(x, y, z), V(x + 0.3, y + 1.4, z + 0.2), 0.03, M.wood()); boxAt(b, V(x, y + 0.12, z), V(0.22, 0.28, 0.04), ironM);
  }
  // plunger box with a wire running to the quarry
  const py = groundY(PLUNGER[0], PLUNGER[2]);
  boxAt(b, V(PLUNGER[0], py + 0.25, PLUNGER[2]), V(0.5, 0.5, 0.4), M.wood());
  const wire = [V(PLUNGER[0] + 0.2, py + 0.05, PLUNGER[2] - 0.1), V(PLUNGER[0] + 2, groundY(PLUNGER[0] + 2, PLUNGER[2] - 4) + 0.03, PLUNGER[2] - 4),
    V(PIT_B[0] - 3, groundY(PIT_B[0] - 3, PIT_B[2] + 5) + 0.03, PIT_B[2] + 5), V(PIT_B[0] - 2, -PIT_DEPTH + 0.06, PIT_B[2] + 1.5)];
  b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire), 40, 0.02, 5, false), lam("wireM", () => ({ color: "#2a2230" })));
  b.build(root);

  // ---- dynamic pieces ----
  const plungerT = new THREE.Group();
  const pb = new Batch();
  rod(pb, V(0, 0, 0), V(0, 0.55, 0), 0.03, ironM); rod(pb, V(-0.28, 0.55, 0), V(0.28, 0.55, 0), 0.045, M.wood());
  pb.build(plungerT); plungerT.position.set(PLUNGER[0], py + 0.5, PLUNGER[2]); root.add(plungerT);
  const bonesB = new THREE.Group(), bb = new Batch(); pitBones(bb, PIT_B, rng(5), true); bb.build(bonesB); root.add(bonesB);
  const scorch = new THREE.Mesh(new THREE.CircleGeometry(5.5, 28).rotateX(-Math.PI / 2), lam("scorchM", () => ({ color: "#8a6a50" })));
  scorch.position.set(PIT_B[0], -PIT_DEPTH + 0.04, PIT_B[2]); scorch.receiveShadow = true; root.add(scorch);
  // the bone wagon (pulled by two workers in cast.ts)
  const wagon = new THREE.Group(), wb = new Batch();
  boxAt(wb, V(0, 0.95, 0), V(2.8, 0.12, 1.5), M.wood());
  for (const [x, z, w, h, d] of [[0, 0.7, 2.8, 0.5, 0.08], [0, -0.7, 2.8, 0.5, 0.08], [1.4, 0, 0.08, 0.5, 1.5], [-1.4, 0, 0.08, 0.5, 1.5]] as const) boxAt(wb, V(x, 1.25, z), V(w, h, d), M.wood());
  rod(wb, V(1.4, 0.75, 0), V(2.9, 0.6, 0), 0.05, M.wood());
  for (const [x, z] of [[-0.9, 0.82], [0.9, 0.82], [-0.9, -0.82], [0.9, -0.82]] as const) {
    wb.add(new THREE.TorusGeometry(0.55, 0.06, 6, 20), M.wood(), mat4(V(x, 0.58, z)));
    for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI; rod(wb, V(x - Math.cos(a) * 0.52, 0.58 - Math.sin(a) * 0.52, z), V(x + Math.cos(a) * 0.52, 0.58 + Math.sin(a) * 0.52, z), 0.025, M.wood(), 0, 5); }
  }
  const wr = rng(9);
  for (let k = 0; k < 9; k++) { const x = U(wr, -1.1, 1.1), z = U(wr, -0.5, 0.5), a = U(wr, 0, 3); bone3D(wb, V(x - Math.cos(a) * 0.5, 1.15 + k * 0.05, z - Math.sin(a) * 0.4), V(x + Math.cos(a) * 0.5, 1.2 + k * 0.05, z + Math.sin(a) * 0.4), 0.08, M.bone()); }
  wb.build(wagon); root.add(wagon);
  Object.assign(dyn, { pitBBones: bonesB, wagon, plungerT, scorch });
};

// ---------------- the hall ----------------
export const buildHall = (root: THREE.Object3D, dyn: Partial<Dyn>) => {
  const b = new Batch(), x0 = HX - HALL_W, x1 = HX + HALL_W, z0 = -HALL_L, z1 = HALL_L;
  // floor (1 m tiles)
  const fl = new THREE.PlaneGeometry(2 * HALL_W, 2 * HALL_L); fl.rotateX(-Math.PI / 2);
  const fuv = fl.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fuv.getX(i) * HALL_W / 2, fuv.getY(i) * HALL_L / 2);
  b.add(fl, M.tiles(), mat4(V(HX, 0.0, 0)));
  b.build(root, false);
  // walls and ceiling cast no shadow: the sun lights the room as if through the windows and skylights
  const wb = new Batch();
  const wall = (cx: number, cz: number, len: number, yaw: number) => {
    const g = new THREE.PlaneGeometry(len, HALL_H); const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len / 8, uv.getY(i));
    wb.add(g, M.wall(), mat4(V(cx, HALL_H / 2, cz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0))));
  };
  wall(HX, z0, 2 * HALL_W, 0); wall(HX, z1, 2 * HALL_W, Math.PI); wall(x0, 0, 2 * HALL_L, Math.PI / 2); wall(x1, 0, 2 * HALL_L, -Math.PI / 2);
  const ce = new THREE.PlaneGeometry(2 * HALL_W, 2 * HALL_L); ce.rotateX(Math.PI / 2);
  const cuv = ce.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < cuv.count; i++) cuv.setXY(i, cuv.getX(i) * HALL_W / 2, cuv.getY(i) * HALL_L / 2);
  wb.add(ce, M.ceiling(), mat4(V(HX, HALL_H, 0)));
  // skirting
  for (const [cx, cz, w, d] of [[HX, z0 + 0.05, 2 * HALL_W, 0.1], [HX, z1 - 0.05, 2 * HALL_W, 0.1], [x0 + 0.05, 0, 0.1, 2 * HALL_L], [x1 - 0.05, 0, 0.1, 2 * HALL_L]] as const)
    boxAt(wb, V(cx, 0.08, cz), V(w, 0.16, d), M.wood());
  wb.build(root, false);
  // columns (cast shadows across the floor), plinths, benches, cases
  const cb = new Batch();
  for (const x of [HX - 7.6, HX + 7.6]) for (let z = -20; z <= 20; z += 8) {
    if (x < HX && z === 12) continue; // the drawer bay: this column stood between the camera and the drawer
    const g = new THREE.CylinderGeometry(0.42, 0.48, HALL_H - 1.2, 16); cb.add(g, M.marble(), mat4(V(x, (HALL_H - 1.2) / 2 + 0.6, z)));
    boxAt(cb, V(x, 0.3, z), V(1.2, 0.6, 1.2), M.stone()); boxAt(cb, V(x, HALL_H - 0.3, z), V(1.25, 0.6, 1.25), M.stone());
  }
  // Elasmosaurus plinth + rail, Brontosaurus plinth
  boxAt(cb, V(ELASMO.x, ELASMO.y / 2, (ELASMO.z0 + ELASMO.z1) / 2), V(3.2, ELASMO.y, ELASMO.z1 - ELASMO.z0 + 2), M.stone());
  boxAt(cb, V(BRONTO.x, 0.275, (BRONTO.z0 + BRONTO.z1) / 2), V(5.5, 0.55, BRONTO.z1 - BRONTO.z0 + 1.5), M.stone());
  for (const [x, z] of [[HX + 6.5, 9], [HX - 6.5, 8], [HX + 6.5, -6]] as const) boxAt(cb, V(x, 0.25, z), V(2.2, 0.5, 4.2), M.stone());
  // the fossil table (friends + naming): legs, top, bones, a skull, books
  const tb = (c: V3, w: number, d: number, h: number) => {
    boxAt(cb, V(c[0], h - 0.04, c[2]), V(w, 0.08, d), M.wood());
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) boxAt(cb, V(c[0] + sx * (w / 2 - 0.08), h / 2, c[2] + sz * (d / 2 - 0.08)), V(0.08, h, 0.08), M.wood());
  };
  tb(TABLE, 3.2, 1.2, 0.95);
  bone3D(cb, V(TABLE[0] - 1.0, 1.0, TABLE[2] - 0.2), V(TABLE[0] - 0.2, 1.0, TABLE[2] + 0.1), 0.07, M.bone());
  bone3D(cb, V(TABLE[0] + 0.2, 1.0, TABLE[2] - 0.3), V(TABLE[0] + 0.9, 1.0, TABLE[2] - 0.1), 0.06, M.bone());
  for (let k = 0; k < 3; k++) boxAt(cb, V(TABLE[0] + 1.2, 1.0 + k * 0.07, TABLE[2] + 0.2), V(0.4, 0.07, 0.3), [M.velvet(), M.felt(), M.velvet()][k], k * 0.2);
  // kids' puzzle table + stools
  tb(PUZZLE, 1.4, 1.0, 0.62);
  // the balance on its pedestal (the scale itself is a lit card in cast.ts)
  boxAt(cb, V(SCALE_AT[0], 0.5, SCALE_AT[2]), V(0.7, 1.0, 0.7), M.marble());
  // the archive cabinet on the west wall (front faces +x) with an opening for the drawer
  const cab = (cz: number) => {
    const fr = new THREE.PlaneGeometry(4.0, 3.2); fr.rotateY(Math.PI / 2);
    cb.add(fr, M.drawers(), mat4(V(x0 + 0.95, 1.6, cz)));
    boxAt(cb, V(x0 + 0.5, 1.6, cz), V(0.88, 3.2, 4.0), M.wood());
    boxAt(cb, V(x0 + 0.55, 3.25, cz), V(1.0, 0.1, 4.1), M.wood());
  };
  cab(DRAWER[2] - 2.5); cab(DRAWER[2] + 2.5);
  // the drawer's own column: wood above and below the slot
  boxAt(cb, V(x0 + 0.5, (DRAWER[1] - 0.24) / 2, DRAWER[2]), V(0.88, DRAWER[1] - 0.24, 1.0), M.wood());
  boxAt(cb, V(x0 + 0.5, (DRAWER[1] + 0.24 + 3.2) / 2, DRAWER[2]), V(0.88, 3.2 - DRAWER[1] - 0.24, 1.0), M.wood());
  // benches
  for (const z of [-10, 14]) { boxAt(cb, V(HX + 6.0, 0.45, z), V(0.6, 0.08, 2.4), M.wood()); for (const s of [-1, 1]) boxAt(cb, V(HX + 6.0, 0.22, z + s * 1.0), V(0.5, 0.44, 0.1), M.wood()); }
  // skeletons (static parts)
  const elC = skeleton(cb, ELASMO_SPEC(), V(0, 0, 0));
  const bs = BRONTO_SPEC("camara"); delete bs.skull;
  skeleton(cb, bs, V(0, 0, 0));
  for (const [sp, o] of SMALL_SPECS()) skeleton(cb, sp, o);
  cb.build(root);
  // ---- dynamic: the two Brontosaurus heads, the drawer ----
  const bsp = BRONTO_SPEC("camara");
  const curve = new THREE.CatmullRomCurve3(bsp.spine.map((p) => V(...p)), false, "centripetal");
  const p0 = curve.getPointAt(0), t0 = curve.getTangentAt(0).multiplyScalar(-1);
  const mk = (kind: SkullKind) => {
    const g = new THREE.Group(), hb = new Batch();
    skullGeo(hb, kind, V(0, 0, 0), t0, bsp.skull!.size, M.bone());
    hb.build(g); g.position.copy(p0.clone().addScaledVector(t0, bsp.skull!.size * 0.35)); root.add(g); return g;
  };
  const wrongHead = mk("camara"), rightHead = mk("apato");
  const drawer = new THREE.Group(), db = new Batch();
  boxAt(db, V(0, -0.2, 0), V(1.0, 0.06, 0.9), M.wood());
  for (const [x, z, w, d] of [[0, 0.43, 1.0, 0.04], [0, -0.43, 1.0, 0.04], [-0.48, 0, 0.04, 0.9]] as const) boxAt(db, V(x, -0.05, z), V(w, 0.3, d), M.wood());
  const front = new THREE.BoxGeometry(0.05, 0.42, 0.96); db.add(front, M.wood(), mat4(V(0.5, -0.02, 0)));
  sphere(db, V(0.55, 0.0, 0), V(0.05, 0.05, 0.05), brassM);
  db.add(new THREE.PlaneGeometry(0.9, 0.8).rotateX(-Math.PI / 2), M.velvet(), mat4(V(-0.02, -0.16, 0)));
  db.build(drawer);
  drawer.position.set(DRAWER[0], DRAWER[1], DRAWER[2]); root.add(drawer);
  // the dark gap behind the drawer front
  const gap = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.42).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#1c1214" }));
  gap.position.set(x0 + 0.08, DRAWER[1], DRAWER[2]); root.add(gap);
  Object.assign(dyn, { wrongHead, rightHead, drawer, elasmoTail: elC.getPointAt(1) });
};
