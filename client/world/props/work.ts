/** Рабочие места: столы, кресла, мониторы, мелочь на столах, перегородки. */
import type { Builder } from './build';
import { STICKERS, label, type LabelName } from './labels';
import { monitorScreen } from './screens';
import type { PropSpec } from './spec';

const FLAT = [-Math.PI / 2, 0, 0] as const;
export const DARK = '#2b2d3d', GREY = '#6b7288', CHROME = '#c9d2e0', GOLD = '#ffc93c', WHITE = '#f6f4ee', INK = '#1b1a2b';

/** Крестовина на колёсиках и газлифт до высоты top. */
function starBase(b: Builder, r: number, top: number, color: string) {
  b.as('frame', () => { for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    b.in(0, 0, 0, [0, a, 0], () => {
      b.box(0.05, 0.035, r - 0.03, color, 0, 0.085, (r - 0.03) / 2 + 0.01, { r: [0.06, 0, 0], c: 0.012 });
      b.cyl(0.032, 0.032, 0.036, INK, 0, 0.033, r - 0.035, { r: [0, 0, Math.PI / 2], seg: 8, c: 0.008 });
    });
  }
  b.cyl(0.045, 0.055, 0.07, color, 0, 0.1, 0, { seg: 10 });
  b.cyl(0.024, 0.024, top - 0.12, CHROME, 0, 0.12 + (top - 0.12) / 2, 0, { seg: 8, f: 'metal', c: 0.002 }); });
}

const DESK = [['#e0a467', '#4a4f69'], [WHITE, '#ff6b35'], ['#4b3f6b', '#22d3ee'], ['#d98d5f', '#10a37f']] as const;
const desk: PropSpec = { variants: 4, make(b, v) {
  const [top, acc] = DESK[v]!;
  b.plate(1.6, 0.045, 0.8, 0.07, top, 0, 0.7275, 0, { c: 0.012 });
  b.box(1.42, 0.05, 0.6, DARK, 0, 0.685, 0, { c: 0.01 });
  // Передняя ножка подламывается первой, задняя держит столешницу до конца.
  for (const z of [-0.32, 0.32]) b.as(z > 0 ? 'part' : 'frame', () => b.box(0.055, 0.66, 0.055, WHITE, -0.72, 0.33, z, { r: [z > 0 ? -0.05 : 0.05, 0, 0] }));
  b.box(0.05, 0.05, 0.62, WHITE, -0.72, 0.06, 0);
  b.as('part', () => b.box(1.4, 0.36, 0.025, acc, 0, 0.5, -0.33, { c: 0.01 }));
  b.box(0.42, 0.62, 0.62, WHITE, 0.53, 0.34, 0, { c: 0.025 });
  for (let i = 0; i < 3; i++) {
    b.box(0.37, 0.17, 0.03, i === 1 ? acc : '#e4e2ec', 0.53, 0.14 + i * 0.195, 0.31, { c: 0.012 });
    b.box(0.15, 0.022, 0.03, DARK, 0.53, 0.185 + i * 0.195, 0.332, { c: 0.008 });
  }
  b.cyl(0.035, 0.035, 0.006, DARK, -0.45, 0.7495, -0.3, { seg: 10, c: 0.002 });
} };

const bossDesk: PropSpec = { variants: 2, make(b, v) {
  const [wood, deep, pad] = [['#8a4a2b', '#6b3520', '#1f5a46'], ['#3b3357', '#2a2445', '#b3263c']][v]!;
  b.plate(2.6, 0.075, 1.1, 0.16, wood!, 0, 0.752, 0, { c: 0.022, seg: 5 });
  b.plate(2.48, 0.03, 0.98, 0.13, GOLD, 0, 0.7, 0, { f: 'metal', c: 0.01 });
  b.plate(1.05, 0.01, 0.5, 0.04, pad!, 0, 0.793, 0.18, { f: 'soft', c: 0.004 });
  for (const s of [-1, 1]) {
    b.box(0.64, 0.6, 0.88, deep!, s * 0.86, 0.39, 0, { c: 0.03 });
    b.box(0.7, 0.08, 0.94, wood!, s * 0.86, 0.09, 0, { c: 0.025 });
    for (let i = 0; i < 2; i++) { b.box(0.54, 0.24, 0.03, wood!, s * 0.86, 0.265 + i * 0.27, 0.44, { c: 0.014 }); b.puff(0.05, 0.05, 0.05, GOLD, s * 0.86, 0.265 + i * 0.27, 0.47, { p: 2, seg: 2, f: 'metal' }); }
    b.box(0.5, 0.46, 0.03, wood!, s * 0.86, 0.4, -0.44, { c: 0.014 });
    b.box(0.03, 0.46, 0.7, wood!, s * 1.18, 0.4, 0, { c: 0.012 });
    for (const z of [-0.36, 0.36]) b.puff(0.12, 0.08, 0.12, GOLD, s * 1.05, 0.04, z, { p: 2, seg: 2, f: 'metal' });
  }
  b.box(1.14, 0.56, 0.05, wood!, 0, 0.4, -0.36, { c: 0.02 });
  b.pic(0.98, 0.222, label('boss'), 0, 0.42, -0.386, { r: [0, Math.PI, 0] });
  b.pic(0.6, 0.136, label('boss'), 0, 0.42, -0.334);
} };

