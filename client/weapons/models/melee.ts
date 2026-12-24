/** Ближний бой: механическая клавиатура. Держат за торцевую ручку, полотно уходит в −Z. */
import * as THREE from 'three';
import { TEAMS, type TeamId } from '../../../shared/config';
import type { WeaponModel } from '../../contracts';
import { PALETTE as C } from '../../gfx/kit';
import { KEYS, subRect } from './atlas';
import { anchor, Forge, forged, FX, METAL, part, RUBBER } from './forge';
import { cableLink, Dangle } from './bits';

/** D-образная ручка на торце: вертикальный участок проходит через начало координат. */
function handle(f: Forge, tape: string, z: number, h: number) {
  f.tube([[0, h, z], [0, h, -0.02], [0, h * 0.78, 0], [0, 0, 0.002], [0, -h * 0.78, 0], [0, -h, -0.02], [0, -h, z]], 0.0135, C.ink, RUBBER, 14, 6);
  for (let i = -3; i <= 3; i++) f.ring(0.0178, 0.012, 0.0145, i & 1 ? tape : '#20222e', 0, i * 0.0135, 0.0015, { rx: Math.PI / 2 + 0.12, rough: 0.8 }, 8);
}

const KB = { z0: -0.055, len: 0.46, h: 0.168 } as const;

/** Колпачок: усечённая пирамидка без дна, лицом в −X, с буквой из атласа. */
function keycap(col: number, row: number, wide: number): THREE.BufferGeometry {
  const w = KB.len / 14.5, h = KB.h / 5.6, a = (w * wide) / 2 - 0.0012, b = h / 2 - 0.0012, t = 0.0045, d = 0.0125;
  const r = subRect('keys', col, row, 14, 5), pos: number[] = [], nor: number[] = [], uv: number[] = [];
  // z растёт вправо по надписи: смотрим на клавиши со стороны −X.
  const q = (p: number[][], n: number[], face: boolean) => {
    const uvs = face ? [[r[0], r[3]], [r[0], r[1]], [r[2], r[1]], [r[2], r[3]]] : null;
    for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...p[i]); nor.push(...n); uvs ? uv.push(...uvs[i]) : uv.push(-1, -1); }
  };
  const T = [[-d, b - t * 0.8, -a + t], [-d, -b + t * 0.8, -a + t], [-d, -b + t * 0.8, a - t], [-d, b - t * 0.8, a - t]], B = [[0, b, -a], [0, -b, -a], [0, -b, a], [0, b, a]];
  q(T, [-1, 0, 0], true);
  q([B[0], T[0], T[3], B[3]], [-0.35, 0.94, 0], false); q([T[1], B[1], B[2], T[2]], [-0.35, -0.94, 0], false);
  q([B[0], B[1], T[1], T[0]], [-0.35, 0, -0.94], false); q([T[3], T[2], B[2], B[3]], [-0.35, 0, 0.94], false);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export function keyboard(team: TeamId): WeaponModel {
  const tc = TEAMS[team].color;
  const root = new THREE.Group();
  const mid = KB.z0 - KB.len / 2;
  const body = part(forged(`kb/body/${team}`, (f) => {
    handle(f, tc, KB.z0 - 0.004, 0.062);
    f.box(0.022, KB.h, KB.len, 0.008, '#20232f', 0.004, 0, mid, { rough: 0.35, metal: 0.4 });
    f.box(0.004, KB.h + 0.004, KB.len + 0.004, 0.001, '#fff', 0.003, 0, mid, { glow: FX.rainbow + 1.2, phase: (p) => p.z * 2.2 + p.y * 1.5 });
    f.box(0.003, KB.h - 0.014, KB.len - 0.014, 0, '#fff', -0.0075, 0, mid, { glow: FX.rainbow + 0.7, phase: (p) => p.z * 2.2 + p.y * 1.5 });
    // Днище: ножки и наклейка
    f.decal('kbBack', 0.27, 0.09, '#20232f', 0.0154, 0, mid, { ry: Math.PI / 2, rough: 0.4, metal: 0.3 });
    f.box(0.006, 0.02, 0.05, 0.002, C.ink, 0.017, 0.055, mid - 0.16, RUBBER); f.box(0.006, 0.02, 0.05, 0.002, C.ink, 0.017, 0.055, mid + 0.16, RUBBER);
    f.box(0.03, 0.026, 0.012, 0.004, tc, 0.004, KB.h / 2 - 0.018, KB.z0 - KB.len - 0.002, { glow: 0.5 });
    f.drum(0.011, 0.022, C.steel, -0.006, KB.h / 2 + 0.004, KB.z0 - 0.05, { rx: Math.PI / 2, ...METAL }, 12);
  }));
  const keys = part(forged('kb/keys', (f) => {
    const w = KB.len / 14.5, h = KB.h / 5.6;
    const put = (c: number, r: number, wide = 1, color = '#2b2f40') => {
      const z = KB.z0 - KB.len + (c + 0.5 + (wide - 1) / 2 + 0.25) * w, y = ((4 - r) - 2) * h;
      capPut(f, keycap(c, r, wide), color, -0.009, y, z);
    };
    KEYS.forEach((row, r) => row.forEach((k, c) => {
      if (r === 4 && c >= 5 && c <= 7) { if (c === 5) put(5, 4, 3, '#e8e4da'); return; } // пробел
      if (k === '↵') { if (c === 12) put(12, 2, 2, '#ff3b47'); return; }
      if (r === 1 && c === 9) { capPut(f, new THREE.BoxGeometry(0.006, 0.008, 0.008), '#ff8a3d', -0.01, ((4 - r) - 2) * h, KB.z0 - KB.len + (c + 0.75) * w); return; } // «Щ» выбита в прошлом бою
      const accent = k === 'Esc' ? '#ff6b35' : k === 'AI' ? '#10a37f' : (k === 'C' || k === 'V') && r === 4 ? '#7b3ff2' : k.length > 1 || c === 0 || c === 13 ? '#3d4359' : '#2b2f40';
      put(c, r, 1, accent);
    }));
  }));
  const LINK = 0.03;
  const cable = new Dangle('kbcable', 11, LINK, cableLink(0.0042, LINK, '#2f3346'), (f) => {
    f.box(0.013, 0.02, 0.028, 0.003, C.ink, 0, 0, -0.014); f.box(0.0065, 0.014, 0.018, 0.001, '#ffc531', 0, 0, -0.034, METAL);
  }, { stiff: 60, follow: 110, damp: 3.2, exit: new THREE.Vector3(0, -0.4, 0.9) });
  cable.group.position.set(0.004, -0.055, KB.z0 + 0.004);
  const muzzle = anchor(0, 0, KB.z0 - KB.len);
  root.add(body, keys, cable.group, muzzle);
  return {
    root, muzzle, foregrip: anchorOn(root, 0, -0.01, KB.z0 - KB.len + 0.05), parts: { keys, cable: cable.group },
    update(dt) { cable.update(dt); },
    dispose() { cable.dispose(); },
  };
}
/** Колпачок несёт готовые UV атласа: переносим их мимо обычной раскладки. */
function capPut(f: Forge, g: THREE.BufferGeometry, color: string, x: number, y: number, z: number) { f.add(g, color, x, y, z, { glow: FX.keycap + 1.7, phase: (p) => p.z * 2.2 + p.y * 1.5, rawUv: true }); }
function anchorOn(root: THREE.Object3D, x: number, y: number, z: number) { const a = anchor(x, y, z); root.add(a); return a; }
