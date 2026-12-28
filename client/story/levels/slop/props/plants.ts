/** Грибы, цветы-лампы, фруктовое дерево с глазами, светофоры, растущие стеблем. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dynamic, type Builder } from '../../../../world/props/build';
import * as F from '../../../../world/props/forms';
import type { PropSpec } from '../../../../world/props/spec';
import { mat } from '../../../../gfx/kit';
import { C, INK, TONES, bark } from '../art';
import { flesh, sculpt, seeded, type Bulb } from '../flesh';
import { armTree, crown } from './trees';

const CAPS = [['#ff3f7a', '#fff0d8', '#ffc4d8'], ['#ff8a2a', '#fff6c0', '#ffd9a0'], ['#8a3ff0', '#7df0d0', '#e0c0ff'], ['#12b5b0', '#ffe07a', '#b0fff0']] as const;
/** Гриб: изогнутая ножка, шляпка, пластинки и крапины. */
export function shroom(b: Builder, x: number, y: number, z: number, h: number, R: number, n: number, lean = 0, seg = 14): void {
  const [cap, dot, gill] = CAPS[n % CAPS.length], tx = x + lean * h * 0.4;
  b.tube([[x, y - 0.05, z], [x - lean * h * 0.12, y + h * 0.4, z], [tx, y + h, z]], R * 0.2, '#fff0d8', { seg: seg > 12 ? 5 : 3, rad: seg > 12 ? 7 : 5, f: 'soft' });
  if (seg > 9) b.cyl(R * 0.2, R * 0.34, h * 0.16, '#ffdcb8', x, y + h * 0.05, z, { seg: 8, f: 'soft' });
  b.in(tx, y + h, z, [0, 0, -lean * 0.4], () => {
    b.add(F.turn(seg > 9 ? [[0.001, 0.02], [R * 0.6, -0.04 * R], [R, -R * 0.12], [R * 1.02, R * 0.04], [R * 0.86, R * 0.36], [R * 0.5, R * 0.6], [0.001, R * 0.68]] : [[R, -R * 0.12], [R * 1.02, R * 0.06], [R * 0.8, R * 0.42], [R * 0.42, R * 0.62], [0.001, R * 0.68]], seg), cap, 0, 0, 0, { f: 'gloss' });
    b.add(F.turn([[R * 0.18, R * 0.02], [R * 0.6, -R * 0.03], [R * 0.93, -R * 0.09]].reverse() as [number, number][], seg), gill, 0, -R * 0.02, 0, { f: 'leaf' });
    for (let i = 0; i < (seg > 12 ? 6 : 4); i++) { const a = i * 2.4 + n, d = R * (0.28 + (i % 3) * 0.24), q = d / R, yy = R * (0.66 - q * q * 0.52), s = R * (0.16 + ((i * 7) % 4) * 0.05); b.puff(s * 1.6, s * 0.5, s * 1.6, dot, Math.cos(a) * d, yy, Math.sin(a) * d, { p: 2.4, seg: seg > 12 ? 2 : 1, r: [Math.sin(a) * q * 0.9, 0, -Math.cos(a) * q * 0.9] }); }
  });
}
/** Глаз: белок, радужка, зрачок, блик. */
export function eye(b: Builder, x: number, y: number, z: number, r: number, iris: string, dir: readonly [number, number] = [0, 0]): void {
  b.in(x, y, z, [dir[1], dir[0], 0], () => { b.puff(r * 2, r * 2, r * 1.8, '#fffaf0', 0, 0, 0, { p: 2, seg: 4, f: 'gloss' }); b.puff(r * 1.15, r * 1.15, r * 0.5, iris, 0, 0, r * 0.74, { p: 2, seg: 3, f: 'gloss' }); b.puff(r * 0.6, r * 0.75, r * 0.3, INK, 0, 0, r * 0.94, { p: 2, seg: 2, f: 'gloss' }); b.lamp(F.puff(r * 0.24, r * 0.24, r * 0.12, 2, 2), '#ffffff', 1.4, r * 0.2, r * 0.3, r * 1.04); });
}

