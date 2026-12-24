/** Ломается мебель: кто куда летит, что сыплется, чем гремит. Зовётся на каждое событие «prop» от сервера. */
import * as THREE from 'three';
import { propDef } from '../../shared/props';
import type { V3 } from '../../shared/protocol';
import type { World } from '../../shared/sim/world';
import { W } from '../../shared/weapons';
import type { AudioEngine, Fx, Physics, WorldView } from '../contracts';
import type { ChunkBurst } from '../physics/chunks';
import type { WreckPhysics } from '../physics';
import type { Broken } from './breakage';
import { STRIDE, type Shard } from './fracture';
import type { WreckView } from './index';
import { STUFF, type StuffLook } from './stuff';

export interface ShatterParts { worldView: WorldView; fx: Fx; physics: Physics; audio: AudioEngine; world: World; scene: THREE.Scene }
export interface PropHit { i: number; stage: 0 | 1 | 2; p: V3; d: V3 }

/** За сколько секунд разбитое собирается обратно. */
const MEND = 0.75;
const LIFE = 6.5;
const mid = new THREE.Vector3(), half = new THREE.Vector3(), dir = new THREE.Vector3(), at = new THREE.Vector3(), out = new THREE.Vector3();
const rnd = (a: number, b: number) => a + Math.random() * (b - a), sym = (k: number) => (Math.random() * 2 - 1) * k;

export function shatterProp(p: ShatterParts, e: PropHit): void {
  const view = p.worldView as WreckView, physics = p.physics as WreckPhysics;
  if (!view.breakage || !physics.chunks) throw new Error('SHATTER_PARTS_MISSING: мир или физика собраны без поддержки битой мебели');
  view.breakage.onSpark ??= (v) => p.audio.play('sparks', { at: v, vol: 0.3 });
  p.world.setWrecked(e.i, e.stage === 2);
  view.breakage.queue(e.i, e.stage, () => play(p, view, physics, e));
}

function play(p: ShatterParts, view: WreckView, physics: WreckPhysics, e: PropHit): void {
  if (e.stage === 0) return mend(p, view, physics, e);
  dir.set(e.d[0], e.d[1], e.d[2]);
  const b = e.stage === 1 ? view.breakage.crack(e.i, e.p) : view.breakage.burst(e.i, e.p);
  if (!b) return; // уже в этой стадии или слишком далеко, чтобы разглядеть
  const look = STUFF[b.stuff];
  b.box.getCenter(mid); b.box.getSize(half).multiplyScalar(0.5);
  if (e.stage === 1) chipped(p, view, physics, e, b, look); else broken(p, view, physics, e, b, look);
}

/** Насколько предмет крупный: 1 — стул, 0.3 — монитор, 2 — стеллаж. */
const bulk = () => THREE.MathUtils.clamp(Math.cbrt(half.x * half.y * half.z * 8) / 0.62, 0.25, 2.1);

function chipped(p: ShatterParts, view: WreckView, physics: WreckPhysics, e: PropHit, b: Broken, look: StuffLook): void {
  const { puffs } = view.breakage, k = bulk(), floor = floorUnder(p.world, e.p);
  // Отколовшееся летит назад, к стрелявшему: так удар видно ему самому.
  out.copy(dir).negate().setY(0).normalize();
  if (b.shards.length) physics.chunks.scatter(launch(view, b, look, e, 0.55, true));
  for (const [kind, n] of look.crumbs) physics.crumbs(kind, e.p, [out.x * 1.8, 1.8, out.z * 1.8], Math.round(n * 0.28 * Math.min(1.2, k)), [0.05, 0.05, 0.05]);
  at.set(e.p[0], e.p[1], e.p[2]);
  puffs.dust(at, half.clone().multiplyScalar(0.12), out, look.dust, 4 * look.dusty, 0.28 + 0.16 * k, floor);
  if (look.live === 'sparks' || b.stuff === 'metal') puffs.sparks(at, out.multiplyScalar(1.6), 16, 3.4, floor);
  if (look.live === 'leak') puffs.drops(at, out.multiplyScalar(1.4), 16, 1.2, floor);
  p.audio.play('propHit', { at: e.p, vol: 0.9, pitch: THREE.MathUtils.clamp(1.35 - k * 0.3, 0.7, 1.4) });
  if (look.live === 'sparks') p.audio.play('sparks', { at: e.p, vol: 0.5 });
  if (look.live === 'leak' || b.stuff === 'glass') p.audio.play('glass', { at: e.p, vol: 0.35, pitch: 1.3 });
}

