/**
 * Выходки разбитых вещей — то, чего не показать одними обломками: фонтан из сорванной сантехники, кофе и пар из кофемашины,
 * кряканье уточки. Сам разлёт — в shatter.ts; здесь только то, что длится или звучит по-своему.
 */
import * as THREE from 'three';
import { GONE, type PropStage } from '../../shared/breakables';
import { W } from '../../shared/weapons';
import type { PropPlacement } from '../../shared/maps/types';
import type { World } from '../../shared/sim/world';
import type { AudioEngine, Fx } from '../contracts';
import type { Puffs } from './puffs';

export interface QuirkParts { fx: Fx; audio: AudioEngine; world: World }

/** Откуда бьёт, пока предмет стоит, и откуда — когда его уже нет: координаты модели и направление. since — с какого этапа, sec — сколько. */
interface Jet { since: PropStage; sec: number; what: 'water' | 'steam'; at: readonly [number, number, number]; to: readonly [number, number, number]; bare: readonly [number, number, number]; bareTo: readonly [number, number, number] }
const UP = [0, 1, 0] as const;
const JETS: Partial<Record<string, Jet>> = {
  toilet: { since: 2, sec: 4.5, what: 'water', at: [0, 0.42, 0.09], to: UP, bare: [0, 0.05, -0.1], bareTo: UP },
  sink: { since: 2, sec: 4.5, what: 'water', at: [0, 0.8, -0.19], to: UP, bare: [0, 0.35, -0.2], bareTo: [0, 0.8, 0.6] },
  urinal: { since: 2, sec: 4, what: 'water', at: [0, 0.66, 0.12], to: [0, 0.6, 0.8], bare: [0, 0.6, 0.04], bareTo: [0, 0.6, 0.8] },
  waterCooler: { since: 1, sec: 2.6, what: 'water', at: [0, 1.06, 0.14], to: [0, 0.3, 0.95], bare: [0, 0.12, 0], bareTo: UP },
  coffeeMachine: { since: 2, sec: 3, what: 'steam', at: [0, 0.42, 0], to: UP, bare: [0, 0.1, 0], bareTo: UP },
};
/** Уточки: одинокая на столе и те, что в коробках. С какого этапа крякают и насколько тонко. */
const DUCKS: Partial<Record<string, readonly [since: PropStage, pitch: number]>> = { rubberDuck: [GONE, 1], boxStack: [2, 1.12] };

/** Напор: сколько капель в секунду и с какой скоростью, м/с. */
const DROPS = 170, SPEED = 5.2;
/** Столько фонтанов разом хватает: частицы на всю битую мебель общие. */
const MOST = 4;

interface Leak { i: number; jet: Jet; at: THREE.Vector3; dir: THREE.Vector3; floor: number; left: number; owed: number; beat: number; p: QuirkParts }
const v = new THREE.Vector3();

export class Quirks {
  private leaks: Leak[] = [];
  constructor(private readonly puffs: Puffs, private readonly near: (p: THREE.Vector3) => boolean) {}

  /** Предмет i перешёл на этап stage. */
  on(p: QuirkParts, i: number, stage: PropStage): void {
    const o = p.world.map.props[i], jet = JETS[o.kind], duck = DUCKS[o.kind];
    if (stage === 0) { this.leaks = this.leaks.filter((l) => l.i !== i); return; }
    if (!this.near(v.set(o.x, o.y, o.z))) return;
    if (duck && stage >= duck[0]) p.audio.play('quack', { at: [o.x, o.y + 0.1, o.z], pitch: duck[1] });
    if (o.kind === 'coffeeMachine' && stage === GONE) { p.fx.explosion('mug', [o.x, o.y + 0.3, o.z], [0, 1, 0]); p.audio.play('splat', { at: [o.x, o.y, o.z], vol: 0.8 }); }
    if (!jet || stage < jet.since) return;
    const bare = stage === GONE, at = spot(o, bare ? jet.bare : jet.at, true), dir = spot(o, bare ? jet.bareTo : jet.to, false).normalize(), h = p.world.ray(at.x, at.y + 0.02, at.z, 0, -1, 0, 6);
    this.leaks = this.leaks.filter((l) => l.i !== i).slice(-(MOST - 1));
    this.leaks.push({ i, jet, at, dir, floor: h ? at.y + 0.02 - h.t : at.y - 6, left: jet.sec, owed: 0, beat: 0, p });
  }

  update(dt: number): void {
    if (!this.leaks.length) return;
    for (const l of this.leaks) {
      l.left -= dt; l.beat -= dt;
      // Напор дёргается и к концу слабеет.
      const k = Math.min(1, l.left / 1.2) * (0.86 + 0.14 * Math.sin(l.left * 23));
      if (k <= 0) continue;
      if (l.jet.what === 'steam') { if (l.beat <= 0) { this.puffs.smoke(l.at, '#ffffff', 0.34 * k + 0.1); l.beat = 0.07; } continue; }
      l.owed += DROPS * dt;
      const n = Math.floor(l.owed); l.owed -= n;
      if (n) this.puffs.drops(l.at, v.copy(l.dir).multiplyScalar(SPEED * (0.55 + 0.45 * k)), n, 0.55, l.floor, '#86d6ff');
      l.p.audio.loop('water', `leak${l.i}`, { at: [l.at.x, l.at.y, l.at.z], vol: 0.55 * k });
      if (l.beat <= 0) { const a = Math.random() * 6.28, r = 0.25 + Math.random() * 0.7; l.beat = 0.4; l.p.fx.impact(W.COOLER, [l.at.x + l.dir.x * 1.2 + Math.cos(a) * r, l.floor, l.at.z + l.dir.z * 1.2 + Math.sin(a) * r], [0, 1, 0]); }
    }
    this.leaks = this.leaks.filter((l) => l.left > 0);
  }
}

/** Точка (place) или направление модели — в мире. */
function spot(o: PropPlacement, m: readonly [number, number, number], place: boolean): THREE.Vector3 {
  const a = (o.rot ?? 0) * (Math.PI / 2) + (o.yaw ?? 0), c = Math.cos(a), s = Math.sin(a), k = place ? 1 : 0;
  return new THREE.Vector3(o.x * k + m[0] * c + m[2] * s, o.y * k + m[1], o.z * k + m[2] * c - m[0] * s);
}
