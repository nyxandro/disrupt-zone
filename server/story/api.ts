/**
 * Чем пользуется сценарий уровня и мозги мобов. Сценарий — генератор: один yield равен одному тику (1/60 с),
 * поэтому «подождать» и «пока не сделают» пишутся подряд, как в пьесе. Реализация — server/story/stage.ts.
 */
import type { PickupKind, SpawnPoint } from '../../shared/maps/types';
import type { SpeakerKey } from '../../shared/story/speakers';
import type { MobDef } from '../../shared/story/mobs';
import type { StoryLevel } from '../../shared/story/types';
import type { EntryHow, V3 } from '../../shared/protocol';
import type { Mob, Player } from '../../shared/schema';
import type { MobShot } from '../../shared/sim/projectile';
import type { World } from '../../shared/sim/world';

export type Flow = Generator<void, void, void>;

export interface LevelScript {
  /** Отрезки между контрольными точками. Отряд погиб — текущий отрезок начинается заново с исходным состоянием механизмов. */
  sections: readonly Section[];
  /** Ближе скольких метров к игроку не открывать выходов, когда дальше некуда. По умолчанию 7; меньше — для тесных мест вроде вагонов. */
  near?: number;
  /** Мозги мобов этого уровня по ключу «уровень:имя». На каждого моба создаётся свой, память держит в своих полях. */
  brains: Record<string, () => MobBrain>;
}
export interface Section {
  title: string;
  /** Где отряд появляется: три точки. */
  spawn: readonly SpawnPoint[];
  /** Механизмы, которые к началу отрезка уже переключены (ворота прошлых отрезков и т. п.): id → состояние. */
  on?: Record<string, boolean>;
  /** Где к началу отрезка стоят площадки call: id → номер точки пути. */
  movers?: Record<string, number>;
  run(s: Stage): Flow;
}

/** Место или ящик на карте. box — [minX, minY, minZ, maxX, maxY, maxZ]; иначе круг r вокруг точки. */
export type Zone = { box: readonly [number, number, number, number, number, number] } | { at: V3; r: number };

export interface MobBrain {
  /** Раз в тик, пока моб жив и не завис (STUN). Двигает и бьёт через s. Босс не зависает: его мозг тикает и при бите STUN и сам этот бит снимает. */
  tick(m: MobBody, s: Stage): void;
  /**
   * Моба ранили; part — имя зоны попадания. С dmg = 0 и особым part приходят сигналы (server/story/mobs/signals.ts):
   * '!short' — замкнуло от воды или мочи либо повис на капче (что именно — в weapon), '!shield' — щит сломали, '!taunt' — осмеяли, foe уже переключён.
   * Обычный моб при этом виснет сам, а мозг босса решает, что делать: открыть уязвимое место, сбить приём, разозлиться.
   */
  onHurt?(m: MobBody, s: Stage, hit: { by: Player | null; dmg: number; weapon: number; part?: string }): void;
  /** Здоровье кончилось. Вернуть true — моб не умирает (следующая фаза босса: сам вернёт себе hp). */
  onDeath?(m: MobBody, s: Stage, by: Player | null): boolean | void;
}

/** Моб на сервере. s — то, что видят клиенты: положение, действие, поза p0..p7. */
export interface MobBody {
  readonly s: Mob;
  readonly def: MobDef;
  readonly id: string;
  hp: number;
  vx: number; vy: number; vz: number;
  grounded: boolean;
  /** Тиков с начала текущего действия (s.act). */
  readonly actT: number;
  /** Тиков с появления. */
  readonly age: number;
  /** За кем охотится; движок выбирает сам и переключает на насмешника, мозг может поменять. */
  foe: Player | null;
  readonly alive: boolean;
}

export interface MobRef { readonly m: MobBody; readonly alive: boolean }
/**
 * Сперва видно, откуда он вылезет, и только потом появляется он сам. how: без него — люк «НАЙМ» в полу; door — дверь в ближайшей стене (yaw — куда выходит);
 * drop — тень на полу и падение сверху; летающим всегда кольцо в воздухе; none — сразу, без выхода: осколки погибшего и боссы.
 * Место, которое под носом у игроков или у них за спиной, движок сам заменит соседним.
 */
