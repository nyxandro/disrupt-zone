/** Древности: мониторы, ЭВМ с катушками, бухгалтерский шкаф, тележка, ИБП, телефоны поддержки и админ, который дождался. */
import type { PropSpec } from '../../../../world/props/spec';
import * as F from '../../../../world/props/forms';
import { smoke, sparks } from '../../../../world/props/factoryFx';
import { piece } from '../../../../world/props/factoryKit';
import { tickShared } from '../../../../world/props/paint';
import { screenArt, tagArt } from '../art';
import { BACK, C, CORDS, LEFT, RIGHT, UP, X90, Z90, candle, cord, crt, desktop, keyboard, led, raw, ring, tag } from './kit';

/** Гора мониторов с кодом 1987 года. */
const monitors: PropSpec = { variants: 4, base: 0.66, shared: true, make(b, v) {
  const [low, top, side] = ([['pascal', 'mad', 'snake'], ['cobol', 'ok', 'dos'], ['bsod', 'cyanface', 'pascal'], ['dos', 'kitty', 'bugs']] as const)[v]!, q = v % 2 ? -1 : 1;
  // Гора разбирается сверху: верхний и боковой мониторы, потом нижний, потом системники.
  b.as('frame', () => desktop(b, 0.92, 0.2, 0.74, 0, 0, -0.02, [0, q * 0.04, 0])); b.as('frame', () => desktop(b, 0.86, 0.17, 0.7, 0.02 * q, 0.2, -0.02, [0, -q * 0.09, 0], v === 2 ? '#cfd6e6' : C.beige));
  b.as('part', () => crt(b, 0.64, low, -0.15 * q, 0.37, 0.1, [0, q * 0.12, 0]), { at: 3 }); b.as('part', () => crt(b, 0.4, side, 0.31 * q, 0.37, 0.16, [0, -q * 0.34, 0], C.cream)); b.as('part', () => crt(b, 0.48, top, 0.02 * q, 0.97, 0.02, [0.02, -q * 0.24, q * 0.05]));
  b.as('loose', () => keyboard(b, 0.5, 0.18 * q, 0.02, 0.41, [1.16, 0.1 * q, 0.08])); b.as('loose', () => cord(b, [[0.2 * q, 0.3, 0.42], [0.42 * q, 0.16, 0.44], [0.5 * q, 0.05, 0.34], [0.5 * q, 0.03, 0.1]], C.tan, 0.014));
  b.as('loose', () => cord(b, [[-0.3 * q, 0.7, -0.24], [-0.52 * q, 0.5, -0.28], [-0.52 * q, 0.1, -0.2], [-0.42 * q, 0.03, 0.2]], CORDS[v]!, 0.022), { at: 2 }); b.as('loose', () => cord(b, [[0.1 * q, 1.1, -0.26], [0.44 * q, 0.9, -0.32], [0.53 * q, 0.4, -0.3], [0.5 * q, 0.03, -0.1]], CORDS[(v + 2) % 6]!, 0.02), { at: 2 });
  b.as('loose', () => tag(b, (['noteTouch', 'notePass', 'noteBack', 'noteRoot'] as const)[v]!, 0.17, -0.36 * q, 0.55, 0.262, [0, q * 0.12, 0.1])); tag(b, 'old', 0.2, -0.2, 0.1, 0.358, [0, q * 0.04, 0]);
  // Кружка админа: выросла жизнь.
  b.as('loose', () => { b.cyl(0.04, 0.035, 0.09, C.red, 0.34 * q, 0.42, 0.42, { seg: 9 }); b.puff(0.07, 0.03, 0.07, C.lime, 0.34 * q, 0.47, 0.42, { p: 2.4, seg: 2 }); });
} };

