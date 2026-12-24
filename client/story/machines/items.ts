/** Грузы, которые носят в руках: батарея и видеокарта. Одна и та же модель лежит на полу, стоит в гнезде и едет в руках. */
import * as THREE from 'three';
import type { LevelKey } from '../../../shared/maps/types';
import type { Builder } from '../../world/props/build';
import { fuse } from '../../world/props/factoryKit';
import * as Form from '../../world/props/forms';
import { INK, art, block, currentBook, dot, fill, plate, rr, text, type Book } from './art';
import { SIGN, THEMES, type Theme } from './theme';

const X90 = [Math.PI / 2, 0, 0] as const, BACK = [0, Math.PI, 0] as const, UP = [-Math.PI / 2, 0, 0] as const;
export interface Item { /** Высота и половина ширины, м; начало координат — середина дна. */ h: number; r: number; make(b: Builder, T: Theme): void; /** Светящиеся части отдельно: недоступный груз тусклый. */ lit(b: Builder, T: Theme): void; /** Крутящиеся кулеры: где и какого радиуса. */ fans?: readonly (readonly [number, number, number, number])[] }

const battery: Item = { h: 0.74, r: 0.24,
  make(b, T) {
    b.cyl(0.23, 0.23, 0.13, INK, 0, 0.075, 0, { seg: 20, c: 0.03 }); b.cyl(0.215, 0.215, 0.46, SIGN.yellow, 0, 0.36, 0, { seg: 20, c: 0.02, f: 'gloss' }); b.cyl(0.23, 0.23, 0.08, INK, 0, 0.62, 0, { seg: 20, c: 0.025 }); b.cyl(0.085, 0.1, 0.08, T.steel, 0, 0.69, 0, { seg: 14, c: 0.015, f: 'metal' });
    // Ручки по бокам: груз берут двумя руками.
    for (const q of [-1, 1]) { b.tube([[q * 0.2, 0.52, 0], [q * 0.34, 0.5, 0], [q * 0.35, 0.36, 0], [q * 0.34, 0.24, 0], [q * 0.2, 0.22, 0]], 0.024, INK, { seg: 14, rad: 7 }); b.cyl(0.036, 0.036, 0.14, T.accent, q * 0.35, 0.37, 0, { seg: 10 }); }
    const label = art('battery', 256, 200, (g, w, h) => { fill(g, SIGN.yellow, 0, 0, w, h); fill(g, INK, 0, 0, w, 14); fill(g, INK, 0, h - 14, w, 14); block(g, ['ЖДУН-9000'], 14, 20, w - 28, 62, { color: INK }); block(g, ['+100500 мАч', 'не лизать'], 14, 92, w - 28, 88, { color: '#d01530' }); });
    b.pic(0.3, 0.235, label, 0, 0.36, 0.2165); b.pic(0.3, 0.235, label, 0, 0.36, -0.2165, { r: BACK }); for (const z of [-1, 1]) b.box(0.32, 0.25, 0.012, INK, 0, 0.36, z * 0.208, { c: 0.004 });
  },
  lit(b, T) { for (const y of [0.155, 0.565]) b.lamp(new THREE.TorusGeometry(0.222, 0.018, 6, 26), T.glow, 2.4, 0, y, 0, { r: X90 }); for (const q of [-1, 1]) for (let i = 0; i < 4; i++) b.lamp(Form.box(0.02, 0.05, 0.1, 0), i < 3 ? T.glow : SIGN.danger, 2.4, q * 0.214, 0.23 + i * 0.075, 0.0); b.lamp(Form.cyl(0.05, 0.05, 0.02, 12, 0), T.glow, 3, 0, 0.735, 0); },
};
const gpu: Item = { h: 0.42, r: 0.42, fans: [[-0.23, 0.22, 0.072, 0.098], [0.0, 0.22, 0.072, 0.098], [0.23, 0.22, 0.072, 0.098]],
  make(b, T) {
    b.box(0.78, 0.3, 0.13, '#2b3056', 0, 0.22, 0, { c: 0.035 }); b.box(0.74, 0.035, 0.145, T.accent, 0, 0.365, 0, { c: 0.012 }); b.box(0.74, 0.03, 0.145, T.accent, 0, 0.075, 0, { c: 0.012 });
    for (let i = 0; i < 16; i++) b.box(0.02, 0.24, 0.1, T.steel, (i / 15 - 0.5) * 0.68, 0.22, -0.012, { c: 0, f: 'metal' });
    for (const x of [-0.23, 0, 0.23]) { b.cyl(0.108, 0.108, 0.02, '#12142e', x, 0.22, 0.062, { r: X90, seg: 20, c: 0 }); b.add(new THREE.TorusGeometry(0.106, 0.012, 6, 24), T.steel, x, 0.22, 0.07, { f: 'metal' }); }
    b.box(0.72, 0.29, 0.018, '#10573f', 0, 0.21, -0.075, { c: 0.004 }); b.box(0.36, 0.04, 0.012, '#e9b949', -0.08, 0.05, -0.075, { c: 0, f: 'metal' }); b.box(0.02, 0.36, 0.17, T.steel, -0.4, 0.21, 0, { c: 0.004, f: 'metal' });
    b.pic(0.6, 0.2, art('gpu', 384, 128, (g, w, h) => { fill(g, '#12142e', 0, 0, w, h); rr(g, 8, 8, w - 16, h - 16, 14, undefined, '#7cff5b', 6); text(g, 'ВТХ 9090 Ti', w / 2, 46, { size: 52, max: w - 40, color: '#7cff5b' }); text(g, 'куплена в ипотеку', w / 2, 94, { size: 28, max: w - 60, color: '#ffffff' }); dot(g, 30, 30, 5, '#ff3b47'); }), 0, 0.225, -0.0855, { r: BACK });
    b.pic(0.5, 0.05, plate(['ВТХ · 9090 · Ti · СУПЕР · ПУПЕР'], '#12142e', '#7cff5b', { w: 420, h: 42, lit: true }), 0, 0.3835, 0, { r: UP });
  },
  lit(b, T) { for (const [i, x] of [-0.23, 0, 0.23].entries()) b.lamp(new THREE.TorusGeometry(0.093, 0.008, 5, 24), [T.glow2, T.glow, '#7cff5b'][i]!, 2.6, x, 0.22, 0.074); b.lamp(Form.box(0.7, 0.012, 0.012, 0), T.glow, 2.4, 0, 0.342, 0.068); b.lamp(Form.box(0.7, 0.012, 0.012, 0), T.glow2, 2.4, 0, 0.1, 0.068); },
};
export const ITEMS: Record<string, Item> = { battery, gpu };

