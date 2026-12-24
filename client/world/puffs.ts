/**
 * Пыль, дым, искры и капли от битой мебели. Полёт каждой частицы считает видеокарта по времени рождения,
 * поэтому процессор трогает их один раз — при выбросе. Всё рисуется одним вызовом.
 */
import * as THREE from 'three';

const MAX = 640, STRIDE = 20;
/** 0 — мягкий клуб, 1 — искра вдоль скорости, 2 — капля. */
const PUFF = 0, SPARK = 1, DROP = 2;

const VERT = /* glsl */ `
uniform float uTime;
attribute vec4 aFrom; attribute vec4 aVel; attribute vec4 aLook; attribute vec4 aTint; attribute vec4 aMove;
varying vec2 vUv; varying vec4 vTint; varying vec3 vKind; varying float vUp;
void main() {
  float age = uTime - aFrom.w, life = aLook.x, k = age / life;
  vUv = position.xy * 2.0; vKind = vec3(aLook.w, aMove.w, clamp(k, 0.0, 1.0)); vTint = aTint; vUp = 1.0;
  if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  // С сопротивлением воздуха путь выходит на потолок, а не растёт вечно.
  float drag = aVel.w, run = drag > 0.0 ? (1.0 - exp(-drag * age)) / drag : age, slow = exp(-drag * age);
  vec3 p = aFrom.xyz + aVel.xyz * run; vec3 v = aVel.xyz * slow;
  p.y -= 0.5 * aMove.x * age * age; v.y -= aMove.x * age;
  if (aLook.w > 0.5 && p.y < aMove.y) { p.y = aMove.y + 0.012; v *= 0.05; }
  float size = mix(aLook.y, aLook.z, 1.0 - (1.0 - k) * (1.0 - k));
  vec3 mv = (viewMatrix * vec4(p, 1.0)).xyz;
  if (aLook.w > 0.5) {
    vec3 a = mat3(viewMatrix) * v; float len = length(a); vec3 d = len > 0.3 ? a / len : vec3(1.0, 0.0, 0.0), s = normalize(cross(d, mv));
    float reach = aLook.w < 1.5 ? max(size, len * aMove.z) : size * (1.0 + min(2.5, len * 0.35));
    mv += d * position.x * reach + s * position.y * size;
  } else {
    float r = aMove.w * 6.28 + age * (aMove.w - 0.5) * 1.6, c = cos(r), n = sin(r);
    vec2 o = mat2(c, n, -n, c) * position.xy * size; mv.xy += o;
    // Высота этой точки клуба над полом: у пола он тает, иначе плоскость срезала бы его по линейке.
    vUp = p.y + dot(viewMatrix[1].xy, o) - aMove.y;
    vTint.a *= smoothstep(0.1, 0.5 + size * 0.5, -mv.z);
  }
  gl_Position = projectionMatrix * vec4(mv, 1.0);
}`;

const FRAG = /* glsl */ `
varying vec2 vUv; varying vec4 vTint; varying vec3 vKind; varying float vUp;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main() {
  float k = vKind.z, a, add = 0.0; vec3 c = vTint.rgb;
  if (vKind.x < 0.5) {
    // Клуб: круг, изъеденный шумом; к концу жизни дыры съедают его целиком.
    vec2 q = vUv * 1.6 + vKind.y * 57.0;
    float n = noise(q * 1.3) * 0.6 + noise(q * 2.9) * 0.4, d = length(vUv);
    a = smoothstep(0.0, 0.42, 1.0 - d - (n - 0.42) * 0.75 - k * 0.3) * (1.0 - smoothstep(0.35, 1.0, k)) * smoothstep(0.0, 0.06, k) * smoothstep(0.0, 0.2, vUp);
    c *= 0.78 + 0.34 * smoothstep(-0.7, 0.8, vUv.y + (n - 0.5) * 1.2);
  } else if (vKind.x < 1.5) {
    float w = 1.0 - abs(vUv.y), t = 0.5 + vUv.x * 0.5;
    a = w * w * smoothstep(0.0, 0.7, t) * smoothstep(1.0, 0.92, t) * (1.0 - k * k * k); add = 0.85;
    c = mix(c, vec3(1.6, 1.45, 1.1), smoothstep(0.45, 1.0, t * w) * (1.0 - k)) * 1.8;
  } else {
    float d = length(vUv); a = smoothstep(1.0, 0.7, d) * (1.0 - smoothstep(0.75, 1.0, k));
    c += 0.5 * smoothstep(0.45, 0.1, length(vUv - vec2(-0.3, 0.35)));
  }
  a *= vTint.a;
  if (a < 0.004) discard;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - add));
}`;

const rnd = (a: number, b: number) => a + Math.random() * (b - a), sym = (k: number) => (Math.random() * 2 - 1) * k;
const color = new THREE.Color(), v = new THREE.Vector3();

export class Puffs {
  readonly mesh: THREE.Mesh;
  /** Доля частиц по качеству графики. */
  amount = 1;
  private readonly data = new Float32Array(MAX * STRIDE);
  private readonly buffer = new THREE.InstancedInterleavedBuffer(this.data, STRIDE, 1);
  private readonly material: THREE.ShaderMaterial;
  private next = 0;
  private now = 0;
  private until = -1;

