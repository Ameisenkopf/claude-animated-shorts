// "The Fossil Feud": timeline of the short, timed to the narration words (projects/bone-wars/voice/words.json).
// Two places in one three.js world: the BADLANDS (two quarries, camps, mesas) around the origin and the museum HALL
// at x = HX. Camera grammar from the bridge short: cuts on big jumps, symmetric smootherstep glides of 18-40 f,
// every hold creeps in, 7-frame flip kicks on impacts, 4-5 deg rolls on emphasis.
export const FPS = 30;
export const TOTAL = 2106; // 70.2 s: narration ends at 69.28 s
export const D0 = 0; // ground level (build.ts default height)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- places ----------------
/** Cope's quarry (pit A), Marsh's quarry (pit B, the one that is dynamited) */
export const PIT_A: V3 = [0, 0, 0];
export const PIT_B: V3 = [46, 0, -6];
export const PIT_HW = 6, PIT_HD = 4, PIT_DEPTH = 2.2;
/** the museum hall: x 390..410, z -24..24, walls 11 m */
export const HX = 400, HALL_W = 10, HALL_L = 24, HALL_H = 11;
/** Elasmosaurus mount (runs along +z, neck end at z0), Brontosaurus mount (runs along +z, head end at z1) */
export const ELASMO = { x: HX - 3, z0: -21, z1: -7, y: 0.9 };
export const BRONTO = { x: HX + 2.5, z0: 1, z1: 21 };
/** archive cabinet with the drawer (west wall) and the fossil table */
export const DRAWER: V3 = [HX - 9.55, 1.05, 12];
export const TABLE: V3 = [HX + 5.5, 0, -15];
export const PUZZLE: V3 = [HX + 5, 0, -2];
export const SCALE_AT: V3 = [HX - 4.5, 0, 0];

/** the dynamite blasts (story time, s): the hook flash-forward and the real one */
export const BLAST_HOOK = 3.36, BLAST = 33.74;
/** the wrong Brontosaurus head comes off over these seconds (the 1970s swap) */
export const SWAP0 = 55.3, SWAP1 = 56.6;
/** drawer opening (final shot) */
export const DRAWER0 = 64.4, DRAWER1 = 65.5;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Place = "badlands" | "hall";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; tau: (t: number) => number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 168, light: "day", place: "badlands", tau: (t) => t },          // hook: blew up dinosaurs
  { id: 2, a: 168, b: 300, light: "day", place: "hall", tau: (t) => t },            // best friends
  { id: 3, a: 300, b: 370, light: "day", place: "hall", tau: (t) => t },            // fossils named after each other
  { id: 4, a: 370, b: 490, light: "day", place: "badlands", tau: (t) => t },        // the bribe + the bone wagon
  { id: 5, a: 490, b: 636, light: "day", place: "hall", tau: (t) => t },            // head on the tail
  { id: 6, a: 636, b: 711, light: "day", place: "hall", tau: (t) => t },            // Marsh notices / tells everyone
  { id: 7, a: 711, b: 822, light: "day", place: "hall", tau: (t) => t },            // buy back every copy
  { id: 8, a: 822, b: 858, light: "day", place: "badlands", tau: (t) => t },        // now it's war
  { id: 9, a: 858, b: 966, light: "day", place: "badlands", tau: (t) => t },        // spies, bribes
  { id: 10, a: 966, b: 1098, light: "day", place: "badlands", tau: (t) => t },      // dynamite
  { id: 11, a: 1098, b: 1198, light: "day", place: "hall", tau: (t) => t },      // luckily: 130 new dinosaurs
  { id: 12, a: 1198, b: 1287, light: "day", place: "badlands", tau: (t) => t },  // unluckily: blown up
  { id: 13, a: 1287, b: 1362, light: "day", place: "badlands", tau: (t) => t },     // when you race
  { id: 14, a: 1362, b: 1515, light: "day", place: "hall", tau: (t) => t },         // puzzle kids
  { id: 15, a: 1515, b: 1704, light: "day", place: "hall", tau: (t) => t },         // Brontosaurus, wrong head, swap
  { id: 16, a: 1704, b: 1875, light: "day", place: "hall", tau: (t) => t },         // Cope leaves his skull
  { id: 17, a: 1875, b: 1920, light: "day", place: "hall", tau: (t) => t },         // Marsh never sent his
  { id: 18, a: 1920, b: TOTAL, light: "day", place: "hall", tau: (t) => t },     // the drawer
];
/** crossfades at place/time changes (frames); a white flash after the hook */
export const XFADE: Record<number, number> = { 12: 8, 13: 8, 18: 10 };
export const FLASH_AT = 168;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });

