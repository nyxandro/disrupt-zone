/**
 * Облака как из взбитых сливок: несколько вылепленных кусков (плавно слитые шары, сетка — «surface nets»), раскиданных экземплярами.
 * Светлые обнимают острова и плывут рядом, чёрные складываются в тучу. Мелкие завитки рисует шейдер по объёмному шуму.
 */
import * as THREE from 'three';
import { AIR, HAZE } from './air';

/** Повторяемая случайность: облака одинаковы у всех. */
export const dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
type Ball = readonly [x: number, y: number, z: number, r: number];

/** Плавно слитые шары → сетка. cell — шаг, blend — насколько оплывают стыки, flat — ниже этого срезано. */
export function sculpt(balls: readonly Ball[], cell: number, blend: number, flat = -Infinity): THREE.BufferGeometry {
  const pad = cell * 2, lo = [0, 1, 2].map((a) => Math.min(...balls.map((b) => b[a] - b[3])) - pad), hi = [0, 1, 2].map((a) => Math.max(...balls.map((b) => b[a] + b[3])) + pad), N = lo.map((l, a) => Math.ceil((hi[a] - l) / cell) + 1);
  const f = (x: number, y: number, z: number) => { let s = 0; for (const [bx, by, bz, r] of balls) s += Math.exp(-(Math.hypot(x - bx, y - by, z - bz) - r) / blend); const d = -Math.log(Math.max(s, 1e-30)) * blend; return Math.max(d, flat - y); };
  const V = new Float32Array(N[0] * N[1] * N[2]), id = (i: number, j: number, k: number) => i + N[0] * (j + N[1] * k);
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) V[id(i, j, k)] = f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const at = new Int32Array(V.length).fill(-1), pos: number[] = [], idx: number[] = [];
  for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) {
    let n = 0, x = 0, y = 0, z = 0;
    // Вершина — середина пересечений рёбер кубика с поверхностью.
    for (const [a, b] of EDGES) { const p = V[id(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))], q = V[id(i + (b & 1), j + (b >> 1 & 1), k + (b >> 2))]; if (p < 0 === q < 0) continue; const t = p / (p - q); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    if (!n) continue;
    at[id(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / n) * cell, lo[1] + (j + y / n) * cell, lo[2] + (k + z / n) * cell);
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) {
    const v = V[id(i, j, k)] < 0;
    if (v !== V[id(i + 1, j, k)] < 0) quad(at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)], !v);
    if (v !== V[id(i, j + 1, k)] < 0) quad(at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)], !v);
    if (v !== V[id(i, j, k + 1)] < 0) quad(at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)], !v);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  // Нормаль — уклон самой формы, а не граней: редкая сетка всё равно выглядит круглой.
  const nor = new Float32Array(pos.length), e = cell * 0.6;
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2], nx = f(x + e, y, z) - f(x - e, y, z), ny = f(x, y + e, z) - f(x, y - e, z), nz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(nx, ny, nz) || 1;
    nor[i] = nx / l; nor[i + 1] = ny / l; nor[i + 2] = nz / l;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return g;
}
const EDGES: readonly (readonly [number, number])[] = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

