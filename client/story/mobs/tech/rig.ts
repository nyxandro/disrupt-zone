/** Скелет из жёстких деталей: у каждой кости своя кузница, а рисуется всё одним мешем. */
import * as THREE from 'three';
import { TechForge } from './forge';
import { giveSkin, takeSkin, type TechMaterial } from './skin';

const solids = new Map<string, THREE.BufferGeometry>();
/** Неподвижная деталь без костей (снаряды): строится один раз. */
export function solid(key: string, make: (f: TechForge) => void): THREE.BufferGeometry {
  let g = solids.get(key);
  if (!g) { const f = new TechForge(); make(f); g = f.bake(); solids.set(key, g); }
  return g;
}

interface Bone { name: string; parent: number; at: THREE.Vector3; abs: THREE.Vector3; f: TechForge }
export class RigForge {
  readonly bones: Bone[] = [];
  /** Новая кость; место — относительно родителя, детали кладутся в её системе. Первая кость — корень. */
  bone(name: string, parent: string | null, x: number, y: number, z: number): TechForge {
    const p = parent === null ? -1 : this.bones.findIndex((b) => b.name === parent);
    if (parent !== null && p < 0) throw new Error(`MOB_BONE_UNKNOWN: кость «${name}» крепится к неизвестной «${parent}»`);
    const at = new THREE.Vector3(x, y, z), f = new TechForge();
    this.bones.push({ name, parent: p, at, abs: p < 0 ? at.clone() : at.clone().add(this.bones[p].abs), f });
    return f;
  }
}
export interface RigGeo { geometry: THREE.BufferGeometry; bones: { name: string; parent: number; at: THREE.Vector3 }[]; inverses: THREE.Matrix4[]; triangles: number }

const rigs = new Map<string, RigGeo>();
/** Геометрия вида моба: общая на всех, кто на экране. top — рост: к низу детали чуть темнее, как от мягкой тени. */
export function rigGeo(key: string, top: number, make: (r: RigForge) => void): RigGeo {
  const ready = rigs.get(key);
  if (ready) return ready;
  const r = new RigForge();
  make(r);
  const parts = r.bones.map((b) => b.f.bake()), verts = parts.reduce((n, g) => n + g.getAttribute('position').count, 0), tris = parts.reduce((n, g) => n + g.index!.count, 0);
  const g = new THREE.BufferGeometry(), idx = verts > 65535 ? new Uint32Array(tris) : new Uint16Array(tris), bone = new Uint8Array(verts * 4), weight = new Uint8Array(verts * 4);
  const all: Record<string, Float32Array> = {};
  for (const [n, k] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3], ['aMat', 3]] as const) { all[n] = new Float32Array(verts * k); g.setAttribute(n, new THREE.BufferAttribute(all[n], k)); }
  let v = 0, t = 0;
  parts.forEach((p, i) => {
    for (const n in all) all[n].set(p.getAttribute(n).array as Float32Array, v * (n === 'uv' ? 2 : 3));
    const c = p.getAttribute('position').count, a = r.bones[i].abs;
    for (let j = v; j < v + c; j++) {
      const q = all.position, y = (q[j * 3 + 1] += a.y); q[j * 3] += a.x; q[j * 3 + 2] += a.z;
      const k = (0.74 + 0.3 * Math.min(1, Math.max(0, y / top))) * (0.93 + 0.09 * all.normal[j * 3 + 1]);
      for (let e = 0; e < 3; e++) all.color[j * 3 + e] *= k;
      bone[j * 4] = i; weight[j * 4] = 255;
    }
    const ix = p.index!;
    for (let j = 0; j < ix.count; j++) idx[t + j] = ix.getX(j) + v;
    v += c; t += ix.count;
    p.dispose();
  });
  g.setAttribute('skinIndex', new THREE.BufferAttribute(bone, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4, true));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  const out = { geometry: g, bones: r.bones.map(({ name, parent, at }) => ({ name, parent, at })), inverses: r.bones.map((b) => new THREE.Matrix4().makeTranslation(-b.abs.x, -b.abs.y, -b.abs.z)), triangles: tris / 3 };
  rigs.set(key, out);
  return out;
}

/** Живой экземпляр: свои кости и материал поверх общей геометрии. */
export class Rig<B extends string> {
  readonly mesh: THREE.SkinnedMesh;
  readonly mat: TechMaterial;
  readonly b: Record<B, THREE.Bone>;
  readonly list: readonly THREE.Bone[];
  /** Исходные места костей: анимация прибавляет к ним. */
  readonly rest: readonly THREE.Vector3[];
  private over = false;

  constructor(g: RigGeo, reach: number) {
    this.mat = takeSkin();
    this.mesh = new THREE.SkinnedMesh(g.geometry, this.mat);
    const list = g.bones.map(() => new THREE.Bone()), map = {} as Record<string, THREE.Bone>;
    g.bones.forEach((d, i) => { list[i].position.copy(d.at); map[d.name] = list[i]; (d.parent < 0 ? this.mesh : list[d.parent]).add(list[i]); });
    this.list = list; this.b = map as Record<B, THREE.Bone>; this.rest = g.bones.map((d) => d.at);
    this.mesh.bind(new THREE.Skeleton(list, g.inverses), new THREE.Matrix4());
    // Границы задаём сами: посчитанные по первой позе обрезали бы прыжки и обломки.
    this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, reach * 0.4, 0), reach);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
  }
  /** Вернуть кости в исходную позу: дальше кадр складывает движения заново. */
  reset(): void {
    for (let i = 0; i < this.list.length; i++) { const b = this.list[i]; b.position.copy(this.rest[i]); b.rotation.set(0, 0, 0); b.scale.set(1, 1, 1); }
  }
  /** Второй раз подряд отдавать нельзя: один материал достался бы двоим. */
  dispose(): void { if (this.over) return; this.over = true; this.mesh.skeleton.dispose(); giveSkin(this.mat); }
}
