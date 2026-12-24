/**
 * Кузница: собирает много мелких деталей в один меш с общим материалом.
 * Цвет, шероховатость, металл и свечение лежат в вершинах, картинки — в общем атласе,
 * поэтому целое оружие рисуется за несколько вызовов.
 */
import * as THREE from 'three';
import { atlasTexture, cellRect, BLANK_UV, type Cell } from './atlas';

/**
 * Режимы свечения. Обычное свечение — число до 10; особые режимы сдвинуты на десяток,
 * остаток от него — сила. Фаза радуги хранится на месте шероховатости.
 */
export const FX = { rainbow: 10, keycap: 20, heat: 30, mask: 40 } as const;

/** Общее время для радуги: одно на все стволы. */
const uTime = { value: 0 };
export const setForgeTime = (t: number) => { uTime.value = t; };

export interface UberUniforms { uHeat: { value: number }; uWet: { value: number }; uPee: { value: number }; uFlash: { value: number } }
export interface UberMaterial extends THREE.MeshStandardMaterial { u: UberUniforms }

const FRAG_PARS = /* glsl */`
varying vec3 vMat; varying vec3 vObj;
uniform float uTime, uHeat, uWet, uPee, uFlash;
vec3 hue(float h){ return clamp(abs(fract(h + vec3(0., .6667, .3333)) * 6. - 3.) - 1., 0., 1.); }
float cellNoise(vec2 p){ return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
`;
const FRAG_COLOR = /* glsl */`
vec4 decal = texture2D(map, vMapUv);
bool isMask = vMat.z >= 39.5;
diffuseColor.rgb = isMask ? vec3(.012,.015,.03) : vColor.rgb * (1. - decal.a) + decal.rgb;
#ifdef SOAKABLE
  // Потёки стекают по предплечью: вытянутый шум, который медленно ползёт.
  float dr = cellNoise(vec2(vObj.x * 130., 3.)) * .6 + .4;
  float run = smoothstep(.5, .66, sin(vObj.x * 160. + sin(vObj.z * 34. + uTime * .8) * 1.6) * .5 + .5) * dr;
  float pk = uPee * (.05 + .93 * run);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .7, .01), pk);
  diffuseColor.rgb *= 1. - .22 * uWet;
#endif
`;
const FRAG_EMIT = /* glsl */`
if (vMat.z < 9.5) totalEmissiveRadiance += diffuseColor.rgb * vMat.z;
else if (vMat.z < 19.5) { vec3 c = hue(vMat.x - uTime * .22); diffuseColor.rgb = c * .5; totalEmissiveRadiance += (c * c + .04) * (vMat.z - 10.); }
else if (vMat.z < 29.5) { vec3 c = hue(vMat.x - uTime * .22); totalEmissiveRadiance += (c * .9 + .1) * decal.a * (vMat.z - 20.); }
else if (vMat.z < 39.5) {
  float h = clamp(uHeat, 0., 1.);
  vec3 cold = vec3(.05, .75, .45), hot = mix(vec3(1., .22, .02), vec3(1., .8, .35), smoothstep(.55, 1., h));
  totalEmissiveRadiance += mix(cold * .45, hot * (1. + 2.4 * h), smoothstep(.04, .4, h)) * (vMat.z - 30.);
}
else totalEmissiveRadiance += vColor.rgb * decal.a * (vMat.z - 40.);
totalEmissiveRadiance += vec3(uFlash);
#ifdef SOAKABLE
totalEmissiveRadiance += vec3(.42, .27, .0) * uPee * run;
#endif
`;

function makeUber(soakable: boolean): UberMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: atlasTexture() }) as UberMaterial;
  m.u = { uHeat: { value: 0 }, uWet: { value: 0 }, uPee: { value: 0 }, uFlash: { value: 0 } };
  if (soakable) m.defines = { ...m.defines, SOAKABLE: '' };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.u, { uTime });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aMat; varying vec3 vMat; varying vec3 vObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = aMat; vObj = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_PARS)
      .replace('#include <map_fragment>', '')
      .replace('#include <color_fragment>', FRAG_COLOR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = (vMat.z >= 9.5 && vMat.z < 29.5) ? .5 : vMat.x;\n#ifdef SOAKABLE\nroughnessFactor = mix(roughnessFactor, .06, uWet * .85);\n#endif')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.y;')
      .replace('#include <emissivemap_fragment>', FRAG_EMIT);
  };
  m.customProgramCacheKey = () => 'dz-uber' + (soakable ? '-soak' : '');
  return m;
}
let shared: UberMaterial | undefined;
/** Общий материал всего оружия. Не менять: им рисуются все стволы сразу. */
export const uber = (): UberMaterial => (shared ??= makeUber(false));
/** Свой экземпляр: для нагрева рельсы и мокрых рук. Программа видеокарты при этом общая. */
export const ownUber = (soakable = false): UberMaterial => makeUber(soakable);

