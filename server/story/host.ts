/** Внутренние договорённости серверной части прохождения: комната ↔ сцена ↔ мобы ↔ напарники. */
import type { EntryHow, V3 } from '../../shared/protocol';
import type { Player } from '../../shared/schema';
import type { Cmd } from '../../shared/sim/step';
import type { StoryLevel } from '../../shared/story/types';
import type { Nav } from '../bots/nav';
import type { Combat } from '../room/combat';
import type { CombatHost, MobTargets } from '../room/host';
import type { MobBody, MobBrain, MobRef, ShotOpt, Stage, StrikeOpt } from './api';
import type { MobShot } from '../../shared/sim/projectile';
import type { Exits } from './entry';

/** Что комната даёт сцене, мобам и напарникам. */
export interface StoryHost extends CombatHost {
  readonly level: StoryLevel;
  readonly combat: Combat;
  /** Карта путей уровня: ворота считаются открытыми, площадок нет. */
  readonly nav: Nav;
  readonly hard: 0 | 1 | 2;
  readonly size: number;
  /** Живые и на ногах, вместе с ботами. */
  readonly squad: readonly Player[];
  rnd(): number;
  /** Идёт ли пролёт камеры: мобы и люди замерли. */
  readonly paused: boolean;
  /** Реплика напарника в чат; комната сама следит, чтобы боты не болтали без умолку. */
  botSays(p: Player, text: string): void;
}

/** Мобы, их снаряды и удары по площади. Реализация — server/story/mobsys.ts, класс MobSystem. */
export interface Mobs extends MobTargets {
  /** Кого видно: без тех, кто ещё сидит в люке. Так на мобов смотрят оружие, снаряды и напарники. */
  readonly list: readonly MobBody[];
  /** Все живые, вместе с ещё не вылезшими: по ним сценарий судит, кончился ли бой. */
  readonly all: readonly MobBody[];
  readonly exits: Exits;
  /** Ведёт мозги, движение, снаряды, удары и лучи. Раз в тик после игроков. */
  tick(stage: Stage): void;
  /** warn — место уже выбрано через exits, столько тиков открывать выход; без него из точек выбирает сам. */
  spawn(kind: string, at: V3 | readonly V3[], o: { yaw?: number; how?: EntryHow | 'none'; hp?: number; foe?: Player; warn?: number; close?: boolean }): MobRef;
  bring(m: MobBody, at: V3 | readonly V3[]): void;
  /** Убрать без следа: выход закрылся, никто не вышел. */
  recall(m: MobBody): void;
  /** Убрать всех мобов, снаряды и удары без наград. */
  clear(): void;
  get(id: string): MobBody | undefined;
  act(m: MobBody, act: number): void;
  walk(m: MobBody, to: V3, speed?: number): boolean;
  glide(m: MobBody, to: V3, speed: number): boolean;
  face(m: MobBody, x: number, z: number, rate: number): void;
  sees(m: MobBody, p: Player): boolean;
  swipe(m: MobBody, o: { reach: number; arc?: number; dmg: number; push?: number; up?: number }): number;
  shoot(m: MobBody | null, kind: MobShot, from: V3, at: V3 | Player, o: ShotOpt): void;
  strike(o: StrikeOpt): { readonly over: boolean; cancel(): void };
  beam(id: string, from: V3, to: V3, o: { r: number; dps: number; look: string; warn?: boolean }): void;
}
export type BrainOf = (kind: string) => MobBrain;

/** Что напарникам сейчас делать: ставит сцена. */
export interface Orders { go?: V3; use?: string; ride?: string; pad?: string }

/** Бот-напарник: думает как игрок и присылает те же нажатия. Реализация — server/story/buddy.ts, класс Buddies. */
export interface BuddyMind {
  /** Команда бота на этот тик. */
  think(p: Player): Cmd;
  orders(o: Orders | null): void;
  forget(id: string): void;
  /** Сколько раз пришлось подтянуть застрявшего бота к отряду: для проверки проходимости. */
  readonly rescues: number;
}
