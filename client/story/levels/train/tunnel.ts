/** Тоннель: раз в полторы минуты эстакада ныряет в гору. Обвязка высокая — под ней проходит и Дедлайн; едет вместе с землёй. */
import * as THREE from 'three';
import type { Builder } from '../../../world/props/build';
import { FAT, block, fill, picture, screenMat, type G } from '../../../world/props/paint';
import { bar, raw } from '../../../world/props/factoryKit';
import { SPEED } from '../../../../shared/story/levels/train/layout';
import { heap } from './land';

/** Как часто, с; откуда показывается и где прячется относительно начала мира, м. */
const PERIOD = 96, FROM = -380, STEP = 8, COUNT = 17, LONG = STEP * COUNT;
/** Стены по X, пол, где стена переходит в свод, верх свода. */
const L = -23.4, R = 17.4, FLOOR = -3.5, SPRING = 22.5, TOP = 28.5;
const MID = (L + R) / 2, WIDE = R - L;
const WALL = '#2a2f66', RIB = '#3a4186', DARK = '#1b1f48';

/** Одно кольцо длиной STEP: стены, рёбра, трубы и бегущие мимо огни. */
function ring(b: Builder): void {
  const h = SPRING - FLOOR, slope = (WIDE / 2 - 7) / Math.cos(Math.atan2(TOP - SPRING, WIDE / 2 - 7)), a = Math.atan2(TOP - SPRING, WIDE / 2 - 7);
  raw(b, WIDE, 0.4, STEP, DARK, MID, FLOOR - 0.2, 0);
  for (const s of [-1, 1]) {
    const x = s < 0 ? L : R;
    raw(b, 0.6, h, STEP, WALL, x + s * 0.3, FLOOR + h / 2, 0); raw(b, 1.1, h, 0.9, RIB, x + s * 0.1, FLOOR + h / 2, 0);
    raw(b, slope + 0.6, 0.6, STEP, WALL, MID + s * (7 + (WIDE / 2 - 7) / 2), (SPRING + TOP) / 2 + 0.3, 0, { r: [0, 0, -s * a] }); raw(b, slope + 0.6, 1.1, 0.9, RIB, MID + s * (7 + (WIDE / 2 - 7) / 2), (SPRING + TOP) / 2, 0, { r: [0, 0, -s * a] });
    // Кабели и огни вдоль стен: две строки, холодная и тёплая, на стыке колец — натриевая лампа.
    raw(b, 0.3, 0.3, STEP, '#c26a3a', x - s * 0.45, 5.4, 0); raw(b, 0.22, 0.22, STEP, '#5a66a8', x - s * 0.4, 6.0, 0); raw(b, 0.22, 0.22, STEP, '#5a66a8', x - s * 0.4, 6.4, 0);
    bar(b, 0.14, 0.2, 3.4, s < 0 ? '#ff3b47' : '#35d6ff', 4, x - s * 0.55, 1.2, 0); bar(b, 0.3, 0.7, 1.2, '#ffb04a', 6, x - s * 0.75, 8.4, STEP / 2 - 0.7); raw(b, 0.5, 1.0, 1.6, DARK, x - s * 0.45, 8.4, STEP / 2 - 0.7);
  }
  raw(b, 14.2, 0.6, STEP, WALL, MID, TOP + 0.3, 0); raw(b, 14.2, 1.1, 0.9, RIB, MID, TOP + 0.05, 0); bar(b, 5, 0.18, 0.5, '#ffe9c2', 5, MID, TOP - 0.6, 0);
}