export interface Opt {
  rx?: number; ry?: number; rz?: number;
  sx?: number; sy?: number; sz?: number;
  rough?: number; metal?: number; glow?: number;
  /** Картинка из атласа, натянутая на UV детали. */
  cell?: Cell;
  /** Фаза радуги по месту вершины. */
  phase?: (p: THREE.Vector3) => number;
  /** UV детали уже указывают в атлас; отрицательные — «без картинки». */
  rawUv?: boolean;
  /** Привязка к костям: две кости и доля второй. Точка — в позе привязки. */
  skin?: (p: THREE.Vector3) => readonly [number, number, number];
}

const M = new THREE.Matrix4(), N = new THREE.Matrix3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const P = new THREE.Vector3(), S = new THREE.Vector3(), V = new THREE.Vector3(), C = new THREE.Color();

export const METAL: Opt = { rough: 0.28, metal: 0.85 };
export const GOLD: Opt = { rough: 0.22, metal: 0.9 };
export const RUBBER: Opt = { rough: 0.85 };

export class Forge {
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = [];
  private col: number[] = []; private mat: number[] = []; private idx: number[] = [];
  private si: number[] = []; private sw: number[] = [];
  /** Дополнительное преобразование поверх места детали: так детали пальцев кладутся в систему их кости. */
  pre: THREE.Matrix4 | null = null;

  add(g: THREE.BufferGeometry, color: string, x: number, y: number, z: number, o: Opt = {}): this {
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), S.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1));
    if (this.pre) M.premultiply(this.pre);
    N.getNormalMatrix(M);
    C.set(color);
    const p = g.getAttribute('position'), nn = g.getAttribute('normal'), t = g.getAttribute('uv');
    const base = this.pos.length / 3;
    const rect = o.cell ? cellRect(o.cell) : null;
    const rough = o.rough ?? 0.5, metal = o.metal ?? 0, glow = o.glow ?? 0;
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(p, i).applyMatrix4(M);
      this.pos.push(V.x, V.y, V.z);
      if (o.skin) { const [a, b, w] = o.skin(V); this.si.push(a, b, 0, 0); this.sw.push(1 - w, w, 0, 0); }
      this.mat.push(o.phase ? o.phase(V) : rough, metal, glow);
      V.fromBufferAttribute(nn, i).applyMatrix3(N).normalize();
      this.nor.push(V.x, V.y, V.z);
      if (o.rawUv && t && t.getX(i) >= 0) this.uv.push(t.getX(i), t.getY(i));
      else if (rect && t) this.uv.push(rect[0] + (rect[2] - rect[0]) * t.getX(i), rect[1] + (rect[3] - rect[1]) * t.getY(i));
      else this.uv.push(BLANK_UV[0], BLANK_UV[1]);
      this.col.push(C.r, C.g, C.b);
    }
    const flip = M.determinant() < 0;
    const n = g.index ? g.index.count : p.count;
    const at = (i: number) => base + (g.index ? g.index.getX(i) : i);
    for (let i = 0; i < n; i += 3) flip ? this.idx.push(at(i), at(i + 2), at(i + 1)) : this.idx.push(at(i), at(i + 1), at(i + 2));
    return this;
  }
  box(w: number, h: number, d: number, r: number, color: string, x = 0, y = 0, z = 0, o?: Opt) { return this.add(bevelBox(w, h, d, r), color, x, y, z, o); }
  /** Диск или труба вдоль Z с мягкими кромками. */
  drum(r: number, h: number, color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 16, bevel = Math.min(r, h) * 0.18) { return this.add(drum(r, r, h, bevel, seg), color, x, y, z, o); }
  /** Простой цилиндр вдоль Z без фаски: для мелочи и стволов. */
  rod(r: number, h: number, color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 7) { return this.add(new THREE.CylinderGeometry(r, r, h, seg).rotateX(Math.PI / 2), color, x, y, z, o); }
  cone(r0: number, r1: number, h: number, color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 14, bevel = Math.min(r0, r1, h) * 0.15) { return this.add(drum(r0, r1, h, bevel, seg), color, x, y, z, o); }
  /** Кольцо вокруг оси Z. */
  ring(ro: number, ri: number, h: number, color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 20) { return this.add(ring(ro, ri, h, seg), color, x, y, z, o); }
  ball(r: number, color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 10) { return this.add(new THREE.SphereGeometry(r, seg, Math.max(5, Math.round(seg * 0.7))), color, x, y, z, o); }
  tube(pts: number[][], r: number, color: string, o?: Opt, seg = 14, rad = 6, closed = false) {
    const c = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2])), closed);
    return this.add(new THREE.TubeGeometry(c, seg, r, rad, closed), color, 0, 0, 0, o);
  }
  /** Тело вращения вокруг Z: пары [радиус, z] от заднего конца к переднему. */
  lathe(profile: number[][], color: string, x = 0, y = 0, z = 0, o?: Opt, seg = 16) { return this.add(latheZ(profile, seg), color, x, y, z, o); }
  /** Плоская фигура в плоскости YZ, выдавленная по X: приклады, скобы, плавники. Точки [z, y]. */
  slab(pts: number[][], depth: number, bevel: number, color: string, x = 0, y = 0, z = 0, o?: Opt) { return this.add(slab(pts, depth, bevel), color, x, y, z, o); }
  /** Картинка из атласа; без поворота смотрит в +Z. under — цвет поверхности под прозрачными местами. */
  decal(cell: Cell, w: number, h: number, under: string, x: number, y: number, z: number, o: Opt = {}) { return this.add(new THREE.PlaneGeometry(w, h), under, x, y, z, { ...o, cell }); }

  get triangles() { return this.idx.length / 3; }

  /** Рука сужается к локтю сильнее, чем в жизни: у самого глаза предплечье иначе кажется бревном. */
  private slim() {
    for (let i = 0; i < this.si.length; i += 4) {
      if (this.si[i] > 1) continue;
      const p = (i / 4) * 3, k = 1 - 0.24 * Math.min(1, Math.max(0, (this.pos[p + 2] - 0.04) / 0.2));
      this.pos[p] *= k; this.pos[p + 1] *= k;
    }
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.mat, 3));
    if (this.si.length) {
      this.slim();
      if (this.si.length / 4 !== this.pos.length / 3) throw new Error('WEAPON_SKIN_PARTIAL: часть деталей не привязана к костям');
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    }
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

