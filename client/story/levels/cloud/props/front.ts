/** Причал и зал вылета: канатка, стойки, сканер, багаж, джетпаки, фонтан, реклама, фонари и указатели. */
import type { PropSpec } from '../../../../world/props/spec';
import type { Builder } from '../../../../world/props/build';
import { glass } from '../../../../world/props/build';
import { piece } from '../../../../world/props/factoryKit';
import * as F from '../../../../world/props/forms';
import { lit, tag, type Lit, type Tag } from '../art';
import { C, X90, Z90, ball, bar, cone, fluff, gloss, halo, hoop, leds, metal, raw, rod, soft } from './kit';

/** Ранец джетпака: два баллона, сопла, лямки. Он же висит на стойке и рисуется над кнопкой выдачи. */
export function jetpack(b: Builder, x: number, y: number, z: number, c: string = C.coral) {
  b.in(x, y, z, [0, 0, 0], () => {
    b.box(0.3, 0.44, 0.12, C.navy, 0, 0, -0.04, { c: 0.04 }); bar(b, 0.12, 0.05, 0.02, C.aqua, 2.4, 0, 0.1, 0.035);
    for (const s of [-1, 1]) { b.cyl(0.105, 0.105, 0.46, c, s * 0.16, 0, 0.06, { seg: 14, f: 'gloss' }); b.puff(0.21, 0.16, 0.21, C.cloud, s * 0.16, 0.25, 0.06, { p: 2.4, seg: 3 }); b.add(hoop(0.107, 0.014, 16), C.gold, s * 0.16, -0.12, 0.06, metal); b.cyl(0.07, 0.115, 0.14, C.steel, s * 0.16, -0.3, 0.06, { seg: 12, f: 'metal' }); b.lamp(F.cyl(0.075, 0.075, 0.02, 10, 0), C.sun, 2, s * 0.16, -0.375, 0.06); b.tube([[s * 0.1, 0.2, -0.1], [s * 0.15, 0.24, -0.2], [s * 0.14, -0.02, -0.24], [s * 0.1, -0.2, -0.1]], 0.02, C.wood, { seg: 10, rad: 5 }); }
  });
}
const BAGS = [[C.coral, C.navy, C.sun], [C.teal, C.plum, C.mint], [C.sun, C.wine, C.sky]] as const;
const SOCKS = [C.sky, C.sun, C.coral, C.mint, C.lilac] as const;
/** fall — на каком этапе чемодан падает целиком; 0 — стоит до конца, и крышка отваливается первой, показывая чужие носки. */
function suitcase(b: Builder, w: number, h: number, d: number, c: string, x: number, y: number, z: number, yaw: number, sticker: number, fall: 0 | 2 | 3, lying = false) {
  const half = (z0: number, z1: number) => { const t = z1 - z0, m = (z0 + z1) / 2; b.box(w, h, t, c, 0, h / 2, m, { c: Math.min(0.07, t * 0.35), f: 'gloss' }); for (const s of [-0.28, 0, 0.28]) raw(b, 0.025, h * 0.98, t + 0.012, C.ink, s * w, h / 2, m); raw(b, w + 0.012, 0.03, t + 0.014, C.gold, 0, h * 0.52, m, metal); };
  const stickers = () => { tag(b, `sticker${(sticker % 4) as 0 | 1 | 2 | 3}` as Tag, 0.24, w * 0.12, h * 0.62, d / 2 + 0.012, [0, 0, 0.14]); tag(b, `sticker${((sticker + 1) % 4) as 0 | 1 | 2 | 3}` as Tag, 0.2, -w * 0.24, h * 0.3, d / 2 + 0.012, [0, 0, -0.2]); };
  const grip = () => { b.tube([[-0.1, h, 0], [-0.09, h + 0.08, 0], [0.09, h + 0.08, 0], [0.1, h, 0]], 0.018, C.ink, { seg: 8, rad: 5 }); if (!lying) for (const s of [-1, 1]) b.cyl(0.035, 0.035, 0.03, C.ink, s * w * 0.36, 0.02, d * 0.3, { r: Z90, seg: 8 }); };
  b.in(x, y, z, [lying ? -Math.PI / 2 : 0, yaw, 0], () => {
    if (fall) { b.as('part', () => { half(-d / 2, d / 2); stickers(); grip(); }, { at: fall }); return; }
    const open = d * 0.12;
    b.as('frame', () => { half(-d / 2, open); grip(); raw(b, w * 0.86, h * 0.88, 0.01, C.cloud, 0, h / 2, open + 0.003); for (let i = 0; i < 5; i++) b.puff(w * 0.36, h * 0.24, d * 0.3, SOCKS[(i + sticker) % 5]!, (i % 2 ? 0.2 : -0.18) * w, h * (0.17 + i * 0.165), open + 0.02, { p: 3, seg: 2, ...soft, r: [0, 0, i * 0.7] }); });
    b.as('loose', () => { half(open, d / 2); stickers(); });
  });
}
const SIGNS = 8;

