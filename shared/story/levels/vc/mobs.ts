/** Обитатели казино-банка: венчурная акула, однорукий бандит и Бык-Пузырь. Зоны попадания считаются по той же позе, что рисует клиент. */
import { ACT } from '../../common';
import { humanoid, MOB, type HitPart, type MobDef } from '../../mobs';

/** Что выпало на барабанах бандита (поле p0). */
export const REEL = { SPIN: 0, COINS: 1, BOMB: 2, CHERRY: 3, POOP: 4 } as const;

/** Действия Быка (поле act). */
export const BULL = {
  IDLE: 0,
  /** Роет копытом: полоса на полу уже показывает куда. */
  AIM: 1, CHARGE: 2,
  /** Впечатался в колонну: звёзды из глаз. */
  CRASH: 3,
  /** Жрёт монеты. */
  EAT: 4,
  /** Надувается от хайпа. */
  SWELL: 5,
  /** Летает пузырём. */
  FLOAT: 6,
  /** Рушится сверху. */
  SLAM: 7,
  /** Плюётся монетами. */
  SPIT: 8,
  /** Проткнули: мечется по залу, как шарик. */
  POP: 9,
  /** Лежит сдутый, калькулятор наружу. */
  DOWN: 10,
  RISE: 11,
  /** Удар копытами: волна. */
  STOMP: 12,
  /** Метёт рогами перед собой. */
  HORN: 13,
  ROAR: 14, TALK: 15,
  /** Последнее надувание. */
  BURST: 16,
} as const;

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Во сколько раз туша больше чертежа: модель и зоны попаданий растягиваются одинаково, мозг меряет этим же полосы и расстояния. */
export const BULL_SIZE = 1.45;
export interface BullShape { /** Полуоси туловища. */ rx: number; ry: number; rz: number; /** Высота середины туловища, головы и её вылет вперёд. */ y: number; headY: number; headZ: number; heartY: number; heartZ: number }
/** Размеры туши по чертежу, без BULL_SIZE: k — надутость 0..1.3, flat — насколько сдулся в блин 0..1. Одинаковы для попаданий и для модели. */
export function bullShape(k: number, flat: number, out: BullShape): BullShape {
  out.rx = mix(2.05, 4.5, k) * mix(1, 1.45, flat); out.ry = mix(2.2, 4.4, k) * mix(1, 0.42, flat); out.rz = mix(3.2, 4.9, k) * mix(1, 1.12, flat);
  out.y = mix(mix(5.1, 5.7, k), 1.05, flat);
  out.headY = mix(out.y + mix(1.5, 1.9, k), 1.2, flat); out.headZ = -(out.rz * 0.84 + 1.5);
  out.heartY = out.y + out.ry + 1.2; out.heartZ = -0.5;
  return out;
}
const S: BullShape = { rx: 0, ry: 0, rz: 0, y: 0, headY: 0, headZ: 0, heartY: 0, heartZ: 0 };

