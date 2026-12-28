import RAPIER from '@dimforge/rapier3d-compat';
import type { CreatePhysics, Physics } from '../contracts';
import type { V3 } from '../../shared/protocol';
import { Chunks } from './chunks';
import { Debris, type Sprinkle } from './debris';
import { DEBRIS_BIT, STATIC_BIT, groups, MAX_DOLLS } from './groups';
import { Ragdoll } from './ragdoll';
import type { AnyDebris } from './shapes';

const STEP = 1 / 60;
const MAX_STEPS = 3;
/** Сколько миллисекунд за кадр можно догонять время. Иначе медленный кадр тянет за собой три шага вместо одного и сам себя удлиняет; лучше пусть обломки чуть замешкаются. */
const CATCH_UP = 4;
/** Неподвижный мир разложен по квадратам: разбитая мебель пересобирает только свой, а не всю карту. */
const TILE = 12;

/** Физика вместе с тем, что нужно только разбитой мебели (client/world/shatter.ts). */
export interface WreckPhysics extends Physics {
  readonly chunks: Chunks;
  /** Мелкая крошка из всего объёма size (полуразмеры) вокруг точки p. */
  crumbs(kind: AnyDebris, p: V3, velocity: V3, count: number, size: V3, o?: Sprinkle): void;
  /** От побитого предмета осталось вот это (точки оболочек в мире): обломки ложатся на остаток, а не на прежний невидимый прямоугольник. null — снова целый. */
  rest(prop: number, hulls: readonly Float32Array[] | null): void;
}

/** Блока сейчас нет. */
const NONE = -Infinity;
let ready: Promise<void> | null = null;
const at: V3 = [0, 0, 0];

