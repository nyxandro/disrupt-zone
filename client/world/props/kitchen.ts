/** Кухня: кулер, кофемашина, стойки, холодильник, автомат с едой. */
import * as THREE from 'three';
import { mat } from '../../gfx/kit';
import { dynamic, glass, type Builder } from './build';
import * as F from './forms';
import { SNACKS, display, label } from './labels';
import type { PropSpec } from './spec';
import { CHROME, DARK, INK, WHITE, deskMug } from './work';

const M = new THREE.Matrix4(), S = new THREE.Vector3(), P = new THREE.Vector3(), Q0 = new THREE.Quaternion();
const waterMat = glass('#2fb4f5', 0.62, 0.3), bottleMat = glass('#bfeaff', 0.2, 0.2), bubbleMat = glass('#f2fcff', 0.8, 0.1), steamMat = mat('#ffffff', { opacity: 0.34, rough: 1, emissive: '#ffffff', glow: 0.7 }), paneMat = glass('#cfefff', 0.1, 0.25);

const waterCooler: PropSpec = { variants: 2, make(b, v) {
  const acc = ['#3d7bff', '#ff6b35'][v]!;
  b.box(0.38, 0.9, 0.37, WHITE, 0, 0.47, -0.02, { c: 0.045 }); b.box(0.4, 0.06, 0.39, acc, 0, 0.03, -0.015, { c: 0.02 });
  b.box(0.3, 0.27, 0.05, DARK, 0, 0.73, 0.155, { c: 0.02 }); b.box(0.28, 0.025, 0.09, '#8c94a8', 0, 0.605, 0.163, { c: 0.008 });
  for (const s of [-1, 1]) { const c = s < 0 ? '#3d9bff' : '#ff3b47'; b.box(0.055, 0.04, 0.05, c, s * 0.07, 0.8, 0.183, { c: 0.012, f: 'gloss' }); b.cyl(0.012, 0.012, 0.05, CHROME, s * 0.07, 0.765, 0.185, { seg: 6, f: 'metal' }); }
  b.pic(0.26, 0.19, label('tears'), 0, 0.42, 0.167);
  b.cyl(0.125, 0.15, 0.05, acc, 0, 0.94, -0.02, { seg: 16 });
  b.cyl(0.026, 0.026, 0.1, WHITE, 0.07, 0.66, 0.165, { seg: 8, c: 0.003 });
  // Перевёрнутая бутыль: горлышко внизу, рёбра жёсткости, вода не до верха.
  b.raw(F.turn([[0.05, 0.955], [0.07, 0.985], [0.145, 1.03], [0.15, 1.1], [0.139, 1.115], [0.15, 1.13], [0.15, 1.2], [0.139, 1.215], [0.15, 1.23], [0.15, 1.31], [0.12, 1.345], [0, 1.35]], 16), bottleMat, 0, 0, -0.02);
  b.raw(F.turn([[0.045, 0.957], [0.066, 0.988], [0.138, 1.032], [0.138, 1.265], [0, 1.265]], 14), waterMat, 0, 0, -0.02);
}, live(group, _v, seed) {
  const N = 4, m = dynamic(new THREE.InstancedMesh(F.puff(0.05, 0.04, 0.05, 2, 2), bubbleMat, N)); m.frustumCulled = false; m.renderOrder = -1; // раньше воды, иначе её глубина скроет пузырь
  group.add(m);
  return (_dt, t) => {
    // Раз в несколько секунд бутыль делает «бульк»: крупный пузырь и свита поменьше.
    const c = (t + seed * 3.1) % 4.6;
    for (let i = 0; i < N; i++) {
      const raw = (c - i * 0.17) / 1.15, on = raw > 0 && raw < 1, k = on ? raw : 0, s = on ? (i ? 0.45 : 1.5) * Math.min(1, k * 6, (1 - k) * 9) : 0;
      P.set(Math.sin(k * 9 + i * 2) * 0.03 + (i - 1.5) * 0.02 * (i ? 1 : 0), 1.0 + k * k * 0.26 * 0.5 + k * 0.13, -0.02 + Math.cos(k * 7 + i) * 0.02);
      m.setMatrixAt(i, M.compose(P, Q0, S.set(s * (1 + Math.sin(t * 22) * 0.12), s, s)));
    }
    m.instanceMatrix.needsUpdate = true;
  };
} };

