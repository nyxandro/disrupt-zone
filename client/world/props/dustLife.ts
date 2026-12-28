/** Живность и зелень: верблюд с видеокартами, курицы, пальмы, сухие кусты. */
import * as THREE from 'three';
import { Builder, FINISH, dynamic, seeded, type Region } from './build';
import { plaque } from './dustArt';
import { gpuCard } from './dustBazaar';
import { mix, picture } from './dustPaint';
import { swayRegion, swayU } from './dustSway';
import * as F from './forms';
import type { PropSpec } from './spec';

const Q = Math.PI / 2, INK = '#1b1a2b';
type P3 = [number, number, number];

/**
 * Несколько поз одной модели в одной геометрии: первая — исходная, остальные — морфы.
 * Живое существо рисуется одним вызовом, а поза меняется тремя числами.
 */
function posed(key: string, height: number, poses: number, draw: (b: Builder, pose: number) => void): THREE.BufferGeometry {
  return F.form(`dust-posed-${key}`, () => {
    const all = Array.from({ length: poses }, (_, i) => { const b = new Builder(height, 0.62); draw(b, i); const baked = b.bake(); if (baked.length !== 1) throw new Error(`DUST_POSE_MATERIALS: модель «${key}» должна быть из одного материала, а вышло ${baked.length}`); return baked[0]!.geometry; });
    const g = all[0]!, morph = (name: 'position' | 'normal') => all.slice(1).map((o) => { const A = g.attributes[name]!, B = o.attributes[name]!, d = new Float32Array(A.count * 3); for (let i = 0; i < d.length; i++) d[i] = B.array[i]! - A.array[i]!; return new THREE.BufferAttribute(d, 3); });
    g.morphTargetsRelative = true; g.morphAttributes.position = morph('position'); g.morphAttributes.normal = morph('normal');
    return g;
  });
}

// ───────────── Пальмы ─────────────

/** Столбик цвета вдоль листа: у черешка тёмный, к кончику светлее; четыре оттенка строками. */
const LEAF_ROWS = [['#14572c', '#2f9640', '#7dbb42'], ['#1b6632', '#3fa441', '#9cc548'], ['#115030', '#24833f', '#5cae44'], ['#7c4f1c', '#b3863a', '#d3b263']] as const;
let leafReg: Region | undefined;
const leafArt = (): Region => (leafReg ??= swayRegion(picture('dust-palmleaf', 64, 32, (g, w) => LEAF_ROWS.forEach((r, i) => { const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0, r[0]); l.addColorStop(0.45, r[1]); l.addColorStop(1, r[2]); g.fillStyle = l; g.fillRect(0, i * 8, w, 8); })), 'leaf', { rough: 0.95, lift: 0.3, side: THREE.DoubleSide }));

