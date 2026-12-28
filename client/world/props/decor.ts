/** Растения, шкафы, техника, коробки, лампы, статуя и всё настенное. */
import * as THREE from 'three';
import { dynamic, FINISH, seeded, Builder, type Region } from './build';
import * as F from './forms';
import { display, label, type LabelName } from './labels';
import { posterArt, wideArt } from './posters';
import { clockArt, logoArt, neonArt, tickerArt } from './signs';
import type { PropSpec } from './spec';
import { CHROME, DARK, GOLD, INK, WHITE } from './work';

const FLAT = [-Math.PI / 2, 0, 0] as const;
const GREEN = ['#2fae5d', '#46c96f', '#1f8f55'];
const POT = ['#ff8a5c', '#7b5fc9', '#f6f4ee'];
function pot(b: Builder, r: number, h: number, c: string) {
  b.add(F.turn([[0, 0], [r * 0.7, 0], [r * 0.74, 0.02], [r * 0.97, h * 0.8], [r, h * 0.82], [r, h], [r * 0.9, h], [r * 0.88, h * 0.9], [0, h * 0.9]], 14), c, 0, 0, 0, { f: 'gloss' });
  b.cyl(r * 0.87, r * 0.87, 0.01, '#5a3a26', 0, h * 0.9 + 0.004, 0, { seg: 12, f: 'soft', c: 0.002 });
}
/** Лист: слетают по трети на этап, иначе куст лысел бы с одного попадания. */
const foliage = (b: Builder, i: number, fn: () => void) => b.as('loose', fn, { at: ([1, 2, 3] as const)[i % 3] });
const plant: PropSpec = { variants: 3, make(b, v) {
  const rnd = seeded(v + 11);
  if (v === 2) { b.in(0, 0.5, 0, [0, 0, 0], () => pot(b, 0.18, 0.36, POT[v]!)); b.cyl(0.19, 0.19, 0.03, '#e0a467', 0, 0.485, 0, { seg: 14 }); for (let i = 0; i < 3; i++) b.in(0, 0, 0, [0, i * 2.094, 0], () => b.box(0.032, 0.5, 0.032, '#e0a467', 0, 0.248, 0.165, { r: [-0.08, 0, 0], c: 0.006 })); } else pot(b, 0.2, 0.36, POT[v]!);
  if (v === 1) {
    // Кактус с цветком
    b.as('part', () => { b.tube([[0.08, 0.7, 0], [0.2, 0.71, 0], [0.215, 0.84, 0], [0.21, 0.98, 0]], 0.048, '#35b06a', { seg: 7, rad: 7 }); b.puff(0.1, 0.06, 0.1, '#35b06a', 0.21, 0.99, 0, { p: 2, seg: 2 }); }, { at: 1 }); b.as('part', () => { b.tube([[-0.08, 0.6, 0], [-0.19, 0.6, 0.01], [-0.21, 0.7, 0.01], [-0.205, 0.8, 0.01]], 0.045, '#35b06a', { seg: 7, rad: 7 }); b.puff(0.092, 0.06, 0.092, '#35b06a', -0.205, 0.81, 0.01, { p: 2, seg: 2 }); });
    b.as('part', () => { b.puff(0.21, 0.82, 0.21, '#35b06a', 0, 0.72, 0, { p: 3 });
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, y = 0.45 + rnd() * 0.55; b.box(0.006, 0.006, 0.035, WHITE, Math.sin(a) * 0.112, y, Math.cos(a) * 0.112, { r: [0, a, 0], c: 0 }); }
    b.as('loose', () => { for (let i = 0; i < 6; i++) b.puff(0.05, 0.03, 0.075, '#ff4fa3', Math.sin(i * 1.047) * 0.045, 1.15, Math.cos(i * 1.047) * 0.045, { r: [-0.5, i * 1.047, 0], p: 2, seg: 1 }); b.puff(0.045, 0.045, 0.045, '#ffd23f', 0, 1.17, 0, { p: 2, seg: 1 }); });
    for (const s of [-1, 1]) b.puff(0.03, 0.045, 0.02, INK, s * 0.042, 0.88, 0.098, { p: 2, seg: 1, f: 'gloss' }); b.tube([[-0.035, 0.81, 0.103], [0, 0.795, 0.107], [0.035, 0.81, 0.103]], 0.007, INK, { seg: 5, rad: 4 }); }, { at: 3 });
  } else if (v === 0) {
    // Щучий хвост: жёсткие стоячие листья с жёлтой каймой
    for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.03 + (i % 4) * 0.024, h = 0.6 + rnd() * 0.36, lean = 0.02 + (i % 4) * 0.035; foliage(b, i, () => b.in(Math.sin(a) * r, 0.33, Math.cos(a) * r, [0, a, 0], () => { b.add(F.leaf(1, 0.11, 0.08, 0.35, 5), '#ffd977', 0, 0, -0.004, { r: [-Math.PI / 2 + lean, 0, 0], s: [1, 1, h * 1.02], f: 'leaf' }); b.add(F.leaf(1, 0.078, 0.08, 0.35, 5), GREEN[i % 3]!, 0, 0, 0.004, { r: [-Math.PI / 2 + lean, 0, 0], s: [1, 1, h], f: 'leaf' }); })); }
  } else {
    // Папоротник-фонтан на подставке
    for (let i = 0; i < 22; i++) { const a = i * 2.4, up = 0.55 + (i % 5) * 0.2; foliage(b, i, () => b.in(0, 0.84, 0, [0, a, 0], () => b.add(F.leaf(0.34, 0.085, 1.25, 0.3, 6), GREEN[i % 3]!, 0, 0, 0, { r: [-up - 0.2, 0, 0], f: 'leaf', s: [0.95, 1.12, 0.5] }))); }
    for (let i = 0; i < 6; i++) foliage(b, i, () => b.in(0, 0.84, 0, [0, i * 1.3, 0], () => b.add(F.leaf(0.42, 0.075, 0.22, 0.3, 4), GREEN[(i + 1) % 3]!, 0, 0, 0, { r: [-1.2 - (i % 2) * 0.15, 0, 0], f: 'leaf' })));
  }
} };

