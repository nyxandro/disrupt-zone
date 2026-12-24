/** Каркас фигурки: суставы, посредники сгибов, веса ткани на стыках и крой — верх с рукавами, штаны, голые руки, шея. */
import * as THREE from 'three';
import type { HeroDef, HeroId } from '../../../shared/heroes';
import { HEROES } from '../../../shared/heroes';
import { Atlas } from './atlas';
import { around, hem, panel, rows, settle, tape, windowPrint, wrapPrint } from './cloth';
import type { FaceSpec } from './face';
import type { Field } from './field';
import { Profile, blob, bone, cast, column, join, memo, moved, slope } from './field';
import type { JiggleSpec } from './jiggle';
import type { Look, Side } from './looks';
import { SIDES, suf, teamLook } from './looks';
import type { SkinFn, Weigh, Weights } from './sculpt';
import { Sculpt, smooth } from './sculpt';
import type { P3, Ring } from './shapes';
import { loft } from './shapes';

export * from './looks';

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
/** Поза манекена: насколько разведены руки и ноги. */
const LIFT = 0.96, SPREAD = 0.2;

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

/** Рука или нога списком [вниз от сустава, радиус, сдвиг по z] или срезами, если она не круглая. */
export type Tube = readonly (readonly [number, number, number?] | Ring)[];
const cut = (e: Tube[number], p: number): Ring => ('rx' in e ? e : { y: e[0], rx: e[1], zf: e[1], z: e[2] ?? 0, p });
/** Начало конечности заходит внутрь тела: там её подхватывает общее поле. */
const tubeProfile = (list: Tube, p = 2): Profile => {
  const was = tubes.get(list)?.get(p); if (was) return was;
  const rs = list.map((e) => cut(e, p)), [q] = rs, thin = (y: number, k: number): Ring => ({ ...q, y, rx: q.rx * k, zf: q.zf * k, zb: (q.zb ?? q.zf) * k }), pr = new Profile([thin(0.075, 0.72), thin(0.035, 0.92), ...rs]);
  let own = tubes.get(list); if (!own) tubes.set(list, (own = new Map())); own.set(p, pr); return pr;
};
/** Одну и ту же руку спрашивают рукав, манжета и повязка. */
const tubes = new WeakMap<Tube, Map<number, Profile>>();

export interface TopSpec {
  rings: readonly Ring[]; look: Look; sleeves: Look; arm: Tube;
  /** Где кончается рукав (вниз от плеча) и где проходит пройма вдоль руки. */
  end: number; hole?: number;
  /** Толщина плечевого ската и мягкость подмышки. */
  yoke?: number; soft?: number;
  print?: { front?: Print; back?: Print } | { wrap: ReturnType<Atlas['add']> };
  /** Складки ткани: на теле и у локтя. */
  crumple?: number; fan?: number;
  /** Боковых швов и проймы нет: шкура, панцирь. */
  seamless?: boolean;
  weigh?: Weigh;
  mod?: (a: number, y: number) => number;
  armMod?: (a: number, y: number) => number;
  seg?: number; high?: readonly number[];
}
export interface Print { r: ReturnType<Atlas['add']>; x: number; y: number; w: number; h: number }
export interface PantsSpec { rings: readonly Ring[]; look: Look; leg: Tube; /** Дополнительные объёмы: ягодицы, пузо над ремнём. */ extra?: readonly Field[]; end: number; /** Выше этой высоты штаны спрятаны под подол верха. */ tuck?: number; crumple?: number; fan?: number; soft?: number; legMod?: (a: number, y: number) => number; p?: number; seams?: boolean }

const v = new THREE.Vector3();
const glutes = (f: Frame): Field[] => SIDES.map((k) => blob([k * f.hipX * 0.62, f.hipY - 0.028, 0.055], [0.072, 0.078, 0.082]));

