/** Отдых: диван, кресло-мешок, игровой автомат, пинг-понг, аквариум. */
import * as THREE from 'three';
import { Builder, FINISH, dynamic, glass } from './build';
import { arcadeArt } from './arcadeArt';
import * as F from './forms';
import { label } from './labels';
import type { PropSpec } from './spec';
import { CHROME, DARK, GOLD, INK, WHITE } from './work';

const sofa: PropSpec = { variants: 3, make(b, v) {
  const [c, d, p1, p2] = ([['#ff6f4e', '#d9502f', '#22d3ee', '#ffd23f'], ['#3f8efc', '#2f6fd0', '#ff4fa3', '#7cff5b'], ['#7a5bd6', '#5f43b3', '#ffd23f', '#ff6b35']] as const)[v]!;
  for (const x of [-0.92, 0.92]) for (const z of [-0.36, 0.36]) b.cyl(0.028, 0.018, 0.12, '#e0a467', x, 0.06, z, { seg: 7 });
  b.box(1.98, 0.2, 0.86, d, 0, 0.21, 0, { f: 'soft', c: 0.04 });
  b.box(1.9, 0.6, 0.2, d, 0, 0.5, -0.36, { f: 'soft', c: 0.06 });
  for (const s of [-1, 1]) {
    b.as('part', () => b.puff(0.22, 0.44, 0.92, c, s * 0.935, 0.4, 0, { f: 'soft', p: 6 }), { at: 3 });
    b.as('part', () => b.puff(0.84, 0.2, 0.72, c, s * 0.415, 0.375, 0.1, { f: 'soft', p: 7 }), { at: s < 0 ? 2 : 3 });
    b.as('part', () => b.puff(0.82, 0.46, 0.21, c, s * 0.415, 0.62, -0.25, { f: 'soft', p: 5, r: [-0.14, 0, 0] }));
  }
  b.as('loose', () => b.puff(0.36, 0.34, 0.14, p1, -0.6, 0.6, -0.08, { f: 'soft', p: 4, r: [-0.35, 0.25, 0.12] })); b.as('loose', () => b.puff(0.34, 0.32, 0.14, p2, 0.62, 0.59, -0.08, { f: 'soft', p: 4, r: [-0.35, -0.3, -0.2] }));
} };

const beanbag: PropSpec = { variants: 3, base: 0.78, make(b, v) {
  const [a, c] = ([['#ff4fa3', '#ff86c0'], ['#22b8d6', '#5fd8ee'], ['#ffb020', '#ffd05e']] as const)[v]!;
  const prof = [[0.02, 0.0], [0.34, 0.0], [0.445, 0.07], [0.472, 0.17], [0.44, 0.29], [0.35, 0.41], [0.22, 0.52], [0.1, 0.585], [0.05, 0.6]] as const;
  // Внутри гора пенопластовых шариков: клинья рвутся по одному, и от кресла остаётся она.
  b.as('frame', () => {
    b.puff(0.74, 0.24, 0.74, '#ffffff', 0, 0.12, -0.04, { f: 'soft', p: 2.6, seg: 3 });
    for (let i = 0; i < 18; i++) { const a = i * 2.4, r = 0.03 + (i / 18) * 0.29, y = 0.225 - (r / 0.36) ** 2 * 0.13; b.puff(0.1, 0.1, 0.1, i % 3 ? '#ffffff' : '#dbe4ff', Math.sin(a) * r, y, Math.cos(a) * r - 0.05, { f: 'soft', p: 2, seg: 2 }); }
  });
  // Мешок сшит из шести клиньев двух оттенков; верх завалён назад — получается спинка. Рвётся с той стороны, куда попали.
  for (let i = 0; i < 6; i++) b.as(i % 3 ? 'part' : 'loose', () => b.add(F.form(`bean${i % 6}`, () => {
    const g = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(p[0], p[1])), 4, (i / 6) * Math.PI * 2, Math.PI / 3), P = g.attributes.position!;
    for (let k = 0; k < P.count; k++) { const y = P.getY(k), x = P.getX(k), z = P.getZ(k), t = y / 0.6, front = Math.max(0, z / 0.47) * Math.sin(Math.min(1, t) * Math.PI) * 0.11; P.setXYZ(k, x, y - front, z - t * t * 0.13 + 0.008); }
    g.computeVertexNormals(); return g;
  }), i % 2 ? a : c, 0, 0, 0, { f: 'soft' }), { at: ([1, 2, 3] as const)[i % 3] });
  b.as('part', () => { b.puff(0.11, 0.06, 0.11, INK, 0, 0.59, -0.125, { f: 'soft', p: 3, seg: 2 }); b.in(0, 0.585, -0.165, [-0.5, 0, 0], () => b.add(F.tube([[0, 0, 0], [-0.04, 0.03, -0.03], [0, 0.035, -0.055], [0.04, 0.03, -0.03]], 0.01, 10, 5, true), INK)); });
} };

