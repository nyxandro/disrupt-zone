/** Обитатели облака: летающий счёт-скат и ангел — облачный архитектор. Кит — в whale.ts. */
import type { MobDef } from '../../mobs';
import { WHALE } from './whale';

export const CLOUD_MOBS: readonly MobDef[] = [
  {
    // Кружит, складывается в самолётик и пикирует в лицо. Прилип — ничего не видно и капает пеня: стрелять в упор или звать своих.
    key: 'cloud:invoice', name: 'Счёт-скат', hp: 34, half: 0.42, height: 0.5, move: 'fly', speed: 6.4, traits: ['shy'], loot: 0.1, top: 0.95,
    parts: (_m, out) => { out.push({ x: 0, y: 0.25, z: 0, hx: 0.62, hy: 0.17, hz: 0.5, mult: 1 }, { x: 0, y: 0.27, z: -0.34, r: 0.2, mult: 1.7, crit: true }); },
    lines: { attack: ['Пеня!', 'Распишитесь!', 'НДС включён!'] },
  },
  {
    // Висит над полом с чертежом и роняет на голову «отказоустойчивые» колонны. Держится далеко, живучий; насмешка выводит из себя.
    key: 'cloud:architect', name: 'Облачный архитектор', hp: 210, half: 0.5, height: 2.1, move: 'fly', speed: 3.4, traits: ['shy'], loot: 0.6, top: 2.7,
    parts: (_m, out) => { out.push({ x: 0, y: 0.95, z: 0, hx: 0.42, hy: 0.72, hz: 0.34, mult: 1 }, { x: 0, y: 1.92, z: 0, r: 0.3, mult: 1.8, crit: true }, { x: -0.95, y: 1.3, z: 0.25, hx: 0.55, hy: 0.55, hz: 0.12, mult: 0.7 }, { x: 0.95, y: 1.3, z: 0.25, hx: 0.55, hy: 0.55, hz: 0.12, mult: 0.7 }); },
    lines: { attack: ['Тут будет балансировщик!', 'Ещё одна прослойка!', 'По лучшим практикам!'] },
  },
  WHALE,
];
