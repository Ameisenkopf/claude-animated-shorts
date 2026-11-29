// The whole film as one three.js scene: sky, sun, clouds, the badlands and the museum hall (scenery.ts), the dynamic
// pieces (wagon, plunger, the quarry's bones, the Brontosaurus heads, the scaffold, the drawer) and the cast.
// update(id, f, camera, scene) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, V, lam } from "./build";
import { cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, ShotDef, camAt, BLAST, BLAST_HOOK, ROAD_Z, wagonX, DRAWER, DRAWER0, DRAWER1, SWAP0, SWAP1, BRONTO, smooth } from "./story";
import { buildBadlands, buildHall, groundY, Dyn } from "./scenery";

/** per-shot sun override (degrees from the shot's view axis / elevation) */
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 1: { az: 110, el: 40 }, 8: { az: 120, el: 35 }, 12: { az: 150, el: 50 }, 18: { az: 150, el: 45 } };

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private sun: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#e9d2b0", 25, 420);
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private dyn: Dyn;
  private scaffold = new THREE.Group();
  private homeWrong = new THREE.Vector3(); private homeRight = new THREE.Vector3();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3, d = 640 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 140 + (i % 4) * 30;
      m.position.set(20 + Math.cos(a) * d, 110 + (i % 4) * 36, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }
    const dyn: Partial<Dyn> = {};
    buildBadlands(R, dyn);
    buildHall(R, dyn);
    this.dyn = dyn as Dyn;
    this.homeWrong.copy(this.dyn.wrongHead.position); this.homeRight.copy(this.dyn.rightHead.position);
    // the 1970s scaffold beside the Brontosaurus head
    const sb = new Batch(), iron = lam("scafM", () => ({ color: "#5a6270" })), plank = lam("scafPlank", () => ({ color: "#b5864e" }));
    const x0 = BRONTO.x - 2.6, x1 = BRONTO.x + 2.6, z0 = BRONTO.z1 - 0.6, z1 = BRONTO.z1 + 1.4, top = 5.4;
    for (const x of [x0, x1]) for (const z of [z0, z1]) sb.add(new THREE.CylinderGeometry(0.05, 0.05, top + 1.1, 6), iron, new THREE.Matrix4().makeTranslation(x, (top + 1.1) / 2, z));
    for (const y of [1.8, 3.6, top - 0.05]) for (const [a, b] of [[V(x0, y, z0), V(x1, y, z0)], [V(x0, y, z1), V(x1, y, z1)], [V(x0, y, z0), V(x0, y, z1)], [V(x1, y, z0), V(x1, y, z1)]]) {
      const g = new THREE.CylinderGeometry(0.04, 0.04, a.distanceTo(b), 6);
      sb.add(g, iron, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1)));
    }
    sb.add(new THREE.BoxGeometry(x1 - x0 + 0.3, 0.08, z1 - z0 + 0.2), plank, new THREE.Matrix4().makeTranslation((x0 + x1) / 2, top, (z0 + z1) / 2));
    sb.build(this.scaffold); this.scaffold.visible = false; R.add(this.scaffold);
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], hall = s.place === "hall";
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.1; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    // ---- light ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 60);
    if (s.light === "golden") Rr = Math.max(Rr, 26);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky + fog: badlands horizon is a warm dusty blue; the hall barely hazes ----
    const su = this.skyMat.uniforms;
    const skyC = s.light === "day" ? ["#e6d3b8", "#b9cde6", "#82aee0", "#5b93d6", "#3a78cc"] : K.sky.c;
    skyC.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(hall ? "#efe0c4" : s.light === "day" ? "#e6d3b8" : L.fog, this.fog.color);
    this.fog.near = hall ? 30 : L.fogNear; this.fog.far = hall ? 260 : 460;
    scene.fog = this.fog; scene.background = null;
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.visible = !hall;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }
    this.sky.visible = !hall;
    // ---- dynamic pieces ----
    const D = this.dyn;
    const blastT = id === 1 ? BLAST_HOOK : BLAST;
    D.pitBBones.visible = id === 1 ? t < BLAST_HOOK + 0.05 : t < BLAST + 0.05 && id !== 12;
    D.scorch.visible = id === 1 ? t >= BLAST_HOOK : t >= BLAST || id === 12;
    void blastT;
    const wx = id === 4 ? wagonX(t) : -8;
    D.wagon.position.set(wx, groundY(wx, ROAD_Z), ROAD_Z);
    const push = id === 10 ? smooth((t - 33.4) / 0.2) : 0;
    D.plungerT.position.y = groundY(D.plungerT.position.x, D.plungerT.position.z) + 0.5 - 0.32 * push;
    // the heads: the wrong one until the swap, then the right one rises into place
    const u = id < 15 ? 0 : id > 15 ? 1 : smooth((t - SWAP0) / (SWAP1 - SWAP0));
    D.wrongHead.visible = u < 1; D.rightHead.visible = u > 0;
    D.wrongHead.position.copy(this.homeWrong).add(V(-1.2 * u, -3.2 * u * u, 0.6 * u));
    D.wrongHead.rotation.set(0, 0, 0.6 * u);
    D.rightHead.position.copy(this.homeRight).add(V(0, -2.6 * (1 - u), 0));
    this.scaffold.visible = id === 15 && t >= 54.0;
    D.drawer.position.x = DRAWER[0] + (id === 18 ? smooth((t - DRAWER0) / (DRAWER1 - DRAWER0)) * 0.78 : 0);
    // ---- cast ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (let i = 0; i < ai; i++) this.actors[i].bind();
    for (let i = 0; i < fi; i++) this.fxs[i].bind();
    return focus;
  }
}