  constructor() {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1);
    g.setIndex(q.index); g.setAttribute('position', q.getAttribute('position')); g.instanceCount = MAX;
    ['aFrom', 'aVel', 'aLook', 'aTint', 'aMove'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buffer, 4, i * 4)));
    this.data.fill(-1e9);
    this.buffer.setUsage(THREE.DynamicDrawUsage);
    this.material = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, premultipliedAlpha: true, depthWrite: false });
    this.mesh = new THREE.Mesh(g, this.material);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 19; this.mesh.visible = false; this.mesh.name = 'puffs';
  }

  update(dt: number): void {
    this.now += dt; this.material.uniforms.uTime.value = this.now;
    this.mesh.visible = this.now < this.until;
  }

  private emit(kind: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, s0: number, s1: number, alpha: number, grav: number, drag: number, floor: number, stretch = 0, delay = 0): void {
    const i = this.next, o = i * STRIDE, d = this.data;
    this.next = (i + 1) % MAX;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = this.now + delay; d[o + 4] = vx; d[o + 5] = vy; d[o + 6] = vz; d[o + 7] = drag;
    d[o + 8] = life; d[o + 9] = s0; d[o + 10] = s1; d[o + 11] = kind; d[o + 12] = color.r; d[o + 13] = color.g; d[o + 14] = color.b; d[o + 15] = alpha;
    d[o + 16] = grav; d[o + 17] = floor; d[o + 18] = stretch; d[o + 19] = Math.random();
    this.until = Math.max(this.until, this.now + delay + life);
    this.buffer.addUpdateRange(o, STRIDE); this.buffer.needsUpdate = true;
  }
  private count(n: number): number { return Math.floor(n * this.amount + Math.random()); }

  /** Облако пыли из объёма с полуразмерами h; dir — куда его несёт, floor — высота пола под ним. */
  dust(p: THREE.Vector3, h: THREE.Vector3, dir: THREE.Vector3, hex: string, n: number, size: number, floor: number): void {
    for (let i = this.count(n); i > 0; i--) {
      color.set(hex).offsetHSL(0, 0, sym(0.05));
      v.set(sym(1), sym(1), sym(1)); const s = size * rnd(0.65, 1.3);
      this.emit(PUFF, p.x + v.x * h.x, p.y + v.y * h.y, p.z + v.z * h.z, dir.x * rnd(0.2, 0.7) + v.x * 1.5, dir.y * rnd(0.1, 0.5) + rnd(0.1, 1.1), dir.z * rnd(0.2, 0.7) + v.z * 1.5, rnd(0.6, 1.4), s * 0.35, s * 1.25, rnd(0.3, 0.6), -0.12, 2.6, floor, 0, rnd(0, 0.07));
    }
  }
  sparks(p: THREE.Vector3, dir: THREE.Vector3, n: number, power: number, floor: number, hex = '#ffb21c'): void {
    for (let i = this.count(n); i > 0; i--) {
      color.set(i % 4 ? hex : '#8ff0ff'); v.set(sym(1), sym(1), sym(1)).normalize();
      this.emit(SPARK, p.x + v.x * 0.03, p.y + v.y * 0.03, p.z + v.z * 0.03, dir.x + v.x * power * rnd(0.3, 1), dir.y + Math.abs(v.y) * power * rnd(0.4, 1.1), dir.z + v.z * power * rnd(0.3, 1), rnd(0.25, 0.75), 0.026, 0.008, 1, 9, 1.4, floor, 0.045);
    }
    color.set('#fff0c0'); this.emit(PUFF, p.x, p.y, p.z, 0, 0, 0, 0.1, 0.12, 0.3, 0.9, 0, 0, -1e6);
  }
  smoke(p: THREE.Vector3, hex: string, size: number): void {
    color.set(hex); this.emit(PUFF, p.x + sym(0.04), p.y, p.z + sym(0.04), sym(0.12), rnd(0.35, 0.6), sym(0.12), rnd(1.3, 2.4), size * 0.3, size, rnd(0.35, 0.6), -0.1, 0.5, -1e6);
  }
  drops(p: THREE.Vector3, dir: THREE.Vector3, n: number, spread: number, floor: number, hex = '#8fdcff'): void {
    for (let i = this.count(n); i > 0; i--) {
      color.set(hex); v.set(sym(1), sym(1), sym(1)); const s = rnd(0.018, 0.05);
      this.emit(DROP, p.x, p.y, p.z, dir.x * rnd(0.6, 1.2) + v.x * spread, dir.y * rnd(0.6, 1.2) + v.y * spread * 0.6, dir.z * rnd(0.6, 1.2) + v.z * spread, rnd(0.6, 1.1), s, s * 0.8, 0.9, 11, 0.1, floor);
    }
  }
  clear(): void { for (let i = 0; i < MAX; i++) this.data[i * STRIDE + 3] = -1e9; this.buffer.clearUpdateRanges(); this.buffer.needsUpdate = true; this.until = -1; }
  dispose(): void { this.mesh.geometry.dispose(); this.material.dispose(); }
}