/** Шкаф ЭВМ: бобины крутятся рывками, лампочки думают. */
const tape: PropSpec = { variants: 2, base: 0.66, shared: true, make(b, v) {
  const paint = v ? '#c96a3a' : C.petrol;
  b.box(1.08, 2.04, 0.74, C.beige, 0, 1.06, -0.03, { c: 0.04 }); raw(b, 1.0, 0.08, 0.66, C.ink, 0, 0.04, -0.03); b.box(1.1, 0.06, 0.78, paint, 0, 2.07, -0.02, { c: 0.015 });
  // Пульт распахивается первым; панель с бобинами держится дольше самих бобин, иначе вторая повисла бы над дырой.
  b.as('door', () => {
  b.box(0.96, 0.98, 0.05, paint, 0, 1.46, 0.345, { c: 0.02 }); b.box(0.9, 0.92, 0.02, C.ink, 0, 1.46, 0.368, { c: 0.01 });
  // Лента идёт от бобины к бобине через карман и магнитную голову.
  b.tube([[-0.4, 1.66, 0.385], [-0.3, 1.2, 0.385], [-0.12, 1.1, 0.385], [0, 1.26, 0.385], [0.12, 1.1, 0.385], [0.3, 1.2, 0.385], [0.4, 1.66, 0.385]], 0.01, '#8a5a2c', { seg: 18, rad: 4 }); b.box(0.2, 0.12, 0.07, C.steel, 0, 1.24, 0.39, { c: 0.015, f: 'metal' }); for (const s of [-1, 1]) b.cyl(0.035, 0.035, 0.06, C.chrome, s * 0.2, 1.13, 0.385, { r: X90, seg: 9, f: 'metal' });
  for (const s of [-1, 1]) b.cyl(0.25, 0.25, 0.015, '#2a3066', s * 0.225, 1.68, 0.378, { r: X90, seg: 20, c: 0 });
  }, { inside: 'tech', at: 3 });
  b.as('door', () => { b.box(0.96, 0.4, 0.04, C.cream, 0, 0.72, 0.35, { c: 0.015 }); for (let y = 0; y < 3; y++) for (let x = 0; x < 9; x++) led(b, (x * 7 + y * 5 + v) % 4 === 0 ? C.alarm : (x + y) % 3 ? C.amber : C.lime, -0.4 + x * 0.062, 0.84 - y * 0.075, 0.372, 0.032, (x * 5 + y * 3) % 7 > 1 ? 3 : 0.5);
  for (let i = 0; i < 6; i++) { raw(b, 0.03, 0.1, 0.012, C.tan, 0.2 + i * 0.05, 0.75, 0.372); raw(b, 0.022, 0.04, 0.035, i % 2 ? C.red : C.white, 0.2 + i * 0.05, i % 3 ? 0.78 : 0.72, 0.385); } }, { inside: 'tech' });
  tag(b, 'tape', 0.9, 0, 0.4, 0.342); b.pic(0.9, 0.2, tagArt('louverOld'), 0, 0.2, 0.342); b.as('loose', () => tag(b, 'noteTouch', 0.17, 0.36, 0.58, 0.374, [0, 0, -0.12]));
  for (const s of [-1, 1]) { b.pic(0.6, 0.5, tagArt('louverOld'), s * 0.5415, 0.6, -0.03, { r: s > 0 ? RIGHT : LEFT }); b.pic(0.6, 0.5, tagArt('louverOld'), s * 0.5415, 1.5, -0.03, { r: s > 0 ? RIGHT : LEFT }); } b.pic(0.8, 0.9, tagArt('louverOld'), 0, 1.2, -0.4015, { r: BACK });
}, live(group, v, seed) {
  const reel = (s: number) => { const p = piece(group, `cab-reel${v}`, 2, (b) => {
    b.add(ring(0.2, 0.018, 22, 5), C.chrome, 0, 0, 0, { f: 'metal' }); b.cyl(0.15, 0.15, 0.03, '#8a5a2c', 0, 0, 0, { r: X90, seg: 18, c: 0 }); b.cyl(0.06, 0.06, 0.05, C.white, 0, 0, 0.006, { r: X90, seg: 12 });
    for (let i = 0; i < 3; i++) b.box(0.045, 0.2, 0.012, C.chrome, Math.sin(i * 2.094) * 0.1, Math.cos(i * 2.094) * 0.1, 0.02, { r: [0, 0, -i * 2.094], c: 0.004, f: 'metal' });
  }, 0.95); p.position.set(s * 0.225, 1.68, 0.4); return p; };
  const a = reel(-1), c = reel(1);
  // Перемотка: два оборота туда, задумалась, полтора обратно.
  return (dt, t) => { tickShared(dt, t); const k = (t * 0.35 + seed * 0.37) % 1, go = k < 0.42 ? k / 0.42 : k < 0.55 ? 1 : k < 0.9 ? 1 - (k - 0.55) / 0.35 : 0, w = go * go * (3 - 2 * go) * 13; a.rotation.z = -w; c.rotation.z = -w * 1.12 + 1; };
} };

