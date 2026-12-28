/**
 * Выходки разбитых вещей — то, чего не показать одними обломками: фонтан из сорванной сантехники, кофе и пар из кофемашины,
 * кряканье уточки, плевок верблюда, качание крюка на кране. Сам разлёт — в shatter.ts; здесь только то, что длится или звучит по-своему.
 */
import * as THREE from 'three';
import { GONE, type PropStage } from '../../shared/breakables';
import type { V3 } from '../../shared/protocol';
import { W, WEAPONS } from '../../shared/weapons';
import type { PropPlacement } from '../../shared/maps/types';
import type { World } from '../../shared/sim/world';
import type { AudioEngine, Fx } from '../contracts';
import type { LivePart } from './breakage';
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

/** Верблюд сперва набирает, потом плюёт: губы в координатах модели, паузы в секундах, скорость вперёд и вверх, м/с. Падает плевок как капли в puffs.ts. */
const LIPS = [0, 1.74, 1.28] as const, GATHER = 0.35, SQUIRT = 0.14, SPIT = [7.4, 2] as const, FALL = 11, SLIME = '#a9c93a';
interface Spit { at: THREE.Vector3; to: THREE.Vector3; end: V3; n: V3; floor: number; age: number; /** Когда долетит. */ land: number; loud: boolean; p: QuirkParts }

/** Крюк висит в верхней точке габарита; пуля попадает в блок и в сам крюк, это нижние REACH метров, в стороне от оси не дальше GIRTH. */
const REACH = 1.15, GIRTH = 0.3;
/** Угловая скорость от пули на корень из урона: от токена крюк отходит градусов на семь, от Рельсы на двадцать. */
const SHOVE = 0.085;
interface Hook { x: number; y: number; z: number; turn: number; /** Толчок вдоль осей модели, его забирает анимация крюка (props/factoryPlant.ts). */ push: THREE.Vector2 }

const v = new THREE.Vector3();

export class Quirks {
  private leaks: Leak[] = [];
  private spits: Spit[] = [];
  private readonly hooks: Hook[] = [];
  constructor(private readonly puffs: Puffs, private readonly near: (p: THREE.Vector3) => boolean, props: readonly PropPlacement[], live: ReadonlyMap<number, LivePart>) {
    for (const [i, o] of props.entries()) {
      if (o.kind !== 'craneHook') continue;
      const push = live.get(i)?.root?.userData.push as THREE.Vector2 | undefined;
      if (!push) throw new Error(`HOOK_STILL: крюк с номером ${i} не принимает толчков: его модель собрана без push`);
      this.hooks.push({ x: o.x, y: o.y, z: o.z, turn: (o.rot ?? 0) * (Math.PI / 2) + (o.yaw ?? 0), push });
    }
  }

  /** Предмет i перешёл на этап stage; d — куда летела пуля или откуда толкнул взрыв. */
  on(p: QuirkParts, i: number, stage: PropStage, d: V3): void {
    const o = p.world.map.props[i], jet = JETS[o.kind], duck = DUCKS[o.kind];
    if (stage === 0) { this.leaks = this.leaks.filter((l) => l.i !== i); return; }
    if (!this.near(v.set(o.x, o.y, o.z))) return;
    if (duck && stage >= duck[0]) p.audio.play('quack', { at: [o.x, o.y + 0.1, o.z], pitch: duck[1] });
    if (o.kind === 'coffeeMachine' && stage === GONE) { p.fx.explosion('mug', [o.x, o.y + 0.3, o.z], [0, 1, 0]); p.audio.play('splat', { at: [o.x, o.y, o.z], vol: 0.8 }); }
    if (o.kind === 'camel') this.spit(p, o, d);
    if (!jet || stage < jet.since) return;
    const bare = stage === GONE, at = spot(o, bare ? jet.bare : jet.at, true), dir = spot(o, bare ? jet.bareTo : jet.to, false).normalize(), h = p.world.ray(at.x, at.y + 0.02, at.z, 0, -1, 0, 6);
    this.leaks = this.leaks.filter((l) => l.i !== i).slice(-(MOST - 1));
    this.leaks.push({ i, jet, at, dir, floor: h ? at.y + 0.02 - h.t : at.y - 6, left: jet.sec, owed: 0, beat: 0, p });
  }

