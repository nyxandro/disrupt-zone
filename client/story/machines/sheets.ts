/**
 * Свет и плёнки механизмов: лучи, поля, стёкла, пламя, стрелки, экраны. Каждый кадр механизмы заново кладут
 * нужные листы, а рисуются они все одним вызовом: что именно на листе — решает номер вида в шейдере.
 */
import * as THREE from 'three';
import { artTexture } from './art';
import { FRAG, K, VERT, type Kind } from './sheetShader';

export { K, type Kind };
const STRIDE = 20, MAX = 2400;
type V = { x: number; y: number; z: number };

export class Sheets {
  readonly mesh: THREE.Mesh;
  /** Где глаз игрока: известно с прошлого кадра. До первого кадра — нигде, и всё считается близким. */
  readonly eye = new THREE.Vector3(NaN, NaN, NaN);
  private readonly d = new Float32Array(MAX * STRIDE);
  private readonly buffer = new THREE.InstancedInterleavedBuffer(this.d, STRIDE, 1);
  private readonly geometry = new THREE.InstancedBufferGeometry();
  private readonly time: THREE.IUniform<number> = { value: 0 };
  private n = 0;

  constructor() {
    const quad = new THREE.PlaneGeometry(1, 1), g = this.geometry;
    g.setIndex(quad.index); g.setAttribute('position', quad.getAttribute('position'));
    this.buffer.setUsage(THREE.DynamicDrawUsage);
    ['aO', 'aX', 'aY', 'aC', 'aK'].forEach((name, i) => g.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buffer, 4, i * 4)));
    g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ uniforms: { uTime: this.time, uArt: { value: artTexture() } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 12; this.mesh.name = 'machine-light';
    this.mesh.onBeforeRender = (_r, _s, cam) => { this.eye.setFromMatrixPosition(cam.matrixWorld); };
  }

  begin(t: number): void { this.n = 0; this.time.value = t % 600; }
  end(): void { this.geometry.instanceCount = this.n; if (this.n) { this.buffer.clearUpdateRanges(); this.buffer.addUpdateRange(0, this.n * STRIDE); this.buffer.needsUpdate = true; } }

  private put(kind: Kind, mode: number, ox: number, oy: number, oz: number, xx: number, xy: number, xz: number, yx: number, yy: number, yz: number, pull: number, c: THREE.Color, k: number, a: number, k0: number, k1: number, k2: number, k3: number): void {
    // Лишнее просто не видно: переполнение значит, что листов и так больше, чем можно разглядеть.
    if (this.n >= MAX) return;
    const d = this.d, o = this.n++ * STRIDE;
    d[o] = ox; d[o + 1] = oy; d[o + 2] = oz; d[o + 3] = kind;
    d[o + 4] = xx; d[o + 5] = xy; d[o + 6] = xz; d[o + 7] = mode;
    d[o + 8] = yx; d[o + 9] = yy; d[o + 10] = yz; d[o + 11] = pull;
    d[o + 12] = c.r * k; d[o + 13] = c.g * k; d[o + 14] = c.b * k; d[o + 15] = a;
    d[o + 16] = k0; d[o + 17] = k1; d[o + 18] = k2; d[o + 19] = k3;
  }

  /** Лист с центром в o и полными сторонами X и Y. bright — яркость цвета, a — плотность, k0..k3 — настройки вида. */
  plane(kind: Kind, o: V, x: V, y: V, c: THREE.Color, bright = 1, a = 1, k0 = 0, k1 = 0, k2 = 0, k3 = 0, pull = 0): void { this.put(kind, 0, o.x, o.y, o.z, x.x, x.y, x.z, y.x, y.y, y.z, pull, c, bright, a, k0, k1, k2, k3); }
  /** Лежит на полу лицом вверх: w вдоль x мира, d вдоль z; верх рисунка смотрит в -z, повёрнутый на yaw. */
  floor(kind: Kind, x: number, y: number, z: number, w: number, d: number, yaw: number, c: THREE.Color, bright = 1, a = 1, k0 = 0, k1 = 0, k2 = 0, k3 = 0): void {
    const s = Math.sin(yaw), q = Math.cos(yaw);
    this.put(kind, 0, x, y, z, q * w, 0, -s * w, -s * d, 0, -q * d, 0.03, c, bright, a, k0, k1, k2, k3);
  }
  /** Лента из a в b, повёрнутая к глазу: лучи, молнии, пламя. */
  ribbon(kind: Kind, a: V, b: V, width: number, c: THREE.Color, bright = 1, alpha = 1, k0 = 0, k1 = 0, k2 = 0, k3 = 0, pull = 0): void {
    this.put(kind, 1, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, b.x - a.x, b.y - a.y, b.z - a.z, width, 0, 0, pull, c, bright, alpha, k0, k1, k2, k3);
  }
  /** Лицом к глазу. */
  face(kind: Kind, x: number, y: number, z: number, w: number, h: number, c: THREE.Color, bright = 1, a = 1, k0 = 0, k1 = 0, k2 = 0, k3 = 0, pull = 0): void { this.put(kind, 2, x, y, z, w, 0, 0, h, 0, 0, pull, c, bright, a, k0, k1, k2, k3); }
  glow(x: number, y: number, z: number, size: number, c: THREE.Color, bright = 1, a = 1, pull = 0): void { this.put(K.glow, 2, x, y, z, size, 0, 0, size, 0, 0, pull, c, bright, a, 0, 0, 0, 0); }

  dispose(): void { this.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
