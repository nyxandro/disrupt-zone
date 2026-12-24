/** Из чего слеплен червь: голова с пятью челюстями и глазами-мониторами, звенья из древнего железа, хвост-вилка. */
import * as THREE from 'three';
import * as F from '../../../../world/props/forms';
import { LENGTH, PLUGS, SEG, SEGS, girth, segAt } from '../../../../../shared/story/levels/cables/worm';
import { WormForge, bulge, METAL, SPINE, type Opt, type WormBone } from './forge';
import type { WormCell } from './art';
import { LIT } from './skin';

export const C = { ink: '#10143a', deep: '#1c2358', frame: '#3d4a9c', steel: '#a9b8ee', beige: '#e6d5a8', cream: '#fff0c8', tan: '#a98f5a', brown: '#6b5a34', grey: '#c4cbe0', green: '#157a48', amber: '#ffb04a', red: '#e0283c', flesh: '#7a1638', fleshLit: '#c42a55', gold: '#ffc65a', white: '#f4f7ff' } as const;
const CORDS = ['#1fa8c8', '#d8347e', '#58b832', '#f0862a', '#7a5cf0', '#2a3a9c', '#e6d5a8', '#c3202e'] as const;
const PI = Math.PI, HALF = PI / 2, UP = [-HALF, 0, 0] as const, ALONG = [HALF, 0, 0] as const;
const ring = (R: number, r: number, seg = 20, rad = 5) => F.form(`worm-ring${R},${r},${seg},${rad}`, () => new THREE.TorusGeometry(R, r, rad, seg));

/** Кинескоп на теле лицом наружу (вверх): w — ширина, экран показывает бегущий код. */
function tv(f: WormForge, w: number, x: number, y: number, z: number, glow: number, c: string = C.beige): void {
  f.box(w, 0.34, w * 0.84, c, x, y, z, { c: 0.05 }); f.box(w * 0.86, 0.03, w * 0.7, C.ink, x, y + 0.17, z, { c: 0.01 }); f.add(bulge, '#ffffff', x, y + 0.18, z, { live: true, glow, s: [w * 0.78, 1, w * 0.62], rough: 0.25 });
  for (let i = 0; i < 3; i++) f.cyl(0.03, 0.03, 0.03, C.brown, x + w * (0.2 + i * 0.09), y + 0.18, z + w * 0.38, { seg: 6, c: 0 });
}
const TAGS: readonly WormCell[] = ['s1987', 'sTouch', 'sTemp', 'sTodo', 'sVasya', 'sRoot'], DISKS: readonly WormCell[] = ['floppyA', 'floppyB', 'floppyC', 'floppyD'];

