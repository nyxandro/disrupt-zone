/**
 * Прореживание готовой сетки: лепим щедро, а потом убираем треугольники там, где поверхность и так ровная.
 * Вершины общие, меняется только список граней, поэтому вблизи и вдали герой отличается одним индексом.
 */
import * as THREE from 'three';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import type { Body } from './body';
import { SIDES, suf } from './looks';
import { SoftSkeleton } from './soft';

await MeshoptSimplifier.ready;

/** Цена ошибки в долях роста: челюсть, нормаль, цвет, рисунок, фактура, шов. */
const COST = [0.12, 0.012, 0.012, 0.012, 0.03, 0.03, 0.03, 0.5, 0.5, 0.2, 0.2, 1];
/** Пробная поза: согнутые локти, колени и пах. По ней видно, где сетку нельзя редить, хотя в покое поверхность ровная. */
const BENT: readonly (readonly [string, number])[] = [['elbow', 1.8], ['hand', 0.5], ['hip', 1.3], ['knee', -1.7], ['foot', 0.6]];

function bent(b: Body, g: THREE.BufferGeometry): Float32Array {
  const { bones, helpers } = b.s, nodes = new Map(bones.map((d) => { const o = new THREE.Bone(); o.name = d.name; o.position.copy(d.at); return [d.name, o] as const; }));
  const get = (n: string) => { const o = nodes.get(n); if (!o) throw new Error(`HERO_BONE_UNKNOWN: нет косточки «${n}»`); return o; };
  for (const d of bones) if (d.parent) get(d.parent).add(get(d.name));
  for (const [n, a] of BENT) for (const k of SIDES) get(n + suf(k)).rotation.x = a;
  get('hips').updateMatrixWorld(true);
  const sk = new SoftSkeleton([...nodes.values()], bones, helpers, get); sk.relax(); sk.update();
  const m = sk.boneMatrices, p = g.getAttribute('position'), si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'), out = new Float32Array(p.count * 3);
  if (!m) throw new Error('HERO_THIN_BONES: у скелета нет матриц');
  for (let i = 0; i < p.count; i++) for (let j = 0; j < 4; j++) {
    const w = sw.getComponent(i, j); if (w <= 0) continue;
    const o = si.getComponent(i, j) * 16, x = p.getX(i), y = p.getY(i), z = p.getZ(i); for (let k = 0; k < 3; k++) out[i * 3 + k] += w * (m[o + k] * x + m[o + 4 + k] * y + m[o + 8 + k] * z + m[o + 12 + k]);
  }
  sk.dispose(); return out;
}

/** Списки граней под каждое число треугольников из counts. */
export function thin(b: Body, g: THREE.BufferGeometry, counts: readonly number[]): Uint32Array[] {
  const at = (n: string) => g.getAttribute(n) as THREE.BufferAttribute, si = at('skinIndex'), sw = at('skinWeight'), nr = at('normal'), c = at('color'), uv = at('uv'), fab = at('fab'), n = nr.count, k = COST.length + 3, a = new Float32Array(n * k), pose = bent(b, g), jaw = b.s.index('jaw');
  g.computeBoundingBox(); const size = g.boundingBox?.getSize(new THREE.Vector3()); if (!size) throw new Error('HERO_THIN_BOX: у сетки героя нет размеров');
  const tall = 1 / Math.max(size.x, size.y, size.z);
  for (let v = 0; v < n; v++) {
    let j = 0; for (let q = 0; q < 4; q++) if (si.getComponent(v, q) === jaw) j += sw.getComponent(v, q);
    a.set([j, nr.getX(v), nr.getY(v), nr.getZ(v), c.getX(v), c.getY(v), c.getZ(v), uv.getX(v), uv.getY(v), fab.getX(v), fab.getY(v), Math.min(0.03, fab.getZ(v)), pose[v * 3], pose[v * 3 + 1], pose[v * 3 + 2]], v * k);
  }
  const ix = g.index; if (!ix) throw new Error('HERO_THIN_INDEX: у сетки героя нет списка граней');
  return counts.map((t) => (t * 3 >= ix.count ? (ix.array as Uint32Array) : MeshoptSimplifier.simplifyWithAttributes(ix.array as Uint32Array, at('position').array as Float32Array, 3, a, k, [...COST, tall, tall, tall], b.s.pins, t * 3, 1)[0]));
}
/** Та же сетка с другим списком граней. */
export function reindex(g: THREE.BufferGeometry, index: Uint32Array): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(g.attributes)) out.setAttribute(name, a);
  out.setIndex(new THREE.BufferAttribute(index, 1)); return out;
}
