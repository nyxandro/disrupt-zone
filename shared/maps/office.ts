/**
 * Арена «Офис»: стартап «Нейрослоп», 52×38 м. -Z — север, +X — восток.
 *
 *   серверная │ печатная │ переговорка │ выгорание │ туалет
 *   ресепшн   │        опенспейс с антресолью       │ зона отдыха
 *   кухня     │             питч-зона               │ кабинет босса
 *
 * Опенспейс переходит сам в себя при повороте на 180°: левая лестница ведёт на северную антресоль,
 * правая — на южную, их соединяет мостик. Внешние комнаты зеркальны по проёмам, поэтому базы равноценны.
 */
import type { MapBox, MapDef, MapLight, PickupSpot, SpawnPoint, SurfaceMat } from './types';
import { OFFICE_PROPS } from './officeProps';

const X = 26, Z = 19;
/** Низ и верх потолка первого уровня; верх заодно пол антресоли. */
const LOW = 3.4, UP = 3.6, HIGH = 6.8;
/** Половина толщины внутренней стены. */
const T = 0.12;
/** Опенспейс: оси стен. */
const OX = 14, OZ = 10;
/** Край антресоли. */
const MZ = 6.6;

const boxes: MapBox[] = [];
const box = (mat: SurfaceMat, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => {
  boxes.push({ mat, min: [Math.min(x0, x1), y0, Math.min(z0, z1)], max: [Math.max(x0, x1), y1, Math.max(z0, z1)] });
};
/** Тот же блок и его близнец по другую сторону от центра карты. */
const twin = (mat: SurfaceMat, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => {
  box(mat, x0, y0, z0, x1, y1, z1);
  box(mat, -x1, y0, -z1, -x0, y1, -z0);
};

interface Hole {
  a: number; b: number; y0?: number; y1?: number;
  /** window — внешние окна с переплётом; door — наличник; gap — голый проём; glass — разбиваемые панели. */
  as: 'door' | 'window' | 'gap' | 'glass';
  panes?: number;
}
const door = (a: number, b: number, y1 = 2.5): Hole => ({ a, b, y0: 0, y1, as: 'door' });
const win = (a: number, b: number, y0: number, y1: number, panes?: number): Hole => ({ a, b, y0, y1, as: 'window', panes });

interface WallOpt { mat: SurfaceMat; y0?: number; y1: number; lo?: number; hi?: number; holes?: Hole[] }
/** Стена вдоль оси с проёмами. Наличники и переплёты вровень со стеной: выступ цеплял бы бегущего вдоль неё. */
function wall(along: 'x' | 'z', at: number, from: number, to: number, o: WallOpt) {
  const lo = at + (o.lo ?? -T), hi = at + (o.hi ?? T), y0 = o.y0 ?? 0;
  const put = (mat: SurfaceMat, a: number, b: number, h0: number, h1: number, l = lo, h = hi) => {
    if (b - a < 1e-6 || h1 - h0 < 1e-6) return;
    if (along === 'x') box(mat, a, h0, l, b, h1, h); else box(mat, l, h0, a, h, h1, b);
  };
  let cur = from;
  for (const h of [...(o.holes ?? [])].sort((p, q) => p.a - q.a)) {
    const h0 = h.y0 ?? y0, h1 = h.y1 ?? o.y1;
    put(o.mat, cur, h.a, y0, o.y1);
    put(o.mat, h.a, h.b, y0, h0);
    put(o.mat, h.a, h.b, h1, o.y1);
    const mid = (lo + hi) / 2;
    if (h.as === 'door') {
      const f = 0.08;
      put('trim', h.a, h.a + f, h0, h1); put('trim', h.b - f, h.b, h0, h1); put('trim', h.a + f, h.b - f, h1 - f, h1);
    } else if (h.as === 'window') {
      const n = h.panes ?? Math.max(1, Math.round((h.b - h.a) / 1.9)), m = 0.07, w = (h.b - h.a - m) / n;
      put('trim', h.a, h.b, h0, h0 + m); put('trim', h.a, h.b, h1 - m, h1);
      for (let i = 0; i <= n; i++) put('trim', h.a + i * w, h.a + i * w + m, h0 + m, h1 - m, mid - 0.06, mid + 0.06);
      for (let i = 0; i < n; i++) put('window', h.a + i * w + m, h.a + (i + 1) * w, h0 + m, h1 - m, mid - 0.02, mid + 0.02);
    } else if (h.as === 'glass') {
      const n = h.panes ?? Math.round((h.b - h.a) / 1.8), m = 0.08, w = (h.b - h.a - m) / n;
      for (let i = 0; i <= n; i++) put('trim', h.a + i * w, h.a + i * w + m, h0, h1, mid - 0.05, mid + 0.05);
      for (let i = 0; i < n; i++) put('glass', h.a + i * w + m, h.a + (i + 1) * w, h0, h1, mid - 0.03, mid + 0.03);
    }
    cur = h.b;
  }
  put(o.mat, cur, to, y0, o.y1);
}

type Rect = [mat: SurfaceMat, x0: number, z0: number, x1: number, z1: number];
/** Плита, у которой внутри другого материала вставки: ковры лежат вровень с полом, без ступенек под ногами. */
function slab(base: Rect, y0: number, y1: number, inlays: Rect[] = []) {
  const [mat, x0, z0, x1, z1] = base;
  const cuts = (lo: number, hi: number, k: 1 | 2) => [...new Set([lo, hi, ...inlays.flatMap((r) => [r[k], r[k + 2] as number])])].filter((v) => v >= lo && v <= hi).sort((a, b) => a - b);
  const xs = cuts(x0, x1, 1), zs = cuts(z0, z1, 2);
  for (let j = 0; j + 1 < zs.length; j++) {
    let start = 0;
    const at = (i: number) => {
      const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2;
      return inlays.find((r) => cx > r[1] && cx < r[3] && cz > r[2] && cz < r[4])?.[0] ?? mat;
    };
    for (let i = 1; i < xs.length; i++) {
      if (i < xs.length - 1 && at(i) === at(start)) continue;
      box(at(start), xs[start], y0, zs[j], xs[i], y1, zs[j + 1]);
      start = i;
    }
  }
}

// ───────────────────────── Полы ─────────────────────────
const FL = -0.3;
slab(['serverFloor', -X, -Z, -OX, -7], FL, 0);
slab(['parquet', -X, -7, -OX, 7], FL, 0, [['carpetAccent', -22.6, -2.6, -17.8, 2.6]]);
slab(['tile', -X, 7, -OX, Z], FL, 0, [['tileDark', -26, 8.2, -24, 17.8]]);
slab(['concrete', -OX, -Z, -7.5, -OZ], FL, 0);
slab(['carpet', -7.5, -Z, 7.5, -OZ], FL, 0, [['carpetAccent', -4.9, -16.4, 4.9, -12.8]]);
slab(['carpetAccent', 7.5, -Z, OX, -OZ], FL, 0);
slab(['carpet', -OX, -OZ, OX, OZ], FL, 0, [
  ['parquet', -OX, -OZ, OX, -MZ], ['parquet', -OX, MZ, OX, OZ], ['concrete', -2, -MZ, 2, MZ],
]);
slab(['concrete', -OX, OZ, OX, Z], FL, 0, [['parquet', -6.5, OZ, 6.5, Z]]);
slab(['tile', OX, -Z, X, -7], FL, 0, [['tileDark', 15.4, -17, 25.2, -15.6], ['tileDark', 24.4, -15.6, 26, -8]]);
slab(['carpet', OX, -7, X, 7], FL, 0, [['carpetAccent', 17.4, -2.6, 23.4, 2.6]]);
slab(['parquet', OX, 7, X, Z], FL, 0, [['carpetAccent', 18.6, 10.6, 24.6, 16.6]]);

// ───────────────────────── Потолки ─────────────────────────
const C = OX + T, CZ = OZ + T;
slab(['wallDark', -X, -Z, -C, -7], LOW, UP);
slab(['ceiling', -X, -7, -C, Z], LOW, UP);
slab(['ceiling', -C, -Z, C, -CZ], LOW, UP);
slab(['ceiling', -C, CZ, C, Z], LOW, UP);
slab(['ceiling', C, -Z, X, Z], LOW, UP);
slab(['concrete', -C - 0.2, -CZ - 0.2, C + 0.2, CZ + 0.2], HIGH, HIGH + 0.25);

// ───────────────────────── Внешние стены с окнами ─────────────────────────
const OUT = 4.1;
const outer = { y1: OUT, lo: 0, hi: 0.3 }, inner = { y1: OUT, lo: -0.3, hi: 0 };
wall('x', -Z, -X - 0.3, -C, { mat: 'wallDark', ...inner });
wall('x', -Z, -C, C, { mat: 'brick', ...inner, holes: [win(-13, -8.4, 1.5, 2.9), win(-6.6, 6.6, 0.7, 3), win(8.4, 13, 0.5, 3)] });
wall('x', -Z, C, X + 0.3, { mat: 'tile', ...inner });
wall('x', Z, -X - 0.3, -C, { mat: 'tile', ...outer, holes: [win(-23.6, -15.4, 0.9, 3)] });
wall('x', Z, -C, C, { mat: 'brick', ...outer, holes: [win(-13, -7.2, 0.5, 3), win(7.2, 13, 0.5, 3)] });
wall('x', Z, C, X + 0.3, { mat: 'wood', ...outer, holes: [win(15.4, 24.8, 0.3, 3.1)] });
wall('z', -X, -Z, -7, { mat: 'wallDark', ...inner });
wall('z', -X, -7, 7, { mat: 'brick', ...inner, holes: [win(-6.2, -1.8, 0.5, 3), win(1.8, 6.2, 0.5, 3)] });
wall('z', -X, 7, Z, { mat: 'tile', ...inner });
wall('z', X, -Z, -7, { mat: 'tile', ...outer, holes: [win(-15.6, -8.2, 2.2, 3.05)] });
wall('z', X, -7, 7, { mat: 'wallAccent', ...outer, holes: [win(-6.2, -1.8, 0.5, 3), win(1.8, 6.2, 0.5, 3)] });
wall('z', X, 7, Z, { mat: 'wood', ...outer, holes: [win(9.4, 17.6, 0.3, 3.1)] });

// ───────────────────────── Стены комнат ─────────────────────────
// Западная колонна: серверная, ресепшн, кухня.
wall('x', -7, -X, -C, { mat: 'wallDark', y1: LOW, holes: [door(-19.2, -16.9)] });
wall('x', 7, -X, -C, { mat: 'wall', y1: LOW, holes: [door(-18.2, -15.6)] });
wall('z', -OX, -Z, -CZ, { mat: 'wallDark', y1: LOW, holes: [door(-16.6, -14.3)] });
wall('z', -OX, CZ, Z, { mat: 'wall', y1: LOW, holes: [{ a: 11.2, b: 14.6, y0: 1.05, y1: 2.5, as: 'door' }, door(16, 18.3)] });
// Восточная колонна: туалет, зона отдыха, кабинет босса.
wall('x', -7, C, X, { mat: 'tile', y1: LOW, holes: [door(16.9, 19.2)] });
wall('x', 7, C, X, { mat: 'wood', y1: LOW, holes: [door(15.9, 18.4), { a: 19.6, b: 25.1, y0: 0, y1: 2.75, as: 'glass', panes: 3 }] });
wall('z', OX, -Z, -CZ, { mat: 'tile', y1: LOW, holes: [door(-14.1, -11.8)] });
wall('z', OX, CZ, Z, { mat: 'wood', y1: LOW, holes: [{ a: 10.5, b: 15.98, y0: 0, y1: 2.75, as: 'glass', panes: 3 }, door(16.3, 18.6)] });
// Северная полоса: печатная, переговорка, комната выгорания.
wall('z', -7.5, -Z, -CZ, { mat: 'wallAccent', y1: LOW, holes: [door(-13, -10.9)] });
wall('z', 7.5, -Z, -CZ, { mat: 'wallAccent', y1: LOW, holes: [door(-18.2, -16.1)] });
// Питч-зона разделена короткими стенками.
wall('z', -6.5, CZ, Z, { mat: 'brick', y1: LOW, holes: [{ a: 12.3, b: 16.7, y1: 2.9, as: 'gap' }] });
wall('z', 6.5, CZ, Z, { mat: 'brick', y1: LOW, holes: [{ a: 12.3, b: 16.7, y1: 2.9, as: 'gap' }] });

// ───────────────────────── Опенспейс ─────────────────────────
wall('z', -OX, -CZ, CZ, { mat: 'wall', y1: UP, holes: [door(-9.5, -7.5), door(-1.9, 0.7), door(3.2, 5.8), door(7.5, 9.5)] });
wall('z', OX, -CZ, CZ, { mat: 'wall', y1: UP, holes: [door(-9.5, -7.5), door(-5.8, -3.2), door(-0.7, 1.9), door(7.5, 9.5)] });
const I = OX - T;
wall('x', -OZ, -I, I, {
  mat: 'wall', y1: UP, holes: [
    door(-11.7, -9.5), { a: -7.3, b: -5.5, y0: 0, y1: 2.75, as: 'gap' }, { a: -5.5, b: 5.5, y0: 0, y1: 2.75, as: 'glass', panes: 6 },
    { a: 5.5, b: 7.3, y0: 0, y1: 2.75, as: 'gap' }, door(9.5, 11.7),
  ],
});
wall('x', OZ, -I, I, { mat: 'brick', y1: UP, holes: [door(-11.4, -8.6, 2.7), { a: -1.9, b: 1.9, y0: 0, y1: 2.7, as: 'door' }, door(8.6, 11.4, 2.7)] });
// Верхний свет: окна вокруг второго этажа.
const hi = { mat: 'wall' as const, y0: UP, y1: HIGH };
wall('z', -OX, -CZ, CZ, { ...hi, holes: [win(-9, -3.4, 4.5, 6.3), win(-2.6, 2.6, 4.5, 6.3), win(3.4, 9, 4.5, 6.3)] });
wall('z', OX, -CZ, CZ, { ...hi, holes: [win(-9, -3.4, 4.5, 6.3), win(3.4, 9, 4.5, 6.3)] });
wall('x', -OZ, -I, I, { ...hi, holes: [win(-12, -5.4, 4.5, 6.3), win(5.4, 12, 4.5, 6.3)] });
wall('x', OZ, -I, I, { ...hi, holes: [win(-12, -5.4, 4.5, 6.3), win(-4.6, 4.6, 4.5, 6.3), win(5.4, 12, 4.5, 6.3)] });

// Антресоль: северная от левой лестницы до x=5, южная — её близнец, мостик между ними.
const IZ = OZ - T, EDGE = 5, BR = 1.6;
twin('wood', -I, UP - 0.3, -IZ, EDGE, UP, -MZ);
box('wood', -BR, UP - 0.3, -MZ, BR, UP, MZ);
// Опоры: под краем антресоли и под мостиком.
for (const x of [-8.6, 4.7]) twin('concrete', x - 0.2, 0, -MZ - 0.45, x + 0.2, UP - 0.3, -MZ - 0.05);
twin('concrete', -0.22, 0, -4.4, 0.22, UP - 0.3, -3.96);
// Два простенка в коридоре под антресолью: без них дверь в дверь простреливается на 48 метров.
twin('wallAccent', -4.72, 0, -8.3, -4.48, UP - 0.3, -MZ - 0.05);
twin('wallAccent', 7.38, 0, -IZ, 7.62, 2.6, -7.6);
// Сердцевина под мостиком: рвёт прострел от базы до базы.
box('wallAccent', -1.3, 0, -1.2, 1.3, UP - 0.3, 1.2);
twin('concrete', -6.6, 0, -0.95, -5.95, HIGH, -0.3);

// Лестница: 12 подъёмов по 0.3, перила ступенчатые.
const RISE = 0.3, RUN = 0.36, SW = 12;
for (let i = 0; i < 11; i++) {
  const top = UP - RISE * (i + 1), z0 = -MZ + RUN * i;
  twin('wood', -I, 0, z0, -SW, top, z0 + RUN);
  twin('wall', -SW, 0, z0, -SW + 0.1, top + 0.95, z0 + RUN);
}

// Перила антресоли: крепкие тумбы и бьющееся стекло между ними.
const RAIL = 0.98, R = 0.1;
const rail = (along: 'x' | 'z', at: number, from: number, parts: [kind: 'solid' | 'glass', len: number][]) => {
  let a = from;
  for (const [kind, len] of parts) {
    const b = a + len, t = kind === 'glass' ? 0.03 : R / 2, y1 = UP + RAIL;
    const y0 = kind === 'glass' ? UP + 0.06 : UP;
    const m: SurfaceMat = kind === 'glass' ? 'glass' : 'wall';
    if (along === 'x') twin(m, a, y0, at - t, b, y1, at + t); else twin(m, at - t, y0, a, at + t, y1, b);
    // Нижняя планка держит стекло, чтобы разбитое не оставляло щели в полу.
    if (kind === 'glass') { if (along === 'x') twin('trim', a, UP, at - R / 2, b, y0, at + R / 2); else twin('trim', at - R / 2, UP, a, at + R / 2, y0, b); }
    a = b;
  }
};
const ex = -MZ - R / 2;
rail('x', ex, -SW, [['solid', 0.6], ['glass', 1.8], ['glass', 1.8], ['solid', 1.6], ['glass', 1.8], ['glass', 1.8], ['solid', 1.1]]);
rail('x', ex, BR - 0.1, [['solid', 0.8], ['glass', 1.8], ['solid', EDGE - R - (BR - 0.1) - 2.6]]);
rail('z', EDGE - R / 2, -IZ, [['solid', IZ - MZ]]);
rail('z', -BR + R / 2, -MZ, [['solid', 1.9], ['glass', 1.8], ['glass', 1.8], ['solid', 2.2], ['glass', 1.8], ['glass', 1.8], ['solid', 1.9]]);

// ───────────────────────── Начинка комнат, влияющая на бой ─────────────────────────
// Сцена питч-зоны.
box('wood', -3.6, 0, 16.6, 3.6, 0.3, Z);
// Кабинки туалета вдоль северной стены.
for (let i = 0; i <= 6; i++) { const x = 15.9 + i * 1.35; box('trim', x - 0.03, 0, -Z, x + 0.03, 2.1, -17.3); }
for (let i = 0; i < 6; i++) { const x = 15.93 + i * 1.35; box('wallAccent', x, 0, -17.36, x + 0.32, 2.1, -17.3); }
// Островок с раковинами: стена посреди туалета.
box('tileDark', 18.2, 0, -12.8, 22.8, 2.3, -12.56);
// Колонны в больших комнатах: укрытие в рост там, где иначе голая середина.
for (const [x, z] of [[-17.6, -3.9], [-19.4, 4.3], [17.6, 3.9], [19.4, -4.3], [17.6, 11.2], [17.6, 15.4]]) box('concrete', x - 0.22, 0, z - 0.22, x + 0.22, LOW, z + 0.22);
// Перегородка-полустенка в комнате выгорания и витрина в ресепшне.
box('wallAccent', 9.6, 0, -14.6, 12.2, 1.25, -14.44);
box('wood', -24.4, 0, -4.9, -24.16, 2.2, -2.6);

// ───────────────────────── Точки ─────────────────────────
/** Взгляд из точки в сторону цели: yaw=0 смотрит в -Z. */
const face = (x: number, z: number, tx: number, tz: number, y = 0): SpawnPoint => ({ x, y, z, yaw: Math.atan2(-(tx - x), -(tz - z)) });
const spawnsA = [
  face(-24.8, -5.9, 0, 0), face(-23.2, 0.4, 0, 0), face(-23.6, 5.4, 0, 0), face(-19.8, -5.4, 0, 0), face(-18.6, 5.4, 0, 0),
  face(-24.9, -15.3, -14, -15.4), face(-23.4, 9, -14, 14), face(-22.8, 17.3, -14, 17),
];
const spawnsB = [
  face(24.8, -5.9, 0, 0), face(23.6, 2, 0, 0), face(23.6, 5.4, 0, 0), face(20.6, -5.2, 0, 0), face(17.4, 5.2, 0, 0),
  face(23.6, -10.2, 14, -13), face(24.9, 9, 14, 13), face(24.4, 17.8, 14, 17.4),
];

const pickups: PickupSpot[] = [
  { kind: 'energy', x: 0, y: UP, z: 0 },
  { kind: 'coffee', x: -20.6, y: 0, z: 16.8 },
  { kind: 'doshik', x: -10.7, y: 0, z: -14.6 },
  { kind: 'energy', x: -20, y: 0, z: -15.6 },
  { kind: 'shawarma', x: 0, y: 0.3, z: 17.6 },
  { kind: 'shawarma', x: 0, y: 0, z: -11.4 },
  { kind: 'coffee', x: 20.4, y: 0, z: 17.6 },
  { kind: 'doshik', x: 10.9, y: 0, z: -13.2 },
  { kind: 'energy', x: 20.5, y: 0, z: -14.6 },
  { kind: 'coffee', x: -9.6, y: UP, z: -8.4 },
  { kind: 'doshik', x: 9.6, y: UP, z: 8.4 },
  { kind: 'ammo', x: 0, y: 0, z: 2.9 },
  { kind: 'ammo', x: -12.5, y: 0, z: 7.7 },
  { kind: 'ammo', x: 12.5, y: 0, z: -7.7 },
];

const WARM = '#ffd9a0', COLD = '#dfeaff', CYAN = '#22d3ee', PINK = '#ff4fa3', VIOLET = '#9b6bff', LIME = '#8dff6b';
const L = (x: number, y: number, z: number, color: string, intensity: number, distance: number): MapLight => ({ x, y, z, color, intensity, distance });
const lights: MapLight[] = [
  // опенспейс
  L(-8.5, 6, 3, WARM, 34, 13), L(8.5, 6, -3, WARM, 34, 13), L(-3.8, 6, -3.6, WARM, 26, 11), L(3.8, 6, 3.6, WARM, 26, 11),
  L(-10.5, 2.9, -8.2, WARM, 11, 7), L(-3, 2.9, -8.2, WARM, 11, 7), L(3, 2.9, 8.2, WARM, 11, 7), L(10.5, 2.9, 8.2, WARM, 11, 7),
  // запад
  L(-20, 3, 0, WARM, 22, 11), L(-16.6, 2.6, 2, PINK, 7, 6),
  L(-22.5, 3, -15.2, CYAN, 20, 9), L(-17, 3, -15.2, VIOLET, 18, 9), L(-20.5, 3, -8.6, PINK, 15, 8), L(-20.4, 3, -11.7, CYAN, 12, 7),
  L(-20, 3, 13, WARM, 22, 11), L(-24.6, 2.8, 13, WARM, 9, 6),
  // север
  L(-10.7, 3, -14.5, COLD, 17, 9), L(-3, 3, -14.6, COLD, 17, 9), L(3, 3, -14.6, COLD, 17, 9), L(10.8, 2.4, -15.5, VIOLET, 14, 8), L(10.8, 2.6, -12, PINK, 9, 6),
  // восток
  L(20, 3, -10, COLD, 19, 10), L(19.5, 3, -15.4, COLD, 17, 9), L(20.4, 3, 0, WARM, 20, 11), L(17, 2.4, 5.8, LIME, 7, 5), L(24, 2.6, -5.6, PINK, 8, 6),
  L(20, 3, 13, WARM, 22, 11),
  // юг
  L(0, 3, 13.4, WARM, 18, 9), L(0, 2.8, 17.6, PINK, 10, 6), L(-10.2, 3, 14.5, WARM, 17, 9), L(10.2, 3, 14.5, WARM, 17, 9),
];

export const OFFICE: MapDef = {
  id: 'office',
  name: 'Офис «Нейрослоп»',
  desc: 'Стартап на четвёртом раунде и первом инсульте. Опенспейс, серверная, туалет — всё как у людей.',
  bounds: { min: [-X - 0.5, -3, -Z - 0.5], max: [X + 0.5, HIGH + 0.5, Z + 0.5] },
  boxes,
  props: OFFICE_PROPS,
  spawns: [spawnsA, spawnsB],
  pickups,
  lights,
  menuPath: [
    [-10.8, 5.4, 6.2], [-3.4, 5.6, 4.6], [4.2, 5.2, 6], [10.6, 4.6, 3.4], [10.2, 5.4, -4.6], [3.6, 5.9, -5.4], [-4.2, 5.4, -4], [-10.4, 5.7, -1],
  ],
};
