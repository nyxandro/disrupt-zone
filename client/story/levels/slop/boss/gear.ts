/** Жёсткие детали Шестипалого: глаз с веками, бровь и рот на ладони, ногти, манжета с запонкой, часы, грибы на рукаве, кольца-мишени. */
import * as THREE from 'three';
import { FINGERS } from '../../../../../shared/story/levels/slop/hand';
import { canvasTexture } from '../../../../gfx/kit';
import { FAT } from '../../../../world/props/paint';
import { GLOW, METAL, TechForge } from '../../../mobs/tech/forge';
import { seeded } from '../flesh';
import { PALM, SLEEVE, extra, joint, restPose, type Extra } from './rig';

const SKIN = '#ffb48c', LID = '#f58e74', INK = '#24103a', WHITE = '#fffaf0', GOLD = '#ffc23a';
/** Полушарие: верх — для верхнего века, низ — для нижнего. */
const half = (r: number, up: boolean) => new THREE.SphereGeometry(r, 18, 6, 0, Math.PI * 2, up ? 0 : Math.PI / 2, Math.PI / 2);
/** Шапочка шара, смотрящая в -Z. */
const cap = (r: number, angle: number) => new THREE.SphereGeometry(r, 20, 4, 0, Math.PI * 2, 0, angle).rotateX(-Math.PI / 2);

function eyeball(f: TechForge, r: number, iris: number): void {
  f.ball(r, WHITE, 0, 0, 0, { rough: 0.08 }, r > 0.8 ? 22 : 16);
  f.add(cap(r * 1.004, iris * 1.12), INK, 0, 0, 0, { rough: 0.1 }).add(cap(r * 1.01, iris), '#ffffff', 0, 0, 0, { rough: 0.1, glow: GLOW.accent + 0.55 }).add(cap(r * 1.017, iris * 0.52), INK, 0, 0, 0, { rough: 0.05 });
  f.ball(r * 0.15, '#ffffff', -r * 0.2, r * 0.26, -r * 0.94, { glow: 2 }, 8).ball(r * 0.07, '#ffffff', r * 0.16, -r * 0.2, -r * 0.96, { glow: 1.6 }, 6);
  // Лопнувшие сосуды: не спал, считал.
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4, at = (t: number, d: number) => [Math.sin(t) * Math.cos(a + d) * r * 1.004, Math.sin(t) * Math.sin(a + d) * r * 1.004, -Math.cos(t) * r * 1.004]; f.tube([at(1.35, 0), at(1.12, 0.12), at(0.95, -0.05), at(0.8, 0.06)], r * 0.011, '#ff5a6a', { rough: 0.2 }, 3, 3); }
}