const coffeeMachine: PropSpec = { variants: 3, base: 0.7, make(b, v) {
  const c = ['#e0263c', '#22b8a6', '#ffb020'][v]!;
  b.box(0.48, 0.05, 0.46, DARK, 0, 0.025, 0, { c: 0.018 }); b.box(0.44, 0.02, 0.24, CHROME, 0, 0.058, 0.1, { f: 'metal', c: 0.004 });
  for (let i = 0; i < 5; i++) b.box(0.4, 0.004, 0.012, DARK, 0, 0.07, 0.03 + i * 0.04, { c: 0 });
  b.box(0.46, 0.4, 0.2, c, 0, 0.25, -0.13, { c: 0.035, f: 'gloss' }); b.box(0.48, 0.17, 0.42, c, 0, 0.395, 0, { c: 0.05, f: 'gloss' });
  b.box(0.49, 0.018, 0.43, CHROME, 0, 0.315, 0, { f: 'metal', c: 0.006 });
  b.pic(0.2, 0.072, display('coffee'), -0.09, 0.405, 0.2115); b.box(0.22, 0.09, 0.01, INK, -0.09, 0.405, 0.206, { c: 0.004 });
  for (let i = 0; i < 3; i++) b.cyl(0.014, 0.014, 0.014, ['#7cff5b', '#ffd23f', '#ff3b47'][i]!, 0.07 + i * 0.045, 0.405, 0.212, { r: [Math.PI / 2, 0, 0], seg: 8, f: 'gloss', c: 0.004 });
  b.cyl(0.05, 0.045, 0.05, CHROME, -0.08, 0.29, 0.11, { f: 'metal', seg: 12 }); b.cyl(0.04, 0.03, 0.03, DARK, -0.08, 0.255, 0.11, { seg: 10 }); b.box(0.03, 0.025, 0.12, INK, -0.08, 0.275, 0.187, { c: 0.01, r: [0.12, 0, 0] });
  b.tube([[0.15, 0.32, 0.12], [0.16, 0.22, 0.16], [0.155, 0.13, 0.17]], 0.007, CHROME, { f: 'metal', seg: 6, rad: 5 });
  b.in(-0.08, 0.07, 0.11, [0, 0, 0], () => deskMug(b, 0, 0, WHITE, 0.6));
  // Кружки греются под поручнем
  for (const x of [-0.15, 0.15]) for (const z of [-0.14, 0.12]) b.cyl(0.006, 0.006, 0.05, CHROME, x * 1.35, 0.505, z, { f: 'metal', seg: 5, c: 0.001 });
  b.box(0.42, 0.01, 0.01, CHROME, 0, 0.53, 0.12, { f: 'metal', c: 0 }); b.box(0.42, 0.01, 0.01, CHROME, 0, 0.53, -0.14, { f: 'metal', c: 0 });
  (['#ffd23f', '#22d3ee', '#ff8fbf'] as const).forEach((k, i) => b.cyl(0.032, 0.038, 0.065, k, -0.12 + i * 0.12, 0.512, -0.02 + (i % 2) * 0.04, { seg: 9, f: 'gloss', c: 0.005 }));
}, live(group, _v, seed) {
  const N = 5, m = dynamic(new THREE.InstancedMesh(F.puff(0.062, 0.062, 0.062, 2, 2), steamMat, N)); m.frustumCulled = false; m.renderOrder = 2; group.add(m);
  return (_dt, t) => {
    for (let i = 0; i < N; i++) {
      const k = (t * 0.42 + i / N + seed * 0.13) % 1, s = (0.35 + k * 1.3) * Math.min(1, k * 5) * (1 - k) * 1.5;
      P.set(-0.08 + Math.sin(k * 7 + i * 1.9) * 0.022 * (0.4 + k), 0.17 + k * 0.36, 0.13 + Math.min(1, k * 2.6) * 0.09); m.setMatrixAt(i, M.compose(P, Q0, S.setScalar(s)));
    }
    m.instanceMatrix.needsUpdate = true;
  };
} };