// ---- where people stand (cast.ts reads these too) ----
/** hook: the two leads glare at each other in front of Marsh's quarry; the blast goes up behind them */
export const HOOK_C: V3 = [PIT_B[0] - 0.62, 0, PIT_B[2] + 12.5], HOOK_M: V3 = [PIT_B[0] + 0.62, 0, PIT_B[2] + 12.5];
/** friends and naming at the fossil table */
export const FR_C: V3 = [TABLE[0] - 1.3, 0, TABLE[2] + 1.6], FR_M: V3 = [TABLE[0] - 0.2, 0, TABLE[2] + 1.6];
/** the bribe at the edge of pit A; the wagon road runs along +x at z = 9 */
export const BRIBE_M: V3 = [PIT_A[0] + 3.2, 0, PIT_A[2] + 6.4], BRIBE_W: V3[] = [[PIT_A[0] + 4.3, 0, PIT_A[2] + 6.0], [PIT_A[0] + 5.25, 0, PIT_A[2] + 6.5]];
export const ROAD_Z = 10.5;
export const wagonX = (t: number) => 2 + Math.max(0, t - 14.2) * 2.4;
/** Cope beside his Elasmosaurus (by the tail end, where he put the head) */
export const EL_C: V3 = [ELASMO.x + 1.1, ELASMO.y, ELASMO.z1 - 0.6];
/** Marsh at the skeleton with the laughing gentlemen */
export const EL_M: V3 = [ELASMO.x + 2.8, 0, ELASMO.z1 - 4.2];
/** buy-back run: Cope crosses the hall along -x at z = -1 */
export const RUN_Z = -4.4;
export const runX = (t: number) => HX + 6.5 - Math.max(0, t - 23.75) * 3.6;
/** war: nose to nose at the edge of pit A */
export const WAR_C: V3 = [PIT_A[0] - 0.42, 0, PIT_A[2] + 7.2], WAR_M: V3 = [PIT_A[0] + 0.42, 0, PIT_A[2] + 7.2];
/** spy boulder and bribe at Marsh's camp */
export const SPY_ROCK: V3 = [PIT_A[0] - 9, 0, PIT_A[2] - 7];
export const SPY: V3 = [SPY_ROCK[0] + 0.3, 0, SPY_ROCK[2] - 1.5];
export const BRIBE2_A: V3 = [PIT_B[0] + 8.0, 0, PIT_B[2] + 8.5], BRIBE2_B: V3 = [PIT_B[0] + 9.1, 0, PIT_B[2] + 8.5];
/** plunger and the crew at Marsh's quarry */
export const PLUNGER: V3 = [PIT_B[0] - 4.0, 0, PIT_B[2] + 13.0];
export const CRATER_C: V3 = [PIT_B[0] + 0.5, -PIT_DEPTH + 0.05, PIT_B[2] + 0.6];
/** the race: both leads run along +x at z = 18 carrying bones */
export const RACE_Z = 18;
export const raceX = (t: number) => -20 + (t - 42.4) * 4.2;
/** Bronto unveiling / bequest positions */
export const BR_M: V3 = [HX - 3.2, 0, 17.0];
export const BQ_C: V3 = [SCALE_AT[0] + 1.15, 0, SCALE_AT[2] + 0.3];
export const NV_M: V3 = [SCALE_AT[0] + 1.15, 0, SCALE_AT[2] + 0.3];