function broken(p: ShatterParts, view: WreckView, physics: WreckPhysics, e: PropHit, b: Broken, look: StuffLook): void {
  const { puffs } = view.breakage, k = bulk(), floor = floorUnder(p.world, [mid.x, mid.y, mid.z]);
  if (b.shards.length) physics.chunks.scatter(launch(view, b, look, e, 1, false));
  // Сквозь настенное и мелочь пули пролетают: следы за ними остались на стене, им висеть есть на чем.
  if (propDef(p.world.map.props[e.i].kind).solid) wipeMarks(p.scene, b.box);
  for (const [kind, n] of look.crumbs) physics.crumbs(kind, [mid.x, mid.y, mid.z], [dir.x * 0.45, 1.6 + Math.max(0, dir.y) * 0.3, dir.z * 0.45], Math.round(n * Math.min(1.7, 0.35 + k * 0.65)), [half.x * 0.7, half.y * 0.7, half.z * 0.7]);
  out.copy(dir).multiplyScalar(0.35);
  puffs.dust(mid, half, out, look.dust, (7 + 9 * k) * look.dusty, 0.45 + 0.42 * k, floor);
  if (look.live === 'sparks' || b.stuff === 'metal') puffs.sparks(mid, out, 18 + 22 * k, 4.5 + k, floor);
  if (b.panes && !b.panes.isEmpty()) { const s = b.panes.getSize(at); p.fx.glass([mid.x, mid.y, mid.z], [dir.x * 0.3, 0.6, dir.z * 0.3], [s.x, s.y, s.z]); }
  else if (b.stuff === 'glass') p.fx.glass([mid.x, mid.y, mid.z], [dir.x * 0.3, 0.6, dir.z * 0.3], [half.x * 2, half.y * 2, half.z * 2]);
  if (b.stuff === 'water') flood(p, puffs, floor, k);
  if (p.world.map.props[e.i].kind === 'aquarium') physics.crumbs('fish', [mid.x, mid.y + half.y * 0.4, mid.z], [dir.x * 0.3, 2, dir.z * 0.3], 7, [half.x * 0.7, half.y * 0.2, half.z * 0.5]);
  for (const [id, vol, pitch] of look.sounds) p.audio.play(id, { at: [mid.x, mid.y, mid.z], vol: vol * Math.min(1.1, 0.55 + k * 0.4), pitch: pitch * THREE.MathUtils.clamp(1.3 - k * 0.26, 0.7, 1.35) });
}

/** Меш следов на сцену один и живёт всю игру; узнаём его по собственным данным экземпляров. */
const marksOf = new WeakMap<THREE.Scene, THREE.InstancedMesh>();
/** Дырки от пуль, копоть и лужи на боках разбитого предмета повисли бы в воздухе. Пол под ним не трогаем. */
function wipeMarks(scene: THREE.Scene, box: THREE.Box3): void {
  let m = marksOf.get(scene);
  if (!m) {
    scene.traverse((o) => { const x = o as THREE.InstancedMesh; if (x.isInstancedMesh && x.geometry.hasAttribute('aRect') && x.geometry.hasAttribute('aLook')) m = x; });
    if (!m) throw new Error('SHATTER_MARKS_MISSING: на сцене нет меша со следами от пуль');
    marksOf.set(scene, m);
  }
  const a = m.instanceMatrix.array, { min, max } = box, k = 0.04; let hit = false;
  for (let i = 0, o = 0; i < m.count; i++, o += 16) {
    const x = a[o + 12], y = a[o + 13], z = a[o + 14];
    if (x < min.x - k || x > max.x + k || z < min.z - k || z > max.z + k || y < min.y + k || y > max.y + k) continue;
    a.fill(0, o, o + 12); hit = true;
  }
  if (hit) m.instanceMatrix.needsUpdate = true;
}