const bigPlant: PropSpec = { variants: 3, make(b, v) {
  pot(b, 0.29, 0.5, ['#22b8a6', '#ffb020', '#ff4fa3'][v]!);
  if (v === 1) {
    // Пальма
    b.as('part', () => { b.tube([[0, 0.4, 0], [0.05, 0.8, 0.02], [0.02, 1.25, 0], [-0.02, 1.68, 0.0]], 0.05, '#a5713f', { seg: 8, rad: 8 }); for (let i = 0; i < 6; i++) b.cyl(0.066, 0.052, 0.05, '#8a5a30', [0.02, 0.045, 0.045, 0.03, 0.01, -0.01][i]!, 0.62 + i * 0.19, 0.01, { seg: 8 }); }, { at: 3 });
    for (let i = 0; i < 11; i++) { const a = i * 2.4, up = i > 6 ? 0.95 : 0.45 + (i % 3) * 0.16; foliage(b, i, () => b.in(-0.02, 1.66, 0, [0, a, 0], () => b.add(F.leaf(0.62, 0.2, 1.05, 0.45, 6), GREEN[i % 3]!, 0, 0, 0, { r: [-up, 0, 0], f: 'leaf', s: [1, 1, i > 6 ? 0.8 : 0.82] }))); }
    for (let i = 0; i < 3; i++) b.puff(0.1, 0.11, 0.1, '#7d4f2e', Math.sin(i * 2.1) * 0.075 - 0.02, 1.6, Math.cos(i * 2.1) * 0.075, { p: 2, seg: 2 });
  } else {
    const col = v ? ['#7a4fc0', '#ff7ac0', '#9a6be0'] : GREEN;
    // Монстера: стебли веером, крупные резные листья; ярусы ниже отклонены сильнее.
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4, tier = i / 11, h = 0.55 + tier * 1.0, r = 0.22 - tier * 0.13, size = 0.47 - tier * 0.05, tilt = 0.95 - tier * 0.55;
      foliage(b, i, () => b.in(0, 0.42, 0, [0, a, 0], () => { b.tube([[0, 0, 0.03], [0, h * 0.5, 0.05 + r * 0.25], [0, h, r * 0.72]], 0.013, '#3c9a52', { seg: 5, rad: 4 }); b.add(F.monstera(size, 0.4), col[i % 3]!, 0, h, r * 0.72 - 0.02, { r: [tilt, 0, ((i % 3) - 1) * 0.25], f: 'leaf', s: [0.95, 1, 0.92] }); }));
    }
    b.as('part', () => b.cyl(0.03, 0.035, 1.2, '#8a5a30', 0, 1.02, 0, { seg: 7, f: 'soft' }), { at: 3 });
  }
} };