// ---- framings ----
const H1 = (f: number) => dolly([PIT_B[0], 1.35, HOOK_C[2] + 7.0], [PIT_B[0], 2.3, PIT_B[2]], pushK(f, 0, 0.0016, 0.004, 30), { fov: 46 });
const H1b = (f: number) => dolly([PIT_B[0] + 0.2, 1.0, HOOK_C[2] + 4.6], [PIT_B[0], 3.4, PIT_B[2]], pushK(f, 95, 0.002), { fov: 48, roll: 0.04 });
const S2a = (f: number) => dolly([FR_C[0] + 0.5, 1.9, FR_C[2] + 6.0], [FR_C[0] + 0.55, 1.5, FR_C[2]], pushK(f, 168, 0.0024), { fov: 40 });
const S2b = (f: number) => dolly([FR_C[0] + 0.3, 1.75, FR_C[2] + 4.2], [FR_C[0] + 0.55, 1.55, FR_C[2]], pushK(f, 252, 0.002, 0.005, 30), { fov: 38, roll: -0.03 });
const S3a = (f: number) => dolly([FR_C[0] + 0.55, 1.45, FR_C[2] + 4.3], [FR_C[0] + 0.55, 1.35, FR_C[2]], pushK(f, 300, 0.0028), { fov: 36 });
const S4a = (f: number) => dolly([BRIBE_M[0] + 1.05, 1.6, BRIBE_M[2] + 7.4], [BRIBE_M[0] + 1.05, 1.25, BRIBE_M[2] - 0.2], pushK(f, 370, 0.0025, 0.006, 32), { fov: 40 });
const S4b = (f: number) => { const x = wagonX(T(f)); return zoom([x - 3, 2.2, ROAD_Z + 9], [x + 2, 1.3, ROAD_Z], 42, pushK(f, 438, 0.0015)); };
const S5a = (f: number) => dolly([ELASMO.x + 5.5, 2.6, ELASMO.z0 - 2.5], [ELASMO.x, 2.0, ELASMO.z0 + 3], pushK(f, 490, 0.002), { fov: 44 });
const S5b = (f: number) => dolly([ELASMO.x + 4.5, 2.4, ELASMO.z1 + 3.2], [ELASMO.x - 0.2, 2.3, ELASMO.z1 - 0.6], pushK(f, 560, 0.002, 0.006, 30), { fov: 42, roll: 0.035 });
const S6a = (f: number) => dolly([EL_M[0] + 0.2, 1.75, EL_M[2] + 3.2], [EL_M[0], 1.72, EL_M[2]], pushK(f, 636, 0.003), { fov: 34 });
const S6b = (f: number) => dolly([EL_M[0] + 4.0, 2.1, EL_M[2] + 6.5], [EL_M[0] - 0.6, 1.5, EL_M[2] - 0.5], pushK(f, 660, 0.002, 0.005, 28), { fov: 44, roll: -0.03 });
const S7a = (f: number) => { const x = runX(T(f)); return dolly([x - 1.5, 1.6, RUN_Z + 7], [x - 1.0, 1.3, RUN_Z], pushK(f, 711, 0.0015), { fov: 42 }); };
const S7b = (f: number) => { const x = runX(26.5); return dolly([x + 0.1, 1.65, RUN_Z + 3.6], [x, 1.45, RUN_Z], pushK(f, 790, 0.003, 0.006, 28), { fov: 38, roll: 0.04 }); };
const S8a = (f: number) => dolly([WAR_C[0] + 0.42, 1.25, WAR_C[2] + 3.7], [WAR_C[0] + 0.42, 1.8, WAR_C[2]], pushK(f, 822, 0.003, 0.008, 30), { fov: 40 });
const S9a = (f: number) => dolly([SPY_ROCK[0] + 1.0, 1.6, SPY_ROCK[2] + 5.2], [SPY[0], 1.45, SPY[2]], pushK(f, 858, 0.0025), { fov: 36, roll: -0.03 });
const S9b = (f: number) => dolly([BRIBE2_A[0] + 0.6, 1.6, BRIBE2_A[2] + 4.4], [BRIBE2_A[0] + 0.55, 1.35, BRIBE2_A[2]], pushK(f, 915, 0.0025, 0.005, 28), { fov: 38 });
const S10a = (f: number) => dolly([PLUNGER[0] + 1.2, 1.4, PLUNGER[2] + 5.6], [PLUNGER[0] + 0.45, 1.15, PLUNGER[2] - 0.2], pushK(f, 966, 0.003, 0.006, 30), { fov: 40 });
const S10b = (f: number) => dolly([PLUNGER[0] + 1.5, 3.2, PLUNGER[2] + 13], [PIT_B[0], 2.5, PIT_B[2]], pushK(f, 1010, 0.002), { fov: 46 });
const S10c = (f: number) => dolly([CRATER_C[0] + 0.5, CRATER_C[1] + 1.55, CRATER_C[2] + 3.6], [CRATER_C[0], CRATER_C[1] + 1.3, CRATER_C[2]], pushK(f, 1043, 0.003, 0.006, 30), { fov: 40 });
const S11a = (f: number) => dolly([HX + 4.2, 7.5, -22.5], [HX - 1, 2.5, 4], pushK(f, 1098, 0.0018), { fov: 48 });
const S12a = (f: number) => dolly([PIT_B[0] + 7.5, 3.4, PIT_B[2] + 13.5], [PIT_B[0] + 0.3, -0.9, PIT_B[2] + 0.5], pushK(f, 1198, 0.002, 0.005, 30), { fov: 40, roll: 0.03 });
const S13a = (f: number) => { const x = raceX(T(f)); return { pos: [x + 1.2, 1.5, RACE_Z + 7.5] as V3, look: [x + 1.2, 1.25, RACE_Z] as V3, fov: 42 }; };
const S13b = (f: number) => { const x = raceX(T(f)); return { pos: [x + 6.5, 1.1, RACE_Z + 3.0] as V3, look: [x + 0.5, 1.2, RACE_Z] as V3, fov: 40, roll: -0.04 }; };
const S14a = (f: number) => dolly([PUZZLE[0], 2.1, PUZZLE[2] + 4.6], [PUZZLE[0], 1.0, PUZZLE[2]], pushK(f, 1362, 0.0025), { fov: 40 });
const S14b = (f: number) => dolly([PUZZLE[0] + 0.3, 2.6, PUZZLE[2] + 1.6], [PUZZLE[0], 0.85, PUZZLE[2] - 0.1], pushK(f, 1455, 0.003, 0.007, 28), { fov: 38, roll: 0.04 });
const S15a = (f: number) => dolly([HX - 6.5, 1.3, 22.8], [BRONTO.x - 0.5, 3.8, 10], pushK(f, 1515, 0.002), { fov: 56 });
const S15b = (f: number) => dolly([BRONTO.x - 3.6, 6.4, 23.2], [BRONTO.x, 7.3, BRONTO.z1 - 0.2], pushK(f, 1593, 0.002, 0.006, 30), { fov: 40, roll: -0.035 });
const S15c = (f: number) => dolly([BRONTO.x - 6.0, 5.2, 23.2], [BRONTO.x, 6.4, BRONTO.z1 - 0.5], pushK(f, 1623, 0.0018), { fov: 44 });
const S16a = (f: number) => dolly([BQ_C[0] - 0.55, 1.55, BQ_C[2] + 5.6], [BQ_C[0] - 0.55, 1.4, BQ_C[2]], pushK(f, 1704, 0.0025), { fov: 40 });
const S16b = (f: number) => dolly([BQ_C[0] - 0.5, 1.6, BQ_C[2] + 4.3], [BQ_C[0] - 0.5, 1.5, SCALE_AT[2]], pushK(f, 1800, 0.0025, 0.006, 30), { fov: 38, roll: 0.035 });
const S17a = (f: number) => dolly([NV_M[0] - 0.55, 1.6, NV_M[2] + 4.6], [NV_M[0] - 0.55, 1.45, NV_M[2]], pushK(f, 1875, 0.003, 0.006, 30), { fov: 40, roll: -0.03 });
const S18a = (f: number) => dolly([DRAWER[0] + 4.0, 1.9, DRAWER[2] + 0.9], [DRAWER[0] + 0.6, 1.05, DRAWER[2]], pushK(f, 1916, 0.0028), { fov: 40 });
const S18b = (f: number) => dolly([DRAWER[0] + 2.0, 2.0, DRAWER[2] + 0.25], [DRAWER[0] + 0.85, 0.95, DRAWER[2]], pushK(f, 2000, 0.0022), { fov: 38 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: H1 }, { f: 95, dur: 26, s: H1b }],
  2: [{ f: 168, s: S2a }, { f: 252, dur: 24, s: S2b }],            // centred on "best friends"
  3: [{ f: 300, s: S3a }],
  4: [{ f: 370, s: S4a }, { f: 438, cut: true, s: S4b }],          // cut on "send"
  5: [{ f: 490, s: S5a }, { f: 560, dur: 40, s: S5b }],            // glide down the skeleton to the tail
  6: [{ f: 636, s: S6a }, { f: 675, cut: true, s: S6b }],          // cut on "tells everyone"
  7: [{ f: 711, s: S7a }, { f: 790, cut: true, s: S7b }],          // cut on "It doesn't work"
  8: [{ f: 822, s: S8a }, { f: 838, dur: 20, s: rolled(S8a, 0.06) }],
  9: [{ f: 858, s: S9a }, { f: 915, cut: true, s: S9b }],          // cut on "bribe"
  10: [{ f: 966, s: S10a }, { f: 1010, cut: true, s: S10b }, { f: 1043, cut: true, s: S10c }],
  11: [{ f: 1094, s: S11a }],
  12: [{ f: 1194, s: S12a }],
  13: [{ f: 1283, s: S13a }, { f: 1325, cut: true, s: S13b }],
  14: [{ f: 1362, s: S14a }, { f: 1455, cut: true, s: S14b }],     // cut on "jamming"
  15: [{ f: 1515, s: S15a }, { f: 1593, cut: true, s: S15b }, { f: 1623, cut: true, s: S15c }],
  16: [{ f: 1704, s: S16a }, { f: 1800, cut: true, s: S16b }],     // cut on "prove"
  17: [{ f: 1875, s: S17a }],
  18: [{ f: 1910, s: S18a }, { f: 2000, dur: 40, s: S18b }],
};