const cache = new Map<string, THREE.BufferGeometry>();
/** Геометрия строится один раз на вид детали и команду и живёт до конца игры. */
export function forged(key: string, make: (f: Forge) => void): THREE.BufferGeometry {
  let g = cache.get(key);
  if (!g) { const f = new Forge(); make(f); g = f.build(); cache.set(key, g); }
  return g;
}

/** Меш из кузницы. Общая геометрия и общий материал: при dispose оружия их не трогаем. */
export function part(g: THREE.BufferGeometry, x = 0, y = 0, z = 0, m: THREE.Material = uber()): THREE.Mesh {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = true; o.receiveShadow = true;
  return o;
}
export function anchor(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): THREE.Object3D {
  const o = new THREE.Object3D();
  o.position.set(x, y, z); o.rotation.set(rx, ry, rz);
  return o;
}

// ───────── Геометрии ─────────

/** Ящик с фаской за 44 треугольника: нормали у фаски переходные, поэтому выглядит скруглённым. */
export function bevelBox(w: number, h: number, d: number, r: number): THREE.BufferGeometry {
  const half = [w / 2, h / 2, d / 2], b = Math.min(r, half[0] * 0.95, half[1] * 0.95, half[2] * 0.95);
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  // Номер вершины: угол (3 бита знаков) × ось грани.
  const id = (sx: number, sy: number, sz: number, a: number) => ((sx > 0 ? 1 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 4 : 0)) * 3 + a;
  for (let c = 0; c < 8; c++) {
    const s = [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1];
    for (let a = 0; a < 3; a++) {
      const p = s.map((v, i) => v * (i === a ? half[i] : half[i] - b));
      pos.push(...p); nor.push(a === 0 ? s[0] : 0, a === 1 ? s[1] : 0, a === 2 ? s[2] : 0);
      const u = a === 0 ? -s[0] * p[2] / d : p[0] / w, v = a === 1 ? -s[1] * p[2] / d : p[1] / h;
      uv.push((a === 2 ? s[2] * u : u) + 0.5, v + 0.5);
    }
  }
  const tri = (i: number, j: number, k: number) => {
    const ax = pos[j * 3] - pos[i * 3], ay = pos[j * 3 + 1] - pos[i * 3 + 1], az = pos[j * 3 + 2] - pos[i * 3 + 2];
    const bx = pos[k * 3] - pos[i * 3], by = pos[k * 3 + 1] - pos[i * 3 + 1], bz = pos[k * 3 + 2] - pos[i * 3 + 2];
    const out = (ay * bz - az * by) * (nor[i * 3] + nor[j * 3] + nor[k * 3]) + (az * bx - ax * bz) * (nor[i * 3 + 1] + nor[j * 3 + 1] + nor[k * 3 + 1]) + (ax * by - ay * bx) * (nor[i * 3 + 2] + nor[j * 3 + 2] + nor[k * 3 + 2]);
    out >= 0 ? idx.push(i, j, k) : idx.push(i, k, j);
  };
  const S2 = [-1, 1];
  for (const s of S2) {
    tri(id(s, -1, -1, 0), id(s, 1, -1, 0), id(s, 1, 1, 0)); tri(id(s, -1, -1, 0), id(s, 1, 1, 0), id(s, -1, 1, 0));
    tri(id(-1, s, -1, 1), id(1, s, -1, 1), id(1, s, 1, 1)); tri(id(-1, s, -1, 1), id(1, s, 1, 1), id(-1, s, 1, 1));
    tri(id(-1, -1, s, 2), id(1, -1, s, 2), id(1, 1, s, 2)); tri(id(-1, -1, s, 2), id(1, 1, s, 2), id(-1, 1, s, 2));
  }
  if (b > 0) {
    for (const s of S2) for (const t of S2) {
      const q = (a: number, bb: number, c: number, d2: number) => { tri(a, bb, c); tri(a, c, d2); };
      q(id(s, t, -1, 0), id(s, t, -1, 1), id(s, t, 1, 1), id(s, t, 1, 0));
      q(id(s, -1, t, 0), id(s, -1, t, 2), id(s, 1, t, 2), id(s, 1, t, 0));
      q(id(-1, s, t, 1), id(-1, s, t, 2), id(1, s, t, 2), id(1, s, t, 1));
      for (const v of S2) tri(id(s, t, v, 0), id(s, t, v, 1), id(s, t, v, 2));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** Цилиндр вдоль Z с фаской. r0 — задний радиус (+Z), r1 — передний (−Z). UV торцов — круг в картинке. */
export function drum(r0: number, r1: number, h: number, bevel: number, seg: number): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const hh = h / 2, slope = (r0 - r1) / h, sl = Math.hypot(1, slope);
  // Четыре кольца: торец +Z, бок у +Z, бок у −Z, торец −Z.
  const rings: [number, number, number, number, number][] = [
    [r0 - bevel, hh, 0, 1, 1], [r0, hh - bevel, 1 / sl, -slope / sl, 0], [r1, -hh + bevel, 1 / sl, -slope / sl, 0], [r1 - bevel, -hh, 0, -1, 1]];
  for (const [r, z, nr, nz, cap] of rings) for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    pos.push(c * r, s * r, z); nor.push(c * nr, s * nr, nz);
    cap ? uv.push(0.5 + (z > 0 ? c : -c) * 0.5, 0.5 + s * 0.5) : uv.push(0, 0);
  }
  for (let k = 0; k < 3; k++) for (let i = 0; i < seg; i++) {
    const j = (i + 1) % seg, a = k * seg + i, b = k * seg + j, c = a + seg, d = b + seg;
    idx.push(a, c, b, b, c, d);
  }
  for (let i = 1; i < seg - 1; i++) { idx.push(0, i, i + 1); idx.push(3 * seg, 3 * seg + i + 1, 3 * seg + i); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export function ring(ro: number, ri: number, h: number, seg: number): THREE.BufferGeometry {
  const hh = h / 2, m = (ro + ri) / 2;
  // Ромбовидное сечение с мягкими нормалями читается как круглое.
  return latheZ([[ri, 0], [m, hh], [ro, 0], [m, -hh], [ri, 0]], seg);
}

/** Тело вращения вокруг Z. Обход профиля — снаружи внешняя сторона, если z убывает. */
export function latheZ(profile: number[][], seg: number): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(Math.max(r, 1e-5), -z)), seg);
  g.rotateX(-Math.PI / 2);
  return g;
}

export function slab(pts: number[][], depth: number, bevel: number): THREE.BufferGeometry {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 4 });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  g.rotateY(Math.PI / 2);
  return g;
}

/** Сверхэллипсоид: округлая «мыльная» форма. p=1 — шар, меньше — ближе к ящику. */
export function blob(w: number, h: number, d: number, p = 0.6, seg = 12): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.7)));
  const a = g.getAttribute('position');
  const f = (v: number, k: number) => Math.sign(v) * Math.abs(v) ** p * k * 0.5;
  const nrm = g.getAttribute('normal');
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i), z = a.getZ(i);
    a.setXYZ(i, f(x, w), f(y, h), f(z, d));
    V.set(Math.sign(x) * Math.abs(x) ** (2 - p) / w, Math.sign(y) * Math.abs(y) ** (2 - p) / h, Math.sign(z) * Math.abs(z) ** (2 - p) / d).normalize();
    nrm.setXYZ(i, V.x, V.y, V.z);
  }
  return g;
}

export const mix = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