const SIGNS: ((g: G, w: number, h: number) => void)[] = [
  (g, w, h) => { fill(g, '#12163a', 0, 0, w, h); g.strokeStyle = '#ffc928'; g.lineWidth = 14; g.strokeRect(14, 14, w - 28, h - 28); block(g, ['СВЕТ В КОНЦЕ ТОННЕЛЯ', 'ОТКЛЮЧЁН ЗА НЕУПЛАТУ'], 40, 26, w - 80, h - 52, { color: '#ffc928', font: FAT }); },
  (g, w, h) => { fill(g, '#2a0a26', 0, 0, w, h); g.strokeStyle = '#ff5fb0'; g.lineWidth = 14; g.strokeRect(14, 14, w - 28, h - 28); block(g, ['ЭТО БЫЛ НЕ ВЫХОД,', 'А НОВЫЙ СПРИНТ'], 40, 26, w - 80, h - 52, { color: '#ffffff', font: FAT }); },
];
/** Гора с дырой: силуэт в две краски и бетонная рама. face — куда лицом: вход виден бегущим вперёд, выход — оглянувшимся. */
function portal(b: Builder, z: number, face: 1 | -1): void {
  const hill = (grow: number): [number, number][] => [[-96, -18], [-90, 2 + grow], [-66, 17 + grow], [-52, 14 + grow], [-37, 31 + grow], [-22, 34 + grow], [-8, 45 + grow], [10, 39 + grow], [24, 41 + grow], [41, 22 + grow], [58, 25 + grow], [79, 5 + grow], [88, -18]];
  const wall = (grow: number, depth: number) => {
    const s = new THREE.Shape(hill(grow).map(([x, y]) => new THREE.Vector2(x, y))), hole = new THREE.Path([[L - 0.4, -20], [L - 0.4, SPRING + 0.2], [MID - 7, TOP + 0.4], [MID + 7, TOP + 0.4], [R + 0.4, SPRING + 0.2], [R + 0.4, -20]].map(([x, y]) => new THREE.Vector2(x, y < -18 ? -17.9 : y)));
    s.holes.push(hole); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
  };
  b.add(wall(0, 3), '#39407c', 0, 0, z); b.add(wall(3.4, 1.6), '#dfeaff', 0, 0, z - face * 1.2);
  // Рама и вывеска.
  for (const x of [L - 0.7, R + 0.7]) raw(b, 1.8, SPRING + 18, 2.4, '#8b95d6', x, SPRING / 2 - 9, z + face * 1.4); const a = Math.atan2(TOP - SPRING, WIDE / 2 - 7), n = Math.hypot(TOP - SPRING, WIDE / 2 - 7) + 1.2;
  for (const s of [-1, 1]) raw(b, n, 1.8, 2.4, '#8b95d6', MID + s * (7 + (WIDE / 2 - 7) / 2), (SPRING + TOP) / 2 + 0.9, z + face * 1.4, { r: [0, 0, -s * a] }); raw(b, 15, 1.8, 2.4, '#8b95d6', MID, TOP + 0.9, z + face * 1.4);
  const i = face > 0 ? 0 : 1, t = picture(`train-tunnel${i}`, 1024, 256, (g, w, h) => SIGNS[i](g, w, h));
  b.pic(30, 7.5, { mat: screenMat(t, 1.1), u0: 0, u1: 1, v0: 0, v1: 1 }, MID, TOP + 7, z + face * 2.2, face > 0 ? {} : { r: [0, Math.PI, 0] }); raw(b, 31, 8.4, 0.5, '#1b1f48', MID, TOP + 7, z + face * 1.8);
  for (const x of [L + 2.5, R - 2.5]) bar(b, 1.1, 1.1, 0.3, '#ff3b47', 6, x, SPRING - 1.2, z + face * 1.8);
}

export interface Tunnel { group: THREE.Group; /** Двигает и отвечает, насколько глаз внутри, 0..1. shut — новых тоннелей не надо: на прощание Дедлайн уходит вбок, стена там ни к чему. */ update(sec: number, eye: THREE.Vector3, shut: boolean): number; dispose(): void }
export function createTunnel(): Tunnel {
  const group = new THREE.Group(), q = new THREE.Matrix4(); group.name = 'train-tunnel'; group.visible = false;
  for (const o of [...heap(ring).children] as THREE.Mesh[]) {
    const m = new THREE.InstancedMesh(o.geometry, o.material as THREE.Material, COUNT); for (let i = 0; i < COUNT; i++) m.setMatrixAt(i, q.makeTranslation(0, 0, -(i + 0.5) * STEP)); m.frustumCulled = false; group.add(m);
  }
  group.add(heap((b) => { portal(b, 0, 1); portal(b, -LONG, -1); }));
  return {
    group,
    update(sec, eye, shut) {
      const z = FROM + (sec % PERIOD) * SPEED; group.position.z = z; const near = z > eye.z - 270 && z - LONG < eye.z + 230, inside = z > eye.z && z - LONG < eye.z + 230;
      // Уже въехали — доезжаем, иначе гора исчезла бы на глазах.
      group.visible = near && (!shut || (group.visible && inside));
      if (!group.visible) return 0;
      return Math.min(1, Math.max(0, Math.min(z - eye.z, eye.z - z + LONG) / 14 + 0.3));
    },
    dispose() { group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); },
  };
}
