/** Балки и знаки, которые проносятся над крышами, и сигнальные огни: загораются красным, когда балка на подлёте. */
import * as THREE from 'three';
import type { Builder } from '../../../world/props/build';
import { bar, raw, rod } from '../../../world/props/factoryKit';
import { BEAMS, CARS, HALF, LAND, RAILTOP, ROOF, SIGNS, passIn, passZ } from '../../../../shared/story/levels/train/layout';
import { TICK_RATE } from '../../../../shared/config';
import { tag } from './art';
import { heap } from './land';

const POST = -5.5;
/** Столб слева и ферма над крышей. Справа опоры нет: там летает такси. */
function gallows(b: Builder, y: number, to: number, c: string) {
  raw(b, 0.5, y - RAILTOP + 0.8, 0.5, '#4f5aa6', POST, (y + RAILTOP) / 2 + 0.2, 0); raw(b, 0.9, 0.5, 0.9, '#39407c', POST, RAILTOP + 0.25, 0);
  for (const h of [0, 0.62]) for (const z of [-0.22, 0.22]) raw(b, to - POST, 0.12, 0.12, c, (to + POST) / 2, y + h, z);
  const n = Math.round((to - POST) / 0.95); for (let i = 0; i < n; i++) raw(b, 0.09, 1.0, 0.09, c, POST + (i + 0.5) * (to - POST) / n, y + 0.31, (i % 2 ? 1 : -1) * 0.22, { r: [0, 0, i % 2 ? 0.85 : -0.85] });
  rod(b, 0.05, 0.05, 2.9, '#8b95d6', POST + 1.0, y - 0.75, 0, { r: [0, 0, -0.75], seg: 5 });
}
function lowBeam(n: number): THREE.Group {
  return heap((b) => {
    const { low, high, deep } = BEAMS, H = high - low, top = high + 0.55;
    gallows(b, top, 3.3, '#7d88d0');
    for (const x of [-2.4, 0, 2.4]) raw(b, 0.12, top - high + 0.1, 0.12, '#7d88d0', x, (top + high) / 2, 0);
    b.box(6.2, H, deep * 2, '#ffc020', 0, low + H / 2, 0, { c: 0.05 });
    for (const s of [1, -1]) tag(b, (['lowbeam', 'lowbeam2', 'lowbeam3'] as const)[n % 3], 5.6, 0, low + H / 2 + 0.02, s * (deep + 0.012), [0, s > 0 ? 0 : Math.PI, 0]);
    // Красная кромка снизу: именно она бьёт по лбу.
    bar(b, 6.2, 0.07, 0.1, '#ff2a30', 5, 0, low + 0.02, deep); bar(b, 6.2, 0.07, 0.1, '#ff2a30', 5, 0, low + 0.02, -deep);
    for (const x of [-2.95, 2.95]) for (const s of [1, -1]) { rod(b, 0.17, 0.17, 0.12, '#1c2147', x, high + 0.16, s * 0.3, { r: [Math.PI / 2, 0, 0], seg: 10 }); bar(b, 0.24, 0.24, 0.05, '#ff2a30', 6, x, high + 0.16, s * 0.37); }
    raw(b, 6.3, 0.1, deep * 2 + 0.1, '#eaf2ff', 0, high + 0.04, 0); for (let i = 0; i < 13; i++) b.add(ICE, '#cfe6ff', -2.9 + i * 0.48, low - 0.1 - (i * 7 % 5) * 0.02, 0.1 * ((i % 3) - 1), { s: [1, 0.8 + (i * 5 % 4) * 0.3, 1], f: 'gloss' });
  });
}
const ICE = new THREE.ConeGeometry(0.05, 0.26, 5).rotateX(Math.PI);
/** Щит на петлях: над цистернами висит на уровне головы, а над остальными крышами откинут, раз уж там он никого не бьёт. */
const HINGE = 6.3, FOLD = [CARS.tankA[1] + 0.2, CARS.tankA[1] + 8] as const;
const folded = (z: number) => { const k = Math.min(1, Math.max(0, (z - FOLD[0]) / (FOLD[1] - FOLD[0]))); return k * k * (3 - 2 * k) * 1.62; };
function sideSign(n: number): { root: THREE.Group; board: THREE.Group } {
  const root = new THREE.Group(), board = new THREE.Group(), plate = heap((b) => {
    const { x0, x1, low, high, deep } = SIGNS, W = x1 - x0, x = (x0 + x1) / 2, top = HINGE;
    for (const k of [-0.8, 0.8]) raw(b, 0.12, top - high + 0.1, 0.12, '#7d88d0', x + k, (top + high) / 2, 0);
    b.box(W, high - low, deep * 2, '#eef3ff', x, (low + high) / 2, 0, { c: 0.05 });
    for (const s of [1, -1]) tag(b, n % 2 ? 'sign1' : 'sign0', W - 0.12, x, (low + high) / 2, s * (deep + 0.012), [0, s > 0 ? 0 : Math.PI, 0]);
    for (const k of [x0 + 0.05, x1 - 0.05]) bar(b, 0.1, high - low, 0.1, '#ff2a30', 4.5, k, (low + high) / 2, deep); bar(b, W, 0.1, 0.1, '#ff2a30', 4.5, x, low + 0.03, deep);
  });
  board.position.y = HINGE; plate.position.y = -HINGE; board.add(plate);
  root.add(heap((b) => gallows(b, HINGE, SIGNS.x1 + 0.1, '#7d88d0')), board);
  return { root, board };
}

