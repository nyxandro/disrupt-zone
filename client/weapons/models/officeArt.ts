/**
 * Картинки офисного оружия — Диффузора и Боевого кулера — на своём листе: общий атлас уже занят другими стволами.
 * Материал тот же, что у остального оружия (та же программа видеокарты), отличается только текстурой.
 */
import * as THREE from 'three';
import { canvasTexture } from '../../gfx/kit';
import { BLANK_UV, type Draw } from './atlas';
import { type Forge, type Opt, ownUber, type UberMaterial } from './forge';

const RES = 2, UW = 1024, UH = 512, PAD = 3;
export type Art = string & { readonly art: true };
interface Slot { x: number; y: number; w: number; h: number; draw: Draw }
const slots = new Map<string, Slot>();
// Детали без картинки смотрят в одну точку: вокруг неё лист обязан остаться прозрачным.
const HOLE = { x: BLANK_UV[0] * UW, y: (1 - BLANK_UV[1]) * UH, r: 10 };
let px = 0, py = 0, shelf = 0;
/** Своя картинка: звать один раз на верхнем уровне файла модели; размеры в условных точках, текстура вдвое чётче. */
export function defineArt(name: string, w: number, h: number, draw: Draw): Art {
  if (slots.has(name)) throw new Error(`WEAPON_ART_TWICE: картинка «${name}» уже есть на листе`);
  const fits = () => !(px + PAD < HOLE.x + HOLE.r && px + PAD + w > HOLE.x - HOLE.r && py + PAD < HOLE.y + HOLE.r && py + PAD + h > HOLE.y - HOLE.r);
  while (px + w + PAD * 2 > UW || !fits()) { if (px + w + PAD * 2 > UW) { px = 0; py += Math.max(shelf, 8); shelf = 0; } else px += 8; if (py > UH) break; }
  if (py + h + PAD * 2 > UH) throw new Error(`WEAPON_ART_FULL: на листе не осталось места для «${name}»`);
  slots.set(name, { x: px + PAD, y: py + PAD, w, h, draw }); px += w + PAD * 2; shelf = Math.max(shelf, h + PAD * 2);
  return name as Art;
}
/** Натянуть картинку или её клетку [столбец, ряд, столбцов, рядов] на UV детали. */
export function onArt(g: THREE.BufferGeometry, art: Art, sub: readonly [number, number, number, number] = [0, 0, 1, 1]): THREE.BufferGeometry {
  const s = slots.get(art), uv = g.getAttribute('uv') as THREE.BufferAttribute; if (!s) throw new Error(`WEAPON_ART_UNKNOWN: нет картинки «${art}»`);
  const [c, r, cols, rows] = sub, w = s.w / cols, h = s.h / rows;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (s.x + w * (c + uv.getX(i))) / UW, 1 - (s.y + h * (r + 1 - uv.getY(i))) / UH);
  return g;
}
/** Наклейка: как Forge.decal, но со своего листа. */
export const sticker = (f: Forge, art: Art, w: number, h: number, under: string, x: number, y: number, z: number, o: Omit<Opt, 'sub' | 'cell'> & { sub?: readonly [number, number, number, number] } = {}) => { const { sub, ...rest } = o; return f.add(onArt(new THREE.PlaneGeometry(w, h), art, sub), under, x, y, z, { clear: true, ...rest, rawUv: true }); };

let shared: UberMaterial | undefined;
/** Общий материал офисного оружия. Не менять и не выбрасывать: им рисуются все экземпляры сразу. */
export function officeUber(): UberMaterial {
  if (shared) return shared;
  const t = canvasTexture(UW * RES, UH * RES, (g) => { for (const s of slots.values()) { g.save(); g.scale(RES, RES); g.translate(s.x, s.y); g.beginPath(); g.rect(0, 0, s.w, s.h); g.clip(); s.draw(g, s.w, s.h); g.restore(); } });
  t.premultiplyAlpha = true; t.anisotropy = 8;
  shared = ownUber(); shared.map = t; return shared;
}
