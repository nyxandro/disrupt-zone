import type { ProjectileKind } from './sim/projectile';
import type { PropStage } from './breakables';
import type { PickupKind } from './maps/types';

export type V3 = [number, number, number];

/** Во что попал выстрел: точка, нормаль и что это было. */
export interface ShotHit { p: V3; n: V3; what: 'world' | 'player' | 'mob' | 'glass' | 'none'; id?: string; head?: boolean }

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
  | { k: 'glassReset' }
  /** Предмет обстановки перешёл на этап (shared/breakables.ts): 4 — разлетелся, 0 — вернулся на место. p — куда попали, d — куда летит. */
  | { k: 'prop'; i: number; stage: PropStage; p: V3; d: V3 }
  | StoryEvent;

/** Откуда выходит враг истории: люк в полу, дверь в стене, падение с потолка, кольцо в воздухе. */
export type EntryHow = 'hatch' | 'door' | 'drop' | 'ring';
/** Кто говорит в прохождении: ключ портрета и голоса (shared/story/speakers.ts). */
export type SpeakerId = string;

/** События прохождения. */
export type StoryEvent =
  /** Мобу больно. crit — попали в уязвимое место, shield — пришлось в щит. */
  | { k: 'mobHurt'; id: string; by: string; dmg: number; crit: boolean; shield?: boolean; w: number; p: V3 }
  | { k: 'mobDie'; id: string; by: string; kind: string; w: number; p: V3; impulse: V3; line: string }
  /**
   * Открывается выход, откуда через ticks тиков вылезет моб id (тогда придёт mobSpawn). p — место на полу, у двери — порог у самой стены, у кольца — его середина;
   * yaw — куда смотрит выход; r — радиус люка, тени и кольца, полуширина двери; roof — высота потолка, из которого падают, null — с неба.
   */
  | { k: 'entry'; id: string; how: EntryHow; p: V3; yaw: number; r: number; ticks: number; roof: number | null }
  /** Моб вылез. none — без выхода: осколок погибшего или босс, которого показывает сценарий. */
  | { k: 'mobSpawn'; id: string; how: EntryHow | 'none' }
  /** Моб что-то сделал: удар, крик, рывок. what понимает его модель. */
  | { k: 'mobDo'; id: string; what: string; p?: V3; line?: string }
  /**
   * Удар по площади: delay тиков показываем, куда прилетит, потом бьёт.
   * circle — круг r; ring — волна от r до r2 по полу за life тиков, через неё перепрыгивают;
   * box — полоса шириной w и длиной r вдоль yaw от точки p; cone — сектор радиуса r и шириной w радиан.
   */
  | { k: 'strike'; id: number; shape: 'circle' | 'ring' | 'box' | 'cone'; p: V3; yaw: number; r: number; r2: number; w: number; delay: number; life: number; look: string }
  | { k: 'strikeEnd'; id: number }
  /** Луч: из точки в точку, живёт life тиков; ведёт его сервер новыми событиями с тем же id. */
  | { k: 'beam'; id: string; from: V3; to: V3; r: number; life: number; warn: boolean; look: string }
  | { k: 'down'; id: string; by: string; line: string }
  | { k: 'revived'; id: string; by: string }
  /** Нажал, довёл до конца или сорвалось. */
  | { k: 'use'; id: string; who: string; what: 'press' | 'done' | 'fail' }
  | { k: 'switch'; id: string; on: boolean }
  /** Реплика рассказчика. */
  | { k: 'say'; who: SpeakerId; text: string; seconds: number }
  /** Камера улетает показать важное: from → to, смотрит в look. title — крупная подпись. */
  | { k: 'cinema'; from: V3; to: V3; look: V3; seconds: number; title?: string; sub?: string }
  /** Отряд погиб, вернулись к контрольной точке. */
  | { k: 'retry' }
  | { k: 'checkpoint'; title: string }
  /** Свободное событие уровня: понимает его клиентская часть (client/story/levels). */
  | { k: 'level'; what: string; p?: V3; n?: number; s?: string }
  /** Какая музыка сейчас. */
  | { k: 'mood'; mood: 'explore' | 'fight' | 'boss' | 'win' };

export interface ChatMsg { id: string; name: string; team: number; text: string; system?: boolean; dead?: boolean }
export interface Award { icon: string; title: string; name: string; hero: number; team: number; text: string }

/** Сервер → клиент. */
export interface ServerMessages {
  fx: FxEvent[];
  chat: ChatMsg;
  /** Крупная надпись по центру. */
  announce: { text: string; sub?: string; kind: 'info' | 'streak' | 'win' | 'lose' | 'warn' };
  awards: Award[];
  /** Прохождение: уровень закончен. */
  finish: StoryResult;
  /** Отряд едет на следующий уровень: заходи в эту комнату. */
  travel: { roomId: string };
}

export interface StoryResult {
  level: string; next: string | null; seconds: number; wipes: number; hard: number;
  /** 1..3: сколько «премий» заработал отряд. */
  stars: number;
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
  /** Включена ли у игрока голосовая связь: выключенному чужую речь не шлём. Сам голос ходит байтами (shared/voice.ts). */
  hear: boolean;
}

export interface JoinOptions {
  name: string;
  hero: number;
  /** Из какой сборки страница (shared/build.ts); прикладывает Session. */
  build?: string | null;
  /** Для создания комнаты. */
  title?: string;
  map?: string;
  mode?: string;
  bots?: boolean;
  botLevel?: number;
  /** Прохождение: уровень и сложность 0..2. */
  level?: string;
  hard?: number;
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
  /** Есть только у комнат прохождения. */
  story?: { level: string; section: number; sections: number; hard: number };
}