const counter: PropSpec = { variants: 3, make(b, v) {
  const [body, front, top] = ([['#f3efe6', '#2fb3a3', '#4a4f69'], ['#f3efe6', '#ff8a5c', '#fff7ea'], ['#383b52', '#7b5fc9', '#e0a467']] as const)[v]!;
  b.box(1.94, 0.1, 0.52, INK, 0, 0.05, -0.03, { c: 0.008 }); b.box(2, 0.76, 0.58, body, 0, 0.48, -0.03, { c: 0.015 }); b.box(2, 0.05, 0.65, top, 0, 0.895, 0, { c: 0.014 });
  for (let i = 0; i < 4; i++) {
    const x = -0.74 + i * 0.493;
    if (i === 1) for (let j = 0; j < 3; j++) { b.box(0.46, 0.225, 0.028, front, x, 0.225 + j * 0.245, 0.265, { c: 0.012 }); b.box(0.2, 0.02, 0.03, CHROME, x, 0.275 + j * 0.245, 0.29, { f: 'metal', c: 0.007 }); }
    else { b.box(0.46, 0.715, 0.028, front, x, 0.47, 0.265, { c: 0.012 }); b.box(0.02, 0.2, 0.03, CHROME, x + (i % 2 ? -1 : 1) * 0.17, 0.66, 0.29, { f: 'metal', c: 0.007 }); }
  }
  b.pic(0.34, 0.113, label('counterNote'), 0.246, 0.56, 0.2805, { r: [0, 0, -0.04] });
  if (v !== 1) { b.pic(0.15, 0.15, label(v ? 'stickerBug' : 'stickerPoop'), 0.74, 0.35, 0.2805, { r: [0, 0, 0.12] }); }
} };