const CHAIR = ['#ff6b35', '#22b8d6', '#7b3ff2', '#5cc93f'];
const chair: PropSpec = { variants: 4, make(b, v) {
  const c = CHAIR[v]!;
  starBase(b, 0.29, 0.4, DARK);
  b.as('frame', () => b.box(0.3, 0.05, 0.3, DARK, 0, 0.4, 0));
  b.as('part', () => b.puff(0.5, 0.13, 0.48, c, 0, 0.46, 0.02, { f: 'soft', p: 5 }), { at: 3 });
  b.tube([[0, 0.38, -0.05], [0, 0.39, -0.22], [0, 0.55, -0.27], [0, 0.85, -0.255]], 0.022, DARK, { seg: 7, rad: 6 });
  b.as('part', () => b.in(0, 0.82, -0.2, [-0.1, 0, 0], () => { b.puff(0.47, 0.52, 0.1, c, 0, 0, 0, { f: 'soft', p: 5 }); b.puff(0.4, 0.16, 0.05, '#ffffff', 0, -0.09, 0.034, { f: 'soft', p: 5, seg: 2 }); }));
  for (const s of [-1, 1]) b.as('loose', () => { b.tube([[s * 0.17, 0.42, 0], [s * 0.265, 0.43, 0], [s * 0.272, 0.55, 0], [s * 0.265, 0.65, 0.01]], 0.015, DARK, { seg: 6, rad: 5 }); b.box(0.055, 0.035, 0.25, DARK, s * 0.265, 0.66, 0.02, { c: 0.015 }); });
} };

const GAMER = [['#ff3b47', '#22d3ee'], ['#ff4fa3', '#7cff5b'], ['#3d7bff', '#ffd23f'], ['#7cff5b', '#7b3ff2']] as const;
const gamerChair: PropSpec = { variants: 4, make(b, v) {
  const [c, d] = GAMER[v]!;
  starBase(b, 0.34, 0.42, INK);
  b.as('frame', () => b.box(0.34, 0.03, 0.4, INK, 0, 0.405, 0.03));
  b.as('part', () => { b.puff(0.44, 0.13, 0.52, DARK, 0, 0.47, 0.03, { f: 'soft', p: 6 }); b.box(0.16, 0.02, 0.44, c, 0, 0.532, 0.03, { f: 'soft' }); }, { at: 3 });
  for (const s of [-1, 1]) {
    b.as('part', () => b.puff(0.13, 0.17, 0.5, c, s * 0.225, 0.5, 0.03, { f: 'soft', p: 4, seg: 2 }));
    b.as('loose', () => { b.box(0.045, 0.2, 0.05, INK, s * 0.3, 0.56, -0.02); b.box(0.085, 0.04, 0.27, INK, s * 0.3, 0.68, 0.03, { c: 0.016 }); });
  }
  b.as('part', () => b.in(0, 0.52, -0.185, [-0.13, 0, 0], () => {
    b.puff(0.44, 0.82, 0.13, DARK, 0, 0.41, 0, { f: 'soft', p: 6 });
    b.box(0.09, 0.6, 0.02, c, -0.09, 0.36, 0.062, { f: 'soft' }); b.box(0.09, 0.6, 0.02, c, 0.09, 0.36, 0.062, { f: 'soft' });
    for (const s of [-1, 1]) { b.puff(0.12, 0.4, 0.19, c, s * 0.22, 0.25, 0.03, { f: 'soft', p: 4, seg: 2, r: [0, s * -0.3, 0] }); b.puff(0.11, 0.24, 0.16, c, s * 0.21, 0.63, 0.02, { f: 'soft', p: 4, seg: 2, r: [0, s * -0.3, s * 0.12] }); }
    b.as('loose', () => { b.puff(0.27, 0.15, 0.09, d, 0, 0.67, 0.085, { f: 'soft', p: 4, seg: 2 }); b.pic(0.09, 0.09, label(STICKERS[v]!), 0, 0.67, 0.132); });
    b.as('loose', () => b.puff(0.32, 0.17, 0.09, d, 0, 0.14, 0.085, { f: 'soft', p: 4, seg: 2 }));
  }));
} };

