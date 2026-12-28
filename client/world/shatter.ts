/** Ломается мебель: кто куда летит, что сыплется, чем гремит. Зовётся на каждое событие «prop» от сервера. */
import * as THREE from 'three';
import { GONE, type PropStage, type Stuff } from '../../shared/breakables';
import { propDef } from '../../shared/props';
import type { V3 } from '../../shared/protocol';
import type { World } from '../../shared/sim/world';
import { W } from '../../shared/weapons';
import type { AudioEngine, CrumbSound, Fx, Physics, WorldView } from '../contracts';
import type { ChunkBurst } from '../physics/chunks';
import type { WreckPhysics } from '../physics';
import type { Broken } from './breakage';
import type { Chunk } from './carve';
import { STRIDE } from './fracture';
import type { WreckView } from './index';
import { spillOf } from './spill';
import { STUFF, type StuffLook } from './stuff';

export interface ShatterParts { worldView: WorldView; fx: Fx; physics: Physics; audio: AudioEngine; world: World }
export interface PropHit { i: number; stage: PropStage; p: V3; d: V3 }

/** За сколько секунд битое собирается обратно. */
const MEND = 0.75;
const LIFE = 7;
/** Насколько резво летят куски и сколько крошки на этапах 1–4. */
const FORCE = [0, 0.62, 0.8, 0.75, 1] as const, LITTER = [0, 0.24, 0.42, 0.62, 1] as const;
const mid = new THREE.Vector3(), half = new THREE.Vector3(), dir = new THREE.Vector3(), at = new THREE.Vector3(), out = new THREE.Vector3(), wide = new THREE.Vector3();
const haze = new THREE.Color(), tint = new THREE.Color();
const rnd = (a: number, b: number) => a + Math.random() * (b - a), sym = (k: number) => (Math.random() * 2 - 1) * k;
const HIT: Record<Stuff, CrumbSound> = { wood: 'hitWood', electronics: 'hitElectro', glass: 'hitIce', plastic: 'hitPlastic', metal: 'hitMetal', soft: 'hitCloth', paper: 'hitCloth', water: 'hitIce', stone: 'hitStone', plant: 'hitWood', ceramic: 'hitTile', cloth: 'hitCloth', feather: 'hitCloth', sand: 'hitEarth' };

export function shatterProp(p: ShatterParts, e: PropHit): void {
  const view = p.worldView as WreckView, physics = p.physics as WreckPhysics;
  if (!view.breakage || !physics.chunks) throw new Error('SHATTER_PARTS_MISSING: мир или физика собраны без поддержки битой мебели');
  view.breakage.onSpark ??= (v) => p.audio.play('sparks', { at: v, vol: 0.3 });
  view.breakage.onHeal ??= (i) => physics.rest(i, null);
  p.world.setWrecked(e.i, e.stage === GONE);
  view.breakage.queue(e.i, e.stage, () => play(p, view, physics, e));
}

/** Насколько предмет крупный: 1 — стул, 0.3 — монитор, 2 — стеллаж. */
const bulk = () => THREE.MathUtils.clamp(Math.cbrt(half.x * half.y * half.z * 8) / 0.62, 0.25, 2.1);

