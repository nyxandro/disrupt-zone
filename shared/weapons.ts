import { sec } from './config';

/** Номер оружия: по нему лежат модели, патроны и фразы. На какой оно клавише, решает набор режима (LOADOUT). */
export const W = { TOKEN: 0, HALLU: 1, RAIL: 2, DIFFUSER: 3, COOLER: 4, KEYBOARD: 5, DARIOLET: 6 } as const;
export type WeaponId = 0 | 1 | 2 | 3 | 4 | 5 | 6;
/** Причины смерти, которые не являются оружием в руках. */
export const CAUSE = { PEE: 20, MUG: 21, CAPTCHA: 22, FALL: 23, SELF: 24, MOB: 25 } as const;

export type WeaponKind = 'hitscan' | 'projectile' | 'stream' | 'melee';

export interface WeaponDef {
  id: WeaponId;
  key: string;
  name: string;
  short: string;
  desc: string;
  kind: WeaponKind;
  damage: number;
  headMult: number;
  /** Плавная потеря урона вдали: до from м он полный, на to м и дальше — damage. */
  far?: { from: number; to: number; damage: number };
  pellets: number;
  /** Разброс в радианах: стоя и добавка на полном ходу, одна на все режимы. */
  spread: number;
  spreadMove: number;
  /** Рост разброса за выстрел в очереди, его предел и спад, радианы в секунду. */
  bloom: number;
  bloomMax: number;
  bloomFade: number;
  cooldown: number;
  mag: number;
  /** Обойм при появлении, считая ту, что уже в стволе. Пополняются из ящиков с токенами. */
  mags: number;
  reload: number;
  draw: number;
  auto: boolean;
  range: number;
  /** Подброс камеры за выстрел, радианы. */
  kick: number;
  knockback: number;
  moveMult: number;
  zoomFov: number;
  reloadText: string;
  /** Ближний бой: тик удара после замаха и параметры тяжёлого удара (ПКМ). */
  melee?: { hitTick: number; heavyDamage: number; heavyCooldown: number; heavyHitTick: number; heavyKnockback: number };
  splash?: { radius: number; damage: number };
  /** Во сколько раз охотнее ломает мебель, чем людей. Нет — так же. */
  wreck?: number;
}