export const FRONT: Record<string, PropSpec> = {
  cabin: { variants: 1, make(b) {
    // Вагончик канатки: приехал и больше не поедет.
    // Кузов держит трос и не колется: слетают окна, двери и вывески, под ними пустой салон.
    b.as('frame', () => { b.puff(4, 3, 4.9, C.coral, 0, 1.72, 0, { p: 9, seg: 4, f: 'gloss' }); }, { whole: true });
    b.as('frame', () => {
      b.box(4.04, 0.34, 4.9, C.marble, 0, 0.42, 0, { c: 0.1 }); for (const y of [0.66, 2.74]) b.box(4.06, 0.12, 4.94, C.gold, 0, y, 0, { c: 0.03, ...metal }); b.puff(3.2, 0.4, 3.9, C.marble, 0, 3.28, 0, { p: 5, seg: 3 }); tag(b, 'cabin', 2.6, 0, 3.02, 2.42);
      b.box(0.3, 0.8, 0.5, C.navy, 0, 3.7, 0, { c: 0.05 }); b.tube([[0, 4.42, 2.4], [0, 4.46, -4], [0, 7, -22], [0, 14, -60]], 0.06, C.ink, { seg: 18, rad: 6 });
      fluff(b, 1.5, 1.2, 0, -1.6, 0); fluff(b, 1.3, -1.5, 0, 1, 1); fluff(b, 1.2, 1.7, 0, 1.4, 1, C.cloud, 2);
    });
    const pane = glass('#bfe6ff', 0.42); for (const s of [-1, 1]) for (const z of [-1.5, 0, 1.5]) { b.as('door', () => { b.box(0.08, 1.24, 1.26, C.marble, s * 1.985, 1.86, z, { c: 0.03 }); b.box(0.1, 1.06, 1.08, C.deep, s * 1.985, 1.86, z, { c: 0.02 }); }, { at: z ? 2 : 3, inside: 'empty' }); b.raw(F.box(0.02, 1.04, 1.06, 0), pane, s * 2.03, 1.86, z); }
    // Распахнутые двери к причалу.
    b.as('door', () => { b.box(1.9, 2.1, 0.1, C.deep, 0, 1.6, 2.42, { c: 0.02 }); raw(b, 1.7, 0.05, 0.12, C.sun, 0, 2.52, 2.44); }, { at: 3, inside: 'empty' }); b.as('loose', () => { bar(b, 1.5, 0.05, 0.04, C.sun, 3, 0, 2.44, 2.47); });
    for (const s of [-1, 1]) b.as('door', () => { b.box(0.95, 2.14, 0.09, C.red, s * 1.46, 1.62, 2.46, { c: 0.03 }); b.box(0.62, 0.86, 0.1, C.sky, s * 1.46, 2.02, 2.47, { c: 0.03, ...gloss }); b.box(0.06, 0.4, 0.06, C.gold, s * 1.1, 1.4, 2.53, { c: 0.02, ...metal }); }, { inside: 'empty' });
    tag(b, 'cabin2', 1.3, 1.36, 0.42, 2.47); for (const s of [-1, 1]) b.as('part', () => { b.cyl(0.34, 0.34, 0.16, C.gold, 0, 4.12, s * 0.35, { r: X90, seg: 18, ...metal }); }, { at: s > 0 ? 2 : 3 });
  } },
  desk: { variants: 3, make(b, v) {
    b.box(3.2, 0.14, 0.96, C.shade, 0, 0.07, 0, { c: 0.03 }); b.box(3.06, 0.86, 0.8, [C.navy, C.wine, C.teal][v]!, 0, 0.55, -0.02, { c: 0.05 }); b.plate(3.2, 0.1, 0.96, 0.1, C.marble, 0, 1.07, 0, { c: 0.03, ...gloss }); raw(b, 3.08, 0.05, 0.84, C.gold, 0, 0.98, -0.01, metal);
    for (let i = 0; i < 9; i++) rod(b, 0.045, 0.045, 0.74, C.gold, -1.36 + i * 0.34, 0.54, 0.4, { seg: 8, ...metal }); tag(b, (['desk0', 'desk1', 'desk2'] as const)[v]!, 2.1, 0, 0.56, 0.455);
    b.box(0.52, 0.36, 0.05, C.ink, -0.9, 1.44, -0.12, { c: 0.02, r: [-0.12, 0.25, 0] }); lit(b, v ? 'screen1' : 'screen2', 0.46, -0.894, 1.442, -0.09, [-0.12, 0.25, 0]); rod(b, 0.03, 0.05, 0.2, C.steel, -0.9, 1.2, -0.16);
    // Весы для совести и звонок.
    b.box(0.6, 0.06, 0.5, C.steel, 0.2, 1.15, 0, { c: 0.02, ...metal }); b.lamp(F.box(0.2, 0.09, 0.02, 0), C.red, 2.4, 0.2, 1.2, 0.27); b.puff(0.2, 0.13, 0.2, C.gold, 0.86, 1.16, 0.18, { p: 2.3, seg: 3, f: 'metal' }); b.puff(0.05, 0.05, 0.05, C.ink, 0.86, 1.24, 0.18, { p: 2, seg: 2 });
    if (v === 0) { for (let i = 0; i < 5; i++) b.box(0.24, 0.012, 0.34, '#fffaf2', 1.24 + (i % 2) * 0.02, 1.13 + i * 0.014, 0, { c: 0, r: [0, i * 0.2, 0] }); } else suitcase(b, 0.34, 0.3, 0.18, BAGS[v]![0], 1.2, 1.12, 0, 0.4, v, 2);
    b.tube([[1.5, 1.12, -0.34], [1.5, 1.6, -0.34], [1.42, 1.68, -0.3], [1.3, 1.62, -0.24]], 0.02, C.gold, { seg: 10, rad: 5, ...metal }); b.lamp(ball(0.07, 10), C.sun, 2.6, 1.28, 1.58, -0.22);
  } },
  arch: { variants: 1, make(b) {
    for (const s of [-1, 1]) { b.box(0.4, 2.5, 0.62, C.marble, s * 1.2, 1.25, 0, { c: 0.08 }); b.box(0.44, 0.2, 0.68, C.navy, s * 1.2, 0.1, 0, { c: 0.04 }); for (let i = 0; i < 6; i++) b.lamp(F.box(0.02, 0.2, 0.36, 0.01), i % 2 ? C.aqua : C.sky, 2.2, s * 0.99, 0.5 + i * 0.34, 0); b.box(0.3, 0.5, 0.02, C.deep, s * 1.2, 1.5, 0.315, { c: 0 }); leds(b, 4, 0.22, s * 1.2, 1.6, 0.33, C.red); leds(b, 4, 0.22, s * 1.2, 1.44, 0.33, C.mint); }
    b.box(2.84, 0.46, 0.66, C.marble, 0, 2.7, 0, { c: 0.1 }); b.box(2.5, 0.05, 0.68, C.gold, 0, 2.47, 0, { c: 0.01, ...metal }); for (const s of [1, -1]) tag(b, 'arch', 2.1, 0, 2.71, s * 0.335, [0, s > 0 ? 0 : Math.PI, 0]);
    // Нимб-мигалка: каждый третий входящий — подозреваемый.
    b.add(halo(0.24, 0.03), C.gold, 0, 3.16, 0, metal); b.lamp(ball(0.1, 12), C.red, 3, 0, 3.16, 0);
  } },
  luggage: { variants: 3, make(b, v) { const p = BAGS[v]!; suitcase(b, 0.72, 0.62, 0.34, p[0], -0.4, 0, 0.1, 0.15, v, 0); suitcase(b, 0.6, 0.84, 0.3, p[1], 0.42, 0, 0.12, -0.25, v + 1, 0); suitcase(b, 0.66, 0.24, 0.42, p[2], -0.38, 0.62, 0.08, 0.5, v + 2, 2); suitcase(b, 0.5, 0.42, 0.22, p[0], 0.05, 0, -0.36, 0.05, v + 3, 3); b.as('part', () => { b.puff(0.36, 0.3, 0.3, C.cloud, 0.4, 1.0, 0.1, { p: 2.4, seg: 4, ...soft }); for (const s of [-1, 1]) b.puff(0.05, 0.06, 0.04, C.ink, 0.4 + s * 0.07, 1.04, 0.245, { p: 2, seg: 2 }); }); } },
  kiosk: { variants: 3, make(b, v) {
    b.box(0.8, 0.12, 0.66, C.shade, 0, 0.06, 0, { c: 0.03 }); b.add(F.sideProfile([[-0.28, 0.1], [0.28, 0.1], [0.26, 0.9], [0.12, 1.75], [-0.02, 1.86], [-0.26, 1.86]], 0.7, 0.03), [C.plum, C.coral, C.teal][v]!, 0, 0, 0, gloss); b.add(F.sideProfile([[-0.29, 0.1], [0.29, 0.1], [0.27, 0.9], [0.13, 1.75], [-0.02, 1.88], [-0.27, 1.88]], 0.05, 0.01), C.gold, 0.36, 0, 0, metal); b.add(F.sideProfile([[-0.29, 0.1], [0.29, 0.1], [0.27, 0.9], [0.13, 1.75], [-0.02, 1.88], [-0.27, 1.88]], 0.05, 0.01), C.gold, -0.36, 0, 0, metal);
    lit(b, (['kiosk0', 'kiosk1', 'kiosk2'] as const)[v]!, 0.56, 0, 1.34, 0.226, [-0.162, 0, 0]); b.box(0.36, 0.05, 0.12, C.ink, 0, 0.78, 0.29, { c: 0.01 }); b.lamp(F.box(0.3, 0.012, 0.02, 0), C.mint, 2.4, 0, 0.81, 0.355); b.as('loose', () => { b.box(0.2, 0.28, 0.02, '#fffaf2', 0.02, 0.62, 0.34, { c: 0, r: [0.18, 0, 0.06] }); });
    b.as('loose', () => { b.add(halo(0.17, 0.025), C.gold, 0, 1.98, -0.12, { ...metal, r: [1.2, 0, 0] }); });
  } },
  bench: { variants: 2, make(b, v) { for (const s of [-1, 1]) { b.box(0.24, 0.42, 0.72, C.marble, s * 0.86, 0.21, 0, { c: 0.05 }); for (const [y, z] of [[0.44, 0.34], [0.86, -0.36]] as const) b.as('loose', () => { b.cyl(0.13, 0.13, 0.26, C.gold, s * 0.86, y, z, { r: Z90, seg: 14, ...metal }); }); b.box(0.2, 0.5, 0.1, C.marble, s * 0.86, 0.66, -0.34, { c: 0.03 }); } b.as('part', () => { b.puff(2.1, 0.26, 0.74, v ? C.blush : C.cloud, 0, 0.5, 0.02, { p: 5, seg: 4, ...soft }); }); b.as('part', () => { b.puff(2.0, 0.42, 0.2, v ? C.coral : C.sky, 0, 0.8, -0.34, { p: 5, seg: 4, ...soft }); for (let i = 0; i < 5; i++) b.puff(0.05, 0.05, 0.03, C.gold, -0.72 + i * 0.36, 0.82, -0.22, { p: 2, seg: 2 }); }, { at: 3 }); } },
  jetrack: { variants: 1, make(b) {
    b.box(3.6, 0.2, 1.1, C.shade, 0, 0.1, 0, { c: 0.04 }); b.box(3.5, 2.3, 0.24, C.navy, 0, 1.3, -0.4, { c: 0.05 }); for (const s of [-1, 1]) { b.cyl(0.16, 0.18, 2.4, C.marble, s * 1.68, 1.3, -0.2, { seg: 16 }); b.puff(0.42, 0.34, 0.42, C.gold, s * 1.68, 2.58, -0.2, { p: 2.4, seg: 4, f: 'metal' }); }
    b.box(3.4, 0.36, 0.4, C.red, 0, 2.42, -0.3, { c: 0.08, ...gloss }); tag(b, 'jet', 1.72, 0, 2.42, -0.092); b.box(3.1, 0.1, 0.5, C.gold, 0, 0.62, -0.16, { c: 0.03, ...metal });
    for (const [i, x] of [-1.1, -0.37, 0.37, 1.1].entries()) { if (i === 2) { b.add(halo(0.2, 0.02), C.steel, x, 1.3, -0.26, metal); tag(b, 'sticker3', 0.4, x, 1.3, -0.27); continue; } b.as(i === 1 ? 'loose' : 'part', () => jetpack(b, x, 1.28, -0.14, [C.coral, C.sky, C.coral, C.sun][i]!)); bar(b, 0.5, 0.03, 0.03, C.aqua, 2.6, x, 1.86, -0.27); }
    fluff(b, 0.7, -1.2, 0.24, 0.3, 0); fluff(b, 0.6, 1.3, 0.22, 0.26, 1);
  } },
  fountain: { variants: 1, make(b) {
    b.cyl(1.86, 1.9, 0.2, C.shade, 0, 0.1, 0, { seg: 36, c: 0.04 }); b.add(F.turn([[1.5, 0.12], [1.78, 0.14], [1.8, 0.5], [1.86, 0.56], [1.84, 0.64], [1.62, 0.64], [1.56, 0.3], [0, 0.28]], 36), C.marble, 0, 0, 0, gloss); b.add(hoop(1.83, 0.035, 40), C.gold, 0, 0.6, 0, metal); b.as('part', () => { b.raw(F.cyl(1.58, 1.58, 0.03, 36, 0), glass('#7fd8ff', 0.72, 0.05), 0, 0.5, 0); });
    b.add(F.turn([[0.34, 0.3], [0.2, 0.5], [0.16, 0.9], [0.26, 1.02], [0.9, 1.24], [0.98, 1.36], [0.92, 1.4], [0.7, 1.3], [0.16, 1.28], [0.13, 1.7], [0.2, 1.78], [0.5, 1.94], [0.56, 2.04], [0.5, 2.08], [0, 2.0]], 28), C.marble, 0, 0, 0, gloss); b.add(hoop(0.97, 0.025, 28), C.gold, 0, 1.38, 0, metal); b.add(hoop(0.55, 0.02, 22), C.gold, 0, 2.06, 0, metal);
    // Вместо воды — мелочь: сдача с чужих тарифов.
    for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.5 + (i % 9) * 0.11, y = 0.5 + (i % 3) * 0.02; b.cyl(0.085, 0.085, 0.022, i % 4 ? C.gold : '#ffe6a8', Math.cos(a) * r, y, Math.sin(a) * r, { r: [(i % 5) * 0.2, 0, (i % 7) * 0.16], seg: 10, c: 0, ...metal }); }
    b.puff(0.5, 0.42, 0.5, C.cloud, 0, 2.3, 0, { p: 2.3, seg: 4, ...soft }); for (const s of [-1, 1]) b.puff(0.07, 0.1, 0.05, C.ink, s * 0.1, 2.34, 0.235, { p: 2, seg: 2 }); b.puff(0.12, 0.12, 0.08, C.wine, 0, 2.2, 0.235, { p: 2, seg: 3 });
  }, live(group) {
    const jets = [0, 1, 2, 3].map((i) => { const p = piece(group, 'cloudCoins', 1, (b) => { for (let k = 0; k < 9; k++) { const t = k / 8; b.cyl(0.075, 0.075, 0.02, k % 3 ? C.gold : '#fff0c0', 0.12 + t * 1.15, 2.24 + Math.sin(t * Math.PI * 0.86) * 0.7 - t * t * 1.55, 0, { r: [t * 5, 0, t * 9 + 0.5], seg: 10, c: 0, ...metal }); } }, 1); p.rotation.y = i * Math.PI / 2 + 0.4; return p; });
    return (_dt, t) => jets.forEach((p, i) => { p.rotation.y = i * Math.PI / 2 + 0.4 + Math.sin(t * 0.7 + i) * 0.12; p.scale.setScalar(0.94 + 0.06 * Math.sin(t * 9 + i * 2)); });
  } },
  billboard: { variants: 1, make(b) {
    for (const s of [-1, 1]) { b.cyl(0.13, 0.17, 2.2, C.marble, s * 2.1, 1.0, -0.12, { seg: 14 }); b.box(0.7, 0.18, 0.7, C.shade, s * 2.1, 0.09, -0.1, { c: 0.04 }); b.tube([[s * 2.1, 0.3, -0.12], [s * 1.7, 0.9, -0.12], [s * 1.2, 1.1, -0.12]], 0.06, C.gold, { seg: 8, rad: 6, ...metal }); }
    b.box(5.5, 3.6, 0.26, C.navy, 0, 2.7, -0.12, { c: 0.08 }); for (const s of [-1, 1]) { b.box(5.6, 0.14, 0.34, C.gold, 0, 2.7 + s * 1.78, -0.12, { c: 0.04, ...metal }); b.box(0.14, 3.6, 0.34, C.gold, s * 2.73, 2.7, -0.12, { c: 0.04, ...metal }); } lit(b, 'ad', 4.5, 0, 2.7, 0.025); for (let i = 0; i < 26; i++) b.lamp(ball(0.05, 8), i % 2 ? C.sun : C.coral, 2.6, -2.5 + i * 0.2, i % 2 ? 4.38 : 1.02, 0.04);
    // Тот самый крестик: по нему и целятся.
    b.as('loose', () => { b.box(0.5, 0.5, 0.1, C.red, 2.32, 4.14, 0.06, { c: 0.05, ...gloss }); for (const a of [0.785, -0.785]) raw(b, 0.4, 0.08, 0.04, '#ffffff', 2.32, 4.14, 0.13, { r: [0, 0, a] }); });
  } },
  sign: { variants: SIGNS, make(b, v) { b.cyl(0.24, 0.3, 0.14, C.shade, 0, 0.07, 0, { seg: 16, c: 0.03 }); rod(b, 0.05, 0.06, 1.9, C.gold, 0, 1, 0, { seg: 10, ...metal }); b.as('part', () => { b.box(1.74, 1.26, 0.14, C.navy, 0, 2.28, 0, { c: 0.06 }); for (const s of [-1, 1]) lit(b, `sign${v}` as Lit, 1.62, 0, 2.28, s * 0.075, [0, s > 0 ? 0 : Math.PI, 0]); }); b.as('loose', () => { b.box(1.8, 0.08, 0.2, C.gold, 0, 2.92, 0, { c: 0.02, ...metal }); b.puff(0.18, 0.18, 0.18, C.gold, 0, 2.98, 0, { p: 2, seg: 3, f: 'metal' }); }); b.as('loose', () => { b.box(1.8, 0.08, 0.2, C.gold, 0, 1.64, 0, { c: 0.02, ...metal }); }); fluff(b, 0.42, 0, 0.1, 0.02, v); } },
  lamp: { variants: 1, make(b) { b.cyl(0.2, 0.26, 0.16, C.shade, 0, 0.08, 0, { seg: 16, c: 0.03 }); b.add(F.turn([[0.13, 0.14], [0.09, 0.4], [0.06, 1.2], [0.055, 2.5], [0.1, 2.6], [0, 2.62]], 9), C.marble, 0, 0, 0, gloss); for (const y of [0.42, 1.3, 2.5]) b.add(hoop(0.085, 0.02, 10), C.gold, 0, y, 0, metal); b.tube([[0, 2.55, 0], [0, 2.9, 0], [0.16, 3.1, 0], [0.34, 3.02, 0]], 0.028, C.gold, { seg: 8, rad: 5, ...metal }); b.lamp(ball(0.17, 10), '#ffe2ac', 2.2, 0.36, 2.82, 0); b.lamp(halo(0.24, 0.018, 18), C.sun, 3, 0.36, 3.1, 0, { r: [1.32, 0, 0] }); } },
  balloon: { variants: 3, make(b) { b.box(0.42, 0.3, 0.42, C.shade, 0, 0.15, 0, { c: 0.04 }); b.tube([[0, 0.3, 0], [0.12, 1.2, 0.05], [-0.06, 2.2, 0], [0, 3.3, 0]], 0.012, C.ink, { seg: 14, rad: 4 }); }, live(group, v, seed) {
    const o = piece(group, `cloudBalloon${v}`, 1, (b) => { const c = [C.coral, C.sun, C.sky][v]!; b.add(F.turn([[0, -0.72], [0.12, -0.62], [0.46, -0.24], [0.64, 0.14], [0.6, 0.5], [0.36, 0.78], [0, 0.86]], 20), c, 0, 0, 0, gloss); for (let i = 0; i < 4; i++) b.add(F.turn([[0.005, -0.7], [0.13, -0.62], [0.47, -0.24], [0.65, 0.14], [0.61, 0.5], [0.37, 0.78], [0, 0.87]], 3), C.cloud, 0, 0, 0, { r: [0, i * 1.57, 0], s: [0.24, 1.001, 1.003], ...gloss }); b.add(cone(0.1, 0.12, 8), c, 0, -0.74, 0); tag(b, `sticker${[3, 0, 2][v]}` as Tag, 0.7, 0, 0.16, 0.66); }, 1);
    return (_dt, t) => { const k = t * 0.8 + seed; o.position.set(Math.sin(k) * 0.12, 4.0 + Math.sin(k * 0.7) * 0.06, Math.cos(k * 0.8) * 0.1); o.rotation.set(Math.cos(k) * 0.06, Math.sin(k * 0.3) * 0.5, Math.sin(k) * 0.09); };
  } },
  receipts: { variants: 2, base: 1, make(b, v) { for (let i = 0; i < 9; i++) { const a = i * 2.4 + v, r = 0.12 + (i % 4) * 0.19, x = Math.cos(a) * r, z = Math.sin(a) * r; b.box(0.2, 0.008, 0.42 + (i % 3) * 0.16, i % 3 ? '#fffaf2' : '#ffe9e2', x, 0.008 + i * 0.004, z, { c: 0, r: [0, a * 1.7, 0] }); for (let k = 0; k < 3; k++) raw(b, 0.12, 0.003, 0.014, k === 2 ? C.red : C.ink, x, 0.016 + i * 0.004, z, { r: [0, a * 1.7, 0] }); } b.tube([[0.5, 0.02, 0.3], [0.62, 0.1, 0.1], [0.5, 0.02, -0.14], [0.66, 0.05, -0.4]], 0.02, '#fffaf2', { seg: 12, rad: 4 }); } },
};