const arcade: PropSpec = { variants: 3, shared: true, make(b, v) {
  const art = arcadeArt(v), { a, b: dark, c } = art.theme;
  const prof = [[-0.415, 0.0], [0.3, 0.0], [0.3, 0.76], [0.42, 0.84], [0.42, 0.93], [0.2, 1.02], [0.09, 1.5], [0.31, 1.6], [0.31, 1.85], [-0.415, 1.85]] as const;
  // Порядок поломки: джойстики, потом экран и вывеска, потом пульт и боковины; последним стоит чёрный короб.
  for (const s of [-1, 1]) b.as('part', () => { b.add(F.sideProfile(prof, 0.045, 0.012), a, s * 0.3765, 0, 0); b.pic(0.5, 0.776, art.side, s * 0.3996, 0.98, -0.155, { r: [0, s * Math.PI / 2, 0] }); }, { at: 3 });
  b.as('frame', () => { b.box(0.71, 1.8, 0.4, dark, 0, 0.9, -0.2, { c: 0.01 }); b.box(0.71, 0.75, 0.28, dark, 0, 0.4, 0.13, { c: 0.01 }); b.box(0.7, 0.08, 0.6, INK, 0, 0.05, 0, { c: 0 }); });
  b.as('part', () => b.in(0, 1.25, 0.09, [-0.225, 0, 0], () => { b.box(0.71, 0.56, 0.05, INK, 0, 0, 0, { c: 0.01 }); b.box(0.6, 0.5, 0.03, '#3a3d4d', 0, 0, 0.022, { c: 0.02, f: 'gloss' }); b.pic(0.52, 0.45, art.screen, 0, 0, 0.0385); }));
  b.as('part', () => b.in(0, 0.965, 0.28, [0.39, 0, 0], () => {
    b.box(0.71, 0.05, 0.3, c, 0, -0.02, 0, { c: 0.014 });
    for (const [x, k] of [[-0.24, '#ff3b47'], [0.08, '#22d3ee']] as const) { b.as('loose', () => { b.cyl(0.03, 0.035, 0.012, INK, x, 0.01, 0.01, { seg: 8, c: 0.003 }); b.cyl(0.008, 0.008, 0.07, CHROME, x, 0.045, 0.01, { seg: 5, f: 'metal', c: 0.001, r: [0.15, 0, 0.12] }); b.puff(0.046, 0.046, 0.046, k, x - 0.005, 0.085, 0.017, { p: 2, seg: 2, f: 'gloss' }); }); for (let i = 0; i < 3; i++) b.cyl(0.018, 0.02, 0.016, ['#ffd23f', '#ff4fa3', '#7cff5b'][i]!, x + 0.075 + i * 0.045, 0.013, 0.02 - (i % 2) * 0.03, { seg: 7, f: 'gloss', c: 0.005 }); }
  }), { at: 3 });
  b.as('part', () => { b.box(0.71, 0.26, 0.42, dark, 0, 1.72, 0.09, { c: 0.01 }); b.pic(0.7, 0.215, art.marquee, 0, 1.725, 0.3025); b.box(0.71, 0.04, 0.2, INK, 0, 1.585, 0.18, { c: 0, r: [0.42, 0, 0] }); });
  b.box(0.3, 0.32, 0.02, INK, 0, 0.42, 0.278, { c: 0.01 }); for (const x of [-0.07, 0.07]) { b.box(0.075, 0.1, 0.014, '#4a4f69', x, 0.48, 0.288, { c: 0.006 }); b.box(0.01, 0.045, 0.018, GOLD, x, 0.485, 0.289, { c: 0, f: 'metal' }); } b.box(0.18, 0.08, 0.014, '#4a4f69', 0, 0.33, 0.288, { c: 0.006 });
} };

