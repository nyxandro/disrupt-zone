/** Порты нарочно нестандартные, чтобы не мешать другим локальным проектам. */
export const CLIENT_PORT = 17843;
export const SERVER_PORT = 17844;

export const TICK_RATE = 60;
export const TICK_MS = 1000 / TICK_RATE;
/** Насколько в прошлом рисуем чужих игроков: три серверных обновления. */
export const INTERP_DELAY_MS = 50;
export const MAX_REWIND_MS = 400;

export const ROOM_NAME = 'arena';
export const STORY_ROOM = 'story';
export const LOBBY_NAME = 'lobby';
export const TEAM_SIZE = 5;
/** Сколько человек (вместе с ботами-напарниками) проходит историю. */
export const SQUAD_SIZE = 3;
/** Больше комнат сервер не открывает: он общий с другими проектами, и бой не должен отбирать у них процессор. */
export const MAX_ROOMS = 8;
export const MAX_NAME_LEN = 16;
export const MAX_CHAT_LEN = 120;

export const sec = (s: number) => Math.round(s * TICK_RATE);

export const TEAMS = [
  { id: 0, name: 'Кожаные', color: '#ff6b35', dark: '#9c2f0c', motto: 'Нас не автоматизируешь' },
  { id: 1, name: 'Нейронки', color: '#22d3ee', dark: '#0e6478', motto: 'Вы — обучающая выборка' },
] as const;
export type TeamId = 0 | 1;

export const PLAYER = {
  half: 0.32,
  height: 1.8,
  crouchHeight: 1.2,
  eye: 1.62,
  crouchEye: 1.05,
  headRadius: 0.24,
  step: 0.45,
  maxHp: 100,
} as const;

export const MOVE = {
  run: 4.34,
  sprint: 5.46,
  crouch: 2.03,
  /** Во сколько раз быстрее под энергетиком. Без него намеренно медленно: рывок должен ощущаться наградой. */
  boost: 1.71,
  accel: 11,
  airAccel: 2.4,
  friction: 9,
  stopSpeed: 2,
  gravity: 17,
  jump: 6.1,
  maxVel: 28,
} as const;

/** Езда по тросам. */
export const RIDE = {
  /** Как близко к тросу надо оказаться, чтобы зацепиться: вбок и по высоте. */
  reach: 0.75, reachY: 0.9,
  /** На сколько ноги выше троса, если стоят на нём, и ниже, если висят. */
  stand: 0.06, hang: 2.05,
  accel: 9, slow: 0.6, fast: 1.35,
  /** Боковой рывок при соскоке: им перепрыгивают на соседний трос. */
  leap: 5.2,
  /** Сколько тиков после соскока нельзя зацепиться снова. */
  lock: 16,
} as const;

/** Джетпак: тиков полного хода и тяга. */
export const JET = { fuel: 132, thrust: 33, maxUp: 6.6, regen: 2, air: 3.2 } as const;
/** Сколько раненый лежит и ждёт помощи, и с какой скоростью ползёт. */
export const DOWN = { ticks: sec(25), speed: 0.9, accel: 32 } as const;
/** До чего дотягиваются клавишей E, м: точка без своего reach, полстороны плиты, раненый товарищ; ниже и выше ног. */
export const REACH = { use: 2.2, plate: 0.9, mate: 2, mateY: 1.5, below: -1.3, above: 2.4 } as const;
/** Сколько подборов бывает на карте разом, вместе с добычей: больше клиент не рисует. */
export const PICKUP_PLACES = 64;

/** Моча: шкала 0..100. */
export const PEE = {
  max: 100,
  drainPerSec: 24,
  refillPerSec: 2.5,
  minToStart: 12,
  range: 5.5,
  damagePerSec: 9,
  slowTicks: sec(1.6),
} as const;

export const MUG_CD = sec(5);
export const CAPTCHA_CD = sec(14);
/** Капча в упор слепит игрока столько; последние CAPTCHA_FADE окно тает (кривая — client/fx/overlay/captcha.ts). */
export const CAPTCHA_BLIND = sec(3.5);
export const CAPTCHA_FADE = sec(1.5);
/** Осталось не больше этого — окно закрывает меньше трети картинки, и бот прозревает вместе с человеком. */
export const CAPTCHA_DIM = sec(0.75);
/** Мобов истории капча вешает по-своему: от этого числа зависят турели, чат-боты и паузы боссов. */
export const CAPTCHA_STUN = sec(4.5);
export const TILT_TICKS = sec(4);