const E = new THREE.Euler();
let shared: THREE.MeshStandardMaterial | null = null;
const eyeSkin = () => (shared ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18 }));
/** Фрукт-глаз одним куском: мякоть, белок, радужка, зрачок, блик. */
const fruit = (v: number) => sculpt(`slop-fruiteye${v}`, () => {
  const c = new THREE.Color(), parts = ([[F.puff(0.42, 0.44, 0.42, 2.2, 4), [C.orange, C.lime, '#ff3f6a'][v], 0, 0, 0], [F.puff(0.3, 0.3, 0.2, 2, 3), '#fffaf0', 0, 0, 0.13], [F.puff(0.16, 0.16, 0.08, 2, 2), ['#8a3ff0', '#e0245e', '#12b5b0'][v], 0, 0, 0.22], [F.puff(0.08, 0.1, 0.05, 2, 2), INK, 0, 0, 0.255], [F.puff(0.035, 0.035, 0.02, 2, 1), '#ffffff', 0.03, 0.04, 0.28]] as const).map(([g, col, x, y, z]) => { const q = g.clone().translate(x, y, z), a = new Float32Array(q.getAttribute('position').count * 3); c.set(col); for (let i = 0; i < a.length; i += 3) c.toArray(a, i); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; });
  const all = mergeGeometries(parts); if (!all) throw new Error('SLOP_FRUIT_MERGE: части фрукта не склеились'); return all;
});

