/** Обломки операционной системы: окна, папки, дискеты, корзины, песочные часы и мониторы-соглядатаи. */
import * as THREE from 'three';
import type { Builder } from '../../../../world/props/build';
import { bar, piece, raw } from '../../../../world/props/factoryKit';
import * as F from '../../../../world/props/forms';
import { bug, cat, duck, icon, mug, poop, robot, skull } from '../../../../world/props/paint';
import type { PropSpec } from '../../../../world/props/spec';
import { cursor } from '../decor';
import { FAT, HAND, P, block, fill, paper, text, type G } from '../pal';
import { lit } from '../screens';

export const Z90 = [Math.PI / 2, 0, 0] as const, X90 = [0, 0, Math.PI / 2] as const, UP = [-Math.PI / 2, 0, 0] as const;
const gloss = { f: 'gloss' as const }, metal = { f: 'metal' as const };

// ───────────── плакаты 1×1.4 ─────────────
type Art = (g: G, w: number, h: number) => void;
const sheet = (bg: string, head: readonly string[], foot: readonly string[], ink: string, pic: (g: G) => void, hot: string = P.red): Art => (g, w, h) => { fill(g, bg, 0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 9; g.strokeRect(14, 14, w - 28, h - 28); block(g, [...head], 28, 24, w - 56, 104, { color: hot }); icon(g, w / 2, h * 0.54, 88, pic); block(g, [...foot], 28, h - 104, w - 56, 78, { color: ink, font: HAND }); };
const POSTERS: readonly Art[] = [
  sheet('#fff0dc', ['МЫ — СЕМЬЯ'], ['поэтому без зарплаты'], '#7a2a55', cat('#ff8fbe'), '#ff4f96'), sheet('#8fe8cf', ['УЛЫБНИСЬ', 'СОКРАЩЕНИЮ'], ['оно улыбнулось вам'], '#0f5a4a', robot('#fff', '#ff4f96'), '#c0306f'), sheet('#ff8fbe', ['КОФЕ — ЭТО', 'ТОЖЕ ПРЕМИЯ'], ['лимит: понюхать'], '#5a1238', mug('#fff0dc'), '#fff'),
  sheet('#15161e', ['ОТМЕНИТЬ', 'НЕЛЬЗЯ'], ['казнить тоже, но мы пробуем'], '#f3f5fa', skull), sheet('#f3f5fa', ['ТЫ НЕ ЧЕЛОВЕК', 'ТЫ РЕСУРС'], ['возобновляемый'], '#15161e', robot('#ced2dd', '#ff2138', 'sad')), sheet('#15161e', ['БАГОВ НЕТ'], ['есть недовольные'], '#f3f5fa', bug), sheet('#f3f5fa', ['СТРАТЕГИЯ', 'НА 2027'], ['см. выше'], '#15161e', poop),
];
const poster: PropSpec = { variants: POSTERS.length, base: 1, make(b, v) { b.box(1, 1.4, 0.02, P.ink, 0, 0.7, 0.01, { c: 0.004 }); b.pic(0.94, 1.34, paper(`poster${v}`, 400, 560, POSTERS[v]), 0, 0.7, 0.022); } };
const neon: PropSpec = { variants: 3, base: 1, make(b, v) { b.box(3.4, 0.8, 0.07, P.ink, 0, 0.4, 0.035, { c: 0.03 }); b.pic(3.28, 0.72, lit(`neon${v as 0}`), 0, 0.4, 0.072); for (const s of [-1, 1]) b.box(0.08, 0.5, 0.1, P.steel, s * 1.62, 0.4, 0.05, { c: 0.02, ...metal }); } };

// ───────────── железо и окна ─────────────
const bios: PropSpec = { variants: 2, make(b, v) {
  b.box(3.6, 0.3, 0.7, P.ink, 0, 0.15, 0, { c: 0.05 }); b.box(3.4, 3.9, 0.42, P.coal, 0, 2.22, -0.06, { c: 0.08 }); b.pic(2.98, 3.5, lit(v ? 'bios1' : 'bios0'), 0, 2.26, 0.158);
  for (const [x, y, w, h] of [[0, 4.08, 3.3, 0.08], [0, 0.42, 3.3, 0.08], [-1.62, 2.25, 0.08, 3.6], [1.62, 2.25, 0.08, 3.6]] as const) bar(b, w, h, 0.05, P.red, 2.6, x, y, 0.16);
  for (let i = 0; i < 9; i++) raw(b, 2.6, 0.12, 0.05, P.slate, 0, 0.7 + i * 0.36, -0.29); for (const s of [-1, 1]) { b.box(0.22, 4.1, 0.6, P.slate, s * 1.72, 2.1, -0.02, { c: 0.05 }); for (let i = 0; i < 4; i++) b.cyl(0.05, 0.05, 0.03, P.ash, s * 1.72, 0.5 + i * 1.08, 0.29, { r: Z90, seg: 8, ...metal }); } b.tube([[-1.2, 0.3, -0.32], [-0.6, 0.12, -0.35], [0.4, 0.1, -0.34], [1.3, 0.3, -0.32]], 0.06, P.ink, { seg: 12 });
} };
const cursorStat: PropSpec = { variants: 2, make(b, v) { b.box(1.2, 0.34, 1.2, P.coal, 0, 0.17, 0, { c: 0.05 }); b.box(0.9, 0.26, 0.9, P.pale, 0, 0.45, 0, { c: 0.05 }); b.as('frame', () => { bar(b, 1.22, 0.05, 1.22, P.red, 2.4, 0, 0.33, 0); }); cursor(b, v ? 0.1 : 0, 1.72, 0, 1.12, v ? -0.5 : 0.4, v ? 0.24 : -0.12); for (let i = 0; i < 5; i++) b.box(0.16, 0.16, 0.16, i % 2 ? P.ash : P.ink, -0.5 + i * 0.24, 0.62 + (i % 2) * 0.05, 0.34 - (i % 3) * 0.3, { r: [i, i * 2, 0], c: 0.02 }); } };

const FOLDERS = [['Новая папка (47)', 'пусто, как и внутри'], ['Точно_финал_3', 'не последний'], ['Компромат', 'на всех, включая вас'], ['Мемы', 'единственное полезное']] as const;
/** Папка-значок в рост: лист бумаги торчит, корешок с подписью. */
const folder: PropSpec = { variants: 4, make(b, v) {
  const c = [P.pale, P.ash, P.slate, P.white][v], dark = v === 2 ? P.coal : P.steel;
  b.box(1.86, 1.12, 0.12, dark, 0, 0.6, -0.26, { c: 0.05 }); b.box(0.72, 0.2, 0.12, dark, -0.5, 1.22, -0.26, { c: 0.04 }); for (let i = 0; i < 3; i++) b.as(i === 2 ? 'loose' : i ? 'part' : 'frame', () => { b.box(1.6, 1.1, 0.03, P.white, 0.04 * i - 0.04, 0.68 + i * 0.03, -0.14 + i * 0.07, { r: [0, 0, (i - 1) * 0.025], c: 0.01 }); }, i === 1 ? { at: 3 } : {});
  b.as('part', () => { b.box(1.9, 1.02, 0.14, c, 0, 0.53, 0.22, { r: [0.1, 0, 0], c: 0.05 }); b.pic(1.5, 0.6, paper(`folder${v}`, 480, 192, (g, w, h) => { fill(g, v === 2 ? '#15161e' : '#fbfcff', 0, 0, w, h); g.strokeStyle = P.red; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); text(g, FOLDERS[v][0], w / 2, h * 0.38, { size: 58, color: v === 2 ? '#fff' : '#15161e', max: w - 44 }); text(g, FOLDERS[v][1], w / 2, h * 0.75, { size: 36, color: P.red, font: HAND, max: w - 44 }); }), 0, 0.56, 0.297, { r: [0.1, 0, 0] }); });
} };
/** Трёхдюймовая дискета: последняя резервная копия человечества. */
const diskette: PropSpec = { variants: 2, make(b, v) {
  b.in(0, 1.14, 0, [-0.12, 0, 0], () => { b.box(2.16, 2.2, 0.2, v ? P.blood : P.coal, 0, 0, 0, { c: 0.06 }); b.as('loose', () => { b.box(1.24, 0.72, 0.24, P.ash, 0.04, 0.72, 0, { c: 0.03, ...metal }); b.box(0.3, 0.52, 0.26, P.ink, 0.3, 0.72, 0, { c: 0.02 }); }); b.as('part', () => { b.cyl(0.92, 0.92, 0.03, '#5a3a2c', 0, 0, 0, { r: Z90, seg: 28, c: 0, ...gloss }); b.cyl(0.24, 0.24, 0.12, P.ash, 0, 0, 0, { r: Z90, seg: 16, ...metal }); }, { at: 3 }); b.pic(1.7, 1.12, paper(`disk${v}`, 512, 336, (g, w, h) => { fill(g, '#fbfcff', 0, 0, w, h); fill(g, P.red, 0, 0, w, 62); text(g, v ? 'ЗАРПЛАТА 2019' : 'РЕЗЕРВНАЯ КОПИЯ', w / 2, 34, { size: 44, color: '#fff', max: w - 40 }); for (let i = 0; i < 4; i++) fill(g, '#ced2dd', 30, 122 + i * 52, w - 60, 4); text(g, v ? 'никогда не вскрывали' : 'человечество, 1 шт.', 40, 102, { size: 40, color: '#15161e', font: HAND, align: 'left', max: w - 70 }); text(g, v ? 'и не надо' : '1,44 МБ, влезло с запасом', 40, 206, { size: 36, color: '#15161e', font: HAND, align: 'left', max: w - 70 }); }), 0, -0.46, 0.103); for (const s of [-1, 1]) b.box(0.12, 0.12, 0.23, P.ink, s * 0.94, -0.96, 0, { c: 0.01 }); }); b.box(1.7, 0.12, 0.5, P.slate, 0, 0.06, 0, { c: 0.03 });
} };
const bin: PropSpec = { variants: 3, make(b, v) {
  b.add(F.turn([[0, 0], [0.5, 0], [0.54, 0.06], [0.68, 1.42], [0.74, 1.5], [0.7, 1.56], [0.62, 1.44], [0.48, 0.14], [0, 0.12]], 22), P.ash, 0, 0, 0, metal); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; b.box(0.05, 1.34, 0.03, P.steel, Math.sin(a) * 0.605, 0.76, Math.cos(a) * 0.605, { r: [0.09 * Math.cos(a), a, -0.09 * Math.sin(a)], c: 0.01 }); }
  for (let i = 0; i < 13; i++) { const a = i * 2.4, q = 0.1 + (i % 4) * 0.13; b.puff(0.42, 0.34, 0.4, i % 5 === 2 ? P.red : i % 2 ? P.white : P.pale, Math.sin(a) * q, 1.46 + (i % 3) * 0.12, Math.cos(a) * q, { p: 2.7, seg: 2, r: [i, a, 0] }); } b.box(0.4, 0.02, 0.52, P.white, 0.6, 0.02, 0.44, { r: [0, 0.5, 0], c: 0 });
  b.pic(0.86, 0.36, paper(`bin${v}`, 384, 160, (g, w, h) => { fill(g, '#15161e', 0, 0, w, h); block(g, [['СОВЕСТЬ', 'и другие вещдоки'], ['ОТДЕЛ КАДРОВ', '(3 чел.)'], ['ПРОТОКОЛЫ', 'совещаний']][v], 16, 12, w - 32, h - 24, { color: '#fff' }); }), 0, 0.82, 0.66, { r: [-0.09, 0, 0] });
} };
/** Песочные часы: «подождите». Струйка и горка живые. */
const hourglass: PropSpec = { variants: 2, make(b, v) {
  for (const y of [0.1, 2.56]) b.as(y > 1 ? 'part' : 'frame', () => { b.cyl(0.72, 0.72, 0.2, P.coal, 0, y, 0, { seg: 22, c: 0.05 }); bar(b, 0.4, 0.05, 0.02, P.red, 2.6, 0, y, 0.725); }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785; b.add(F.turn([[0.05, 0], [0.08, 0.2], [0.05, 0.5], [0.09, 1.12], [0.05, 1.8], [0.08, 2.1], [0.05, 2.3]], 8), v ? P.blood : P.ash, Math.sin(a) * 0.6, 0.2, Math.cos(a) * 0.6, metal); }
  // Стекло лопается первым, и верхний песок падает вместе с ним: держаться ему больше не за что.
  b.as('loose', () => { b.raw(F.turn([[0.46, 0.2], [0.5, 0.5], [0.42, 0.9], [0.09, 1.3], [0.09, 1.38], [0.42, 1.78], [0.5, 2.14], [0.46, 2.44]], 22), GLASS, 0, 0, 0); }); b.as('part', () => { b.add(F.turn([[0, 0.2], [0.43, 0.2], [0.44, 0.42], [0.2, 0.62], [0, 0.78]], 18), P.red, 0, 0, 0, gloss); }); b.as('loose', () => { b.add(F.turn([[0, 1.44], [0.1, 1.42], [0.34, 1.78], [0.38, 1.94], [0, 1.88]], 18), P.red, 0, 0, 0, gloss); });
}, live(g) { const s = piece(g, 'coreSand', 1, (b) => bar(b, 0.035, 0.74, 0.035, P.red, 1.6, 0, 0, 0), 1); s.position.y = 1.06; return (_dt, t) => { s.scale.x = s.scale.z = 0.8 + 0.35 * Math.sin(t * 23); }; } };
const GLASS = new THREE.MeshStandardMaterial({ color: '#dfe8ff', transparent: true, opacity: 0.2, roughness: 0.04, metalness: 0.1, depthWrite: false });

