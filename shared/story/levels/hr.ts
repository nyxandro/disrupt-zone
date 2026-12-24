/** Уровень 1: «Мы вам перезвоним». Планировка — hr/plan.ts, предметы — hr/props.ts, точки — hr/points.ts, босс — hr/mobs.ts. */
import type { StoryLevel } from '../types';
import { HR_MOBS } from './hr/mobs';
import { BOXES, FLOWS, GATES, MOVERS, PADS, STAMPS } from './hr/plan';
import { LIGHTS, LINKS, PICKUPS, SPAWNS, USES } from './hr/points';
import { HR_PROPS, PLACED } from './hr/props';

export const HR: StoryLevel = {
  key: 'hr', no: 1, title: 'Мы вам перезвоним',
  tagline: 'Этажи HR: улыбнись — и ты уволен',
  intro: '31 декабря, 23:59. Искусственный директор уволил всех одним письмом, а зарплату за декабрь зажал. Начинаем с отдела кадров: пастельные стены, вечная очередь и люди, которые улыбаются, пока ставят «ОТКАЗ». Скрепыч подскажет, на что нажимать.',
  boss: { name: 'Генеральная Эйчарица', title: 'Улыбается, пока увольняет' },
  perks: ['Пневмопочта для людей', 'Штампы «ОТКАЗ»', 'Очередь на 9 999 999'],
  map: {
    id: 'story-hr', name: 'Мы вам перезвоним', desc: 'Пастельная цитадель эйчаров: турникеты, вечная приёмная, конвейер резюме и кабинет, из которого не перезванивают.',
    bounds: { min: [-68, -12, -39], max: [63, 38, 39] },
    boxes: BOXES, props: PLACED, spawns: [[], []], pickups: PICKUPS, lights: LIGHTS,
    menuPath: [[-49, 5, 30], [-49, 4, 2], [-20, 6, -24], [-12, 9, 18], [-2, 18, 11], [24, 20, 11]],
    gates: GATES, movers: MOVERS, pads: PADS, flows: FLOWS, hazards: STAMPS,
  },
  uses: USES, links: LINKS, start: SPAWNS[0], props: HR_PROPS, mobs: HR_MOBS,
};