/** Что лежит в холодильнике. Каждая вещь — отдельная деталь и вылетает целиком вместе с дверцами: полка под ней к этому времени уже треснула. */
function larder(b: Builder, v: number) {
  const thing = (at: 2 | 3, fn: () => void) => b.as('part', fn, { at }), z = -0.02;
  // Морозилка: видеокарта на охлаждении и две пачки пельменей
  thing(2, () => { b.box(0.34, 0.13, 0.05, INK, -0.14, 1.405, z, { c: 0.01, r: [-0.12, 0, 0] }); for (const s of [-1, 1]) b.cyl(0.05, 0.05, 0.02, '#6b7288', -0.14 + s * 0.085, 1.407, z + 0.03, { seg: 10, r: [Math.PI / 2 - 0.12, 0, 0], c: 0.004 }); b.box(0.34, 0.012, 0.052, '#7cff5b', -0.14, 1.462, z - 0.004, { c: 0 }); });
  for (const [x, k, c] of [[0.17, 0, '#ff6b35'], [0.19, 1, '#d01530']] as const) thing(2, () => { b.puff(0.24, 0.1, 0.2, c, x, 1.385 + k * 0.095, z, { p: 5, seg: 2, r: [0, k * 0.3, 0] }); b.box(0.12, 0.05, 0.01, WHITE, x, 1.385 + k * 0.095, z + 0.098, { c: 0 }); });
  // Верхняя полка: торт с отъеденным куском и мозг в банке
  thing(2, () => { b.cyl(0.13, 0.13, 0.1, '#ff9ccb', -0.18, 1.121, z, { seg: 14, c: 0.015 }); b.cyl(0.133, 0.133, 0.025, '#7d4f2e', -0.18, 1.085, z, { seg: 14, c: 0.004 }); b.puff(0.035, 0.035, 0.035, '#ff3b47', -0.18, 1.185, z, { p: 2, seg: 2, f: 'gloss' }); });
  thing(2, () => { b.cyl(0.075, 0.075, 0.13, '#b5f59a', 0.17, 1.136, z, { seg: 12, f: 'gloss', c: 0.01 }); b.cyl(0.078, 0.078, 0.025, '#3a3d5c', 0.17, 1.212, z, { seg: 12 }); b.puff(0.1, 0.075, 0.1, '#ff8fbf', 0.17, 1.14, z + 0.03, { p: 2.2, seg: 3 }); });
  // Средняя: кастрюля борща и йогурты, из-за которых скандал
  thing(2, () => { b.cyl(0.125, 0.115, 0.14, '#e0263c', -0.17, 0.881, z, { seg: 14, f: 'gloss', c: 0.01 }); b.cyl(0.13, 0.13, 0.015, '#aeb6c8', -0.17, 0.958, z, { seg: 14, f: 'metal', c: 0.004 }); b.puff(0.045, 0.035, 0.045, INK, -0.17, 0.98, z, { p: 2, seg: 1 }); for (const s of [-1, 1]) b.box(0.04, 0.02, 0.05, INK, -0.17 + s * 0.135, 0.92, z, { c: 0.006 }); });
  for (const s of [0, 1]) thing(2, () => { for (const i of [s, s + 2]) { const x = 0.06 + s * 0.13 + (i > 1 ? 0.06 : 0), y = 0.81, zz = z + (i > 1 ? -0.03 : 0.06); b.cyl(0.042, 0.032, 0.09, ['#ff8fb8', '#8fd8ff', '#ffd23f', '#b5f59a'][(i + v) % 4]!, x, y + 0.045, zz, { seg: 10 }); b.cyl(0.044, 0.044, 0.006, WHITE, x, y + 0.092, zz, { seg: 10, c: 0.002 }); } });
  // Нижняя: батон колбасы и молоко, под ней — ящик с овощами: он стоит на дне и держится дольше всех
  thing(2, () => { b.puff(0.32, 0.09, 0.09, '#c8506a', -0.15, 0.575, z + 0.04, { p: 3, seg: 3 }); for (const s of [-1, 1]) b.puff(0.03, 0.05, 0.05, '#f3e2c0', -0.15 + s * 0.16, 0.575, z + 0.04, { p: 2, seg: 1 }); });
  thing(2, () => { b.box(0.1, 0.17, 0.1, WHITE, 0.15, 0.614, z, { c: 0.01 }); b.box(0.102, 0.05, 0.102, '#3d7bff', 0.15, 0.6, z, { c: 0.008 }); b.box(0.1, 0.03, 0.04, WHITE, 0.15, 0.71, z, { c: 0.004, r: [0.5, 0, 0] }); });
  thing(3, () => { b.box(0.62, 0.2, 0.36, '#dbeaf2', 0, 0.335, -0.06, { c: 0.02, f: 'gloss' }); b.box(0.6, 0.02, 0.02, CHROME, 0, 0.42, 0.125, { f: 'metal', c: 0.004 }); for (let i = 0; i < 5; i++) b.puff(0.1, 0.09, 0.1, ['#5fc45a', '#ff6b35', '#e0263c', '#5fc45a', '#ffd23f'][i]!, -0.22 + i * 0.11, 0.45, -0.05 + (i % 2) * 0.06, { p: 2.2, seg: 2 }); });
}