const PARTS: Partial<Record<Extra, (f: TechForge) => void>> = {
  // Провода: рукой управляли по кабелю. Видны, только когда она оторвалась.
  wires: (f) => {
    const wires = ['#ff3f6a', '#3fd8ff', '#ffd23f', '#8a4bff', '#5fe07a', '#ff8a2a', '#e8e4ff'], r = seeded(31);
    wires.forEach((c, i) => { const a = i * 0.9, x = Math.cos(a) * 0.85, z = Math.sin(a) * 0.6, dx = (r() - 0.5) * 1.1, dz = (r() - 0.5) * 1.1, l = 1.1 + r() * 1.3; f.tube([[x, 0, z], [x + dx * 0.4, -0.2 - l * 0.45, z + dz * 0.4], [x + dx, -0.1 - l, z + dz]], 0.1, c, { rough: 0.4 }, 7, 5); f.box(0.26, 0.34, 0.2, 0.04, i % 2 ? '#2a2745' : '#e8e4f0', x + dx, -0.2 - l, z + dz, { rough: 0.4 }).box(0.16, 0.14, 0.1, 0, GOLD, x + dx, -0.43 - l, z + dz, METAL); });
  },
  eye: (f) => eyeball(f, 0.94, 0.62),
  lidT: (f) => { f.add(half(1.02, true), LID, 0, 0, 0, { rough: 0.5 }); f.add(new THREE.TorusGeometry(1.02, 0.06, 6, 30, Math.PI).rotateX(-Math.PI / 2), '#d8604f', 0, 0, 0, { rough: 0.5 }); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.1, s = Math.sin(a), c = -Math.cos(a); f.tube([[s * 1.02, 0, c * 1.02], [s * 1.2, 0.03, c * 1.2], [s * 1.36, 0.2, c * 1.3]], 0.034, INK, { rough: 0.4 }, 4, 5); } },
  lidB: (f) => { f.add(half(1.0, false), '#ff9c80', 0, 0, 0, { rough: 0.5 }); },
  brow: (f) => { const r = seeded(5); f.tube([[-1.15, -0.16, 0.14], [-0.5, 0.1, -0.04], [0.5, 0.1, -0.04], [1.15, -0.16, 0.14]], 0.17, '#4a1f2a', { rough: 0.9, sz: 0.8 }, 16, 8); for (let i = 0; i < 26; i++) { const k = i / 25 * 2 - 1; f.add(new THREE.ConeGeometry(0.07, 0.42 + r() * 0.16, 5), i % 3 ? '#4a1f2a' : '#6a2f38', k * 1.12, 0.12 - k * k * 0.2, -0.05 + k * k * 0.16, { rx: -0.35 + r() * 0.3, rz: -k * 0.9 + (r() - 0.5) * 0.5, rough: 0.9 }); } },
  mouth: (f) => {
    f.add(new THREE.SphereGeometry(1, 22, 12), '#4a0f2a', 0, 0, 0.18, { sx: 0.92, sy: 0.68, sz: 0.3, rough: 0.6 });
    f.add(new THREE.TorusGeometry(1, 0.2, 7, 28), '#e0405e', 0, 0, -0.06, { sx: 0.98, sy: 0.74, rough: 0.28 }); f.add(new THREE.SphereGeometry(1, 14, 8), '#ff6f8f', 0, -0.42, -0.1, { sx: 0.5, sy: 0.2, sz: 0.24, rough: 0.35 });
    for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.225, y = Math.sqrt(Math.max(0, 1 - (x / 0.92) ** 2)); f.box(0.2, 0.26, 0.13, 0.04, i === 4 ? GOLD : WHITE, x, y * 0.6 - 0.1, -0.14, { rough: 0.15, metal: i === 4 ? 0.8 : 0, rz: (i % 2 ? 1 : -1) * 0.05 }); if (i > 0 && i < 6 && i !== 2) f.box(0.17, 0.2, 0.12, 0.04, WHITE, x, -y * 0.6 + 0.08, -0.12, { rough: 0.15 }); }
  },
};
for (const s of ['L', 'R'] as const) {
  PARTS[`stalk${s}`] = (f) => { f.tube([[0, 0, -0.5], [0.05, 0.02, 0.4], [0, 0, 1.0]], 0.27, SKIN, { rough: 0.5 }, 10, 10); for (let i = 0; i < 4; i++) f.add(new THREE.TorusGeometry(0.28, 0.045, 6, 16), '#f08a70', 0.03, 0.01, 0.05 + i * 0.24, { rough: 0.6 }); };
  PARTS[`ball${s}`] = (f) => eyeball(f, 0.56, 0.66);
  PARTS[`cap${s}`] = (f) => { f.add(half(0.62, true), LID, 0, 0, 0, { rough: 0.5 }); f.add(new THREE.TorusGeometry(0.62, 0.045, 6, 24, Math.PI).rotateX(-Math.PI / 2), INK, 0, 0, 0, { rough: 0.5 }); };
}

