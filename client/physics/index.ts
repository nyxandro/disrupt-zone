import RAPIER from '@dimforge/rapier3d-compat';
import type { CreatePhysics, Physics } from '../contracts';
import { Debris } from './debris';
import { STATIC_BIT, groups, MAX_DOLLS } from './groups';
import { Ragdoll } from './ragdoll';

const STEP = 1 / 60;
const MAX_STEPS = 3;

let ready: Promise<void> | null = null;

export const createPhysics: CreatePhysics = async (scene, first) => {
  ready ??= RAPIER.init();
  await ready;
  const sim = new RAPIER.World({ x: 0, y: -15, z: 0 });
  sim.timestep = STEP;

  let world = first;
  const glass = new Map<number, RAPIER.Collider>();
  /** Все небьющиеся блоки арены — одно тело: тысяча отдельных удорожала каждый шаг. */
  let ground: RAPIER.Collider | null = null;
  const pane = (g: number) => glass.set(g, block(world.glassBoxes[g]));
  const size = (i: number) => { const o = i * 6, b = world.b; return { x: (b[o + 3] - b[o]) / 2, y: (b[o + 4] - b[o + 1]) / 2, z: (b[o + 5] - b[o + 2]) / 2 }; };
  const middle = (i: number) => { const o = i * 6, b = world.b; return { x: (b[o] + b[o + 3]) / 2, y: (b[o + 1] + b[o + 4]) / 2, z: (b[o + 2] + b[o + 5]) / 2 }; };
  const place = (d: RAPIER.ColliderDesc) => sim.createCollider(d.setFriction(0.8).setRestitution(0.2).setCollisionGroups(groups(STATIC_BIT, 0xffff)));
  function block(i: number): RAPIER.Collider {
    const h = size(i), c = middle(i);
    return place(RAPIER.ColliderDesc.cuboid(h.x, h.y, h.z).setTranslation(c.x, c.y, c.z));
  }
  const raise = () => {
    const list: number[] = [];
    for (let i = 0; i < world.count; i++) {
      // Невидимые барьеры держат только живых: кукла об воздух биться не должна.
      if (world.clip[i]) continue;
      const g = world.glassOf[i];
      if (g < 0) list.push(i); else if (!world.broken.has(g)) pane(g);
    }
    ground = place(RAPIER.ColliderDesc.compound(list.map((i) => { const h = size(i); return new RAPIER.Cuboid(h.x, h.y, h.z); }), list.map(middle), list.map(() => ({ x: 0, y: 0, z: 0, w: 1 }))));
  };
  raise();
  /** Стёкла бьются и вставляются заново в общем мире; здесь только догоняем. */
  const syncGlass = () => {
    for (const g of world.broken) { const c = glass.get(g); if (c) { sim.removeCollider(c, true); glass.delete(g); } }
    if (glass.size + world.broken.size < world.glassBoxes.length) for (let g = 0; g < world.glassBoxes.length; g++) if (!glass.has(g) && !world.broken.has(g)) pane(g);
  };

  const debris = new Debris(sim, scene, world.map.bounds.min[1] - 3);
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

  const physics: Physics = {
    setWorld(w) {
      physics.clear();
      if (ground) sim.removeCollider(ground, false);
      for (const c of glass.values()) sim.removeCollider(c, false);
      glass.clear();
      world = w; debris.floorY = w.map.bounds.min[1] - 3;
      raise();
    },
    update(dt) {
      syncGlass();
      acc += dt;
      let n = Math.floor(acc / STEP);
      if (n > MAX_STEPS) { n = MAX_STEPS; acc = n * STEP; }
      acc -= n * STEP;
      if (!dolls.size && !debris.busy) n = 0;
      for (let i = 0; i < n; i++) {
        for (const d of dolls.values()) d.before(STEP);
        debris.before(STEP);
        sim.step();
        for (const d of dolls.values()) d.after();
        debris.after();
      }
      const k = acc / STEP;
      for (const d of dolls.values()) d.pose(k, dt);
      debris.draw(k, dt);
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
      debris.push(p[0], p[1], p[2], radius, power);
    },
    clear() { for (const id of [...dolls.keys()]) release(id); debris.clear(); acc = 0; },
  };
  return physics;
};