/** Одно звено. Оси: z вдоль тела, y — наружу от спины; k — толщина звена относительно обычной. */
function segment(f: WormForge, i: number): void {
  const k = girth(segAt(i)) / 1.75, plug = PLUGS.indexOf(i), kind = i % 4, R = 1.46;
  f.on(i + 1, () => f.in(0, 0, 0, [0, 0, 0], () => {
    f.cyl(1.34, 1.34, 1.02, C.deep, 0, 0, 0, { r: ALONG, seg: 14, c: 0.05, rough: 0.5, metal: 0.4 }); f.add(ring(1.44, 0.075, 22, 5), C.amber, 0, 0, -0.56, { rough: 0.4, metal: 0.3 }); f.add(ring(1.44, 0.075, 22, 5), C.steel, 0, 0, 0.56, METAL);
    for (let n = 0; n < 8; n++) f.round((n / 8) * PI * 2, () => {
      const belly = n === 4, back = n === 0, low = n === 3 || n === 5, q = (i * 5 + n * 3) % 7;
      if (belly && plug >= 0) return;
      if (back) {
        // Плавники — дискеты: в середине тела они выше.
        const grow = 0.62 + 0.42 * Math.sin((PI * (i + 1)) / (SEGS + 1)); f.box(0.96, 0.26, 1.04, C.beige, 0, R, 0, { c: 0.05 }); f.box(0.42, 0.14, 1.0, C.ink, 0, R + 0.17, 0, { c: 0.03 });
        for (let j = 0; j < 2; j++) f.in(0, R + 0.2, -0.24 + j * 0.5, [0.34, 0, 0], () => { const w = 0.92 * grow; f.box(0.07, w, w, ['#1a1f4a', '#c3202e', '#0f7a8a', '#e08a1a'][(i + j) % 4]!, 0, w / 2, 0, { c: 0.012, rough: 0.4 }); for (const s of [-1, 1]) f.pic(DISKS[(i + j) % 4]!, w * 0.96, s * 0.038, w / 2, 0, [0, s * HALF, 0]); });
        return;
      }
      if (belly) { f.box(0.98, 0.2, 1.0, C.frame, 0, R - 0.02, 0, { c: 0.05, ...METAL }); f.pic('hazard', 0.9, 0, R + 0.085, 0.3); f.pic('hazard', 0.9, 0, R + 0.085, -0.3); return; }
      if (low) {
        f.box(0.98, 0.24, 1.0, q > 3 ? C.tan : C.grey, 0, R, 0, { c: 0.05 }); f.pic('vent', 0.8, 0, R + 0.125, 0, UP);
        // Ролики от офисного кресла: ползёт он на них.
        if (plug < 0 && k > 0.6) f.in((n === 3 ? 1 : -1) * 0.18, R + 0.1, 0, [0, 0, 0], () => { f.cyl(0.07, 0.09, 0.22, C.steel, 0, 0.1, 0, { seg: 7, c: 0, ...METAL }); f.box(0.2, 0.1, 0.3, C.ink, 0, 0.24, 0, { c: 0.03 }); for (const s of [-1, 1]) f.cyl(0.2, 0.2, 0.1, C.ink, s * 0.12, 0.36, 0.04, { r: [0, 0, HALF], seg: 12, c: 0.03, rough: 0.3 }); });
        return;
      }
      // Бока: системники, платы, экраны и решётки вперемешку; кое-где панель потеряна — видно кабели.
      const side = (kind + n) % 4;
      if (q === 6) { f.box(0.3, 0.1, 1.0, C.steel, -0.34, R - 0.04, 0, { c: 0.02, ...METAL }); f.box(0.3, 0.1, 1.0, C.steel, 0.34, R - 0.04, 0, { c: 0.02, ...METAL }); return; }
      if (side === 0) { f.box(1.02, 0.28, 1.04, C.beige, 0, R, 0, { c: 0.05 }); f.pic('pc', 0.92, 0, R + 0.145, 0); for (let j = 0; j < 3; j++) f.box(0.07, 0.03, 0.05, C.amber, -0.36 + j * 0.13, R + 0.155, 0.43, { c: 0, glow: LIT.accent + 3 }); }
      else if (side === 1) { f.box(1.0, 0.14, 1.04, C.green, 0, R - 0.04, 0, { c: 0.02 }); f.pic('pcb', 0.98, 0, R + 0.035, 0); for (const [x, z, w, d] of [[-0.24, -0.2, 0.3, 0.24], [0.22, 0.16, 0.24, 0.36], [-0.2, 0.28, 0.22, 0.2]] as const) f.box(w, 0.12, d, C.ink, x, R + 0.08, z, { c: 0.015, rough: 0.3 }); for (let j = 0; j < 3; j++) f.cyl(0.055, 0.055, 0.2, ['#2a5ad0', '#d08a2a', '#2a5ad0'][j]!, 0.3 - j * 0.13, R + 0.12, -0.34, { seg: 7, c: 0.01 }); }
      else if (side === 2) tv(f, 1.02, 0, R + 0.02, 0, (n < 4 ? LIT.codeA : LIT.codeB) + 1.5, n % 2 ? C.beige : C.cream);
      else { f.box(1.0, 0.26, 1.02, C.grey, 0, R, 0, { c: 0.05 }); f.pic('vent', 0.86, 0, R + 0.135, -0.2); f.pic('vent', 0.86, 0, R + 0.135, 0.26); }
      if (q === 1 || q === 4) f.pic(TAGS[(i + n) % 6]!, 0.62, 0.04, R + (side === 2 ? 0.2 : 0.16), side === 2 ? 0.43 : -0.36, [-HALF, 0, 0.12 - (q - 1) * 0.07]);
    });
    if (plug >= 0) f.round(PI, () => {
      // Разъём под крышкой: сюда бьют, пока он заморожен.
      f.box(1.5, 0.34, 1.3, C.steel, 0, R - 0.04, 0, { c: 0.08, ...METAL }); f.box(1.22, 0.06, 1.02, C.ink, 0, R + 0.14, 0, { c: 0.03 }); f.pic('socket', 1.0, 0, R + 0.176, 0, UP, { glow: LIT.plug + 3.2 }); for (const x of [-0.66, 0.66]) for (const z of [-0.54, 0.54]) f.cyl(0.07, 0.07, 0.07, C.gold, x, R + 0.15, z, { seg: 6, c: 0.01, ...METAL });
      const lid = f.bone(`lid${plug}`, 0, R + 0.2, -0.62); f.on(lid, () => { f.box(1.42, 0.13, 1.28, '#ffc928', 0, 0.06, 0.62, { c: 0.05 }); f.pic('lid', 1.16, 0, 0.13, 0.62); f.box(1.5, 0.12, 0.12, C.ink, 0, 0.02, 0, { c: 0.03 }); for (const s of [-1, 1]) f.box(0.16, 0.2, 0.22, C.ink, s * 0.5, 0.06, 1.24, { c: 0.03 }); });
    });
    // Лёд нарастает на рёбрах.
    for (let n = 0; n < 9; n++) { const a = n * 0.72 + i * 1.9; f.round(a, () => f.crystal(0, 1.5, ((n * 7) % 5) * 0.2 - 0.4, [Math.sin(n * 2.1) * 0.3, 0.55 + ((n * 3 + i) % 5) * 0.16, Math.cos(n * 1.7) * 0.32], 0.11 + (n % 3) * 0.035)); }
  }, k));
}

