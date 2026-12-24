/** Даль и низ: гроздья кубов под островами, исполинские обломки операционной системы, провода питания, что ведут к директору. */
import * as THREE from 'three';
import type { Builder } from '../../../world/props/build';
import { rod } from '../../../world/props/factoryKit';
import * as F from '../../../world/props/forms';
import type { Decor } from '../../../world/looks/types';
import { DESK, HOLOS, HOME, KEYS, TRAIN, Y } from '../../../../shared/story/levels/core/layout';
import { ISLES } from '../../../../shared/story/levels/core/plan';
import { P, build, fill, paper, seeded, text } from './pal';
import { lit } from './screens';

/** Чем набраны гроздья под островом: у воспоминаний — их цвет, вперемешку с серым. */
const TONES: Record<string, readonly string[]> = {
  white: [P.pale, P.ash, P.white, P.coal, P.ink], grid: [P.ash, P.pale, P.slate], unlit: [P.coal, P.slate, P.ink], dark: [P.coal, P.ink, P.slate, P.blood], paper: [P.pale, P.ash, P.coal, P.ink], desk: [P.coal, P.slate, P.ash, P.ink],
  mint: [P.pink, P.rose, P.mint, P.cream, P.ash], moss: [P.violet, P.magenta, P.coral, '#5a1f8f', P.ash], roof: [P.night, '#47548a', P.brick], marble: [P.marble, P.gold, '#ecd9c6', P.sky],
};
function clusters(b: Builder): void {
  const r = seeded(77);
  for (const isle of ISLES) {
    const tones = TONES[isle.mat] ?? TONES.white, thin = isle.mat === 'grid' || isle.mat === 'unlit' || isle.mat === 'desk';
    if (isle.mat === 'roof') continue;
    for (const [x0, z0, x1, z1] of isle.parts) {
      const w = x1 - x0, d = z1 - z0, n = Math.max(1, Math.round((w * d) / (thin ? 9 : 5.5)));
      for (let i = 0; i < n; i++) {
        const s = Math.min(w, d, thin ? 0.9 + r() * 1.2 : 1.2 + r() * 2.6), x = x0 + s / 2 + r() * Math.max(0, w - s), z = z0 + s / 2 + r() * Math.max(0, d - s), edge = Math.min(x - x0, x1 - x, z - z0, z1 - z) / Math.max(1, Math.min(w, d) / 2);
        const drop = (thin ? 0.2 : 0.5 + edge * 3.4) * (0.4 + r()), h = s * (0.7 + r() * 0.9), y = isle.y - isle.deep - drop - h / 2 + 0.35;
        b.box(s, h, s, tones[Math.floor(r() * tones.length)], x, y, z, { c: 0.07 });
        if (r() > 0.86) b.lamp(F.box(s * 0.98, 0.06, s * 1.01, 0), isle.mat === 'moss' ? P.lime : isle.mat === 'marble' ? P.gold : isle.mat === 'mint' ? P.rose : P.red, 2.4, x, y + h * 0.2, z);
      }
      // Осыпь: мелкие кубики вокруг края, мир крошится.
      for (let i = 0; i < Math.round((w + d) / 5); i++) { const side = Math.floor(r() * 4), s = 0.25 + r() * 0.5, x = side < 2 ? (side ? x1 + 0.4 + r() * 1.6 : x0 - 0.4 - r() * 1.6) : x0 + r() * w, z = side < 2 ? z0 + r() * d : side === 2 ? z0 - 0.4 - r() * 1.6 : z1 + 0.4 + r() * 1.6; b.box(s, s, s, tones[Math.floor(r() * 3)], x, isle.y - 0.9 - r() * 3.6, z, { c: 0.03, r: [r(), r(), r()] }); }
    }
  }
}