function palm(f: TechForge): void {
  // Манжета: свежая, накрахмаленная.
  const ring = (r0: number, y0: number, r1: number, y1: number, color: string, o = {}) => f.add(new THREE.CylinderGeometry(r1, r0, y1 - y0, 40, 2, true), color, 0, (y0 + y1) / 2, 0, { sx: 1.12, sz: 0.84, rough: 0.75, ...o });
  ring(1.64, -1.62, 1.6, -0.42, '#ffffff'); for (const y of [-0.42, -1.62]) f.add(new THREE.TorusGeometry(1.59, 0.075, 7, 44).rotateX(Math.PI / 2), '#ffffff', 0, y, 0, { sx: 1.12, sz: 0.84, rough: 0.7 });
  f.add(new THREE.TorusGeometry(1.625, 0.018, 4, 44).rotateX(Math.PI / 2), '#b0a8d8', 0, -0.6, 0, { sx: 1.12, sz: 0.84 }); f.add(new THREE.TorusGeometry(1.645, 0.018, 4, 44).rotateX(Math.PI / 2), '#b0a8d8', 0, -1.42, 0, { sx: 1.12, sz: 0.84 });
  f.add(new THREE.CylinderGeometry(1.5, 1.5, 0.06, 32), '#3a1030', 0, -1.4, 0, { sx: 1.12, sz: 0.84, rough: 0.9 });
  // Запонка «6» — с тыльной стороны и с ладонной.
  for (const s of [-1, 1]) { f.drum(0.36, 0.2, GOLD, 0.62, -0.86, s * 1.34, METAL, 22); f.add(new THREE.TorusGeometry(0.13, 0.045, 7, 16), INK, 0.62, -0.92, s * 1.45, { rough: 0.3 }); f.tube([[0.62 - s * 0.13, -0.91, s * 1.45], [0.62 - s * 0.1, -0.73, s * 1.45], [0.62 + s * 0.06, -0.63, s * 1.45]], 0.045, INK, { rough: 0.3 }, 6, 6); }
  // Часы: растаявшие, на тринадцать.
  f.add(new THREE.TorusGeometry(1.4, 0.15, 6, 40).rotateX(Math.PI / 2), '#7a2a5a', 0, 0.05, 0, { sx: 1.14, sz: 0.82, sy: 1.7, rough: 0.6 }); f.drum(0.66, 0.24, GOLD, 0, 0.07, 1.2, METAL, 26).drum(0.55, 0.05, '#fff6e0', 0, 0.07, 1.33, { rough: 0.2 }, 26); f.ball(0.3, GOLD, 0.12, -0.55, 1.26, { ...METAL, sy: 1.5, sz: 0.3 }, 12);
  for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283; f.box(0.045, i ? 0.09 : 0.15, 0.02, 0, INK, Math.sin(a) * 0.45, 0.07 + Math.cos(a) * 0.45, 1.365, { rz: -a }); } f.box(0.05, 0.36, 0.03, 0, '#e0245e', 0.06, 0.21, 1.375, { rz: -0.4 }).box(0.05, 0.26, 0.03, 0, INK, -0.1, 0.14, 1.37, { rz: 0.9 });
  // Пластырь после прошлой версии.
  f.box(1.0, 0.34, 0.08, 0.05, '#ffe0b8', -1.35, 1.15, 0.86, { rz: 0.5, ry: -0.35, rough: 0.8 }).box(0.36, 0.3, 0.1, 0.04, '#fff6e6', -1.35, 1.15, 0.88, { rz: 0.5, ry: -0.35, rough: 0.9 });
}

/** Грибы и мох на рукаве: пиджак давно не чистили. */
function moss(f: TechForge, i: number): void {
  const r = seeded(i * 77 + 3);
  for (let k = 0; k < 3; k++) {
    const a = r() * 6.283, R = 1.98, x = Math.sin(a) * R, z = Math.cos(a) * R, y = (r() - 0.5) * 1.1, s = 0.3 + r() * 0.34;
    f.ball(0.5 + r() * 0.3, k % 2 ? '#6fd03a' : '#3fb86a', x * 0.96, y, z * 0.96, { sy: 0.7, sx: Math.abs(Math.cos(a)) * 0.7 + 0.35, sz: Math.abs(Math.sin(a)) * 0.7 + 0.35, rough: 1 }, 10);
    if (r() > 0.35) { const tip: [number, number, number] = [x * (1 + s * 0.6), y + s * 1.1, z * (1 + s * 0.6)]; f.tube([[x * 0.95, y, z * 0.95], [x * (1 + s * 0.35), y + s * 0.3, z * (1 + s * 0.35)], tip], s * 0.24, '#fff0d8', { rough: 0.7 }, 4, 6); f.add(new THREE.SphereGeometry(s * 0.95, 11, 4, 0, 6.284, 0, 1.5), ['#ff3f7a', '#ff9a2a', '#8a3ff0', '#19cfc0'][(i + k) % 4], tip[0], tip[1] - s * 0.1, tip[2], { sy: 0.75, rough: 0.2 }); for (let q = 0; q < 4; q++) f.ball(s * 0.15, '#fff6e6', tip[0] + Math.cos(q * 1.6) * s * 0.55, tip[1] + s * 0.42, tip[2] + Math.sin(q * 1.6) * s * 0.55, { sy: 0.5 }, 5); }
  }
}

