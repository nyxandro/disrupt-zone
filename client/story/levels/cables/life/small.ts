/** Мелкая живность шахты: пакеты данных в воздухе, пауки-кабелеукладчики на башнях, капель. */
import * as THREE from 'three';
import * as F from '../../../../world/props/forms';
import { piece } from '../../../../world/props/factoryKit';
import { seeded } from '../../../../world/props/build';
import { C, CORDS, NEON } from '../props/kit';

type P = readonly [number, number, number];
/** Дороги пакетов: от башни к башне над каньоном и вокруг арены. */
const LANES: readonly (readonly [P, P])[] = [[[-74, 17, 40], [50, 15, 27]], [[50, 19, 40], [-62, 15, 26]], [[-70, 20, 30], [-14, 23, 41]], [[56, 24, 4], [-30, 20, -34]], [[-20, 25, -38], [-80, 21, 4]], [[-90, 18, -4], [-24, 15, 8]], [[4, 14, 27], [82, 26, 20]], [[34, 30, -4], [-46, 24, 14]]];
const N = 40, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();

/** Светящиеся пакеты летят цепочками; один вызов на всех. */
export function packets(): { mesh: THREE.InstancedMesh; update(t: number): void } {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), N), r = seeded(77), c = new THREE.Color(); mesh.frustumCulled = false; mesh.name = 'cables-packets';
  const list = Array.from({ length: N }, (_, i) => { mesh.setColorAt(i, c.set(NEON[i % 4]!).multiplyScalar(1.5)); return { lane: LANES[Math.floor(i / 5)]!, at: r(), v: 0.035 + (Math.floor(i / 5) % 3) * 0.012, s: 0.16 + r() * 0.2, k: (i % 5) * 0.022 }; });
  return { mesh, update(t) { list.forEach((p, i) => { const k = (t * p.v + Math.floor(i / 5) * 0.37 + p.k) % 1, [a, b] = p.lane; V.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * 2.4 + Math.sin(t * 2 + i) * 0.1, a[2] + (b[2] - a[2]) * k); const s = p.s * Math.min(1, k * 14, (1 - k) * 14); mesh.setMatrixAt(i, M.compose(V, Q.setFromEuler(E.set(t * 1.3 + i, t * 0.9 + i, 0)), S.set(s * 1.5, s, s))); }); mesh.instanceMatrix.needsUpdate = true; } };
}

/** Башня, по которой ползает: x, z грани, поворот наружу, низ и верх. */
const WALLS: readonly (readonly [number, number, number, number, number])[] = [[-67, 25.02, 0, 6, 22], [-37, 42.18, Math.PI, 2, 28], [17, 25.62, 0, 3, 18], [28, 42.38, Math.PI, 2, 17], [82.98, 11, -Math.PI / 2, 8, 24], [-88.98, 40, Math.PI / 2, 11.5, 16.5]];
/** Паук-кабелеукладчик: восемь лап, один глаз и катушка на спине. Кладёт кабель, который никто не просил. */
export function spiders(group: THREE.Group): (dt: number, t: number) => void {
  const list = WALLS.map(([x, z, yaw, lo, hi], i) => {
    const root = new THREE.Group(); root.position.set(x, lo, z); root.rotation.set(0, yaw, 0); group.add(root);
    const body = piece(root, `cab-spider${i % 3}`, 1, (b) => {
      b.puff(0.62, 0.74, 0.34, C.frame, 0, 0, 0.3, { p: 3, seg: 3, f: 'gloss' }); b.box(0.36, 0.3, 0.2, C.ink, 0, 0.42, 0.34, { c: 0.05 }); b.lamp(F.puff(0.2, 0.2, 0.1, 2.2, 2), C.alarm, 5, 0, 0.44, 0.45); b.cyl(0.22, 0.22, 0.3, CORDS[i % 3]!, 0, -0.06, 0.58, { r: [0, 0, Math.PI / 2], seg: 12 }); for (const s of [-1, 1]) b.cyl(0.28, 0.28, 0.04, C.yellow, s * 0.17, -0.06, 0.58, { r: [0, 0, Math.PI / 2], seg: 14 });
      b.tube([[0, -0.2, 0.62], [0.03, -0.9, 0.3], [0, -2.4, 0.1], [0.05, -5, 0.08]], 0.04, CORDS[i % 3]!, { seg: 9, rad: 5 });
    }, 1);
    const legs = [0, 1].map((q) => piece(root, `cab-spider-legs${q}`, 1, (b) => { for (const s of [-1, 1]) for (const n of [0, 1]) { const y = 0.3 - (n * 2 + q) * 0.2, up = y * 1.9; b.tube([[s * 0.24, y * 0.6, 0.3], [s * 0.62, y + up * 0.3, 0.56], [s * 0.96, y + up * 0.62, 0.02]], 0.035, C.steel, { seg: 6, rad: 5, f: 'metal' }); b.puff(0.1, 0.1, 0.08, C.pink, s * 0.96, y + up * 0.62, 0.04, { p: 2.2, seg: 1 }); } }, 1));
    return { root, body, legs, lo, hi, x, z, yaw, k: i * 0.37 };
  });
  return (_dt, t) => { for (const s of list) { const c = (t * 0.045 + s.k) % 2, k = c < 1 ? c : 2 - c, stop = Math.sin(t * 0.7 + s.k * 9) > 0.6 ? 0 : 1, y = s.lo + (s.hi - s.lo) * k; s.root.position.set(s.x, y, s.z); s.legs.forEach((l, i) => { l.position.y = Math.sin(t * 9 + i * Math.PI) * 0.07 * stop; l.rotation.z = Math.sin(t * 9 + i * Math.PI) * 0.06 * stop; }); s.body.rotation.z = Math.sin(t * 4.5 + s.k) * 0.05; } };
}

/** Капель хладагента: бирюзовые капли падают с кабелей в бездну. */
export function drips(): THREE.LineSegments {
  const n = 90, r = seeded(5), pos: number[] = [], par: number[] = [];
  for (let i = 0; i < n; i++) { const x = -92 + r() * 172, z = -34 + r() * 74, y = 12 + r() * 16, s = r(); for (const e of [0, 1]) { pos.push(x, y, z); par.push(s, e, 0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aPar', new THREE.Float32BufferAttribute(par, 3)); return new THREE.LineSegments(g);
}