/** heap — кучевое с плоским брюхом, foam — вал пены вдоль края острова, bulk — глыба для тучи. Размер около единицы. */
export type Kind = 'heap' | 'foam' | 'bulk';
const RECIPE: Record<Kind, (seed: number) => Ball[]> = {
  // Валик крупных шаров, над ним горка поменьше, по бокам мелочь: круглые бока и есть то, что читается облаком.
  heap: (seed) => { const r = dice(seed), out: Ball[] = []; for (let i = 0; i < 6; i++) { const t = (i / 5 - 0.5) * 2; out.push([t * 0.78, 0.02 + r() * 0.06, (r() - 0.5) * 0.3, 0.33 - Math.abs(t) * 0.1 + r() * 0.05]); } for (let i = 0; i < 5; i++) { const t = (i / 4 - 0.5) * 2; out.push([t * 0.5 + (r() - 0.5) * 0.1, 0.3 + (1 - Math.abs(t)) * 0.26 + r() * 0.08, (r() - 0.5) * 0.24, 0.25 + (1 - Math.abs(t)) * 0.08]); } for (let i = 0; i < 9; i++) { const a = i * 0.7 + r() * 0.4; out.push([Math.cos(a) * 0.86, -0.02 + r() * 0.2, Math.sin(a) * 0.42, 0.17 + r() * 0.08]); } return out; },
  // Верх вровень с краем острова, а бока и низ — разнобой: иначе вал похож на диванный валик.
  foam: (seed) => { const r = dice(seed), out: Ball[] = []; for (let i = 0; i < 6; i++) { const t = (i / 5 - 0.5) * 2, q = 0.25 + r() * 0.13; out.push([t * 0.93, 0.27 - q, (r() - 0.5) * 0.36, q]); } for (let i = 0; i < 5; i++) { const t = (i / 4 - 0.5) * 2; out.push([t * 0.84 + (r() - 0.5) * 0.16, -0.3 - r() * 0.22, r() * 0.22, 0.2 + r() * 0.14]); } for (let i = 0; i < 6; i++) out.push([(i / 5 - 0.5) * 1.9 + (r() - 0.5) * 0.2, -0.16 + r() * 0.24, 0.26 + r() * 0.18, 0.15 + r() * 0.11]); return out; },
  bulk: (seed) => { const r = dice(seed), out: Ball[] = [[0, 0, 0, 0.6]], n = 13; for (let i = 0; i < n; i++) { const u = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + r(), q = Math.sqrt(1 - u * u), d = 0.5 + r() * 0.14; out.push([Math.cos(a) * q * d, u * d * 0.92, Math.sin(a) * q * d, 0.3 + r() * 0.12]); } return out; },
};
/** Шаг сетки: рядом, поодаль, вдали. Завитки дорисует шейдер. */
const CELL: Record<Kind, readonly [number, number, number]> = { heap: [0.13, 0.19, 0.26], foam: [0.21, 0.27, 0.32], bulk: [0.2, 0.27, 0.34] };
const shapes = new Map<string, THREE.BufferGeometry>();
/** Кусок облака: вид, номер разновидности, 0 — подробный … 2 — для дали. */
export function shape(kind: Kind, n: number, lod: number): THREE.BufferGeometry {
  const key = `${kind}${n}${lod}`; let g = shapes.get(key);
  if (!g) { g = sculpt(RECIPE[kind](11 + n * 31), CELL[kind][lod], Math.max(0.045, CELL[kind][lod] * 0.27)); shapes.set(key, g); }
  return g;
}

export interface Puff { kind: Kind; x: number; y: number; z: number; s: number; yaw: number; /** Растянуть: вверх и вглубь. */ sy?: number; sz?: number; /** 0 — закатное, 1 — грозовое. */ dark?: number; lod?: number }