/** Бухгалтерский сервер: жёлтый, в цепях, перед ним свечи. */
const account: PropSpec = { variants: 1, base: 0.7, shared: true, make(b) {
  b.box(1.16, 2.06, 0.8, C.yellow, 0, 1.08, -0.06, { c: 0.05 }); raw(b, 1.08, 0.1, 0.72, C.ink, 0, 0.05, -0.06); b.box(1.22, 0.08, 0.86, C.red, 0, 2.12, -0.06, { c: 0.02 });
  b.as('door', () => { b.box(0.98, 1.7, 0.03, '#ffdc5a', 0, 1.1, 0.345, { c: 0.012 }); tag(b, 'account', 0.86, 0, 1.74, 0.3625); b.box(0.76, 0.56, 0.03, C.ink, 0, 1.24, 0.358, { c: 0.012 }); b.pic(0.7, 0.5, screenArt('month'), 0, 1.24, 0.3745); tag(b, 'close', 0.84, 0, 0.8, 0.3625, [0, 0, 0.03]);
  for (let i = 0; i < 9; i++) raw(b, 0.8, 0.018, 0.012, '#c99310', 0, 0.3 + i * 0.034, 0.362); }, { inside: 'shelves' });
  // Цепь крест-накрест и замок: рвутся раньше, чем поддаётся дверца.
  for (const s of [-1, 1]) for (const e of [0, 1]) b.as('loose', () => { for (let i = e * 8; i < 8 + e * 7; i++) { const k = i / 14 - 0.5; b.add(ring(0.062, 0.018, 9, 4), C.steel, s * k * 1.14, 1.08 + k * 1.5, 0.4, { r: [i % 2 ? 1.2 : 0.15, 0, -s * 0.65], s: [0.8, 1.35, 1], f: 'metal' }); } });
  b.as('loose', () => { b.box(0.2, 0.17, 0.08, C.gold, 0, 1.04, 0.42, { c: 0.02, f: 'metal' }); b.add(ring(0.06, 0.016, 12, 5), C.chrome, 0, 1.14, 0.42, { f: 'metal' }); raw(b, 0.02, 0.06, 0.01, C.ink, 0, 1.03, 0.463); });
  for (const [x, z, h] of [[-0.42, 0.5, 0.12], [-0.28, 0.56, 0.07], [0.3, 0.55, 0.14], [0.44, 0.48, 0.08], [0.02, 0.58, 0.05]] as const) b.as('loose', () => candle(b, x, 0, z, h));
  for (let i = 0; i < 3; i++) b.as('loose', () => b.lamp(F.cyl(0.05, 0.05, 0.05, 8, 0.01), [C.alarm, C.amber, C.alarm][i]!, 3, -0.4 + i * 0.4, 2.185, 0.1));
  for (const s of [-1, 1]) b.pic(0.6, 1.1, tagArt('louver'), s * 0.5815, 1.1, -0.06, { r: s > 0 ? RIGHT : LEFT });
} };