export class Body {
  readonly s = new Sculpt();
  readonly atlas = new Atlas();
  readonly def: HeroDef;
  readonly f: Frame;
  /** Поверхности в позе манекена: на них кладутся карманы, лямки и цепи. */
  top: Field = () => 1; pants: Field = () => 1;
  private wave: TopSpec['mod'];
  /** Проймы: замкнутые линии, где рукав встречается с боком (левая, правая). */
  holes: P3[][] = [];
  constructor(hero: HeroId, frame: Partial<Frame> = {}) {
    this.def = HEROES[hero];
    const f = (this.f = { ...FRAME, ...frame }), { s } = this, about = (k: number) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), k);
    s.bone('hips', null, [0, f.hips, 0]);
    s.bone('spine', 'hips', [0, f.spine - f.hips, 0]);
    s.bone('chest', 'spine', [0, f.chest - f.spine, 0]);
    s.bone('neck', 'chest', [0, f.neck - f.chest, 0]);
    s.bone('head', 'neck', [0, f.head - f.neck, 0]);
    s.bone('jaw', 'head', [0, 0, 0]);
    for (const side of SIDES) {
      const k = suf(side);
      s.bone(`shoulder${k}`, 'chest', [side * f.shoulderX, f.shoulderY - f.chest, 0], about(side * LIFT));
      s.bone(`elbow${k}`, `shoulder${k}`, [0, f.elbowY - f.shoulderY, 0]);
      s.bone(`hand${k}`, `elbow${k}`, [0, f.handY - f.elbowY, 0]);
      s.bone(`hip${k}`, 'hips', [side * f.hipX, f.hipY - f.hips, 0], about(side * SPREAD));
      s.bone(`knee${k}`, `hip${k}`, [0, f.kneeY - f.hipY, 0]);
      s.bone(`foot${k}`, `knee${k}`, [0, f.footY - f.kneeY, 0]);
      s.helper(`deltoid${k}`, `shoulder${k}`, 'part');
      s.helper(`bend${k}`, `elbow${k}`, 'bend'); s.helper(`fore${k}`, `elbow${k}`, 'swing'); s.helper(`wring${k}`, `elbow${k}`, 'twist');
      s.helper(`groin${k}`, `hip${k}`, 'part', 1 / 3); s.helper(`thigh${k}`, `hip${k}`, 'part', 2 / 3); s.helper(`knuckle${k}`, `knee${k}`, 'bend'); s.helper(`ankle${k}`, `foot${k}`, 'bend');
    }
  }

  get teamLook(): Look { return teamLook; }

  /** Туловище гнётся по высоте: таз → поясница → грудь. */
  spineSkin: SkinFn = (p) => {
    const f = this.f;
    if (p.y < f.spine) return ['hips', 'spine', smooth(f.hips + 0.01, f.spine + 0.02, p.y)];
    return ['spine', 'chest', smooth(f.spine + 0.03, f.chest + 0.03, p.y)];
  };
  /** Вдоль руки: плечо → половина сгиба → предплечье без скрутки → запястье. y — вниз от плеча. */
  private along(side: Side, y: number, w: number, out: Weights): void {
    const k = suf(side), f = this.f, e = f.shoulderY - f.elbowY, h = f.elbowY - f.handY, d = y - e;
    const names = [`shoulder${k}`, `bend${k}`, `fore${k}`, `wring${k}`, `elbow${k}`], at = [-0.055, 0, 0.055, 0.055 + (h - 0.055) * 0.5, h - 0.03];
    if (d <= at[0]) { out.push(names[0], w); return; }
    for (let i = 1; i < 5; i++) if (d <= at[i]) { const t = (d - at[i - 1]) / (at[i] - at[i - 1]), q = i < 3 ? t : t * t * (3 - 2 * t); out.push(names[i - 1], w * (1 - q), names[i], w * q); return; }
    out.push(names[4], w);
  }
  private legAlong(side: Side, y: number, w: number, out: Weights): void {
    const k = suf(side), f = this.f, d = y - (f.hipY - f.kneeY);
    if (d <= -0.075) out.push(`hip${k}`, w);
    else if (d <= 0) { const t = (d + 0.075) / 0.075; out.push(`hip${k}`, w * (1 - t), `knuckle${k}`, w * t); }
    else if (d <= 0.075) { const t = d / 0.075; out.push(`knuckle${k}`, w * (1 - t), `knee${k}`, w * t); }
    else out.push(`knee${k}`, w);
  }
  private axis(side: Side, leg: boolean): { x: number; y: number; dx: number; dy: number } { const f = this.f, q = leg ? SPREAD : LIFT; return { x: side * (leg ? f.hipX : f.shoulderX), y: leg ? f.hipY : f.shoulderY, dx: side * Math.sin(q), dy: -Math.cos(q) }; }
  /** Вдоль оси руки и поперёк неё — в позе манекена. */
  private limb(side: Side, leg: boolean, p: { x: number; y: number; z: number }): [number, number] { const q = this.axis(side, leg), x = p.x - q.x, y = p.y - q.y, a = x * q.dx + y * q.dy, u = x - a * q.dx, w = y - a * q.dy; return [a, Math.sqrt(u * u + w * w + p.z * p.z)]; }

  /** Твёрдая мелочь на ткани: вся едет как одна её точка. at — в осях фигурки. */
  pinned(at: P3, weigh: Weigh = this.weighTop): Weigh { const w = weigh(new THREE.Vector3(...at)); return () => [...w]; }
  weighTop: Weigh = (p) => this.weighWith(p, pairs(this.spineSkin(p)));
  weighWith(p: THREE.Vector3, base: Weights): Weights {
    // Подол держится за те же бёдра, что и штаны под ним: в приседе колено не прошивает ткань.
    const low = smooth(this.f.hips + 0.05, this.f.hips - 0.04, p.y);
    if (low > 0) base = merge([...base.map((e) => (typeof e === 'number' ? e * (1 - low) : e)), ...this.weighPants(p).map((e) => (typeof e === 'number' ? e * low : e))]);
    const side: Side = p.x < 0 ? -1 : 1, [a, q] = this.limb(side, false, p), k = suf(side), r = 0.1;
    const near = Math.max(1 - smooth(r + 0.012, r + 0.07, q), a > 0 && q < r + 0.08 ? smooth(0.03, 0.09, a) : 0), w = smooth(-0.062, 0.03, a) * near;
    if (w < 0.002) return base;
    const out: Weights = base.map((e) => (typeof e === 'number' ? e * (1 - w) : e)), far = smooth(0.0, 0.1, a);
    if (far < 1) out.push(`deltoid${k}`, w * (1 - far));
    if (far > 0) this.along(side, a, w * far, out);
    return merge(out);
  }
  weighPants: Weigh = (p) => {
    const out: Weights = [];
    for (const side of SIDES) {
      const [a] = this.limb(side, true, p), k = suf(side), w = smooth(-0.03, 0.03, side * p.x); if (w <= 0) continue;
      const t = THREE.MathUtils.clamp((a + 0.075) / 0.15, 0, 1) * 3, i = Math.min(2, Math.floor(t)), q = t - i, names = ['hips', `groin${k}`, `thigh${k}`, `hip${k}`];
      if (i === 2 && q >= 1) this.legAlong(side, a, w, out); else out.push(names[i], w * (1 - q), names[i + 1], w * q);
    }
    return merge(out);
  };
  /** Носок и подъём: сверху держится за голень, снизу — за стопу, иначе при шаге щиколотка отрывается. */
  ankleSkin(side: Side): SkinFn {
    const k = suf(side), y = this.f.footY; return (p) => (p.y > y + 0.09 ? [`ankle${k}`, `knee${k}`, smooth(y + 0.09, y + 0.14, p.y)] : [`foot${k}`, `ankle${k}`, smooth(y + 0.052, y + 0.09, p.y)]);
  }
  /** Щиколотка в носке: от башмака до середины голени, видна в беге и на корточках. Уступ затыкает голенище, чтобы башмак не выглядел пустым. */
  ankle(side: Side, look: Look, k = 1.16): void {
    const top = 0.16, y = 0.14 * k - this.f.footY; this.s.add(loft([{ y: y - 0.004, rx: 0.052 * k, zf: 0.053 * k, zb: 0.061 * k }, { y: y + 0.003, rx: 0.046, zf: 0.046, zb: 0.05 }, { y: y + 0.02, rx: 0.046, zf: 0.046, zb: 0.048 }, { y: y + 0.045, rx: 0.048, zf: 0.048 }, { y: top, rx: 0.052, zf: 0.052 }], { seg: 12, sub: 1, top: false, bottom: false }), look, { bone: `foot${suf(side)}`, at: [side * 0.008, 0, 0.005], skin: this.ankleSkin(side) });
  }
  armSkin(side: Side): SkinFn { const a = `shoulder${suf(side)}`, b = `elbow${suf(side)}`, y = this.f.elbowY; return (p) => [a, b, smooth(y + 0.055, y - 0.055, p.y)]; }

  /** Поле руки или ноги в позе манекена. */
  limbField(side: Side, leg: boolean, pr: Profile, mod?: (a: number, y: number) => number): Field {
    const bind = this.s.toBind(`${leg ? 'hip' : 'shoulder'}${suf(side)}`), f = this.f;
    const far = leg ? -0.13 : -0.07, f0 = moved(column(pr, mod), bind.multiply(new THREE.Matrix4().makeTranslation(side * (leg ? f.hipX : f.shoulderX), leg ? f.hipY : f.shoulderY, 0)));
    // Чужая половина тела: точное расстояние не нужно, лишь бы не влиять на слияние.
    return Object.assign((x: number, y: number, z: number) => (side * x < far ? 0.3 : f0(x, y, z)), { ball: f0.ball });
  }
  /** Сетка из осей конечности — в позу манекена. */
  private hang(g: THREE.BufferGeometry, side: Side, leg: boolean): THREE.BufferGeometry {
    const f = this.f; g.applyMatrix4(this.s.toBind(`${leg ? 'hip' : 'shoulder'}${suf(side)}`).multiply(new THREE.Matrix4().makeTranslation(side * (leg ? f.hipX : f.shoulderX), leg ? f.hipY : f.shoulderY, 0))); return g;
  }
  private box(side: Side, leg: boolean, len: number, r: number): THREE.Box3 {
    const q = this.axis(side, leg), b = new THREE.Box3().setFromPoints([new THREE.Vector3(q.x - q.dx * 0.05, q.y - q.dy * 0.05, 0), new THREE.Vector3(q.x + q.dx * len, q.y + q.dy * len, 0)]); return b.expandByScalar(r);
  }

  /** Верх одежды: перёд, спинка и рукава на общей поверхности. Возвращает поле — на него шьются мелочи. */
  sew(o: TopSpec): Field {
    this.wave = o.mod;
    const f = this.f, pr = new Profile(o.rings), hole = o.hole ?? -0.07, soft = o.soft ?? 0.06, yoke = o.yoke ?? 0.062, arm = tubeProfile(o.arm), trunk = column(pr, o.mod), torso = memo((x, y, z) => (Math.abs(x) > 0.4 ? Math.abs(x) - 0.25 : trunk(x, y, z))), y0 = pr.y0, y1 = pr.y1;
    const limbs = SIDES.map((k) => memo(this.limbField(k, false, arm, o.armMod))), r0 = arm.at(0).rx;
    const skirts = SIDES.map((k) => bone([k * 0.07, y1 - yoke - 0.012, 0.004], [k * (f.shoulderX - 0.03), f.shoulderY + 0.012, 0.002], yoke, r0 * 0.8));
    const field = (this.top = join(soft, join(0.05, torso, ...skirts), ...limbs));
    // Сверху граница рукава — плоскость проймы, в подмышке — складка, где рука и бок одинаково близко.
    const own = SIDES.map((k, i): Field => { const q = this.axis(k, false); return (x, y, z) => { const a = (x - q.x) * q.dx + (y - q.y) * q.dy - hole; return a < -0.05 ? a : Math.min(a, (torso(x, y, z) - limbs[i](x, y, z)) * 0.7); }; });
    const body: Field = (x, y, z) => (o.seamless ? 0.03 : 0.004) - Math.max(own[0](x, y, z), own[1](x, y, z));
    const sew = (g: THREE.BufferGeometry, k: Field, edge?: number) => this.stitch(settle(g, { field, own: k, reach: 0.13, edge }), k, o.seamless ?? false);
    const ys = o.high ?? rows([y0, 4], [f.spine, 5], [f.shoulderY - 0.12, 4], [f.shoulderY, 5], [y1, 1]);
    for (const back of [false, true]) {
      const print = o.print && ('wrap' in o.print ? { wrap: o.print.wrap } : back ? o.print.back : o.print.front);
      const g = panel(pr, ys, {
        from: back ? Math.PI : 0, to: back ? Math.PI * 2 : Math.PI, seg: o.seg ?? 14, kind: o.look.kind, zeroA: back ? Math.PI * 1.5 : Math.PI / 2, zeroY: y0, mod: o.mod,
        seam: (u, _y, w) => (o.seamless ? 1 : Math.max(0.0005, Math.min(u, 1 - u) * w)),
        crumple: (a, y) => { const flank = Math.abs(Math.cos(a)); return (o.crumple ?? 0) * (0.25 + 0.75 * smooth(0.25, 0.85, flank) + 0.7 * smooth(y0 + 0.16, y0 + 0.02, y)); },
        print: print && ('wrap' in print ? (x, y, z, u, w) => wrapPrint(print.wrap)(x, y, z, (back ? 0.5 : 0) + u / 2, w) : windowPrint(print.r, print.x, print.y, print.w, print.h, back)),
      });
      this.s.add(sew(g, body, -0.02), print ? { ...o.look, color: '#ffffff' } : o.look, { bone: 'chest', placed: true, weigh: o.weigh ?? this.weighTop });
    }
    const elbow = f.elbowY - f.shoulderY, end = -o.end;
    SIDES.forEach((k, i) => {
      const list = end < elbow - 0.05 ? rows([end, 3], [elbow - 0.065, 5], [elbow + 0.065, 3], [-hole - 0.06, 3], [-hole, 2], [-hole + 0.036, 1]) : rows([end, 3], [-hole - 0.06, 4], [-hole, 2], [-hole + 0.036, 1]);
      const g = this.hang(panel(arm, list, { radial: true, from: -Math.PI / 2, seg: 16, kind: o.sleeves.kind, zeroA: Math.PI / 2, zeroY: elbow, mod: o.armMod, fan: o.fan ?? 0, crumple: (_, y) => (o.crumple ?? 0) * (0.45 + 0.55 * smooth(end + 0.09, end + 0.01, y) + 0.4 * smooth(-0.1, -0.02, y)) }), k, false);
      this.s.add(sew(g, own[i]), o.sleeves, { bone: `shoulder${suf(k)}`, placed: true, weigh: this.weighTop });
      this.s.solid(limbs[i], this.box(k, false, o.end, 0.11));
    });
    this.holes = SIDES.map((k, i) => this.armhole(k, field, (x, y, z) => torso(x, y, z) - limbs[i](x, y, z), hole));
    if (!o.seamless) for (let i = 0; i < 2; i++) this.s.add(tape(field, this.holes[i], 0.009, 0.0022, { steps: 15, closed: true, across: 1 }), o.sleeves, { bone: 'chest', placed: true, weigh: this.weighTop });
    this.s.solid(join(0.05, torso, ...skirts), new THREE.Box3(new THREE.Vector3(-0.32, y0, -0.32), new THREE.Vector3(0.32, y1, 0.3)));
    return field;
  }
  /** Линия проймы: вокруг оси руки ищем место, где рука становится ближе бока. */
  private armhole(side: Side, field: Field, gap: Field, hole: number): P3[] {
    const q = this.axis(side, false), from = new THREE.Vector3(), to = new THREE.Vector3(), hit = new THREE.Vector3();
    return Array.from({ length: 14 }, (_, i): P3 => {
      const a = (i / 14) * Math.PI * 2, u = Math.cos(a), w = Math.sin(a), at = (d: number): boolean => { to.set(q.x + q.dx * d, q.y + q.dy * d, 0); from.set(to.x - q.dy * u * 0.24 * side, to.y + q.dx * u * 0.24 * side, w * 0.24); return cast(field, from, to, hit) !== null && gap(hit.x, hit.y, hit.z) >= 0; };
      // Крупным шагом до бока, потом мелким назад по последнему отрезку.
      let d = hole; while (d < 0.12 && !at(d)) d += 0.016;
      for (d = Math.max(hole, d - 0.012); d < 0.12 && !at(d);) d += 0.004;
      return [hit.x, hit.y, hit.z];
    });
  }
  /** Пройма и низ: пишем в развёртку настоящее расстояние до шва. */
  private stitch(g: THREE.BufferGeometry, own: Field, skip: boolean): THREE.BufferGeometry {
    if (skip) return g;
    const p = g.getAttribute('position'), fab = g.getAttribute('fab') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) fab.setZ(i, Math.min(fab.getZ(i), Math.max(0.0008, Math.abs(own(p.getX(i), p.getY(i), p.getZ(i))))));
    return g;
  }

  /** Поле голой руки; кисть и рукав берут его, чтобы слиться. */
  armField(side: Side, list: Tube): Field { return this.limbField(side, false, tubeProfile(list)); }
  /** Голая рука, уходящая под одежду. joint — общее поле руки с кистью. */
  bare(side: Side, list: Tube, look: Look, from: number, to: number, joint: Field, seg = 16): void {
    const elbow = this.f.elbowY - this.f.shoulderY, pr = tubeProfile(list), ys = from < -elbow - 0.06 ? rows([-to, 4], [elbow - 0.06, 6], [elbow + 0.06, 2], [-from, 1]) : rows([-to, 6], [-from, 1]);
    this.s.add(settle(this.hang(panel(pr, ys, { from: -Math.PI / 2, seg, zeroA: Math.PI / 2, zeroY: elbow }), side, false), { field: joint }), look, { bone: `shoulder${suf(side)}`, placed: true, weigh: this.weighTop });
    this.s.solid(this.armField(side, list), this.box(side, false, to, 0.09));
  }
  /** Кольцо точек вокруг руки: путь для браслета. at — вниз от плеча. */
  loop(side: Side, at: number, r: number): P3[] {
    const q = this.axis(side, false), c = [q.x + q.dx * at, q.y + q.dy * at];
    return Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2, u = Math.cos(a) * r; return [c[0] - q.dy * u, c[1] + q.dx * u, Math.sin(a) * r]; });
  }

  /** Штаны: таз и две штанины одним полем; колени и пах гнутся через посредников. */
  slacks(o: PantsSpec): Field {
    const f = this.f, pr = new Profile(o.rings), leg = tubeProfile(o.leg, o.p), pelvis = memo(column(pr)), limbs = SIDES.map((k) => memo(this.limbField(k, true, leg, o.legMod))), soft = o.soft ?? 0.055, cut = 0.045;
    const field = (this.pants = join(soft, pelvis, ...limbs, ...(o.extra ?? glutes(f)))), y0 = pr.y0, y1 = pr.y1, seams = o.seams !== false;
    const own = SIDES.map((k, i): Field => { const q = this.axis(k, true); return (x, y, z) => { const a = (x - q.x) * q.dx + (y - q.y) * q.dy - cut; return a < -0.06 ? a : Math.min(a, (pelvis(x, y, z) - limbs[i](x, y, z)) * 0.7 + 0.012); }; }), hub: Field = (x, y, z) => 0.03 - Math.max(own[0](x, y, z), own[1](x, y, z));
    const trunk = panel(pr, rows([y0, 4], [y1, 1]), { seg: 24, from: -Math.PI / 2, kind: o.look.kind, zeroA: Math.PI / 2, zeroY: y0, crumple: () => (o.crumple ?? 0) * 0.8, seam: (u, _y, w) => (seams ? Math.max(0.0005, Math.min(Math.abs(u - 0.5), Math.abs(u - 0.25), Math.abs(u - 0.75)) * w) : 1) });
    this.s.add(this.tuck(settle(trunk, { field, own: hub, reach: 0.09 }), o.tuck), o.look, { bone: 'hips', placed: true, weigh: this.weighPants });
    // Дно между ногами.
    const base = new THREE.CircleGeometry(0.05, 10); base.rotateX(Math.PI / 2); base.translate(0, y0 - 0.01, 0.005);
    this.s.add(settle(base, { field, own: hub, reach: 0.06 }), o.look, { bone: 'hips', placed: true, weigh: this.weighPants });
    const knee = f.kneeY - f.hipY, end = -o.end;
    SIDES.forEach((k, i) => {
      const w = around(leg, knee), outer = k > 0 ? 0.75 : 0.25;
      const g = this.hang(panel(leg, rows([end, 5], [knee - 0.08, 6], [knee + 0.08, 4], [-cut - 0.02, 2], [-cut + 0.04, 1]), {
        radial: true,        from: Math.PI / 2, seg: 14, kind: o.look.kind, zeroA: Math.PI * 1.5, zeroY: knee, mod: o.legMod, fan: o.fan ?? 0.8,
        crumple: (_, y) => (o.crumple ?? 0) * (0.3 + 0.7 * smooth(end + 0.14, end + 0.02, y) + 0.3 * smooth(-0.14, -0.03, y)),
        seam: (u) => (seams ? Math.max(0.0005, Math.min(Math.abs(u - outer), Math.abs(u - (1 - outer))) * w) : 1),
      }), k, true);
      this.s.add(this.tuck(settle(g, { field, own: own[i], reach: 0.13 }), o.tuck), o.look, { bone: `hip${suf(k)}`, placed: true, weigh: this.weighPants });
      this.s.solid(limbs[i], this.box(k, true, o.end, 0.13));
    });
    this.s.solid(pelvis, new THREE.Box3(new THREE.Vector3(-0.28, y0, -0.28), new THREE.Vector3(0.28, y1, 0.28)));
    return field;
  }

  /** Под подолом штаны уходят внутрь верха, иначе бёдра проступают сквозь ткань рваным краем. */
  private tuck(g: THREE.BufferGeometry, y0?: number): THREE.BufferGeometry {
    if (y0 === undefined) return g;
    const p = g.getAttribute('position') as THREE.BufferAttribute, n = new THREE.Vector3(), low = this.f.hips - 0.025;
    for (let i = 0; i < p.count; i++) {
      const k = smooth(y0 - 0.006, y0 + 0.008, p.getY(i)); if (k <= 0) continue;
      for (let j = 0; j < 3; j++) { const x = p.getX(i), y = Math.max(low, p.getY(i)), z = p.getZ(i), d = this.top(x, y, z) + 0.013; if (d <= 0) break; slope(this.top, x, y, z, n); const l = Math.hypot(n.x, n.z) || 1; p.setX(i, x - (n.x / l) * d * k); p.setZ(i, z - (n.z / l) * d * k); }
    }
    // Выше подола ткань не видна никогда: такие треугольники не держим.
    const ix = g.index, deep = y0 + 0.022; if (ix) { const keep: number[] = []; for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (t.some((q) => p.getY(q) < deep)) keep.push(...t); } g.setIndex(keep); }
    return g;
  }

  /** Кант на рукаве или штанине: y — вниз от плеча (бедра). Командный цвет не прореживаем: по нему издали узнают своих. */
  cuff(side: Side, leg: boolean, list: Tube, y: number, section: readonly (readonly [number, number])[], look: Look, o: { seg?: number; mod?: (a: number) => number; p?: number; /** Поверх этой поверхности: кант нигде не тонет в складках. */ over?: Field; seam?: (u: number, v: number, w: number, h: number) => number } = {}): void {
    const g = this.hang(hem(tubeProfile(list, o.p), -y, section, o.seg ?? 16, { mod: o.mod, from: leg ? Math.PI / 2 : -Math.PI / 2 }), side, leg);
    if (o.over) this.lift(g, o.over, section);
    this.s.add(g, look, { bone: `${leg ? 'hip' : 'shoulder'}${suf(side)}`, placed: true, weigh: leg ? this.weighPants : this.weighTop, seam: o.seam, keep: look.kind === 'team' });
  }
  /** Поднять кант над тканью ровно на толщину его сечения; подвёрнутые края остаются внутри. */
  private lift(g: THREE.BufferGeometry, field: Field, section: readonly (readonly [number, number])[]): void {
    const p = g.getAttribute('position').array, cols = p.length / 3 / section.length, n = new THREE.Vector3();
    for (let i = 0; i < p.length; i += 3) {
      const [out] = section[section.length - 1 - Math.floor(i / 3 / cols)]; if (out <= 0) continue;
      for (let k = 0; k < 3; k++) { const d = out - field(p[i], p[i + 1], p[i + 2]); if (d < 3e-4) break; slope(field, p[i], p[i + 1], p[i + 2], n); p[i] += n.x * d; p[i + 1] += n.y * d; p[i + 2] += n.z * d; }
    }
  }
  /** Кант по туловищу на высоте y. */
  belt(rings: readonly Ring[], y: number, section: readonly (readonly [number, number])[], look: Look, o: { seg?: number; weigh?: Weigh; region?: ReturnType<Atlas['add']>; mod?: (a: number) => number; seam?: (u: number, v: number, w: number, h: number) => number } = {}): void {
    this.s.add(hem(new Profile(rings), y, section, o.seg ?? 26, { mod: o.mod, wave: this.wave }), look, { bone: 'hips', placed: true, weigh: o.weigh ?? this.weighTop, region: o.region, seam: o.seam, keep: look.kind === 'team' });
  }

  /** Командный кант по подолу: виден со спины, когда повязки закрыты корпусом. */
  trim(rings: readonly Ring[], y: number, weigh?: Weigh, seg = 26): void { this.belt(rings, y, [[-0.003, 0.0135], [0.0042, 0.0105], [0.0046, 0], [0.0042, -0.0105], [-0.003, -0.0135]], teamLook, { weigh, seg }); }

  /** Повязка команды на плече: ткань с узлом и хвостиками, туго перехватывает рукав. puff — запас над широким или бугристым рукавом. */
  armband(side: Side, y: number, list: Tube, puff = 0): this {
    this.cuff(side, false, list, y, [[-0.005, 0.034 - puff], [0.005 + puff, 0.029 - puff], [0.0048 + puff * 0.7, 0.004], [0.0066 + puff * 0.5, -0.014], [0.0045 + puff * 0.4, -0.03], [-0.005, -0.034]], { ...teamLook, crumple: 0.5 }, { over: this.top });
    const r = tubeProfile(list).at(-y).rx, bone = `shoulder${suf(side)}`, at: P3 = [side * (r + 0.006 + puff * 0.8), -y, 0.012];
    this.s.add(knot, teamLook, { bone, at, scale: [0.013, 0.02, 0.018], rot: [0.2, 0, 0] });
    for (const a of [-1, 1]) this.s.add(flag(side, a), teamLook, { bone, at });
    return this;
  }
  /** Центр ладони относительно сустава кисти. */
  static gripOffset(side: Side, k = GRIP): P3 { return [-side * 0.004 * k, -0.106 * k, 0]; }
}