export const fanBlades = (b: Builder, R: number) => { b.cyl(R * 0.3, R * 0.3, 0.018, '#3a4488', 0, 0, 0, { r: X90, seg: 10, c: 0.004 }); for (let i = 0; i < 9; i++) b.in(0, 0, 0, [0, 0, (i / 9) * Math.PI * 2], () => b.box(R * 0.3, R * 0.78, 0.008, '#5463ab', 0, R * 0.55, 0, { r: [0, 0.5, 0.25], c: 0 })); };

/**
 * Груз отдельным предметом: его кладут герою в руки или в сцену. Начало координат — середина дна.
 * look — вид точки item («battery», «gpu»); краски берутся по уровню. Геометрию отдельный предмет делит со своими копиями.
 */
export function buildCarried(look: string, level: LevelKey): THREE.Group {
  const name = look.split(':')[0], item = ITEMS[name];
  if (!item) throw new Error(`CARRY_LOOK_UNKNOWN: груза вида «${look}» нет, есть: ${Object.keys(ITEMS).join(', ')}`);
  const key = `${name}|${level}`, T = THEMES[level], page = currentBook();
  let ready = made.get(page); if (!ready) made.set(page, (ready = new Map()));
  let parts = ready.get(key);
  if (!parts) ready.set(key, (parts = fuse(1, 1, [{ at: [0, 0, 0], make: (b) => { item.make(b, T); item.lit(b, T); for (const [x, y, z, r] of item.fans ?? []) b.in(x, y, z, [0, 0, 0], () => fanBlades(b, r)); } }], false)));
  const group = new THREE.Group();
  for (const p of parts) { const m = new THREE.Mesh(p.geometry, p.material); m.castShadow = m.receiveShadow = true; group.add(m); }
  return group;
}
/** Геометрия помнит место надписей на холсте, поэтому живёт вместе с ним. */
const made = new WeakMap<Book, Map<string, ReturnType<typeof fuse>>>();
