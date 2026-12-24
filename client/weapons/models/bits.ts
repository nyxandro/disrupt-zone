/** Повторяющиеся узлы оружия: рукоять, счётчик, лампочки-индикаторы, болтающийся провод. */
import * as THREE from 'three';
import { clamp01 } from '../../gfx/kit';
import { subRect } from './atlas';
import { Forge, FX, forged, part, uber, type Opt } from './forge';

/** Пистолетная рукоять вокруг начала координат, спусковая скоба и крючок. */
export function grip(f: Forge, color: string, trim: string) {
  f.box(0.036, 0.125, 0.05, 0.014, color, 0, -0.012, 0.008, { rx: -0.2, rough: 0.8 });
  f.box(0.04, 0.016, 0.056, 0.006, trim, 0, -0.072, 0.022, { rx: -0.2 });
  for (let i = 0; i < 3; i++) f.box(0.0385, 0.006, 0.04, 0, trim, 0, 0.012 - i * 0.022, 0.006 + i * 0.0045, { rx: -0.2 });
  f.slab([[-0.022, 0.05], [-0.022, 0.012], [-0.03, 0.004], [-0.07, 0.004], [-0.08, 0.014], [-0.08, 0.05], [-0.072, 0.05], [-0.072, 0.017], [-0.066, 0.012], [-0.034, 0.012], [-0.03, 0.017], [-0.03, 0.05]], 0.014, 0, trim);
  f.box(0.009, 0.03, 0.01, 0.003, '#ff3b47', 0, 0.032, -0.044, { rx: 0.25, glow: 0.4 });
}

/** Цифровое табло: лицом в +Z, меняет цифры правкой UV без перерисовки текстур. */
export class Counter {
  readonly mesh: THREE.Mesh;
  private shown = -1; private low = false;
  constructor(private digits: number, w: number, h: number, private on: string, private alarm = '#ff3b47') {
    const f = new Forge();
    for (let i = 0; i < digits; i++) f.decal('digits', w / digits, h, on, (i - (digits - 1) / 2) * (w / digits), 0, 0, { glow: FX.mask + 2.6 });
    this.mesh = part(f.build());
    this.mesh.castShadow = false;
    this.set(0, false);
  }
  set(v: number, low: boolean) {
    const n = Math.max(0, Math.min(10 ** this.digits - 1, Math.round(v)));
    if (n !== this.shown) {
      this.shown = n;
      const uv = this.mesh.geometry.getAttribute('uv') as THREE.BufferAttribute;
      let rest = n;
      for (let i = this.digits - 1; i >= 0; i--) {
        const r = subRect('digits', rest % 10, 0, 11, 1); rest = Math.floor(rest / 10);
        // Порядок вершин PlaneGeometry: верх-лево, верх-право, низ-лево, низ-право.
        uv.setXY(i * 4, r[0], r[3]); uv.setXY(i * 4 + 1, r[2], r[3]); uv.setXY(i * 4 + 2, r[0], r[1]); uv.setXY(i * 4 + 3, r[2], r[1]);
      }
      uv.needsUpdate = true;
    }
    if (low !== this.low) { this.low = low; paint(this.mesh.geometry, 0, this.digits * 4, low ? this.alarm : this.on); }
  }
  dispose() { this.mesh.geometry.dispose(); }
}

const TMP_C = new THREE.Color();
export function paint(g: THREE.BufferGeometry, from: number, count: number, color: string, glow?: number) {
  const c = g.getAttribute('color') as THREE.BufferAttribute;
  TMP_C.set(color);
  for (let i = from; i < from + count; i++) c.setXYZ(i, TMP_C.r, TMP_C.g, TMP_C.b);
  c.needsUpdate = true;
  if (glow !== undefined) {
    const m = g.getAttribute('aMat') as THREE.BufferAttribute;
    for (let i = from; i < from + count; i++) m.setZ(i, glow);
    m.needsUpdate = true;
  }
}

/** Ряд лампочек: горит столько, сколько осталось. */
export class Gauge {
  readonly mesh: THREE.Mesh;
  private shown = -1; private per: number;
  constructor(private n: number, shape: (f: Forge, i: number) => void, private on: (i: number) => string, private off = '#23263a', private glow = 2.2) {
    const f = new Forge();
    for (let i = 0; i < n; i++) shape(f, i);
    const g = f.build();
    this.per = g.getAttribute('position').count / n;
    this.mesh = part(g);
    this.mesh.castShadow = false;
    this.set(n);
  }
  set(v: number) {
    const k = Math.max(0, Math.min(this.n, v));
    if (k === this.shown) return;
    this.shown = k;
    for (let i = 0; i < this.n; i++) paint(this.mesh.geometry, i * this.per, this.per, i < k ? this.on(i) : this.off, i < k ? this.glow : 0);
  }
  dispose() { this.mesh.geometry.dispose(); }
}

const wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3(), iq = new THREE.Quaternion();
const d = new THREE.Vector3(), pt = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), im = new THREE.Matrix4(), sq = new THREE.Quaternion();
const FWD = new THREE.Vector3(0, 0, -1), DOWN = new THREE.Vector3(0, -1, 0);