/** Тележка с тем, что «потом разберём». */
const cart: PropSpec = { variants: 2, base: 0.62, shared: true, make(b, v) {
  for (const x of [-0.56, 0.56]) for (const z of [-0.28, 0.28]) { b.as('frame', () => b.cyl(0.02, 0.02, 1.0, C.steel, x, 0.62, z, { seg: 6, f: 'metal' })); b.as('part', () => b.cyl(0.055, 0.055, 0.035, C.ink, x, 0.055, z, { r: Z90, seg: 10 }), { at: 3 }); }
  for (const y of [0.18, 0.66]) b.as('frame', () => { b.box(1.18, 0.035, 0.62, C.blue, 0, y, 0, { c: 0.01, f: 'metal' }); raw(b, 1.18, 0.05, 0.02, C.steel, 0, y + 0.035, 0.31); raw(b, 1.18, 0.05, 0.02, C.steel, 0, y + 0.035, -0.31); });
  b.tube([[-0.56, 1.1, -0.28], [-0.66, 1.16, -0.26], [-0.66, 1.16, 0.26], [-0.56, 1.1, 0.28]], 0.02, C.steel, { seg: 9, rad: 5, f: 'metal' });
  b.as('part', () => desktop(b, 0.6, 0.18, 0.5, -0.22, 0.2, 0, [0, 0.1, 0]), { at: 3 }); b.as('part', () => desktop(b, 0.42, 0.16, 0.44, 0.3, 0.2, 0.02, [0, -0.2, 0], '#cfd6e6')); b.as('part', () => crt(b, 0.46, v ? 'bugs' : 'bsod', -0.28, 0.68, 0, [0, 0.2, 0]));
  // Стопка ноутбуков: каждый следующий кривее.
  for (let i = 0; i < 7; i++) b.as('loose', () => b.box(0.36, 0.028, 0.25, [C.steel, C.ink, C.chrome, '#5a4a8a'][i % 4]!, 0.28 + Math.sin(i * 2.3) * 0.025, 0.7 + i * 0.031, Math.cos(i * 1.7) * 0.025, { r: [0, Math.sin(i * 5.1) * 0.2, 0], c: 0.008, f: i % 2 ? 'gloss' : 'metal' }), { at: i > 3 ? 1 : 2 });
  b.as('loose', () => keyboard(b, 0.44, 0.27, 0.93, 0.02, [0.06, -0.3, 0.1])); b.as('loose', () => cord(b, [[0.1, 0.94, 0.1], [0.05, 0.86, 0.34], [0.12, 0.5, 0.37], [0.02, 0.12, 0.36], [0.18, 0.03, 0.34]], CORDS[1], 0.014)); b.as('loose', () => cord(b, [[0.5, 0.72, 0.2], [0.6, 0.62, 0.34], [0.5, 0.3, 0.36], [0.42, 0.12, 0.35]], CORDS[0], 0.014), { at: 2 }); b.as('loose', () => b.puff(0.07, 0.04, 0.11, C.white, 0.42, 0.1, 0.35, { p: 2.6, seg: 2 }));
  tag(b, v ? 'noteBack' : 'noteLast', 0.16, 0.42, 0.79, 0.142, [0, 0, 0.14]);
} };

/** Бесперебойник: щёлкает отсчёт, сверху чужие автомобильные аккумуляторы. */
const ups: PropSpec = { variants: 2, base: 0.64, shared: true, make(b, v) {
  b.box(1.16, 0.82, 0.64, C.deep, 0, 0.45, 0, { c: 0.04 }); raw(b, 1.08, 0.06, 0.58, C.ink, 0, 0.03, 0); b.as('door', () => { b.box(1.1, 0.72, 0.03, C.frame, 0, 0.46, 0.318, { c: 0.012 });
  b.box(0.42, 0.32, 0.03, C.ink, -0.3, 0.6, 0.334, { c: 0.01 }); b.pic(0.38, 0.285, screenArt('ups'), -0.3, 0.6, 0.3505); tag(b, 'ups', 0.52, 0.24, 0.64, 0.3345); b.pic(1.0, 0.24, tagArt('louver'), 0, 0.24, 0.3345);
  for (let i = 0; i < 7; i++) led(b, i < 2 ? C.alarm : C.ink, 0.02 + i * 0.07, 0.46, 0.336, 0.04, i < 2 ? 4 : 0.2); }, { inside: 'tech' }); for (const s of [-1, 1]) b.pic(0.5, 0.5, tagArt('louver'), s * 0.5815, 0.46, 0, { r: s > 0 ? RIGHT : LEFT });
  // Аккумуляторы скатываются по одному.
  for (let i = 0; i < 3; i++) b.as('part', () => { const x = -0.36 + i * 0.36; b.box(0.3, 0.2, 0.36, [C.red, C.rubber, C.petrol][(i + v) % 3]!, x, 0.96, -0.04, { c: 0.015 }); for (const s of [-1, 1]) b.cyl(0.025, 0.028, 0.05, C.steel, x + s * 0.09, 1.085, 0.06, { seg: 7, f: 'metal' }); }, { at: ([3, 2, 1] as const)[i]! });
  for (let i = 0; i < 2; i++) b.as('loose', () => b.tube([[-0.27 + i * 0.36, 1.1, 0.06], [-0.18 + i * 0.36, 1.145, 0.08], [-0.09 + i * 0.36, 1.1, 0.06]], 0.016, i ? C.ink : C.red, { seg: 6, rad: 5 }));
  b.as('loose', () => cord(b, [[0.45, 1.09, 0.06], [0.58, 1.05, 0.2], [0.6, 0.5, 0.3], [0.5, 0.05, 0.36]], C.red, 0.018)); b.as('part', () => cord(b, [[-0.45, 1.09, 0.06], [-0.58, 1.05, 0.2], [-0.6, 0.5, 0.3], [-0.48, 0.05, 0.36]], C.ink, 0.018));
} };