export const createPhysics: CreatePhysics = async (scene, first) => {
  ready ??= RAPIER.init();
  await ready;
  const sim = new RAPIER.World({ x: 0, y: -15, z: 0 });
  sim.timestep = STEP;
  // Валяющейся мелочи хватает двух уточнений за шаг; куклам с их суставами свои добавлены в ragdoll.ts, вместе по-прежнему шесть.
  sim.numSolverIterations = 2;

  let world = first;
  /** Стоящие на месте блоки, по одному телу на квадрат: тысяча отдельных удорожала каждый шаг. Стёкла — отдельно, они бьются чаще. */
  const tiles = new Map<number, { boxes: number[]; body: RAPIER.Collider | null }>();
  const glass = new Map<number, RAPIER.Collider>();
  /** Какого верха блоки стоят сейчас в физике: разбитая мебель и открытые ворота выпадают из неё (NONE), вернувшиеся — возвращаются, побитая мебель проседает. */
  let there = new Float64Array(0);
  const movers: RAPIER.RigidBody[] = [];
  /** Остатки побитых предметов вместо их блоков. */
  const rests = new Map<number, RAPIER.Collider>();
  const here = (i: number) => world.solid(i) && (rests.size === 0 || !rests.has(world.propOf[i]));
  const level = (i: number) => (here(i) ? world.b[i * 6 + 4] : NONE);
  const forget = (prop: number) => { const c = rests.get(prop); if (c) { sim.removeCollider(c, true); rests.delete(prop); } };

  const size = (i: number) => { const o = i * 6, b = world.b; return { x: (b[o + 3] - b[o]) / 2, y: (b[o + 4] - b[o + 1]) / 2, z: (b[o + 5] - b[o + 2]) / 2 }; };
  const middle = (i: number) => { const o = i * 6, b = world.b; return { x: (b[o] + b[o + 3]) / 2, y: (b[o + 1] + b[o + 4]) / 2, z: (b[o + 2] + b[o + 5]) / 2 }; };
  const tileOf = (i: number) => { const c = middle(i); return Math.floor(c.x / TILE) * 1000 + Math.floor(c.z / TILE); };
  const dress = (d: RAPIER.ColliderDesc) => d.setFriction(0.8).setRestitution(0.2).setCollisionGroups(groups(STATIC_BIT, 0xffff));
  const pile = (key: number) => {
    const t = tiles.get(key)!, list = t.boxes.filter((i) => there[i] !== NONE);
    if (t.body) sim.removeCollider(t.body, true);
    t.body = list.length ? sim.createCollider(dress(RAPIER.ColliderDesc.compound(list.map((i) => { const h = size(i); return new RAPIER.Cuboid(h.x, h.y, h.z); }), list.map(middle), list.map(() => ({ x: 0, y: 0, z: 0, w: 1 }))))) : null;
  };
  const pane = (i: number) => { const h = size(i), c = middle(i); return sim.createCollider(dress(RAPIER.ColliderDesc.cuboid(h.x, h.y, h.z).setTranslation(c.x, c.y, c.z))); };
  /** Где в списке блоков начинаются движущиеся площадки: они лежат последними. */
  const moversAt = () => world.count - world.movers.reduce((n, m) => n + m.def.boxes.length, 0);

  const raise = () => {
    there = new Float64Array(world.count).fill(NONE);
    for (let i = 0, n = moversAt(); i < n; i++) {
      // Невидимые барьеры держат только живых: кукла об воздух биться не должна.
      if (world.clip[i]) continue;
      there[i] = level(i);
      if (world.glassOf[i] >= 0) { if (there[i] !== NONE) glass.set(i, pane(i)); continue; }
      const key = tileOf(i), t = tiles.get(key);
      if (t) t.boxes.push(i); else tiles.set(key, { boxes: [i], body: null });
    }
    for (const k of tiles.keys()) pile(k);
    for (const m of world.movers) {
      const body = sim.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
      for (const l of m.def.boxes) sim.createCollider(dress(RAPIER.ColliderDesc.cuboid((l[3] - l[0]) / 2, (l[4] - l[1]) / 2, (l[5] - l[2]) / 2).setTranslation((l[0] + l[3]) / 2, (l[1] + l[4]) / 2, (l[2] + l[5]) / 2)), body);
      const p = m.pos(world.clock, at); body.setTranslation({ x: p[0], y: p[1], z: p[2] }, false); movers.push(body);
    }
  };
  const raze = () => {
    for (const t of tiles.values()) if (t.body) sim.removeCollider(t.body, false);
    for (const c of glass.values()) sim.removeCollider(c, false);
    for (const b of movers) sim.removeRigidBody(b);
    for (const k of [...rests.keys()]) forget(k);
    tiles.clear(); glass.clear(); movers.length = 0;
  };
  raise();
  warm(sim, there.findIndex((y) => y !== NONE), size, middle);
  /** Общий мир меняют другие; здесь только догоняем: что исчезло, что вернулось, куда уехали площадки. */
  const dirty = new Set<number>();
  const sync = () => {
    dirty.clear();
    for (const k of [...rests.keys()]) if (world.wrecked.has(k)) forget(k);
    for (let i = 0, n = moversAt(); i < n; i++) {
      if (world.clip[i]) continue;
      const y = level(i); if (y === there[i]) continue;
      there[i] = y;
      if (world.glassOf[i] < 0) { dirty.add(tileOf(i)); continue; }
      if (y !== NONE) glass.set(i, pane(i)); else { sim.removeCollider(glass.get(i)!, true); glass.delete(i); }
    }
    for (const k of dirty) pile(k);
    for (const [k, b] of movers.entries()) { const p = world.movers[k].pos(world.clock, at); b.setNextKinematicTranslation({ x: p[0], y: p[1], z: p[2] }); }
  };

  const debris = new Debris(sim, scene, world.map.bounds.min[1] - 3);
  const chunks = new Chunks(sim, scene, world.map.bounds.min[1] - 3);
  const dolls = new Map<string, Ragdoll>();
  const slots: (Ragdoll | null)[] = new Array(MAX_DOLLS).fill(null);
  let acc = 0;

  const release = (id: string) => {
    const d = dolls.get(id);
    if (!d) return;
    dolls.delete(id);
    const s = slots.indexOf(d);
    if (s >= 0) slots[s] = null;
    d.dispose();
  };

  const physics: WreckPhysics = {
    chunks,
    rest(prop, hulls) {
      forget(prop);
      if (!hulls?.length) return;
      const zero = { x: 0, y: 0, z: 0 }, turn = { ...zero, w: 1 }, shapes: RAPIER.Shape[] = [], at: RAPIER.Vector3[] = [];
      for (const h of hulls) {
        const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
        for (let i = 0; i < h.length; i++) { lo[i % 3] = Math.min(lo[i % 3], h[i]); hi[i % 3] = Math.max(hi[i % 3], h[i]); }
        // Плоская щепка оболочки не даёт: ей хватает коробки по габариту.
        const thin = Math.min(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) < 0.03;
        shapes.push(thin ? new RAPIER.Cuboid(Math.max(0.01, (hi[0] - lo[0]) / 2), Math.max(0.01, (hi[1] - lo[1]) / 2), Math.max(0.01, (hi[2] - lo[2]) / 2)) : new RAPIER.ConvexPolyhedron(h, null));
        at.push(thin ? { x: (lo[0] + hi[0]) / 2, y: (lo[1] + hi[1]) / 2, z: (lo[2] + hi[2]) / 2 } : zero);
      }
      rests.set(prop, sim.createCollider(dress(RAPIER.ColliderDesc.compound(shapes, at, shapes.map(() => turn)))));
    },
    crumbs: (kind, p, v, count, size, o) => debris.spawn(kind, p, v, count, size, o),
    setWorld(w) {
      physics.clear();
      raze();
      world = w; debris.floorY = chunks.floorY = w.map.bounds.min[1] - 3;
      raise();
    },
    update(dt) {
      sync();
      acc += dt;
      let n = Math.floor(acc / STEP);
      if (n > MAX_STEPS) { n = MAX_STEPS; acc = n * STEP; }
      acc -= n * STEP;
      if (!dolls.size && !debris.busy && !chunks.busy) n = 0;
      const from = performance.now();
      for (let i = 0; i < n && (i === 0 || performance.now() - from < CATCH_UP); i++) {
        for (const d of dolls.values()) d.before(STEP);
        debris.before(STEP);
        sim.step();
        for (const d of dolls.values()) d.after();
        debris.after(); chunks.after();
      }
      const k = acc / STEP;
      for (const d of dolls.values()) d.pose(k, dt);
      debris.draw(k, dt); chunks.draw(k, dt);
    },
    ragdoll(id, rig, velocity, impulse) {
      release(id);
      let slot = slots.indexOf(null);
      if (slot < 0) {
        // Все места заняты: самая старая кукла застывает в своей позе.
        const oldest = [...dolls.values()].find((d) => slots.includes(d))!;
        slot = slots.indexOf(oldest); oldest.freeze();
      }
      const d = new Ragdoll(sim, rig, slot, velocity, impulse);
      slots[slot] = d; dolls.set(id, d);
    },
    release,
    debris: (kind, p, v, count) => debris.spawn(kind, p, v, count),
    blast(p, radius, power) {
      for (const d of dolls.values()) d.push(p[0], p[1], p[2], radius, power);
      debris.push(p[0], p[1], p[2], radius, power); chunks.push(p[0], p[1], p[2], radius, power);
    },
    clear() { for (const id of [...dolls.keys()]) release(id); debris.clear(); chunks.clear(); for (const k of [...rests.keys()]) forget(k); acc = 0; },
  };
  return physics;
};