const BOOK = ['#ff6b35', '#22b8d6', '#ffd23f', '#7b3ff2', '#ff4fa3', '#10a37f', '#f6f4ee', '#d01530', '#3d7bff', '#2a2745'];
const shelf: PropSpec = { variants: 3, make(b, v) {
  const wood = ['#e0a467', WHITE, '#5a4a86'][v]!, back = ['#b9783f', '#22b8a6', '#43356a'][v]!, rnd = seeded(v + 5);
  for (const s of [-1, 1]) b.box(0.05, 2.05, 0.42, wood, s * 0.625, 1.025, 0, { c: 0.012 }); b.box(1.2, 2.0, 0.02, back, 0, 1.02, -0.195, { c: 0 }); for (let i = 0; i <= 5; i++) b.box(1.21, 0.04, 0.4, wood, 0, [0.09, 0.47, 0.85, 1.23, 1.61, 2.03][i]!, 0, { c: 0.008 }); b.box(1.2, 0.07, 0.36, INK, 0, 0.035, -0.01, { c: 0 });
  const spines = (['spine0', 'spine1', 'spine2', 'spine3', 'spine4', 'spine5'] as const); const base = [0.11, 0.49, 0.87, 1.25, 1.63];
  const book = (x: number, y: number, w: number, h: number, d: number, c: string, o = 0) => b.box(w, h, d, c, x, y + h / 2, 0.04 - (0.24 - d) / 2, { r: [0, 0, o], c: 0 });
  // Стопка лежачих томов с читаемыми корешками + ряд стоячих
  const lying = (cx: number, y: number, n: number, from: number) => { for (let i = 0; i < n; i++) { const k = (from + i) % 6, off = (rnd() - 0.5) * 0.03, h = 0.064; b.box(0.5, h - 0.004, 0.25, ['#ffd23f', '#d01530', '#10a37f', '#2a2745', '#ff6b35', '#7b3ff2'][k]!, cx + off, y + h * (i + 0.5), 0.05, { c: 0 }); b.pic(0.47, 0.058, label(spines[k]!), cx + off, y + h * (i + 0.5), 0.1757); } };
  const row = (x0: number, x1: number, y: number) => { let x = x0; while (x < x1 - 0.04) { const w = 0.03 + rnd() * 0.035; if (x + w > x1) break; book(x + w / 2, y, w - 0.003, 0.2 + rnd() * 0.1, 0.2 + rnd() * 0.04, BOOK[Math.floor(rnd() * BOOK.length)]!); x += w; } };
  const box = (cx: number, y: number, n: LabelName) => { b.box(0.44, 0.26, 0.3, '#d9a566', cx, y + 0.13, 0.03, { c: 0.01 }); b.pic(0.36, 0.15, label(n), cx, y + 0.13, 0.1815); };
  const cover = (cx: number, y: number, n: LabelName) => { b.in(cx, y, 0.08, [-0.14, 0, 0], () => { b.box(0.225, 0.3, 0.035, WHITE, 0, 0.152, 0, { c: 0.004 }); b.pic(0.22, 0.293, label(n), 0, 0.152, 0.0185); }); };
  box(v === 1 ? 0.33 : -0.33, base[0]!, v === 2 ? 'boxGpu' : 'boxLegacy'); row(v === 1 ? -0.58 : -0.08, v === 1 ? 0.08 : 0.58, base[0]!);
  row(-0.58, 0.0, base[1]!); lying(0.31, base[1]!, 4, v); lying(-0.3, base[2]!, 5, v + 2); cover(0.12, base[2]!, 'coverDummies'); cover(0.4, base[2]!, 'coverPoop');
  row(-0.1, 0.58, base[3]!); cover(-0.42, base[3]!, v === 1 ? 'coverPoop' : 'coverDummies'); b.puff(0.12, 0.12, 0.12, ['#ffd23f', '#ff4fa3', '#22d3ee'][v]!, -0.2, base[3]! + 0.06, 0.05, { p: 2, seg: 2, f: 'gloss' });
  // Верхняя полка: кубок «За худший код» и цветок
  b.cyl(0.055, 0.065, 0.04, INK, -0.38, base[4]! + 0.02, 0.05, { seg: 10 }); b.add(F.turn([[0.012, 0.04], [0.014, 0.09], [0.05, 0.12], [0.078, 0.2], [0.08, 0.24], [0.068, 0.24], [0.045, 0.15], [0, 0.13]], 12), GOLD, -0.38, base[4]!, 0.05, { f: 'metal' }); for (const s of [-1, 1]) b.add(F.tube([[0.07, 0.22, 0], [0.115, 0.2, 0], [0.1, 0.15, 0], [0.055, 0.14, 0]], 0.008, 7, 5), GOLD, -0.38, base[4]!, 0.05, { f: 'metal', r: [0, s > 0 ? 0 : Math.PI, 0] });
  lying(0.12, base[4]!, 3, v + 4); b.in(0.46, base[4]!, 0.04, [0, 0, 0], () => { pot(b, 0.07, 0.1, POT[(v + 1) % 3]!); for (let i = 0; i < 8; i++) b.in(0, 0.09, 0, [0, i * 2.4, 0], () => b.add(F.leaf(0.17, 0.07, 0.8, 0.3, 3), GREEN[i % 3]!, 0, 0, 0, { r: [-1.0 + (i % 3) * 0.3, 0, 0], f: 'leaf' })); }, 1);
} };