function play(p: ShatterParts, view: WreckView, physics: WreckPhysics, e: PropHit): void {
  if (e.stage === 0) return mend(p, view, physics, e);
  dir.set(e.d[0], e.d[1], e.d[2]);
  const b = view.breakage.hit(e.i, e.stage, e.p);
  if (!b) return; // уже на этом этапе
  physics.rest(e.i, view.breakage.rest(e.i)?.map((k) => { const h = hullOf(k); for (let o = 0; o < h.length; o += 3) { h[o] += k.x; h[o + 1] += k.y; h[o + 2] += k.z; } return h; }) ?? null);
  // Следы от пуль исчезают вместе с деталью, на которой были; у разлетевшегося предмета — все. Пол под ним не трогаем.
  const solid = propDef(p.world.map.props[e.i].kind).solid;
  if (e.stage === GONE && solid) wipe(p.fx, b.box, 0.04); else for (const t of b.torn) if (solid) wipe(p.fx, t, 0.03);
  b.box.getCenter(mid); b.box.getSize(half).multiplyScalar(0.5);
  if (!view.breakage.near(mid)) return; // так далеко разлёт не разглядеть и не услышать
  const look = STUFF[b.stuff], last = e.stage === GONE, { puffs } = view.breakage, k = bulk(), litter = LITTER[e.stage] * Math.min(1.7, 0.35 + k * 0.65), all = last || e.stage === 3;
  // Сыплется из места удара, а с третьего этапа — из всего объёма.
  const from: V3 = all ? [mid.x, mid.y, mid.z] : e.p, size: V3 = all ? [half.x * 0.7, half.y * 0.7, half.z * 0.7] : [Math.min(0.25, half.x * 0.4), Math.min(0.25, half.y * 0.4), Math.min(0.25, half.z * 0.4)], floor = floorUnder(p.world, from);
  out.copy(dir).setY(0).normalize();
  // Отлетевшее летит назад, к стрелявшему: так удар видно ему самому.
  const v: V3 = last ? [dir.x * 0.45, 1.6 + Math.max(0, dir.y) * 0.3, dir.z * 0.45] : [-out.x * 1.6, 1.7, -out.z * 1.6];
  if (b.chunks.length) physics.chunks.scatter(launch(view, b.chunks, look, e, FORCE[e.stage], !last));
  for (const [kind, n] of look.crumbs) physics.crumbs(kind, from, v, Math.round(n * litter), size, b.tones ? { colors: b.tones } : undefined);
  // Взрыв проскакивает этапы разом: содержимое всех высыпалось бы одной горой и стёрло бы чужие обломки.
  const plenty = view.breakage.plenty * (e.stage - b.from > 1 ? 0.5 : 1);
  for (const s of spillOf(p.world.map.props[e.i].kind, b.from, e.stage)) physics.crumbs(s.kind, from, v, Math.max(1, Math.round(s.n * plenty)), size, { colors: s.colors ?? (look.crumbs.some(([k]) => k === s.kind) ? b.tones ?? undefined : undefined) });
  at.set(...from); wide.set(...size); if (last) out.copy(dir).multiplyScalar(0.35); else out.negate();
  puffs.dust(at, wide, out, b.tones ? `#${haze.set(look.dust).lerp(tint.set(b.tones[0]), 0.45).getHexString()}` : look.dust, (last ? 7 + 9 * k : 3 + 3 * e.stage) * look.dusty, last ? 0.45 + 0.42 * k : 0.24 + 0.14 * k + 0.06 * e.stage, floor);
  if (look.live === 'sparks' || b.stuff === 'metal') puffs.sparks(at, out, 8 + 6 * e.stage + (last ? 20 * k : 0), 3 + e.stage * 0.5, floor);
  if (b.panes && !b.panes.isEmpty()) { b.panes.getCenter(at); const s = b.panes.getSize(wide); p.fx.glass([at.x, at.y, at.z], [dir.x * 0.3, 0.6, dir.z * 0.3], [s.x, s.y, s.z]); }
  else if (b.stuff === 'glass' && e.stage > 1) p.fx.glass(from, [dir.x * 0.3, 0.6, dir.z * 0.3], [size[0] * 2, size[1] * 2, size[2] * 2]);
  if (look.live === 'leak') if (last || e.stage === 2) flood(p, puffs, floor, k * (last ? 1 : 0.5)); else puffs.drops(at.set(...from), out.multiplyScalar(1.4), 16, 1.2, floor);
  sound(p, b.stuff, look, from, e.stage, k);
}

function sound(p: ShatterParts, stuff: Stuff, look: StuffLook, at: V3, stage: PropStage, k: number): void {
  const deep = THREE.MathUtils.clamp(1.3 - k * 0.26, 0.7, 1.35);
  if (stage >= 3) for (const [id, vol, pitch] of look.sounds) p.audio.play(id, { at, vol: vol * Math.min(1.1, 0.55 + k * 0.4) * (stage === GONE ? 1 : 0.8), pitch: pitch * deep });
  else { p.audio.play(HIT[stuff], { at, vol: 0.9, pitch: 0.8 }); p.audio.play(stage === 2 ? 'propBreak' : 'propHit', { at, vol: stage === 2 ? 0.55 : 0.8, pitch: deep * 1.25 }); }
  if (stage < 3 && look.live === 'sparks') p.audio.play('sparks', { at, vol: 0.5 });
  if (stage < 3 && (look.live === 'leak' || stuff === 'glass')) p.audio.play('glass', { at, vol: 0.35, pitch: 1.3 });
}

