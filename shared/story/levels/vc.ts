/** Уровень 5: «Раунд инвестиций». Схема и размеры — vc/layout.ts, блоки и механизмы — vc/plan.ts, точки — vc/points.ts, предметы — vc/props.ts, мобы — vc/mobs.ts. */
import type { StoryLevel } from '../types';
import { VC_MOBS } from './vc/mobs';
import { BOXES, FLOWS, GATES, HAZARDS, MOVERS } from './vc/plan';
import { LIGHTS, LINKS, PICKUPS, SPAWNS, USES } from './vc/points';
import { PLACED, VC_PROPS } from './vc/props';

export const VC: StoryLevel = {
  key: 'vc', no: 5, title: 'Раунд инвестиций',
  tagline: 'Казино, где вместо фишек — ваши декретные',
  intro: 'Поезд привёз вас прямо в подземный фонд «Вдовий кэпитал»: золото, рулетка размером с зал и сейф, где лежит ваш декабрь. Деньги тут дают только под красивые слайды. Найдите галстук, проведите питч, остановите колесо — и не верьте быку.',
  boss: { name: 'Бык-Пузырь', title: 'Капитализация — всё. Прибыли — нет' },
  perks: ['Зал-рулетка', 'Питч под обстрелом', 'Лопни пузырь'],
  map: {
    id: 'story-vc', name: 'Раунд инвестиций', desc: 'Подземное казино-банк венчурных капиталистов: питч-сцена, рулетка размером с зал, лазерное хранилище и биржевая яма.',
    bounds: { min: [-77, -9, -46], max: [90, 26.5, 46] },
    boxes: BOXES, props: PLACED, spawns: [[], []], pickups: PICKUPS, lights: LIGHTS,
    menuPath: [[-46, 8, 41], [-46, 4, 26], [-46, 5, 0], [-44, 3, -22], [-16, 5, -34], [6, 8, -20], [18, 5, 2], [-8, 6, 30], [44, 6, 34], [58, 3, 10]],
    gates: GATES, movers: MOVERS, flows: FLOWS, hazards: HAZARDS,
  },
  uses: USES, links: LINKS, start: SPAWNS[0], props: VC_PROPS, mobs: VC_MOBS,
};
