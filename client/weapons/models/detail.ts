/**
 * Мелкая фактура поверхностей: шагрень, шлифовка, карбон, накатка… Один слоёный массив текстур на всё оружие.
 * В каждом слое: R и G — наклон рельефа по u и v, B — множитель цвета, A — прибавка шероховатости; 0.5 — «ничего».
 */
import * as THREE from 'three';

const N = 256;
/** Имя → номер слоя, размер плитки в метрах, сила по умолчанию. Слой 0 — пятна и царапины для потёртостей. */
export const TEX = {
  none: { layer: 0, tile: 1, k: 0 },
  /** Литой пластик: мелкая шагрень. */
  grain: { layer: 1, tile: 0.05, k: 0.42 },
  /** Шлифованный металл: риски вдоль самой длинной стороны, у тел вращения — по кругу. */
  brushed: { layer: 2, tile: 0.075, k: 0.55 },
  carbon: { layer: 3, tile: 0.022, k: 1 },
  /** Накатка: пирамидки на винтах и рукоятях. */
  knurl: { layer: 4, tile: 0.014, k: 1 },
  /** Оплётка кабелей и ткань. */
  braid: { layer: 5, tile: 0.0125, k: 1 },
  /** Резина с пупырышками. */
  stipple: { layer: 6, tile: 0.024, k: 1 },
  /** Перфорированный лист: дырочки сотами. */
  perf: { layer: 7, tile: 0.03, k: 1 },
  /** Литой или кованый металл, шершавая краска. */
  cast: { layer: 8, tile: 0.045, k: 0.8 },
  /** Поперечные рёбра: гофра, насечка. */
  ribs: { layer: 9, tile: 0.02, k: 1 },
} as const;
export type Tex = keyof typeof TEX;
const LAYERS = 10;

/** Один и тот же рисунок при каждом запуске. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Плавный шум без швов: fu×fv узлов на плитку, прибавляется к out. */
function noise(out: Float32Array, fu: number, fv: number, amp: number, seed: number) {
  const r = rng(seed), g = Float32Array.from({ length: fu * fv }, () => r() * 2 - 1);
  for (let y = 0; y < N; y++) {
    const v = (y / N) * fv, j = v | 0, b = v - j, tv = b * b * (3 - 2 * b), j0 = j * fu, j1 = ((j + 1) % fv) * fu;
    for (let x = 0; x < N; x++) {
      const u = (x / N) * fu, i = u | 0, a = u - i, tu = a * a * (3 - 2 * a), i1 = (i + 1) % fu;
      const p = g[j0 + i] + (g[j0 + i1] - g[j0 + i]) * tu, q = g[j1 + i] + (g[j1 + i1] - g[j1 + i]) * tu;
      out[y * N + x] += (p + (q - p) * tv) * amp;
    }
  }
  return out;
}
/** Ячейки: расстояние до ближайшей точки, 0..~1 в долях ячейки. */
function cells(n: number, seed: number) {
  const r = rng(seed), px = Float32Array.from({ length: n * n }, () => r()), py = Float32Array.from({ length: n * n }, () => r()), out = new Float32Array(N * N), X = new Float32Array(9), Y = new Float32Array(9), from = (i: number) => Math.ceil((i * N) / n);
  // Идём по ячейкам: девять соседних точек одни на всю ячейку
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    for (let b = -1, o = 0; b <= 1; b++) for (let a = -1; a <= 1; a++, o++) { const k = ((j + b + n) % n) * n + ((i + a + n) % n); X[o] = i + a + px[k]; Y[o] = j + b + py[k]; }
    for (let y = from(j); y < from(j + 1); y++) for (let x = from(i); x < from(i + 1); x++) {
      const u = (x / N) * n, v = (y / N) * n; let best = 9;
      for (let o = 0; o < 9; o++) { const dx = X[o] - u, dy = Y[o] - v, d = dx * dx + dy * dy; if (d < best) best = d; }
      out[y * N + x] = Math.sqrt(best);
    }
  }
  return out;
}
const map = (f: (u: number, v: number) => number) => { const o = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) o[y * N + x] = f((x + 0.5) / N, (y + 0.5) / N); return o; };
const blank = () => new Float32Array(N * N);
const frac = (v: number) => v - Math.floor(v);
const tri = (v: number) => Math.abs(frac(v) * 2 - 1);
const step = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

interface Layer { h: Float32Array; gain: (i: number) => number; rough: (i: number) => number }

