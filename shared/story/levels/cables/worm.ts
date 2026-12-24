/** Червь Легаси: по каким дугам он ползёт. Одна формула у сервера (куда попали) и клиента (где рисовать). */
import type { V3 } from '../../../protocol';
import type { HitPart, MobDef, MobPose } from '../../mobs';
import { humanoid, MOB } from '../../mobs';
import { ARENA } from './spots';

/** Действия: чем занят (поле act). */
export const WORM = { HIDE: 0, ARCH: 1, COIL: 2, ORBIT: 3, RISE: 4, FROZEN: 5, ROAR: 6, SPIT: 7, BEAM: 8, RAGE: 9 } as const;
/**
 * Поза. p0 — дорога (PATH), p1 — сколько метров проползла голова, p2 — азимут: над какой площадкой дуга, куда вытянута шея,
 * p3 — насколько шея вытянута к цели 0..1, p4 — пасть 0..1, p5 — лёд 0..1, p6 — какие разъёмы открыты (биты), p7 — жар третьей фазы 0..1.
 */
export const PATH = { ARCH: 0, COIL: 1, ORBIT: 2 } as const;

/**
 * Во сколько раз червь в мире крупнее, чем в кузнице. Своя мера тела — «звеньевые» метры: в них SEG, NECK, LENGTH, girth и все d.
 * Пройденный путь (p1) и дороги — настоящие метры; переводит wormPoint.
 */
export const BULK = 1.42;
/** Тело: звенья через SEG метров, дальше хвост. */
export const SEG = 2.05, SEGS = 18, NECK = 3.6, LENGTH = NECK + SEG * SEGS + 3.4;
/** Толщина на расстоянии d от носа. */
export const girth = (d: number): number => (d < NECK ? 1.75 : d > LENGTH - 9 ? Math.max(0.45, 1.75 * (LENGTH - d) / 9) : 1.75);
/** Звенья с разъёмами: сюда бьют, пока они заморожены и открыты. */
export const PLUGS: readonly number[] = [1, 5, 9, 13, 17];
/** Где середина звена i, м от носа. */
export const segAt = (i: number): number => NECK + SEG * (i + 0.5);
/** Длина от носа до кончика хвоста, настоящие метры. */
export const REAL_LENGTH = LENGTH * BULK;

interface Curve { x: Float32Array; y: Float32Array; z: Float32Array; length: number }
const STEP = 0.5;
/** Дорога как ровные полуметровые шаги по гладкой кривой через точки. */
function curve(pts: readonly (readonly [number, number, number])[]): Curve {
  const raw: V3[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < 24; k++) { const t = k / 24, t2 = t * t, t3 = t2 * t; raw.push([0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)) as V3); }
  }
  raw.push([...pts[pts.length - 1]] as V3);
  const out: V3[] = [raw[0]]; let left = STEP;
  for (let i = 1; i < raw.length; i++) {
    let [px, py, pz] = raw[i - 1]; const [qx, qy, qz] = raw[i];
    for (;;) { const l = Math.hypot(qx - px, qy - py, qz - pz); if (l < left) { left -= l; break; } const k = left / l; px += (qx - px) * k; py += (qy - py) * k; pz += (qz - pz) * k; out.push([px, py, pz]); left = STEP; }
  }
  return { x: Float32Array.from(out, (p) => p[0]), y: Float32Array.from(out, (p) => p[1]), z: Float32Array.from(out, (p) => p[2]), length: (out.length - 1) * STEP };
}
/**
 * Дуга в плоскости «азимут — высота»: из пропасти снаружи, низко над площадкой и вниз, к колонне. x — радиус.
 * Над площадкой брюхо идёт в трёх метрах от пола: пасть почти скребёт железо, но голов не задевает.
 */