const pingpong: PropSpec = { variants: 2, make(b, v) {
  const c = ['#1f6fd0', '#10936f'][v]!;
  // Стол из двух половин, как настоящий: одна падает раньше вместе со своими ножками, вторая разваливается последней.
  for (const s of [-1, 1]) b.as(s < 0 ? 'frame' : 'part', () => {
    b.box(1.369, 0.035, 1.52, c, s * 0.685, 0.7405, 0, { c: 0.008 }); for (const z of [-0.745, 0, 0.745]) b.box(1.36, 0.003, z ? 0.022 : 0.01, WHITE, s * 0.68, 0.7592, z, { c: 0 }); b.box(0.022, 0.003, 1.5, WHITE, s * 1.352, 0.7592, 0, { c: 0 });
    b.box(1.24, 0.05, 1.3, INK, s * 0.63, 0.7, 0, { c: 0.01 });
    for (const z of [-0.55, 0.55]) { b.box(0.06, 0.66, 0.06, DARK, s * 0.95, 0.37, z, { r: [0, 0, s * -0.06] }); b.cyl(0.04, 0.04, 0.035, '#ff6b35', s * 0.97, 0.04, z, { seg: 8, r: [Math.PI / 2, 0, 0] }); }
    b.box(0.05, 0.05, 1.08, DARK, s * 0.96, 0.22, 0);
  });
  // Сетка: полупрозрачное полотно, белая лента, стойки
  b.as('loose', () => { b.raw(F.box(0.006, 0.115, 1.48, 0), netMat, 0, 0.82, 0); b.box(0.014, 0.018, 1.5, WHITE, 0, 0.885, 0, { c: 0 }); for (const s of [-1, 1]) b.box(0.03, 0.15, 0.02, INK, 0, 0.825, s * 0.748, { c: 0.004 }); });
  for (const [x, z, r, k] of [[-1.0, 0.35, 0.7, '#ff3b47'], [0.95, -0.3, 2.6, '#1b1a2b']] as const) b.as('loose', () => b.in(x, 0.766, z, [0, r, 0], () => { b.cyl(0.082, 0.082, 0.014, k, 0, 0, 0, { seg: 14, c: 0.003 }); b.box(0.026, 0.02, 0.11, '#e0a467', 0, 0, 0.125, { c: 0.006 }); }));
  b.puff(0.04, 0.04, 0.04, '#ffd23f', -0.72, 0.78, 0.2, { p: 2, seg: 2, f: 'gloss' }); b.pic(0.5, 0.5, label('stickerPoop'), 0.7, 0.7612, 0.37, { r: [-Math.PI / 2, 0, 0.4], s: [0.5, 0.5, 1] });
} };
const netMat = glass('#e9eef2', 0.38, 0.9);

