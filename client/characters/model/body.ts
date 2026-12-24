/** Общий каркас фигурки и типовые детали: торс, руки, ноги, кисти, ботинки, командные метки. */
import * as THREE from 'three';
import type { HeroDef, HeroId } from '../../../shared/heroes';
import { HEROES } from '../../../shared/heroes';
import type { TeamId } from '../../../shared/config';
import { TEAMS } from '../../../shared/config';
import { Atlas } from './atlas';
import type { Region } from './atlas';
import type { FaceSpec } from './face';
import type { JiggleSpec } from './jiggle';
import type { Look, SkinFn } from './sculpt';
import { Sculpt, smooth } from './sculpt';
import type { LoftOptions, P3, Ring } from './shapes';
import { HeadShape, ball, cap, loft, tube } from './shapes';

/** -1 — левая сторона героя (-X), 1 — правая. */
export type Side = -1 | 1;
export const SIDES: readonly Side[] = [-1, 1];
export const suf = (s: Side) => (s < 0 ? 'L' : 'R');

/** Высоты и вылеты суставов в метрах от пола. */
export interface Frame {
  hips: number; spine: number; chest: number; neck: number; head: number;
  shoulderX: number; shoulderY: number; elbowY: number; handY: number;
  hipX: number; hipY: number; kneeY: number; footY: number;
}
/** Обычный масштаб кисти. */
export const GRIP = 1.25;
const FRAME: Frame = {
  hips: 0.86, spine: 0.98, chest: 1.15, neck: 1.39, head: 1.45,
  shoulderX: 0.27, shoulderY: 1.32, elbowY: 1.05, handY: 0.81,
  hipX: 0.115, hipY: 0.82, kneeY: 0.46, footY: 0.1,
};

export type Bones = (name: string) => THREE.Object3D;
export type Animate = (dt: number, t: number, speed: number) => void;
export interface HeroPlan {
  body: Body;
  /** null — лицо не лепное (экран). */
  face: FaceSpec | null;
  jiggles: JiggleSpec[];
  /** Передняя грань штанов относительно таза — оттуда льётся струя. */
  hoseZ: number;
  /** Масштаб кисти: от него зависит центр ладони. */
  gripScale: number;
  /** Живые детали: вентилятор, лучи, фонтан. Вызывается один раз на экземпляр. */
  animate?: (bones: Bones) => Animate;
  /** Лицо-монитор: где висит и какого размера. */
  screen?: { bone: string; at: P3; w: number; h: number; bulge: number };
}

export const cloth = (color: Look['color'], rough = 0.82): Look => ({ color, rough });
export const vinyl = (color: Look['color'], rough = 0.42): Look => ({ color, rough });
export const gold: Look = { color: '#ffc23a', rough: 0.22, metal: 0.85 };
export const chrome: Look = { color: '#c9d2de', rough: 0.25, metal: 0.8 };
export const lit = (color: string, glow = 1.3): Look => ({ color, rough: 0.4, glow });

export class Body {
  readonly s = new Sculpt();
  readonly atlas = new Atlas();
  readonly def: HeroDef;
  readonly teamColor: string;
  readonly f: Frame;
  constructor(hero: HeroId, readonly team: TeamId, frame: Partial<Frame> = {}) {
    this.def = HEROES[hero];
    this.teamColor = TEAMS[team].color;
    const f = (this.f = { ...FRAME, ...frame }), { s } = this;
    s.bone('hips', null, [0, f.hips, 0]);
    s.bone('spine', 'hips', [0, f.spine - f.hips, 0]);
    s.bone('chest', 'spine', [0, f.chest - f.spine, 0]);
    s.bone('neck', 'chest', [0, f.neck - f.chest, 0]);
    s.bone('head', 'neck', [0, f.head - f.neck, 0]);
    s.bone('jaw', 'head', [0, 0, 0]);
    for (const side of SIDES) {
      const k = suf(side);
      s.bone(`shoulder${k}`, 'chest', [side * f.shoulderX, f.shoulderY - f.chest, 0]);
      s.bone(`elbow${k}`, `shoulder${k}`, [0, f.elbowY - f.shoulderY, 0]);
      s.bone(`hand${k}`, `elbow${k}`, [0, f.handY - f.elbowY, 0]);
      s.bone(`hip${k}`, 'hips', [side * f.hipX, f.hipY - f.hips, 0]);
      s.bone(`knee${k}`, `hip${k}`, [0, f.kneeY - f.hipY, 0]);
      s.bone(`foot${k}`, `knee${k}`, [0, f.footY - f.kneeY, 0]);
    }
  }

  get teamLook(): Look { return lit(this.teamColor, 0.32); }