export interface WaveItem { kind: string; /** Где появляются; несколько точек — по очереди. */ at: V3 | readonly V3[]; n?: number; yaw?: number; how?: EntryHow | 'none'; /** Выскакивать вплотную — так и задумано. */ close?: boolean; /** Тесное место, где семи метров нет: насколько близко можно, м. */ near?: number }
/** left — сколько ещё врагов волны, живых и не вышедших. Осколки вирусов, баги из коня и свита топ-менеджера не в счёт: чтобы дождаться и их, смотрите Stage.mobs. */
export interface Wave { readonly left: number; cleared(): Flow; /** Добить всех и больше не присылать. */ stop(): void }
export interface StrikeOpt {
  shape: 'circle' | 'ring' | 'box' | 'cone'; at: V3; yaw?: number;
  /** Радиус круга, ближний край волны, длина полосы или сектора. */
  r: number;
  /** Дальний край волны (ring). */
  r2?: number;
  /** Ширина полосы, м, или сектора, рад. */
  w?: number;
  /** Секунд предупреждения и, для волны, секунд бега от r до r2. */
  delay: number; life?: number;
  dmg: number;
  /** Толчок от центра и вверх, м/с. */
  push?: number; up?: number;
  /** Вид: stamp, shock, fire, laser, slam, coins, ice, water, code… неизвестный рисуется общим. */
  look: string;
  by?: MobBody;
  /** Зовётся в момент удара. */
  then?(): void;
}
export interface ShotOpt {
  dmg: number; speed?: number; /** Разброс, рад. */ spread?: number; /** Упреждение цели, 0..1. */ lead?: number;
  push?: number; /** Взрыв в точке попадания. */ blast?: number;
  /** Доворот на цель, рад/с. */ home?: number;
  /** Что ещё делает с тем, в кого попал. */ also?: 'slow' | 'blind' | 'tilt' | 'wet';
}

export interface Stage {
  readonly level: StoryLevel;
  readonly world: World;
  readonly tick: number;
  readonly hard: 0 | 1 | 2;
  /** Размер отряда сейчас, 1..3, вместе с ботами. Под него подстраивайте число плит, рычагов и врагов. */
  readonly size: number;
  /** Живые и на ногах. */
  readonly squad: readonly Player[];
  /** Все живые, вместе с лежащими ранеными: кого переносить при смене арены — for (const p of s.everyone) s.place(p, …). */
  readonly everyone: readonly Player[];
  rnd(): number;

  // ── время ──
  wait(seconds: number): Flow;
  /** Ждать условия; seconds — не дольше стольких. */
  until(cond: () => boolean, seconds?: number): Flow;
  /** Вместе до последнего; наперегонки до первого. */
  all(...f: Flow[]): Flow;
  race(...f: Flow[]): Flow;
  /** Запустить рядом: идёт до конца отрезка. Вернёт функцию остановки. */
  go(f: Flow): () => void;

  // ── рассказ ──
  /** Реплика с портретом; не ждёт конца. */
  say(who: SpeakerKey, text: string): void;
  /** Реплика, после которой история идёт дальше. */
  talk(who: SpeakerKey, text: string): Flow;
  announce(text: string, sub?: string, kind?: 'info' | 'warn' | 'win' | 'lose' | 'streak'): void;
  /**
   * Цель на экране; need — счётчик. at — куда поставить метки. Новая цель заменяет старую.
   * foe — вид врага, о котором говорит цель: имён над врагами нет, поэтому над каждым таким встаёт метка «убей». Несколько видов — по порядку: пока живы первые, вторых не метим.
   */
  goal(text: string, o?: { hint?: string; need?: number; have?: number; seconds?: number; at?: V3 | readonly V3[]; icon?: 'goal' | 'use' | 'kill' | 'defend' | 'item'; foe?: string | readonly string[] }): void;
  /** Продвинуть счётчик цели. */
  progress(have: number): void;
  /** Пролёт камеры; мобы и игроки на это время замирают. */
  cinema(o: { from: V3; to: V3; look: V3; seconds: number; title?: string; sub?: string }): Flow;
  mood(m: 'explore' | 'fight' | 'boss' | 'win'): void;
  /** Свободное событие своей клиентской части. */
  cue(what: string, o?: { p?: V3; n?: number; s?: string }): void;

  // ── механизмы ──
  /** Ворота, тросы, катапульты, потоки, ловушки: включить или выключить. */
  set(id: string, on: boolean): void;
  /** Отправить площадку call к точке пути; Flow ждёт прибытия. */
  move(id: string, to: number): Flow;
  /** Где сейчас площадка. */
  moverAt(id: string): V3;
  /**
   * Включить кнопку, рычаг, плиту и ждать, пока дело сделают. Рычаг и плита — до первого касания, поэтому all(use(a), use(b)) не требует держать оба сразу.
   * Для «вместе»: arm(a, true); arm(b, true); yield* until(() => used(a) && used(b)); потом arm(…, false).
   */
  use(id: string): Flow;
  /** Включить или выключить точку без ожидания; состояние — used(). */
  arm(id: string, on: boolean): void;
  /** Держат ли сейчас рычаг, стоят ли на плите, нажата ли кнопка, вставлен ли груз. */
  used(id: string): boolean;
  /** Сделать точку снова ненажатой. */
  reset(id: string): void;