/** Перо пальмы вдоль +Z: дуга жилки и крупные зубцы-листочки по сторонам. rise — насколько лист взлетает, прежде чем поникнуть. */
const frond = (len: number, w: number, rise: number, droop: number, row: number, n = 8) => F.form(`dust-frond${[len, w, rise, droop, row, n]}`, () => {
  const pos: number[] = [], uv: number[] = [], v = 1 - (row + 0.5) / 4;
  const rib = (t: number): P3 => [0, len * (rise * t - droop * t * t), len * (t - 0.18 * droop * t * t)];
  const put = (p: P3, t: number, shade: number) => { pos.push(...p); uv.push(swayU(Math.min(1, t * 0.75 + shade), t), v); };
  const tri = (a: P3, ta: number, b: P3, tb: number, c: P3, tc: number, s: number) => { put(a, ta, s); put(b, tb, s); put(c, tc, s); };
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, a = rib(t0), b = rib(t1), tip = Math.min(1, t1 + 0.55 / n), e = rib(tip), half = w * 0.5 * Math.sin(Math.PI * Math.min(1, t1 * 0.86 + 0.14)) ** 0.7 + 0.02;
    for (const s of [-1, 1]) { const q: P3 = [s * half, e[1] - half * 0.42, e[2]]; if (s < 0) tri(a, t0, q, tip, b, t1, i % 2 ? 0.02 : 0.1); else tri(a, t0, b, t1, q, tip, i % 2 ? 0.1 : 0.02); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  // Плоские треугольники в полдень мелькали бы чёрным: нормали тянем вверх, крона освещается объёмом
  const N = g.attributes.normal!; for (let i = 0; i < N.count; i++) { const y = Math.abs(N.getY(i)) + 0.9, l = Math.hypot(N.getX(i), y, N.getZ(i)); N.setXYZ(i, N.getX(i) / l, y / l, N.getZ(i) / l); }
  return g;
});
function crown(b: Builder, x: number, y: number, z: number, count: number, len: number, seed: number): void {
  const rnd = seeded(seed);
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < count; i++) {
    const a = ((i + ring * 0.5) / count) * Math.PI * 2 + (rnd() - 0.5) * 0.25, up = ring ? 0.95 : 0.42, l = len * (ring ? 0.86 : 1);
    b.as('loose', () => b.art(frond(l, len * 0.4, up, ring ? 1.0 : 1.05, (i + ring + seed) % 3), leafArt(), x, y + (ring ? 0.05 : 0), z, { r: [0, a, 0] }), { at: ring ? 3 : i % 3 ? 2 : 1 });
  }
  // Сухие листья висят юбкой
  for (let i = 0; i < 4; i++) b.as('loose', () => b.art(frond(len * 0.55, len * 0.24, -0.5, 1.1, 3, 5), leafArt(), x, y - 0.06, z, { r: [0, i * 1.571 + 0.6 + rnd() * 0.5, 0] }));
}
const BARK = ['#a87a48', '#b98a55', '#946a3c'];
/** Ствол из перевёрнутых стаканчиков: ступеньки старых черешков. Изгиб — в пределах столкновений у земли. from и to — какие по счёту ступеньки делать. */
function trunk(b: Builder, h: number, r0: number, r1: number, n: number, bend: (t: number) => readonly [number, number], from = 0, to = n): void {
  const sh = h / n;
  for (let i = from; i < to; i++) { const t = (i + 0.5) / n, [x, z] = bend(t), [x1, z1] = bend((i + 1) / n), [x0, z0] = bend(i / n), r = r0 + (r1 - r0) * t; b.cyl(r * 1.13, r * 0.9, sh * 1.12, BARK[i % 3]!, x, sh * (i + 0.56), z, { seg: 8, c: 0.016, f: 'soft', r: [(z1 - z0) / sh, i * 0.4, -(x1 - x0) / sh] }); }
}
const palm: PropSpec = { variants: 3, base: 0.6, shared: true, make(b, v) {
  const dir = v * 2.1 + 0.5, H = [5.35, 5.15, 5.45][v]!, bend = (t: number) => [Math.sin(dir) * 0.18 * t * t, Math.cos(dir) * 0.18 * t * t] as const, [x, z] = bend(1);
  // Переламывается на высоте роста: верх падает целым бревном, пенёк остаётся до конца.
  b.as('frame', () => { trunk(b, H, 0.17, 0.11, 13, bend, 0, 5); b.add(F.turn([[0.3, 0], [0.22, 0.07], [0.15, 0.2]], 9), '#8a6236', 0, 0, 0, { f: 'soft' }); });
  b.as('part', () => { trunk(b, H, 0.17, 0.11, 13, bend, 5); b.puff(0.34, 0.34, 0.34, '#7d5a30', x, H, z, { p: 2.4, seg: 2, f: 'soft' }); }, { at: 3 });
  // Кокосы и один лишний: кто-то закинул туда вентилятор
  for (const [i, a] of [0.3, 1.5, 2.9].entries()) b.as('part', () => b.puff(0.22, 0.24, 0.22, ['#6b4423', '#7d5228', '#8bbf3f'][i]!, x + Math.sin(a) * 0.2, H - 0.17, z + Math.cos(a) * 0.2, { p: 2, seg: 2, f: 'gloss' }), { at: i ? 1 : 2 });
  crown(b, x, H + 0.08, z, 7, 1.93, v + 3);
  if (v === 1) b.as('loose', () => b.in(0, 1.75, 0, [0, 0.4, 0], () => { b.box(0.62, 0.3, 0.02, '#6b4420', 0, 0, 0.17, { c: 0.004, r: [0, 0, 0.06] }); b.pic(0.59, 0.27, plaque('palm', 280, 128, '#fff3df', ['ДЕРЕВО', 'РЕШЕНИЙ'], '#2c5a2a', '#2c5a2a'), 0, 0, 0.1812, { r: [0, 0, 0.06] }); }));
} };
const palmYoung: PropSpec = { variants: 2, base: 0.55, shared: true, make(b, v) {
  trunk(b, 1.05, 0.17, 0.13, 5, () => [0, 0]); b.puff(0.32, 0.3, 0.32, '#7d5a30', 0, 1.08, 0, { p: 2.4, seg: 2, f: 'soft' }); crown(b, 0, 1.14, 0, 5, 1.12, v + 8);
  for (let i = 0; i < 3; i++) b.art(frond(1.1, 0.46, 1.5, 0.62, i % 3, 7), leafArt(), 0, 1.14, 0, { r: [0, i * 2.09 + v, 0] });
} };