// ───────────── Аквариум ─────────────
const tankMat = glass('#c6f2ff', 0.05, 0.4), waterVol = glass('#12a5dc', 0.2, 0.6), bubbleMat = glass('#ffffff', 0.7);
const FISH = ['#ff6b35', '#ffd23f', '#ff4fa3', '#7cff5b', '#22d3ee', '#b58bff', '#ff3b47'];
/** Рыбка плывёт вдоль +Z; тело белое — цвет даёт instanceColor, глаза и рот остаются тёмными. */
const fishGeometry = () => F.form('fish', () => {
  const b = new Builder(1, 1);
  b.puff(0.036, 0.062, 0.1, '#ffffff', 0, 0, 0, { p: 2, seg: 2, f: 'gloss' }); b.puff(0.04, 0.05, 0.016, '#e8e8e8', 0, 0, 0.012, { p: 2.5, seg: 1, f: 'gloss' });
  // Хвост и плавники — плоские вырезки, видимые с обеих сторон
  b.add(F.sideProfile([[-0.036, 0], [-0.088, 0.042], [-0.074, 0], [-0.088, -0.042]], 0.007, 0), '#d6d6d6', 0, 0, 0, { f: 'gloss' }); b.add(F.sideProfile([[0.022, 0.024], [-0.012, 0.056], [-0.034, 0.05], [-0.026, 0.018]], 0.007, 0), '#dcdcdc', 0, 0, 0, { f: 'gloss' }); b.add(F.sideProfile([[0.01, -0.024], [-0.012, -0.048], [-0.02, -0.022]], 0.007, 0), '#dcdcdc', 0, 0, 0, { f: 'gloss' });
  for (const s of [-1, 1]) { b.puff(0.012, 0.02, 0.02, '#ffffff', s * 0.014, 0.012, 0.032, { p: 2, seg: 1, f: 'gloss' }); b.puff(0.01, 0.011, 0.011, '#0a0a12', s * 0.019, 0.013, 0.035, { p: 2, seg: 1, f: 'gloss' }); }
  return b.bake()[0]!.geometry;
});
const aquarium: PropSpec = { variants: 2, make(b, v) {
  const c = ['#ff8a5c', '#5f49b8'][v]!, d = [WHITE, '#ffd23f'][v]!;
  b.box(1.44, 0.06, 0.48, INK, 0, 0.03, 0, { c: 0.008 }); b.box(1.5, 0.56, 0.53, d, 0, 0.33, 0, { c: 0.02 }); b.box(1.5, 0.035, 0.55, INK, 0, 0.625, 0, { c: 0.01 });
  for (let i = 0; i < 3; i++) b.as('door', () => { b.box(0.46, 0.48, 0.02, c, -0.49 + i * 0.49, 0.33, 0.262, { c: 0.01 }); b.puff(0.035, 0.035, 0.03, GOLD, -0.49 + i * 0.49 + (i === 2 ? -0.17 : 0.17), 0.45, 0.27, { p: 2, seg: 1, f: 'metal' }); }, { inside: 'shelves' });
  b.box(1.46, 0.06, 0.5, '#f0c27a', 0, 0.672, 0, { c: 0.01, f: 'soft' }); b.puff(0.7, 0.11, 0.42, '#f6d08e', 0.35, 0.69, -0.02, { p: 2.4, f: 'soft' }); b.puff(0.17, 0.13, 0.15, '#7a7f96', -0.55, 0.74, -0.07, { p: 2.4, seg: 2 }); b.puff(0.1, 0.08, 0.1, '#9aa0b5', -0.43, 0.72, 0.05, { p: 2.4, seg: 2 });
  // Утонувшая серверная стойка вместо замка
  b.as('part', () => b.in(0.42, 0.72, -0.03, [0.05, -0.3, 0.13], () => { b.box(0.17, 0.36, 0.15, '#3a3d5c', 0, 0.16, 0, { c: 0.012 }); for (let i = 0; i < 4; i++) { b.box(0.14, 0.05, 0.012, i === 2 ? '#7a3040' : '#565b80', 0, 0.06 + i * 0.075, 0.078, { c: 0.004 }); b.box(0.018, 0.014, 0.006, ['#7cff5b', '#ff3b47', '#ffd23f', '#22d3ee'][i]!, 0.045, 0.06 + i * 0.075, 0.086, { c: 0 }); } }));
  for (const [x, z, h, k] of [[-0.62, 0.08, 0.42, '#35c46a'], [-0.3, -0.12, 0.5, '#2aa65a'], [-0.24, -0.09, 0.34, '#58d983'], [0.13, -0.13, 0.42, '#ff5f9e'], [0.18, -0.1, 0.27, '#ff8fbf'], [0.63, -0.1, 0.46, '#2aa65a']] as const) b.as('part', () => b.tube([[x, 0.68, z], [x + 0.03, 0.68 + h * 0.35, z + 0.015], [x - 0.03, 0.68 + h * 0.7, z], [x + 0.015, 0.68 + h, z + 0.01]], 0.016, k, { seg: 6, rad: 4 }));
  // Лопнуло — вода с рыбками уходит, вместе со стеклом сыплются задник, стойки и крышка с лампой.
  b.as('part', () => b.box(1.46, 0.6, 0.012, '#1a86c8', 0, 0.96, -0.252, { c: 0, f: 'soft' })); b.raw(F.box(1.45, 0.58, 0.48, 0), waterVol, 0, 0.945, 0.004); b.raw(F.box(1.49, 0.69, 0.54, 0), tankMat, 0, 0.99, 0);
  for (const x of [-0.735, 0.735]) for (const z of [-0.26, 0.26]) b.as('part', () => b.box(0.025, 0.7, 0.025, INK, x, 0.985, z, { c: 0.004 }));
  b.as('part', () => { b.box(1.5, 0.075, 0.55, INK, 0, 1.3625, 0, { c: 0.018 }); b.lamp(F.box(1.3, 0.012, 0.3, 0), '#bff4ff', 1.6, 0, 1.321, 0); b.pic(0.3, 0.0563, label('rackTest'), 0.5, 1.3625, 0.2755); });
}, live(group, _v, seed) {
  const N = FISH.length, fish = dynamic(new THREE.InstancedMesh(fishGeometry(), FINISH.gloss, N)), col = new THREE.Color(); for (let i = 0; i < N; i++) fish.setColorAt(i, col.set(FISH[i]!)); fish.frustumCulled = false;
  const B = 9, bub = dynamic(new THREE.InstancedMesh(F.puff(0.034, 0.034, 0.034, 2, 2), bubbleMat, B)); bub.frustumCulled = false; bub.renderOrder = -1; group.add(fish, bub);
  const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3();
  return (_dt, t) => {
    for (let i = 0; i < N; i++) {
      // Плавают по вытянутым восьмёркам, каждая со своей скоростью; хвост виляет всем телом.
      const w = 0.34 + (i % 3) * 0.13, a = t * w + i * 2.4 + seed, dir = i % 2 ? 1 : -1, k = 0.8 + ((i * 5) % 4) * 0.22;
      const x = Math.cos(a) * dir * (0.42 + (i % 4) * 0.055), z = Math.sin(a * 2) * 0.1, dx = -Math.sin(a) * dir * (0.42 + (i % 4) * 0.055), dz = Math.cos(a * 2) * 0.2;
      p.set(x, 0.84 + (i / N) * 0.31 + Math.sin(a * 1.7 + i) * 0.025, z + 0.06); q.setFromEuler(e.set(Math.sin(a * 1.7) * 0.12, Math.atan2(dx, dz) + Math.sin(t * (7 + i)) * 0.24, 0, 'YXZ')); fish.setMatrixAt(i, m.compose(p, q, s.setScalar(k * 1.35)));
    }
    for (let i = 0; i < B; i++) { const k = (t * 0.33 + i * 0.37 + ((i * 7) % 5) * 0.09) % 1; p.set((i % 3 ? 0.44 : -0.5) + Math.sin(k * 12 + i) * 0.018, 0.76 + k * 0.46 + (i % 3 ? 0.0 : 0.02), 0.1 - (i % 2) * 0.05); bub.setMatrixAt(i, m.compose(p, q.identity(), s.setScalar((0.5 + ((i * 3) % 4) * 0.28) * Math.min(1, k * 8, (1 - k) * 12)))); }
    fish.instanceMatrix.needsUpdate = bub.instanceMatrix.needsUpdate = true;
  };
} };

export const LOUNGE = { sofa, beanbag, arcade, pingpong, aquarium };
