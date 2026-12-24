/** Свои обитатели поезда: снеговик «Код-фриз» и контролёр-скрам. */
import { humanoid, MOB, type MobDef } from '../../mobs';
import { DEADLINE } from './deadline';

export const TRAIN_MOBS: readonly MobDef[] = [
  {
    // Кидается издали комьями, от которых вязнут ноги; подпустил вплотную — замораживает всё вокруг.
    key: 'train:freeze', name: 'Код-фриз', hp: 85, half: 0.48, height: 1.9, move: 'walk', speed: 2.3, traits: ['shy'], loot: 0.25, top: 2.25,
    parts: (_m, out) => { out.push({ x: 0, y: 0.48, z: 0, r: 0.52, mult: 1 }, { x: 0, y: 1.08, z: 0, r: 0.38, mult: 1 }, { x: 0, y: 1.6, z: 0, r: 0.3, mult: 1.8, crit: true }); },
    lines: { spawn: ['До десятого января — ни коммита!', 'Прод заморожен!', 'Морковку не трогать!'], attack: ['Заморожено!', 'Только хотфиксы!', 'Остынь!'], death: ['Растаял… как премия…', 'Разморозка… согласована…'] },
  },
  {
    // Прёт по проходу с компостером в рост человека; свистнет — и все рядом бегут быстрее.
    key: 'train:conductor', name: 'Контролёр-скрам', hp: 240, half: 0.45, height: 2, move: 'walk', speed: 2.6, traits: ['shy'], loot: 0.5, top: 2.35,
    parts: (m, out) => { humanoid(2, 0.44)(m, out); if (m.flags & MOB.SHIELD) out.push({ x: 0, y: 0.95, z: -0.6, hx: 0.42, hy: 0.42, hz: 0.1, mult: 0, shield: true, name: 'shield' }); },
    lines: { spawn: ['Ваши билеты! В Джире!', 'Предъявите оценку в стори-поинтах!', 'Зайцы в спринте!'], attack: ['Прокомпостирую!', 'Билет без эпика недействителен!', 'Штраф: ретро на три часа!'], death: ['Меня… сняли… с маршрута…', 'Стендап… перенесён…'] },
  },
  DEADLINE,
];