  // ── люди ──
  /** Дождаться отряда в зоне: all — всех, кто на ногах (отставших через 12 с подтягивает), any — любого. */
  reach(z: Zone, who?: 'all' | 'any'): Flow;
  inside(z: Zone): Player[];
  /** Ранить с поправкой на сложность. by — кто бил: тогда считаются его ярость и пощада против толпы, а в ленту идёт его реплика; line — своя вместо неё. */
  hurt(p: Player, dmg: number, o?: { from?: V3; push?: number; up?: number; line?: string; by?: MobBody }): void;
  /** Подбросить или толкнуть, м/с. */
  shove(p: Player, v: V3): void;
  /** Перенести игрока, хоть бы и лежачего раненого. Сорвётся — вернётся тоже сюда, а не туда, где стоял до переноса. */
  place(p: Player, at: V3, yaw?: number): void;
  /** Джетпак всему отряду или снять. */
  jetpacks(on: boolean): void;
  drop(kind: PickupKind, at: V3): void;

  // ── враги ──
  /** Порядок выхода и how — как у волны; из нескольких точек выберет подходящую. */
  spawn(kind: string, at: V3 | readonly V3[], o?: { yaw?: number; how?: EntryHow | 'none'; hp?: number; foe?: Player }): MobRef;
  /** Вернуть в бой того, до кого не добраться: исчезнет, где стоит, и выйдет из люка в одном из этих мест. Боссов и ещё не вылезших не трогает. */
  bring(m: MobBody, at: V3 | readonly V3[]): void;
  /** Закрыть выход, пока оттуда никто не вылез: моба не станет, наград и гибели не будет. Уже вылезшего не трогает. */
  recall(m: MobBody): void;
  /** Волна: число врагов растёт с размером отряда, выпускаются порциями, одновременно не больше max. */
  wave(items: readonly WaveItem[], o?: { max?: number; every?: number; exact?: boolean }): Wave;
  /** Полоса жизни босса на весь экран; Flow ждёт его смерти. */
  boss(ref: MobRef): Flow;
  /** Все живые, вместе с теми, кто ещё сидит в люке (бит INSIDE): их не видно, и бить их нельзя. */
  readonly mobs: readonly MobBody[];
  /** Убрать всех мобов без наград. */
  clearMobs(): void;

  // ── тело моба ──
  /** Сменить действие (номера — в описании моба): клиент начинает анимацию с этого тика. */
  act(m: MobBody, act: number): void;
  flag(m: MobBody, bit: number, on: boolean): void;
  /** Разовое действие для его модели и необязательная реплика. */
  emote(m: MobBody, what: string, o?: { p?: V3; line?: string }): void;
  /** Идти к точке по дорогам карты; true — пришёл. */
  walk(m: MobBody, to: V3, speed?: number): boolean;
  /** Лететь или двигаться напрямую; true — на месте. */
  glide(m: MobBody, to: V3, speed: number): boolean;
  face(m: MobBody, x: number, z: number, radPerSec: number): void;
  sees(m: MobBody, p: Player): boolean;
  nearest(x: number, y: number, z: number): Player | null;

  // ── удары ──
  /** Удар вблизи перед мобом: все в секторе arc радиан на дистанции reach. Вернёт, скольких задел. */
  swipe(m: MobBody, o: { reach: number; arc?: number; dmg: number; push?: number; up?: number }): number;
  shoot(m: MobBody | null, kind: MobShot, from: V3, at: V3 | Player, o: ShotOpt): void;
  strike(o: StrikeOpt): { readonly over: boolean; cancel(): void };
  /** Луч на один тик: звать каждый тик, пока горит. dps — урон в секунду; warn — только показать, не ранит. */
  beam(id: string, from: V3, to: V3, o: { r: number; dps: number; look: string; warn?: boolean }): void;

  // ── боты-напарники ──
  /**
   * Подсказать ботам, куда идти и что делать прямо сейчас. use(), reach() и boss() подсказывают сами.
   * ride — только трос, pad — катапульта; площадку call описывают в level.links, иначе боты о ней не узнают. Живёт до guide(null) или конца use/reach.
   */
  guide(o: { go?: V3; use?: string; ride?: string; pad?: string } | null): void;
}
