// The cast of "The Fossil Feud" as lit flat cards in the 3D world (same machinery as the bridge short: a canvas pool
// shared by identical drawings, yaw billboards shaded by cardShade(), multiply contact blobs, unlit effect cards on
// the NOINK layer). stage(id, t, cam) says who is where, doing what, for shot `id` at narration time t.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, fxBurst, fxBoom, fxContact, fxShadow, fxBone, fxDust, fxPuff, fxScale, fxPuzzle, skullShape, fxStars,
  Outfit, Expr, FrontOpts, SideOpts, Prop,
} from "./toon";
import {
  FPS, SHOTS, V3, smooth, clamp01, PIT_B, PIT_DEPTH, BLAST_HOOK, BLAST, HOOK_C, HOOK_M, FR_C, FR_M, BRIBE_M, BRIBE_W, ROAD_Z, wagonX,
  EL_C, EL_M, RUN_Z, runX, WAR_C, WAR_M, SPY, BRIBE2_A, BRIBE2_B, PLUNGER, CRATER_C, RACE_Z, raceX, PUZZLE, BR_M, BQ_C, NV_M, SCALE_AT,
  DRAWER, DRAWER0, DRAWER1, BRONTO, HX, SWAP0, SWAP1,
} from "./story";
import { COPE, MARSH, COPE_OLD, WORKERS, GENTS, KID_A, KID_B, SCI } from "./people";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = this.mesh.material === this.soft ? 2 : 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const tmp = new THREE.Vector3();
let SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
let LNAME: "day" | "golden" = "day";
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

// ---------------- life ----------------
const LEAD = 2 / FPS;
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
/** expression timeline: [[from t, expr], ...]; changes land LEAD before the word */
const ex = (t: number, tl: [number, Expr][]): Expr => { let e = tl[0][1]; for (const [a, x] of tl) if (t >= a - LEAD) e = x; return e; };
const pr = (t: number, tl: [number, Prop][]): Prop => { let e = tl[0][1]; for (const [a, x] of tl) if (t >= a - LEAD) e = x; return e; };

type Who = { i: number; o: Outfit; okey: string };
const P = {
  cope: { i: 1, o: COPE, okey: "cope" }, marsh: { i: 2, o: MARSH, okey: "marsh" }, copeOld: { i: 3, o: COPE_OLD, okey: "copeO" },
  w: WORKERS.map((o, k) => ({ i: 10 + k, o, okey: `w${k}` })), g: GENTS.map((o, k) => ({ i: 20 + k, o, okey: `g${k}` })),
  kidA: { i: 30, o: KID_A, okey: "kA" }, kidB: { i: 31, o: KID_B, okey: "kB" }, sci: SCI.map((o, k) => ({ i: 40 + k, o, okey: `s${k}` })),
};
/** a front-view person (3/4 via facing) at (x, y, z) */
const front = (cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale, [w, h, k] = tier(d);
  const f2: FrontOpts = { ...fo, light: light2D(cam, false), seed: who.i };
  return { key: `F|${who.okey}|${fkey(f2)}`, x, y, z, scale, draw: (p) => bodyFront(p, who.o, f2), size: [w, h, k] };
};
/** a side-view person, facing screen-right unless mirror */
const side = (cam: CamInfo, who: Who, x: number, y: number, z: number, so: SideOpts, mirror: boolean, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale, [w, h, k] = tier(d);
  const s2: SideOpts = { ...so, light: light2D(cam, mirror), seed: who.i };
  return { key: `S|${who.okey}|${fkey(s2)}`, x, y, z, scale, mirror, draw: (p) => bodySide(p, who.o, s2), size: [w, h, k] };
};
/** screen direction of world +x for this camera: true when +x runs to the screen right */
const plusXRight = (cam: CamInfo) => cam.right.x > 0;

// ground shadows (contact pool + soft tail away from the sun by day)
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};
const stand = (out: Stage, pl: Place, k = 1) => { out.places.push(pl); blob(out, pl.x, pl.y, pl.z, pl.scale ?? 1, k); };

