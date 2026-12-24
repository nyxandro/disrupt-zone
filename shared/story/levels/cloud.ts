/** Уровень 6: «Счёт за облако». Летающие острова над закатом, джетпаки и кит-дирижабль, который списывает деньги сам. */
import type { StoryLevel } from '../types';
import { CLOUD_GEAR, CLOUD_PICKUPS, CLOUD_USES } from './cloud/gear';
import { CLOUD_LIGHTS } from './cloud/lights';
import { CLOUD_MOBS } from './cloud/mobs';
import { CLOUD_BOXES } from './cloud/plan';
import { CLOUD_PLACED, CLOUD_PROPS } from './cloud/props';

export const CLOUD: StoryLevel = {
  key: 'cloud', no: 6,
  title: 'Счёт за облако',
  tagline: 'Небо в аренду. Выдох тарифицируется отдельно.',
  intro: 'Зарплату за декабрь перенесли в облако — в самое настоящее, над закатом. Летайте на джетпаках между островами-датацентрами, зажгите три маяка, проскочите грозу и отмените подписку. Только не смотрите вверх: счёт уже выставлен, в нём пятьдесят метров и три двигателя.',
  boss: { name: 'Счёт за облако', title: 'Списывается автоматически' },
  perks: ['Джетпаки', 'Полёт между молний', 'Бой на спине кита'],
  map: {
    id: 'story-cloud', name: 'Счёт за облако', desc: 'Острова-датацентры над закатными облаками.',
    // Ниже — облачное море: упавший тонет в нём и возвращается.
    bounds: { min: [-47, -13, -140], max: [47, 46, 103] },
    boxes: CLOUD_BOXES, props: CLOUD_PLACED, spawns: [[], []], pickups: CLOUD_PICKUPS, lights: CLOUD_LIGHTS,
    menuPath: [[14, 8, 98], [-2, 14, 74], [22, 20, 40], [-10, 24, 28], [-22, 32, -4], [26, 26, -2], [18, 22, 44]],
    ...CLOUD_GEAR,
  },
  uses: CLOUD_USES, links: [], props: CLOUD_PROPS, mobs: CLOUD_MOBS,
  start: [{ x: 0, y: 0, z: 95.2, yaw: 0 }, { x: 2, y: 0, z: 96, yaw: 0 }, { x: -2.6, y: 0, z: 95.6, yaw: 0 }],
};