/** Гибкое нутро: сердцевина и четырнадцать кабелей, прихваченных к звеньям. */
function cables(f: WormForge): void {
  f.flex(() => {
    const from = 3, to = LENGTH - 2.4, steps = 58, at = (n: number) => from + ((to - from) * n) / steps;
    const skin = (N: number, radius: (d: number) => number, off: (d: number) => readonly [number, number], color: string, o: Opt) => {
      const g = new THREE.CylinderGeometry(1, 1, 1, N, steps, true).rotateX(-HALF), p = g.getAttribute('position'), nr = g.getAttribute('normal');
      for (let i = 0; i < p.count; i++) { const d = at(Math.round((p.getZ(i) + 0.5) * steps)), r = radius(d), [x, y] = off(d); nr.setXYZ(i, p.getX(i), p.getY(i), 0); p.setXYZ(i, x + p.getX(i) * r, y + p.getY(i) * r, d); }
      f.add(g, color, 0, 0, 0, o);
    };
    skin(10, (d) => girth(d) * 0.66, () => [0, 0], '#141a4a', { glow: LIT.cable + 0.2, rough: 0.1 });
    for (let c = 0; c < 14; c++) { const a = (c / 14) * PI * 2, w = 0.15 + ((c * 5) % 4) * 0.028; skin(6, (d) => w * (girth(d) / 1.75) * (0.9 + 0.1 * Math.sin(d * 3 + c)), (d) => { const k = girth(d) / 1.75, sag = 0.1 * Math.cos(((d - segAt(0)) / SEG) * PI * 2 + PI), q = a + 0.16 * Math.sin(d * 0.55 + c * 1.7), r = (1.2 + sag + 0.05 * Math.sin(c * 2.3)) * k; return [Math.sin(q) * r, Math.cos(q) * r]; }, CORDS[(c * 3) % 8]!, { glow: LIT.cable + 1.2, rough: (c * 0.37) % 1 }); }
  });
}

