/**
 * Крошка от попаданий: у каждого материала своя. Стены спрашивают покрытие (world/skins/crumbs.ts), мебель — вещество
 * предмета и цвет той детали, в которую попали. Всё частицами: настоящие куски летят только от сильных ударов (onRubble).
 */
import * as THREE from 'three';
import { breakable, type Stuff } from '../../shared/breakables';
import type { World } from '../../shared/sim/world';
import { GEAR, PANE, type Crumb, type Extra, type Family } from '../world/skins/crumbs';
import { crumbOf } from '../world/surfaces';
import { touchOf } from '../world/touch';
import { D, R, hemi, many, rnd, type Ctx } from './ctx';
import type { DecalCell } from './decals';
import type { Style } from './particles';
import { S } from './styles';

/** Семейства стен и то, из чего бывает ещё и мебель. */
export type Bits = Family | 'plastic' | 'glass' | 'paper' | 'leaf' | 'feather';
/** Во что попали: чем это крошится, каких цветов, держится ли там след и выбоина. */
export interface Matter { bits: Bits; colors: readonly THREE.Color[]; extra?: Extra; /** Покрытие стены; у мебели и механизмов выбоин нет. */ crumb: Crumb | null; /** Есть за что держаться следу от пули. */ solid: boolean }

const OF: Record<Stuff, Bits> = { wood: 'wood', electronics: 'electro', glass: 'glass', plastic: 'plastic', metal: 'metal', soft: 'cloth', paper: 'paper', water: 'glass', stone: 'stone', plant: 'leaf', ceramic: 'tile', cloth: 'cloth', feather: 'feather', sand: 'earth' };
const BY = { metal: 'metal', soft: 'cloth', leaf: 'leaf', plastic: 'plastic' } as const;
/** Дальше этого от ближайшей детали пуля пришла в пустоту внутри габарита: крошка летит, а следу висеть не на чем. */
const HOLD = 0.07;
const known = new WeakMap<Crumb, Matter>(), own = new THREE.Color(), GREY = new THREE.Color('#9aa0ae');

function ofCrumb(k: Crumb, crumb: Crumb | null): Matter {
  let m = known.get(k);
  if (!m) known.set(k, (m = { bits: k.family, colors: [...k.colors, k.colors[0], k.under[0]].map((c) => new THREE.Color(c)), extra: k.extra, crumb, solid: true }));
  return m;
}
const pane: Matter = { ...ofCrumb(PANE, null), bits: 'glass' }, piece: { bits: Bits; colors: THREE.Color[]; crumb: null; solid: boolean } = { bits: 'plastic', colors: [own], crumb: null, solid: true };

/** Что в этой точке этой грани. У предметов ответ общий на все вызовы: читать сразу. */
export function matterAt(world: World, box: number, x: number, y: number, z: number, nx: number, ny: number, nz: number): Matter {
  const prop = world.propOf[box], mat = world.mats[box];
  if (prop >= 0) {
    const kind = world.map.props[prop].kind, stuff = breakable(kind)?.stuff, t = touchOf(world)?.prop(prop, x, y, z);
    own.copy(t ? t.color : GREY);
    // Чего нет в таблице прочности, то крошится по отделке детали.
    piece.bits = stuff ? OF[stuff] : t ? BY[t.finish] : 'metal'; piece.solid = !t || t.near < HOLD;
    return piece;
  }
  if (mat === null) return ofCrumb(GEAR, null);
  if (mat === 'window' || mat === 'glass') return pane;
  const axis = Math.abs(nx) > 0.5 ? 0 : Math.abs(ny) > 0.5 ? 1 : 2, k = crumbOf(mat, axis, nx + ny + nz > 0 ? 1 : -1, axis === 1 ? y : 0);
  return ofCrumb(k, k);
}