const printer: PropSpec = { variants: 2, make(b, v) {
  const c = ['#eceaf4', '#5a5f7d'][v]!, a = ['#3d7bff', '#ff6b35'][v]!;
  for (const x of [-0.27, 0.27]) for (const z of [-0.25, 0.25]) b.cyl(0.03, 0.03, 0.05, INK, x, 0.025, z, { seg: 7 }); b.box(0.66, 0.5, 0.6, c, 0, 0.3, -0.03, { c: 0.02 });
  for (let i = 0; i < 2; i++) { b.box(0.6, 0.21, 0.03, WHITE, 0, 0.185 + i * 0.225, 0.275, { c: 0.012 }); b.box(0.22, 0.03, 0.02, DARK, 0, 0.23 + i * 0.225, 0.29, { c: 0.008 }); }
  b.box(0.66, 0.1, 0.22, c, 0, 0.6, -0.22, { c: 0.01 }); b.box(0.1, 0.16, 0.6, c, -0.28, 0.63, -0.03, { c: 0.02 }); b.box(0.1, 0.16, 0.6, c, 0.28, 0.63, -0.03, { c: 0.02 }); b.box(0.46, 0.02, 0.5, DARK, 0, 0.56, 0, { c: 0 });
  b.box(0.7, 0.24, 0.62, c, 0, 0.83, -0.03, { c: 0.035 }); b.as('part', () => { b.box(0.68, 0.045, 0.6, a, 0, 0.972, -0.035, { c: 0.018 }); b.box(0.5, 0.07, 0.4, c, 0, 1.03, -0.1, { c: 0.02 }); b.pic(0.24, 0.176, label('paper'), 0.02, 1.0675, -0.1, { r: [-Math.PI / 2, 0, 0.2] }); });
  b.in(0.0, 0.93, 0.27, [-0.75, 0, 0], () => { b.box(0.62, 0.035, 0.15, DARK, 0, 0, -0.008, { c: 0.01 }); b.pic(0.26, 0.094, display('printer'), -0.12, 0.0185, 0, { r: FLAT }); for (let i = 0; i < 6; i++) b.box(0.03, 0.012, 0.03, i === 5 ? '#ff3b47' : i === 2 ? '#7cff5b' : '#c7c4d6', 0.09 + (i % 3) * 0.05, 0.02, -0.025 + Math.floor(i / 3) * 0.05, { c: 0 }); });
  // Зажёванная бумага: торчит гармошкой
  b.as('loose', () => b.in(0.02, 0.64, 0.21, [0.25, 0.12, 0.08], () => { for (let i = 0; i < 4; i++) b.box(0.28, 0.006, 0.07, WHITE, 0, (i % 2) * 0.016, -0.05 + i * 0.05, { r: [i % 2 ? 0.55 : -0.55, 0, 0], c: 0 }); })); b.box(0.24, 0.006, 0.17, WHITE, 0.03, 0.578, 0.12, { r: [0, 0.3, 0], c: 0 }); b.pic(0.12, 0.12, label('stickerPoop'), -0.2, 0.83, 0.2815, { r: [0, 0, 0.15] });
} };

const boxStack: PropSpec = { variants: 3, make(b, v) {
  const crate = (w: number, h: number, d: number, x: number, y: number, z: number, r: number, c: string, n: LabelName, duck = false) => b.in(x, y + h / 2, z, [0, r, 0], () => { b.box(w, h, d, c, 0, 0, 0, { c: 0.012 }); b.box(w + 0.004, 0.006, 0.075, '#f3d9a4', 0, h / 2, 0, { c: 0 }); for (const s of [-1, 1]) b.box(0.075, h * 0.35, 0.006, '#f3d9a4', 0, h * 0.33, s * (d / 2), { c: 0 }); const lw = duck ? h * 0.6 : Math.min(w * 0.78, h * 1.5); for (const s of [0, 1]) b.pic(lw, duck ? lw : lw / 2.4, label(n), 0, -h * 0.1, (s ? -1 : 1) * (d / 2 + 0.0045), { r: [0, s * Math.PI, 0] }); });
  const [k1, k2] = [['#d9a566', '#c68f50'], ['#c68f50', '#e0b67a'], ['#d9a566', '#8fb8d9']][v]!;
  // Коробки слетают сверху вниз, нижняя рвётся последней. В «уточных» и правда уточки: вылетают, когда коробки не стало.
  const ducks = (n: number, x: number, y: number, z: number, at: 2 | 3) => { for (let i = 0; i < n; i++) b.as('part', () => b.in(x + ((i % 2) - 0.5) * 0.13, y, z + (Math.floor(i / 2) - 0.5) * 0.13, [0, i * 1.7, 0], () => duckling(b)), { at }); };
  b.as('frame', () => crate(0.62, 0.46, 0.55, -0.14, 0, 0.0, 0.06, k1!, (['boxLegacy', 'boxGpu', 'boxFired'] as const)[v]!));
  b.as('part', () => crate(0.3, 0.3, 0.34, 0.295, 0, 0.12, -0.18, k2!, 'boxDuck', true), { at: 3 }); ducks(3, 0.295, 0.03, 0.12, 3);
  b.as('part', () => crate(0.5, 0.34, 0.44, -0.08, 0.46, -0.03, -0.2, k2!, (['boxFired', 'boxLegacy', 'boxGpu'] as const)[v]!), { at: 3 });
  if (v === 1) {
    b.as('part', () => b.in(-0.06, 0.8, 0, [0, 0.3, 0], () => { b.box(0.32, 0.2, 0.28, k1!, 0, 0.1, 0, { c: 0.01 }); for (const s of [-1, 1]) b.box(0.15, 0.008, 0.28, k1!, s * 0.2, 0.2, 0, { r: [0, 0, s * -0.7], c: 0 }); }));
    // Открытая коробка: из неё торчат вещи уволенного — кружка, рамка и та самая уточка.
    b.as('loose', () => b.box(0.13, 0.17, 0.012, '#7b3ff2', -0.13, 0.955, 0.03, { r: [-0.1, 0.4, 0.12], c: 0.003 })); b.as('loose', () => b.cyl(0.04, 0.036, 0.09, '#ff6b35', 0.05, 1.0, 0.05, { seg: 10, f: 'gloss' })); b.as('loose', () => b.in(-0.02, 0.91, -0.05, [0, 0.5, 0], () => duckling(b)));
  } else { b.as('part', () => crate(0.34, 0.22, 0.3, -0.05, 0.8, 0.02, 0.35, k1!, 'boxDuck', true)); ducks(4, -0.05, 0.83, 0.02, 2); }
} };
/** Уточка попроще, чем на столах: их из коробки вываливается целая горсть. */
function duckling(b: Builder) { b.puff(0.105, 0.075, 0.13, '#ffd23f', 0, 0.038, 0, { p: 2.5, seg: 2, f: 'gloss' }); b.puff(0.075, 0.072, 0.075, '#ffd23f', 0, 0.098, 0.028, { p: 2, seg: 2, f: 'gloss' }); b.puff(0.045, 0.014, 0.036, '#ff6b35', 0, 0.092, 0.068, { p: 2.5, seg: 1, f: 'gloss' }); for (const s of [-1, 1]) b.puff(0.013, 0.016, 0.01, INK, s * 0.02, 0.11, 0.06, { p: 2, seg: 1, f: 'gloss' }); }

