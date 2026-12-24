import { schema, t, type SchemaType } from '@colyseus/schema';
import { PEE } from './config';
import { WEAPONS } from './weapons';
import { FULL_SPARE, type SimPlayer } from './sim/step';

/** Ввод за один тик. Только плоские поля: так требует предсказание Colyseus. */
export const CmdSchema = schema({
  buttons: t.uint16(),
  yaw: t.angle(),
  pitch: t.quantized({ min: -1.55, max: 1.55 }),
  slot: t.uint8(),
  taunt: t.uint8(),
}, 'Cmd');
export type CmdSchema = SchemaType<typeof CmdSchema>;

export const Player = schema({
  // кто это
  id: t.string(),
  name: t.string(),
  hero: t.uint8(),
  team: t.uint8(),
  bot: t.boolean().default(false),
  ping: t.uint16().default(0),

  // предсказываемая часть (см. SimPlayer)
  x: t.float32().default(0), y: t.float32().default(0), z: t.float32().default(0),
  vx: t.float32().default(0), vy: t.float32().default(0), vz: t.float32().default(0),
  grounded: t.boolean().default(false), crouch: t.boolean().default(false),
  alive: t.boolean().default(false), frozen: t.boolean().default(false),
  weapon: t.uint8().default(0),
  ammo0: t.uint8().default(WEAPONS[0].mag), ammo1: t.uint8().default(WEAPONS[1].mag), ammo2: t.uint8().default(WEAPONS[2].mag),
  ammo3: t.uint8().default(WEAPONS[3].mag), ammo4: t.uint8().default(WEAPONS[4].mag),
  spare: t.uint32().default(FULL_SPARE),
  cdT: t.uint16().default(0), reloadT: t.uint16().default(0), drawT: t.uint8().default(0),
  swingT: t.uint8().default(0), heavy: t.boolean().default(false),
  mugT: t.uint16().default(0), capT: t.uint16().default(0),
  bladder: t.float32().default(PEE.max), peeing: t.boolean().default(false), firing: t.boolean().default(false), zoom: t.boolean().default(false),
  taunt: t.uint8().default(0), tauntT: t.uint16().default(0),
  slowT: t.uint16().default(0), wetT: t.uint16().default(0), boostT: t.uint16().default(0), tiltT: t.uint16().default(0),
  shots: t.uint16().default(0), bloom: t.float32().default(0), btn: t.uint16().default(0),
  quick: t.boolean().default(false), gunW: t.uint8().default(0), gunCd: t.uint16().default(0),

  // взгляд, который видят остальные
  yaw: t.angle().default(0),
  pitch: t.quantized({ min: -1.55, max: 1.55 }).default(0),

  // состояние
  hp: t.uint8().default(100),
  /** Насколько облит мочой и водой, 0..100. */
  pee: t.uint8().default(0),
  wet: t.uint8().default(0),
  /** Тиков до конца капчи на экране. */
  blindT: t.uint16().default(0),
  /** Время возрождения по часам комнаты, мс. */
  respawnAt: t.float64().default(0),
  /** Неуязвим сразу после возрождения. */
  shieldT: t.uint8().default(0),

  // счёт
  kills: t.uint16().default(0), deaths: t.uint16().default(0), assists: t.uint16().default(0),
  streak: t.uint8().default(0),
  /** Скольких облил и скольких осмеял. */
  peed: t.uint16().default(0), mocked: t.uint16().default(0),
  damage: t.uint32().default(0),
}, 'Player');
export type Player = SchemaType<typeof Player>;

export const Pickup = schema({
  kind: t.string(),
  x: t.float32(), y: t.float32(), z: t.float32(),
  active: t.boolean().default(true),
}, 'Pickup');
export type Pickup = SchemaType<typeof Pickup>;

/** waiting — ждём людей; countdown — отсчёт; playing — бой; ended — итоги. */
export type Phase = 'waiting' | 'countdown' | 'playing' | 'ended';

export const ArenaState = schema({
  title: t.string(),
  map: t.string(),
  mode: t.string(),
  phase: t.string().default('waiting'),
  /** Конец текущей фазы по часам комнаты, мс; 0 — без срока. */
  phaseEndsAt: t.float64().default(0),
  scoreA: t.uint16().default(0),
  scoreB: t.uint16().default(0),
  scoreLimit: t.uint16().default(50),
  /** 0, 1 или 2 (ничья) после боя. */
  winner: t.uint8().default(2),
  hostId: t.string().default(''),
  bots: t.boolean().default(false),
  botLevel: t.uint8().default(1),
  players: t.map(Player),
  pickups: t.array(Pickup),
  /** Номера разбитых стёкол. */
  broken: t.map('boolean'),
}, 'ArenaState');
export type ArenaState = SchemaType<typeof ArenaState>;

/** Проверка на этапе компиляции: схема содержит все предсказываемые поля. */
type _Check = Player extends SimPlayer ? true : never;
export const _simFieldsPresent: _Check = true;