const BEZEL = ['#23243a', '#f3f1ea', '#23243a', '#ff8fbf'];
function screenBody(b: Builder, w: number, h: number, v: number, bezel: string) {
  b.box(w, h, 0.032, bezel, 0, 0, 0, { c: 0.012 });
  b.box(w * 0.55, h * 0.55, 0.03, bezel, 0, -0.01, -0.026, { c: 0.014 });
  b.pic(w - 0.03, h - 0.05, monitorScreen(v), 0, 0.009, 0.0168);
  b.box(0.05, 0.008, 0.006, '#7cff5b', w / 2 - 0.05, -h / 2 + 0.009, 0.015, { c: 0 });
}
const NOTES: LabelName[] = ['noteYellow', 'notePink', 'noteBlue', 'noteGreen', 'noteFlow'];
const monitor: PropSpec = { variants: 13, base: 0.8, shared: true, make(b, v) {
  const z = BEZEL[v % 4]!;
  b.plate(0.3, 0.018, 0.2, 0.05, z, 0, 0.009, 0); b.box(0.07, 0.24, 0.025, z, 0, 0.13, -0.045, { r: [0.08, 0, 0], c: 0.01 });
  b.in(0, 0.34, 0.01, [-0.05, 0, 0], () => screenBody(b, 0.7, 0.415, v, z));
  if (v % 2 === 0) b.pic(0.085, 0.085, label(NOTES[(v / 2) % NOTES.length]!), 0.24 - (v % 3) * 0.24, 0.098, 0.042, { r: [0.1, 0, 0.09 - (v % 3) * 0.08] });
} };
const monitorDual: PropSpec = { variants: 7, base: 0.8, shared: true, make(b, v) {
  b.as('frame', () => { b.plate(0.26, 0.02, 0.2, 0.05, DARK, 0, 0.01, -0.03); b.cyl(0.02, 0.02, 0.4, CHROME, 0, 0.2, -0.1, { f: 'metal', seg: 8 }); b.box(0.75, 0.03, 0.025, DARK, 0, 0.36, -0.105, { c: 0.008 }); });
  for (const s of [-1, 1]) b.in(s * 0.325, 0.375, -0.02, [0, -s * 0.22, s * 0.015], () => screenBody(b, 0.635, 0.42, s < 0 ? v : v + 6, '#23243a'));
  b.pic(0.085, 0.085, label(NOTES[v % NOTES.length]!), 0.02, 0.2, 0.0, { r: [0, 0, -0.1] });
  b.box(0.085, 0.09, 0.004, DARK, 0.02, 0.2, -0.004, { c: 0, r: [0, 0, -0.1] });
} };

const LID = ['#c3cad8', '#2b2d3d', '#ff8fbf', '#ffd23f'];
const laptopOpen: PropSpec = { variants: 13, base: 0.85, shared: true, make(b, v) {
  const c = LID[v % 4]!;
  b.plate(0.38, 0.018, 0.22, 0.018, c, 0, 0.009, 0.04, { c: 0.005 });
  b.pic(0.352, 0.2, label('laptopKeys'), 0, 0.0186, 0.042, { r: FLAT });
  b.as('part', () => b.in(0, 0.018, -0.068, [-0.27, 0, 0], () => {
    b.plate(0.38, 0.012, 0.245, 0.016, c, 0, 0.125, 0, { r: [Math.PI / 2, 0, 0], c: 0.004 });
    b.pic(0.356, 0.215, monitorScreen(v), 0, 0.128, 0.0066);
    b.pic(0.07, 0.07, label(STICKERS[v % STICKERS.length]!), 0.07, 0.13, -0.0066, { r: [0, Math.PI, 0.2] }); b.pic(0.055, 0.055, label(STICKERS[(v + 2) % STICKERS.length]!), -0.09, 0.18, -0.0066, { r: [0, Math.PI, -0.3] });
  }));
} };