const trashBin: PropSpec = { variants: 3, make(b, v) {
  const c = ['#4a5170', '#22b8a6', '#ff6b35'][v]!; b.add(F.turn([[0, 0], [0.125, 0], [0.13, 0.01], [0.168, 0.4], [0.178, 0.405], [0.178, 0.43], [0.165, 0.43], [0.155, 0.4], [0.13, 0.06], [0, 0.06]], 16), c, 0, 0, 0); 
  const rnd = seeded(v + 2); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i < 5 ? 0.09 : 0.02; b.puff(0.1, 0.09, 0.1, i % 3 === 1 ? '#ffd23f' : WHITE, Math.sin(a) * r, 0.39 + (i > 4 ? 0.05 : 0) + rnd() * 0.02, Math.cos(a) * r, { p: 2.4, seg: 1, f: 'soft', r: [rnd() * 3, rnd() * 3, 0] }); }
  b.pic(0.2, 0.0853, label((['trash', 'trashB', 'trashC'] as const)[v]!), 0, 0.25, 0.157, { r: [0.1, 0, 0] }); b.box(0.09, 0.13, 0.045, '#ff9ccb', 0.075, 0.44, -0.03, { r: [0.3, 0.5, 0.4], c: 0.006 });
} };

const receptionDesk: PropSpec = { variants: 2, make(b, v) {
  const [body, acc] = ([['#2a2745', '#22d3ee'], ['#ff6b35', '#ffd23f']] as const)[v]!;
  b.box(3.1, 0.08, 0.66, INK, 0, 0.04, 0.04, { c: 0.01 }); b.box(3.16, 0.98, 0.22, body, 0, 0.57, 0.27, { c: 0.05 }); b.plate(3.2, 0.06, 0.38, 0.1, WHITE, 0, 1.09, 0.235, { c: 0.018 }); b.plate(3.1, 0.045, 0.66, 0.08, '#e0a467', 0, 0.74, -0.09, { c: 0.014 });
  for (const s of [-1, 1]) { b.box(0.1, 0.98, 0.72, body, s * 1.53, 0.57, 0.0, { c: 0.03 }); b.box(0.5, 0.6, 0.5, WHITE, s * 1.2, 0.4, -0.1, { c: 0.02 }); for (let i = 0; i < 2; i++) { b.box(0.44, 0.26, 0.02, '#e4e2ec', s * 1.2, 0.26 + i * 0.29, -0.355, { c: 0.008 }); b.box(0.16, 0.02, 0.02, DARK, s * 1.2, 0.33 + i * 0.29, -0.368, { c: 0.006 }); } for (let i = 0; i < 6; i++) b.box(0.045, 0.78, 0.03, '#e0a467', s * (1.03 + i * 0.09), 0.58, 0.388, { c: 0.008 }); }
  b.box(1.96, 0.54, 0.02, INK, 0, 0.6, 0.386, { c: 0.008 }); b.pic(1.9, 0.475, logoArt(), 0, 0.6, 0.3975); for (const y of [0.1, 1.045]) b.lamp(F.box(3.0, 0.022, 0.014, 0), acc, 0.9, 0, y, 0.386);
  // Звонок и табличка на стойке не выше габарита
  b.box(0.42, 0.012, 0.3, DARK, 0, 0.768, -0.2, { c: 0.004 }); b.pic(0.34, 0.1116, label('keyboard'), 0, 0.7755, -0.22, { r: [-Math.PI / 2, 0, Math.PI] }); b.box(0.5, 0.26, 0.02, INK, 0, 0.93, 0.13, { c: 0.008 });
} };