const MAT = () => new THREE.ShaderMaterial({
  fog: false, alphaToCoverage: true, uniforms: AIR,
  vertexShader: /* glsl */`uniform float uT; attribute vec3 aKind; varying vec3 vN, vW; varying float vDark, vSize;
    void main(){
      mat3 r = mat3(instanceMatrix); vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.);
      vec3 s = vec3(dot(r[0], r[0]), dot(r[1], r[1]), dot(r[2], r[2])); vN = normalize(mat3(modelMatrix) * (r * (normal / s))); vDark = aKind.x; vSize = aKind.z;
      w.xyz += vN * sin(uT * .55 + aKind.y * 40. + position.x * 4.) * .018 * vSize; vW = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: /* glsl */`uniform float uT; uniform vec3 uLight; varying vec3 vN, vW; varying float vDark, vSize; ${HAZE}
    float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
    // Объёмный шум вместе с уклоном: завитки дают и цвет, и нормаль.
    vec4 vnd(vec3 x){ vec3 i = floor(x), f = fract(x), u = f * f * (3. - 2. * f), du = 6. * f * (1. - f);
      float a = h31(i), b = h31(i + vec3(1,0,0)), c = h31(i + vec3(0,1,0)), d = h31(i + vec3(1,1,0)), e = h31(i + vec3(0,0,1)), g = h31(i + vec3(1,0,1)), h = h31(i + vec3(0,1,1)), k = h31(i + vec3(1,1,1));
      float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + h, k6 = a - b - e + g, k7 = -a + b + c - d + e - g - h + k;
      return vec4(a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z, du * (vec3(k1, k2, k3) + u.yzx * vec3(k4, k5, k6) + u.zxy * vec3(k6, k4, k5) + k7 * u.yzx * u.zxy)); }
    void main(){
      vec3 v = vW - cameraPosition; float dist = length(v); v /= max(dist, 1e-3);
      float fr = 1.9 / vSize + .28; vec3 q = vW * fr + vec3(uT * .03, 0., uT * .02);
      vec4 a = vnd(q), b = vnd(q * 2.7 + 7.); float fuzz = a.x * .6 + b.x * .4;
      vec3 n = normalize(vN - (a.yzw * .20 + b.yzw * .15 * smoothstep(80., 15., dist))); float face = abs(dot(normalize(vN), v));
      // Мягкая кромка: край тает по сглаживанию кадра, поэтому облака не надо сортировать.
      // В складках сглаженная нормаль смотрит вбок, хотя грань — прямо на нас: там не таем, иначе в облаке дырки.
      float flat_ = abs(dot(normalize(cross(dFdx(vW), dFdy(vW))), v)), soft = max(smoothstep(.0, .30, face + (fuzz - .5) * .22), smoothstep(.40, .62, flat_));
      float lit = dot(n, uLight) * .5 + .5, rim = pow(1. - face, 2.), back = pow(max(0., dot(v, normalize(vec3(uSun.x, .08, uSun.z)))), 3.);
      lit += (fuzz - .5) * .12;
      vec3 c = mix(vec3(.265, .175, .455), vec3(.60, .315, .455), smoothstep(.06, .46, lit)); c = mix(c, vec3(.98, .63, .50), smoothstep(.36, .72, lit)); c = mix(c, vec3(1.16, .95, .80), smoothstep(.62, 1.0, lit));
      c = mix(c, vec3(.74, .33, .33), .38 * smoothstep(.1, .95, -n.y));
      c += vec3(1.1, .50, .20) * rim * (.10 + 1.3 * back);
      vec3 d = mix(vec3(.022, .020, .070), vec3(.125, .110, .27), smoothstep(.15, .95, lit * .8 + fuzz * .16)); d += vec3(.075, .06, .19) * rim + uFlash * vec3(.40, .46, .95) * smoothstep(.35, .8, fuzz) * (.3 + .7 * lit);
      // Край тучи, обращённый к солнцу, ещё помнит закат.
      d += vec3(.55, .17, .09) * smoothstep(.60, .98, lit) * (1. - uStorm) * .8;
      c = mix(c, d, vDark);
      float f = 1. - exp(-pow(dist * mix(.0050, .024, uStorm), 2.)); c = mix(c, hazeAt(v), f);
      gl_FragColor = vec4(c, soft);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

/** Раскладывает куски по полосам карты: невидимые полосы не рисуются. */
export function puffCloud(list: readonly Puff[], cuts: readonly number[]): THREE.Group {
  const g = new THREE.Group(), m = MAT(), piles = new Map<string, Puff[]>(), r = dice(5), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  for (const [i, p] of list.entries()) { const key = `${cuts.filter((c) => p.z > c).length}|${p.kind}|${i % (p.kind === 'bulk' ? 1 : 2)}|${p.lod ?? 0}`; let l = piles.get(key); if (!l) piles.set(key, (l = [])); l.push(p); }
  for (const [key, l] of piles) {
    // Летят на север: ближние куски рисуем первыми, заслонённые ими пиксели видеокарта уже не считает.
    l.sort((a, b) => b.z - a.z);
    const [, kind, n, lod] = key.split('|'), base = shape(kind as Kind, Number(n), Number(lod)), geo = new THREE.BufferGeometry(); geo.setAttribute('position', base.getAttribute('position')); geo.setAttribute('normal', base.getAttribute('normal')); geo.setIndex(base.index);
    const own = new Float32Array(l.length * 3), o = new THREE.InstancedMesh(geo, m, l.length);
    l.forEach((p, i) => { own[i * 3] = p.dark ?? 0; own[i * 3 + 1] = r(); own[i * 3 + 2] = p.s; o.setMatrixAt(i, M.compose(P.set(p.x, p.y, p.z), Q.setFromAxisAngle(UP, p.yaw), S.set(p.s, p.s * (p.sy ?? 1), p.s * (p.sz ?? 1)))); });
    geo.setAttribute('aKind', new THREE.InstancedBufferAttribute(own, 3));
    o.computeBoundingSphere(); o.matrixAutoUpdate = false; o.name = 'puffs'; g.add(o);
  }
  return g;
}
