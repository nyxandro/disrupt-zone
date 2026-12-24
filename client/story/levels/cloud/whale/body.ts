/**
 * Тело кита по костям. Туловище — гладкая труба с весами по хребту, всё остальное (палуба, бак, моторы, челюсть, плавники) — жёсткие детали.
 * Система моба: нос в -Z, y = 0 — брюхо; числа согласованы с зонами попадания в shared/story/levels/cloud/whale.ts.
 */
import * as THREE from 'three';
import type { Builder } from '../../../../world/props/build';
import type { Bone } from '../../../../world/props/factoryKit';
import * as F from '../../../../world/props/forms';
import { BLOWHOLE, DECK_Y, ENGINES, EYES, TANK } from '../../../../../shared/story/levels/cloud/whale';
import { tag } from '../art';
import { C, X90, ball, bar, cone, gloss, halo, metal, raw } from '../props/kit';

export const PAL = { hide: '#34449a', side: '#2f78a8', pale: '#f3d6c6', gum: '#8a2f4a', maw: '#3a1030', bone: '#fff3e0' } as const;
export type WBone = 'root' | 'head' | 'jaw' | 'eyeL' | 'eyeR' | 'pupL' | 'pupR' | 'lidL' | 'lidR' | 'mid' | 'tail1' | 'tail2' | 'fluke' | 'finL' | 'finR' | 'tank' | 'e0' | 'e1' | 'e2' | 'f0' | 'f1' | 'f2';

// ───────────── туловище ─────────────