const fridge: PropSpec = { variants: 3, make(b, v) {
  const c = ['#8fe0cf', '#ffb3c9', '#ffd977'][v]!;
  // Корпус пустой внутри: за дверцами настоящие полки с едой.
  b.as('frame', () => {
    b.box(0.85, 0.16, 0.68, c, 0, 1.87, -0.06, { c: 0.07, f: 'gloss' }); b.box(0.85, 0.14, 0.68, c, 0, 0.16, -0.06, { c: 0.05, f: 'gloss' });
    for (const s of [-1, 1]) b.box(0.075, 1.72, 0.66, c, s * 0.387, 1.01, -0.06, { c: 0.03, f: 'gloss' });
    b.box(0.8, 1.72, 0.06, c, 0, 1.01, -0.365, { c: 0.01, f: 'gloss' }); b.box(0.71, 1.58, 0.02, '#eef6fb', 0, 1.01, -0.325, { c: 0, f: 'gloss' }); b.box(0.72, 0.06, 0.6, '#eef6fb', 0, 1.305, -0.05, { c: 0.01, f: 'gloss' });
    b.box(0.76, 0.1, 0.6, DARK, 0, 0.05, -0.05, { c: 0.02 }); b.box(0.78, 0.03, 0.05, INK, 0, 1.305, 0.27, { c: 0.004 });
    for (const y of [0.52, 0.8, 1.06]) b.box(0.7, 0.018, 0.46, '#bfe3f2', 0, y, -0.08, { c: 0, f: 'gloss' });
  });
  larder(b, v);
  const open = { open: true } as const, grip = (y: number, h: number) => { b.box(0.035, h, 0.03, CHROME, -0.33, y, 0.385, { f: 'metal', c: 0.012 }); for (const s of [-1, 1]) b.box(0.03, 0.03, 0.04, CHROME, -0.33, y + s * (h / 2 - 0.02), 0.36, { f: 'metal', c: 0.006 }); };
  const magnet = (k: string, x: number, y: number) => b.puff(0.035, 0.035, 0.02, k, x, y, 0.356, { p: 2, seg: 1, f: 'gloss' });
  b.as('door', () => {
    b.box(0.82, 1.16, 0.1, c, 0, 0.7, 0.3, { c: 0.045, f: 'gloss' }); grip(1.08, 0.3);
    b.pic(0.28, 0.28, label('noteYogurt'), 0.06, 1.0, 0.3515, { r: [0, 0, 0.05] }); b.pic(0.17, 0.17, label('noteGreen'), 0.28, 0.76, 0.3515, { r: [0, 0, -0.12] }); b.pic(0.24, 0.176, label('resume'), -0.12, 0.68, 0.3515, { r: [0, 0, -0.06] }); b.pic(0.13, 0.13, label('stickerBug'), 0.24, 0.42, 0.3515, { r: [0, 0, 0.2] });
    magnet('#ff3b47', 0.06, 1.125); magnet('#ffd23f', 0.28, 0.83); magnet('#3d7bff', -0.12, 0.755);
  }, open);
  b.as('door', () => {
    b.box(0.82, 0.58, 0.1, c, 0, 1.615, 0.3, { c: 0.045, f: 'gloss' }); grip(1.48, 0.2);
    b.pic(0.14, 0.14, label('stickerCat'), 0.25, 1.68, 0.3515, { r: [0, 0, 0.1] }); b.pic(0.13, 0.13, label('stickerHeart'), 0.05, 1.56, 0.3515, { r: [0, 0, -0.14] }); b.box(0.24, 0.045, 0.012, CHROME, -0.02, 1.83, 0.352, { f: 'metal', c: 0.005 });
  }, open);
} };