/** Где у фруктового дерева кончики веток: туда вешаются фрукты. */
const BOUGHS = new Map<number, THREE.Vector3[]>();
export const PLANTS: Record<string, PropSpec> = {
  shrooms: { variants: 4, base: 0.7, make(b, v) {
    const r = seeded(v * 5 + 1), n = 4 + (v % 2);
    for (let i = 0; i < n; i++) { const a = i * 1.7 + r(), d = i ? 0.28 + r() * 0.36 : 0, big = i ? 0.5 + r() * 0.4 : 1; shroom(b, Math.cos(a) * d, 0, Math.sin(a) * d, 0.58 * big, 0.27 * big, v, (r() - 0.5) * 0.9, 9); }
    for (let i = 0; i < 4; i++) { const a = r() * 6.28; b.add(F.leaf(0.36, 0.12, 0.7), v % 2 ? C.lime : C.teal, Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3, { r: [-0.6, -a + Math.PI / 2, 0], f: 'leaf' }); }
  } },
  shroomBig: { variants: 3, base: 0.7, make(b, v) {
    const n = [0, 3, 1][v];
    shroom(b, 0, 0, 0, 4.9 + v * 0.2, 2.3, n, [0.15, -0.12, 0.2][v], 26);
    // Поросль и трутовики слетают целиком, большая ножка стоит всегда.
    b.as('part', () => shroom(b, 1.05, 0, 0.5, 1.5, 0.62, n + 1, 0.5)); b.as('loose', () => shroom(b, -0.8, 0, 0.8, 0.95, 0.44, n + 2, -0.5)); b.as('part', () => shroom(b, -0.5, 0, -0.9, 1.9, 0.7, n + 1, -0.4), { at: 3 });
    // Юбочка и лестница из мелких трутовиков.
    b.as('part', () => b.add(F.turn([[0.38, 0], [0.92, -0.3], [1.0, -0.38], [0.86, -0.24], [0.38, 0.14]], 18), '#ffe6cc', 0.1, 3.5, 0, { f: 'leaf' }));
    for (let i = 0; i < 6; i++) { const a = i * 0.9; b.as('loose', () => b.add(F.turn([[0.001, 0], [0.34, 0.02], [0.36, 0.08], [0.001, 0.16]], 10), i % 2 ? C.orange : C.sun, Math.cos(a) * 0.5, 0.7 + i * 0.4, Math.sin(a) * 0.5, { f: 'soft' }), { at: i % 2 ? 2 : 1 }); }
  } },
  lamp: { variants: 3, base: 0.8, make(b, v) {
    // Цветок-светильник: стебель, сложенная ладошка из лепестков и светящаяся середина.
    const col = ['#ff5fd2', '#5ff2ff', '#c8ff5a'][v], stem = ['#1f9a7a', '#8a3ff0', '#e0245e'][v];
    b.as('frame', () => b.tube([[0, 0, 0], [0.18, 0.9, 0.05], [-0.1, 1.8, 0], [0.16, 2.45, 0.1]], 0.06, stem, { seg: 14, rad: 7 }), { whole: true });
    for (let i = 0; i < 5; i++) { const a = i * 1.26; b.add(F.leaf(0.75, 0.24, 0.8), stem, Math.cos(a) * 0.05, 0.05, Math.sin(a) * 0.05, { r: [-0.6, -a + Math.PI / 2, 0], f: 'leaf' }); }
    b.in(0.16, 2.45, 0.1, [0.55, v * 1.3, 0.1], () => {
      for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; b.as('loose', () => b.in(0, 0, 0, [0, a, 0], () => b.puff(0.2, 0.09, 0.5, TONES[v].high, 0, 0.06, 0.27, { p: 2.4, seg: 3, r: [-0.62, 0, 0], f: 'gloss' })), { at: i % 2 ? 1 : 2 }); }
      b.as('part', () => { b.lamp(F.puff(0.3, 0.3, 0.3, 2, 4), col, 3.2, 0, 0.16, 0); b.lamp(F.puff(0.1, 0.1, 0.1, 2, 2), '#ffffff', 3, 0.06, 0.3, 0.04); }, { at: 3 });
    });
  } },
  fruit: {
    variants: 3, base: 0.75,
    make(b, v) {
      const r = seeded(v * 11 + 4), tips = armTree(b, `slop-fruit${v}`, { tall: 2, r: 0.28, fingers: 5, len: 1.7, spread: 1.15, roots: 3, cell: 0.115, lean: 0.2 }, [1, 3, 0][v], v * 19 + 2);
      crown(b, new THREE.Vector3(0.1, 3.1, -0.15), 0.9, 6, [1, 3, 0][v], r);
      BOUGHS.set(v, tips);
      tips.forEach((t) => b.as('loose', () => b.tube([[t.x, t.y, t.z], [t.x + 0.03, t.y - 0.2, t.z + 0.1], [t.x, t.y - 0.36, t.z + 0.12]], 0.02, '#4a2a18', { seg: 4, rad: 5 })));
    },
    // Фрукты качаются, провожают взглядом и моргают вразнобой. На дерево — два вызова: сами фрукты и веки.
    live(group, v, seed) {
      const tips = BOUGHS.get(v)!, n = tips.length, body = dynamic(new THREE.InstancedMesh(fruit(v), eyeSkin(), n)), lids = dynamic(new THREE.InstancedMesh(F.puff(0.36, 0.36, 0.26, 2, 4), mat([C.orange, C.lime, '#ff3f6a'][v], { rough: 0.3 }), n)), m = new THREE.Matrix4(), l = new THREE.Matrix4();
      body.castShadow = true; group.add(body, lids);
      for (const q of [body, lids]) q.frustumCulled = false;
      return (_dt, t) => {
        tips.forEach((tip, i) => {
          const ph = i * 1.7 + seed, q = t * 0.7 + ph, k = (t * 0.33 + ph) % 1; m.makeRotationFromEuler(E.set(Math.sin(q * 0.7) * 0.25, Math.sin(q) * 0.7, Math.sin(q * 1.6) * 0.08)).setPosition(tip.x, tip.y - 0.55, tip.z + 0.12); body.setMatrixAt(i, m);
          const shut = k > 0.95 ? 1.02 : 0; lids.setMatrixAt(i, m.multiply(l.makeScale(shut, shut, shut).setPosition(0, 0, 0.11)));
        });
        body.instanceMatrix.needsUpdate = lids.instanceMatrix.needsUpdate = true;
      };
    },
  },
  light: { variants: 3, base: 0.85, make(b, v) {
    // Светофор вырос сам: стебель, листья, и сигналов на один больше.
    const lit = ['#ff3b47', '#ffd23f', '#4fe07a', '#c36bff'];
    b.as('frame', () => b.tube([[0, 0, 0], [0.12, 1, 0], [-0.1, 2, 0.04], [0, 2.7, 0]], 0.085, '#2f8f5a', { seg: 12, rad: 7 }), { whole: true });
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + v; b.add(F.leaf(0.8, 0.3, 0.9), i % 2 ? C.lime : '#2fae6a', 0, i < 3 ? 0.05 : 1.2, 0, { r: [-0.5, -a + Math.PI / 2, 0], f: 'leaf' }); }
    b.in(0, 3.05, 0, [0, v * 0.5 - 0.5, (v - 1) * 0.1], () => {
      b.as('part', () => b.plate(0.62, 0.42, 1.45, 0.16, '#33365a', 0, 0, 0, { r: [Math.PI / 2, 0, 0], c: 0.05 }), { at: 3 });
      lit.forEach((c, i) => b.as('part', () => { const y = 0.51 - i * 0.34; b.cyl(0.15, 0.17, 0.16, '#22254a', 0, y, 0.24, { r: [Math.PI / 2, 0, 0], seg: 14 }); const on = i === (v * 2) % 4; if (on) b.lamp(F.puff(0.24, 0.24, 0.12, 2, 3), c, 3.4, 0, y, 0.3); else b.puff(0.24, 0.24, 0.12, c, 0, y, 0.3, { p: 2, seg: 3, f: 'gloss' }); b.add(F.cyl(0.19, 0.17, 0.2, 14, 0), '#22254a', 0, y + 0.03, 0.34, { r: [Math.PI / 2, 0, 0], s: [1, 1, 0.45], f: 'leaf' }); }, { at: i === 1 ? 1 : i === 3 ? 3 : 2 }));
    });
  } },
  rock: { variants: 3, base: 0.6, make(b, v) {
    // Камень с лицом: нейросеть увидела его раньше всех.
    // Сложен из валунов: на арене за ним прячутся от волны, поэтому нижний цел всегда, а макушка, бок и нос отваливаются целиком.
    const r = seeded(v * 3 + 8), sockets: Bulb[] = [{ a: [-0.32, 1.02, 0.56], ra: 0.17, cut: true }, { a: [0.32, 1.02, 0.56], ra: 0.17, cut: true }];
    const boulder = (name: string, list: readonly Bulb[]) => { b.art(sculpt(`slop-rock-${name}${v}`, () => flesh(list, { cell: 0.13, k: 0.3, keep: 0.4, bump: (x, y, z) => 0.03 * Math.sin(x * 6 + z * 4) * Math.sin(y * 7) })), bark(3 - v)); };
    b.as('frame', () => boulder('body', [{ a: [-0.45, 0.4, 0], b: [0.4, 0.5, 0.05], ra: 0.72, rb: 0.78 }, ...sockets, { a: [-0.3, 0.52, 0.84], b: [0.32, 0.5 + v * 0.05, 0.82], ra: 0.09, cut: true, k: 0.08 }]), { whole: true });
    // Свежий скол под макушкой: пока она на месте, его не видно.
    b.as('frame', () => b.puff(0.96, 0.28, 0.86, TONES[3 - v].high, 0.08, 1.17, -0.08, { p: 2.8, seg: 4, f: 'soft' }));
    b.as('part', () => boulder('top', [{ a: [0.1, 1.0, -0.1], ra: 0.62 + v * 0.05 }, ...sockets]), { at: 3 }); b.as('part', () => boulder('side', [{ a: [-0.5 + v * 0.3, 0.9, 0], ra: 0.5 }]), { at: 2 }); b.as('loose', () => boulder('nose', [{ a: [0, 0.78, 0.72], b: [0, 0.98, 0.7], ra: 0.17, rb: 0.11 }]));
    for (const q of [-1, 1]) { b.as('loose', () => eye(b, q * 0.3, 0.98, 0.66, 0.15, [C.sun, C.pink, C.teal][v], [q * 0.12, 0]), { at: 2 }); b.as('loose', () => b.box(0.34, 0.09, 0.16, TONES[3 - v].low, q * 0.31, 1.15, 0.72, { r: [0.2, 0, q * (v - 1) * 0.3], c: 0.03 })); }
    b.as('loose', () => b.tube([[-0.3, 0.5, 0.84], [0, 0.44 + v * 0.06, 0.9], [0.32, 0.52, 0.82]], 0.045, INK, { seg: 8, rad: 6 }), { at: 2 }); for (let i = 0; i < 3; i++) b.as('loose', () => b.box(0.1, 0.1, 0.05, '#fff6e0', -0.14 + i * 0.14, 0.42 + v * 0.05, 0.9, { c: 0.02 }));
    b.as('part', () => b.puff(0.9, 0.22, 0.8, C.lime, 0, 1.5, -0.15, { p: 2.4, seg: 3, f: 'soft' })); b.as('part', () => b.puff(0.5, 0.18, 0.5, '#4fc86a', -0.45, 1.32, 0, { p: 2.4, seg: 2, f: 'soft' }));
    for (let i = 0; i < 3; i++) b.as('loose', () => shroom(b, -0.2 + i * 0.3, 1.5, -0.1 + r() * 0.2, 0.2 + r() * 0.15, 0.1 + r() * 0.05, v + i, 0, 8));
  } },
};