/**
 * Провод или цепочка из звеньев. Направления звеньев живут в мировых осях, поэтому при повороте
 * и рывке предмета провод сам отстаёт и раскачивается — и в руках героя, и от первого лица.
 */
export class Dangle {
  readonly group = new THREE.Group();
  private inst: THREE.InstancedMesh;
  private tip: THREE.Mesh | null;
  private dir: Float32Array; private vel: Float32Array;
  private prev = new THREE.Vector3(); private pv = new THREE.Vector3(); private warm = false;
  constructor(key: string, private n: number, private len: number, link: (f: Forge) => void, tip: ((f: Forge) => void) | null, private o: { stiff?: number; damp?: number; exit?: THREE.Vector3; follow?: number } = {}) {
    this.inst = new THREE.InstancedMesh(forged(`dangle/${key}`, link), uber(), n);
    this.inst.frustumCulled = false; this.inst.castShadow = true;
    this.tip = tip ? part(forged(`dangle/${key}/tip`, tip)) : null;
    this.group.add(this.inst); if (this.tip) this.group.add(this.tip);
    this.dir = new Float32Array(n * 3); this.vel = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) this.dir[i * 3 + 1] = -1;
    this.place();
  }
  update(dt: number) {
    if (dt <= 0) return;
    this.group.matrixWorld.decompose(wp, wq, ws);
    const s = ws.x || 1, h = Math.min(dt, 1 / 30);
    // Рывок точки подвеса; после телепорта или первого кадра не хлещем.
    let ax = 0, ay = 0, az = 0;
    const vx = (wp.x - this.prev.x) / dt / s, vy = (wp.y - this.prev.y) / dt / s, vz = (wp.z - this.prev.z) / dt / s;
    if (this.warm && Math.abs(vx) + Math.abs(vy) + Math.abs(vz) < 40) {
      const cap = (v: number) => (v > 3 ? 3 : v < -3 ? -3 : v);
      ax = cap(vx - this.pv.x); ay = cap(vy - this.pv.y); az = cap(vz - this.pv.z);
      this.pv.set(vx, vy, vz);
    } else this.pv.set(0, 0, 0);
    this.warm = true; this.prev.copy(wp);
    const k = this.o.stiff ?? 70, c = this.o.damp ?? 4.5, fo = this.o.follow ?? 90;
    d.copy(this.o.exit ?? DOWN).applyQuaternion(wq);
    let lx = d.x, ly = d.y, lz = d.z;
    const D = this.dir, U = this.vel;
    for (let i = 0, j = 0; i < this.n; i++, j += 3) {
      const fk = i === 0 ? (this.o.exit ? fo * 1.6 : 0) : fo * 0.42, kick = 5 + i * 1.2;
      U[j] += (-D[j] * k + (lx - D[j]) * fk - U[j] * c) * h - ax * kick;
      U[j + 1] += ((-1 - D[j + 1]) * k + (ly - D[j + 1]) * fk - U[j + 1] * c) * h - ay * kick * 0.6;
      U[j + 2] += (-D[j + 2] * k + (lz - D[j + 2]) * fk - U[j + 2] * c) * h - az * kick;
      for (let a = 0; a < 3; a++) U[j + a] = Math.max(-14, Math.min(14, U[j + a]));
      const x = D[j] + U[j] * h, y = D[j + 1] + U[j + 1] * h, z = D[j + 2] + U[j + 2] * h, l = Math.hypot(x, y, z) || 1;
      lx = D[j] = x / l; ly = D[j + 1] = y / l; lz = D[j + 2] = z / l;
    }
    this.place();
  }
  private place() {
    this.group.matrixWorld.decompose(pt, wq, ws);
    iq.copy(wq).invert();
    pt.set(0, 0, 0);
    for (let i = 0; i < this.n; i++) {
      d.set(this.dir[i * 3], this.dir[i * 3 + 1], this.dir[i * 3 + 2]).applyQuaternion(iq);
      sq.setFromUnitVectors(FWD, d);
      im.compose(pt, sq, one); this.inst.setMatrixAt(i, im);
      pt.addScaledVector(d, this.len);
    }
    this.inst.instanceMatrix.needsUpdate = true;
    if (this.tip) { this.tip.position.copy(pt); this.tip.quaternion.copy(sq); }
  }
  dispose() { this.inst.dispose(); }
}

/** Звено провода: лежит вдоль −Z от нуля на длину len. */
export const cableLink = (r: number, len: number, color: string, o?: Opt) => (f: Forge) => { f.rod(r, len * 1.16, color, 0, 0, -len / 2, { rough: 0.7, ...o }, 5); };

/** Кусок времени [a, b] внутри хода 0..1. */
export const span = (k: number, a: number, b: number) => clamp01((k - a) / (b - a));
/** Горка: 0 → 1 → 0 на отрезках a..b и c..d. */
export const hump = (k: number, a: number, b: number, c: number, e: number) => smooth(span(k, a, b)) * (1 - smooth(span(k, c, e)));
export const smooth = (t: number) => t * t * (3 - 2 * t);