/** Стрелка-курсор размером с дом. */
const arrowForm = (key: string, depth: number) => F.form(`core-arrow${key}`, () => {
  const s = new THREE.Shape([[0, 0], [0, -1.62], [0.38, -1.27], [0.63, -1.87], [0.9, -1.75], [0.65, -1.17], [1.15, -1.15]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelOffset: -0.02, bevelSegments: 1 }); g.translate(-0.45, 0.95, -depth / 2); return g;
});
export function cursor(b: Builder, x: number, y: number, z: number, s: number, yaw: number, tilt = 0): void {
  b.in(x, y, z, [0, yaw, tilt], () => { b.add(arrowForm('body', 0.2), P.white, 0, 0, 0, { f: 'gloss' }); b.add(arrowForm('rim', 0.12), P.ink, 0.0, 0.0, -0.01, { s: [1.13, 1.11, 1] }); b.lamp(arrowForm('halo', 0.05), P.red, 1.6, 0, 0, -0.03, { s: [1.18, 1.155, 1] }); }, s);
}
/** Окна, висящие в бездне: сразу видно, чей это дом. */
function windows(b: Builder): void {
  const list: readonly (readonly [number, number, number, number, number, number])[] = [[-34, 9, 74, 13, 0.75, 0], [38, 15, 70, 17, -0.8, 1], [-40, 22, 44, 15, 0.9, 2], [41, 24, 12, 16, -1.2, 3], [-44, 26, 14, 18, 1.1, 4], [40, 10, -40, 15, -1.3, 5], [-52, 18, -76, 19, 1.0, 0], [50, 20, -84, 20, -1.0, 2], [44, 3, 92, 11, -0.6, 4], [-28, -8, 24, 10, 0.5, 3]];
  for (const [x, y, z, w, yaw, n] of list) b.in(x, y, z, [0.05, yaw, (n % 3 - 1) * 0.06], () => { const h = w * 0.625; b.box(w + 0.7, h + 0.7, 0.6, P.ink, 0, 0, -0.32, { c: 0.12 }); b.pic(w, h, lit(`far${n as 0}`), 0, 0, 0); for (let i = 1; i < 4; i++) b.box(w + 0.6, h + 0.6, 0.12, i % 2 ? P.slate : P.coal, -i * 0.9, i * 0.7, -0.6 - i * 1.1, { c: 0.05 }); });
}
/** Башня мусорных мониторов: из таких же растёт и сам директор. */
function pile(b: Builder, x: number, z: number, y0: number, h: number, seed: number): void {
  const r = seeded(seed);
  for (let y = y0; y < y0 + h;) { const s = 2 + r() * 1.6, a = r() * 6.3, ox = (r() - 0.5) * 1.8, oz = (r() - 0.5) * 1.8; b.in(x + ox, y + s * 0.4, z + oz, [0, a, (r() - 0.5) * 0.12], () => { b.box(s * 1.25, s * 0.9, s * 0.8, [P.slate, P.coal, P.ash][Math.floor(r() * 3)], 0, 0, 0, { c: 0.1 }); b.pic(s * 1.05, s * 0.7, lit(`junk${Math.floor(r() * 4) as 0}`), 0, 0.02, s * 0.405); b.box(s * 0.7, s * 0.6, s * 0.5, P.ink, 0, 0, -s * 0.5, { c: 0.1 }); }); y += s * 0.84; }
}
/** Провода питания: тянутся под всей дорогой к северу. Красный пульс по ним гонит живость уровня. */
export const WIRES: readonly (readonly (readonly [number, number, number])[])[] = [
  [[3, -7, 100], [-5, -5.4, 82], [4, -6.4, 62], [-3, -6, 42], [2, -9, 18], [-8, -8, -8], [-2, -5, -34], [6, -4.6, -56], [1, -2.4, -76], [3, -5, -100], [1, -6, -124]],
  [[-6, -9, 100], [6, -8.4, 74], [14, -7.6, 48], [24, -6.6, 30], [26, -5.4, 6], [20, -5, -18], [12, -5, -44], [4, -4.6, -72], [-3, -7, -104], [-1, -6, -125]],
  [[-14, -9, 90], [-18, -9.6, 50], [-30, -7, 16], [-34, -4, -10], [-31, -2.4, -40], [-20, -3.6, -64], [-8, -5.4, -92], [-3, -6, -124]],
];
function wires(b: Builder): void { WIRES.forEach((pts, i) => { b.tube(pts, 0.85 - i * 0.14, P.ink, { seg: 90, rad: 8 }); b.tube(pts.map(([x, y, z]) => [x + 1.1, y - 0.3, z + 0.4]), 0.3, P.slate, { seg: 80, rad: 6 }); }); }