function mug(b: Builder, x: number, z: number, c: string, turn = 0) {
  b.in(x, 0, z, [0, turn, 0], () => {
    b.cyl(0.04, 0.036, 0.095, c, 0, 0.0475, 0, { seg: 10, f: 'gloss', c: 0.006 }); b.cyl(0.033, 0.033, 0.004, '#4a2a18', 0, 0.0955, 0, { seg: 10, c: 0.001, f: 'gloss' });
    b.tube([[0.036, 0.075, 0], [0.066, 0.07, 0], [0.066, 0.03, 0], [0.036, 0.025, 0]], 0.007, c, { seg: 6, rad: 5, f: 'gloss' });
  });
}
const can = (b: Builder, x: number, z: number, c: string, c2: string, o: { r?: readonly [number, number, number]; y?: number } = {}) => b.in(x, o.y ?? 0, z, o.r ?? [0, 0, 0], () => {
  b.cyl(0.03, 0.03, 0.13, c, 0, 0.07, 0, { seg: 10, f: 'metal', c: 0.01 }); b.cyl(0.031, 0.031, 0.04, c2, 0, 0.07, 0, { seg: 10, c: 0.001 }); b.cyl(0.022, 0.022, 0.004, CHROME, 0, 0.136, 0, { seg: 8, f: 'metal', c: 0.001 });
});
const deskClutter: PropSpec = { variants: 4, base: 0.85, make(b, v) {
  const board = [DARK, '#ff4fa3', WHITE, '#7b3ff2'][v]!, thing = (fn: () => void) => b.as('part', fn);
  // Клавиатура раскалывается, остальное разлетается целыми вещами.
  b.as('frame', () => { b.plate(0.43, 0.022, 0.15, 0.015, board, -0.08, 0.011, 0.1, { c: 0.006 }); b.pic(0.405, 0.132, label('keyboard'), -0.08, 0.0226, 0.1, { r: FLAT }); });
  b.plate(0.17, 0.004, 0.17, 0.02, '#4b3f6b', 0.24, 0.002, 0.09, { f: 'soft', c: 0.001 }); thing(() => b.puff(0.055, 0.036, 0.09, v === 1 ? '#7cff5b' : WHITE, 0.24, 0.02, 0.09, { p: 2.6, seg: 2 }));
  if (v === 0) {
    thing(() => mug(b, 0.27, -0.09, '#ff6b35', 0.5)); thing(() => can(b, -0.28, -0.1, '#7cff5b', INK)); thing(() => can(b, -0.2, -0.13, '#22d3ee', '#ff4fa3'));
    b.cyl(0.04, 0.04, 0.1, '#7b3ff2', 0.05, 0.05, -0.12, { seg: 10 }); (['#ffd23f', '#ff3b47', '#22d3ee'] as const).forEach((c, i) => b.cyl(0.005, 0.005, 0.15, c, 0.035 + i * 0.015, 0.13, -0.12, { seg: 5, c: 0.001, r: [0.1 * (i - 1), 0, 0.12 * (1 - i)] }));
    b.pic(0.08, 0.08, label('noteYellow'), -0.1, 0.002, -0.07, { r: [-Math.PI / 2, 0, 0.3] });
  } else if (v === 1) {
    // Дошик с вилкой
    thing(() => { b.cyl(0.075, 0.055, 0.1, '#ff6b35', -0.24, 0.05, -0.09, { seg: 12 }); b.cyl(0.077, 0.077, 0.012, WHITE, -0.24, 0.1, -0.09, { seg: 12, c: 0.003 }); b.puff(0.12, 0.03, 0.12, '#ffd97a', -0.24, 0.107, -0.09, { p: 3, seg: 2, f: 'soft' }); b.box(0.016, 0.18, 0.006, WHITE, -0.2, 0.16, -0.09, { r: [0.2, 0.4, -0.5], c: 0 }); b.pic(0.06, 0.078, label('snackDoshik'), -0.24, 0.055, -0.021, { r: [-0.2, 0, 0] }); });
    thing(() => mug(b, 0.02, -0.11, '#22b8d6', 2.4)); thing(() => { b.box(0.075, 0.009, 0.15, INK, 0.2, 0.005, -0.1, { r: [0, 0.3, 0], c: 0.003 }); b.pic(0.05, 0.05, label('stickerRobot'), 0.2, 0.0102, -0.1, { r: [-Math.PI / 2, 0, 0.3] }); });
  } else if (v === 2) {
    thing(() => can(b, -0.3, -0.12, '#ff3b47', '#ffd23f')); thing(() => can(b, -0.23, -0.14, '#ff3b47', '#ffd23f')); thing(() => can(b, -0.17, -0.13, '#ff3b47', '#ffd23f', { r: [0, 0, Math.PI / 2], y: 0.03 + 0.13 })); thing(() => can(b, -0.16, -0.12, '#ff3b47', '#ffd23f'));
    b.plate(0.2, 0.012, 0.15, 0.03, '#b98a55', 0.14, 0.006, -0.11); thing(() => { b.puff(0.15, 0.05, 0.07, '#e8b26a', 0.14, 0.035, -0.11, { p: 2.6, seg: 3, r: [0, 0.3, 0] }); b.puff(0.06, 0.055, 0.075, '#7cd84e', 0.19, 0.037, -0.125, { p: 2.6, seg: 2, r: [0, 0.3, 0] }); });
  } else {
    // Мини-кактус и блокнот
    thing(() => { b.cyl(0.045, 0.034, 0.07, '#d97757', -0.27, 0.035, -0.1, { seg: 10 }); b.puff(0.07, 0.12, 0.07, '#3fae57', -0.27, 0.12, -0.1, { p: 2.4, seg: 2 }); b.puff(0.03, 0.05, 0.03, '#3fae57', -0.225, 0.14, -0.1, { p: 2, seg: 1 }); b.puff(0.028, 0.02, 0.028, '#ff4fa3', -0.27, 0.185, -0.1, { p: 2, seg: 1 }); });
    thing(() => { b.box(0.17, 0.014, 0.12, '#ffd23f', -0.04, 0.007, -0.11, { r: [0, 0.15, 0], c: 0.004 }); b.pic(0.14, 0.1, label('paper'), -0.04, 0.0145, -0.11, { r: [-Math.PI / 2, 0, 0.15] }); }); thing(() => mug(b, 0.24, -0.1, '#ffd23f', -0.6));
  }
} };