const dryBush: PropSpec = { variants: 3, base: 0.5, make(b, v) {
  const rnd = seeded(v * 9 + 4), C = [['#b08a4a', '#cda862', '#8f6a34'], ['#9aa05a', '#b8b26a', '#7d8242'], ['#c29a5a', '#a87c40', '#d9b878']][v]!;
  for (let i = 0; i < 19; i++) {
    const tilt = i < 6 ? 0.1 + rnd() * 0.25 : 0.4 + rnd() * 0.45, l = i < 6 ? 0.42 + rnd() * 0.08 : 0.32 + rnd() * 0.08;
    b.in(0, 0.015, 0, [0, i * 2.4 + rnd() * 0.5, 0], () => b.in(0, 0, 0.015, [-Q + tilt, 0, 0], () => { b.add(F.leaf(l, 0.06, 0.4, 0.3, 3), C[i % 3]!, 0, 0, 0, { f: 'leaf' }); if (i % 3 === 0) b.puff(0.045, 0.045, 0.045, v === 1 ? '#e889b0' : '#e2c98a', 0, -l * 0.38, l * 0.88, { p: 2, seg: 1, f: 'soft' }); }));
  }
  // К перекати-полю прибило пакет: менеджер пакетов
  if (v === 2) b.in(0.1, 0.26, 0.15, [0.2, 0.5, 0.2], () => { b.puff(0.2, 0.24, 0.07, '#fbfcff', 0, 0, 0, { p: 3.5, seg: 2 }); b.pic(0.13, 0.08, plaque('npm', 130, 80, '#c4392c', ['npm i'], '#ffffff'), 0, 0, 0.0365); });
} };

// ───────────── Верблюд ─────────────