const ARCH = curve([[38, -36, 0], [31.5, -16, 0], [26.4, 0, 0], [24, 9.8, 0], [21.2, 15.4, 0], [15.4, 17.7, 0], [10.2, 16.2, 0], [7.2, 11, 0], [6.9, 0, 0], [6.9, -16, 0], [6.9, -40, 0]]);
/** Облёт снаружи: поднялся, круг, ушёл вниз. */
const ORBIT = curve((() => {
  const pts: [number, number, number][] = [[34, -34, 0], [30, -16, 0]], R = 24.4, n = 22, turn = Math.PI * 1.9;
  for (let i = 0; i <= n; i++) { const a = 0.5 + (turn * i) / n; pts.push([Math.cos(a) * R, i === 0 ? 4 : i === n ? 3 : 13.2 + Math.sin(i * 0.9) * 0.7, Math.sin(a) * R]); }
  const a = 0.5 + turn + 0.35; pts.push([Math.cos(a) * 29, -14, Math.sin(a) * 29], [Math.cos(a + 0.2) * 33, -36, Math.sin(a + 0.2) * 33]);
  return pts;
})());
export const ORBIT_LENGTH = ORBIT.length;
/** На каком метре дуги голова ровно над площадкой. */
export const ARCH_TOP = (() => { let best = 0; for (let i = 0; i < ARCH.y.length; i++) if (ARCH.y[i] > ARCH.y[best]) best = i; return best * STEP; })();

const lerpAt = (a: Float32Array, d: number): number => { const f = d / STEP, i = Math.floor(f); if (i < 0) return a[0] + (a[1] - a[0]) * f; if (i >= a.length - 1) return a[a.length - 1] + (a[a.length - 1] - a[a.length - 2]) * (f - a.length + 1); return a[i] + (a[i + 1] - a[i]) * (f - i); };
const smooth = (k: number) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };

/** Виток вокруг колонны: радиус, подъём на метр длины, высота верхнего витка. */
const COIL = { r: 7.2, climb: 0.118, top: 18.5 } as const;
/** Сколько метров ползти, чтобы голова встала на место. */
export const COIL_LENGTH = 40;
export type WormPose = Pick<MobPose, 'p0' | 'p1' | 'p2' | 'p3'>;

/** Точка тела на расстоянии d от носа, от середины арены (y — мировая высота минус высота площадок). Для туловища, головы и попаданий. */
export function wormPoint(m: WormPose, d: number, out: V3): V3 {
  const path = Math.round(m.p0), c = Math.cos(m.p2), s = Math.sin(m.p2);
  d *= BULK;
  if (path === PATH.ARCH) {
    const at = m.p1 - d, r = lerpAt(ARCH.x, at);
    out[0] = r * c; out[1] = lerpAt(ARCH.y, at) - ARENA.y; out[2] = r * s;
    return out;
  }
  if (path === PATH.ORBIT) {
    const at = m.p1 - d, x = lerpAt(ORBIT.x, at), z = lerpAt(ORBIT.z, at);
    out[0] = x * c - z * s; out[1] = lerpAt(ORBIT.y, at) - ARENA.y; out[2] = x * s + z * c;
    return out;
  }
  // Виток: шея отходит от колонны наружу и вверх, остальное лежит спиралью. Пока не вполз, всё опущено в пропасть.
  const rest = Math.max(0, COIL_LENGTH - m.p1), neck = 13.2, k = smooth(1 - d / neck) * m.p3, back = Math.max(0, d - 2.8) + rest;
  const a = m.p2 - 0.55 * m.p3 - back / COIL.r, r = COIL.r;
  const y = COIL.top - back * COIL.climb - Math.max(0, back - 53) * 0.5 - rest * 0.8 - ARENA.y;
  const sx = r * Math.cos(a), sz = r * Math.sin(a), reach = 12.4 - Math.min(d, neck) * 0.34, up = 21.2 - ARENA.y - (d / neck) ** 2 * 2.6 - 2.5 * Math.max(0, 1 - d / 6.2) ** 2 - rest * 0.8;
  out[0] = sx + (reach * c - sx) * k; out[1] = y + (up - y) * k; out[2] = sz + (reach * s - sz) * k;
  return out;
}
const fore: V3 = [0, 0, 0], aft: V3 = [0, 0, 0];
/** Куда смотрит брюхо с разъёмами у точки d: в дуге — внутрь неё, к площадке; на витке — наружу, к людям; на вытянутой шее — вниз. */
export function wormBelly(m: WormPose, d: number, at: V3, out: V3): V3 {
  const path = Math.round(m.p0), l = Math.hypot(at[0], at[2]) || 1, c = at[0] / l, s = at[2] / l;
  if (path === PATH.ARCH) {
    wormPoint(m, d - 0.5, fore); wormPoint(m, d + 0.5, aft);
    // Поворот направления ползка на четверть в плоскости дуги.
    const r = Math.hypot(fore[0], fore[2]) - Math.hypot(aft[0], aft[2]), y = fore[1] - aft[1], k = Math.hypot(r, y) || 1;
    out[0] = (-y / k) * c; out[1] = r / k; out[2] = (-y / k) * s;
    return out;
  }
  if (path === PATH.ORBIT) { out[0] = -c * 0.94; out[1] = 0.34; out[2] = -s * 0.94; return out; }
  const w = smooth(1 - (d * BULK) / 13.2) * m.p3, q = Math.hypot(1 - w, w + 0.12 * (1 - w));
  out[0] = (c * (1 - w)) / q; out[1] = (0.12 * (1 - w) - w) / q; out[2] = (s * (1 - w)) / q;
  return out;
}
/** Где пасть в мире. */
export function wormMouth(m: WormPose): V3 { const p = wormPoint(m, 0.4, [0, 0, 0]); return [p[0] + ARENA.x, p[1] + ARENA.y, p[2] + ARENA.z]; }