/** Огоньки вдоль кромок крыш. */
const LAMPS: readonly (readonly [number, number, number])[] = (() => {
  const out: [number, number, number][] = [], row = (z0: number, z1: number, x: number, y: number) => { const n = Math.round((z1 - z0) / 2.6); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) out.push([s * x, y, z0 + ((z1 - z0) * i) / n]); };
  row(CARS.reefer[0] + 2.9, CARS.reefer[1] - 2.9, HALF - 0.12, ROOF); for (const c of [CARS.tankA, CARS.tankB]) row(c[0] + 2.9, c[1] - 2.9, 1.42, ROOF);
  for (const c of [CARS.reefer, CARS.tankA, CARS.tankB]) for (const z of [c[0] + 0.25, c[1] - 0.25]) for (const s of [-1, 1]) out.push([s * 2.35, LAND, z]);
  return out;
})();

export interface Passing { group: THREE.Group; update(clock: number, t: number, off: boolean): void; dispose(): void }
export function createPassing(): Passing {
  const group = new THREE.Group(), beams = BEAMS.at.map((_, n) => lowBeam(n)), signs = SIGNS.at.map((_, n) => sideSign(n));
  group.add(...beams, ...signs.map((o) => o.root)); group.name = 'train-passing';
  const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.12, 0.3), new THREE.MeshBasicMaterial({ toneMapped: false }), LAMPS.length), m = new THREE.Matrix4(), hot = new THREE.Color('#ff2028').multiplyScalar(2.6), calm = new THREE.Color('#35d6ff').multiplyScalar(0.9), dark = new THREE.Color('#3a0a16');
  LAMPS.forEach(([x, y, z], i) => { lamps.setMatrixAt(i, m.makeTranslation(x, y + 0.06, z)); lamps.setColorAt(i, calm); });
  lamps.frustumCulled = false; group.add(lamps);
  const was = new Uint8Array(LAMPS.length);
  return {
    group,
    update(clock, t, off) {
      const sec = clock / TICK_RATE;
      beams.forEach((g, n) => { g.position.z = passZ(BEAMS, n, sec); g.visible = !off; }); signs.forEach(({ root, board }, n) => { const z = root.position.z = passZ(SIGNS, n, sec); root.visible = !off; board.rotation.x = folded(z); });
      let moved = false;
      for (let i = 0; i < LAMPS.length; i++) {
        const near = off ? 9 : passIn(BEAMS, LAMPS[i][2], clock), s = near < 2.2 ? (Math.sin(t * 26) > -0.2 ? 2 : 1) : 0;
        if (s === was[i]) continue;
        was[i] = s; lamps.setColorAt(i, s === 2 ? hot : s === 1 ? dark : calm); moved = true;
      }
      if (moved) lamps.instanceColor!.needsUpdate = true;
    },
    dispose() { group.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh) q.geometry.dispose(); }); (lamps.material as THREE.Material).dispose(); lamps.dispose(); },
  };
}
