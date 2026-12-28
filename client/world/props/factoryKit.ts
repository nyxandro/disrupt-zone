/**
 * Общее для предметов завода: краски и сборка живых деталей. Всё, что шевелится у одной копии, склеено в один меш
 * на общем материале: матовость, металл и свечение лежат в вершинах, подвижность — в костях.
 */
import * as THREE from 'three';
import { mat } from '../../gfx/kit';
import { Builder, FINISH, dynamic, type PartOptions } from './build';
import * as F from './forms';

export type R3 = readonly [number, number, number];
export const C = {
  ink: '#1c2147', deep: '#323c78', frame: '#5463ab', steel: '#a3b0da', chrome: '#dbe4ff', white: '#f1f4ff', shade: '#c9d2ee',
  orange: '#ff7d2e', rust: '#d9551c', teal: '#17bfcf', petrol: '#0f7f96', yellow: '#ffc928', red: '#ff3b47', green: '#38d67f', violet: '#8a63f0', blue: '#3f74ff',
  card: '#d99a5b', cardDark: '#b97a40', wood: '#c08a52', rubber: '#2b3056',
  // Свечение
  aqua: '#22e2f5', amber: '#ff9230', alarm: '#ff3040', lime: '#6dff8a', ice: '#cfefff',
} as const;

/** Светящийся брусок без фасок. */
export const bar = (b: Builder, w: number, h: number, d: number, color: string, k: number, x: number, y: number, z: number, o: PartOptions = {}) => b.lamp(F.box(w, h, d, 0), color, k, x, y, z, o);
/** Простая коробка в 12 треугольников: для мелочи и того, что не разглядывают. */
export const raw = (b: Builder, w: number, h: number, d: number, color: string, x: number, y: number, z: number, o: PartOptions = {}) => b.box(w, h, d, color, x, y, z, { ...o, c: 0 });

