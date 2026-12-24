/**
 * Картинки рабочего стола: клавиши, экранчик и гравировка клавиатуры, кружка, капча. Своя текстура, а не общий атлас:
 * одних надписей на клавишах хватило бы, чтобы вытеснить оттуда соседей. Материал — тот же, меняется только картинка.
 */
import * as THREE from 'three';
import { canvasTexture } from '../../gfx/kit';
import { BLANK_UV, type Draw } from './atlas';
import { type Forge, forged, type Opt, ownUber, part, type UberMaterial } from './forge';

export const DESK = { w: 2048, h: 1024 } as const;
/** Прозрачный уголок: сюда смотрят детали без картинки. */
const NIL = [(DESK.w - 8) / DESK.w, 8 / DESK.h] as const;
interface Slot { x: number; y: number; k: number; w: number; h: number; draw: Draw }
const slots = new Map<string, Slot>();

/** Место картинки: левый верхний угол в точках текстуры, масштаб k и размеры, в которых её рисует draw. */
export function ink(name: string, x: number, y: number, k: number, w: number, h: number, draw: Draw): string {
  const X = x + w * k, Y = y + h * k;
  if (X > DESK.w || Y > DESK.h || (X > DESK.w - 16 && Y > DESK.h - 16)) throw new Error(`WEAPON_INK_OUTSIDE: картинка «${name}» не влезает в текстуру`);
  for (const [n, s] of slots) if (x < s.x + s.w * s.k && s.x < X && y < s.y + s.h * s.k && s.y < Y) throw new Error(`WEAPON_INK_OVERLAP: картинки «${name}» и «${n}» наезжают друг на друга`);
  slots.set(name, { x, y, k, w, h, draw }); return name;
}
/** [u0, v0, u1, v1], v снизу вверх. sub — кусок картинки в её долях, y сверху. */
export function inkRect(name: string, sub: readonly [number, number, number, number] = [0, 0, 1, 1]): [number, number, number, number] {
  const s = slots.get(name); if (!s) throw new Error(`WEAPON_INK_UNKNOWN: нет картинки «${name}»`);
  const u = (q: number) => (s.x + s.w * s.k * q) / DESK.w, v = (q: number) => 1 - (s.y + s.h * s.k * q) / DESK.h; return [u(sub[0]), v(sub[3]), u(sub[2]), v(sub[1])];
}
/** Развёртка детали 0..1 ложится на картинку; деталь потом кладут с rawUv. */
export function dress(g: THREE.BufferGeometry, name: string, sub?: readonly [number, number, number, number]): THREE.BufferGeometry {
  const [u0, v0, u1, v1] = inkRect(name, sub), t = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < t.count; i++) t.setXY(i, u0 + (u1 - u0) * t.getX(i), v0 + (v1 - v0) * t.getY(i));
  return g;
}
/** Наклейка w×h лицом в +Z: прозрачные места не рисуются, under — цвет под полупрозрачными. */
export const stick = (f: Forge, name: string, w: number, h: number, under: string, x: number, y: number, z: number, o: Opt = {}, sub?: readonly [number, number, number, number]) =>
  f.add(dress(new THREE.PlaneGeometry(w, h), name, sub), under, x, y, z, { clear: true, ...o, rawUv: true });

let tex: THREE.CanvasTexture | undefined;
export function deskTexture(): THREE.CanvasTexture {
  if (tex) return tex;
  tex = canvasTexture(DESK.w, DESK.h, (g) => { for (const s of slots.values()) { g.save(); g.translate(s.x, s.y); g.scale(s.k, s.k); g.beginPath(); g.rect(0, 0, s.w, s.h); g.clip(); s.draw(g, s.w, s.h); g.restore(); } });
  tex.premultiplyAlpha = true; tex.anisotropy = 8; return tex;
}
let shared: UberMaterial | undefined;
/** Общий материал настольных вещей: одна сборка шейдера с остальным оружием. */
export function deskUber(): UberMaterial { if (!shared) { shared = ownUber(); shared.map = deskTexture(); } return shared; }

/** Деталь из кузницы под эту текстуру: места без картинки переводятся в её прозрачный уголок. */
export function deskForged(key: string, make: (f: Forge) => void): THREE.BufferGeometry {
  return forged(key, (f) => {
    make(f);
    const build = f.build.bind(f);
    f.build = (twin) => { const g = build(twin), t = g.getAttribute('uv') as THREE.BufferAttribute; for (let i = 0; i < t.count; i++) if (Math.abs(t.getX(i) - BLANK_UV[0]) < 1e-6 && Math.abs(t.getY(i) - BLANK_UV[1]) < 1e-6) t.setXY(i, NIL[0], NIL[1]); return g; };
  });
}
export const deskPart = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0, m: THREE.Material = deskUber()) => part(g, x, y, z, m);