/** Каскад зависших окон: за ним удобно сидеть. */
const errors: PropSpec = { variants: 3, make(b, v) {
  for (let i = 4; i >= 0; i--) { const x = -0.3 + i * 0.15, y = 0.92 + i * 0.13, z = 0.24 - i * 0.13; b.as(i ? 'part' : 'loose', () => { b.box(1.9, 1.2, 0.08, i ? (i % 2 ? P.slate : P.ash) : P.coal, x, y, z, { c: 0.02 }); if (i < 3) b.pic(1.84, 1.14, lit(`err${(v * 2 + i) % 6 as 0}`), x, y, z + 0.042); else b.box(1.8, 0.16, 0.02, i % 2 ? P.ink : P.red, x, y + 0.48, z + 0.045, { c: 0 }); }, i > 2 ? { at: 3 } : {}); }
  b.as('frame', () => { b.box(2.2, 0.2, 0.8, P.ink, 0, 0.1, 0, { c: 0.04 }); for (const s of [-1, 1]) b.box(0.14, 0.94, 0.4, P.steel, s * 0.86, 0.58, -0.1, { c: 0.03 }); });
} };
const CAPS = ['ANY', '₽', 'ФИЧА', 'F1', 'АААА', '404'] as const;
/** Колпачок клавиши вместо ящика. */
export function keycap(b: Builder, w: number, h: number, label: string, c: string, ink: string, hot = false): void {
  b.add(F.form(`coreCap${w},${h}`, () => { const g = F.plate(w, h, w, w * 0.12, 5, Math.min(0.06, h * 0.12)).clone(), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const k = (p.getY(i) + h / 2) / h, s = 1 - 0.14 * k; p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); } return g; }), c, 0, h / 2, 0, { f: 'plastic' });
  b.box(w * 0.72, 0.012, w * 0.72, c === P.coal ? P.slate : P.white, 0, h - 0.002, 0, { c: 0.004 }); if (label.trim()) b.pic(w * 0.66, w * 0.66, capArt(label, ink, c), 0, h + 0.006, 0, { r: UP }); if (hot) for (const s of [-1, 1]) { bar(b, w * 0.9, 0.05, 0.03, P.red, 3, 0, 0.05, s * w * 0.495); bar(b, 0.03, 0.05, w * 0.9, P.red, 3, s * w * 0.495, 0.05, 0); }
}
const capArt = (label: string, ink: string, c: string) => paper(`cap-${label}-${ink}`, 128, 128, (g, w, h) => { fill(g, c === P.coal ? '#2b2e3b' : '#f3f5fa', 0, 0, w, h); text(g, label, w / 2, h * 0.54, { size: label.length > 2 ? 46 : 84, color: ink, font: FAT, max: w - 16 }); });
/** Внутри клавиши-ящика — её же переключатель с пружиной: виден, когда корпус расколют. */
const capcube: PropSpec = { variants: 6, make(b, v) { b.as('part', () => { b.box(0.5, 0.26, 0.5, P.ink, 0, 0.2, 0, { c: 0.03 }); for (const r of [0, Math.PI / 2]) b.box(0.34, 0.34, 0.1, P.red, 0, 0.5, 0, { r: [0, r, 0], c: 0.01 }); for (let i = 0; i < 4; i++) b.add(F.form('coreSpring', () => new THREE.TorusGeometry(0.22, 0.022, 5, 16).rotateX(Math.PI / 2)), P.ash, 0, 0.36 + i * 0.08, 0, metal); }, { at: 3 }); keycap(b, 1.24, 0.92, CAPS[v], v % 3 === 1 ? P.coal : P.pale, v % 3 === 1 ? '#ffffff' : v % 3 === 2 ? P.red : '#15161e', v % 3 === 1); for (const [r, s] of [[0, 1], [Math.PI, 1], [Math.PI / 2, 1], [-Math.PI / 2, 1]] as const) b.in(0, 0.42, 0, [0, r, 0], () => b.pic(0.6 * s, 0.4, paper(`capside${v}`, 192, 128, (g, w, h) => { fill(g, v % 3 === 1 ? '#191b24' : '#ced2dd', 0, 0, w, h); icon(g, w / 2, h / 2, 52, [duck, skull, bug, mug('#ff2138'), cat('#f3f5fa', 'hang'), robot('#f3f5fa', '#ff2138')][v]); }), 0, 0, 0.585, { r: [-0.09, 0, 0] })); } };