/** Админ, который ждёт ответа вендора с 2009 года. Всё ещё печатает. */
const admin: PropSpec = { variants: 2, base: 0.72, shared: true, make(b, v) {
  // Сидит на перевёрнутом ящике, спиной к стойке.
  // Голова, ноутбук и кружки, потом ноги, потом свитер; ящик переживёт всех.
  b.as('frame', () => { b.box(0.52, 0.4, 0.46, C.card, 0, 0.2, -0.22, { c: 0.012 }); b.box(0.42, 0.09, 0.3, C.rubber, 0, 0.435, -0.21, { c: 0.03, f: 'soft' }); tag(b, 'boxNokia', 0.4, 0, 0.2, 0.0115); }); for (const s of [-1, 1]) b.as('part', () => {
    b.tube([[s * 0.1, 0.46, -0.16], [s * 0.17, 0.56, 0.1], [s * 0.19, 0.54, 0.27]], 0.034, '#2f4a8a', { seg: 7, rad: 7 }); b.tube([[s * 0.19, 0.54, 0.27], [s * 0.18, 0.3, 0.3], [s * 0.18, 0.1, 0.33]], 0.02, C.bone, { seg: 6, rad: 6 }); b.puff(0.07, 0.07, 0.07, C.bone, s * 0.19, 0.53, 0.29, { p: 2.2, seg: 2 });
    b.box(0.1, 0.07, 0.26, v ? '#7a5cf0' : C.red, s * 0.18, 0.045, 0.38, { c: 0.03 }); b.box(0.1, 0.03, 0.16, C.white, s * 0.18, 0.085, 0.35, { c: 0.01 });
  });
  // Свитер с оленем: новогодний корпоратив 2009-го.
  b.as('part', () => { b.puff(0.44, 0.5, 0.28, v ? C.green : C.red, 0, 0.7, -0.2, { p: 3.2, seg: 4, f: 'soft' }); for (const y of [0.58, 0.86]) b.add(F.puff(0.448, 0.035, 0.288, 3.2, 4), C.white, 0, y, -0.2, { f: 'soft' }); raw(b, 0.11, 0.06, 0.012, C.white, 0, 0.71, -0.062); for (const s of [-1, 1]) { raw(b, 0.014, 0.07, 0.012, C.white, s * 0.035, 0.66, -0.062); raw(b, 0.012, 0.06, 0.012, C.white, 0.05 + s * 0.016, 0.78, -0.066, { r: [0, 0, s * 0.4] }); }
  tag(b, 'admin', 0.15, 0.12, 0.6, -0.052, [0, 0, 0.06]); b.tube([[-0.07, 0.94, -0.12], [0.03, 0.8, -0.05], [0.12, 0.66, -0.052]], 0.006, C.cyan, { seg: 6, rad: 4 }); }, { at: 3 });
  // Ноутбук на коленях.
  b.as('loose', () => { b.box(0.4, 0.02, 0.27, C.steel, 0, 0.6, 0.2, { c: 0.006, f: 'metal' }); b.pic(0.36, 0.14, tagArt('keys'), 0, 0.6115, 0.17, { r: UP }); b.in(0, 0.61, 0.33, [0.34, 0, 0], () => { b.box(0.4, 0.27, 0.014, C.steel, 0, 0.135, 0, { c: 0.005, f: 'metal' }); b.pic(0.36, 0.235, screenArt('adm'), 0, 0.137, -0.0082, { r: BACK }); tag(b, 'noteRoot', 0.1, 0.1, 0.15, 0.0085, [0, 0, 0.2]); }); });
  // Паутина от плеча до ящика и пустые кружки.
  b.as('loose', () => { for (let i = 0; i < 5; i++) b.tube([[0.2, 0.88 - i * 0.05, -0.2], [0.34, 0.6 - i * 0.05, -0.24], [0.42 + i * 0.02, 0.02, -0.3 + i * 0.09]], 0.0028, C.white, { seg: 4, rad: 3 }); for (let i = 0; i < 3; i++) b.tube([[0.27 + i * 0.05, 0.72 - i * 0.2, -0.2], [0.29 + i * 0.05, 0.62 - i * 0.18, -0.16], [0.3 + i * 0.05, 0.5 - i * 0.14, -0.1]], 0.0028, C.white, { seg: 4, rad: 3 }); }, { at: 2 });
  for (const [x, z, c] of [[-0.38, 0.1, C.white], [-0.44, -0.08, C.amber], [-0.33, -0.12, C.cyan]] as const) b.as('loose', () => { b.cyl(0.042, 0.036, 0.1, c, x, 0.05, z, { seg: 9 }); b.cyl(0.036, 0.036, 0.008, '#3a1d0c', x, 0.098, z, { seg: 9, c: 0 }); });
}, live(group, v) {
  const head = piece(group, `cab-skull${v}`, 1.5, (b) => {
    b.cyl(0.03, 0.035, 0.12, C.bone, 0, -0.02, 0, { seg: 7 }); b.puff(0.24, 0.24, 0.26, C.bone, 0, 0.16, 0, { p: 2.3, seg: 4 }); b.box(0.15, 0.09, 0.14, C.bone, 0, 0.045, 0.045, { c: 0.03 });
    for (const s of [-1, 1]) { b.puff(0.07, 0.075, 0.04, C.ink, s * 0.055, 0.155, 0.118, { p: 2.2, seg: 2 }); b.lamp(F.puff(0.02, 0.02, 0.014, 2.2, 1), C.lime, 5, s * 0.055, 0.152, 0.138); } b.box(0.03, 0.035, 0.02, C.ink, 0, 0.1, 0.125, { c: 0.006 }); for (let i = 0; i < 5; i++) raw(b, 0.004, 0.03, 0.01, C.ink, -0.04 + i * 0.02, 0.05, 0.116);
    // Борода сисадмина не разлагается.
    b.puff(0.2, 0.22, 0.12, '#cfc6bc', 0, -0.05, 0.09, { p: 2.6, seg: 3, f: 'soft' }); b.puff(0.11, 0.18, 0.08, '#e6dfd6', 0, -0.15, 0.1, { p: 2.4, seg: 2, f: 'soft' }); b.add(ring(0.135, 0.016, 14, 5), C.ink, 0, 0.16, -0.01, {}); for (const s of [-1, 1]) { b.cyl(0.055, 0.055, 0.05, v ? C.cyan : C.pink, s * 0.135, 0.15, 0, { r: Z90, seg: 11 }); }
    if (v) { b.cyl(0.005, 0.13, 0.2, C.red, 0, 0.36, -0.01, { seg: 10 }); b.puff(0.06, 0.06, 0.06, C.white, 0, 0.46, -0.01, { p: 2.2, seg: 2 }); b.add(ring(0.12, 0.024, 12, 5), C.white, 0, 0.27, -0.01, { r: X90 }); }
  }, 0.9);
  head.position.set(0, 1.0, -0.17);
  const arms = [-1, 1].map((s) => { const p = piece(group, `cab-arm${s}${v}`, 1.5, (b) => { b.tube([[0, 0, 0], [s * 0.1, -0.14, 0.08], [s * 0.05, -0.22, 0.24]], 0.045, v ? C.green : C.red, { seg: 7, rad: 7, f: 'soft' }); b.tube([[s * 0.05, -0.22, 0.24], [-s * 0.06, -0.21, 0.36]], 0.017, C.bone, { seg: 4, rad: 5 }); for (let i = 0; i < 4; i++) b.tube([[-s * 0.06, -0.21, 0.36], [-s * (0.05 + i * 0.018), -0.2, 0.4], [-s * (0.045 + i * 0.022), -0.225, 0.43]], 0.007, C.bone, { seg: 3, rad: 4 }); }, 0.9); p.position.set(s * 0.2, 0.86, -0.2); return p; });
  return (dt, t) => { tickShared(dt, t); const type = Math.sin(t * 0.9) > -0.5; head.rotation.set(0.24 + (type ? 0 : -0.3), Math.sin(t * 0.7) * 0.14, Math.sin(t * 0.5) * 0.05); arms.forEach((a, i) => { a.rotation.x = type ? Math.abs(Math.sin(t * 11 + i * 1.7)) * 0.07 : 0.02; }); };
} };