const goldenRobot: PropSpec = { variants: 1, make(b) {
  const g = { f: 'metal' as const }, D = '#d99a1c';
  b.as('frame', () => { b.box(1.1, 0.14, 1.1, '#3b3357', 0, 0.07, 0, { c: 0.03 }); b.box(0.94, 0.5, 0.94, '#4b3f78', 0, 0.38, 0, { c: 0.03 }); b.box(1.04, 0.07, 1.04, GOLD, 0, 0.655, 0, { ...g, c: 0.02 }); }); b.box(0.86, 0.29, 0.012, INK, 0, 0.38, 0.472, { c: 0.004 }); b.pic(0.82, 0.256, label('statue'), 0, 0.38, 0.4795); b.pic(0.82, 0.256, label('statue'), 0, 0.38, -0.4715, { r: [0, Math.PI, 0] });
  // Сначала отлетает рука с клавиатурой, потом катится голова, потом рушится туловище; постамент стоит до последнего.
  const up = (at: 1 | 2 | 3, fn: () => void) => b.as(at === 1 ? 'loose' : 'part', () => b.in(0, 0.69, 0, [0, 0, 0], fn), { at });
  up(3, () => {
    for (const s of [-1, 1]) { b.puff(0.21, 0.13, 0.32, GOLD, s * 0.14, 0.065, 0.04, { ...g, p: 3 }); b.cyl(0.055, 0.06, 0.3, D, s * 0.13, 0.25, 0, { ...g, seg: 10 }); b.puff(0.13, 0.11, 0.13, GOLD, s * 0.13, 0.27, 0.01, { ...g, p: 2, seg: 2 }); }
    b.puff(0.4, 0.2, 0.28, D, 0, 0.44, 0, { ...g, p: 3.5 }); b.puff(0.54, 0.5, 0.36, GOLD, 0, 0.71, 0, { ...g, p: 4, seg: 4 }); b.cyl(0.095, 0.095, 0.02, D, 0, 0.74, 0.178, { ...g, r: [Math.PI / 2, 0, 0], seg: 14 }); b.lamp(F.cyl(0.07, 0.07, 0.012, 14, 0.002), '#22d3ee', 1, 0, 0.74, 0.189, { r: [Math.PI / 2, 0, 0] });
    b.cyl(0.05, 0.06, 0.08, D, 0, 0.98, 0, { ...g, seg: 10 });
  });
  up(2, () => {
    b.box(0.46, 0.36, 0.36, GOLD, 0, 1.19, 0, { ...g, c: 0.08 }); b.box(0.36, 0.22, 0.02, INK, 0, 1.2, 0.178, { f: 'gloss', c: 0.03 }); for (const s of [-1, 1]) { b.lamp(F.puff(0.07, 0.085, 0.02, 2, 2), '#22d3ee', 1, s * 0.08, 1.215, 0.187); b.cyl(0.055, 0.055, 0.05, D, s * 0.245, 1.19, 0, { ...g, r: [0, 0, Math.PI / 2], seg: 10 }); } b.lamp(F.tube([[-0.05, 1.145, 0.188], [0, 1.128, 0.19], [0.05, 1.145, 0.188]], 0.008, 6, 5), '#22d3ee', 1);
  });
  up(1, () => { b.cyl(0.012, 0.012, 0.13, D, 0, 1.43, 0, { ...g, seg: 6 }); b.puff(0.075, 0.075, 0.075, '#ff3b47', 0, 1.515, 0, { p: 2, seg: 2, f: 'gloss' }); });
  // Правая рука вздымает клавиатуру, левая упёрта в бок
  up(1, () => {
    b.puff(0.17, 0.17, 0.17, D, 0.31, 0.86, 0, { ...g, p: 2, seg: 2 }); b.tube([[0.31, 0.86, 0], [0.42, 1.0, 0.04], [0.4, 1.2, 0.08]], 0.05, GOLD, { ...g, seg: 6, rad: 7 }); b.puff(0.13, 0.13, 0.13, D, 0.4, 1.25, 0.09, { ...g, p: 2.4, seg: 2 });
    b.in(0.37, 1.36, 0.12, [0.35, 0, -0.25], () => { b.box(0.34, 0.12, 0.03, GOLD, 0, 0, 0, { ...g, c: 0.01 }); b.pic(0.31, 0.1, label('keyboard'), 0, 0, 0.0155); });
  });
  up(2, () => { b.puff(0.17, 0.17, 0.17, D, -0.31, 0.86, 0, { ...g, p: 2, seg: 2 }); b.tube([[-0.31, 0.86, 0], [-0.47, 0.72, 0.02], [-0.3, 0.55, 0.12]], 0.05, GOLD, { ...g, seg: 7, rad: 7 }); b.puff(0.12, 0.12, 0.12, D, -0.28, 0.55, 0.13, { ...g, p: 2.4, seg: 2 }); });
}, live(group) {
  // Нимб из токенов медленно плывёт вокруг головы.
  const ring = dynamic(new THREE.Mesh(haloGeometry(), FINISH.metal)); ring.position.set(0, 2.33, 0); ring.castShadow = true; group.add(ring);
  return (_dt, t) => { ring.rotation.set(Math.sin(t * 0.8) * 0.09, t * 0.7, Math.cos(t * 0.8) * 0.09); ring.position.y = 2.32 + Math.sin(t * 1.3) * 0.02; };
} };
const haloGeometry = () => F.form('halo', () => { const b = new Builder(1, 1); b.add(F.tube([[0.36, 0, 0], [0, 0, 0.36], [-0.36, 0, 0], [0, 0, -0.36]], 0.014, 28, 6, true), GOLD, 0, 0, 0, { f: 'metal' }); for (let i = 0; i < 8; i++) b.in(0, 0, 0, [0, (i / 8) * 6.2832, 0], () => b.cyl(0.05, 0.05, 0.016, GOLD, 0, 0, 0.36, { r: [Math.PI / 2, 0, 0], seg: 10, f: 'metal', c: 0.004 })); return b.bake()[0]!.geometry; });

