/** Общий верстак механизмов: чем пользуются все виды ворот, площадок, ловушек и точек действий. */
import * as THREE from 'three';
import type { V3 } from '../../../shared/protocol';
import type { StoryLevel } from '../../../shared/story/types';
import type { World } from '../../../shared/sim/world';
import { F, Particles, style, type Style } from '../../fx/particles';
import type { LevelScene } from '../contracts';
import type { Cut, Part, Parts } from './parts';
import type { Sheets } from './sheets';
import type { Theme } from './theme';

export interface Shop {
  scene: LevelScene; world: World; level: StoryLevel; theme: Theme;
  parts: Parts; light: Sheets; motes: Motes;
}
/** Один механизм на уровне. */
export interface Unit {
  id: string;
  /** Центр и размах: по ним решаем, рисовать ли свет и частицы. */
  at: THREE.Vector3; r: number;
  /** near — близко ли глаз: вдали свет и частицы не нужны, а детали двигаются всегда. */
  update(dt: number, t: number, near: boolean): void;
  /** Механизм переключили прямо сейчас. */
  switched?(on: boolean): void;
  /** Катапульта выстрелила. */
  launched?(): void;
}

export const R = (k = 1) => (Math.random() * 2 - 1) * k;
export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
/** Сколько штук выпустить за кадр при такой частоте в секунду. */
export const count = (perSecond: number, dt: number) => Math.floor(perSecond * dt + Math.random());
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Клуб настоящего пламени: у боевого огня в палитре есть розовый, здесь он ни к чему. */
export const BLAZE = style({ cells: ['puff0', 'puff1', 'puff2'], life: [0.25, 0.5], size: [0.3, 0.9], colors: [[2.4, 0.5, 0.05], [2.4, 1.1, 0.15], [1.6, 0.22, 0.03]], alpha: 0.85, add: 0.45, drag: 4, grav: -2.5, spin: 2, turn: 3.14, fade: 1.3 });

/** Частицы механизмов: общий с боем атлас, но свой буфер — долгие струи не вытесняют искры перестрелки. */
export class Motes extends Particles {
  /** Доля частиц по качеству графики. */
  amount = 1;
  /** rate — штук в секунду; box — разброс места, spread — разброс скорости. */
  spray(s: Style, rate: number, dt: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, box: number, spread: number, scale = 1, alpha = 1): void {
    for (let i = count(rate * this.amount, dt); i > 0; i--) this.emit(s, x + R(box), y + R(box), z + R(box), vx + R(spread), vy + R(spread), vz + R(spread), scale, alpha);
  }
  /** Разом n штук. */
  burst(s: Style, n: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, box: number, spread: number, scale = 1, alpha = 1): void { this.spray(s, n, 1, x, y, z, vx, vy, vz, box, spread, scale, alpha); }
  /** Цвет последней выпущенной частицы. */
  dye(o: number, c: THREE.Color, k = 1): number { return this.tint(o, c.r * k, c.g * k, c.b * k); }
  look(o: number, cell: number, aspect: number): void { this.data[o + F.CELL] = cell; this.data[o + F.ASPECT] = aspect; }
}

/** Плавно вести число к цели за seconds секунд, без перелёта. */
export const toward = (v: number, to: number, dt: number, seconds: number) => (v < to ? Math.min(to, v + dt / seconds) : Math.max(to, v - dt / seconds));

/** Прямоугольный проём: где стоит, куда повёрнут и чем срезать то, что уезжает в стены. */
export interface Frame {
  /** Узел в середине порога: X вдоль ширины, Y вверх, Z наружу. */
  root: Part; w: number; h: number; d: number;
  wide: Cut; tall: Cut;
  /** Проём лежит плашмя: люк в полу. */
  flat: boolean;
  c: THREE.Vector3;
}
export function frameOf(s: Shop, min: V3, max: V3): Frame {
  const dx = max[0] - min[0], dy = max[1] - min[1], dz = max[2] - min[2], cx = (min[0] + max[0]) / 2, cz = (min[2] + max[2]) / 2;
  const flat = dy < 0.7 && dx > 1.2 && dz > 1.2, alongX = dx >= dz, root = s.parts.add(null);
  const cut = (k: 0 | 1 | 2): Cut => ({ axis: (k + 1) as 1 | 2 | 3, lo: min[k], hi: max[k] });
  const c = v3(cx, (min[1] + max[1]) / 2, cz);
  if (flat) {
    // Люк: «верх» створок смотрит вдоль короткой стороны пола.
    root.at(alongX ? cx : min[0], min[1] + dy / 2, alongX ? max[2] : cz).turn(-Math.PI / 2, 0, 0);
    if (!alongX) root.r.set(-Math.PI / 2, 0, -Math.PI / 2, 'XYZ');
    return { root, w: alongX ? dx : dz, h: alongX ? dz : dx, d: dy, wide: cut(alongX ? 0 : 2), tall: cut(alongX ? 2 : 0), flat, c };
  }
  root.at(cx, min[1], cz).turn(0, alongX ? 0 : Math.PI / 2, 0);
  return { root, w: alongX ? dx : dz, h: dy, d: alongX ? dz : dx, wide: cut(alongX ? 0 : 2), tall: cut(1), flat, c };
}
/** Мировые оси проёма: для световых листов, которые кладут не деталями. */
export function axesOf(f: Frame): { x: THREE.Vector3; y: THREE.Vector3; z: THREE.Vector3; o: THREE.Vector3 } {
  const m = f.root.place(), x = v3(), y = v3(), z = v3();
  m.extractBasis(x, y, z);
  return { x, y, z, o: v3().setFromMatrixPosition(m) };
}
/** Расстояние вниз до видимого пола; far — если пола нет. */
export function drop(w: World, x: number, y: number, z: number, far: number): number { const h = w.ray(x, y, z, 0, -1, 0, far, true); return h ? h.t : far; }
export function rise(w: World, x: number, y: number, z: number, far: number): number { const h = w.ray(x, y, z, 0, 1, 0, far, true); return h ? h.t : far; }