function layers(): Layer[] {
  const stains = noise(noise(noise(noise(blank(), 4, 4, 0.5, 11), 9, 9, 0.3, 12), 22, 22, 0.18, 13), 60, 60, 0.1, 14);
  const c = cells(30, 21), fine = noise(blank(), 90, 90, 1, 22), hair = noise(noise(noise(blank(), 3, 128, 0.5, 31), 2, 40, 0.16, 32), 2, 200, 0.6, 33);
  // Саржа 2×2: нить идёт поверх двух соседних и ныряет под две.
  const T = 8, over = (i: number, j: number) => ((i - j) % 4 + 4) % 4 < 2;
  const carbonAt = (u: number, v: number) => {
    const a = u * T, b = v * T, i = Math.floor(a), j = Math.floor(b), up = over(i, j), across = up ? a - i : b - j, along = up ? b - j : a - i;
    const edge = up ? (over(i, j - 1) ? 0 : 1 - along) + (over(i, j + 1) ? 0 : along) : (over(i - 1, j) ? 1 - along : 0) + (over(i + 1, j) ? along : 0);
    return { up, h: Math.sin(across * Math.PI) ** 0.6 * (1 - 0.55 * edge ** 3), fibre: across };
  };
  const braidAt = (u: number, v: number) => {
    const a = (u + v) * 6, b = (u - v) * 6, i = Math.floor(a), j = Math.floor(b), up = ((i + j) & 1) === 0, s = up ? a - i : b - j, t = up ? b - j : a - i;
    return Math.sin(s * Math.PI) ** 0.7 * (0.35 + 0.65 * Math.sin(t * Math.PI));
  };
  const dots = (u: number, v: number, n: number, m: number) => { const y = v * m, j = Math.floor(y), x = u * n + (j & 1) * 0.5; return Math.hypot(frac(x) - 0.5, ((frac(y) - 0.5) * n) / m); };
  const carbon = map((u, v) => carbonAt(u, v).h), braid = map(braidAt), holes = map((u, v) => dots(u, v, 8, 10));
  const at = (f: (u: number, v: number) => number) => (i: number) => f(((i % N) + 0.5) / N, (Math.floor(i / N) + 0.5) / N);
  const fibre = at((u, v) => { const k = carbonAt(u, v); return (k.up ? 1.22 : 0.72) * (0.93 + 0.07 * Math.sin(k.fibre * 40)); });
  const zero = () => 0, one = () => 1;
  return [
    { h: stains, gain: (i) => 1 + stains[i] * 0.9, rough: (i) => fine[i] * 0.3 },
    { h: c.map((d, i) => -step(0.05, 0.75, d) * 1.5 + fine[i] * 0.16), gain: (i) => 1.03 - 0.12 * step(0.35, 0.8, c[i]), rough: (i) => 0.12 * step(0.3, 0.8, c[i]) },
    { h: hair.map((v) => v * 0.42), gain: (i) => 1 + hair[i] * 0.16, rough: (i) => hair[i] * 0.16 },
    { h: carbon.map((v) => v * 3), gain: fibre, rough: (i) => 0.25 * (1 - carbon[i]) },
    { h: map((u, v) => Math.min(tri((u + v) * 5), tri((u - v) * 5)) * 7), gain: at((u, v) => 0.62 + 0.62 * Math.min(1, 1.6 * Math.min(tri((u + v) * 5), tri((u - v) * 5)))), rough: zero },
    { h: braid.map((v) => v * 4), gain: (i) => 0.4 + 0.72 * step(0.05, 0.6, braid[i]), rough: (i) => 0.2 * (1 - braid[i]) },
    { h: map((u, v) => Math.sqrt(Math.max(0, 1 - (dots(u, v, 12, 14) / 0.36) ** 2)) * 3.2), gain: at((u, v) => (dots(u, v, 12, 14) < 0.36 ? 1.1 : 0.8)), rough: zero },
    { h: holes.map((d) => step(0.3, 0.38, d) * 4), gain: (i) => 0.05 + 0.95 * step(0.3, 0.35, holes[i]), rough: (i) => (holes[i] < 0.33 ? 0.5 : 0) },
    { h: noise(noise(blank(), 40, 40, 1, 81), 85, 85, 0.6, 82), gain: one, rough: (i) => fine[i] * 0.1 },
    { h: map((u) => Math.cos(u * Math.PI * 2 * 5) * 2.6), gain: at((u) => 0.78 + 0.3 * (0.5 + 0.5 * Math.cos(u * Math.PI * 2 * 5))), rough: zero },
  ];
}

let tex: THREE.DataArrayTexture | undefined;
export function detailTexture(): THREE.DataArrayTexture {
  if (tex) return tex;
  const data = new Uint8Array(N * N * 4 * LAYERS), list = layers();
  if (list.length !== LAYERS) throw new Error(`WEAPON_DETAIL_LAYERS: слоёв фактуры ${list.length}, а нужно ${LAYERS}`);
  // Этот вид массива сам округляет и обрезает до 0..255
  const put = new Uint8ClampedArray(data.buffer), M = N - 1; let o = 0;
  for (const { h, gain, rough } of list) for (let y = 0; y < N; y++) {
    const up = ((y + M) & M) * N, dn = ((y + 1) & M) * N, row = y * N;
    for (let x = 0; x < N; x++, o += 4) {
      const i = row + x;
      // Высота задана в точках картинки, поэтому разность соседей и есть наклон.
      put[o] = 128 + (h[row + ((x + 1) & M)] - h[row + ((x + M) & M)]) * 63.75; put[o + 1] = 128 + (h[dn + x] - h[up + x]) * 63.75;
      put[o + 2] = gain(i) * 127.5; put[o + 3] = 127.5 + rough(i) * 255;
    }
  }
  tex = new THREE.DataArrayTexture(data, N, N, LAYERS);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
  return tex;
}
