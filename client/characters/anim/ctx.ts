/** Общее состояние кадра, которое получают все слои анимации. */
import * as THREE from 'three';
import type { CharacterFrame, Expression } from '../../contracts';
import { FAR } from '../../weapons/models/keycaps';
import type { Locomotion } from './locomotion';
import type { Measure } from './measure';
import type { Pose } from './pose';
import { LEFT, RIGHT, type HandGoal, type Skeleton } from './skeleton';

export interface Ctx {
  p: Pose;
  readonly sk: Skeleton;
  readonly m: Measure;
  readonly loco: Locomotion;
  f: CharacterFrame;
  t: number;
  dt: number;
  /** Разворот всего тела поверх yaw: удары с оборотом, выход в насмешку. */
  spin: number;
  /** Положение оружия, которое диктует клип (рамка как в таблице хватов), и его вес. */
  readonly gunTo: Float64Array;
  gunW: number;
  /** Вытянутые пальцы по рукам [левая, правая]: указательный и большой (знак «L»), 0..1. */
  readonly point: [number, number]; readonly thumb: [number, number];
  /** Раскрытая ладонь, 0..1: гладит. */
  readonly open: [number, number];
  /** Рот поверх речи: смех, крик. */
  mouth: number;
  /** Выражение от слоёв тела; сильнейшее по приоритету решает персонаж. */
  face: Expression | null;
}

/** Подмешать положение оружия: последний слой с полным весом побеждает. */
export function gunPose(c: Ctx, x: number, y: number, z: number, p: number, w: number, r: number, k: number): void {
  if (k <= 0) return;
  const g = c.gunTo, next = c.gunW + k * (1 - c.gunW), a = k / next;
  g[0] += (x - g[0]) * a; g[1] += (y - g[1]) * a; g[2] += (z - g[2]) * a; g[3] += (p - g[3]) * a; g[4] += (w - g[4]) * a; g[5] += (r - g[5]) * a;
  c.gunW = next;
}

const v = new THREE.Vector3();
export type Space = 'chest' | 'hips' | 'head' | 'root' | 'gun';

/** Положение, поворот и масштаб оружия в координатах героя: заполняет слой хватов. */
export const gun = { p: new THREE.Vector3(), q: new THREE.Quaternion(), k: 1, parts: {} as Readonly<Record<string, THREE.Object3D>> };

export function point(c: Ctx, s: Space, x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 {
  switch (s) {
    case 'chest': return c.sk.fromChest(out, x, y, z);
    case 'hips': return c.sk.fromHips(out, x, y, z);
    case 'head': return c.sk.fromHead(out, x, y, z);
    case 'gun': return out.set(x, y, z).multiplyScalar(gun.k).applyQuaternion(gun.q).add(gun.p);
    case 'root': return out.set(x, y, z);
  }
}
/** Увести ладонь к точке в системе части тела. */
export function hand(c: Ctx, side: 0 | 1, s: Space, x: number, y: number, z: number, w: number): HandGoal {
  return c.sk.goals[side].mix(point(c, s, x, y, z, v), w);
}
/** Ладонь на подвижной детали оружия: крышке, бутыли, картридже. Смещение — в осях самой детали. */
export function handOnPart(c: Ctx, side: 0 | 1, name: string, x: number, y: number, z: number, w: number): void {
  const part = gun.parts[name];
  if (!part) throw new Error(`ANIM_PART_MISSING: у оружия ${c.f.weapon} нет детали «${name}»`);
  v.set(x, y, z).applyQuaternion(part.quaternion).add(part.position).multiplyScalar(gun.k).applyQuaternion(gun.q).add(gun.p);
  c.sk.goals[side].mix(v, w);
}
const qp = new THREE.Quaternion(), LAY = new THREE.Quaternion(), basis = new THREE.Matrix4(), bx = new THREE.Vector3(0, -1, 0), by = new THREE.Vector3(), bz = new THREE.Vector3();
/**
 * Левая ладонь плашмя на детали, у которой +Y — наружу от поверхности, −Z — вперёд: lay — на сколько радиан пальцы
 * довёрнуты от «поперёк» к «назад», up — зазор до середины кисти.
 */
export function palmOnPart(c: Ctx, name: string, lay: number, up: number, w: number): void {
  handOnPart(c, LEFT, name, 0, up, 0, w);
  by.set(-Math.cos(lay), 0, -Math.sin(lay)); bz.crossVectors(bx, by); LAY.setFromRotationMatrix(basis.makeBasis(bx, by, bz));
  c.sk.goals[LEFT].orient(qp.copy(gun.q).multiply(gun.parts[name].quaternion).multiply(LAY), w);
}
const EDGE = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0)));
/** Левая ладонь на дальнем ребре клавиатуры, зеркально правой: пальцы навстречу, локоть в сторону. */
export function edgeInPalm(c: Ctx, w: number): void {
  if (w <= 0) return;
  hand(c, LEFT, 'gun', 0, 0, FAR, w).aimElbow(-1, -0.45, 0.1, w).orient(qp.copy(gun.q).multiply(EDGE), w);
}
/** Обе руки зеркально: x — наружу. */
export function hands(c: Ctx, s: Space, x: number, y: number, z: number, w: number, ex: number, ey: number, ez: number): void {
  hand(c, RIGHT, s, x, y, z, w).aimElbow(ex, ey, ez, w);
  hand(c, LEFT, s, -x, y, z, w).aimElbow(-ex, ey, ez, w);
}
