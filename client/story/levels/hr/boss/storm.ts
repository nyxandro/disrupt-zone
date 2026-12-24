/** Что летает вокруг Генеральной: бумажная метель, исполинские печати с потолка и щит-улыбка. Всё — в мировых координатах, по одному-три вызова. */
import * as THREE from 'three';
import type { V3 } from '../../../../../shared/protocol';
import { OFFICE } from '../../../../../shared/story/levels/hr/plan';
import { canvasTexture, clamp01, damp } from '../../../../gfx/kit';
import { Builder } from '../../../../world/props/build';
import * as F from '../../../../world/props/forms';
import { ratio, tagArt } from '../art';
import { C, ringForm } from '../props/kit';
import { smile } from '../skins';

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), K = new THREE.Color(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const TINT = ['#ffffff', '#ffffff', '#ffd9e6', '#fff0c8', '#d6fff2'];
const FLOOR = OFFICE.y + 0.03;

/** Лист летит, порхает, ложится на пол и тает. orbit > 0 — кружит вихрем вокруг оси. */
export class Papers {
  readonly mesh: THREE.InstancedMesh;
  private static readonly N = 280; private static readonly W = 12;
  /** x y z vx vy vz age life size spin orbit seed */
  private readonly d = new Float32Array(Papers.N * Papers.W);
  private next = 0; private live = 0; private readonly axis: [number, number] = [0, 0];
  constructor() {
    // Две стороны с верной развёрткой: на обороте надпись не должна читаться зеркально.
    const reg = tagArt('refused'), w = 0.72, h = w * ratio('refused'), pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (const q of [1, -1]) { const o = pos.length / 3; for (const y of [-1, 1]) for (const x of [-1, 0, 1]) { pos.push((x * q * w) / 2, (y * h) / 2, x ? -0.03 : 0.05); uv.push(reg.u0 + ((reg.u1 - reg.u0) * (x + 1)) / 2, reg.v0 + ((reg.v1 - reg.v0) * (y + 1)) / 2); } for (const a of [0, 1]) idx.push(o + a, o + a + 1, o + a + 4, o + a, o + a + 4, o + a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = reg.mat.clone() as THREE.MeshStandardMaterial; m.emissive = new THREE.Color('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = 0.16;
    this.mesh = new THREE.InstancedMesh(g, m, Papers.N); this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Papers.N * 3), 3);
    for (let i = 0; i < Papers.N; i++) { this.mesh.setMatrixAt(i, ZERO); this.mesh.setColorAt(i, K.set(TINT[i % TINT.length]!)); }
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.name = 'hr-papers';
  }
  throw(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size = 1, orbit = 0): void {
    const i = this.next; this.next = (i + 1) % Papers.N; this.d.set([x, y, z, vx, vy, vz, 0, life, size, 3 + Math.random() * 6, orbit, Math.random() * 40], i * Papers.W); this.live = Math.max(this.live, life);
  }
  /** Сноп во все стороны. */
  burst(p: V3, n: number, power: number, up: number, size = 1): void { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, k = power * (0.35 + Math.random() * 0.65); this.throw(p[0] + Math.cos(a) * 0.5, p[1] + Math.random() * 0.4, p[2] + Math.sin(a) * 0.5, Math.cos(a) * k, up * (0.5 + Math.random() * 0.6), Math.sin(a) * k, 2.2 + Math.random() * 1.6, size * (0.7 + Math.random() * 0.6)); } }
  /** Вихрь: n листов на высоте y вокруг оси. */
  swirl(x: number, z: number, y: number, r: number, n: number): void { this.axis[0] = x; this.axis[1] = z; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = r * (0.6 + Math.random() * 0.7), w = 2.1 + Math.random() * 0.8; this.throw(x + Math.cos(a) * q, y + (Math.random() - 0.5) * 1.6, z + Math.sin(a) * q, -Math.sin(a) * q * w, 1.6 + Math.random() * 3.2, Math.cos(a) * q * w, 2.6 + Math.random() * 1.8, 0.8 + Math.random() * 0.7, w); } }
  update(dt: number): void {
    if (this.live <= 0) { this.mesh.visible = false; return; }
    this.live -= dt; this.mesh.visible = true; const { d, mesh } = this;
    for (let i = 0; i < Papers.N; i++) {
      const o = i * Papers.W, life = d[o + 7]!; if (life <= 0) continue;
      const age = (d[o + 6]! += dt); if (age >= life) { d[o + 7] = 0; mesh.setMatrixAt(i, ZERO); continue; }
      const w = d[o + 10]!, seed = d[o + 11]!, down = d[o + 1]! <= FLOOR;
      if (w > 0) { d[o + 3]! -= (d[o]! - this.axis[0]) * w * w * dt; d[o + 5]! -= (d[o + 2]! - this.axis[1]) * w * w * dt; } else {
        const drag = Math.exp(-dt * 1.5); d[o + 3]! *= drag; d[o + 5]! *= drag; d[o + 4] = Math.max(-2.1, d[o + 4]! - 7.5 * dt);
        if (!down) { d[o + 3]! += Math.sin(age * 5 + seed) * 5 * dt; d[o + 5]! += Math.cos(age * 4.3 + seed) * 5 * dt; } else { d[o + 3] = d[o + 5] = 0; }
      }
      d[o]! += d[o + 3]! * dt; d[o + 1] = Math.max(FLOOR, d[o + 1]! + d[o + 4]! * dt); d[o + 2]! += d[o + 5]! * dt;
      const a = down ? 0 : age * d[o + 9]!, s = d[o + 8]! * Math.min(1, (life - age) * 2.5) * Math.min(1, age * 9 + 0.2);
      if (down) E.set(-Math.PI / 2, 0, seed); else E.set(a + seed, a * 0.7, Math.sin(a) * 0.8);
      mesh.setMatrixAt(i, M.compose(P.set(d[o]!, d[o + 1]! + (down ? (i % 9) * 0.003 : 0), d[o + 2]!), Q.setFromEuler(E), S.setScalar(s)));
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}

// ───────────────────────── Печати с потолка ─────────────────────────
interface Drop { x: number; z: number; t: number; fall: number; size: number; hit: boolean }
let mould: ReturnType<Builder['bake']> | undefined;
function stampParts() {
  if (mould) return mould;
  const b = new Builder(5, 0.8), o = { seg: 40, f: 'gloss' as const };
  b.cyl(2.3, 2.24, 0.34, '#e8123f', 0, 0.17, 0, { ...o, c: 0.05 }); b.cyl(2.42, 2.42, 0.62, C.gold, 0, 0.66, 0, { ...o, c: 0.08 }); b.add(F.turn([[0.001, 0], [1.9, 0], [1.75, 0.2], [0.9, 0.42], [0.42, 0.85], [0.36, 1.7], [0.5, 2.3], [0.86, 2.75], [0.95, 3.2], [0.72, 3.6], [0.001, 3.78]], 36), '#8a2338', 0, 0.96, 0, { f: 'gloss' });
  for (const [r, y] of [[1.86, 1.02], [0.46, 1.84], [0.56, 3.2]] as const) b.add(ringForm(r, 0.07, 40, 8), C.gold, 0, y, 0, { r: [Math.PI / 2, 0, 0], f: 'gloss' });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; b.in(Math.sin(a) * 2.36, 0.66, Math.cos(a) * 2.36, [0, a, 0], () => b.pic(1.2, 0.42, tagArt('refusedTag'), 0, 0, 0.075)); }
  return (mould = b.bake());
}
/** Зависает под потолком, целится и рушится ровно к удару. */
export class Stamps {
  readonly meshes: THREE.InstancedMesh[];
  private static readonly N = 10;
  private readonly drops: (Drop | null)[] = Array.from({ length: Stamps.N }, () => null);
  private busy = false;
  constructor(private readonly onHit: (p: V3, size: number) => void) {
    this.meshes = stampParts().map((p) => { const m = new THREE.InstancedMesh(p.geometry, p.material, Stamps.N); for (let i = 0; i < Stamps.N; i++) m.setMatrixAt(i, ZERO); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.visible = false; m.receiveShadow = true; m.name = 'hr-stamps'; return m; });
  }
  drop(p: V3, size: number, fall: number): void { const i = Math.max(0, this.drops.findIndex((d) => !d)); this.drops[i] = { x: p[0], z: p[2], t: 0, fall, size, hit: false }; this.busy = true; }
  update(dt: number): void {
    if (!this.busy) return;
    this.busy = false;
    for (let i = 0; i < Stamps.N; i++) {
      const d = this.drops[i]; if (!d) continue;
      d.t += dt; const q = d.t / d.fall, after = d.t - d.fall; let y = 0, sq = 1, s = d.size;
      if (q < 0.68) { const k = q / 0.68; y = 15.5 - 4.5 * k * (2 - k); s *= Math.min(1, k * 4); } else if (after < 0) { const k = (q - 0.68) / 0.32; y = 11 * (1 - k * k); } else if (after < 0.45) sq = 1 - 0.22 * Math.exp(-after * 14) * Math.cos(after * 40); else y = (after - 0.45) ** 2 * 46;
      if (after >= 0 && !d.hit) { d.hit = true; this.onHit([d.x, FLOOR, d.z], d.size); }
      if (y > 16 && after > 0) { this.drops[i] = null; for (const m of this.meshes) m.setMatrixAt(i, ZERO); this.busy = true; continue; }
      this.busy = true; M.makeRotationY(-Math.PI / 2 + Math.sin(d.x * 3 + d.z) * 0.3); M.scale(S.set(s / Math.sqrt(sq), s * sq, s / Math.sqrt(sq))); M.setPosition(d.x, OFFICE.y + y, d.z); for (const m of this.meshes) m.setMatrixAt(i, M);
    }
    for (const m of this.meshes) { m.visible = this.busy; m.instanceMatrix.needsUpdate = true; }
  }
  clear(): void { this.drops.fill(null); for (const m of this.meshes) { for (let i = 0; i < Stamps.N; i++) m.setMatrixAt(i, ZERO); m.instanceMatrix.needsUpdate = true; } }
  dispose(): void { for (const m of this.meshes) m.dispose(); }
}

// ───────────────────────── Щит-улыбка ─────────────────────────
const pattern = () => canvasTexture(512, 512, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3;
  // Соты, в каждой вторая улыбается.
  const r = 64; for (let j = -1; j < 7; j++) for (let i = -1; i < 6; i++) { const x = i * r * 1.732 * 0.77 + (j % 2 ? r * 0.667 : 0), y = j * r * 1.3333; g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283 + 0.5236; g.lineTo(x + Math.cos(a) * r * 0.77, y + Math.sin(a) * r * 0.89); } g.closePath(); g.stroke(); if ((i + j) % 2 === 0) smile(g, x, y, 34, 'rgba(255,255,255,.95)', 6); }
});
/** Купол перед Генеральной: у края ярче, от пули расходится кольцо. */
export class SmileShield {
  readonly mesh: THREE.Mesh;
  private readonly u = { uMap: { value: null as THREE.Texture | null }, uK: { value: 0 }, uT: { value: 0 }, uFear: { value: 0 }, uHits: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 9)) } };
  private next = 0;
  constructor() {
    const map = pattern(); map.wrapS = map.wrapT = THREE.RepeatWrapping; this.u.uMap.value = map;
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(5.6, 48, 28, 0, Math.PI * 2, 0, Math.PI * 0.72), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: this.u,
      vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; varying vec2 vU; void main(){ vP = position; vU = uv; vN = normalMatrix * normal; vec4 q = modelViewMatrix * vec4(position, 1.); vV = -q.xyz; gl_Position = projectionMatrix * q; }',
      fragmentShader: `uniform sampler2D uMap; uniform float uK, uT, uFear; uniform vec4 uHits[4]; varying vec3 vP; varying vec3 vN; varying vec3 vV; varying vec2 vU;
        void main(){ float rim = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.4), p = texture2D(uMap, vec2(vU.x * 7., vU.y * 3.6 + uT * .02)).r, wave = .5 + .5 * sin(vP.y * 1.6 - uT * 2.4), ring = 0., near = 0.;
          for (int i = 0; i < 4; i++) { float d = distance(vP, uHits[i].xyz), t = uHits[i].w; ring += smoothstep(.55, 0., abs(d - t * 7.)) * max(0., 1. - t * 1.7); near += smoothstep(2.6, 0., d) * max(0., 1. - t * 2.2); }
          float flick = 1. - uFear * step(.55, fract(sin(floor(uT * 17.) * 12.9) * 437.5)); vec3 c = mix(vec3(1., .25, .55), vec3(1., .78, .4), wave * .5 + .3 * rim);
          float a = (rim * .62 + p * (.05 + .07 * wave + near * .9 + ring * .8) + ring * .55) * uK * flick * smoothstep(-3.4, -1.2, vP.y); gl_FragColor = vec4(c * a * 1.5, a); }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; this.mesh.visible = false; this.mesh.name = 'hr-smile-shield';
  }
  hit(local: THREE.Vector3): void { local.sub(this.mesh.position).setLength(5.6); this.u.uHits.value[this.next = (this.next + 1) % 4]!.set(local.x, local.y, local.z, 0); }
  update(dt: number, t: number, on: boolean, fear: number): void {
    const u = this.u; u.uT.value = t; u.uK.value = damp(u.uK.value, on ? 1 : 0, on ? 5 : 9, dt); u.uFear.value = clamp01(fear); this.mesh.visible = u.uK.value > 0.01;
    for (const h of u.uHits.value) h.w += dt;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.u.uMap.value?.dispose(); }
}