/** Цилиндр без фасок: вдвое дешевле обычного. Для труб, стоек и светящихся дисков. */
export const rodForm = (rt: number, rb: number, h: number, seg = 8) => F.form(`rod${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
export const rod = (b: Builder, rt: number, rb: number, h: number, color: string, x: number, y: number, z: number, o: PartOptions = {}) => b.add(rodForm(rt, rb, h, o.seg), color, x, y, z, o);

/** Голова агента: на полках, в ящиках и на поддонах. Склад запчастей, а не фильм ужасов — все с дурацкими лицами. */
export function botHead(b: Builder, x: number, y: number, z: number, s: number, on: string, yaw: number) {
  b.in(x, y, z, [0, yaw, 0], () => { b.box(0.42 * s, 0.34 * s, 0.34 * s, C.white, 0, 0.17 * s, 0, { c: 0.06 * s }); for (const f of [-1, 1]) { raw(b, 0.33 * s, 0.2 * s, 0.02, C.ink, 0, 0.17 * s, f * 0.168 * s); for (const e of [-1, 1]) bar(b, 0.06 * s, 0.07 * s, 0.01, on, 1.5, e * 0.08 * s, 0.18 * s, f * (0.17 * s + 0.01)); } });
}
/** Кисть агента с мнением о происходящем: пальцем вверх. */
export function botHand(b: Builder, x: number, y: number, z: number, s: number, color: string, r: R3) {
  b.in(x, y, z, r, () => { rod(b, 0.07, 0.1, 0.07, C.ink, 0, 0.035, 0, { seg: 7 }); raw(b, 0.21, 0.13, 0.11, color, 0, 0.13, 0); raw(b, 0.05, 0.15, 0.05, color, -0.025, 0.26, 0); for (const f of [-0.083, 0.032, 0.085]) raw(b, 0.046, 0.05, 0.08, C.rust, f, 0.2, 0.03); }, s);
}

// ───────────── Живые детали ─────────────

export interface Bone { at: R3; /** Номер родительской кости; без него кость держится за сам предмет. */ up?: number; make?(b: Builder): void }
interface Fused { geometry: THREE.BufferGeometry; material: THREE.Material }

type Std = THREE.MeshStandardMaterial;
const SURF_VERTEX = 'attribute vec2 aSurf; attribute vec3 aGlow; varying vec2 vSurf; varying vec3 vGlow;';
/** Один материал на пластик, металл и лампочки; extra дописывает своё движение вершин. */
export function liveMaterial(name: string, extra?: { head: string; body: string; uniforms: Record<string, THREE.IUniform> }): Std {
  const m = new THREE.MeshStandardMaterial({ map: (FINISH.plastic as Std).map, vertexColors: true });
  m.name = `factory:${name}`;
  m.onBeforeCompile = (s) => {
    if (extra) Object.assign(s.uniforms, extra.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${SURF_VERTEX}\n${extra?.head ?? ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvSurf = aSurf; vGlow = aGlow;\n${extra?.body ?? ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSurf; varying vec3 vGlow;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurf.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow;');
  };
  m.customProgramCacheKey = () => `factory-${name}`;
  return m;
}
const solids = new Map<string, Std>();
const solid = (kind: 'rigid' | 'boned') => { let m = solids.get(kind); if (!m) { m = liveMaterial(kind); solids.set(kind, m); } return m; };
/** Копия материала картинки для костей: один материал на меши с костями и без заставлял бы three каждый кадр менять шейдер. */
const boned = new Map<string, THREE.Material>();
const bonedCopy = (m: THREE.Material) => { let c = boned.get(m.uuid); if (!c) { c = m.clone(); boned.set(m.uuid, c); } return c; };

interface Pile { pos: number[]; nor: number[]; uv: number[]; idx: number[]; col: number[]; surf: number[]; glow: number[]; bone: number[] }
/** Склеивает детали костей в меши: всё цветное и светящееся — в один, картинки и стёкла — по материалу. */
export function fuse(height: number, base: number, bones: readonly Bone[], withBones: boolean): Fused[] {
  const piles = new Map<THREE.Material | null, Pile>(), palette = new Set<THREE.Material>(Object.values(FINISH));
  bones.forEach((bone, n) => {
    if (!bone.make) return;
    const b = new Builder(height, base);
    b.in(...bone.at, [0, 0, 0], () => bone.make!(b));
    for (const { geometry: g, material } of b.bake()) {
      const m = material as Std, painted = palette.has(m), lamp = !painted && m.isMeshStandardMaterial && !m.transparent && !m.map && !m.emissiveMap && m.emissiveIntensity > 0;
      const key = painted || lamp ? null : m;
      let p = piles.get(key); if (!p) piles.set(key, (p = { pos: [], nor: [], uv: [], idx: [], col: [], surf: [], glow: [], bone: [] }));
      const from = p.pos.length / 3, count = g.getAttribute('position').count;
      p.pos.push(...g.getAttribute('position').array); p.nor.push(...g.getAttribute('normal').array); p.uv.push(...g.getAttribute('uv').array);
      for (const i of g.index!.array) p.idx.push(from + i);
      const e = lamp ? m.emissive.clone().multiplyScalar(m.emissiveIntensity) : null, c = lamp ? 0 : 1;
      for (let i = 0; i < count; i++) { p.bone.push(n, 0, 0, 0); if (key) continue; p.col.push(c, c, c); p.surf.push(m.roughness, m.metalness); p.glow.push(e ? e.r : 0, e ? e.g : 0, e ? e.b : 0); }
    }
  });
  return [...piles].map(([key, p]) => {
    const g = new THREE.BufferGeometry(), attr = (name: string, a: number[], n: number) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
    attr('position', p.pos, 3); attr('normal', p.nor, 3); attr('uv', p.uv, 2); g.setIndex(p.idx);
    if (!key) { attr('color', p.col, 3); attr('aSurf', p.surf, 2); attr('aGlow', p.glow, 3); }
    if (withBones) {
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(p.bone, 4));
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(p.bone.map((_, i) => (i % 4 ? 0 : 1)), 4));
    }
    g.computeBoundingSphere();
    return { geometry: g, material: key ? (withBones ? bonedCopy(key) : key) : solid(withBones ? 'boned' : 'rigid') };
  });
}

const cache = new Map<string, Fused[]>();
function cached(key: string, make: () => Fused[]): Fused[] {
  let f = cache.get(key);
  if (!f) { f = make(); cache.set(key, f); }
  return f;
}

/** Одна жёсткая подвижная деталь: узел, который двигают целиком. */
export function piece(group: THREE.Group, key: string, height: number, make: (b: Builder) => void, base = 0.6): THREE.Object3D {
  const node = dynamic(new THREE.Group());
  for (const f of cached(key, () => fuse(height, base, [{ at: [0, 0, 0], make }], false))) node.add(new THREE.Mesh(f.geometry, f.material));
  group.add(node);
  return node;
}

/** Предмет на костях. Возвращает кости: их положение в покое — at относительно родителя. */
export function rig(group: THREE.Group, key: string, height: number, make: () => readonly Bone[], base = 0.6): THREE.Bone[] {
  let plan = plans.get(key);
  if (!plan) { plan = make(); plans.set(key, plan); }
  const list = plan, node = dynamic(new THREE.Group());
  const bones = list.map((p) => { const o = new THREE.Bone(), up = p.up === undefined ? undefined : list[p.up]!; o.position.set(p.at[0] - (up?.at[0] ?? 0), p.at[1] - (up?.at[1] ?? 0), p.at[2] - (up?.at[2] ?? 0)); return o; });
  list.forEach((p, i) => (p.up === undefined ? node : bones[p.up]!).add(bones[i]!));
  node.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  for (const f of cached(key, () => fuse(height, base, list, true))) {
    const m = new THREE.SkinnedMesh(f.geometry, f.material);
    // Невидимое отсекает мир по сфере всего предмета.
    m.frustumCulled = false;
    node.add(m); m.bind(skeleton, new THREE.Matrix4());
  }
  group.add(node);
  return bones;
}
const plans = new Map<string, readonly Bone[]>();

// ───────────── Движение ─────────────

const smooth = (k: number) => k * k * (3 - 2 * k);
/** Плавный проход по ключам [время, ...значения]; период — время последнего ключа. Пишет в out, памяти не просит. */
export function track(keys: readonly (readonly number[])[], time: number, out: Float32Array): void {
  const T = keys[keys.length - 1]![0]!, t = ((time % T) + T) % T;
  let i = 1; while (keys[i]![0]! < t) i++;
  const a = keys[i - 1]!, b = keys[i]!, k = smooth((t - a[0]!) / Math.max(1e-6, b[0]! - a[0]!));
  for (let n = 0; n < out.length; n++) out[n] = a[n + 1]! + (b[n + 1]! - a[n + 1]!) * k;
}

/** Освещаемая картинка с замощением: лента, рифлёнка. */
export const tiled = (t: THREE.Texture, rough = 0.8) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return mat('#ffffff', { map: t, rough }); };