export function coreDecor(): Decor {
  const statics = build(60, 1, (b) => {
    clusters(b); windows(b); wires(b);
    cursor(b, 19, 5, 88, 5, -0.7, 0.2); cursor(b, -26, 4, 60, 7, 0.6, -0.3); cursor(b, -46, 14, -30, 8, 1.3, 0.2); cursor(b, 34, 12, -64, 7, -1.2, -0.2); cursor(b, 24, -8, 60, 6, -0.4, 0.5);
    // Колонны мониторов по сторонам кабинета.
    for (const [x, z, y, h, s] of [[-31, -104, -13, 22, 3], [31, -104, -13, 24, 4], [-40, -122, -13, 34, 5], [40, -121, -13, 31, 6], [-24, -126, -13, 17, 7], [24, -126, -13, 19, 8], [-27, -84, -13, 12, 9], [29, -86, -13, 13, 10]] as const) pile(b, x, z, y, h, s);
    // Ноги рабочего стола и подставка клавиатуры.
    for (const x of [DESK.x0 + 1.4, DESK.x1 - 1.4]) for (const z of [DESK.z0 + 1.2, DESK.z1 - 1.2]) { rod(b, 0.7, 0.55, 20, P.coal, x, Y.desk - 10.6, z, { seg: 12, f: 'metal' }); for (let i = 0; i < 5; i++) b.lamp(F.cyl(0.74, 0.74, 0.1, 14, 0), P.red, 2, x, Y.desk - 2.4 - i * 2.6, z); }
    b.box(KEYS.x1 - KEYS.x0 + 1.4, 0.5, 1.2, P.coal, 0, Y.keys - 1, KEYS.z0 - 0.6, { c: 0.1 }); b.box(KEYS.x1 - KEYS.x0 + 1.4, 0.5, 1.2, P.coal, 0, Y.keys - 1, KEYS.z1 + 0.6, { c: 0.1 });
    for (let i = 0; i < 6; i++) b.box(0.5, 0.36, KEYS.z1 - KEYS.z0, P.slate, KEYS.x0 + (i + 0.5) * (KEYS.x1 - KEYS.x0) / 6, Y.keys - 1.35, (KEYS.z0 + KEYS.z1) / 2, { c: 0.05 });
    b.tube([[KEYS.x0 + 6, Y.keys - 0.8, KEYS.z0], [KEYS.x0 + 9, Y.keys - 2.6, KEYS.z0 - 5], [-4, Y.keys - 5, HOME[2] + 3]], 0.5, P.ink, { seg: 24, rad: 8 });
    // Вагон-воспоминание: тележки, сцепка, обрывок пути с горящей шпалой.
    { const y = Y.roof - 3.3, z = TRAIN.z; for (const x of [TRAIN.x0 + 3.4, TRAIN.x1 - 3.4]) { b.box(4, 0.5, 3.6, P.night, x, y - 0.3, z, { c: 0.08 }); for (const dx of [-1.2, 1.2]) for (const s of [-1, 1]) { b.cyl(0.62, 0.62, 0.24, P.ash, x + dx, y - 0.8, z + s * 1.5, { r: [Math.PI / 2, 0, 0], seg: 18, f: 'metal' }); b.cyl(0.24, 0.24, 0.3, P.sun, x + dx, y - 0.8, z + s * 1.52, { r: [Math.PI / 2, 0, 0], seg: 10 }); } }
      for (const s of [-1, 1]) b.box(30, 0.2, 0.18, P.ash, 13.4, y - 1.5, z + s * 1.5, { f: 'metal', c: 0.03 }); for (let i = 0; i < 26; i++) b.box(0.4, 0.16, 4.4, i % 9 === 4 ? P.brick : P.wood, -1.2 + i * 1.17, y - 1.68 - (i < 3 || i > 22 ? 0.5 * Math.abs(i < 3 ? 3 - i : i - 22) : 0), z, { c: 0.03, r: [0, (i % 5 - 2) * 0.02, i < 3 ? 0.2 : i > 22 ? -0.2 : 0] }); for (let i = 0; i < 14; i++) b.box(0.9, 0.5, 0.9, P.ice, -1 + i * 2.2, y - 2.3 - (i % 3) * 0.5, z + ((i % 4) - 1.5) * 1.4, { c: 0.1, r: [0.2, i, 0.1] }); }
    // Флажки у голограмм: кто докладывает.
    const names = ['ГЕНЕРАЛЬНАЯ ЭЙЧАРИЦА', 'ЧЕРВЬ ЛЕГАСИ', 'ШЕСТИПАЛЫЙ', 'ДЕДЛАЙН', 'БЫК-ПУЗЫРЬ', 'СЧЁТ ЗА ОБЛАКО'];
    for (const h of HOLOS) b.in(h.x, Y.meet - 0.75, h.z, [0, Math.atan2(4 - h.x, -54 - h.z), 0], () => b.pic(3, 0.42, paper(`name${h.n}`, 480, 68, (g, w, ht) => { fill(g, '#15161e', 0, 0, w, ht); fill(g, P.red, 0, 0, 10, ht); text(g, names[h.n], w / 2 + 6, ht * 0.54, { size: 40, color: '#fff', max: w - 40 }); }), 0, 0.1, 1.63));
  });
  return { statics, extra: [new THREE.Object3D()] };
}