const knot = new THREE.SphereGeometry(1, 6, 4);
/** Хвостик узла: лоскут с загибом. */
function flag(side: Side, a: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(0.024, 0.07, 2, 4), p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const t = (0.035 - v.y) / 0.07, z = v.x * (0.45 + t * 0.7) + a * 0.028 * t; p.setXYZ(i, side * (0.006 + 0.03 * Math.sin(t * 2.1) + 0.006 * Math.cos(v.x * 120) * t), -0.006 - t * 0.066 + (t > 0.95 ? Math.abs(v.x) * 0.6 : 0), z); }
  g.computeVertexNormals();
  // Лоскут виден с обеих сторон.
  const ix = g.index; if (!ix) throw new Error('HERO_FLAG_INDEX: у лоскута нет обхода'); const list = [...(ix.array as Uint16Array)], n = p.count, back = list.map((_, i) => n + list[i - (i % 3) + (2 - (i % 3))]);
  const out = new THREE.BufferGeometry(), nr = g.getAttribute('normal').array as Float32Array, two = (x: ArrayLike<number>, k = 1) => Float32Array.from([...Array.from(x), ...Array.from(x, (q) => q * k)]);
  out.setAttribute('position', new THREE.BufferAttribute(two(p.array), 3)); out.setAttribute('normal', new THREE.BufferAttribute(two(nr, -1), 3)); out.setAttribute('uv', new THREE.BufferAttribute(two(g.getAttribute('uv').array), 2)); out.setIndex([...list, ...back]);
  return out;
}

const pairs = ([a, b, w]: readonly [string, string, number]): Weights => (w <= 0 ? [a, 1] : w >= 1 ? [b, 1] : [a, 1 - w, b, w]);
/** Одинаковые суставы складываем. */
function merge(w: Weights): Weights {
  const out: Weights = [];
  for (let i = 0; i < w.length; i += 2) { if ((w[i + 1] as number) < 0.004) continue; const j = out.indexOf(w[i]); if (j >= 0) (out[j + 1] as number) += w[i + 1] as number; else out.push(w[i], w[i + 1]); }
  return out;
}

/** Прямая труба рукава или штанины по списку [y, r]. */
export const tubeRings = (list: readonly (readonly [number, number, number?])[], p = 2): Ring[] => list.map(([y, r, z]) => ({ y, rx: r, zf: r, z: z ?? 0, p }));