const FUR = ['#d9a562', '#c98f4e'], HOOF = '#6b4526', LIP = '#e9c394';
/** Подвижные части морды: челюсть и веки. Позы: покой, рот открыт, челюсть вбок, глаза закрыты. */
const muzzle = (v: number) => posed(`camel${v}`, 2.1, 4, (b, pose) => {
  const open = pose === 1 ? 1 : 0, side = pose === 2 ? 1 : 0, shut = pose === 3 ? 1 : 0;
  b.in(0, 1.83, 1.0, [0.12 + open * 0.3, side * 0.1, 0], () => { b.puff(0.17, 0.08, 0.24, LIP, side * 0.035, -0.115 - open * 0.03, 0.11, { p: 3, seg: 2, f: 'soft' }); b.box(0.09, 0.03, 0.02, '#fffbea', side * 0.035, -0.075 - open * 0.03, 0.2, { c: 0.004, f: 'soft' }); });
  // Веко больше глаза и в покое закрывает его верхнюю треть: взгляд сверху вниз, как у архитектора
  for (const s of [-1, 1]) b.puff(0.082, 0.1, 0.106, FUR[v]!, s * 0.107, 1.947 - shut * 0.03, 0.968, { p: 2.2, seg: 2, f: 'soft', s: [1, 0.55 + shut * 0.47, 1] });
});
const camel: PropSpec = { variants: 2, base: 0.62, make(b, v) {
  const fur = FUR[v]!, dark = mix(fur, '#6b4526', 0.45), s = { f: 'soft' as const };
  // Верблюда убить нельзя: сам он каркас, слетает только груз.
  b.as('frame', () => { b.puff(0.62, 0.62, 1.62, fur, 0, 1.12, -0.12, { ...s, p: 2.8, seg: 3 }); b.puff(0.5, 0.56, 0.72, fur, 0, 1.44, -0.16, { ...s, p: 2.2, seg: 3 });
  for (const x of [-1, 1]) for (const z of [-0.72, 0.46]) { b.cyl(0.115, 0.075, 0.46, fur, x * 0.2, 0.8, z, { ...s, seg: 8 }); b.puff(0.15, 0.15, 0.15, dark, x * 0.2, 0.55, z + 0.01, { ...s, p: 2, seg: 1 }); b.cyl(0.058, 0.055, 0.48, fur, x * 0.2, 0.31, z, { ...s, seg: 7 }); b.puff(0.18, 0.12, 0.23, HOOF, x * 0.2, 0.06, z + 0.03, { ...s, p: 3, seg: 2 }); }
  // Шея лебедем, голова высокомерная
  b.tube([[0, 1.12, 0.52], [0, 1.02, 0.82], [0, 1.28, 0.98], [0, 1.62, 0.9], [0, 1.84, 0.86]], 0.125, fur, { ...s, seg: 9, rad: 8 }); b.puff(0.26, 0.2, 0.34, dark, 0, 1.06, 0.8, { ...s, p: 2.4, seg: 2 });
  b.in(0, 1.83, 0.98, [0.12, 0, 0], () => {
    b.puff(0.25, 0.25, 0.36, fur, 0, 0.05, -0.08, { ...s, p: 2.6, seg: 3 }); b.puff(0.2, 0.15, 0.27, LIP, 0, -0.015, 0.13, { ...s, p: 2.8, seg: 3 }); b.box(0.13, 0.02, 0.16, '#5e2a22', 0, -0.085, 0.13, { c: 0.004 });
    for (const x of [-1, 1]) { b.puff(0.03, 0.022, 0.014, '#5e3a22', x * 0.045, 0.01, 0.262, { ...s, p: 2, seg: 1 }); b.puff(0.06, 0.08, 0.09, '#fffbea', x * 0.106, 0.085, -0.02, { p: 2, seg: 2, f: 'gloss' }); b.puff(0.03, 0.05, 0.05, INK, x * 0.128, 0.08, 0.0, { p: 2, seg: 1, f: 'gloss' }); b.puff(0.05, 0.1, 0.05, fur, x * 0.13, 0.15, -0.17, { ...s, p: 2, seg: 1, r: [0, 0, -x * 0.6] }); }
  });
  // Чуб и хвост
  b.puff(0.16, 0.07, 0.16, dark, 0, 1.97, 0.86, { ...s, p: 2.4, seg: 1 }); b.tube([[0, 1.26, -0.92], [0, 1.1, -1.05], [0.02, 0.84, -1.07]], 0.024, fur, { ...s, seg: 5, rad: 5 }); b.puff(0.08, 0.17, 0.08, HOOF, 0.02, 0.78, -1.07, { ...s, p: 2.4, seg: 1 }); }, { whole: true });
  // Попона, тюки с видеокартами и флагман на горбе
  const [cloth, trim] = ([['#b3302c', '#ffd23f'], ['#1f5f8a', '#ffb347']] as const)[v]!;
  b.as('frame', () => b.puff(0.66, 0.5, 0.86, cloth, 0, 1.46, -0.16, { ...s, p: 3, seg: 3 })); for (const x of [-1, 1]) {
    b.as('part', () => { b.box(0.03, 0.5, 0.8, cloth, x * 0.33, 1.18, -0.16, { ...s, c: 0 }); for (let i = 0; i < 6; i++) b.box(0.034, 0.07, 0.05, trim, x * 0.33, 0.91, -0.49 + i * 0.132, { ...s, c: 0 }); }, { at: 3 });
    b.as('part', () => { b.puff(0.2, 0.46, 0.62, ['#c9a468', '#b98f55'][v]!, x * 0.44, 1.12, -0.16, { ...s, p: 4, seg: 3 }); for (const z of [-0.34, 0.02]) b.box(0.21, 0.47, 0.03, '#7a4a22', x * 0.442, 1.12, z, { ...s, c: 0 }); });
    b.in(x * 0.42, 1.27, -0.16, [0, x * Q, 0], () => { b.as('part', () => gpuCard(b, x > 0 ? 0 : 3, -0.02, 0, 0, [-0.12, 0, 0.1], 0.86), { at: 1 }); b.as('part', () => gpuCard(b, 2, 0.02, -0.02, -0.07, [-0.05, 0, -0.14], 0.8)); });
  }
  b.as('part', () => { b.box(0.3, 0.05, 0.42, trim, 0, 1.72, -0.16, { ...s, c: 0.012 }); b.in(0, 1.745, -0.13, [0, 0.2, 0], () => gpuCard(b, 1, 0, 0, 0.03, [-0.05, 0, 0], 1.72)); b.tube([[-0.3, 1.5, -0.15], [-0.16, 1.98, -0.12], [0.16, 1.98, -0.12], [0.3, 1.5, -0.15]], 0.014, '#7a4a22', { seg: 8, rad: 4 }); }, { at: 3 });
  // Уздечка и бирка поставщика
  b.as('frame', () => b.tube([[0.108, 1.815, 1.04], [0, 1.908, 1.05], [-0.108, 1.815, 1.04], [0, 1.725, 1.03]], 0.012, cloth, { seg: 12, rad: 4, closed: true })); b.as('loose', () => { b.tube([[0, 1.36, 1.1], [0, 1.3, 1.12]], 0.01, cloth, { seg: 1, rad: 4 }); b.pic(0.24, 0.13, plaque(`camel${v}`, 220, 120, '#ffd23f', v ? ['ОБЛАЧНЫЙ', 'ПРОВАЙДЕР'] : ['DATA', 'CAMEL'], INK, INK), 0, 1.24, 1.125); });
}, live(group, v, seed) {
  const m = dynamic(new THREE.Mesh(muzzle(v), FINISH.soft)); m.morphTargetInfluences = [0, 0, 0]; m.receiveShadow = true; m.userData.keep = true; group.add(m);
  return (_dt, t) => {
    const k = m.morphTargetInfluences!, a = t * 4.6 + seed, c = (t + seed * 1.7) % 9, rest = c > 6.6 ? Math.max(0, 1 - (c - 6.6) * 3) : Math.min(1, c * 3), b = (t * 0.27 + seed * 0.31) % 1;
    // Жуёт по кругу, временами замирает и смотрит с презрением
    k[0] = (0.3 + 0.3 * Math.sin(a)) * rest; k[1] = Math.cos(a) * 0.9 * rest; k[2] = b < 0.05 ? Math.sin((b / 0.05) * Math.PI) : 0.12;
  };
} };