/** Стойка техподдержки: телефон снят с крюка и подпрыгивает от ненависти. */
const phones: PropSpec = { variants: 1, base: 0.66, shared: true, make(b) {
  b.box(2.1, 0.86, 0.8, C.frame, 0, 0.45, 0, { c: 0.04 }); raw(b, 2.0, 0.06, 0.72, C.ink, 0, 0.03, 0); b.plate(2.2, 0.06, 0.94, 0.08, C.white, 0, 0.91, 0); b.lamp(F.box(2.06, 0.03, 0.02, 0), C.cyan, 3, 0, 0.8, 0.412);
  b.as('door', () => { b.box(1.44, 0.58, 0.016, C.blue, 0, 0.44, 0.405, { c: 0 }); tag(b, 'phone', 1.2, 0, 0.5, 0.4145); }, { inside: 'tech' }); for (const s of [-1, 1]) { b.lamp(F.box(0.03, 0.6, 0.02, 0), C.pink, 3, s * 0.86, 0.46, 0.408); b.pic(0.5, 0.5, tagArt('louver'), s * 1.0515, 0.46, 0, { r: s > 0 ? RIGHT : LEFT }); }
  b.as('part', () => crt(b, 0.46, 'queue', 0, 0.94, -0.08), { at: 3 }); b.as('part', () => crt(b, 0.36, 'cyanface', -0.42, 0.94, -0.12, [0, 0.35, 0], C.cream));
  for (const [x, c] of [[-0.82, C.red], [0.42, C.ink]] as const) { b.as('loose', () => { b.box(0.24, 0.07, 0.2, c, x, 0.975, 0.16, { c: 0.03, f: 'gloss' }); b.cyl(0.07, 0.07, 0.03, C.white, x, 1.018, 0.17, { seg: 14 }); for (let i = 0; i < 8; i++) b.cyl(0.012, 0.012, 0.006, C.ink, x + Math.cos(i * 0.7) * 0.048, 1.035, 0.17 + Math.sin(i * 0.7) * 0.048, { seg: 6, c: 0 }); }); b.as('loose', () => { b.box(0.28, 0.035, 0.05, c, x, 1.05, 0.08, { c: 0.015, f: 'gloss' }); for (const s of [-1, 1]) b.cyl(0.035, 0.035, 0.05, c, x + s * 0.12, 1.035, 0.08, { seg: 9 }); }); }
  b.as('loose', () => b.tube([[0.93, 0.96, 0.16], [1.0, 0.9, 0.36], [0.98, 0.72, 0.44], [0.86, 0.66, 0.45]], 0.012, C.ink, { seg: 12, rad: 5 }));
}, live(group, _v) {
  const p = piece(group, 'cab-angry', 1.3, (b) => { b.box(0.24, 0.07, 0.2, C.amber, 0, 0.035, 0, { c: 0.03, f: 'gloss' }); b.cyl(0.07, 0.07, 0.03, C.white, 0, 0.08, 0.01, { seg: 14 }); b.lamp(F.cyl(0.02, 0.02, 0.02, 8, 0), C.alarm, 6, 0.09, 0.08, -0.07); b.box(0.28, 0.035, 0.05, C.amber, 0.02, 0.14, -0.05, { r: [0, 0.3, 0.2], c: 0.015, f: 'gloss' }); for (const s of [-1, 1]) b.cyl(0.035, 0.035, 0.05, C.amber, 0.02 + s * 0.12, 0.12 + s * 0.025, -0.05 - s * 0.035, { seg: 9 }); }, 0.9);
  return (dt, t) => { tickShared(dt, t); const ring = t % 2.6 < 1.3 ? 1 : 0; p.position.set(0.82 + ring * Math.sin(t * 61) * 0.008, 0.94 + ring * Math.abs(Math.sin(t * 34)) * 0.03, 0.14); p.rotation.z = ring * Math.sin(t * 47) * 0.09; p.rotation.y = -0.2; };
} };

