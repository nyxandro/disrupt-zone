import type { Player } from '../../shared/schema';
import { currentSpread, getAmmo, getSpare, hasRounds } from '../../shared/sim/step';
import { W, WEAPONS } from '../../shared/weapons';
import type { ModeRules } from '../modes';
import { GUNS, most } from '../room/pickups';
import { CRAZE_PEE, type Persona, type Skill } from './skill';

/** Дальности, на которых оружие хорошо: [начало, полная сила с, полная сила до, конец] и вес. */
const USE: readonly (readonly [number, number, number, number, number])[] = [
  [0, 3.5, 24, 75, 0.8],
  [-1, 0, 6.5, 12.5, 0.97],
  [5, 13, 70, 200, 1],
  [5.5, 8, 20, 34, 0.82],
  [1, 2.5, 7.5, 12, 0.64],
  [-1, 0, 2.2, 4.6, 0.95],
  [1.5, 5, 18, 34, 0.9],
];

/** Дистанция, которую бот старается держать с этим оружием: [ближе — отходить, дальше — подходить]. */
export const KEEP: readonly (readonly [number, number])[] = [[6, 19], [1.5, 5], [9, 45], [8.5, 19], [2.6, 7], [0, 0.9], [5, 18]];

const fit = (w: number, d: number) => {
  const [a, b, c, e] = USE[w];
  return d <= a || d >= e ? 0 : d < b ? (d - a) / (b - a) : d > c ? (e - d) / (e - c) : 1;
};

/** Разброс сжался до цели такой полуширины: остановился после бега, а у Дариолета вдали ещё и выждал отдачу. Осмеянный палит не глядя. */
export const settled = (p: Player, d: number, half: number) => p.tiltT > 0 || currentSpread(p) < Math.max(WEAPONS[p.weapon].spread + 0.014, half / d);

export interface FightView { dist: number; back: boolean; weak: boolean; grounded: boolean; blind: boolean; glass: boolean; above: boolean }

/** Лучшее оружие для этой секунды боя. Текущее получает фору, чтобы бот не перебирал карманы. */
export function pickWeapon(self: Player, v: FightView, k: Skill, who: Persona, kit: readonly number[]): number {
  let best = W.KEYBOARD as number, bs = -1;
  const easy = v.back || v.weak || v.blind || self.tiltT > 0;
  for (const w of kit) {
    const def = WEAPONS[w];
    const mad = w === who.craze;
    // Помешанный начинает охоту с этим оружием издалека; со спины с клавиатурой подкрадываются и здоровые.
    let s = fit(w, mad ? v.dist * (def.melee ? 0.28 : 0.6) : def.melee && v.back ? v.dist * 0.5 : v.dist) * USE[w][4];
    // Чем слабее бот, тем чаще он хватает любимое, а не подходящее.
    s = s * k.sense + (s > 0 ? 0.5 : 0.08) * (1 - k.sense);
    s *= mad ? 2.1 : who.fav[w];
    if (def.mag > 0) {
      const ammo = getAmmo(self, w);
      if (!hasRounds(self, w)) continue; // пустой ствол — просто палка, и та без кнопок
      if (ammo === 0) s *= 0.12;
      else if (ammo < def.mag * 0.25 && w !== self.weapon) s *= 0.6;
    } else {
      s *= mad ? 1 : 0.45 + who.meleeLove * 0.6 + (easy ? 0.45 : 0);
      if (v.above) s *= 0.1;
    }
    if (w === W.DIFFUSER && (!v.grounded || v.glass || v.dist < 6.3)) s *= 0.15;
    if (w === W.COOLER && v.blind) s *= 1.4;
    // Новичков тянет к снайперке: попадать не умеют, зато с прицелом.
    if (w === W.RAIL) s *= 1 + 0.6 * (1 - k.sense);
    if (w === self.weapon) s *= self.reloadT > 0 ? 1.05 : 1.35;
    if (s > bs) { bs = s; best = w; }
  }
  return best;
}

/** С чем ходить, пока врагов не видно: сперва то, что пора дозарядить, потом любимое. */
export function carryWeapon(self: Player, who: Persona, rush: boolean, kit: readonly number[]): number {
  if (self.reloadT > 0) return self.weapon;
  for (const w of [W.TOKEN, W.HALLU, W.RAIL, W.DARIOLET, W.DIFFUSER, W.COOLER]) {
    if (kit.includes(w) && getSpare(self, w) > 0 && getAmmo(self, w) < WEAPONS[w].mag * (w === self.weapon ? 0.7 : 0.4)) return w;
  }
  if (who.craze === CRAZE_PEE) return W.HALLU;
  if (who.craze >= 0 && (WEAPONS[who.craze].melee || hasRounds(self, who.craze))) return who.craze;
  if (rush) return W.KEYBOARD;
  // Издалека без разведки ходят с тем, что годится на любой дистанции.
  let best = W.KEYBOARD as number, bs = -1;
  for (const w of [W.TOKEN, W.DARIOLET, W.HALLU, W.DIFFUSER, W.RAIL, W.COOLER]) {
    if (!kit.includes(w) || !hasRounds(self, w)) continue;
    const s = who.fav[w] * (w === W.TOKEN ? 1.25 : w === W.COOLER ? 0.6 : 1);
    if (s > bs) { bs = s; best = w; }
  }
  return best;
}

/** Сколько осталось к стволам этого режима: от запаса к тому, что в руках, от всего запаса и от всех патронов, 0..1. */
export function ammoLeft(self: Player, rules: ModeRules, kit: readonly number[]): { hand: number; spare: number; all: number } {
  let hand = 1, spare = 0, all = 0, n = 0;
  for (const w of GUNS) {
    if (!kit.includes(w)) continue;
    const max = most(rules, w), left = getSpare(self, w);
    if (w === self.weapon) hand = left / max;
    spare += left / max; all += (getAmmo(self, w) + left) / (WEAPONS[w].mag + max); n++;
  }
  return { hand, spare: spare / n, all: all / n };
}