  /** Туловище гнётся по высоте: таз → поясница → грудь. */
  spineSkin: SkinFn = (p) => {
    const f = this.f;
    if (p.y < f.spine) return ['hips', 'spine', smooth(f.hips + 0.01, f.spine + 0.02, p.y)];
    return ['spine', 'chest', smooth(f.spine + 0.03, f.chest + 0.03, p.y)];
  };
  armSkin(side: Side): SkinFn {
    const a = `shoulder${suf(side)}`, b = `elbow${suf(side)}`, y = this.f.elbowY;
    return (p) => [a, b, smooth(y + 0.055, y - 0.055, p.y)];
  }
  legSkin(side: Side): SkinFn {
    const a = `hip${suf(side)}`, b = `knee${suf(side)}`, y = this.f.kneeY;
    return (p) => [a, b, smooth(y + 0.075, y - 0.075, p.y)];
  }

  /** Срезы торса — в высотах от пола. */
  torso(rings: readonly Ring[], look: Look, o: LoftOptions & { region?: Region; skin?: SkinFn } = {}): this {
    this.s.add(loft(rings.map((r) => ({ ...r, y: r.y - this.f.hips })), { seg: 20, sub: 2, ...o }), look, { bone: 'hips', skin: o.skin ?? this.spineSkin, region: o.region });
    return this;
  }
  /** Рука: срезы от плеча (y=0) вниз. joint — высота плечевого купола, шар в локте держит объём на сгибе. */
  arm(side: Side, rings: readonly Ring[], look: Look, o: LoftOptions & { region?: Region; joint?: number; elbow?: number } = {}): this {
    const k = suf(side);
    this.s.add(loft(rings, { seg: 11, sub: 1, top: o.joint ?? 0.03, bottom: 0, ...o }), look, { bone: `shoulder${k}`, skin: this.armSkin(side), region: o.region });
    if (o.elbow) this.s.add(ball(9), look, { bone: `elbow${k}`, scale: o.elbow * 0.975 });
    return this;
  }
  leg(side: Side, rings: readonly Ring[], look: Look, o: LoftOptions & { region?: Region; joint?: number; knee?: number } = {}): this {
    const k = suf(side);
    this.s.add(loft(rings, { seg: 13, sub: 1, top: o.joint ?? 0.02, bottom: 0, ...o }), look, { bone: `hip${k}`, skin: this.legSkin(side), region: o.region });
    if (o.knee) this.s.add(ball(9), look, { bone: `knee${k}`, scale: o.knee * 0.975 });
    return this;
  }

  /**
   * Кисть-полукулак: пальцы обхватывают ось Z в точке хвата, большой палец смотрит вперёд,
   * ладонь — к бедру. Рукоять проходит сквозь кулак, не задевая пальцев.
   */
  hand(side: Side, look: Look, o: { scale?: number; nail?: Look; fingers?: 3 | 4; finger?: Look } = {}): this {
    const bone = `hand${suf(side)}`, k = o.scale ?? GRIP, n = o.fingers ?? 4;
    const at = (x: number, y: number, z: number): P3 => [x * k, y * k, z * k];
    this.s.add(ball(10), look, { bone, at: at(side * 0.014, -0.05, 0), scale: [0.036 * k, 0.062 * k, 0.058 * k] });
    this.s.add(ball(8), look, { bone, at: at(side * 0.004, -0.004, 0), scale: [0.042 * k, 0.036 * k, 0.042 * k] });
    const r = (n === 4 ? 0.0185 : 0.0235) * k, gap = n === 4 ? 0.029 : 0.038;
    for (let i = 0; i < n; i++) {
      const z = (i - (n - 1) / 2) * gap, long = 1 - Math.abs(i - (n - 1) / 2) * 0.05;
      const pts: P3[] = [at(side * 0.026, -0.078, z), at(side * 0.03, -0.118 * long, z), at(side * 0.004, -0.15 * long, z * 0.96), at(-side * 0.03, -0.138 * long, z * 0.92), at(-side * 0.034, -0.108, z * 0.9)];
      this.s.add(tube(pts, r, { seg: 6, steps: 5, caps: 'end' }), o.finger ?? look, { bone });
      if (o.nail) this.s.add(ball(6), o.nail, { bone, at: at(-side * 0.047, -0.112, z * 0.9), scale: [0.008 * k, 0.026 * k, 0.013 * k] });
    }
    const thumb: P3[] = [at(side * 0.008, -0.035, -0.04), at(-side * 0.012, -0.06, -0.068), at(-side * 0.036, -0.092, -0.062)];
    this.s.add(tube(thumb, 0.021 * k, { seg: 6, steps: 3, caps: 'end' }), o.finger ?? look, { bone });
    if (o.nail) this.s.add(ball(6), o.nail, { bone, at: at(-side * 0.044, -0.104, -0.066), scale: [0.012 * k, 0.022 * k, 0.012 * k] });
    return this;
  }
  /** Центр ладони относительно сустава кисти. */
  static gripOffset(side: Side, k = GRIP): P3 { return [-side * 0.004 * k, -0.106 * k, 0]; }