// ---------------- effects ----------------
/** the dynamite blast at time t0 (story s): flash star, dust columns, flying bones and rocks, settling dust */
const blast = (out: Stage, t: number, t0: number, c: V3, big = 1) => {
  const u = t - t0;
  if (u < 0 || u > 4.5) return;
  if (u < 1.1) { const k = q(u / 1.1, 30); out.fx.push({ key: `boom${k}`, cw: 600, ch: 600, draw: (p) => fxBoom(p, k), soft: k > 0.5, x: c[0], y: (1.2 + 2.5 * k) * big, z: c[2] + 1.5, w: 11 * big, h: 11 * big }); }
  for (let i = 0; i < 6; i++) {
    const k = q(clamp01((u - 0.05 * i) / (2.6 + 0.4 * hh(i, 3))), 30);
    if (k <= 0 || k >= 1) continue;
    const col = i % 2 ? "#e9d6b4" : "#d8b68a";
    out.fx.push({ key: `dust${col}${k}`, cw: 600, ch: 400, draw: (p) => fxDust(p, k, col), soft: true,
      x: c[0] + (hh(i) - 0.5) * 8 * big, y: (1.5 + 5 * k + i * 0.6) * big, z: c[2] + (hh(i, 2) - 0.5) * 4, w: (7 + 5 * k) * big, h: (4.7 + 3.4 * k) * big });
  }
  // flying bones and rocks: ballistic, spinning (some come toward the lens)
  for (let i = 0; i < 14; i++) {
    const vx = (hh(i, 4) - 0.5) * 12, vy = 9 + 7 * hh(i, 5), vz = 2 + 9 * hh(i, 6), g = 9.8;
    const y = -PIT_DEPTH + vy * u - 0.5 * g * u * u;
    if (y < -PIT_DEPTH - 0.5 || u < 0.05) continue;
    const bone = i % 3 !== 2;
    out.fx.push({ key: bone ? "bone" : "rockc", cw: bone ? 300 : 200, ch: bone ? 120 : 200, draw: bone ? fxBone : rockCard,
      x: c[0] + vx * u * big, y: Math.max(0.1, y), z: c[2] + vz * u * big, w: bone ? 1.1 : 0.55, h: bone ? 0.44 : 0.55, rot: u * (6 + 8 * hh(i, 7)) * (i % 2 ? 1 : -1) });
  }
};
const rockCard = (p: Pen) => { p.poly([[40, 120], [70, 50], [130, 36], [170, 90], [150, 160], [80, 170]], "#b98760", 10); p.stroke([[80, 90], [120, 110]], 6, "#8a5a3a"); };
const scalePlace = (cam: CamInfo, x: number, y: number, z: number, tilt: number, skull: boolean): Place => {
  const tk = q(tilt, 40);
  return { key: `scale|${tk}|${skull}`, x, y, z, scale: 0.78, size: [720, 1200, 1.2],
    draw: (p) => { const g = p.g; g.save(); g.translate(0, 975 - 600 * (600 / 700)); g.scale(600 / 700, 600 / 700); fxScale(new Pen(g), tk, skull); g.restore(); } };
};
const skullPlace = (x: number, y: number, z: number, s: number, yaw?: number): Place => ({
  key: "skullcard", x, y, z, scale: s, yaw, size: [900, 1500, 1.5], draw: (p) => skullShape(p, 300, 640, 560),
});