/** Всё жёсткое одним куском: место в позе покоя и по одной кости на вершину. */
const baked = new Map<boolean, THREE.BufferGeometry>();
/** lite — без мелочи, которой издали не видно. */
export function handGear(lite: boolean): THREE.BufferGeometry {
  const ready = baked.get(lite); if (ready) return ready;
  const rest = restPose(), list: [number, THREE.BufferGeometry][] = [], put = (bone: number, make: (f: TechForge) => void) => { const f = new TechForge(); make(f); list.push([bone, f.bake().applyMatrix4(rest[bone])]); };
  put(PALM, palm);
  for (const k in PARTS) if (!lite || /^(eye|lid|brow|mouth)/.test(k)) put(extra(k as Extra), PARTS[k as Extra]!);
  // Ногти: игровая подсветка, у лишнего — чёрный обломанный.
  FINGERS.forEach((q, n) => put(joint(n, 2), (f) => { const r = q.r[2], l = q.len[2]; f.add(new THREE.SphereGeometry(1, 12, 7), n === 5 ? '#24103a' : '#ffffff', 0, l * 0.86, r * 0.66, { sx: r * 0.7, sy: r * 1.05, sz: r * 0.42, rx: -0.1, rough: n === 5 ? 0.3 : 0.12, glow: n === 5 ? 0 : GLOW.rainbow + 0.22, phase: n === 5 ? undefined : (p) => p.x * 0.35 + n * 0.17 }); f.add(new THREE.TorusGeometry(r * 0.72, r * 0.09, 4, 16), n === 5 ? '#6a2fd0' : '#f0705f', 0, l * 0.8, r * 0.7, { sy: 1.3, rough: 0.6 }); if (n === 5) f.add(new THREE.ConeGeometry(r * 0.3, r * 0.7, 4), '#24103a', r * 0.2, l + r * 0.75, r * 0.6, { rz: -0.4 }); }));
  if (!lite) for (let i = 1; i < 6; i++) put(SLEEVE + i, (f) => moss(f, i));
  // Заплата на локте.
  if (!lite) put(SLEEVE + 4, (f) => { f.ball(1, '#c97a3a', 0, 0.5, 1.72, { sx: 0.95, sy: 1.1, sz: 0.36, rough: 0.9 }, 16); for (let i = 0; i < 14; i++) { const a = i * 0.449; f.box(0.2, 0.05, 0.05, 0, '#ffe6b0', Math.cos(a) * 0.8, 0.5 + Math.sin(a) * 0.93, 1.93 - Math.abs(Math.sin(a)) * 0.03, { rz: a }); } });
  const n = list.reduce((s, [, g]) => s + g.getAttribute('position').count, 0), g = new THREE.BufferGeometry(), bone = new Uint8Array(n * 4), weight = new Uint8Array(n * 4), idx: number[] = [];
  for (const [k, w] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3], ['aMat', 3]] as const) { const a = new Float32Array(n * w); let o = 0; for (const [, p] of list) { a.set(p.getAttribute(k).array as Float32Array, o); o += p.getAttribute(k).array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, w)); }
  let v = 0; for (const [b, p] of list) { const c = p.getAttribute('position').count; for (let i = v; i < v + c; i++) { bone[i * 4] = b; weight[i * 4] = 255; } for (let i = 0; i < p.index!.count; i++) idx.push(p.index!.getX(i) + v); v += c; }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(bone, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4, true)); g.setIndex(idx);
  baked.set(lite, g); return g;
}

/** Кольцо-мишень: золотой обод и по медальону-мишени спереди и сзади. Радиус пальца — единица, ось — Y. */
export function ringShape(lite: boolean): THREE.BufferGeometry {
  const f = new TechForge(); f.add(new THREE.TorusGeometry(1.12, 0.2, lite ? 5 : 8, lite ? 14 : 26).rotateX(Math.PI / 2), '#ffffff', 0, 0, 0);
  if (!lite) f.add(new THREE.TorusGeometry(1.1, 0.07, 4, 26).rotateX(Math.PI / 2), '#ffffff', 0, 0.2, 0).add(new THREE.TorusGeometry(1.1, 0.07, 4, 26).rotateX(Math.PI / 2), '#ffffff', 0, -0.2, 0);
  for (const s of [-1, 1]) { f.drum(0.58, 0.18, '#ffffff', 0, 0, s * 1.2, {}, lite ? 12 : 24); f.drum(0.44, 0.2, '#7a1020', 0, 0, s * 1.23, {}, lite ? 12 : 22); f.drum(0.28, 0.22, '#ffffff', 0, 0, s * 1.26, {}, lite ? 10 : 18); f.drum(0.13, 0.24, '#7a1020', 0, 0, s * 1.29, {}, lite ? 8 : 12); }
  if (!lite) for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39; f.ball(0.1, '#ffffff', Math.sin(a) * 1.28, 0, Math.cos(a) * 1.28, {}, 6); }
  const g = f.bake(); g.deleteAttribute('uv'); g.deleteAttribute('aMat'); return g;
}
/** Цифры над горящим кольцом и «!» над лишним пальцем: шесть клеток в ряд. */
export const digits = () => canvasTexture(768, 128, (g) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (let i = 0; i < 6; i++) { const x = i * 128 + 64; g.fillStyle = i < 5 ? '#e0245e' : '#4f9a00'; g.beginPath(); g.arc(x, 64, 56, 0, 7); g.fill(); g.lineWidth = 9; g.strokeStyle = '#ffffff'; g.stroke(); g.font = `900 84px ${FAT}`; g.fillStyle = '#ffffff'; g.fillText(i < 5 ? String(i + 1) : '!', x, 69); } });