/** Сечения: [z, середина по y, полуширина, вверх, вниз]. У головы низ подрезан: там начинается челюсть. */
const RINGS: readonly (readonly [number, number, number, number, number])[] = [
  [-15.2, 4.0, 0.25, 0.3, 0.2], [-14.9, 4.0, 1.5, 1.0, 0.5], [-14.2, 4.0, 2.4, 1.75, 0.72], [-13, 4.05, 3.15, 2.6, 0.9], [-11.4, 4.2, 3.75, 3.4, 1.15], [-9.6, 4.35, 4.15, 4.05, 1.5], [-8, 4.45, 4.4, 4.4, 2.3], [-6.4, 4.55, 4.55, 4.55, 3.7],
  [-4.4, 4.6, 4.62, 4.6, 4.5], [-2, 4.6, 4.6, 4.6, 4.6], [0.6, 4.62, 4.4, 4.5, 4.5], [3, 4.72, 3.9, 4.1, 4.05], [5.2, 4.9, 3.2, 3.5, 3.35], [7.4, 5.18, 2.45, 2.8, 2.6], [9.4, 5.5, 1.75, 2.1, 1.9], [11.2, 5.86, 1.15, 1.45, 1.25], [12.6, 6.15, 0.7, 0.95, 0.85], [13.4, 6.3, 0.45, 0.6, 0.6],
];
const SEG = 40;
/** Веса хребта по z: голова, середина, два хвостовых сустава, плавник. */
const SPINE: readonly (readonly [WBone, number])[] = [['head', -9], ['mid', -3], ['mid', 3], ['tail1', 6.4], ['tail2', 10], ['fluke', 13]];
export function trunk(index: (b: WBone) => number): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], si: number[] = [], sw: number[] = [], z0 = RINGS[0][0], z1 = RINGS[RINGS.length - 1][0], N = 58;
  const at = (t: number) => { const z = z0 + (z1 - z0) * t; let i = 1; while (i < RINGS.length - 1 && RINGS[i][0] < z) i++; const a = RINGS[i - 1], b = RINGS[i], k = (z - a[0]) / (b[0] - a[0]), p = RINGS[Math.max(0, i - 2)], n = RINGS[Math.min(RINGS.length - 1, i + 1)];
    // Катмулл — Ром по каждому размеру: бока без граней.
    return [z, ...[1, 2, 3, 4].map((q) => { const m0 = (b[q] - p[q]) / Math.max(0.1, b[0] - p[0]) * (b[0] - a[0]), m1 = (n[q] - a[q]) / Math.max(0.1, n[0] - a[0]) * (b[0] - a[0]), k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * a[q] + (k3 - 2 * k2 + k) * m0 + (-2 * k3 + 3 * k2) * b[q] + (k3 - k2) * m1; })] as const; };
  for (let j = 0; j <= N; j++) {
    const t = j / N, e = t < 0.08 ? (t / 0.08) ** 1.6 * 0.08 : t, [z, cy, rx, up, dn] = at(e);
    let s = 1; while (s < SPINE.length - 1 && SPINE[s][1] < z) s++; const [ba, za] = SPINE[s - 1], [bb, zb] = SPINE[s], w = Math.max(0, Math.min(1, (z - za) / (zb - za))), ww = w * w * (3 - 2 * w);
    for (let i = 0; i <= SEG; i++) {
      const a = (i / SEG) * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), R = Math.max(0.02, rx), Y = c > 0 ? up : dn;
      pos.push(n * R, cy + c * Y, z); uv.push(e, i / SEG); si.push(index(ba), index(bb), 0, 0); sw.push(1 - ww, ww, 0, 0);
    }
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < SEG; i++) { const a = j * (SEG + 1) + i; idx.push(a, a + SEG + 1, a + 1, a + 1, a + SEG + 1, a + SEG + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals();
  // Шов по хребту: первая и последняя точка кольца — одно место.
  const nor = g.getAttribute('normal'); for (let j = 0; j <= N; j++) { const a = j * (SEG + 1), b = a + SEG, v = new THREE.Vector3(nor.getX(a) + nor.getX(b), nor.getY(a) + nor.getY(b), nor.getZ(a) + nor.getZ(b)).normalize(); nor.setXYZ(a, v.x, v.y, v.z); nor.setXYZ(b, v.x, v.y, v.z); }
  return g;
}

// ───────────── жёсткие детали ─────────────

/** Плоский плавник по контуру [вбок, назад], толщина h. */
const blade = (key: string, pts: readonly (readonly [number, number])[], h: number) => F.form(`whale-${key}`, () => { const s = new THREE.Shape(); pts.forEach(([x, z], i) => { if (!i) s.moveTo(x, z); else { const p = pts[i - 1]; s.quadraticCurveTo(x * 0.5 + p[0] * 0.5 + (z - p[1]) * 0.12, z * 0.5 + p[1] * 0.5 - (x - p[0]) * 0.12, x, z); } }); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: h * 0.9, bevelThickness: h * 0.6, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -h / 2); g.rotateX(Math.PI / 2); return g; });
/** Нижняя челюсть-ковш: складчатая глотка, дёсны, щётка из чековой ленты. Ось — сустав. */
function jaw(b: Builder) {
  const g = F.form('whale-jaw', () => { const pos: number[] = [], idx: number[] = [], N = 16, M = 22; for (let j = 0; j <= N; j++) { const t = j / N, z = 0.6 - t * 8.7, w = 4.45 * Math.sqrt(Math.max(0.0004, 1 - (t * 0.985) ** 2.6)), d = 2.7 * (1 - t ** 2.2 * 0.72); for (let i = 0; i <= M; i++) { const a = Math.PI * (i / M), pleat = 1 + 0.035 * Math.cos(i * 6.283 / 2) * (t < 0.9 ? 1 : 0); pos.push(-Math.cos(a) * w * pleat, 0.5 + t * 0.35 - Math.sin(a) ** 0.8 * d * pleat, z); } } for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) { const a = j * (M + 1) + i; idx.push(a, a + M + 1, a + 1, a + 1, a + M + 1, a + M + 2); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(idx); o.computeVertexNormals(); return o; });
  b.add(g, PAL.pale, 0, 0, 0, { f: 'leaf' }); b.add(g, PAL.gum, 0, 0.2, 0.1, { f: 'leaf', s: [0.93, 0.86, 0.95] });
  for (let i = 0; i < 9; i++) { const x = -3.2 + i * 0.8; b.tube([[x * 1.0, -1.9 + Math.abs(x) * 0.3, 0.2], [x * 0.96, -1.75 + Math.abs(x) * 0.32, -4], [x * 0.62, -0.6 + Math.abs(x) * 0.12, -7.4]], 0.07, '#c98f86', { seg: 12, rad: 5 }); }
  const lip: [number, number, number][] = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = Math.PI * t; lip.push([-Math.cos(a) * 4.42, 0.55 + Math.sin(a) * 0.32, 0.4 - Math.sin(a) ** 0.62 * 8.35]); } b.tube(lip, 0.24, C.gold, { seg: 56, rad: 8, ...metal }); for (let i = 3; i < 24; i++) { const p = lip[i]; b.add(cone(0.17, 0.62, 6), PAL.bone, p[0] * 0.96, p[1] + 0.34, p[2] + 0.1); }
  b.puff(3.4, 0.7, 5.6, '#d0566a', 0, -0.5, -3.2, { p: 2.6, seg: 5, ...gloss }); for (let i = 0; i < 26; i++) { const a = i * 2.4; b.cyl(0.24, 0.24, 0.06, i % 3 ? C.gold : '#ffe6a8', Math.cos(a) * (0.3 + (i % 5) * 0.28), -0.12 + (i % 3) * 0.04, -2.8 + Math.sin(a) * (0.6 + (i % 4) * 0.5), { r: [(i % 4) * 0.2, 0, (i % 5) * 0.14], seg: 12, c: 0, ...metal }); }
}
function skull(b: Builder) {
  // Нёбо с чековой щёткой вместо уса, надбровья, лоб со счётчиком.
  b.puff(7.2, 0.5, 7.6, PAL.maw, 0, 3.0, -10.2, { p: 3, seg: 5 }); for (let i = 0; i < 30; i++) { const a = Math.PI * (0.06 + 0.88 * (i / 29)), x = -Math.cos(a) * 3.7, z = -7 - Math.sin(a) ** 0.62 * 6.6; b.box(0.3, 1.15 + (i % 3) * 0.16, 0.06, i % 4 ? '#fff6ea' : '#ffd9cc', x, 2.5, z, { c: 0.01, r: [0.1, -a + Math.PI / 2, (i % 2 ? 0.06 : -0.06)] }); raw(b, 0.2, 0.03, 0.07, i % 2 ? C.red : C.ink, x, 2.3, z, { r: [0.1, -a + Math.PI / 2, 0] }); }
  for (const s of [-1, 1]) { b.add(F.form('whale-socket', () => new THREE.TorusGeometry(1.12, 0.28, 9, 28)), C.gold, s * 3.78, EYES[0][1], EYES[0][2], { ...metal, r: [0, -s * 1.16, 0] }); for (let i = 0; i < 10; i++) { const a = i * 0.628; b.in(s * 3.78, EYES[0][1], EYES[0][2], [0, -s * 1.16, 0], () => b.add(ball(0.09, 7), C.goldD, Math.cos(a) * 1.12, Math.sin(a) * 1.12, 0.26, metal)); } b.puff(1.5, 0.62, 2.7, PAL.hide, s * 3.35, 6.95, -9.3, { p: 3, seg: 4, r: [0, -s * 0.25, -s * 0.5] }); }
  b.in(0, 8.02, -11.4, [-0.62, 0, 0], () => { b.box(3.9, 1.5, 0.34, C.ink, 0, 0, 0, { c: 0.08 }); for (const y of [-0.78, 0.78]) b.box(4.1, 0.16, 0.44, C.gold, 0, y, 0, { c: 0.04, ...metal }); for (const x of [-2, 2]) b.box(0.18, 1.6, 0.44, C.gold, x, 0, 0, { c: 0.04, ...metal }); });
  // Дыхало: золотой раструб.
  b.add(F.turn([[0.5, 0], [0.62, 0.1], [0.56, 0.5], [0.84, 0.86], [0.78, 0.92], [0.44, 0.5], [0.4, 0.05], [0, 0]], 20), C.gold, BLOWHOLE[0], BLOWHOLE[1] - 0.55, BLOWHOLE[2] + 1.4, metal); b.lamp(F.cyl(0.4, 0.4, 0.04, 16, 0), C.aqua, 2.4, BLOWHOLE[0], BLOWHOLE[1] - 0.3, BLOWHOLE[2] + 1.4);
  // Рачки-попутчики сидят на шкуре: место считаем по сечению.
  for (let i = 0; i < 13; i++) { const s = i % 2 ? 1 : -1, z = -13.2 + i * 0.52, a = 0.5 + ((i * 7) % 5) * 0.13, k = RINGS.findIndex((q) => q[0] > z), A = RINGS[k - 1], B = RINGS[k], t = (z - A[0]) / (B[0] - A[0]), at = (q: 1 | 2 | 3) => A[q] + (B[q] - A[q]) * t; b.add(F.turn([[0.3, -0.06], [0.24, 0.16], [0.13, 0.26], [0.09, 0.2]], 8), '#e8d6c8', s * Math.sin(a) * at(2) * 0.99, at(1) + Math.cos(a) * at(3) * 0.99, z, { r: [0, 0, -s * a] }); }
}
/** Палуба на спине: доски, бортики с фонарями, стойки бака и пеньки под клапаны. */
function deck(b: Builder) {
  const z0 = -8.4, z1 = 7.6, L = z1 - z0, y = DECK_Y; b.box(5.3, 0.24, L, C.woodD, 0, y - 0.16, (z0 + z1) / 2, { c: 0.04 }); for (let i = 0; i < 26; i++) raw(b, 5.1, 0.04, L / 26 - 0.05, i % 3 === 1 ? '#b98558' : i % 3 ? '#a8744a' : '#c4936a', 0, y - 0.022, z0 + (i + 0.5) * L / 26);
  for (const s of [-1, 1]) { b.box(0.22, 0.4, L + 0.3, C.gold, s * 2.68, y - 0.05, (z0 + z1) / 2, { c: 0.05, ...metal }); for (let i = 0; i <= 8; i++) { const z = z0 + 0.2 + i * (L - 0.4) / 8; b.cyl(0.07, 0.09, 0.62, C.marble, s * 2.68, y + 0.4, z, { seg: 10 }); if (i % 2) b.lamp(ball(0.13, 9), '#ffdca0', 2.4, s * 2.68, y + 0.82, z); } b.tube(Array.from({ length: 9 }, (_, i) => [s * 2.68, y + 0.68 - (i % 2 ? 0.1 : 0), z0 + 0.2 + i * (L - 0.4) / 8] as const), 0.045, C.coral, { seg: 40, rad: 5 });
    // Стойки и ванты бака.
    for (const z of [-6.6, -2.2, 2.2, 6]) { b.tube([[s * 2.7, y - 0.4, z], [s * 3.1, y + 1.7, z * 0.96], [s * 2.5, TANK.y - 1.7, z * 0.92]], 0.1, C.gold, { seg: 10, rad: 7, ...metal }); b.tube([[s * 3.0, y - 1.4, z + 0.6], [s * 3.5, TANK.y - 0.6, z * 0.9]], 0.035, C.ink, { seg: 4, rad: 4 }); } for (let i = 0; i < 7; i++) b.box(0.6, 1.7, 0.7, PAL.side, s * (2.1 - (i > 4 ? (i - 4) * 0.2 : 0)), y - 1.1, z0 + 1.2 + i * 2.3, { c: 0.1 }); }
  b.box(1.9, 0.5, 0.2, C.navy, 0, y + 0.02, z0 - 0.1, { c: 0.04 }); b.in(0, y + 0.4, z0 - 0.25, [0, Math.PI, 0], () => tag(b, 'cabin2', 1.7, 0, -0.32, 0));
}
/** Бак: лоскутный дирижабль с ценником на полборта. */
function tank(b: Builder) {
  const p: [number, number][] = Array.from({ length: 17 }, (_, i) => { const a = -Math.PI / 2 + (i / 16) * Math.PI; return [Math.max(0.001, Math.cos(a) ** 0.82), Math.sin(a)]; }), body = F.turn(p, 32); b.add(body, C.cloud, 0, 0, 0, { r: X90, s: [TANK.rx, TANK.rz, TANK.ry], ...gloss });
  // Клинья купола: цветные через один, как у воздушного шара.
  for (let i = 0; i < 6; i++) b.add(F.form(`whale-gore${i}`, () => new THREE.LatheGeometry(p.map(([r, h]) => new THREE.Vector2(r * 1.006, h * 1.002)), 5, i * Math.PI / 3, Math.PI / 6)), i % 3 === 0 ? C.coral : i % 3 === 1 ? '#ffc98a' : C.red, 0, 0, 0, { r: X90, s: [TANK.rx, TANK.rz, TANK.ry], ...gloss });
  for (const z of [-0.72, -0.36, 0, 0.36, 0.72]) { const r = Math.sqrt(1 - z * z) ** 0.82; b.add(F.form(`whale-belt${z}`, () => new THREE.TorusGeometry(1, 0.03, 6, 40)), C.gold, 0, 0, z * TANK.rz, { s: [TANK.rx * r * 1.01, TANK.ry * r * 1.01, 3], ...metal }); }
  for (const s of [-1, 1]) { b.box(0.16, 2.3, 9.4, C.navy, s * 3.66, 0.1, -0.2, { c: 0.05 }); for (const y of [1.28, -1.08]) b.box(0.24, 0.16, 9.6, C.gold, s * 3.66, y, -0.2, { c: 0.03, ...metal }); for (const z of [-3.6, 0, 3.4]) b.box(0.7, 0.12, 0.12, C.gold, s * 3.4, 0.9, z, { c: 0.02, ...metal }); tag(b, 'whale', 9, s * 3.755, 0.1, -0.2, [0, s * Math.PI / 2, 0]); }
  for (let i = 0; i < 4; i++) b.in(0, 0, 0, [0, 0, i * Math.PI / 2 + Math.PI / 4], () => { b.box(0.2, 2.8, 2.8, C.coral, 0, 2.0, 8.0, { c: 0.06, r: [0.36, 0, 0] }); b.box(0.24, 0.24, 2.8, C.gold, 0, 3.3, 8.5, { c: 0.05, r: [0.36, 0, 0], ...metal }); });
  b.add(cone(0.9, 1.4, 18), C.gold, 0, 0, -TANK.rz + 0.2, { r: [-Math.PI / 2, 0, 0], ...metal }); for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1; b.box(1.1, 0.06, 0.8, ['#8fd8ff', '#ffe58a', '#b79ae0'][i % 3]!, s * (1.2 + (i % 3) * 0.5), 2.7 - (i % 3) * 0.3, -5 + i * 2, { c: 0.01, r: [0.1, i, -s * 0.5] }); }
}
/** Мотор в клетке: гондола, раскалённая сердцевина, пилон к боку. Ось тяги — вдоль Z. */
const engine = (n: number) => (b: Builder) => {
  b.add(F.turn([[0.3, 2.0], [0.62, 1.7], [1.0, 0.9], [1.24, 0], [1.3, -0.9], [1.2, -1.3], [1.0, -1.34], [1.02, -0.6], [0, -0.5]], 26), n === 2 ? C.plum : C.navy, 0, 0, 0, { r: X90, ...gloss }); for (const z of [-1.2, -0.3, 0.9]) b.add(halo(z > 0 ? 1.03 : 1.27, 0.07, 28), C.gold, 0, 0, z, metal);
  b.lamp(F.puff(1.3, 1.3, 0.8, 2.2, 5), '#ff5a2a', 3.6, 0, 0, -0.78); b.lamp(F.puff(0.7, 0.7, 0.6, 2.2, 4), '#ffd27a', 4.5, 0, 0, -1.02); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.tube([[Math.cos(a) * 1.22, Math.sin(a) * 1.22, -1.3], [Math.cos(a) * 0.9, Math.sin(a) * 0.9, -1.62], [0, 0, -1.72]], 0.045, C.steel, { seg: 6, rad: 5, ...metal }); } bar(b, 0.5, 0.12, 0.02, C.red, 3, 0, 1.24, 0.4, { r: [0.3, 0, 0] });
  if (n < 2) { const s = n ? 1 : -1; b.box(2.4, 0.34, 1.5, C.gold, -s * 1.5, 0.24, 0.2, { c: 0.1, r: [0, 0, s * 0.12], ...metal }); b.box(2.2, 0.2, 0.9, C.coral, -s * 1.4, -0.36, 0.2, { c: 0.06, r: [0, 0, -s * 0.2] }); } else { b.box(0.34, 3.2, 1.7, C.gold, 0, -2.0, 0.3, { c: 0.1, r: [0.16, 0, 0], ...metal }); b.box(0.5, 0.5, 2.4, PAL.hide, 0, -3.1, 0.4, { c: 0.14 }); }
};
const fan = (b: Builder) => { b.cyl(0.3, 0.3, 0.34, C.gold, 0, 0, 0, { r: X90, seg: 14, ...metal }); for (let i = 0; i < 5; i++) b.in(0, 0, 0, [0, 0, i * Math.PI * 0.4], () => { b.box(0.42, 1.36, 0.07, C.marble, 0, 0.84, 0, { c: 0.03, r: [0, 0.5, 0] }); raw(b, 0.43, 0.2, 0.08, C.red, 0, 1.36, 0, { r: [0, 0.5, 0] }); }); };
const eye = (b: Builder) => { b.puff(1.9, 1.9, 1.1, '#fff6e8', 0, 0, 0, { p: 2.3, seg: 6, ...gloss }); for (let i = 0; i < 7; i++) b.tube([[Math.cos(i) * 0.9, Math.sin(i) * 0.9, 0.2], [Math.cos(i + 0.2) * 0.62, Math.sin(i + 0.2) * 0.62, 0.42]], 0.02, '#e06a6a', { seg: 5, rad: 4 }); };
const pupil = (b: Builder) => { b.puff(0.96, 0.96, 0.3, '#ff8a3a', 0, 0, 0, { p: 2.2, seg: 5, ...gloss }); b.lamp(halo(0.4, 0.05, 22), '#ffd27a', 2.6, 0, 0, 0.12); b.puff(0.3, 0.74, 0.2, C.ink, 0, 0, 0.12, { p: 2.2, seg: 4 }); b.puff(0.18, 0.18, 0.1, '#ffffff', 0.18, 0.24, 0.2, { p: 2, seg: 2 }); };
/** Броневеко: створка с заклёпками и щелью, из которой косятся. */
const lid = (b: Builder) => { b.puff(2.24, 2.24, 1.34, C.navy, 0, 0, 0, { p: 2.4, seg: 6, f: 'metal' }); b.box(1.7, 0.14, 0.2, C.ink, 0, 0.02, 0.6, { c: 0.03 }); bar(b, 1.5, 0.07, 0.1, '#ffb04a', 3, 0, 0.02, 0.66); for (let i = 0; i < 9; i++) { const a = i * 0.7; b.add(ball(0.08, 7), C.gold, Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0.46, metal); } b.box(0.12, 1.3, 0.12, C.gold, 0.5, 0, 0.62, { c: 0.02, ...metal }); };
const fin = (s: 1 | -1) => (b: Builder) => { b.add(blade('fin', [[0, -1.3], [2.4, -1.0], [5.2, 0.6], [6.4, 2.5], [5.4, 2.7], [3.2, 2.2], [0.6, 1.5]], 0.36), PAL.side, 0, 0, 0, { s: [s, 1, 1] }); for (let i = 0; i < 5; i++) b.tube([[s * (0.6 + i * 1.0), 0.2, -0.7 + i * 0.5], [s * (1.4 + i * 0.96), 0.24, 0.5 + i * 0.5], [s * (1.6 + i * 0.9), 0.2, 1.4 + i * 0.26]], 0.06, C.gold, { seg: 8, rad: 5, ...metal }); b.box(1.2, 0.1, 0.8, C.coral, s * 2.6, 0.34, 0.6, { c: 0.03, r: [0, s * 0.4, 0] }); tag(b, 'sticker1', 0.9, s * 2.6, 0.4, 0.6, [-Math.PI / 2, 0, s * 0.4]); };
const fluke = (b: Builder) => { for (const s of [-1, 1]) { b.add(blade('fluke', [[0, -0.9], [2.0, -0.5], [4.6, 1.5], [5.8, 3.4], [4.0, 2.9], [1.9, 2.3], [0.2, 1.7]], 0.34), PAL.hide, 0, 0, 0, { s: [s, 1, 1] }); b.tube([[s * 0.3, 0.24, 0.2], [s * 2.4, 0.26, 1.1], [s * 4.6, 0.24, 2.5]], 0.09, C.gold, { seg: 14, rad: 6, ...metal }); b.puff(0.5, 0.5, 0.5, C.gold, s * 5.5, 0, 3.0, { p: 2.2, seg: 3, f: 'metal' }); } b.puff(1.3, 1.1, 2.4, PAL.hide, 0, 0, 0.2, { p: 2.6, seg: 4 }); };

