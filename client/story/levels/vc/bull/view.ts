/** Бык вживую: туша-пузырь, ноги с сочленениями, морда, канаты гарпунов и последний взрыв. */
import * as THREE from 'three';
import type { V3 } from '../../../../../shared/protocol';
import { MOB } from '../../../../../shared/story/mobs';
import { BULL, BULL_SIZE, bullShape, type BullShape } from '../../../../../shared/story/levels/vc/mobs';
import { HARPOONS, PIT } from '../../../../../shared/story/levels/vc/layout';
import type { LevelScene, MobFrame, MobView } from '../../../contracts';
import { Spring, clamp01, damp, ease } from '../../../../gfx/kit';
import { fuse, liveMaterial } from '../../../../world/props/factoryKit';
import { Coins, Papers } from '../coins';
import { hideGeometry, hideMap, hideMaterial } from './hide';
import { SHIN, TAILS, THIGH, plan, type BullBone } from './body';

let clay: { parts: ReturnType<typeof fuse>; names: BullBone[]; at: THREE.Vector3[]; up: number[]; hide: THREE.BufferGeometry; map: THREE.Texture } | null = null;
/** Лепится один раз: у тени за стеклом и у боя одна и та же геометрия. */
function model() {
  if (clay) return clay;
  const { bones, names } = plan(); clay = { parts: fuse(6, 1, bones, true), names, at: bones.map((b) => new THREE.Vector3(...b.at)), up: bones.map((b) => b.up ?? -1), hide: hideGeometry(), map: hideMap() }; clay.map.anisotropy = 8; return clay;
}
function skin() {
  const flash = { value: 0 }, m = liveMaterial('vc-bull'), hook = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { hook.call(m, s, r); s.uniforms.uFlash = flash; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFlash;').replace('totalEmissiveRadiance += vGlow;', 'totalEmissiveRadiance += vGlow; float rim = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.4); totalEmissiveRadiance += (diffuseColor.rgb * .8 + .06) * rim * .5 + vec3(uFlash);'); };
  m.customProgramCacheKey = () => 'vc-bull'; return { m, flash };
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), K = new THREE.Vector3(), W = new THREE.Vector3(), N = new THREE.Vector3(), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), SC = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0), DEATH = 8.4, ROPE_H = 2.1;
const FEET = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
const smooth = (a: number, b: number, v: number) => { const k = clamp01((v - a) / (b - a)); return k * k * (3 - 2 * k); };

export class BullView implements MobView {
  readonly root = new THREE.Group();
  private readonly inner = new THREE.Group();
  private readonly b = {} as Record<BullBone, THREE.Bone>;
  private readonly rest = new Map<THREE.Bone, THREE.Vector3>();
  private readonly paint = skin(); private readonly meshes: THREE.SkinnedMesh[] = [];
  private readonly body: THREE.Mesh; private readonly hide: ReturnType<typeof hideMaterial>;
  private readonly ropes: THREE.InstancedMesh; private readonly tips: THREE.InstancedMesh; private readonly stars: THREE.InstancedMesh;
  private readonly papers: Papers; private readonly coins: Coins; private readonly boom: THREE.Mesh; private readonly wave: THREE.Mesh;
  private readonly S: BullShape = { rx: 0, ry: 0, rz: 0, y: 0, headY: 0, headZ: 0, heartY: 0, heartZ: 0 };
  private readonly foot = FEET.map(() => new THREE.Vector3(0, 0, 0)); private placed = false;
  private act = -1; private at = 0; private way = 0; private jaw = 0; private open = 0; private dizzy = 0; private blink = 0; private roll = 0;
  private readonly wob = new Spring(0, 95, 5); private readonly nod = new Spring(0, 130, 9); private readonly squash = new Spring(1, 120, 8);
  private dead = -1; private step = 0; private readonly fly: { b: THREE.Bone; v: THREE.Vector3; w: THREE.Vector3; r: number }[] = [];

