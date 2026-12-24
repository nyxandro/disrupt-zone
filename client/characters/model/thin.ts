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
  const m = sk.boneMatrices, p = g.getAttribute('position').array, si = g.getAttribute('skinIndex').array, sw = g.getAttribute('skinWeight').array, out = new Float32Array(p.length);
  if (!m) throw new Error('HERO_THIN_BONES: у скелета нет матриц');
  for (let i = 0, k = 0; i < p.length; i += 3, k += 4) for (let j = k; j < k + 4; j++) {
    const w = sw[j]; if (w <= 0) continue;
    const o = si[j] * 16, x = p[i], y = p[i + 1], z = p[i + 2]; out[i] += w * (m[o] * x + m[o + 4] * y + m[o + 8] * z + m[o + 12]); out[i + 1] += w * (m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13]); out[i + 2] += w * (m[o + 2] * x + m[o + 6] * y + m[o + 10] * z + m[o + 14]);
  }
  sk.dispose(); return out;
}

/** Сетка на near треугольников и рецепт дальней, на far: она редеет из ближней, вершины у них общие. */
export function thin(b: Body, g: THREE.BufferGeometry, near: number, far: number): { near: THREE.BufferGeometry; far: () => THREE.BufferGeometry } {
  const at = (n: string) => g.getAttribute(n).array as Float32Array, pos = at('position'), si = at('skinIndex'), sw = at('skinWeight'), nr = at('normal'), c = at('color'), uv = at('uv'), fab = at('fab'), n = pos.length / 3, k = COST.length + 3, a = new Float32Array(n * k), pose = bent(b, g), jaw = b.s.index('jaw');
  g.computeBoundingBox(); const size = g.boundingBox?.getSize(new THREE.Vector3()); if (!size) throw new Error('HERO_THIN_BOX: у сетки героя нет размеров');
  const tall = 1 / Math.max(size.x, size.y, size.z);
  for (let v = 0, o = 0; v < n; v++, o += k) {
    const v2 = v * 2, v3 = v * 3, v4 = v * 4; for (let q = v4; q < v4 + 4; q++) if (si[q] === jaw) a[o] += sw[q];
    for (let q = 0; q < 3; q++) { a[o + 1 + q] = nr[v3 + q]; a[o + 4 + q] = c[v3 + q]; a[o + 12 + q] = pose[v3 + q]; }
    a[o + 7] = uv[v2]; a[o + 8] = uv[v2 + 1]; a[o + 9] = fab[v4]; a[o + 10] = fab[v4 + 1]; a[o + 11] = Math.min(0.03, fab[v4 + 2]);
  }
  const full = g.index?.array as Uint32Array | undefined; if (!full) throw new Error('HERO_THIN_INDEX: у сетки героя нет списка граней');
  const cut = (ix: Uint32Array, t: number) => (t * 3 >= ix.length ? ix : MeshoptSimplifier.simplifyWithAttributes(ix, pos, 3, a, k, [...COST, tall, tall, tall], b.s.pins, t * 3, 1)[0]);
  const list = cut(full, near), to = new Int32Array(n).fill(-1), body = compact(g, list, to);
  return { near: body, far: () => { const out = new THREE.BufferGeometry(); for (const [name, x] of Object.entries(body.attributes)) out.setAttribute(name, x); out.setIndex(new THREE.BufferAttribute(cut(list, far).slice().map((v) => to[v]), 1)); return out; } };
}
/** Выбросить вершины, на которые больше никто не ссылается; to — куда какая переехала. */
function compact(g: THREE.BufferGeometry, list: Uint32Array, to: Int32Array): THREE.BufferGeometry {
  const from: number[] = [], index = new Uint32Array(list.length), out = new THREE.BufferGeometry();
  for (let i = 0; i < list.length; i++) { const v = list[i]; if (to[v] < 0) { to[v] = from.length; from.push(v); } index[i] = to[v]; }
  for (const [name, { array, itemSize: k }] of Object.entries(g.attributes)) {
    const x = array instanceof Uint16Array ? new Uint16Array(from.length * k) : new Float32Array(from.length * k); pick(array, x, from, k); out.setAttribute(name, new THREE.BufferAttribute(x, k));
  }
  out.setIndex(new THREE.BufferAttribute(index, 1)); return out;
}
function pick(a: ArrayLike<number>, out: Float32Array | Uint16Array, from: readonly number[], k: number): void { for (let i = 0, o = 0; i < from.length; i++) for (let j = from[i] * k, e = j + k; j < e; j++) out[o++] = a[j]; }
