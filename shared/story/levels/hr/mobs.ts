/** Мобы этажей HR: Генеральная Эйчарица и прыгающий штамп. Зоны попадания считаются по той же позе, что рисует клиент. */
import { MOB, type HitPart, type MobDef } from '../../mobs';

/** Действия босса (поле act). */
export const BOSS = {
  IDLE: 0,
  /** Шлёпает печатью по столу, а такая же падает на голову. */
  STAMP: 1,
  /** Метёт рукой по полу перед столом. */
  SWEEP: 2,
  /** Веер папок. */
  FOLDERS: 3,
  /** Удар каблуком: волна по полу. */
  HEEL: 4,
  /** Зовёт на собеседование. */
  SUMMON: 5,
  /** Телефон звонит: озирается, улыбка дрожит. */
  RING: 6,
  /** Говорит по телефону: открыта. */
  PHONE: 7,
  /** Швыряет трубку. */
  ANGRY: 8,
  /** Встаёт из-за стола. */
  STAND: 9,
  /** Переворачивает стол. */
  FLIP: 10,
  /** Буря отказов: печати по очереди через весь зал. */
  STORM: 11,
  /** Идёт речь или пролёт камеры. */
  TALK: 12,
  /** Осмеяли: на миг слетела улыбка. */
  OFFENDED: 13,
} as const;

/** Во сколько раз она больше человека: 25 метров с причёской, под самый потолок кабинета. */
export const BOSS_K = 12;
/** Поза p0..p7 записана для роста вшестеро больше человека; столько метров мира в одном метре позы. */
export const BOSS_U = 6, BOSS_Z = BOSS_K / BOSS_U;
/** Рост суставов на модели обычного размера, м; с ними же лепится тело (client/story/levels/hr/boss). */
export const BOSS_FRAME = { hips: 0.93, spine: 1.03, chest: 1.19, neck: 1.42, head: 1.475, shoulderX: 0.232, shoulderY: 1.345, elbowY: 0.965, handY: 0.6, hipX: 0.085, hipY: 0.89, kneeY: 0.5, footY: 0.135 } as const;
/** Где плечо и голова над тазом вдоль наклонённой спины, м. */
const NECK = (BOSS_FRAME.neck - BOSS_FRAME.hips) * BOSS_U, HIPS = BOSS_FRAME.hips * BOSS_U;

/**
 * Поза: p0 — насколько опущен таз (сидит около −1.75), p1 — наклон вперёд, рад, p2 — сдвиг вбок, м,
 * p3, p4, p5 — правая кисть с печатью (x, y, z в системе босса), p6, p7 — левая ладонь (x, z). Всё — в метрах позы (BOSS_U).
 * В третьей фазе (бит RAGE) улыбка треснула: щита больше нет, но между звонками пули берут вполсилы.
 */
export const HR_MOBS: readonly MobDef[] = [
  {
    key: 'hr:boss', name: 'Генеральная Эйчарица', title: 'Улыбается, пока увольняет', boss: true,
    hp: 4400, half: 3, height: 25, move: 'script', speed: 3, traits: ['shy'], loot: 0, top: 26,
    parts: (m, out: HitPart[]) => {
      const from = out.length;
      const c = Math.cos(m.p1), s = Math.sin(m.p1), hy = HIPS + m.p0, at = (up: number): readonly [number, number, number] => [m.p2 * (0.4 + (0.6 * up) / NECK), hy + up * c, -up * s];
      const [bx, by, bz] = at(0.6), [cx, cy, cz] = at(1.95), [nx, ny, nz] = at(NECK), open = (m.flags & MOB.OPEN) !== 0, shield = (m.flags & MOB.SHIELD) !== 0, k = m.flags & MOB.RAGE && !open ? 0.5 : 1, hx = nx, head = ny + 1.35, hz = nz - 0.3;
      out.push({ x: bx, y: by, z: bz, r: 1.1, mult: 0.8 * k, shield }, { x: cx, y: cy, z: cz, r: 1.35, mult: 0.9 * k, shield }, { x: hx, y: head, z: hz, r: 1.45, mult: 1.35 * k, crit: true, shield, name: 'head' });
      // Причёска держит пули сама: удар в неё — пустая трата.
      out.push({ x: hx, y: head + 2, z: hz + 0.3, r: 1.15, mult: 0.35 * k, shield, name: 'hair' });
      if (open) out.push({ x: hx - 1.55, y: head - 0.1, z: hz - 0.35, r: 0.95, mult: 1.8, crit: true, name: 'phone' });
      if (m.p0 > -1.4) out.push({ x: 0, y: hy / 2, z: 0.1, hx: 1.15, hy: hy / 2, hz: 0.75, mult: 0.6 * k, shield });
      out.push({ x: m.p3, y: m.p4, z: m.p5, r: 1, mult: 0.5 * k, shield, name: 'hand' });
      for (let i = from; i < out.length; i++) { const h = out[i]!; h.x *= BOSS_Z; h.y *= BOSS_Z; h.z *= BOSS_Z; if (h.r !== undefined) h.r *= BOSS_Z; else { h.hx! *= BOSS_Z; h.hy! *= BOSS_Z; h.hz! *= BOSS_Z; } }
    },
    lines: { attack: ['Вы нам не подходите!', 'Отказ!', 'Мы вам перезвоним!', 'Это был последний этап!'] },
  },
  {
    // Скачет по-лягушачьи и шлёпается печатью вниз: круг на полу показывает куда.
    key: 'hr:stamper', name: 'Штамп-попрыгун', hp: 75, half: 0.45, height: 1.55, move: 'walk', speed: 3.2, loot: 0.18, top: 1.95,
    parts: (_m, out) => { out.push({ x: 0, y: 0.32, z: 0, hx: 0.5, hy: 0.32, hz: 0.4, mult: 0.8 }, { x: 0, y: 1.15, z: 0, r: 0.36, mult: 1.7, crit: true }); },
    lines: { spawn: ['Шлёп!', 'Отказано!'], attack: ['Печать стоит!', 'Не согласовано!'], death: ['Чернила… кончились…'] },
  },
];
