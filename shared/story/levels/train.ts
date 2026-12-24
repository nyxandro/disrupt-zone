/** Уровень 4: «Релиз-трейн». Состав мчится сквозь неоновую метель, бегут по крышам к локомотиву. */
import type { StoryLevel } from '../types';
import { CARS, RAILTOP } from './train/layout';
import { TRAIN_GEAR, TRAIN_LINKS, TRAIN_PICKUPS, TRAIN_USES } from './train/gear';
import { TRAIN_LIGHTS } from './train/lights';
import { TRAIN_MOBS } from './train/mobs';
import { TRAIN_BOXES } from './train/plan';
import { TRAIN_PLACED, TRAIN_PROPS } from './train/props';

export const TRAIN: StoryLevel = {
  key: 'train', no: 4,
  title: 'Релиз-трейн',
  tagline: 'Релиз уже едет. Тормозов в спринт не заложили.',
  intro: 'Пятница, 31 декабря, 23:59: релиз ушёл в прод прямо по рельсам. Зарплатная ведомость — в локомотиве, вы — на хвосте. Бегите по крышам, пригибайтесь под балками, цепляйте соседний состав. И не оглядывайтесь: сзади дышит Дедлайн.',
  boss: { name: 'Дедлайн', title: 'Он всегда ближе, чем кажется' },
  perks: ['Бег по крышам', 'Угон соседнего поезда', 'Босс дышит в спину'],
  map: {
    id: 'story-train', name: 'Релиз-трейн', desc: 'Поезд без тормозов: релиз в пятницу вечером.',
    // Ниже головки рельса — уже сугроб на скорости: туда падают и возвращаются.
    bounds: { min: [-22, RAILTOP - 1, CARS.loco[0] - 2], max: [17, 22, CARS.tail[1] + 2] },
    boxes: TRAIN_BOXES, props: TRAIN_PLACED, spawns: [[], []], pickups: TRAIN_PICKUPS, lights: TRAIN_LIGHTS,
    menuPath: [[6, 6, 90], [7, 7, 40], [6, 5, -10], [4, 6, -60], [-7, 5, -40], [-7, 7, 30]],
    ...TRAIN_GEAR,
  },
  uses: TRAIN_USES, links: TRAIN_LINKS, props: TRAIN_PROPS, mobs: TRAIN_MOBS,
  start: [{ x: 0, y: 0, z: 105.4, yaw: 0 }, { x: 0.8, y: 0, z: 106.9, yaw: 0 }, { x: -0.7, y: 0, z: 107, yaw: 0 }],
};
