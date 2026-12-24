import type { ProjectileKind } from './sim/projectile';
import type { PickupKind } from './maps/types';

export type V3 = [number, number, number];

/** Во что попал выстрел: точка, нормаль и что это было. */
export interface ShotHit { p: V3; n: V3; what: 'world' | 'player' | 'glass' | 'none'; id?: string; head?: boolean }

/** Разовые события боя. Сервер копит их за тик и шлёт одной пачкой. */
export type FxEvent =
  | { k: 'shot'; id: string; w: number; hits: ShotHit[] }
  | { k: 'swing'; id: string; w: number; heavy: boolean }
  | { k: 'melee'; id: string; w: number; heavy: boolean; hit: ShotHit }
  | { k: 'throw'; id: string; what: 'mug' | 'captcha' }
  | { k: 'proj'; id: number; kind: ProjectileKind; owner: string; p: V3; v: V3 }
  | { k: 'projEnd'; id: number; kind: ProjectileKind; p: V3; n: V3; target?: string }
  | { k: 'glass'; i: number; p: V3; d: V3 }
  | { k: 'hurt'; id: string; by: string; dmg: number; head: boolean; w: number; p: V3 }
  | { k: 'kill'; id: string; by: string; w: number; head: boolean; assist?: string; streak: number; impulse: V3; line: string }
  | { k: 'spawn'; id: string; p: V3; yaw: number }
  | { k: 'soaked'; id: string; by: string }
  | { k: 'washed'; id: string }
  | { k: 'tilt'; id: string; by: string; taunt: number }
  | { k: 'blind'; id: string; by: string; seconds: number }
  /** Поглумились над свежим трупом. */
  | { k: 'desecrate'; id: string; by: string; how: 'pee' | 'taunt' }
  /** Поскользнулся на луже. */
  | { k: 'slip'; id: string }
  | { k: 'jump'; id: string }
  | { k: 'land'; id: string; speed: number }
  | { k: 'reload'; id: string; w: number }
  | { k: 'taunt'; id: string; taunt: number; line: string }
  | { k: 'pickup'; id: string; i: number; kind: PickupKind }
  | { k: 'pickupUp'; i: number }
  | { k: 'glassReset' };

export interface ChatMsg { id: string; name: string; team: number; text: string; system?: boolean; dead?: boolean }
export interface Award { icon: string; title: string; name: string; hero: number; team: number; text: string }

/** Сервер → клиент. */
export interface ServerMessages {
  fx: FxEvent[];
  chat: ChatMsg;
  /** Крупная надпись по центру. */
  announce: { text: string; sub?: string; kind: 'info' | 'streak' | 'win' | 'lose' | 'warn' };
  awards: Award[];
}

/** Клиент → сервер. */
export interface ClientMessages {
  chat: string;
  team: 0 | 1;
  hero: number;
  /** Только владелец комнаты. */
  bots: { on: boolean; level: number };
  start: null;
  /** Измеренная клиентом задержка, мс: для таблицы счёта. */
  ping: number;
}

export interface JoinOptions {
  name: string;
  hero: number;
  /** Для создания комнаты. */
  title?: string;
  map?: string;
  mode?: string;
  bots?: boolean;
  botLevel?: number;
}

export interface RoomMeta {
  title: string;
  map: string;
  mode: string;
  phase: string;
  teamA: number;
  teamB: number;
  bots: number;
  score: string;
}