/** Монитор на шее: глаз директора следит за всеми, кто подошёл. */
const spy: PropSpec = { variants: 3, make(b, v) {
  b.cyl(0.42, 0.48, 0.12, P.ink, 0, 0.06, 0, { seg: 18, c: 0.03 }); b.tube([[0, 0.1, 0], [v === 1 ? 0.12 : -0.1, 0.8, -0.05], [v === 2 ? -0.12 : 0.1, 1.5, -0.08], [0, 2.1, -0.06]], 0.07, P.slate, { seg: 14, rad: 8 }); for (let i = 0; i < 6; i++) b.add(F.form('coreRing', () => new THREE.TorusGeometry(0.09, 0.02, 5, 12)), P.ash, (i % 2 ? 0.06 : -0.03), 0.4 + i * 0.28, -0.05, { r: Z90, ...metal });
  b.box(1.16, 0.86, 0.3, P.coal, 0, 2.24, 0, { c: 0.07 }); b.pic(1.0, 0.72, lit('spy0'), 0, 2.24, 0.153); b.box(0.7, 0.5, 0.24, P.ink, 0, 2.24, -0.22, { c: 0.08 }); b.lamp(F.box(0.08, 0.05, 0.02, 0), P.red, 4, 0.48, 1.86, 0.15); b.cyl(0.02, 0.02, 0.3, P.steel, -0.4, 2.78 - 0.14, 0, { seg: 6 });
}, live(g, _v, seed) {
  const eye = piece(g, 'coreEye', 1, (b) => { b.puff(0.62, 0.46, 0.06, P.white, 0, 0, 0, { p: 2.2, seg: 4, f: 'gloss' }); }, 1), pupil = piece(g, 'corePupil', 1, (b) => { b.lamp(F.puff(0.24, 0.24, 0.07, 2.1, 3), P.red, 2.4, 0, 0, 0); b.puff(0.1, 0.12, 0.09, P.ink, 0, 0, 0.01, { p: 2.1, seg: 2 }); }, 1);
  eye.position.set(0, 2.3, 0.165); pupil.position.set(0, 2.3, 0.2);
  return (_dt, t) => { const k = t * 0.45 + seed * 1.7, a = Math.sin(k) + 0.35 * Math.sin(k * 3.7), blink = (t + seed) % 4.1 < 0.13 ? 0.08 : 1; eye.scale.y = blink; pupil.visible = blink === 1; pupil.position.x = Math.max(-0.17, Math.min(0.17, a * 0.17)); pupil.position.y = 2.3 + 0.05 * Math.sin(k * 2.3); };
} };
/** Кольцо загрузки: крутится и никогда не докручивается. */
const spinner: PropSpec = { variants: 1, base: 1, make(b) { b.add(F.form('coreHub', () => new THREE.TorusGeometry(0.56, 0.02, 5, 40)), P.steel, 0, 0.9, 0, metal); }, live(g) { const s = piece(g, 'coreSpin', 1, (b) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; b.lamp(F.puff(0.2, 0.2, 0.14, 2.2, 2), i < 4 ? P.red : '#ffffff', 0.4 + (i / 12) * 2.6, Math.sin(a) * 0.72, Math.cos(a) * 0.72, 0); } }, 1); s.position.y = 0.9; return (_dt, t) => { s.rotation.z = -Math.floor(t * 12) * (Math.PI / 6); }; } };