const microwave: PropSpec = { variants: 2, base: 0.75, make(b, v) {
  const c = [WHITE, '#ff6b35'][v]!;
  b.box(0.55, 0.3, 0.36, c, 0, 0.165, -0.015, { c: 0.025 }); for (const x of [-0.2, 0.2]) b.box(0.05, 0.02, 0.28, INK, x, 0.01, 0, { c: 0 });
  b.as('door', () => { b.box(0.37, 0.25, 0.02, DARK, -0.075, 0.165, 0.168, { c: 0.012, f: 'gloss' }); b.box(0.28, 0.16, 0.006, '#ffcf6b', -0.075, 0.168, 0.178, { c: 0.002, f: 'gloss' }); b.box(0.022, 0.22, 0.022, CHROME, 0.095, 0.165, 0.187, { f: 'metal', c: 0.008 }); }, { inside: 'empty', at: 2 });
  b.pic(0.115, 0.05, display('microwave'), 0.19, 0.262, 0.1665); for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) b.box(0.026, 0.026, 0.008, r === 2 && k === 2 ? '#ff3b47' : '#c7c4d6', 0.157 + k * 0.034, 0.205 - r * 0.04, 0.168, { c: 0 });
  // Силуэт забытого обеда за стеклом
  b.cyl(0.075, 0.05, 0.02, DARK, -0.075, 0.104, 0.186, { seg: 8, s: [1, 1, 0.06], c: 0.004 }); b.puff(0.12, 0.085, 0.006, '#b8562e', -0.075, 0.13, 0.184, { p: 2, seg: 3 }); b.puff(0.05, 0.05, 0.006, '#7cd84e', -0.045, 0.158, 0.183, { p: 2, seg: 2 }); b.pic(0.07, 0.07, label('stickerPoop'), 0.19, 0.06, 0.1665);
} };

const kitchenTable: PropSpec = { variants: 3, make(b, v) {
  const [top, leg] = ([['#ffd977', '#ff6b35'], ['#f6f4ee', '#22b8a6'], ['#ff9fbd', '#4b3f6b']] as const)[v]!;
  b.plate(1.4, 0.05, 1.4, 0.34, top, 0, 0.735, 0, { seg: 6, c: 0.016 }); b.plate(1.3, 0.03, 1.3, 0.3, leg, 0, 0.7, 0, { seg: 4 });
  // Нога одна: пока она стоит, стол трескается; подломилась — столешница рухнула на пол.
  b.as('part', () => { b.cyl(0.05, 0.07, 0.62, leg, 0, 0.38, 0, { seg: 12 }); b.cyl(0.2, 0.09, 0.05, leg, 0, 0.665, 0, { seg: 12 }); b.plate(0.8, 0.045, 0.8, 0.3, leg, 0, 0.0225, 0, { seg: 5 }); b.cyl(0.09, 0.2, 0.05, leg, 0, 0.065, 0, { seg: 12 }); }, { at: 3 });
  // Снизу годами копились жвачки: они и осыпаются первыми.
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.3 + (i % 4) * 0.08; b.as('loose', () => b.puff(0.06, 0.04, 0.05, ['#ff8fbf', '#9be4ff', '#b5f59a'][i % 3]!, Math.sin(a) * r, 0.676, Math.cos(a) * r, { p: 2.2, seg: 1, f: 'soft' })); }
} };

const barStool: PropSpec = { variants: 3, make(b, v) {
  const c = ['#ff3b47', '#ffd23f', '#22b8d6'][v]!;
  b.cyl(0.18, 0.21, 0.035, CHROME, 0, 0.0175, 0, { f: 'metal', seg: 16 }); b.cyl(0.026, 0.034, 0.66, CHROME, 0, 0.36, 0, { f: 'metal', seg: 10 });
  b.add(F.tube([[0.15, 0, 0], [0, 0, 0.15], [-0.15, 0, 0], [0, 0, -0.15]], 0.012, 16, 5, true), CHROME, 0, 0.27, 0, { f: 'metal' }); b.box(0.29, 0.016, 0.018, CHROME, 0, 0.27, 0, { f: 'metal', c: 0 });
  b.as('part', () => { b.cyl(0.19, 0.17, 0.04, CHROME, 0, 0.69, 0, { f: 'metal', seg: 16 }); b.add(F.turn([[0, 0.69], [0.195, 0.7], [0.21, 0.73], [0.195, 0.765], [0.14, 0.78], [0, 0.772]], 16), c, 0, 0, 0, { f: 'gloss' }); });
} };