/** Лепесток челюсти: снаружи клавиатура, внутри дёсны, по краям зубы-штыри. */
function jaw(f: WormForge, n: number): void {
  const L = 2.35, wide = (v: number) => 1.02 * (1 - v ** 2.1) + 0.12, arc = (v: number) => -0.5 * v * v * L * 0.62;
  const sheet = (out: boolean) => { const g = new THREE.PlaneGeometry(1, 1, 5, 7), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) + 0.5, w = wide(v), a = (u * w) / 1.75; p.setXYZ(i, Math.sin(a) * 1.75, (Math.cos(a) - 1) * 1.75 + arc(v) + (out ? 0.1 : -0.1) * (1 - 0.6 * v), -v * L); } if (!out) { const x = g.index!; for (let i = 0; i < x.count; i += 3) { const q = x.getX(i + 1); x.setX(i + 1, x.getX(i + 2)); x.setX(i + 2, q); } } g.computeVertexNormals(); return g; };
  f.add(sheet(true), C.beige, 0, 0, 0, { pic: n % 2 ? 'keys' : 'keysB', rough: 0.5 }); f.add(sheet(false), C.flesh, 0, 0, 0, { rough: 0.25, glow: LIT.throat + 0.35 });
  // Толщина по кромке, рёбра и жилы на дёснах.
  for (const s of [-1, 1]) { const rim = Array.from({ length: 6 }, (_, i) => { const v = i / 5, a = (s * wide(v)) / 1.75; return [Math.sin(a) * 1.75, (Math.cos(a) - 1) * 1.75 + arc(v), -v * L] as const; }); f.tube(rim, 0.1, C.brown, { seg: 9, rad: 5 }); for (let i = 1; i < 6; i++) { const v = i / 5.6, a = (s * wide(v)) / 1.75; f.cyl(0.012, 0.075, 0.42 - v * 0.12, C.white, Math.sin(a) * 1.72, (Math.cos(a) - 1) * 1.75 + arc(v) - 0.2, -v * L, { seg: 5, c: 0, r: [PI - 0.35, 0, s * 0.35], ...METAL }); } }
  for (const x of [-0.36, 0, 0.36]) f.tube([[x, -0.12, -0.1], [x * 0.8, arc(0.4) - 0.13, -L * 0.4], [x * 0.35, arc(0.8) - 0.1, -L * 0.8]], 0.035, C.fleshLit, { seg: 6, rad: 4, glow: LIT.throat + 1.1 });
  // Клык — штырь от вилки, у основания поршень.
  for (const s of [-1, 1]) f.cyl(0.05, 0.085, 0.62, C.gold, s * 0.1, arc(1) - 0.16, -L - 0.14, { r: [-HALF - 0.75, 0, 0], seg: 7, c: 0.02, ...METAL }); f.box(0.5, 0.2, 0.3, C.ink, 0, arc(0.96), -L * 0.97, { c: 0.05, r: [0.4, 0, 0] }); f.cyl(0.1, 0.1, 0.9, C.steel, 0, 0.26, -0.1, { r: [HALF - 0.12, 0, 0], seg: 8, ...METAL }); f.box(0.62, 0.26, 0.34, C.frame, 0, 0.12, 0.06, { c: 0.06, ...METAL });
}