const floorLamp: PropSpec = { variants: 3, make(b, v) {
  const [c, l] = ([['#ff8a5c', '#ffd79a'], ['#22b8a6', '#fff0c4'], ['#7b5fc9', '#ffc0e0']] as const)[v]!;
  b.cyl(0.17, 0.2, 0.04, DARK, 0, 0.02, 0, { seg: 16 }); b.cyl(0.014, 0.014, 1.4, CHROME, 0, 0.72, 0, { f: 'metal', seg: 8 }); b.as('part', () => b.add(F.turn([[0.222, 1.42], [0.225, 1.43], [0.16, 1.73], [0.15, 1.74], [0.145, 1.73], [0.21, 1.43], [0.222, 1.42]], 18), c, 0, 0, 0, { f: 'soft' })); b.lamp(F.puff(0.13, 0.15, 0.13, 2, 2), l, 2.4, 0, 1.52, 0); b.cyl(0.03, 0.03, 0.02, CHROME, 0, 1.735, 0, { f: 'metal', seg: 8 }); b.tube([[0.09, 1.45, 0.1], [0.09, 1.32, 0.1]], 0.003, WHITE, { seg: 1, rad: 4 }); b.puff(0.022, 0.022, 0.022, '#ffd23f', 0.09, 1.31, 0.1, { p: 2, seg: 1 });
} };

const ceilingLamp: PropSpec = { variants: 2, base: 1, make(b, v) {
  const c = [WHITE, '#3a3d5c'][v]!; for (const x of [-0.5, 0.5]) b.box(0.05, 0.045, 0.05, CHROME, x, 0.0975, 0, { f: 'metal', c: 0.006 }); b.box(1.5, 0.06, 0.35, c, 0, 0.065, 0, { c: 0.02 }); b.lamp(F.box(1.4, 0.022, 0.27, 0.008), '#fff4dc', 2.2, 0, 0.029, 0); for (const s of [-1, 1]) { b.box(0.05, 0.045, 0.33, c, s * 0.715, 0.03, 0, { c: 0.012 }); b.box(1.44, 0.04, 0.03, c, 0, 0.03, s * 0.15, { c: 0.01 }); }
} };