const paperStack: PropSpec = { variants: 3, base: 0.8, make(b, v) {
  const n = [8, 5, 7][v]!, h = [0.021, 0.017, 0.019][v]!;
  for (let i = 0; i < n; i++) b.box(0.27, h * 0.86, 0.19, i % 3 === 2 ? ['#ffd23f', '#ff8fbf', '#9be4ff'][v]! : WHITE, ((i * 7) % 5 - 2) * 0.006, h * (i + 0.5), ((i * 3) % 5 - 2) * 0.005, { r: [0, ((i * 5) % 7 - 3) * 0.035, 0], c: 0.003 });
  b.pic(0.25, 0.18, label(v === 1 ? 'resume' : 'paper'), 0, h * n + 0.0015, 0, { r: [-Math.PI / 2, 0, 0.05] });
} };

const rubberDuck: PropSpec = { variants: 4, base: 0.75, make(b, v) {
  const y = v === 2 ? '#ff8fbf' : '#ffd23f';
  // Уточку не разбить: она отскакивает целой, а каркасом служит кружок под ней.
  b.as('frame', () => b.cyl(0.03, 0.03, 0.004, y, 0, 0.002, 0, { seg: 8, c: 0.001 }));
  b.as('part', () => {
  b.puff(0.128, 0.085, 0.155, y, 0, 0.043, -0.008, { p: 2.5, f: 'gloss' }); b.puff(0.05, 0.04, 0.05, y, 0, 0.076, -0.066, { p: 2, seg: 2, f: 'gloss', r: [0.7, 0, 0] });
  b.puff(0.084, 0.08, 0.082, y, 0, 0.108, 0.026, { p: 2, f: 'gloss' }); b.puff(0.05, 0.016, 0.04, '#ff6b35', 0, 0.1, 0.069, { p: 2.5, seg: 2, f: 'gloss' });
  for (const s of [-1, 1]) { b.puff(0.022, 0.045, 0.085, y, s * 0.064, 0.052, -0.012, { p: 2.4, seg: 2, f: 'gloss', r: [0.2, 0, 0] }); if (v !== 1) b.puff(0.013, 0.018, 0.01, INK, s * 0.02, 0.122, 0.061, { p: 2, seg: 1, f: 'gloss' }); }
  if (v === 1) { for (const s of [-1, 1]) b.box(0.034, 0.02, 0.008, INK, s * 0.02, 0.122, 0.066, { c: 0.004, f: 'gloss' }); b.box(0.085, 0.007, 0.006, INK, 0, 0.131, 0.064, { c: 0 }); }
  if (v === 3) { b.cyl(0.03, 0.034, 0.022, GOLD, 0, 0.15, 0.022, { seg: 8, f: 'metal', c: 0.003 }); for (let i = 0; i < 4; i++) b.cyl(0.001, 0.008, 0.016, GOLD, Math.sin(i * 1.57) * 0.024, 0.162, 0.022 + Math.cos(i * 1.57) * 0.024, { seg: 4, f: 'metal', c: 0.0005 }); }
  if (v === 0) b.cyl(0.02, 0.036, 0.022, '#ff6b35', 0, 0.152, 0.024, { seg: 10, c: 0.006 });
  });
} };