/** Вода выплёскивается во все стороны и растекается лужами. */
function flood(p: ShatterParts, puffs: WreckView['breakage']['puffs'], floor: number, k: number): void {
  puffs.drops(mid, out.set(dir.x * 0.2, 2.4, dir.z * 0.2), 46 * k, 3, floor);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28 + Math.random();
    p.fx.stream('water', at.set(mid.x + Math.cos(a) * half.x * 0.4, mid.y, mid.z + Math.sin(a) * half.z * 0.4), out.set(Math.cos(a), rnd(-0.1, 0.5), Math.sin(a)).normalize(), 0.12);
  }
  if (floor > -1e5) for (let i = 0; i < 5; i++) p.fx.impact(W.COOLER, [mid.x + sym(half.x + 0.4), floor, mid.z + sym(half.z + 0.4)], [0, 1, 0]);
}

/** Скорости кусков: по удару, от точки попадания и немного вверх; дальние от удара просто оседают. */
function launch(view: WreckView, b: Broken, look: StuffLook, e: PropHit, k: number, back: boolean): ChunkBurst {
  const reach = 0.35 + half.length() * 0.8;
  const pieces = b.shards.map((s) => {
    const ox = s.x - e.p[0], oy = s.y - e.p[1], oz = s.z - e.p[2], l = Math.hypot(ox, oy, oz) || 0.01, near = Math.exp(-((l / reach) ** 2)), push = (back ? -0.35 : 0.25 + 0.75 * near) * k * look.pop, open = (1 + 1.7 * near) * look.pop * k;
    const volume = Math.max(2e-4, s.hx * s.hy * s.hz * 8);
    return {
      at: [s.x, s.y, s.z] as V3, hull: hullOf(s), mass: THREE.MathUtils.clamp(volume * look.weight * 0.35, 0.15, 60),
      v: [e.d[0] * push + (ox / l) * open + sym(0.5), Math.abs(e.d[1]) * push * 0.6 + 0.8 + 1.7 * near * k + Math.max(0, oy / l) * open, e.d[2] * push + (oz / l) * open + sym(0.5)] as V3,
      spin: [sym(3 + 7 * near), sym(3 + 5 * near), sym(3 + 7 * near)] as V3,
    };
  });
  return { ...view.breakage.bundle(b), pieces, bounce: look.bounce, friction: look.friction, life: back ? LIFE * 0.7 : LIFE };
}

/** Точки оболочки куска: крайние по десятку направлений, чуть поджатые, чтобы соседи не распирали друг друга. */
const WAYS: V3[] = [];
for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) WAYS.push([x, y, z]);
function hullOf(s: Shard): Float32Array {
  const pts = new Float32Array(WAYS.length * 3), V = s.verts;
  WAYS.forEach(([x, y, z], w) => {
    let best = -Infinity, b = 0;
    for (let o = 0; o < V.length; o += STRIDE) { const d = V[o] * x + V[o + 1] * y + V[o + 2] * z; if (d > best) { best = d; b = o; } }
    for (let q = 0; q < 3; q++) pts[w * 3 + q] = V[b + q] * 0.94;
  });
  return pts;
}

/** Куски слетаются обратно и щёлкают на место — уборщица из будущего. */
function mend(p: ShatterParts, view: WreckView, physics: WreckPhysics, e: PropHit): void {
  const b = view.breakage.rise(e.i, MEND);
  if (!b) return;
  b.box.getCenter(mid); b.box.getSize(half).multiplyScalar(0.5);
  const look = STUFF[b.stuff], c = mid.clone(), h = half.clone(), done = () => {
    view.breakage.puffs.dust(at.set(c.x, c.y - h.y * 0.8, c.z), h.clone().setY(0.05), out.set(0, 0, 0), look.dust, 6, 0.4, c.y - h.y - 0.08);
    p.fx.burst('land', c.clone(), '#7cf3ff');
    view.breakage.puffs.sparks(c, out.set(0, 0.6, 0), 14, 2.4 + h.length(), c.y - h.y, '#7cf3ff');
    p.audio.play('land', { at: [c.x, c.y, c.z], vol: 0.5, pitch: 1.2 });
  };
  if (!b.shards.length) return done();
  dir.set(0, 0, 0);
  const burst = launch(view, b, look, { ...e, p: [mid.x, mid.y, mid.z], d: [0, 0, 0] }, 1, false);
  physics.chunks.gather(burst, MEND, done);
}

function floorUnder(world: World, p: V3): number {
  const h = world.ray(p[0], p[1] + 0.05, p[2], 0, -1, 0, 8);
  return h ? p[1] + 0.05 - h.t : -1e6;
}
