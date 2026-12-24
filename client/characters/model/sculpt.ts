/**
 * Лепка героя: детали складываются в одну сетку, привязанную к суставам весами.
 * Весь герой рисуется одним вызовом, а локти и колени гнутся мягко, без щелей.
 */
import * as THREE from 'three';
import type { JointName } from '../../contracts';
import type { Region } from './atlas';
import { WHITE } from './atlas';
import type { P3 } from './shapes';

export interface Look {
  /** Цвет или функция от точки (в осях фигурки) — для румянца, щетины, переходов. */
  color: string | ((p: THREE.Vector3, out: THREE.Color) => void);
  rough?: number; metal?: number; glow?: number;
}
/** Куда привязана вершина: сустав a, сустав b и доля b. */
export type SkinFn = (p: THREE.Vector3) => readonly [string, string, number];
export interface AddOptions { bone: string; at?: P3; rot?: P3; scale?: number | P3; skin?: SkinFn; region?: Region }
export interface BoneDef { name: string; parent: string | null; at: THREE.Vector3; world: THREE.Vector3 }

interface Piece { g: THREE.BufferGeometry; look: Look; o: AddOptions; m: THREE.Matrix4 }

export const smooth = (a: number, b: number, v: number) => { const t = THREE.MathUtils.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export class Sculpt {
  readonly bones: BoneDef[] = [];
  private readonly byName = new Map<string, number>();
  private readonly pieces: Piece[] = [];

  /** Новая косточка: at — смещение от родителя. */
  bone(name: string, parent: string | null, at: P3): string {
    if (this.byName.has(name)) throw new Error(`HERO_BONE_DUPLICATE: косточка «${name}» уже есть`);
    const v = new THREE.Vector3(...at);
    const world = parent === null ? v.clone() : this.world(parent).clone().add(v);
    this.byName.set(name, this.bones.length);
    this.bones.push({ name, parent, at: v, world });
    return name;
  }
  index(name: string): number {
    const i = this.byName.get(name);
    if (i === undefined) throw new Error(`HERO_BONE_UNKNOWN: нет косточки «${name}»`);
    return i;
  }
  world(name: string): THREE.Vector3 { return this.bones[this.index(name)].world; }

  /** Деталь в осях своего сустава. Отрицательный масштаб зеркалит. */
  add(g: THREE.BufferGeometry, look: Look, o: AddOptions): this {
    const s = o.scale ?? 1, [sx, sy, sz] = typeof s === 'number' ? [s, s, s] : s;
    const at = this.world(o.bone).clone();
    if (o.at) at.add(new THREE.Vector3(...o.at));
    const q = new THREE.Quaternion();
    if (o.rot) q.setFromEuler(new THREE.Euler(...o.rot));
    this.pieces.push({ g, look, o, m: new THREE.Matrix4().compose(at, q, new THREE.Vector3(sx, sy, sz)) });
    return this;
  }

  build(): THREE.BufferGeometry {
    let nv = 0, ni = 0;
    for (const { g } of this.pieces) { const c = g.getAttribute('position').count; nv += c; ni += g.index ? g.index.count : c; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3), surf = new Float32Array(nv * 3);
    const si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), idx = new Uint32Array(ni);
    const v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color(), nm = new THREE.Matrix3();
    let bv = 0, bi = 0;
    for (const { g, look, o, m } of this.pieces) {
      const p = g.getAttribute('position'), pn = g.getAttribute('normal'), pu = g.getAttribute('uv'), count = p.count;
      nm.getNormalMatrix(m);
      const flat = typeof look.color === 'string' ? c.set(look.color).clone() : null;
      const own = this.index(o.bone);
      for (let i = 0; i < count; i++) {
        const k = bv + i;
        v.fromBufferAttribute(p, i).applyMatrix4(m); v.toArray(pos, k * 3);
        n.fromBufferAttribute(pn, i).applyMatrix3(nm).normalize().toArray(nor, k * 3);
        if (flat) flat.toArray(col, k * 3); else { (look.color as (p: THREE.Vector3, out: THREE.Color) => void)(v, c); c.toArray(col, k * 3); }
        surf[k * 3] = look.rough ?? 0.5; surf[k * 3 + 1] = look.metal ?? 0; surf[k * 3 + 2] = look.glow ?? 0;
        if (o.region) {
          const r = o.region;
          uv[k * 2] = r.u0 + (r.u1 - r.u0) * pu.getX(i); uv[k * 2 + 1] = r.v0 + (r.v1 - r.v0) * pu.getY(i);
        } else { uv[k * 2] = WHITE[0]; uv[k * 2 + 1] = WHITE[1]; }
        if (o.skin) {
          const [a, b, w] = o.skin(v);
          si[k * 4] = this.index(a); si[k * 4 + 1] = this.index(b); sw[k * 4] = 1 - w; sw[k * 4 + 1] = w;
        } else { si[k * 4] = own; sw[k * 4] = 1; }
      }
      const flip = m.determinant() < 0, ic = g.index ? g.index.count : count;
      for (let i = 0; i < ic; i += 3) {
        const a = g.index ? g.index.getX(i) : i, b = g.index ? g.index.getX(i + 1) : i + 1, d = g.index ? g.index.getX(i + 2) : i + 2;
        idx[bi + i] = bv + a; idx[bi + i + 1] = bv + (flip ? d : b); idx[bi + i + 2] = bv + (flip ? b : d);
      }
      bv += count; bi += ic;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setAttribute('surf', new THREE.BufferAttribute(surf, 3));
    out.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    out.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    return out;
  }
}

export const JOINTS: readonly JointName[] = [
  'hips', 'spine', 'chest', 'neck', 'head', 'shoulderL', 'elbowL', 'handL', 'shoulderR', 'elbowR', 'handR',
  'hipL', 'kneeL', 'footL', 'hipR', 'kneeR', 'footR',
];