const vending: PropSpec = { variants: 2, make(b, v) {
  const c = ['#e0263c', '#3d5bff'][v]!, a = ['#ffd23f', '#7cff5b'][v]!;
  b.box(1.05, 0.06, 0.8, INK, 0, 0.03, -0.01, { c: 0.01 }); b.box(1.05, 1.89, 0.4, c, 0, 1.005, -0.225, { c: 0.03 });
  b.box(0.07, 1.89, 0.42, c, -0.49, 1.005, 0.18, { c: 0.03 }); b.box(0.3, 1.89, 0.42, c, 0.375, 1.005, 0.18, { c: 0.03 });
  b.box(0.74, 0.44, 0.42, c, -0.1, 0.28, 0.18, { c: 0.03 }); b.box(0.74, 0.3, 0.42, c, -0.1, 1.8, 0.18, { c: 0.03 });
  b.pic(0.96, 0.177, display('vendTop'), 0, 1.81, 0.3925); b.box(1.0, 0.215, 0.012, INK, 0, 1.81, 0.386, { c: 0.004 });
  // Полки с едой за стеклом
  b.box(0.7, 1.16, 0.01, '#fff3df', -0.1, 1.07, -0.02, { c: 0 }); b.lamp(F.box(0.68, 0.025, 0.03, 0), '#ffffff', 1.4, -0.1, 1.635, 0.33);
  for (let r = 0; r < 4; r++) {
    const y = 0.52 + r * 0.28; b.box(0.7, 0.02, 0.34, '#aab2c4', -0.1, y, 0.16, { c: 0 }); b.box(0.7, 0.035, 0.012, a, -0.1, y + 0.002, 0.334, { c: 0 });
    for (let k = 0; k < 5; k++) { if (r === 1 && k === 3) continue; const n = SNACKS[(r * 2 + k + (k > 2 ? 1 : 0)) % SNACKS.length]!, x = -0.372 + k * 0.136, tilt = r === 2 && k === 1 ? 0.35 : 0; b.box(0.112, 0.17, 0.09, ['#ff6b35', '#7b3ff2', '#22d3ee', '#ff9ccb', '#b5f59a', '#ffd23f'][SNACKS.indexOf(n)]!, x, y + 0.1, 0.25, { c: 0, r: [tilt, 0, tilt * 0.5] }); b.pic(0.112, 0.17, label(n), x, y + 0.1, 0.2956 + tilt * 0.02, { r: [tilt, 0, tilt * 0.5] }); }
  }
  b.raw(F.quad(0.72, 1.15), paneMat, -0.1, 1.075, 0.385);
  b.pic(0.19, 0.107, display('vending'), 0.375, 1.42, 0.3915); b.box(0.21, 0.125, 0.012, INK, 0.375, 1.42, 0.385, { c: 0.004 });
  for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) b.box(0.042, 0.042, 0.016, r === 3 && k === 2 ? '#7cff5b' : WHITE, 0.32 + k * 0.055, 1.28 - r * 0.055, 0.392, { c: 0 });
  b.box(0.1, 0.14, 0.02, CHROME, 0.375, 0.96, 0.39, { f: 'metal', c: 0.006 }); b.box(0.012, 0.06, 0.024, INK, 0.375, 0.97, 0.391, { c: 0 }); b.pic(0.17, 0.17, label('stickerPoop'), 0.375, 0.68, 0.3915, { r: [0, 0, 0.1] });
  b.box(0.56, 0.22, 0.02, INK, -0.1, 0.3, 0.388, { c: 0.008 }); b.box(0.5, 0.16, 0.02, '#4a4f69', -0.1, 0.305, 0.395, { c: 0.01, f: 'gloss', r: [0.06, 0, 0] });
} };

export const KITCHEN = { waterCooler, coffeeMachine, counter, fridge, microwave, kitchenTable, barStool, vending };