export const WEAPONS: readonly WeaponDef[] = [
  {
    id: 0, key: 'token', name: 'Токеномёт', short: 'Токеномёт', kind: 'hitscan',
    desc: 'Пулемёт, который жрёт токены. Как и твой бюджет.',
    damage: 13, headMult: 1.8, pellets: 1, spread: 0.008, spreadMove: 0.16, bloom: 0.0035, bloomMax: 0.045, bloomFade: 0.12,
    cooldown: 5, mag: 30, mags: 2, reload: sec(2.4), draw: sec(0.4), auto: true, range: 90, kick: 0.011, knockback: 0.4,
    moveMult: 1, zoomFov: 60, reloadText: 'Докупаю токены…',
  },
  {
    id: 1, key: 'hallu', name: 'Галлюциноген 9000', short: 'Галлюциноген', kind: 'hitscan',
    desc: 'Дробовик. Уверенно выдаёт девять ответов, и все мимо.',
    damage: 12, headMult: 1.4, pellets: 9, spread: 0.062, spreadMove: 0.07, bloom: 0, bloomMax: 0, bloomFade: 0,
    cooldown: 48, mag: 5, mags: 2, reload: sec(2.3), draw: sec(0.5), auto: false, range: 28, kick: 0.055, knockback: 1.1,
    moveMult: 0.97, zoomFov: 0, reloadText: 'Придумываю факты…',
  },
  {
    id: 2, key: 'rail', name: 'Рельса RTX 9090', short: 'Рельса RTX', kind: 'hitscan',
    desc: 'Снайперка из видеокарты. Греет комнату и соперника.',
    damage: 78, headMult: 2.2, pellets: 1, spread: 0.035, spreadMove: 0.16, bloom: 0, bloomMax: 0, bloomFade: 0,
    cooldown: 78, mag: 5, mags: 2, reload: sec(2.6), draw: sec(0.65), auto: false, range: 200, kick: 0.07, knockback: 7,
    moveMult: 0.9, zoomFov: 26, reloadText: 'Меняю термопасту…',
  },
  {
    id: 3, key: 'diffuser', name: 'Диффузор', short: 'Диффузор', kind: 'projectile',
    desc: 'Базука. Генерирует взрыв с шестью пальцами.',
    damage: 60, headMult: 1, pellets: 1, spread: 0.004, spreadMove: 0.05, bloom: 0, bloomMax: 0, bloomFade: 0,
    cooldown: 54, mag: 1, mags: 3, reload: sec(3.4), draw: sec(0.65), auto: false, range: 120, kick: 0.06, knockback: 14,
    moveMult: 0.9, zoomFov: 0, reloadText: 'Рендерю снаряд…', splash: { radius: 5, damage: 85 },
  },
  {
    id: 4, key: 'cooler', name: 'Боевой кулер', short: 'Кулер', kind: 'stream',
    desc: 'Струя воды: сбивает с ног, смывает мочу, делает пол скользким.',
    damage: 5, headMult: 1.2, pellets: 1, spread: 0.01, spreadMove: 0.01, bloom: 0, bloomMax: 0, bloomFade: 0,
    cooldown: 3, mag: 100, mags: 1, reload: sec(2.4), draw: sec(0.55), auto: true, range: 13, kick: 0.0015, knockback: 1.15,
    moveMult: 0.92, zoomFov: 0, reloadText: 'Меняю бутыль…',
  },
  {
    id: 5, key: 'keyboard', name: 'Механическая клавиатура', short: 'Клавиатура', kind: 'melee',
    desc: 'Синие свитчи. Бесит ещё до удара.',
    damage: 34, headMult: 1.5, pellets: 1, spread: 0, spreadMove: 0, bloom: 0, bloomMax: 0, bloomFade: 0,
    cooldown: 24, mag: 0, mags: 0, reload: 0, draw: sec(0.25), auto: true, range: 2.3, kick: 0.012, knockback: 5,
    moveMult: 1.12, zoomFov: 0, reloadText: '',
    melee: { hitTick: 7, heavyDamage: 62, heavyCooldown: 52, heavyHitTick: 19, heavyKnockback: 11 },
  },
  {
    id: 6, key: 'dariolet', name: 'Дариолет', short: 'Дариолет', kind: 'hitscan',
    desc: 'Пистолет с головой лошади. Заряжается лаской, стреляет банами.',
    damage: 53, headMult: 4, far: { from: 18, to: 40, damage: 45 }, pellets: 1, spread: 0.006, spreadMove: 0.15, bloom: 0.075, bloomMax: 0.09, bloomFade: 0.14,
    cooldown: 14, mag: 7, mags: 6, reload: sec(2.2), draw: sec(0.5), auto: false, range: 90, kick: 0.075, knockback: 3, wreck: 1.5,
    moveMult: 1.05, zoomFov: 0, reloadText: 'Глажу лошадь…',
  },
];

/**
 * Что можно взять в руки в каждом режиме (ключи — id из server/modes.ts); место в списке — клавиша.
 * Набор лежит в World, и по нему сверяется stepPlayer: лишнего не достать ни кнопкой, ни подправленным клиентом.
 */
const LOADOUT: Record<string, readonly WeaponId[]> = {
  deathmatch: [W.TOKEN, W.HALLU, W.RAIL, W.DARIOLET, W.COOLER, W.KEYBOARD],
  story: [W.TOKEN, W.HALLU, W.RAIL, W.DIFFUSER, W.COOLER, W.KEYBOARD, W.DARIOLET],
};
export function loadout(mode: string): readonly WeaponId[] {
  const kit = LOADOUT[mode];
  if (!kit) throw new Error(`LOADOUT_UNKNOWN: у режима «${mode}» нет набора оружия`);
  return kit;
}

export const weaponName = (cause: number): string => {
  if (cause < WEAPONS.length) return WEAPONS[cause].short;
  switch (cause) {
    case CAUSE.PEE: return 'Моча';
    case CAUSE.MUG: return 'Кружка';
    case CAUSE.CAPTCHA: return 'Капча';
    case CAUSE.FALL: return 'Гравитация';
    case CAUSE.MOB: return 'Корпорация';
    default: return 'Собственная тупость';
  }
};