const PART = [['#3aa6b9', '#ff6b35'], ['#7b5fc9', '#ffd23f'], ['#ff8a5c', '#22d3ee']] as const;
const partition: PropSpec = { variants: 3, make(b, v) {
  const [c, a] = PART[v]!;
  for (const s of [-1, 1]) b.as('frame', () => b.box(0.05, 1.35, 0.07, WHITE, s * 0.775, 0.675, 0, { c: 0.012 }));
  b.as('part', () => b.box(1.5, 0.045, 0.07, a, 0, 1.3275, 0, { c: 0.012 }), { at: 3 }); b.as('frame', () => b.box(1.5, 0.04, 0.06, WHITE, 0, 0.11, 0, { c: 0.01 }));
  // Сверху обивка — она рвётся клочьями, снизу пластиковая панель: выпадает целиком.
  b.as('frame', () => b.box(1.5, 0.72, 0.045, c, 0, 0.945, 0, { f: 'soft', c: 0.012 })); b.as('part', () => b.box(1.5, 0.44, 0.04, '#e4e2ec', 0, 0.355, 0, { c: 0.012 }));
  const pins: [LabelName, number, number, number][][] = [[['noteFlow', -0.42, 1.05, 0.08], ['noteFired', 0.36, 0.92, -0.1], ['stickerCat', 0.6, 1.14, 0.1], ['noteBlue', -0.05, 1.12, 0.05], ['resume', 0.02, 0.78, -0.04], ['noteGreen', -0.6, 0.78, -0.1]], [['noteBlue', 0.45, 1.05, 0.06], ['resume', -0.3, 0.98, -0.06], ['stickerPoop', 0.05, 1.1, 0.12], ['noteYellow', 0.2, 0.8, -0.08], ['notePink', -0.62, 0.8, 0.09], ['stickerBug', 0.62, 0.76, -0.1]], [['noteYellow', -0.55, 1.08, -0.08], ['notePink', -0.32, 0.98, 0.1], ['paper', 0.36, 1.0, 0.04], ['noteFlow', 0.02, 1.12, -0.05], ['stickerRobot', -0.1, 0.8, 0.1], ['noteFired', 0.62, 0.76, 0.07]]];
  // Записки слетают первыми, каждая сама по себе.
  for (const side of [1, -1]) for (const [n, x, y, r] of pins[side > 0 ? v : (v + 1) % 3]!) { const wide = n === 'paper' || n === 'resume', w = wide ? 0.3 : 0.2, h = wide ? 0.22 : 0.2; b.as('loose', () => b.pic(w, h, label(n), x, y, side * 0.0235, { r: [0, side > 0 ? 0 : Math.PI, r] })); }
} };

export const WORK = { desk, bossDesk, chair, gamerChair, monitor, monitorDual, laptopOpen, deskClutter, paperStack, rubberDuck, partition };
export { mug as deskMug, can as energyCan };