/** Насколько акула ушла под пол: p0 — 0 стоит, 1 торчит один плавник. */
export const VC_MOBS: readonly MobDef[] = [
  {
    // Ныряет в мрамор, как в воду, кружит плавником и выпрыгивает под ногами. На суше швыряется визитками.
    key: 'vc:shark', name: 'Венчурная акула', hp: 120, half: 0.42, height: 1.9, move: 'walk', speed: 3.1, traits: ['shy'], loot: 0.32, top: 2.35,
    parts: (m, out) => {
      if (m.p0 > 0.6) { out.push({ x: 0, y: 0.34, z: 0.05, hx: 0.12, hy: 0.36, hz: 0.42, mult: 0.8, crit: true, name: 'fin' }); return; }
      const d = m.p0 * 1.9, from = out.length;
      humanoid(1.9, 0.42)(m, out);
      for (let i = from; i < out.length; i++) out[i].y -= d;
    },
    lines: { spawn: ['Чую запах посевного раунда!', 'Где ваш cap table?', 'Доля! Мне нужна доля!'], attack: ['Пятьдесят один процент!', 'Вы размыты!', 'Условия сделки изменились!'], death: ['Я выхожу… из проекта…', 'Списать… как убыток…'] },
  },
  {
    // Дёргает себя за рычаг и делает то, что выпало: монеты, бомбы, вишенка-лечилка или полный провал.
    key: 'vc:bandit', name: 'Однорукий бандит', hp: 210, half: 0.5, height: 2, move: 'walk', speed: 2.3, traits: ['electric', 'ai'], loot: 0.55, top: 2.4,
    parts: (m, out) => { out.push({ x: 0, y: 0.95, z: 0, hx: 0.46, hy: 0.82, hz: 0.36, mult: 1 }, { x: 0, y: 1.3, z: -0.38, hx: 0.34, hy: 0.2, hz: 0.08, mult: m.act === ACT.WINDUP ? 2.2 : 1.6, crit: true, name: 'reels' }); },
    lines: { spawn: ['Ещё один раунд!', 'Стартап-джекпот!'], attack: ['Крутим!', 'Девяносто процентов разоряются!', 'Ставка принята!'], death: ['Деньги… не возвращаются…', 'Казино… всегда… закрыто…'] },
  },
  {
    /**
     * Поза: p0 — надутость, p1 — поворот головы, рад, p2 — наклон головы (вниз — минус), p3 — крен туши вперёд, рад,
     * p4 — насколько сдулся в блин, p5 — какие гарпуны держат (биты), p6 — который раз надувается, p7 — ход приёма 0..1.
     */
    key: 'vc:bull', name: 'Бык-Пузырь', title: 'Капитализация — всё. Прибыли — нет', boss: true,
    hp: 3500, half: 1.8 * BULL_SIZE, height: 10 * BULL_SIZE, move: 'script', speed: 4, traits: ['shy'], loot: 0, top: 13 * BULL_SIZE,
    parts: (m, out: HitPart[]) => {
      const from = out.length, { rx, ry, rz, y, headY, headZ, heartY, heartZ } = bullShape(m.p0, m.p4, S), open = (m.flags & MOB.OPEN) !== 0, shield = m.p0 > 0.45 && !open, soft = shield ? 0 : open ? 0.8 : 0.5;
      const r = Math.min(rx, ry * 1.06), z = Math.max(0.2, rz - r) * 0.9;
      out.push({ x: 0, y, z: -z, r, mult: soft, shield }, { x: 0, y, z, r, mult: soft, shield });
      const c = Math.cos(m.p1), s = Math.sin(m.p1);
      out.push({ x: -s * 1.4, y: headY + m.p2 * 1.2, z: headZ + (1 - c) * 1.4, r: 1.25, mult: soft * 1.5, crit: true, shield, name: 'head' });
      if (open) out.push({ x: 0, y: heartY, z: heartZ, r: 1.15, mult: 1.4, crit: true, name: 'heart' });
      if (m.p0 < 0.4 && m.p4 < 0.4) for (const [lx, lz] of [[-1.3, -1.9], [1.3, -1.9], [-1.3, 2.1], [1.3, 2.1]] as const) out.push({ x: lx, y: 1.6, z: lz, hx: 0.5, hy: 1.6, hz: 0.55, mult: soft * 0.7, shield });
      for (let i = from; i < out.length; i++) { const p = out[i]; p.x *= BULL_SIZE; p.y *= BULL_SIZE; p.z *= BULL_SIZE; if (p.r) p.r *= BULL_SIZE; if (p.hx) p.hx *= BULL_SIZE; if (p.hy) p.hy *= BULL_SIZE; if (p.hz) p.hz *= BULL_SIZE; }
    },
    lines: { attack: ['Покупай на хаях!', 'Это не пузырь, это новая экономика!', 'Где трекшн?!', 'Рынок всегда растёт!'] },
  },
];