interface Def { name: WBone; up: WBone | null; at: readonly [number, number, number]; make?(b: Builder): void }
export const PLAN: readonly Def[] = [
  { name: 'root', up: null, at: [0, 0, 0], make: deck },
  { name: 'mid', up: 'root', at: [0, 4.6, 0] },
  { name: 'head', up: 'root', at: [0, 4.6, -5.6], make: (b) => b.in(0, -4.6, 5.6, [0, 0, 0], () => skull(b)) },
  { name: 'jaw', up: 'head', at: [0, 3.0, -6.3], make: jaw },
  { name: 'eyeL', up: 'head', at: [EYES[0][0], EYES[0][1], EYES[0][2]], make: (b) => b.in(0, 0, 0, [0, -Math.PI / 2 - 0.42, 0], () => eye(b)) }, { name: 'eyeR', up: 'head', at: [EYES[1][0], EYES[1][1], EYES[1][2]], make: (b) => b.in(0, 0, 0, [0, Math.PI / 2 + 0.42, 0], () => eye(b)) },
  { name: 'pupL', up: 'eyeL', at: [EYES[0][0] - 0.5, EYES[0][1], EYES[0][2] - 0.22], make: (b) => b.in(0, 0, 0, [0, -Math.PI / 2 - 0.42, 0], () => pupil(b)) }, { name: 'pupR', up: 'eyeR', at: [EYES[1][0] + 0.5, EYES[1][1], EYES[1][2] - 0.22], make: (b) => b.in(0, 0, 0, [0, Math.PI / 2 + 0.42, 0], () => pupil(b)) },
  { name: 'lidL', up: 'head', at: [EYES[0][0], EYES[0][1], EYES[0][2]], make: (b) => b.in(0, 0, 0, [0, -Math.PI / 2 - 0.42, 0], () => lid(b)) }, { name: 'lidR', up: 'head', at: [EYES[1][0], EYES[1][1], EYES[1][2]], make: (b) => b.in(0, 0, 0, [0, Math.PI / 2 + 0.42, 0], () => lid(b)) },
  { name: 'tail1', up: 'root', at: [0, 4.9, 4.4] }, { name: 'tail2', up: 'tail1', at: [0, 5.4, 8.4] }, { name: 'fluke', up: 'tail2', at: [0, 6.2, 12.4], make: fluke },
  { name: 'finL', up: 'root', at: [-3.9, 2.4, -3.4], make: fin(-1) }, { name: 'finR', up: 'root', at: [3.9, 2.4, -3.4], make: fin(1) },
  { name: 'tank', up: 'root', at: [0, TANK.y, TANK.z], make: tank },
  ...ENGINES.map((e, n): Def => ({ name: (['e0', 'e1', 'e2'] as const)[n], up: 'root', at: e, make: engine(n) })),
  ...ENGINES.map((e, n): Def => ({ name: (['f0', 'f1', 'f2'] as const)[n], up: (['e0', 'e1', 'e2'] as const)[n], at: [e[0], e[1], e[2] - 1.5], make: fan })),
];
export function plan(): { bones: Bone[]; names: WBone[] } { const names = PLAN.map((d) => d.name); return { names, bones: PLAN.map((d) => ({ at: d.at, up: d.up === null ? undefined : names.indexOf(d.up), make: d.make })) }; }