  /** Кроссовок: светящаяся командная полоса между подошвой и верхом. */
  sneaker(side: Side, o: { upper: Look; sole: Look; toe?: Look; lace?: Look; scale?: number; tongue?: Look }): this {
    const bone = `foot${suf(side)}`, k = o.scale ?? 1, { s } = this, floor = -this.f.footY;
    const sc: P3 = [k, k, k], at: P3 = [side * 0.008, floor, 0], rot: P3 = [0, -side * 0.12, 0];
    s.add(loft([
      { y: 0.004, rx: 0.07, zf: 0.166, zb: 0.09, p: 2.5 }, { y: 0.02, rx: 0.078, zf: 0.178, zb: 0.098, p: 2.5 }, { y: 0.036, rx: 0.077, zf: 0.175, zb: 0.096, p: 2.5 },
    ], { seg: 16, sub: 1 }), o.sole, { bone, at, rot, scale: sc });
    s.add(loft([{ y: 0.034, rx: 0.079, zf: 0.178, zb: 0.098, p: 2.5 }, { y: 0.047, rx: 0.079, zf: 0.177, zb: 0.098, p: 2.5 }], { seg: 16, sub: 1, top: false, bottom: false }), this.teamLook, { bone, at, rot, scale: sc });
    s.add(loft([
      { y: 0.045, rx: 0.074, zf: 0.168, zb: 0.092, p: 2.4 }, { y: 0.075, rx: 0.073, zf: 0.155, zb: 0.09, p: 2.2 }, { y: 0.105, rx: 0.066, zf: 0.098, zb: 0.084, p: 2.1 },
      { y: 0.135, rx: 0.062, zf: 0.062, zb: 0.077 }, { y: 0.16, rx: 0.066, zf: 0.064, zb: 0.08 },
    ], { seg: 16, sub: 1, top: 0, bottom: false }), o.upper, { bone, at, rot, scale: sc });
    if (o.toe) s.add(cap(12, 1.35), o.toe, { bone, at: [at[0] + side * 0.012 * k, floor + 0.042 * k, -0.098 * k], rot, scale: [0.076 * k, 0.052 * k, 0.079 * k] });
    if (o.lace) for (let i = 0; i < 3; i++) {
      const y = (0.092 + i * 0.017) * k, z = (-0.118 + i * 0.026) * k;
      s.add(tube([[-0.034 * k, -0.006 * k, 0.004], [0, 0.007 * k, -0.004], [0.034 * k, -0.006 * k, 0.004]], 0.0075 * k, { seg: 4, steps: 3, caps: false }), o.lace, { bone, at: [at[0] + side * (0.012 - i * 0.003), floor + y, z], rot });
    }
    return this;
  }

  /** Повязка команды на плече. */
  armband(side: Side, y: number, r: number): this {
    const bone = `shoulder${suf(side)}`;
    this.s.add(loft([{ y: -0.036, rx: r, zf: r }, { y: -0.03, rx: r + 0.006, zf: r + 0.006 }, { y: 0.028, rx: r + 0.006, zf: r + 0.006 }, { y: 0.034, rx: r, zf: r }], { seg: 14, sub: 1, top: false, bottom: false }), this.teamLook, { bone, at: [0, y, 0] });
    // Хвостики узла — повязка читается как повязка, а не как кольцо.
    for (const a of [-1, 1]) this.s.add(tube([[side * r, 0, 0.01], [side * (r + 0.02), -0.015, 0.012 + a * 0.012], [side * (r + 0.026), -0.055, 0.012 + a * 0.024]], 0.011, { seg: 4, steps: 3, flat: 0.45, caps: 'end' }), this.teamLook, { bone, at: [0, y, 0] });
    return this;
  }
  /** Командный кант по подолу: виден со спины, когда повязки закрыты корпусом. Срезы — те же, что у торса. */
  trim(rings: readonly Ring[], y: number, h = 0.022, lift = 0.0045, skin: SkinFn = this.spineSkin): this {
    const s = new HeadShape(rings), p = rings[1].p ?? 2;
    return this.torso([y - h / 2, y + h / 2].map((v) => ({ y: v, rx: s.side(v) + lift, zf: -s.front(0, v) + lift, zb: s.back(v) + lift, p })), this.teamLook, { sub: 1, top: 0.003, bottom: 0.003, skin });
  }
  /** Кант: светящаяся полоска по срезу торса на высоте y. */
  band(y: number, rx: number, zf: number, zb: number, p = 2.3, h = 0.018, look: Look = this.teamLook): this {
    return this.torso([{ y: y - h / 2, rx, zf, zb, p }, { y: y + h / 2, rx, zf, zb, p }], look, { sub: 1, top: 0.004, bottom: 0.004 });
  }
}

/** Прямая труба рукава или штанины по списку [y, r]. */
export const tubeRings = (list: readonly (readonly [number, number, number?])[], p = 2): Ring[] => list.map(([y, r, z]) => ({ y, rx: r, zf: r, z: z ?? 0, p }));