const wipe = (fx: Fx, b: THREE.Box3, k: number) => { if (!b.isEmpty()) fx.wipe([b.min.x - k, b.min.y + k, b.min.z - k], [b.max.x + k, b.max.y + k, b.max.z + k]); };

/** Вода выплёскивается во все стороны и растекается лужами. */
function flood(p: ShatterParts, puffs: WreckView['breakage']['puffs'], floor: number, k: number): void {
  puffs.drops(mid, out.set(dir.x * 0.2, 2.4, dir.z * 0.2), 46 * k, 3, floor);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28 + Math.random();
    p.fx.stream('water', at.set(mid.x + Math.cos(a) * half.x * 0.4, mid.y, mid.z + Math.sin(a) * half.z * 0.4), out.set(Math.cos(a), rnd(-0.1, 0.5), Math.sin(a)).normalize(), 0.12);
  }
  if (floor > -1e5) for (let i = 0; i < 5; i++) p.fx.impact(W.COOLER, [mid.x + sym(half.x + 0.4), floor, mid.z + sym(half.z + 0.4)], [0, 1, 0]);
}

/** Скорости кусков: по удару, от точки попадания и немного вверх; дальние от удара просто оседают. back — отлетает к стрелявшему, от предмета наружу. */
function launch(view: WreckView, list: readonly Chunk[], look: StuffLook, e: PropHit, k: number, back: boolean): ChunkBurst {
  const reach = 0.35 + half.length() * 0.8;
  const pieces = list.map((s) => {
    const ox = s.x - e.p[0], oy = s.y - e.p[1], oz = s.z - e.p[2], l = Math.hypot(ox, oy, oz) || 0.01, near = Math.exp(-((l / reach) ** 2)), push = (back ? -0.32 : 0.25 + 0.75 * near) * k * look.pop, open = (1 + 1.7 * near) * look.pop * k;
    // Наружу от середины предмета: дверца обязана отойти от шкафа, а не провалиться в него.
    const gx = s.x - mid.x, gz = s.z - mid.z, g = back ? 0.9 / Math.max(0.2, Math.hypot(gx, gz)) : 0, volume = Math.max(2e-4, s.hx * s.hy * s.hz * 8);
    return {
      at: [s.x, s.y, s.z] as V3, hull: hullOf(s), mass: THREE.MathUtils.clamp(volume * look.weight * 0.35, 0.15, 60),
      v: [e.d[0] * push + (ox / l) * open + gx * g + sym(0.4), Math.abs(e.d[1]) * push * 0.6 + 0.6 + 1.6 * near * k + Math.max(0, oy / l) * open, e.d[2] * push + (oz / l) * open + gz * g + sym(0.4)] as V3,
      spin: [sym(2 + 6 * near), sym(2 + 4 * near), sym(2 + 6 * near)] as V3,
    };
  });
  return { ...view.breakage.bundle(list), pieces, bounce: look.bounce, friction: look.friction, life: LIFE };
}

/** Точки оболочки куска: крайние по сторонам и углам, чуть поджатые, чтобы соседи не распирали друг друга. Рёбра не берём: на глаз не отличить, а физика от лишних вершин дороже. */
const WAYS: V3[] = [];
for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (Math.abs(x) + Math.abs(y) + Math.abs(z) & 1) WAYS.push([x, y, z]);
function hullOf(s: Chunk): Float32Array {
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
  if (!view.breakage.near(mid)) return;
  if (!b.chunks.length) return done();
  dir.set(0, 0, 0);
  physics.chunks.gather(launch(view, b.chunks, look, { ...e, p: [mid.x, mid.y, mid.z], d: [0, 0, 0] }, 1, false), MEND, done);
}

function floorUnder(world: World, p: V3): number {
  const h = world.ray(p[0], p[1] + 0.05, p[2], 0, -1, 0, 8);
  return h ? p[1] + 0.05 - h.t : -1e6;
}
