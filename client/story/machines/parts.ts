/**
 * Все твёрдые детали механизмов уровня: сотни рычагов, створок и колёс в нескольких вызовах отрисовки.
 * Геометрия склеена раз и навсегда, а каждая деталь двигается своей «костью» — матрицей в общей текстуре.
 * В свободной строке матрицы едут её личные настройки: яркость огней, прокрутка и плоскости среза.
 */
import * as THREE from 'three';
import { Builder, FINISH } from '../../world/props/build';
import { artTexture } from './art';

type Std = THREE.MeshStandardMaterial;
/** Бегущая лента: рисует шейдер, развёртка в метрах. */
export const BELT = new THREE.MeshStandardMaterial({ name: 'machine:belt' });

const running = new Map<string, Std>();
/** Огонь, бегущий вдоль детали: вторая координата развёртки — метры пути. Класть через Builder.art(геометрия, along(цвет, сила)). */
export function along(color: string, k: number): { mat: THREE.Material; u0: number; v0: number; u1: number; v1: number } {
  const key = `${color}|${k}`;
  let m = running.get(key);
  if (!m) { m = new THREE.MeshStandardMaterial({ emissive: color, emissiveIntensity: k, roughness: 0.4 }); m.userData.run = true; running.set(key, m); }
  return { mat: m, u0: 0, v0: 0, u1: 1, v1: 1 };
}

const Q = new THREE.Quaternion();