/** Частицы семейства: [вид, сколько на пулю, скорость от стены, разлёт вбок]. dust — сколько пыли. */
interface Spray { chips: readonly (readonly [Style, number, number, number])[]; dust: number; sparks: number; mark: DecalCell }
const SPRAY: Record<Bits, Spray> = {
  tile: { chips: [[S.cTile, 4.5, 3.4, 2.2], [S.cGrit, 3, 3.6, 2.6]], dust: 1.6, sparks: 0.7, mark: 'pTile' },
  plaster: { chips: [[S.cFlake, 4.5, 2.4, 1.7], [S.cGrit, 2, 2.6, 2]], dust: 3.2, sparks: 0, mark: 'pRock' },
  brick: { chips: [[S.cRock, 4, 3, 1.9], [S.cGrit, 4, 3.2, 2.4]], dust: 2.8, sparks: 0.3, mark: 'pRock' },
  stone: { chips: [[S.cRock, 4.5, 3.2, 2], [S.cGrit, 3, 3.4, 2.6]], dust: 2.4, sparks: 0.8, mark: 'pRock' },
  wood: { chips: [[S.cSplint, 6, 3, 2]], dust: 1.1, sparks: 0, mark: 'pWood' },
  metal: { chips: [[S.cScale, 3, 2.4, 1.9]], dust: 0.5, sparks: 7, mark: 'pMetal' },
  gold: { chips: [[S.cCurl, 3.2, 2.8, 2], [S.cGlint, 3, 2.4, 2]], dust: 0.3, sparks: 3, mark: 'pMetal' },
  electro: { chips: [[S.cChip, 2.2, 3, 2], [S.cScale, 1.6, 2.4, 2]], dust: 0.6, sparks: 6, mark: 'pMetal' },
  ice: { chips: [[S.cIce, 6, 3.4, 2.4], [S.cGrit, 2, 3, 2.4]], dust: 1.6, sparks: 0, mark: 'pIce' },
  earth: { chips: [[S.cClod, 5, 2.6, 1.7], [S.cGrit, 3, 3, 1.8]], dust: 2.2, sparks: 0, mark: 'pSoft' },
  cloth: { chips: [[S.cTuft, 4.2, 1.9, 1.5]], dust: 0.9, sparks: 0, mark: 'pSoft' },
  pixel: { chips: [[S.cPixel, 7, 3, 2.2]], dust: 0, sparks: 0, mark: 'pPixel' },
  plastic: { chips: [[S.cScale, 3.5, 2.6, 2]], dust: 0.8, sparks: 0.5, mark: 'pMetal' },
  glass: { chips: [[S.cIce, 6, 3, 2.4]], dust: 0.4, sparks: 0, mark: 'crackBig' },
  paper: { chips: [[S.cSheet, 1.4, 1.8, 1.5], [S.cFlake, 2.4, 2, 1.6]], dust: 0.8, sparks: 0, mark: 'pSoft' },
  leaf: { chips: [[S.cLeaf, 4, 2.2, 1.7]], dust: 0.2, sparks: 0, mark: 'pSoft' },
  feather: { chips: [[S.cFeather, 5, 1.8, 1.6]], dust: 0.4, sparks: 0, mark: 'pSoft' },
};
const EXTRA: Record<Extra, readonly [Style, number]> = { fluff: [S.cFluff, 1.6], key: [S.key, 1], paper: [S.cSheet, 1.1], bill: [S.cBill, 1.2], folder: [S.cSheet, 1.3], petal: [S.cPetal, 1], snow: [S.cSnow, 4], slime: [S.cSlime, 3], coin: [S.coin, 0.8] };
export const markOf = (m: Matter): DecalCell => SPRAY[m.bits].mark;
export const colorOf = (m: Matter): THREE.Color => m.colors[0];

/** Выброс крошки. power: 1 — пуля, 3 — рельса, 6 — выломало яму. */
export function crumble(c: Ctx, m: Matter, x: number, y: number, z: number, nx: number, ny: number, nz: number, power: number): void {
  // Вдали крошку не разглядеть, а мест под частицы на всех одно: чем дальше, тем её меньше.
  const s = SPRAY[m.bits], p = c.p, dist = Math.hypot(x - c.cam.x, y - c.cam.y, z - c.cam.z), some = Math.min(1, Math.max(0.2, 1.35 - dist / 24)), big = 1 + Math.min(1.1, (power - 1) * 0.2), fast = 1 + Math.min(0.9, (power - 1) * 0.16), wide = Math.min(0.22, 0.02 * power);
  for (const [style, n, along, side] of s.chips) for (let i = many(c, n * power * some); i > 0; i--) {
    hemi(nx, ny, nz, rnd(0.25, 1) * along * fast, rnd(0.2, 1) * side * fast);
    const o = p.emit(style, x + R(wide) * (1 - Math.abs(nx)), y + R(wide) * (1 - Math.abs(ny)), z + R(wide) * (1 - Math.abs(nz)), D.x, D.y + 0.5, D.z, big * rnd(0.7, 1.25)), k = m.colors[(Math.random() * m.colors.length) | 0], q = rnd(0.86, 1.12);
    p.tint(o, k.r * q, k.g * q, k.b * q);
  }
  for (let i = many(c, s.sparks * power * some); i > 0; i--) { hemi(nx, ny, nz, rnd(0.3, 1) * 4.2 * fast, rnd(0.2, 1) * 3.2 * fast); p.emit(S.spark, x, y, z, D.x, D.y, D.z, 0.9 + power * 0.06); }
  for (let i = many(c, s.dust * Math.sqrt(power) * some); i > 0; i--) { hemi(nx, ny, nz, rnd(0.3, 1.3) * fast, rnd(0.1, 0.7)); const k = m.colors[0]; p.tint(p.emit(S.cDust, x + nx * 0.04, y + ny * 0.04, z + nz * 0.04, D.x, D.y, D.z, 0.75 + power * 0.14), 0.35 + k.r * 0.6, 0.34 + k.g * 0.6, 0.35 + k.b * 0.6); }
  if (!m.extra) return;
  const [style, n] = EXTRA[m.extra];
  for (let i = many(c, n * Math.min(4, power) * some); i > 0; i--) { hemi(nx, ny, nz, rnd(0.6, 2.4), rnd(0.4, 1.6)); p.emit(style, x, y, z, D.x, D.y + 0.7, D.z); }
}