  /** Верблюда не убить, зато он плюёт в ту сторону, откуда прилетело. */
  private spit(p: QuirkParts, o: PropPlacement, d: V3): void {
    const back = new THREE.Vector3(-d[0], 0, -d[2]).normalize(), at = spot(o, LIPS, true), to = back.clone().multiplyScalar(SPIT[0]).setY(SPIT[1]);
    const under = p.world.ray(at.x + back.x * 5, at.y, at.z + back.z * 5, 0, -1, 0, 6), floor = under ? at.y - under.t : o.y, air = (SPIT[1] + Math.sqrt(SPIT[1] ** 2 + 2 * FALL * Math.max(0.1, at.y - floor))) / FALL;
    const end = at.clone().addScaledVector(back, SPIT[0] * air).setY(floor + 0.01), chord = end.clone().sub(at), l = chord.length(); chord.divideScalar(l);
    // Стена на пути забирает плевок себе. Луч начинаем за мордой: своя преграда верблюду не помеха.
    const wall = p.world.ray(at.x + chord.x * 0.4, at.y + chord.y * 0.4, at.z + chord.z * 0.4, chord.x, chord.y, chord.z, l - 0.45), k = wall ? (wall.t + 0.4) / l : 1;
    if (wall) end.copy(at).addScaledVector(chord, wall.t + 0.39);
    this.spits.push({ at, to, end: [end.x, end.y, end.z], n: wall ? [wall.nx, wall.ny, wall.nz] : [0, 1, 0], floor, age: 0, land: GATHER + air * k, loud: false, p });
  }
  /** Пуля прошла от from до at: задетый по дороге крюк качнуло. Сам он пулю не держит. */
  graze(p: QuirkParts, weapon: number, from: THREE.Vector3, at: V3): void {
    const dx = at[0] - from.x, dy = at[1] - from.y, dz = at[2] - from.z, l = dx * dx + dz * dz;
    if (l < 0.01) return;
    for (const h of this.hooks) {
      const k = ((h.x - from.x) * dx + (h.z - from.z) * dz) / l, y = from.y + dy * k;
      if (k < 0 || k > 1 || y < h.y || y > h.y + REACH || Math.hypot(from.x + dx * k - h.x, from.z + dz * k - h.z) > GIRTH) continue;
      const s = SHOVE * Math.sqrt(WEAPONS[weapon].damage) / Math.sqrt(l), c = Math.cos(h.turn), n = Math.sin(h.turn);
      h.push.x += (dx * c - dz * n) * s; h.push.y += (dx * n + dz * c) * s;
      this.puffs.sparks(v.set(h.x, y, h.z), new THREE.Vector3(-dx, 0, -dz).multiplyScalar(1.5 / Math.sqrt(l)), 6, 2, h.y - 6);
      p.audio.play('hitMetal', { at: [h.x, y, h.z], vol: 0.7, pitch: 0.8 });
    }
  }

  update(dt: number): void {
    for (const s of this.spits) {
      const was = s.age; s.age += dt;
      if (s.age > GATHER && was < GATHER + SQUIRT) {
        if (!s.loud) { s.loud = true; s.p.audio.play('splat', { at: [s.at.x, s.at.y, s.at.z], vol: 0.9, pitch: 1.5 }); }
        this.puffs.drops(s.at, s.to, 12, 0.2, s.floor, SLIME);
      }
      if (s.age < s.land) continue;
      s.p.fx.impact(W.COOLER, s.end, s.n); s.p.audio.play('splat', { at: s.end, vol: 0.8 });
      this.puffs.drops(v.set(...s.end), new THREE.Vector3(...s.n).multiplyScalar(1.6), 16, 1.3, s.floor, SLIME);
    }
    if (this.spits.length) this.spits = this.spits.filter((s) => s.age < s.land);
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