/** Рамка окна с воспоминанием: заголовок сверху, стены-стойки, ползунок прокрутки сбоку. */
const FRAME = ['#ff5f9e', '#0fb0c4', '#8a3ff0', '#c23a44', '#f2b84b'];
const frame: PropSpec = { variants: 5, make(b, v) {
  const c = FRAME[v];
  for (const s of [-1, 1]) { b.box(0.5, 4.2, 0.42, P.white, s * 2.55, 2.1, 0, { c: 0.05 }); b.box(0.12, 4.1, 0.46, c, s * 2.33, 2.05, 0, { c: 0.02 }); b.box(0.66, 0.34, 0.5, P.ink, s * 2.5, 0.17, 0, { c: 0.04 }); }
  b.box(5.6, 0.86, 0.42, P.ink, 0, 4.56, 0, { c: 0.05 }); b.box(5.6, 0.1, 0.46, c, 0, 4.1, 0, { c: 0.02 });
  for (const [z, r] of [[0.215, 0], [-0.215, Math.PI]] as const) { b.pic(5.3, 0.62, lit(`mem${v as 0}`), 0, 4.58, z, { r: [0, r, 0] }); }
  // Полоса прокрутки и осыпающиеся пиксели.
  b.box(0.16, 2.6, 0.05, P.ash, 2.6, 2.2, 0.22, { c: 0.02 }); b.box(0.2, 0.7, 0.07, P.red, 2.6, 2.7, 0.225, { c: 0.03 }); for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1, q = 0.1 + (i % 4) * 0.05; b.box(q, q, q, i % 3 ? c : P.white, s * (2.5 + ((i * 7) % 5) * 0.05), 4.98 - q / 2 - (i > 9 ? 0.02 : 0), -0.15 + (i % 5) * 0.08, { c: 0.01 }); }
} };
export const OS_SPECS = { bios, cursorStat, folder, diskette, bin, hourglass, errors, capcube, spy, poster, neon, spinner, frame } satisfies Record<string, PropSpec>;