// ---------------- staging by shot ----------------
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; SUN = cam.sun;
  const L = (who: Who) => lidAt(t, who.i);
  switch (id) {
    case 1: { // the leads glare at each other; the quarry behind them goes up
      stand(out, front(cam, P.cope, HOOK_C[0], 0, HOOK_C[2], { mode: "stand", expr: ex(t, [[0, "angry"], [4.0, "smug"]]), facing: 1, prop: ["hold", "none", "hips"], blink: L(P.cope) }));
      stand(out, front(cam, P.marsh, HOOK_M[0], 0, HOOK_M[2], { mode: "stand", expr: "angry", facing: -1, prop: ["hold", "none", "hips"], blink: L(P.marsh) }));
      blast(out, t, BLAST_HOOK, PIT_B, 1);
      break;
    }
    case 2: case 3: { // best friends; fossils named after each other
      const naming = id === 3;
      stand(out, front(cam, P.cope, FR_C[0], 0, FR_C[2], { mode: "stand", facing: 1, blink: L(P.cope),
        expr: naming ? ex(t, [[10, "proud"], [11.4, "grin"]]) : ex(t, [[5.6, "smile"], [9.14, "laugh"]]),
        prop: naming ? ["hold", "tagM", "chest"] : ["hold", "none", "point"] }));
      stand(out, front(cam, P.marsh, FR_M[0], 0, FR_M[2], { mode: "stand", facing: -1, blink: L(P.marsh),
        expr: naming ? ex(t, [[10, "proud"], [11.4, "grin"]]) : ex(t, [[5.6, "smile_closed"], [9.14, "laugh"]]),
        prop: naming ? ["hold", "tagC", "chest"] : ["hold", "bone", "chest"] }));
      break;
    }
    case 4: { // Marsh pays Cope's quarry men; the wagon of best bones rolls off to him
      if (t < 14.6 - LEAD) {
        stand(out, front(cam, P.marsh, BRIBE_M[0], 0, BRIBE_M[2], { mode: "stand", facing: 1, blink: L(P.marsh), expr: ex(t, [[12.3, "smug"], [13.28, "smile"]]),
          prop: pr(t, [[12.3, ["hold", "bag", "chest"]], [13.28, ["hold", "bag", "offer"]], [13.75, ["hold", "none", "hips"]]]) }));
        stand(out, front(cam, P.w[0], BRIBE_W[0][0], 0, BRIBE_W[0][2], { mode: "stand", facing: -1, blink: L(P.w[0]), expr: ex(t, [[12.3, "neutral"], [13.4, "grin"]]),
          prop: pr(t, [[12.3, ["hold", "none", "hips"]], [13.75, ["hold", "bag", "chest"]]]) }));
        stand(out, front(cam, P.w[1], BRIBE_W[1][0], 0, BRIBE_W[1][2], { mode: "stand", facing: -1, blink: L(P.w[1]), expr: ex(t, [[12.3, "smile"], [13.6, "laugh"]]) }));
      } else {
        const x = wagonX(t), ph = q(((t - 14.2) * 0.9) % 1, 60), mir = !plusXRight(cam);
        for (const [k, dz] of [[2, -0.45], [3, 0.45]] as const)
          stand(out, side(cam, P.w[k], x + 3.4, 0, ROAD_Z + dz, { mode: "march", phase: (ph + k * 0.25) % 1, expr: "grin", stride: 0.8, stomp: 0.7, blink: L(P.w[k]) }, mir));
        stand(out, front(cam, P.w[0], 4.5, 0, ROAD_Z - 2.2, { mode: "stand", expr: "grin", facing: 1, prop: ["hold", "bag", "raise"], blink: L(P.w[0]) }));
      }
      break;
    }
    case 5: { // Cope presents his sea reptile, head on the tail
      stand(out, front(cam, P.cope, EL_C[0], EL_C[1], EL_C[2], { mode: "stand", facing: -1, blink: L(P.cope), expr: ex(t, [[16.3, "proud"], [20.6, "grin"]]),
        prop: pr(t, [[16.3, ["hold", "none", "hips"]], [19.1, ["hold", "none", "point"]]]) }));
      break;
    }
    case 6: { // Marsh notices; Marsh tells everyone
      if (t < 22.5 - LEAD) stand(out, front(cam, P.marsh, EL_M[0], 0, EL_M[2], { mode: "stand", facing: -1, blink: 0, expr: ex(t, [[21.2, "neutral"], [21.74, "smug"]]), prop: ["hold", "spyglass", "eye"] }));
      else {
        stand(out, front(cam, P.marsh, EL_M[0], 0, EL_M[2], { mode: "stand", facing: -1, blink: L(P.marsh), expr: "laugh", prop: ["hold", "none", "point"] }));
        const spots: [number, number][] = [[1.3, 0.6], [2.4, -0.4], [0.6, -1.4], [2.9, 1.2]];
        spots.forEach(([dx, dz], k) => stand(out, front(cam, P.g[k], EL_M[0] + dx, 0, EL_M[2] + dz, { mode: "stand", facing: -1, blink: L(P.g[k]),
          expr: ex(t, [[22.53, k % 2 ? "grin" : "smile"], [22.84 + 0.12 * k, k % 2 ? "laugh" : "grin"]]) })));
      }
      break;
    }
    case 7: { // Cope runs to buy back every copy; the gentlemen read and laugh
      if (t < 26.5 - LEAD) {
        const x = runX(t), ph = q(((t - 23.75) * 1.6) % 1, 60);
        stand(out, side(cam, P.cope, x, 0, RUN_Z, { mode: "march", phase: ph, expr: "nervous", stride: 1.2, stomp: 1.1, carry: "stack", blink: L(P.cope) }, plusXRight(cam)));
      } else stand(out, front(cam, P.cope, runX(26.5), 0, RUN_Z, { mode: "stand", expr: ex(t, [[26.5, "nervous"], [26.94, "dazed"]]), prop: ["hold", "stack", "carry"], blink: L(P.cope) }));
      for (let k = 0; k < 4; k++) {
        const x = HX + 5.5 - k * 2.1, z = RUN_Z - 2.0 - 0.3 * (k % 2);
        stand(out, front(cam, P.g[k], x, 0, z, { mode: "stand", facing: k % 2 ? 1 : -1, blink: L(P.g[k]), expr: ex(t, [[23.7, "smile"], [25.5 + 0.3 * k, "laugh"]]), prop: ["hold", "book", "chest"] }));
      }
      break;
    }
    case 8: { // nose to nose
      stand(out, front(cam, P.cope, WAR_C[0], 0, WAR_C[2], { mode: "stand", facing: 1, expr: "angry", blink: 0, headTilt: 6, prop: ["hold", "none", "hips"] }));
      stand(out, front(cam, P.marsh, WAR_M[0], 0, WAR_M[2], { mode: "stand", facing: -1, expr: "angry", blink: 0, headTilt: -6, prop: ["hold", "none", "hips"] }));
      if (t >= 28.16 && t < 28.16 + 0.3) { const k = q((t - 28.16) / 0.3, 30); out.fx.push({ key: `spark${k}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, k, "#ffd84a", 8, 30, 200), x: (WAR_C[0] + WAR_M[0]) / 2, y: 2.05, z: WAR_C[2] + 0.1, w: 0.9, h: 0.9 }); }
      break;
    }
    case 9: { // spies; bribes
      if (t < 30.5 - LEAD) stand(out, front(cam, P.w[2], SPY[0], 0, SPY[2], { mode: "stand", facing: 1, blink: 0, expr: ex(t, [[28.6, "neutral"], [29.3, "smug"]]), prop: ["hold", "spyglass", "eye"] }));
      else {
        stand(out, front(cam, P.w[3], BRIBE2_A[0], 0, BRIBE2_A[2], { mode: "stand", facing: 1, blink: L(P.w[3]), expr: "smug", prop: pr(t, [[30.5, ["hold", "bag", "chest"]], [30.83, ["hold", "bag", "offer"]], [31.4, ["hold", "none", "hips"]]]) }));
        stand(out, front(cam, P.w[1], BRIBE2_B[0], 0, BRIBE2_B[2], { mode: "stand", facing: -1, blink: L(P.w[1]), expr: ex(t, [[30.5, "neutral"], [31.19, "grin"]]),
          prop: pr(t, [[30.5, ["hold", "none", "hips"]], [31.4, ["hold", "bag", "chest"]]]) }));
      }
      break;
    }
    case 10: { // the finished dig goes up; the rival finds nothing
      if (t < 34.6) {
        const push = smooth((t - 33.4) / 0.2);
        stand(out, side(cam, P.w[1], PLUNGER[0] - 0.62, 0, PLUNGER[2], { mode: "push", pose: q(push, 30), expr: ex(t, [[32.2, "grin"], [33.54, "laugh"]]), blink: L(P.w[1]) }, !plusXRight(cam)));
        stand(out, front(cam, P.marsh, PLUNGER[0] + 1.3, 0, PLUNGER[2] - 0.5, { mode: "stand", facing: -1, blink: L(P.marsh), expr: ex(t, [[32.2, "smug"], [33.8, "laugh"]]), prop: ["hold", "none", "hips"] }));
      } else {
        const look = t > 35.3 ? Math.round(Math.sin((t - 35.3) * 6)) : 0;
        stand(out, front(cam, P.cope, CRATER_C[0], CRATER_C[1], CRATER_C[2], { mode: "stand", look, blink: L(P.cope), expr: ex(t, [[34.6, "shock"], [35.7, "angry"]]), prop: ["hold", "none", "hips"] }));
      }
      blast(out, t, BLAST, PIT_B, 1.15);
      if (t > 34.6 && t < 37) { // leftover dust in the crater
        const k = q(0.55 + (t - 34.6) / 6, 30);
        out.fx.push({ key: `dustL${k}`, cw: 600, ch: 400, draw: (p) => fxDust(p, k), soft: true, x: CRATER_C[0] - 2, y: CRATER_C[1] + 2.2, z: CRATER_C[2] - 3, w: 7, h: 4.7 });
      }
      break;
    }
    case 11: { // so many new dinosaurs (golden)
      stand(out, front(cam, P.cope, HX - 0.2, 0, -10, { mode: "stand", facing: -1, expr: "proud", prop: ["hold", "none", "hips"], blink: L(P.cope) }));
      stand(out, front(cam, P.marsh, HX - 1.2, 0, 2.5, { mode: "stand", facing: 1, expr: "proud", prop: ["hold", "none", "hips"], blink: L(P.marsh) }));
      [[HX + 4.6, 5.2], [HX + 4.0, -3.2], [HX - 4.4, 3.8], [HX + 3.2, 12.5]].forEach(([x, z], k) =>
        stand(out, front(cam, P.g[k], x, 0, z, { mode: "stand", facing: k % 2 ? 1 : -1, expr: k % 2 ? "smile" : "shock", blink: L(P.g[k]) })));
      break;
    }
    case 12: { // a single bone comes back down into the empty crater
      const t0 = 41.55, u = t - t0, y0 = 9 - 0.5 * 9.8 * u * u * (u > 0 ? 1 : 0);
      const land = -PIT_DEPTH + 0.25, y = Math.max(land, u < 0 ? 9 : y0);
      if (u > -1.2) out.fx.push({ key: "bone", cw: 300, ch: 120, draw: fxBone, x: PIT_B[0] + 0.3, y, z: PIT_B[2] + 1.0, w: 0.9, h: 0.36, rot: y > land ? u * 7 : 0.2 });
      const tl = t0 + Math.sqrt((9 - land) * 2 / 9.8), v = t - tl;
      if (v > 0 && v < 0.8) { const k = q(v / 0.8, 30); out.fx.push({ key: `puff${k}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, k), soft: true, x: PIT_B[0] + 0.3, y: land + 0.2, z: PIT_B[2] + 1.1, w: 1.6, h: 1.6 }); }
      // (no smoke wisps: they hid the crater)
      break;
    }
    case 13: { // the race
      const x = raceX(t), ph = q(((t - 42.4) * 1.7) % 1, 60), mir = !plusXRight(cam);
      stand(out, side(cam, P.marsh, x + 0.9, 0, RACE_Z - 1.8, { mode: "march", phase: ph, expr: "angry", stride: 1.3, stomp: 1.2, carry: "bone", blink: L(P.marsh) }, mir));
      stand(out, side(cam, P.cope, x, 0, RACE_Z, { mode: "march", phase: (ph + 0.5) % 1, expr: ex(t, [[42.9, "angry"], [44.4, "grin"]]), stride: 1.3, stomp: 1.2, carry: "bone", blink: L(P.cope) }, mir));
      break;
    }
    case 14: { // two kids, one box of puzzle pieces
      const jam = t >= 48.6 - LEAD;
      stand(out, front(cam, P.kidA, PUZZLE[0] - 0.55, 0, PUZZLE[2] - 0.75, { mode: "stand", facing: 1, blink: L(P.kidA), expr: ex(t, [[45.4, "angry"], [48.6, "grin"]]),
        prop: pr(t, [[45.4, ["hold", "piece", "raise"]], [46.48, ["hold", "piece", "chest"]], [48.6, ["hold", "none", "offer"]]]) }), 0.8);
      stand(out, front(cam, P.kidB, PUZZLE[0] + 0.55, 0, PUZZLE[2] - 0.75, { mode: "stand", facing: -1, blink: L(P.kidB), expr: ex(t, [[45.4, "angry"], [49.2, "smug"]]),
        prop: pr(t, [[45.4, ["hold", "piece", "chest"]], [47.08, ["hold", "piece", "raise"]], [49.18, ["hold", "none", "offer"]]]) }), 0.8);
      const fill = q(0.35 + 0.65 * smooth((t - 45.6) / 4.3), 16);
      out.fx.push({ key: `puzzle${fill}${jam}`, cw: 600, ch: 600, draw: (p) => fxPuzzle(p, fill), x: PUZZLE[0], y: 0.64, z: PUZZLE[2], w: 1.0, h: 0.75, flat: true });
      if (t >= 48.62 && t < 48.95) { const k = q((t - 48.62) / 0.33, 30); out.fx.push({ key: `jam${k}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, k, "#ffffff", 8, 20, 160), x: PUZZLE[0] - 0.1, y: 0.9, z: PUZZLE[2] + 0.1, w: 0.7, h: 0.7 }); }
      break;
    }
    case 15: { // the Brontosaurus and its wrong head; the 1970s swap
      if (t < 53.0) {
        stand(out, front(cam, P.marsh, BR_M[0], 0, BR_M[2], { mode: "stand", facing: 1, blink: L(P.marsh), expr: ex(t, [[50.5, "proud"], [51.6, "grin"]]), prop: pr(t, [[50.5, ["hold", "none", "hips"]], [51.1, ["hold", "none", "raise"]]]) }));
        [[-1.0, -0.6], [1.1, -1.0], [-1.7, -1.6]].forEach(([dx, dz], k) => stand(out, front(cam, P.g[k], BR_M[0] + dx, 0, BR_M[2] + dz, { mode: "stand", facing: 1, expr: "shock", blink: L(P.g[k]) })));
      }
      if (t >= 54.0) { // scientists on the scaffold, a hundred years later
        const y = 5.4, z = BRONTO.z1 + 0.3;
        stand(out, front(cam, P.sci[0], BRONTO.x - 1.6, y, z, { mode: "stand", facing: 1, blink: L(P.sci[0]), expr: ex(t, [[54, "neutral"], [56.3, "grin"]]), prop: ["hold", "none", "raise"] }));
        stand(out, front(cam, P.sci[1], BRONTO.x + 1.7, y, z - 0.2, { mode: "stand", facing: -1, blink: L(P.sci[1]), expr: ex(t, [[54, "nervous"], [56.3, "relief"]]), prop: ["hold", "none", "raise"] }));
        const spin = q((t * 1.7) % 1, 24);
        out.fx.push({ key: `clock${spin}`, cw: 300, ch: 300, draw: (p) => clockCard(p, spin), x: BRONTO.x - 3.2, y: 8.2, z: BRONTO.z1 - 1.0, w: 1.2, h: 1.2 });
      }
      break;
    }
    case 16: { // Cope leaves his skull to science, so the scale can settle it
      const tilt = smooth((t - 60.3) / 0.6) * 0.8;
      stand(out, front(cam, P.copeOld, BQ_C[0], 0, BQ_C[2], { mode: "stand", facing: -1, blink: L(P.copeOld), expr: ex(t, [[56.8, "smile"], [58.48, "smug"], [60.48, "proud"]]),
        prop: pr(t, [[56.8, ["hold", "none", "hips"]], [57.89, ["hold", "skull", "offer"]], [59.6, ["hold", "none", "raise"]]]) }));
      out.places.push(scalePlace(cam, SCALE_AT[0], 1.0, SCALE_AT[2], t < 59.6 ? 0 : tilt, t >= 59.0));
      break;
    }
    case 17: { // Marsh never sent his
      const shake = t > 62.9 && t < 63.7 ? 7 * Math.sin((t - 62.9) * 18) : 0;
      stand(out, front(cam, P.marsh, NV_M[0], 0, NV_M[2], { mode: "stand", facing: -1, blink: L(P.marsh), expr: ex(t, [[62.4, "stern"], [63.4, "smug"]]), headTilt: shake, prop: ["hold", "none", "hips"] }));
      out.places.push(scalePlace(cam, SCALE_AT[0], 1.0, SCALE_AT[2], 0.8, true));
      break;
    }
    case 18: { // the drawer
      const open = smooth((t - DRAWER0) / (DRAWER1 - DRAWER0)) * 0.78;
      out.places.push(skullPlace(DRAWER[0] + open - 0.05, DRAWER[1] - 0.16, DRAWER[2], 0.2));
      break;
    }
  }
  return out;
};
const mote = (p: Pen) => { const g = p.g, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,240,200,0.9)"); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); };
/** a wall clock face with racing hands (time passing), no numerals */
const clockCard = (p: Pen, spin: number) => {
  p.ell(150, 150, 120, 120, "#f6ecd2", 12);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.stroke([[150 + 95 * Math.cos(a), 150 + 95 * Math.sin(a)], [150 + 108 * Math.cos(a), 150 + 108 * Math.sin(a)]], 6); }
  const a1 = spin * Math.PI * 2 - Math.PI / 2, a2 = spin * Math.PI * 24 - Math.PI / 2;
  p.stroke([[150, 150], [150 + 55 * Math.cos(a1), 150 + 55 * Math.sin(a1)]], 12);
  p.stroke([[150, 150], [150 + 90 * Math.cos(a2), 150 + 90 * Math.sin(a2)]], 7);
  p.dot(150, 150, 10);
};
export { FPS, fxStars };