/** Одна подвижная деталь. Меняйте p, r, s — матрица соберётся сама перед кадром. */
export class Part {
  readonly p = new THREE.Vector3();
  readonly r = new THREE.Euler();
  readonly s = new THREE.Vector3(1, 1, 1);
  readonly world = new THREE.Matrix4();
  /** Яркость огней детали: 0 — погашены, 1 — как задумано, больше — вспышка. */
  glow = 1;
  /** Насколько уехала лента или бегущий огонь, м. Срезанной детали недоступно. */
  scroll = 0;
  /** Срез плоскостями мира: 0 — нет, 1..3 — вдоль x, y, z; видно только между lo и hi. */
  axis = 0; lo = 0; hi = 0;
  constructor(readonly i: number, readonly up: Part | null) {}
  at(x: number, y: number, z: number): this { this.p.set(x, y, z); return this; }
  turn(x: number, y: number, z: number): this { this.r.set(x, y, z); return this; }
  cut(c: Cut | null): this { this.axis = c ? c.axis : 0; if (c) { this.lo = c.lo; this.hi = c.hi; } return this; }
  /** Спрятать совсем. */
  show(on: boolean): this { this.s.setScalar(on ? 1 : 1e-4); return this; }
  /** Мировая точка из места на детали. */
  point(x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 { return out.set(x, y, z).applyMatrix4(this.place()); }
  place(): THREE.Matrix4 {
    this.world.compose(this.p, Q.setFromEuler(this.r), this.s);
    if (this.up) this.world.premultiply(this.up.world);
    return this.world;
  }
}
export interface Cut { axis: 1 | 2 | 3; lo: number; hi: number }

interface Zone { at: THREE.Vector3; r: number }
interface Chunk { part: number; zone: Zone; pos: number[]; nor: number[]; uv: number[]; surf: number[]; glow: number[]; idx: number[] }

/** Скелет без костей: матрицы пишем сами. */
class Rack extends THREE.Skeleton {
  constructor(n: number) { const bone = new THREE.Bone(), same = new THREE.Matrix4(); super(Array.from({ length: n }, () => bone), Array.from({ length: n }, () => same)); }
  override update(): void { if (this.boneTexture) this.boneTexture.needsUpdate = true; }
}

const PALETTE = new Set<THREE.Material>(Object.values(FINISH));
const clock: THREE.IUniform<number> = { value: 0 };
/** Материал всех деталей: краска из палитры, наклейки из атласа, лампы, ленты. vSurf = шероховатость, металл, вид, путь бегущего огня. */
function material(): Std {
  const m = new THREE.MeshStandardMaterial({ map: (FINISH.plastic as Std).map, name: 'machine' });
  const art: THREE.IUniform<THREE.Texture> = { value: artTexture() };
  m.onBeforeCompile = (s) => {
    s.uniforms.uArt = art; s.uniforms.uTime = clock;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aSurf; attribute vec3 aGlow; varying vec4 vSurf, vPart; varying vec3 vGlow, vAt;')
      .replace('#include <skinbase_vertex>', `mat4 bone = getBoneMatrix(skinIndex.x);
        vPart = vec4(bone[0].w, bone[1].w, bone[2].w, bone[3].w); bone[0].w = bone[1].w = bone[2].w = 0.; bone[3].w = 1.; vSurf = aSurf; vGlow = aGlow;`)
      .replace('#include <skinnormal_vertex>', 'mat3 turn = mat3(bone); objectNormal = turn * (objectNormal / vec3(dot(turn[0], turn[0]), dot(turn[1], turn[1]), dot(turn[2], turn[2])));')
      .replace('#include <skinning_vertex>', 'transformed = (bone * vec4(transformed, 1.)).xyz; vAt = transformed;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uArt; uniform float uTime; varying vec4 vSurf, vPart; varying vec3 vGlow, vAt;')
      .replace('#include <map_fragment>', `
        if (vPart.w > .5) { float q = vPart.w < 1.5 ? vAt.x : vPart.w < 2.5 ? vAt.y : vAt.z; if (q < vPart.y || q > vPart.z) discard; }
        vec3 shine = vGlow; float kind = vSurf.z;
        if (kind < .5) diffuseColor *= texture2D(map, vMapUv);
        else if (kind < 1.5) diffuseColor.rgb *= texture2D(uArt, vMapUv).rgb;
        else if (kind < 2.5) { vec3 a = texture2D(uArt, vMapUv).rgb; shine = a * vGlow; diffuseColor.rgb = a * .12; }
        else if (kind < 3.5) {
          // Лента: резина с рёбрами и шевронами, vMapUv в метрах — поперёк от середины и вдоль хода.
          float along = vMapUv.y - vPart.y, side = abs(vMapUv.x), soft = fwidth(vMapUv.y) + 1e-4;
          float rib = smoothstep(.0, .3, abs(fract(along * 6.) - .5)), saw = abs(fract((along + side * .8) * .8) - .5);
          float mark = smoothstep(soft + .015, 0., saw - .13) * smoothstep(.62, .56, side);
          diffuseColor.rgb = mix(vec3(.035, .042, .11) * (.72 + .5 * rib), vGlow, mark * .92); shine = vGlow * mark * .35;
        } else diffuseColor.rgb = vec3(0.);
        float run = 1.;
        if (vSurf.w > -.5) { float f = fract((vSurf.w - vPart.y) / 5.); run = .3 + 2.6 * pow(f, 7.) + .9 * smoothstep(.03, 0., 1. - f); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurf.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += shine * vPart.x * run;');
  };
  m.customProgramCacheKey = () => 'story-machine';
  return m;
}

export interface PartOptions {
  up?: Part;
  /** Высота для затенения у пола и яркость у самого низа; 1 — без затенения. */
  height?: number; base?: number;
}

export class Parts {
  readonly group = new THREE.Group();
  private readonly skin = material();
  private readonly list: Part[] = [];
  private chunks: Chunk[] = [];
  private zone: Zone = { at: new THREE.Vector3(), r: 1 };
  private rack: Rack | null = null;

  /** Дальше собираем механизм, который не выходит за шар r вокруг точки. */
  focus(x: number, y: number, z: number, r: number): void { this.zone = { at: new THREE.Vector3(x, y, z), r }; }

  /** Новая деталь. make рисует её в собственных координатах; без make это узел, за который держатся другие. */
  add(make: ((b: Builder) => void) | null, o: PartOptions = {}): Part {
    if (this.rack) throw new Error('MACHINE_PARTS_SEALED: детали механизмов добавляют только при сборке уровня');
    const part = new Part(this.list.length, o.up ?? null);
    this.list.push(part);
    if (!make) return part;
    const b = new Builder(o.height ?? 1, o.base ?? 1);
    make(b);
    const c: Chunk = { part: part.i, zone: this.zone, pos: [], nor: [], uv: [], surf: [], glow: [], idx: [] };
    for (const { geometry: g, material: mt } of b.bake()) {
      const m = mt as Std, from = c.pos.length / 3, P = g.getAttribute('position').array, n = P.length / 3;
      const kind = m.userData.art === 1 ? 1 : m.userData.art === 2 ? 2 : m === BELT ? 3 : PALETTE.has(m) ? 0 : 4;
      const e = kind === 0 || kind === 1 ? null : kind === 2 ? WHITE : kind === 3 ? LANE : m.emissive.clone().multiplyScalar(m.emissiveIntensity);
      const U = g.getAttribute('uv').array, run = m.userData.run === true;
      push(c.pos, P); push(c.nor, g.getAttribute('normal').array); push(c.uv, U);
      for (const i of g.index!.array) c.idx.push(from + i);
      const rough = kind === 0 || kind === 4 ? m.roughness : kind === 3 ? 0.75 : 0.55;
      for (let i = 0; i < n; i++) {
        c.surf.push(rough, kind === 0 ? m.metalness : 0, kind, run ? U[i * 2 + 1] : -1);
        c.glow.push(e ? e.r : 0, e ? e.g : 0, e ? e.b : 0);
      }
      g.dispose();
    }
    this.chunks.push(c);
    return part;
  }

  /** Склеить всё собранное. Соседние механизмы ложатся в один меш, далёкие — в разные, чтобы невидимое отсекалось. */
  seal(slabs: number): void {
    if (this.chunks.length === 0) return;
    const rack = (this.rack = new Rack(this.list.length));
    const box = new THREE.Box3().setFromPoints(this.chunks.map((c) => c.zone.at)), size = box.getSize(new THREE.Vector3());
    const along = size.x > size.z ? 'x' : 'z', step = Math.max(24, size[along] / slabs);
    const piles = new Map<number, Chunk[]>();
    for (const c of this.chunks) { const k = Math.min(slabs - 1, Math.floor((c.zone.at[along] - box.min[along]) / step)), p = piles.get(k); if (p) p.push(c); else piles.set(k, [c]); }
    for (const pile of piles.values()) {
      const m = new THREE.SkinnedMesh(weld(pile), this.skin), ball = new THREE.Sphere(pile[0].zone.at.clone(), pile[0].zone.r);
      for (const c of pile) ball.union(new THREE.Sphere(c.zone.at, c.zone.r));
      m.boundingSphere = ball; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'machines';
      m.bind(rack, new THREE.Matrix4());
      this.group.add(m);
    }
    this.chunks = [];
    this.flush(0);
  }

  /** Перед кадром: матрицы и настройки всех деталей — в текстуру. */
  flush(t: number): void {
    clock.value = t % 600;
    if (!this.rack) return;
    const out = this.rack.boneMatrices!;
    for (const p of this.list) {
      const o = p.i * 16;
      p.place().toArray(out, o);
      out[o + 3] = p.glow;
      if (p.axis) { out[o + 7] = p.lo; out[o + 11] = p.hi; out[o + 15] = p.axis; } else { out[o + 7] = p.scroll; out[o + 11] = 0; out[o + 15] = 0; }
    }
  }
  dispose(): void { for (const m of this.group.children) (m as THREE.Mesh).geometry.dispose(); this.rack?.dispose(); this.skin.dispose(); }
}
const WHITE = new THREE.Color(1.5, 1.5, 1.5), LANE = new THREE.Color('#ffc928');
const push = (to: number[], from: ArrayLike<number>) => { for (let i = 0; i < from.length; i++) to.push(from[i]); };

function weld(pile: readonly Chunk[]): THREE.BufferGeometry {
  const verts = pile.reduce((s, c) => s + c.pos.length / 3, 0), count = pile.reduce((s, c) => s + c.idx.length, 0);
  const pos = new Float32Array(verts * 3), nor = new Float32Array(verts * 3), uv = new Float32Array(verts * 2), surf = new Float32Array(verts * 4), glow = new Float32Array(verts * 3);
  const bone = new Uint16Array(verts * 4), weight = new Uint8Array(verts * 4), idx = new Uint32Array(count);
  let v = 0, k = 0;
  for (const c of pile) {
    const n = c.pos.length / 3;
    pos.set(c.pos, v * 3); nor.set(c.nor, v * 3); uv.set(c.uv, v * 2); surf.set(c.surf, v * 4); glow.set(c.glow, v * 3);
    for (let i = 0; i < n; i++) { bone[(v + i) * 4] = c.part; weight[(v + i) * 4] = 255; }
    for (const i of c.idx) idx[k++] = v + i;
    v += n;
  }
  const g = new THREE.BufferGeometry(), set = (name: string, a: THREE.BufferAttribute) => g.setAttribute(name, a);
  set('position', new THREE.BufferAttribute(pos, 3)); set('normal', new THREE.BufferAttribute(nor, 3)); set('uv', new THREE.BufferAttribute(uv, 2));
  set('aSurf', new THREE.BufferAttribute(surf, 4)); set('aGlow', new THREE.BufferAttribute(glow, 3));
  set('skinIndex', new THREE.BufferAttribute(bone, 4)); set('skinWeight', new THREE.BufferAttribute(weight, 4, true));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

