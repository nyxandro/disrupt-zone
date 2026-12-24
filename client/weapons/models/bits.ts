/** Повторяющиеся узлы оружия: рукоять, счётчик, лампочки-индикаторы, болтающийся провод. */
import * as THREE from 'three';
import { clamp01 } from '../../gfx/kit';
import { subRect } from './atlas';
import { fillet, Forge, FX, forged, part, roundRect, SOFT, uber, type Opt } from './forge';
import { screw } from './hardware';

/**
 * Пистолетная рукоять вокруг начала координат, спусковая скоба и крючок. Литая форма под ладонь: выемки под пальцы,
 * упор сзади, мягкие накладки на винтах. fine — для вида из глаз, accent — цвет пятки и крючка.
 */
export function grip(f: Forge, color: string, trim: string, o: { fine?: boolean; accent?: string } = {}) {
  const fine = o.fine ?? false, n = fine ? 9 : 3, seg = fine ? 12 : 8;
  f.at(0, -0.012, 0.008, { rx: -0.2 }, () => {
    // Сечения сверху вниз; спинка ровная, спереди три выемки под пальцы
    f.loft(Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, y = 0.066 - t * 0.13, dent = 0.0032 * Math.sin(Math.max(0, Math.min(1, (0.034 - y) / 0.082)) * Math.PI * 3) ** 2, palm = 0.003 * Math.sin(Math.min(1, t * 1.1) * Math.PI), h = 0.047 + palm + (fine ? 0.003 - dent : 0);
      return { z: y, w: 0.034 + palm * 0.7, h, p: 3.2, y: fine ? (0.003 - dent - palm) / 2 : 0 };
    }), color, 0, 0, 0, { rx: -Math.PI / 2, rough: 0.72, tex: 'grain', texK: 1.3, wear: 0.15 }, seg);
    // Накладки: одна пластина насквозь, видна с обеих сторон
    f.slab(fillet([[-0.014, 0.036, 0.007], [0.017, 0.04, 0.007], [0.019, -0.034, 0.007], [-0.011, -0.043, 0.007]], fine ? 2 : 1), 0.0385, fine ? 0.0016 : 0, trim, 0, 0, 0, SOFT);
    if (fine) for (const s of [-1]) screw(f, 0.0034, 0.0189 * s, -0.03, 0.003, { ry: (Math.PI / 2) * s, kind: 'hex', h: 0.0013, seg: 8 });
    // Пятка
    f.at(0, -0.0665, 0.0005, { rx: -Math.PI / 2 }, () => { f.plate(0.0395, 0.055, 0.011, 0.012, trim, 0, 0, 0, { rough: 0.45, bevel: 0.002, round: fine ? 3 : 1 }); if (o.accent) f.prism(roundRect(0.0402, 0.0557, 0.0122, fine ? 3 : 1), 0.0026, o.accent, 0, 0, 0.0008, { rough: 0.4 }); });
    // Упор под перепонку большого пальца
    f.slab(fillet([[0.012, 0.066], [0.031, 0.066, 0.004], [0.036, 0.057, 0.003], [0.024, 0.05, 0.008], [0.02, 0.036]], 1), 0.026, fine ? 0.002 : 0, color, 0, 0, 0, { rough: 0.6 });
  });
  const q = fine ? 2 : 1;
  f.slab(fillet([[-0.012, 0.058], [-0.016, 0.004, 0.006], [-0.03, -0.001, 0.008], [-0.074, -0.001, 0.012], [-0.086, 0.012, 0.012], [-0.086, 0.058]], q), 0.013, 0, trim, 0, 0, 0, { rough: 0.42, metal: 0.4, tex: 'cast', holes: [fillet([[-0.02, 0.053], [-0.023, 0.007, 0.006], [-0.033, 0.0045, 0.006], [-0.072, 0.0045, 0.009], [-0.081, 0.014, 0.009], [-0.081, 0.053]], q)] });
  // Крючок-полумесяц: вогнутая сторона смотрит на палец
  f.slab([[-0.034, 0.054], [-0.0352, 0.038], [-0.0395, 0.024], [-0.046, 0.0125], [-0.0518, 0.0108], [-0.0532, 0.0142], [-0.048, 0.0235], [-0.0457, 0.036], [-0.0466, 0.054]], 0.0085, fine ? 0.0012 : 0, o.accent ?? '#ff3b47', 0, 0, 0, { rough: 0.35, metal: 0.3, tex: 'none' });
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
    const g = f.build(), surf = g.getAttribute('aSurf') as THREE.BufferAttribute;
    // Лампочки гладкие: шагрень на свету выглядела бы грязью.
    for (let i = 0; i < surf.count; i++) surf.setX(i, 0);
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
