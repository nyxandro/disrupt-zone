/** Порты нарочно нестандартные, чтобы не мешать другим локальным проектам. */
export const CLIENT_PORT = 17843;
export const SERVER_PORT = 17844;

export const TICK_RATE = 60;
export const TICK_MS = 1000 / TICK_RATE;
/** Насколько в прошлом рисуем чужих игроков: три серверных обновления. */
export const INTERP_DELAY_MS = 50;
export const MAX_REWIND_MS = 400;

export const ROOM_NAME = 'arena';
export const LOBBY_NAME = 'lobby';
export const TEAM_SIZE = 5;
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

/** Моча: шкала 0..100. */
export const PEE = {
  max: 100,
  drainPerSec: 24,
  refillPerSec: 5,
  minToStart: 12,
  range: 5.5,
  damagePerSec: 9,
  slowTicks: sec(1.6),
} as const;

export const MUG_CD = sec(5);
export const CAPTCHA_CD = sec(14);
export const CAPTCHA_BLIND = sec(4.5);
export const TILT_TICKS = sec(4);