// ───────────── Курицы ─────────────

const HENS = [
  { body: '#fbf6e8', wing: '#e9dcc0', tail: '#fbf6e8', legs: '#f0a030', rooster: 0 },
  { body: '#c4683a', wing: '#9a4a26', tail: '#6b3018', legs: '#f0b040', rooster: 0 },
  { body: '#3a3350', wing: '#c4502c', tail: '#1f8a72', legs: '#ffc040', rooster: 1 },
] as const;
/** Позы: стойка, клюёт, шаг, взмах крыльями. Клюв смотрит в +Z, лапы стоят на y=0. */
const henForm = (v: number) => posed(`hen${v}`, 0.5, 4, (b, pose) => {
  const { body, wing, tail, legs, rooster } = HENS[v]!, peck = pose === 1 ? 1 : 0, step = pose === 2 ? 1 : 0, flap = pose === 3 ? 1 : 0;
  for (const s of [-1, 1]) b.in(s * 0.045, 0.13, -0.01, [s * step * 0.6, 0, 0], () => { b.box(0.014, 0.13, 0.014, legs, 0, -0.06, 0, { c: 0 }); b.box(0.05, 0.012, 0.075, legs, 0, -0.122, 0.022, { c: 0 }); });
  b.in(0, 0.2, 0, [peck * 0.5, 0, 0], () => {
    b.puff(0.18, 0.18, 0.26, body, 0, 0, 0, { p: 2.3, seg: 3 });
    for (const s of [-1, 1]) b.puff(0.04, 0.11, 0.17, wing, s * (0.092 + flap * 0.06), 0.012 + flap * 0.05, -0.015, { p: 2.2, seg: 2, r: [0.2, 0, s * flap * 1.25] });
    for (let i = 0; i < 3; i++) b.puff(0.035, rooster ? 0.2 : 0.13, 0.07, i === 1 ? wing : tail, (i - 1) * 0.034, 0.1 + rooster * 0.015, -0.13 + rooster * 0.005, { p: 2.2, seg: 1, r: [-0.55 - rooster * 0.2, 0, -(i - 1) * 0.28] });
  });
  // Шея и голова: при клевке уходят вперёд и вниз
  const hy = 0.36 - peck * 0.29, hz = 0.115 + peck * 0.115; b.in(0, (0.24 + hy) / 2 - peck * 0.02, (0.075 + hz) / 2, [Math.atan2(hz - 0.075, hy - 0.24), 0, 0], () => b.cyl(0.042, 0.065, 0.15, body, 0, 0, 0, { seg: 7 }));
  b.in(0, hy, hz, [peck * 1.0, 0, 0], () => {
    b.puff(0.095, 0.1, 0.1, body, 0, 0, 0, { p: 2, seg: 2 }); b.cyl(0.002, 0.024, 0.055, '#f0a030', 0, -0.006, 0.066, { r: [Q, 0, 0], seg: 5, c: 0.001 }); b.puff(0.022, 0.045, 0.03, '#d8302c', 0, -0.05, 0.05, { p: 2, seg: 1 });
    for (let i = 0; i < 3; i++) b.puff(0.018, 0.045 + rooster * 0.02, 0.032, '#d8302c', 0, 0.056 + rooster * 0.006 - Math.abs(i - 1) * 0.008, 0.026 - i * 0.026, { p: 2, seg: 1 });
    if (rooster) { for (const s of [-1, 1]) b.box(0.038, 0.026, 0.012, INK, s * 0.024, 0.012, 0.049, { c: 0.003 }); b.box(0.1, 0.008, 0.05, INK, 0, 0.018, 0.022, { c: 0 }); } else for (const s of [-1, 1]) b.puff(0.012, 0.02, 0.02, INK, s * 0.044, 0.012, 0.024, { p: 2, seg: 1 });
  });
});
const hop = (k: number) => (k > 0 && k < 1 ? 4 * k * (1 - k) : 0);
const chicken: PropSpec = { variants: 4, make() {}, live(group, v, seed) {
  // Вариант 3 — пара: белая и рыжая ходят друг за другом
  const birds = (v === 3 ? [0, 1] : [v]).map((k, i) => { const m = dynamic(new THREE.Mesh(henForm(k), FINISH.plastic)); m.morphTargetInfluences = [0, 0, 0]; m.castShadow = m.receiveShadow = true; m.scale.setScalar(HENS[k]!.rooster ? 1.08 : 1); group.add(m); return { m, i }; });
  const R = 0.5, CYCLE = 7.5, WALK = 4.4;
  return (_dt, t) => {
    for (const { m, i } of birds) {
      // Всё считается от времени: круг прерывается, чтобы поклевать, раз в несколько заходов — подпрыгнуть
      const q = (t + seed * 1.37 + i * 0.6) / CYCLE, n = Math.floor(q), c = (q - n) * CYCLE, w = Math.min(1, c / WALK), go = w < 1 ? 1 : 0;
      const a = (n + w) * 2.3 + i * Math.PI + seed, r = R + Math.sin(a * 1.9 + seed) * 0.05, k = m.morphTargetInfluences!, p = c - WALK, jump = n % 3 === 1 ? hop((p - 2.2) / 0.55) : 0;
      m.position.set(Math.sin(a) * r, Math.abs(Math.sin(t * 9)) * 0.012 * go + jump * 0.07, Math.cos(a) * r); m.rotation.y = a + Q + (go ? Math.sin(t * 2.1 + seed) * 0.16 : Math.sin(p * 1.1) * 0.5);
      k[0] = p > 0.3 && p < 2.2 ? Math.max(0, Math.sin((p - 0.3) * 9.9)) ** 0.6 : go * (0.06 + 0.06 * Math.sin(t * 18)); k[1] = go * Math.sin(t * 9); k[2] = jump > 0 ? 0.5 + 0.5 * Math.sin(t * 42) : 0;
    }
  };
} };


export const DUST_LIFE = { palm, palmYoung, dryBush, camel, chicken };