// impact kicks: [story time s, strength]
const KICKS: [number, number][] = [[BLAST_HOOK, 1.4], [28.16, 0.6], [BLAST, 1.6], [48.62, 0.4], [53.3, 0.35]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const at = (p: V3, y = 1.6) => (): V3 => [p[0], y, p[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 14, focus: at(HOOK_C) },
  { f: 95, dur: 26, cInf: 6, focus: at(HOOK_C) },
  { f: 168, cInf: 10, focus: at(FR_C) },
  { f: 300, cInf: 13, focus: at(FR_C, 1.4) },
  { f: 370, cInf: 11, focus: at(BRIBE_M) },
  { f: 438, cInf: 0 },
  { f: 490, cInf: 0 },
  { f: 636, cInf: 14, focus: at(EL_M, 1.7) },
  { f: 675, cInf: 6 },
  { f: 711, cInf: 8 },
  { f: 790, cInf: 12, focus: () => [runX(26.5), 1.5, RUN_Z] },
  { f: 822, cInf: 14, focus: at(WAR_C, 1.9) },
  { f: 858, cInf: 12, focus: at(SPY, 1.6) },
  { f: 915, cInf: 11, focus: at(BRIBE2_A, 1.5) },
  { f: 966, cInf: 10 },
  { f: 1010, cInf: 0 },
  { f: 1043, cInf: 12, focus: () => [CRATER_C[0], CRATER_C[1] + 1.5, CRATER_C[2]] },
  { f: 1098, cInf: 0 },
  { f: 1198, cInf: 5 },
  { f: 1287, cInf: 6 },
  { f: 1362, cInf: 9, focus: at(PUZZLE, 1.2) },
  { f: 1455, cInf: 12, focus: at(PUZZLE, 0.9) },
  { f: 1515, cInf: 0 },
  { f: 1593, cInf: 8 },
  { f: 1623, cInf: 5 },
  { f: 1704, cInf: 11, focus: at(BQ_C, 1.6) },
  { f: 1800, cInf: 9 },
  { f: 1875, cInf: 13, focus: at(NV_M, 1.6) },
  { f: 1920, cInf: 12 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