// ───────────── Настенное ─────────────
const framed = (b: Builder, w: number, h: number, art: Region, edge: string, pins: string) => { b.box(w, h, 0.014, edge, 0, h / 2, 0.007, { c: 0.004 }); b.pic(w - 0.05, h - 0.05, art, 0, h / 2, 0.0148); for (const s of [-1, 1]) for (const y of [0.05, h - 0.05]) b.puff(0.03, 0.03, 0.02, pins, s * (w / 2 - 0.05), y, 0.018, { p: 2, seg: 1, f: 'gloss' }); };
const PINS = ['#ff3b47', '#22d3ee', '#ffd23f', '#7b3ff2', '#7cff5b'];
const poster: PropSpec = { variants: 14, base: 0.95, make: (b, v) => framed(b, 1, 1.4, posterArt(v), v % 3 ? WHITE : INK, PINS[v % 5]!) };
const posterWide: PropSpec = { variants: 5, base: 0.95, make: (b, v) => framed(b, 2, 1.1, wideArt(v), v % 2 ? INK : WHITE, PINS[(v + 2) % 5]!) };
const neonSign: PropSpec = { variants: 6, base: 1, shared: true, make(b, v) {
  const { reg, def } = neonArt(v); b.box(2.6, 0.8, 0.05, '#1a1830', 0, 0.4, 0.035, { c: 0.02 }); b.pic(2.5, 0.72, reg, 0, 0.4, 0.0625);
  for (const y of [0.03, 0.77]) b.lamp(F.box(2.5, 0.022, 0.022, 0), y > 0.4 ? def.a : def.b, 1, 0, y, 0.072); for (const s of [-1, 1]) { b.lamp(F.box(0.022, 0.7, 0.022, 0), s < 0 ? def.a : def.b, 1, s * 1.26, 0.4, 0.072); b.box(0.06, 0.1, 0.03, DARK, s * 0.8, 0.748, 0.015, { c: 0.006 }); for (const y of [0.045, 0.755]) b.box(0.05, 0.05, 0.05, '#3a3d5c', s * 1.25, y, 0.08, { c: 0.01 }); }
} };
const clock: PropSpec = { variants: 3, base: 0.95, make(b, v) {
  b.cyl(0.25, 0.25, 0.045, ['#ff6b35', '#22d3ee', '#7b3ff2'][v]!, 0, 0.25, 0.0225, { r: [Math.PI / 2, 0, 0], seg: 28, c: 0.014, f: 'gloss' }); b.art(F.form('clockface', () => new THREE.CircleGeometry(0.215, 28)), clockArt(v), 0, 0.25, 0.0458);
}, live(group, v, seed) {
  const col = ['#1b1a2b', '#fff3df', '#1b1a2b'][v]!, hand = (len: number, w: number, c: string) => F.form(`hand${len}${c}`, () => { const b = new Builder(1, 1); b.box(w, len + 0.035, 0.006, c, 0, len / 2 - 0.0175, 0, { c: 0.002 }); b.cyl(0.016, 0.016, 0.008, c, 0, 0, 0, { r: [Math.PI / 2, 0, 0], seg: 8, c: 0.001 }); return b.bake()[0]!.geometry; });
  const h = dynamic(new THREE.Mesh(hand(0.1, 0.02, col), FINISH.plastic)), m = dynamic(new THREE.Mesh(hand(0.165, 0.012, '#ff3b47'), FINISH.plastic)); h.position.set(0, 0.25, 0.052); m.position.set(0, 0.25, 0.061); group.add(h, m);
  // Офисное время: минутная тикает рывками с отдачей и раз в полминуты сдаётся и отматывает назад.
  return (_dt, t) => { const s = t + seed * 7, n = Math.floor(s), f = s - n, tick = n + 1 - Math.exp(-f * 14) * Math.cos(f * 38), c = n % 30, back = c > 26 ? Math.sin(((c - 26 + f) / 4) * Math.PI) * 2.2 : 0; m.rotation.z = -(tick / 60) * Math.PI * 2 + back; h.rotation.z = -(s / 720 + 0.27) * Math.PI * 2 + back * 0.3; };
} };
const extinguisher: PropSpec = { variants: 1, base: 0.8, make(b) {
  b.box(0.16, 0.42, 0.02, WHITE, 0, 0.32, 0.01, { c: 0.006 }); for (const y of [0.14, 0.42]) b.box(0.2, 0.025, 0.12, DARK, 0, y, 0.07, { c: 0.006 }); b.add(F.turn([[0, 0], [0.075, 0], [0.086, 0.015], [0.086, 0.4], [0.07, 0.45], [0.03, 0.475], [0.026, 0.5], [0, 0.5]], 14), '#e0263c', 0, 0.02, 0.12, { f: 'gloss' }); b.cyl(0.024, 0.024, 0.04, GOLD, 0, 0.53, 0.12, { f: 'metal', seg: 8 }); b.box(0.03, 0.022, 0.14, INK, 0, 0.585, 0.15, { r: [-0.2, 0, 0], c: 0.006 }); b.box(0.03, 0.018, 0.12, INK, 0, 0.55, 0.155, { r: [0.12, 0, 0], c: 0.005 });
  b.tube([[0.02, 0.53, 0.12], [0.1, 0.51, 0.13], [0.108, 0.36, 0.15], [0.1, 0.2, 0.17]], 0.011, INK, { seg: 9, rad: 5 }); b.cyl(0.013, 0.02, 0.09, INK, 0.099, 0.155, 0.175, { seg: 7 }); b.pic(0.15, 0.131, label('extinguisher'), 0, 0.3, 0.2085); b.pic(0.075, 0.075, label('extHose'), 0, 0.175, 0.2085);
} };
const ledTicker: PropSpec = { variants: 2, base: 1, shared: true, make(b, v) {
  const { lit, mask, color } = tickerArt(v); b.box(4, 0.45, 0.07, '#23243a', 0, 0.225, 0.035, { c: 0.02 }); for (const y of [0.018, 0.432]) b.box(3.98, 0.028, 0.03, '#3f4463', 0, y, 0.08, { c: 0.006 }); for (const s of [-1, 1]) b.box(0.045, 0.45, 0.03, '#3f4463', s * 1.9775, 0.225, 0.083, { c: 0.008 });
  b.pic(3.9, 0.385, lit, 0, 0.225, 0.0715); b.pic(3.9, 0.385, mask, 0, 0.225, 0.0735); b.box(0.02, 0.012, 0.01, color, 1.93, 0.02, 0.094, { c: 0 });
} };

export const DECOR = { plant, bigPlant, shelf, printer, boxStack, trashBin, receptionDesk, goldenRobot, floorLamp, ceilingLamp, poster, posterWide, neonSign, clock, extinguisher, ledTicker };