  constructor(private readonly scene: LevelScene, private readonly ghost = false) {
    const { parts, names, at, up, hide, map } = model(), bones = names.map(() => new THREE.Bone());
    names.forEach((n, i) => { const o = bones[i]!, u = up[i]!; this.b[n] = o; o.position.copy(at[i]!); if (u >= 0) o.position.sub(at[u]!); this.rest.set(o, o.position.clone()); (u < 0 ? this.inner : bones[u]!).add(o); }); this.inner.updateMatrixWorld(true);
    const sk = new THREE.Skeleton(bones);
    for (const p of parts) { const own = !!p.geometry.getAttribute('aGlow'), m = new THREE.SkinnedMesh(p.geometry, own ? this.paint.m : p.material); m.frustumCulled = false; m.castShadow = own; m.receiveShadow = true; this.inner.add(m); m.bind(sk, new THREE.Matrix4()); this.meshes.push(m); }
    this.hide = hideMaterial(map); this.body = new THREE.Mesh(hide, this.hide.paint); this.body.customDepthMaterial = this.hide.depth; this.body.castShadow = this.body.receiveShadow = true; this.body.frustumCulled = false; this.inner.add(this.body); this.inner.scale.setScalar(BULL_SIZE); this.root.add(this.inner);
    const cord = new THREE.CylinderGeometry(0.09, 0.09, 1, 7).translate(0, 0.5, 0); this.ropes = new THREE.InstancedMesh(cord, new THREE.MeshStandardMaterial({ color: '#ff4a3a', emissive: '#ff2a1a', emissiveIntensity: 1.6 }), 3); this.tips = new THREE.InstancedMesh(new THREE.ConeGeometry(0.42, 1.5, 8), new THREE.MeshStandardMaterial({ color: '#d8dcec', metalness: 0.7, roughness: 0.25 }), 3);
    this.stars = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.3), new THREE.MeshStandardMaterial({ color: '#ffe26a', emissive: '#ffb020', emissiveIntensity: 1.8 }), 7);
    for (const m of [this.ropes, this.tips, this.stars]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.visible = false; }
    this.papers = new Papers(620, false); this.coins = new Coins(scene.world, ghost ? 40 : 260, 0.2);
    const glow = (o: number) => new THREE.MeshBasicMaterial({ color: '#ffe2a0', transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); this.boom = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), glow(0.9)); this.wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 64).rotateX(-Math.PI / 2), glow(0.9)); this.boom.visible = this.wave.visible = false;
    if (!ghost) { this.inner.add(this.stars); scene.scene.add(this.ropes, this.tips, this.papers.mesh, this.coins.mesh, this.boom, this.wave); } else scene.scene.add(this.coins.mesh);
  }

  // ───────────── кадр ─────────────

  update(dt: number, t: number, f: MobFrame): void {
    if (f.act !== this.act) { this.act = f.act; this.at = f.actTime; } else this.at = Math.abs(this.at + dt - f.actTime) > 0.15 ? f.actTime : this.at + dt;
    this.coins.update(dt); this.papers.update(dt);
    if (this.dead >= 0) { this.explode(dt, t, f); return; }
    const [hype, turn, tilt, lean, flat] = f.p, { S, act, at: a, b } = this, u = this.hide.u, air = f.y > PIT.y + 0.5 && (act === BULL.FLOAT || act === BULL.SLAM || act === BULL.SPIT || act === BULL.POP || act === BULL.BURST) ? 1 : 0;
    bullShape(hype, flat, S);
    // Туша: дышит, дрожит, плющится о пол.
    const breath = Math.sin(t * 1.7) * 0.022 * (1 - clamp01(hype)), sq = this.squash.update(1, dt), jit = act === BULL.SWELL || act === BULL.BURST ? Math.sin(t * 46) * 0.05 * clamp01(a) : 0;
    u.uT.value = t; u.uK.value = clamp01(hype * 1.05); u.uR.value.set(S.rx * (1 + breath) * (2 - sq), S.ry * (1 - breath) * sq, S.rz * (1 + breath * 0.5) * (2 - sq)); u.uWob.value = 0.012 + 0.03 * clamp01(hype) + Math.abs(this.wob.update(0, dt)) * 0.12 + (act === BULL.POP ? 0.16 : 0) + jit; u.uFlash.value = damp(u.uFlash.value, 0, 13, dt); this.paint.flash.value = damp(this.paint.flash.value, 0, 13, dt); u.uHot.value = damp(u.uHot.value, f.flags & MOB.RAGE ? 0.5 + 0.25 * Math.sin(t * 6) : act === BULL.AIM || act === BULL.CHARGE ? 0.35 : act === BULL.BURST ? clamp01(a / 3) : 0, 5, dt);
    this.roll = damp(this.roll, act === BULL.POP ? 1 : 0, 6, dt); this.inner.rotation.set(-lean * 0.55, 0, this.roll * Math.sin(t * 8) * 0.7); this.inner.position.set(jit * 2, Math.max(0, Math.sin(this.way * 2)) * Math.min(0.7, f.speed * 0.04) * (1 - air), jit);
    this.body.position.set(0, S.y, 0);
    this.face(dt, t, f, turn, tilt, act, a); this.legs(dt, t, f, air, flat, act, a); this.back(dt, t, f, act, hype);
    this.shine(t, f); this.sounds(t, f, act);
  }

  private face(dt: number, t: number, f: MobFrame, turn: number, tilt: number, act: number, a: number): void {
    const { b, S } = this, stun = act === BULL.CRASH || act === BULL.DOWN ? 1 : 0; this.dizzy = damp(this.dizzy, stun, 5, dt); this.nod.update(0, dt);
    const wag = this.dizzy * Math.sin(t * 3.1) * 0.35, chew = act === BULL.EAT ? Math.abs(Math.sin(t * 9)) * 0.35 : 0, yaw = turn + wag;
    const x = -Math.sin(turn) * 1.4, y = S.headY + tilt * 1.2 + Math.sin(t * 1.7 + 0.6) * 0.09 + this.nod.x * 0.12 - chew * 0.4, z = S.headZ + (1 - Math.cos(turn)) * 1.4 - (act === BULL.HORN && a > 0.95 && a < 1.3 ? 1.2 : 0);
    const h = b.head; h.position.set(x, y, z); h.rotation.set(tilt * 0.42 - this.nod.x * 0.08 + (act === BULL.ROAR || act === BULL.SWELL ? 0.35 : 0) + (act === BULL.HORN ? -0.5 + 1.3 * smooth(0.95, 1.15, a) : 0), yaw * 0.9 + (act === BULL.HORN ? Math.sin(smooth(0.9, 1.35, a) * Math.PI * 2) * 0.7 : 0), wag * 0.5 + this.roll * Math.sin(t * 11) * 0.5, 'YXZ');
    const want = act === BULL.ROAR ? 0.75 + 0.2 * Math.sin(t * 30) : act === BULL.SWELL || act === BULL.BURST ? 0.8 : act === BULL.EAT ? chew * 1.6 : act === BULL.SPIT ? (a % 0.4 < 0.16 ? 0.9 : 0.25) : act === BULL.POP ? 0.9 : stun ? 0.4 + 0.1 * Math.sin(t * 2) : act === BULL.TALK ? 0.12 + Math.max(0, Math.sin(t * 13) * Math.sin(t * 3.7)) * 0.5 : 0.03; this.jaw = damp(this.jaw, want, 15, dt); b.jaw.rotation.x = -this.jaw * 0.8; b.ring.rotation.x = Math.sin(t * 2.3) * 0.12 + this.nod.v * 0.02 + (act === BULL.CHARGE ? 0.9 : 0); b.earL.rotation.set(0, 0.2, 0.25 + Math.sin(t * 2.9) * 0.09 - this.nod.v * 0.02); b.earR.rotation.set(0, -0.2, -0.25 - Math.sin(t * 2.6 + 1) * 0.09 + this.nod.v * 0.02);
    // Зрачки на нас; оглушённый — по кругу. Веки: довольный прищур, моргание, ярость.
    h.updateWorldMatrix(true, false); A.copy(f.eye).applyMatrix4(M4.copy(h.matrixWorld).invert()); const px = Math.max(-1, Math.min(1, A.x / Math.max(3, -A.z) * 1.6)) * 0.15, py = Math.max(-1, Math.min(1, (A.y - 0.3) / Math.max(3, -A.z) * 1.6)) * 0.14;
    this.blink -= dt; if (this.blink < -0.12) this.blink = 1.6 + Math.random() * 3; const shut = this.blink < 0 ? 1 : 0, angry = act === BULL.AIM || act === BULL.CHARGE || act === BULL.HORN || act === BULL.ROAR || f.flags & MOB.RAGE ? 1 : 0;
    for (const [s, p, l, w] of [[-1, 'pupL', 'lidL', 'browL'], [1, 'pupR', 'lidR', 'browR']] as const) { const r = this.rest.get(b[p])!; b[p].position.set(r.x + (stun ? Math.cos(t * 7 * s) * 0.15 : px), r.y + (stun ? Math.sin(t * 7 * s) * 0.15 : py), r.z); b[p].scale.setScalar(act === BULL.EAT || act === BULL.SWELL ? 1.4 : 1); b[l].rotation.x = shut ? -0.1 : stun ? 0.25 : 0.75 - angry * 0.1; const q = this.rest.get(b[w])!; b[w].position.y = q.y + (act === BULL.SWELL || act === BULL.POP ? 0.25 : -angry * 0.1); b[w].rotation.z = damp(b[w].rotation.z, s * (angry ? 0.42 : stun ? -0.3 : 0.08), 9, dt); }
    // Шея тянется от груди к затылку, на ней бабочка и кулон.
    A.set(0, S.y + S.ry * 0.3, -S.rz * 0.66); B.set(0, -0.1, 0.75).applyEuler(h.rotation).add(h.position); D.copy(B).sub(A); const len = Math.max(0.4, D.length()); b.neck.position.copy(A); b.neck.quaternion.setFromUnitVectors(UP, D.divideScalar(len)); b.neck.scale.set(1, len, 1); b.bow.position.copy(A).addScaledVector(D, len * 0.5); b.bow.position.y -= 1.05; b.bow.position.z -= 0.35; b.bow.rotation.set(-0.35, yaw * 0.4, 0); b.medal.position.set(0, S.y - S.ry * 0.12, -S.rz * 0.99); b.medal.rotation.set(0.25 + Math.sin(t * 2.2) * 0.12 + this.nod.x * 0.1, 0, Math.sin(t * 1.8) * 0.12);
  }

  private legs(dt: number, t: number, f: MobFrame, air: number, flat: number, act: number, a: number): void {
    const { S, b } = this; this.way += (f.speed / BULL_SIZE) * dt * 0.62; const gait = Math.min(1, f.speed / 3) * (1 - air), stride = Math.min(1.7, (f.speed / BULL_SIZE) * 0.16), run = f.speed > 9 ? 1 : 0;
    FEET.forEach(([sx, sz], i) => {
      const hip = A.set(sx * S.rx * 0.62, S.y - S.ry * 0.4, sz < 0 ? -S.rz * 0.5 : S.rz * 0.58), ph = this.way * 2 + (run ? (sz < 0 ? 0 : Math.PI * 0.85) + (sx < 0 ? 0 : 0.5) : (sx * sz > 0 ? 0 : Math.PI)), T = W;
      if (air) T.set(hip.x + sx * 0.35 + Math.sin(t * 2.1 + i * 1.7) * 0.4, hip.y - 3.0 + Math.sin(t * 2.7 + i) * 0.35, hip.z + Math.cos(t * 1.9 + i * 2) * 0.7);
      else {
        T.set(sx * Math.max(1.35, S.rx * 0.6), 0, hip.z * 0.95 + sz * 0.1); T.z += Math.cos(ph) * stride * gait; T.y += Math.max(0, Math.sin(ph)) * (0.35 + 0.05 * f.speed) * gait;
        if (act === BULL.AIM && i === 1) { const k = (a * 1.7) % 1; T.z += -0.9 + k * 1.9; T.y += Math.sin(Math.min(1, k * 2.2) * Math.PI) * 0.9 * (k < 0.45 ? 1 : 0); }
        if (act === BULL.STOMP && sz < 0) T.y += 3.2 * Math.sin(clamp01((a % 1.23) / 0.72) * Math.PI) * ((a % 1.23) < 0.72 ? 1 : 0);
        if (flat > 0.01) { T.x += sx * 2.3 * flat; T.y += 0.35 * flat; T.z += sz * 0.9 * flat; }
        if (act === BULL.POP) T.set(hip.x + sx * 1.8 + Math.sin(t * 17 + i) * 0.8, hip.y - 2 + Math.cos(t * 19 + i * 2) * 1.2, hip.z + Math.sin(t * 15 + i) * 1.1);
      }
      const F = this.foot[i]!; if (!this.placed) F.copy(T); F.x = damp(F.x, T.x, 16, dt); F.y = damp(F.y, T.y, 20, dt); F.z = damp(F.z, T.z, 16, dt);
      this.limb(b[`thigh${i as 0}`], b[`shin${i as 0}`], hip, F, sz);
    });
    this.placed = true; const beat = Math.floor((this.way * 2) / Math.PI); if (beat !== this.step && gait > 0.3 && !this.ghost) { this.step = beat; this.scene.audio.play('land', { at: [f.x, f.y, f.z], vol: run ? 0.8 : 0.45, pitch: run ? 0.55 : 0.42 }); this.scene.shake([f.x, f.y, f.z], run ? 0.3 : 0.12); this.scene.fx.burst('land', K.set(f.x, f.y + 0.2, f.z), '#ffd98a'); }
  }
  /** Два звена до цели; колено передних гнётся вперёд, задних назад. */
  private limb(up: THREE.Bone, low: THREE.Bone, hip: THREE.Vector3, foot: THREE.Vector3, bend: number): void {
    D.copy(foot).sub(hip); const d = Math.max(0.5, D.length()), str = Math.max(1, d / ((THIGH + SHIN) * 0.99)), L1 = THIGH * str, L2 = SHIN * str; D.divideScalar(d);
    const c = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))), s = L1 * Math.sqrt(1 - c * c); N.set(0, 0.15, bend); N.addScaledVector(D, -N.dot(D)).normalize(); K.copy(hip).addScaledVector(D, L1 * c).addScaledVector(N, s);
    up.position.copy(hip); up.quaternion.setFromUnitVectors(DOWN, B.copy(K).sub(hip).normalize()); up.scale.set(1, str, 1); low.position.copy(K); low.quaternion.setFromUnitVectors(DOWN, B.copy(foot).sub(K).normalize()); low.scale.set(1, str, 1);
  }

  /** Хвост-график, люк, пружина и сердце. */
  private back(dt: number, t: number, f: MobFrame, act: number, hype: number): void {
    const { S, b } = this, mad = act === BULL.POP ? 1 : 0; b.tail0.position.set(0, S.y + S.ry * 0.42, S.rz * 0.9); for (let i = 0; i < TAILS; i++) { const o = b[`tail${i}`]; o.rotation.set((i ? (i % 2 ? -0.75 : 0.62) : -0.35) * (1 - mad * 0.6) + Math.sin(t * 2 + i) * 0.06, Math.sin(t * (2.2 + mad * 14) - i * 0.6) * (0.16 + mad * 0.4), 0); }
    this.open = damp(this.open, f.flags & MOB.OPEN ? 1 : 0, f.flags & MOB.OPEN ? 9 : 14, dt); const k = this.open, top = S.y + S.ry * 0.97, y = top + (S.heartY - top) * ease.elastic(clamp01(k)) + Math.sin(t * 5) * 0.12 * k, beat = 1 + 0.12 * Math.max(0, Math.sin(t * 9)) + 0.07 * Math.max(0, Math.sin(t * 9 - 0.8)), on = k > 0.03;
    b.hatch.position.set(0, top - 0.06 * (1 + hype), S.heartZ - 0.9); b.hatch.rotation.x = -k * 2.1; b.heart.visible = true; b.heart.position.set(Math.sin(t * 3.3) * 0.25 * k, on ? y : S.y, S.heartZ); b.heart.scale.setScalar(on ? beat * k : 0.001); b.heart.rotation.set(0, t * 1.5, Math.sin(t * 3.3) * 0.2); b.coil.position.set(0, top - 0.5, S.heartZ); D.copy(b.heart.position).sub(b.coil.position); const L = Math.max(0.01, D.length() - 0.9 * k); b.coil.quaternion.setFromUnitVectors(UP, D.normalize()); b.coil.scale.set(on ? 1 : 0.001, on ? L : 0.001, on ? 1 : 0.001);
  }

  // ───────────── канаты, звёзды, звук ─────────────

  private shine(t: number, f: MobFrame): void {
    if (this.ghost) return; const { stars, ropes, tips, S } = this, bits = Math.round(f.p[5]), dizzy = this.dizzy > 0.05;
    stars.visible = dizzy; if (dizzy) { const h = this.b.head.position; for (let i = 0; i < 7; i++) { const a = t * 2.6 + i * 0.9; stars.setMatrixAt(i, M4.compose(A.set(h.x + Math.sin(a) * 2.2, h.y + 3.0 + Math.sin(t * 3 + i) * 0.25, h.z + Math.cos(a) * 2.2), Q.setFromAxisAngle(UP, a * 2), SC.setScalar(this.dizzy))); } stars.instanceMatrix.needsUpdate = true; }
    ropes.visible = tips.visible = bits > 0; if (!bits) return;
    HARPOONS.forEach((h, i) => { const on = (bits >> i) & 1; A.set(h.x, PIT.y + ROPE_H, h.z); B.set(f.x, f.y + S.y * BULL_SIZE, f.z); D.copy(B).sub(A); const d = D.length(), L = on ? Math.max(1, d - Math.min(S.rx, S.ry) * BULL_SIZE * 0.92) : 0.001; D.divideScalar(d); Q.setFromUnitVectors(UP, D); const shake = Math.sin(t * 40 + i) * 0.03; A.x += shake; ropes.setMatrixAt(i, M4.compose(A, Q, SC.set(on ? 1 : 0, L, on ? 1 : 0))); tips.setMatrixAt(i, M4.compose(B.copy(A).addScaledVector(D, L), Q, SC.setScalar(on ? 1 : 0.0001))); }); ropes.instanceMatrix.needsUpdate = tips.instanceMatrix.needsUpdate = true;
  }
  private spot(o: THREE.Object3D, x = 0, y = 0, z = 0): V3 { o.updateWorldMatrix(true, false); K.set(x, y, z).applyMatrix4(o.matrixWorld); return [K.x, K.y, K.z]; }
  private sounds(t: number, f: MobFrame, act: number): void {
    if (this.ghost) return; const { audio, fx } = this.scene; if (act === BULL.POP) { audio.loop('wind', 'vc-bull', { at: [f.x, f.y + 4, f.z], vol: 1, pitch: 1.7 + Math.sin(t * 9) * 0.35 }); const p = this.spot(this.b.tail0); fx.trail('rocket', K.set(p[0], p[1], p[2]), 0.016); }
    else if (act === BULL.SWELL || act === BULL.BURST) audio.loop('jet', 'vc-bull', { at: [f.x, f.y + 4, f.z], vol: 0.8, pitch: 0.5 + Math.min(1.3, this.at * 0.4) }); else if (act === BULL.FLOAT) audio.loop('wind', 'vc-bull', { at: [f.x, f.y + 4, f.z], vol: 0.5, pitch: 0.6 });
  }

  play(what: string, p?: V3): void {
    if (this.dead >= 0) return; const { audio, fx, physics, shake } = this.scene, { b } = this, c = this.spot(this.body), h = this.spot(b.head);
    switch (what) {
      case 'hurt': case 'crit': this.nod.kick(what === 'crit' ? 5 : 2); this.wob.kick(1.2); return;
      case 'shield': this.wob.kick(2.2); if (p) audio.play('shieldHit', { at: p, vol: 0.5, pitch: 0.55 }); return;
      case 'paw': audio.play('charge', { at: c, vol: 0.9, pitch: 0.6 }); for (let i = 0; i < 3; i++) fx.trail('chunk', K.set(...this.spot(b.shin1, 0, -SHIN, 0)), 0.1); return;
      case 'charge': audio.play('bossRoar', { at: h, vol: 0.9, pitch: 1.15 }); shake(c, 0.4); return; case 'skid': audio.play('slam', { at: c, vol: 0.6, pitch: 0.9 }); this.squash.kick(-3); for (let i = 0; i < 4; i++) fx.trail('chunk', K.set(c[0] + i - 2, c[1] - 4.6 * BULL_SIZE, c[2]), 0.12); return;
      case 'crash': audio.play('slam', { at: c, vol: 1, pitch: 0.55 }); audio.play('propBreak', { at: p ?? c, vol: 1, pitch: 0.5 }); shake(c, 1); this.squash.kick(-9); this.nod.kick(-12); if (p) fx.explosion('chunk', p, [0, 1, 0]); return;
      case 'stomp': audio.play('slam', { at: c, vol: 0.9, pitch: 0.75 }); shake(c, 0.6); this.squash.kick(-4); this.coins.burst([c[0], PIT.y + 0.5, c[2]], 26, 6, 7); return;
      case 'horn': audio.play('swingHeavy', { at: h, vol: 1, pitch: 0.5 }); shake(h, 0.4); return; case 'spit': audio.play('coin', { at: h, vol: 1, pitch: 0.7 }); this.nod.kick(6); return;
      case 'roar': audio.play('bossRoar', { at: h, vol: 1, pitch: 0.95 }); shake(h, 0.7); return; case 'offended': audio.play('yell', { at: h, vol: 1, pitch: 0.6 }); this.nod.kick(-8); return;
      case 'munch': audio.play('eat', { at: h, vol: 1, pitch: 0.55 }); audio.play('coin', { at: h, vol: 0.7, pitch: 1.2 }); if (p) this.coins.burst(p, 16, 6, 3.4, 1.8); return;
      case 'choke': audio.play('mobHit', { at: h, vol: 1, pitch: 0.5 }); for (let i = 0; i < 30; i++) this.coins.toss(h[0], h[1], h[2], (Math.random() - 0.5) * 7, 3 + Math.random() * 6, (Math.random() - 0.5) * 7, 2.6, PIT.y); this.nod.kick(12); return;
      case 'swell': audio.play('launch', { at: c, vol: 1, pitch: 0.45 }); audio.play('bossRoar', { at: h, vol: 0.8, pitch: 1.35 }); this.wob.kick(4); return; case 'rise': audio.play('launch', { at: c, vol: 0.8, pitch: 0.7 }); return; case 'rain': audio.play('coin', { at: c, vol: 1, pitch: 0.6 }); this.coins.burst(c, 60, 9, 9); return;
      case 'slam': audio.play('slam', { at: c, vol: 1, pitch: 0.5 }); shake(c, 1); this.squash.x = 0.62; this.wob.kick(8); this.coins.burst([c[0], PIT.y + 0.6, c[2]], 60, 8, 10); if (p) { fx.explosion('chunk', [p[0] + 3, p[1] + 0.3, p[2]], [0, 1, 0]); fx.explosion('chunk', [p[0] - 3, p[1] + 0.3, p[2]], [0, 1, 0]); } return;
      case 'hooked': audio.play('shock', { at: c, vol: 1, pitch: 0.7 }); this.wob.kick(6); return; case 'pop': audio.play('explosion', { at: c, vol: 1, pitch: 1.5 }); audio.play('tilt', { at: c, vol: 1, pitch: 0.6 }); this.hide.u.uFlash.value = 1.2; this.wob.kick(12); shake(c, 0.7); this.coins.burst(c, 90, 9, 11, 4); for (let i = 0; i < 3; i++) fx.burst('confetti', K.set(c[0] + i - 1, c[1], c[2])); return;
      case 'fall': audio.play('slam', { at: c, vol: 1, pitch: 0.45 }); audio.play('sad', { at: c, vol: 0.8, pitch: 0.7 }); this.squash.x = 0.5; shake(c, 0.9); this.coins.burst([c[0], PIT.y + 0.6, c[2]], 50, 7, 8); physics.debris('bolt', c, [2, 6, 2], 8); return;
    }
  }
  flash(k: number): void { this.paint.flash.value = Math.max(this.paint.flash.value, k * 0.2); this.hide.u.uFlash.value = Math.max(this.hide.u.uFlash.value, k * 0.13); }

  // ───────────── взрыв пузыря ─────────────

  die(): number {
    this.dead = 0; this.fly.length = 0; const c = this.spot(this.body); this.boom.position.set(...c); this.wave.position.set(c[0], PIT.y + 0.4, c[2]); return DEATH;
  }
  private explode(dt: number, t: number, f: MobFrame): void {
    const was = this.dead; this.dead += dt; const k = this.dead, { S, b, scene } = this, u = this.hide.u; u.uT.value = t;
    if (k < 0.5) { const q = k / 0.5; bullShape(1.7 + q * 0.5, 0, S); u.uK.value = 1; u.uR.value.set(S.rx, S.ry, S.rz); u.uWob.value = 0.05 + q * 0.1; u.uFlash.value = q * q * 2.4; this.body.position.y = S.y; this.legs(dt, t, f, 1, 0, BULL.BURST, 3); this.face(dt, t, f, 0, 0.8, BULL.BURST, 3); return; }
    if (was < 0.5) {
      const c = this.spot(this.body), { audio, fx } = scene; this.body.visible = false; b.neck.scale.setScalar(0.001); b.coil.scale.setScalar(0.001); this.papers.start(c, PIT.y); this.coins.burst(c, 240, 13, 15, 6); this.boom.visible = this.wave.visible = true; audio.play('bossDie', { at: c, vol: 1, pitch: 1.1 }); audio.play('explosion', { at: c, vol: 1, pitch: 0.6 }); scene.shake(c, 1);
      for (let i = 0; i < 6; i++) { const a = i * 1.047; fx.explosion(i % 2 ? 'rocket' : 'bomb', [c[0] + Math.sin(a) * 3, c[1] + (i % 3) - 1, c[2] + Math.cos(a) * 3], [0, 1, 0]); fx.burst('confetti', K.set(c[0] + Math.sin(a) * 6, c[1] + 2, c[2] + Math.cos(a) * 6)); }
      // Детали разлетаются каждая сама: голова в цилиндре — выше всех.
      const toss = (n: BullBone, r: number, vy: number, v: number) => { const o = b[n], a = Math.random() * 6.283; this.fly.push({ b: o, v: new THREE.Vector3(Math.sin(a) * v, vy, Math.cos(a) * v), w: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(9), r }); }; toss('head', 1.2, 17, 2.4); for (const i of [0, 1, 2, 3] as const) { toss(`thigh${i}`, 0.6, 9 + Math.random() * 5, 8); toss(`shin${i}`, 0.5, 8 + Math.random() * 7, 9); } toss('bow', 0.5, 14, 4); toss('medal', 0.3, 11, 5); toss('hatch', 0.4, 15, 7); toss('tail0', 0.4, 12, 6); toss('heart', 1.2, 12, 1); b.heart.scale.setScalar(1);
    }
    const q = clamp01((k - 0.5) / 0.55); this.boom.scale.setScalar(2 + ease.out(q) * 17); (this.boom.material as THREE.MeshBasicMaterial).opacity = 0.95 * (1 - q) ** 1.5; const r = clamp01((k - 0.5) / 1.5); this.wave.scale.setScalar(3 + ease.out(r) * 34); (this.wave.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - r); if (q >= 1) this.boom.visible = false; if (r >= 1) this.wave.visible = false;
    const floor = (PIT.y - this.root.position.y) / BULL_SIZE; for (const o of this.fly) { o.v.y -= 15 * dt; o.b.position.addScaledVector(o.v, dt); o.b.rotation.x += o.w.x * dt; o.b.rotation.y += o.w.y * dt; o.b.rotation.z += o.w.z * dt; if (o.b.position.y < floor + o.r) { o.b.position.y = floor + o.r; if (o.v.y < -3) scene.audio.play('land', { at: this.spot(o.b), vol: 0.6, pitch: 0.6 }); o.v.y *= -0.38; o.v.x *= 0.62; o.v.z *= 0.62; o.w.multiplyScalar(0.45); } }
  }

  dispose(): void {
    for (const m of this.meshes) m.skeleton.dispose(); this.paint.m.dispose(); this.hide.paint.dispose(); this.hide.depth.dispose(); this.papers.dispose(); this.coins.mesh.removeFromParent(); this.coins.dispose();
    for (const m of [this.ropes, this.tips, this.stars, this.boom, this.wave]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.removeFromParent(); }
  }
}