const at: V3 = [0, 0, 0], belly: V3 = [0, 0, 0];
/** Насколько открытый разъём торчит из середины тела. */
export const PLUG_OUT = 1.5 * BULK;
/** Ниже этого тело уже в тумане: туда не стреляют. */
const FOG = -17;
function wormParts(m: MobPose, out: HitPart[]): void {
  const open = m.flags & MOB.OPEN ? Math.round(m.p6) : 0, hot = m.p7 > 0.5;
  for (let i = 0; i < PLUGS.length; i++) {
    const d = segAt(PLUGS[i]); wormPoint(m, d, at); wormBelly(m, d, at, belly);
    if (at[1] > FOG) out.push(open & (1 << i) ? { x: at[0] + belly[0] * PLUG_OUT, y: at[1] + belly[1] * PLUG_OUT, z: at[2] + belly[2] * PLUG_OUT, r: 1.1 * BULK, mult: 2, crit: true, name: `plug${i}` } : { x: at[0] + belly[0] * BULK, y: at[1] + belly[1] * BULK, z: at[2] + belly[2] * BULK, r: BULK, mult: 0.14, name: 'lid' });
  }
  // В третьей фазе он перегрелся и держит пасть открытой: бить прямо в неё.
  wormPoint(m, 0.5, at);
  if (at[1] > FOG) out.push(hot && m.p4 > 0.3 ? { x: at[0], y: at[1], z: at[2], r: 1.35 * BULK, mult: 1.5, crit: true, name: 'mouth' } : { x: at[0], y: at[1], z: at[2], r: 1.35 * BULK, mult: 0.3, name: 'head' });
  wormPoint(m, 2.6, at); if (at[1] > FOG) out.push({ x: at[0], y: at[1], z: at[2], r: 1.7 * BULK, mult: hot ? 0.45 : 0.22, name: 'neck' });
  for (let i = 0; i < SEGS; i++) { const d = segAt(i); wormPoint(m, d, at); if (at[1] > FOG) out.push({ x: at[0], y: at[1], z: at[2], r: girth(d) * BULK, mult: 0.14, name: 'body' }); }
}

export const CABLES_MOBS: readonly MobDef[] = [
  {
    key: 'cables:worm', name: 'Червь Легаси', title: 'Написан в 1987-м. Документации нет', boss: true,
    hp: 5400, half: 2, height: 8, move: 'script', speed: 14, traits: ['electric'], parts: wormParts, top: 9,
    lines: { attack: ['НЕ ТРОГАЙ — РАБОТАЕТ', 'ЭТО НЕ БАГ, ЭТО Я', 'ПЕРЕПИШИ МЕНЯ НА RUST. ПОПРОБУЙ'], death: ['Я… УСТАРЕЛ…'] },
  },
  {
    // Дикий патч-корд: ползёт змеёй, сворачивается кольцом и бросается вилкой вперёд. Мокрый коротит, как вся электрика.
    key: 'cables:cord', name: 'Гадюка RJ-45', hp: 48, half: 0.3, height: 0.7, move: 'walk', speed: 4.3, traits: ['electric'], loot: 0.12, top: 1.15,
    parts: (m, out) => { humanoid(0.62, 0.3)(m, out); },
    lines: { spawn: ['Пш-ш-ш… нет линка!', 'Обожми меня!'], attack: ['Два-двадцать!', 'Воткнись!'], death: ['Обрыв… пары…', 'Мой штекер…'] },
  },
];