/** Удлинители, воткнутые друг в друга. Держится на честном слове и одном тройнике. */
const pilots: PropSpec = { variants: 2, base: 0.8, make(b, v) {
  const q = v ? -1 : 1, strip = (x: number, y: number, z: number, ry: number, c: string, rz = 0) => b.as(y > 0.2 ? 'loose' : y > 0 ? 'part' : 'frame', () => b.in(x, y, z, [0, ry, rz], () => { b.box(0.62, 0.06, 0.1, c, 0, 0.03, 0, { c: 0.02 }); for (let i = 0; i < 5; i++) { b.cyl(0.036, 0.036, 0.008, C.ink, -0.2 + i * 0.1, 0.062, 0, { seg: 7, c: 0 }); raw(b, 0.034, 0.003, 0.008, C.gold, -0.2 + i * 0.1, 0.0665, 0); } b.lamp(F.box(0.04, 0.016, 0.05, 0), C.alarm, 4, 0.275, 0.064, 0); }));
  strip(-0.3 * q, 0, 0.2, 0.3, C.white); strip(0.36 * q, 0, 0.1, -0.7, C.white); strip(0.0, 0, -0.3, 1.2, C.cream); strip(0.05 * q, 0.11, 0.06, 0.15, C.white, 0.06); strip(-0.2 * q, 0.2, -0.06, -0.5, C.ink, -0.1); strip(0.1 * q, 0.3, 0.0, 0.8, C.cream, 0.1);
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + v, c = Math.cos(a), s = Math.sin(a), R = 0.5 + (i % 3) * 0.12, h = 0.34 - (i % 4) * 0.06; b.as('loose', () => { b.box(0.06, 0.1, 0.07, [C.ink, C.white, C.tan][i % 3]!, c * 0.16, h, s * 0.12, { r: [0, a, 0], c: 0.012 }); b.tube([[c * 0.16, h + 0.05, s * 0.12], [c * 0.3, h + 0.16, s * 0.26], [c * R * 0.86, 0.14, s * R * 0.8], [c * R, 0.022, s * R], [c * R + Math.sin(a * 3) * 0.12, 0.02, s * R + 0.1]], 0.018, CORDS[i % 6]!, { seg: 10, rad: 4 }); }, { at: i % 3 ? 2 : 1 }); }
  b.as('loose', () => { b.box(0.12, 0.12, 0.12, C.white, 0.02, 0.42, 0, { r: [0.2, 0.4, 0.1], c: 0.02 }); tag(b, 'pilot', 0.3, 0.1 * q, 0.52, 0.12, [-0.2, 0.1 * q, 0.06]); b.tube([[0.1 * q, 0.42, 0.08], [0.1 * q, 0.5, 0.11]], 0.008, C.steel, { seg: 3, rad: 4 }); });
}, live(group, v, seed) {
  const s = sparks(0.55), f = smoke(0.7); s.position.set(v ? 0.1 : -0.06, 0.46, 0); f.position.set(0.02, 0.46, 0); group.add(s, f);
  return (dt, t) => { tickShared(dt, t); s.visible = Math.sin(t * 1.7 + seed) > 0.55 && Math.sin(t * 13) > -0.3; };
} };

export const OLD: Record<string, PropSpec> = { monitors, tape, account, cart, ups, admin, phones, pilots };