/**
 * Первый шаг с настоящим касанием браузер собирает из wasm в машинный код, и посреди боя это рывок в полторы сотни миллисекунд.
 * Роняем пробный кусок под экраном загрузки. floor — блок, на который он упадёт.
 */
function warm(sim: RAPIER.World, floor: number, size: (i: number) => RAPIER.Vector3, middle: (i: number) => RAPIER.Vector3): void {
  if (floor < 0) return; // стоячих блоков на карте нет, касаться нечего
  const c = middle(floor), y = c.y + size(floor).y, body = sim.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(c.x, y + 0.09, c.z));
  const cube = Float32Array.from({ length: 24 }, (_, i) => ((i / 3) >> (i % 3)) & 1 ? 0.1 : -0.1), hull = RAPIER.ColliderDesc.convexHull(cube);
  if (!hull) throw new Error('PHYSICS_WARM_HULL: Rapier не построил пробный куб');
  for (const d of [hull, RAPIER.ColliderDesc.ball(0.09), RAPIER.ColliderDesc.cuboid(0.09, 0.09, 0.09)]) sim.createCollider(d.setMass(1).setCollisionGroups(groups(DEBRIS_BIT, 0xffff)), body);
  for (let i = 0; i < 6; i++) sim.step();
  sim.removeRigidBody(body);
}
