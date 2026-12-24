/** Обитатели леса. Числа — для одного игрока на средней сложности. */
import type { MobDef } from '../../mobs';
import { handParts } from './hand';

/** Действия кота сверх общих: SPECIAL — катится батоном. Действия руки. */
export const HAND = { REST: 0, RISE: 1, SLAM: 2, SWEEP: 3, SNAP: 4, POKE: 5, RUDE: 6, DRAW: 7, COUNTED: 8, PALM: 9, TICKLED: 10, FIST: 11, TEAR: 12, WALK: 13, LEAP: 14, STUCK: 15, FALLEN: 16, PINCH: 17 } as const;

export const SLOP_MOBS: readonly MobDef[] = [
  {
    // Кот-батон: семенит, сворачивается и катится. Прибьёшь — распадётся на две булочки.
    key: 'slop:cat', name: 'Кот-батон', hp: 52, half: 0.36, height: 0.95, move: 'walk', speed: 3.9, traits: ['shy'], loot: 0.12, top: 1.3,
    parts: (_m, out) => { out.push({ x: 0, y: 0.42, z: 0.06, hx: 0.34, hy: 0.36, hz: 0.56, mult: 1 }, { x: 0, y: 0.66, z: -0.62, r: 0.3, mult: 1.7, crit: true }); },
    lines: { spawn: ['Мяу. То есть хлеб.', 'Я кот. Наверное.', 'У меня пять лап, и это норма'], attack: ['Кусь по промпту!', 'Мяу в 8К!'], death: ['Свежая… выпечка…', 'Осталось восемь… или сорок жизней…'] },
  },
  {
    key: 'slop:bun', name: 'Котобулочка', hp: 15, half: 0.24, height: 0.5, move: 'walk', speed: 4.8, loot: 0, top: 0.75,
    parts: (_m, out) => { out.push({ x: 0, y: 0.26, z: 0, r: 0.32, mult: 1 }); },
  },
  {
    // Креветка-проповедник: держится сзади и лечит паству нимбом. Убирать первой.
    key: 'slop:shrimp', name: 'Креветка-проповедник', hp: 120, half: 0.42, height: 2.05, move: 'walk', speed: 2.3, traits: ['shy'], loot: 0.45, top: 2.55,
    parts: (_m, out) => { out.push({ x: 0, y: 0.8, z: 0.05, hx: 0.36, hy: 0.72, hz: 0.38, mult: 1 }, { x: 0, y: 1.68, z: -0.2, r: 0.36, mult: 1.7, crit: true }); },
    lines: { spawn: ['Покайтесь и поставьте лайк!', 'Дети мои, я сгенерирован для вас', 'Напишите «аминь» в комментариях'], attack: ['Благодать входит!', 'Один репост — одна молитва!'], death: ['В океан… к отцу…', 'Простите их… они бета-тестеры…'] },
  },
  {
    key: 'slop:hand', name: 'Шестипалый', title: 'Да нормально всё с пальцами', boss: true, hp: 5600, half: 3, height: 13, move: 'script', speed: 6, traits: ['ai', 'shy'], top: 15.5,
    parts: handParts,
  },
];