/** Монитор-глаз лицом в -Z. */
function eye(f: WormForge, w: number, hat: boolean): void {
  const h = w * 0.8; f.box(w, h, w * 0.3, C.beige, 0, 0, 0, { c: 0.07 }); f.box(w * 0.82, h * 0.8, w * 0.36, C.tan, 0, 0, w * 0.28, { c: 0.09 }); f.box(w * 0.5, h * 0.5, w * 0.22, C.beige, 0, 0, w * 0.52, { c: 0.06 }); f.box(w * 0.88, h * 0.82, 0.04, C.ink, 0, h * 0.03, -w * 0.15, { c: 0.01 });
  f.add(bulge, '#ffffff', 0, h * 0.03, -w * 0.17, { live: true, glow: LIT.eye + 1.9, r: [-HALF, 0, PI], s: [w * 0.8, 1, h * 0.74], rough: 0.2 }); for (let i = 0; i < 3; i++) f.box(0.07, 0.045, 0.03, C.amber, w * (0.14 + i * 0.1), -h * 0.44, -w * 0.16, { c: 0, glow: LIT.accent + 3 });
  // Козырёк-бровь.
  f.box(w * 1.06, 0.1, w * 0.3, C.brown, 0, h * 0.54, -w * 0.12, { c: 0.03, r: [0.2, 0, 0] });
  if (!hat) return;
  f.in(0.1, h * 0.56, 0.05, [0, 0, -0.16], () => { f.add(ring(0.42, 0.13, 14, 6), C.white, 0, 0.05, 0, { r: ALONG, rough: 1 }); f.cyl(0.08, 0.44, 0.62, C.red, 0.02, 0.36, 0, { seg: 12, rough: 0.9 }); f.cyl(0.03, 0.12, 0.42, C.red, 0.2, 0.72, 0, { seg: 9, rough: 0.9, r: [0, 0, -0.95] }); f.puff(0.26, 0.26, 0.26, C.white, 0.42, 0.66, 0, { p: 2.1, rough: 1 }); });
}

function head(f: WormForge): void {
  // Оси головы: нос в -Z, кость стоит в HEAD_AT.
  f.on(0, () => {
    f.cyl(1.52, 1.72, 1.7, C.deep, 0, 0, 0.85, { r: ALONG, seg: 18, c: 0.08, rough: 0.5, metal: 0.3 }); f.add(ring(1.72, 0.17, 26, 7), C.steel, 0, 0, 0.02, METAL); f.add(ring(1.58, 0.1, 24, 6), C.amber, 0, 0, 1.66, { rough: 0.4 });
    for (let n = 0; n < 10; n++) f.round((n / 10) * PI * 2, () => { f.box(0.98, 0.24, 1.36, n % 3 === 1 ? C.tan : n % 3 ? C.beige : C.cream, 0, 1.72, 0.84, { c: 0.06, r: [0.08, 0, 0] }); f.pic(n % 2 ? 'keys' : 'pc', 0.86, 0, 1.86, 0.84, [-HALF + 0.08, 0, 0]); if (n % 2) f.box(0.5, 0.1, 0.1, C.amber, 0, 1.86, 0.28, { c: 0.02, glow: LIT.accent + 3 }); });
    // Глотка воронкой внутрь.
    f.add(F.form('worm-throat', () => new THREE.LatheGeometry([[0.18, 1.6], [0.55, 1.5], [0.8, 1.0], [1.08, 0.5], [1.46, 0.05], [1.62, -0.06]].map(([r, z]) => new THREE.Vector2(r, -z!)), 20).rotateX(-HALF)), C.flesh, 0, 0, 0, { rough: 0.2, glow: LIT.throat + 0.7, s: [1, 1, 1] }); f.puff(0.7, 0.7, 0.3, '#ffd76a', 0, 0, 1.36, { p: 2.2, glow: LIT.throat + 3 });
    const teeth = (name: string, z: number, R: number, n: number, s: number, c: string) => { const b = f.bone(name, 0, 0, z); f.on(b, () => { f.add(ring(R + 0.08, 0.07, 22, 5), C.ink, 0, 0, 0, METAL); for (let i = 0; i < n; i++) f.round((i / n) * PI * 2, () => { f.box(0.26 * s, 0.4 * s, 0.24 * s, i % 4 === 0 ? C.red : c, 0, R - 0.16 * s, -0.05, { c: 0.05, r: [0.4, 0, 0] }); f.cyl(0.01, 0.07 * s, 0.26 * s, C.steel, 0, R - 0.44 * s, -0.12, { seg: 5, c: 0, r: [PI - 0.3, 0, 0], ...METAL }); }); }); };
    teeth('ringA', 0.02, 1.42, 13, 1, C.white); teeth('ringB', 0.5, 1.02, 10, 0.8, C.beige);
    for (let n = 0; n < 5; n++) f.round((n / 5) * PI * 2 + PI / 5, () => { const b = f.bone(`jaw${n}`, 0, 1.62, 0); f.on(b, () => jaw(f, n)); });
    // Глаза: главный наверху, два по скулам, два мелких под ними.
    for (const [n, a, w, R] of [[0, 0, 1.5, 2.62], [1, -1.12, 1.08, 2.4], [2, 1.12, 1.08, 2.4], [3, -1.95, 0.72, 2.2], [4, 1.95, 0.72, 2.2]] as const) { f.round(a, () => { f.tube([[0, 1.7, 1.1], [0, R - 0.5, 1.2], [0, R - 0.1, 0.75]], 0.13, C.steel, { seg: 7, rad: 7, ...METAL }); f.tube([[0.12, 1.7, 1.3], [0.2, R - 0.3, 1.45], [0.1, R, 0.85]], 0.05, CORDS[n], { seg: 7, rad: 5 }); }); const b = f.bone(`eye${n}`, Math.sin(a) * R, Math.cos(a) * R, 0.46, [0, 0, -a * (n > 2 ? 0.5 : 0.34)]); f.on(b, () => eye(f, w, n === 0)); }
    for (const s of [-1, 1]) { const b = f.bone(s < 0 ? 'antL' : 'antR', s * 0.62, 1.8, 1.1, [0, 0, -s * 0.34]); f.on(b, () => { f.tube([[0, 0, 0], [0, 0.9, 0.1], [s * 0.12, 1.7, -0.1], [s * 0.3, 2.3, -0.7]], 0.05, C.ink, { seg: 12, rad: 5 }); f.puff(0.24, 0.24, 0.24, C.amber, s * 0.3, 2.32, -0.74, { p: 2.1, seg: 2, glow: LIT.accent + 5 }); }); }
    for (let n = 0; n < 12; n++) f.round(n * 0.55, () => f.crystal(0, 1.8, 0.3 + (n % 4) * 0.35, [Math.sin(n) * 0.3, 0.7 + (n % 3) * 0.3, -0.4], 0.14));
  });
}

/** Хвост: евровилка размером с холодильник. */
function tail(f: WormForge): void {
  const n = SPINE.length - 1;
  f.on(n, () => { f.cyl(0.3, 0.5, 0.7, C.ink, 0, 0, -0.5, { r: ALONG, seg: 12, c: 0.04 }); for (let i = 0; i < 4; i++) f.add(ring(0.42 - i * 0.03, 0.06, 14, 5), C.steel, 0, 0, -0.75 + i * 0.16, METAL); f.puff(1.24, 1.24, 1.1, C.white, 0, 0, 0.36, { p: 5, seg: 4, rough: 0.35 }); f.cyl(0.6, 0.6, 0.3, C.white, 0, 0, 0.95, { r: ALONG, seg: 18, rough: 0.35 }); f.pic('sTemp', 0.8, 0, 0.625, 0.3); for (const s of [-1, 1]) { f.cyl(0.11, 0.11, 0.85, C.gold, s * 0.27, 0, 1.45, { r: ALONG, seg: 10, ...METAL }); f.puff(0.22, 0.22, 0.16, C.gold, s * 0.27, 0, 1.88, { p: 2.2, seg: 2, ...METAL }); f.box(0.14, 0.4, 0.4, C.steel, s * 0.62, 0, 0.7, { c: 0.03, ...METAL }); } });
}

export interface WormModel { geometry: THREE.BufferGeometry; bones: readonly WormBone[]; index: ReadonlyMap<string, number>; triangles: number }
let model: WormModel | null = null;
/** Лепится один раз: у боя и у тени, что мелькает в шахте, одна геометрия. */
export function wormModel(): WormModel {
  if (model) return model;
  const f = new WormForge();
  cables(f); for (let i = 0; i < SEGS; i++) segment(f, i); head(f); tail(f);
  return (model = { geometry: f.bake(), bones: f.bones, index: new Map(f.bones.map((b, i) => [b.name, i])), triangles: f.triangles });
}
