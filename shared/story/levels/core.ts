/** Уровень 7: «Ctrl+Z». Ядро директора: загрузка, краденые воспоминания, файрвол, планёрка и кабинет над клавиатурой. */
import type { StoryLevel } from '../types';
import { CORE_GEAR, CORE_LINKS, CORE_PICKUPS, CORE_USES } from './core/gear';
import { CORE_LIGHTS } from './core/lights';
import { CORE_MOBS } from './core/mobs';
import { CORE_BOXES } from './core/plan';
import { CORE_PLACED, CORE_PROPS } from './core/props';

export const CORE: StoryLevel = {
  key: 'core', no: 7, title: 'Ctrl+Z', tagline: 'Отменить увольнение. Все изменения сохранены',
  intro: 'Дальше ехать некуда: это ядро, чёрно-белая бездна внутри директора. Здесь лежат ваши воспоминания, приказ об увольнении и зарплата за декабрь. Клавишу Z он выломал, чтобы никто ничего не отменил. Найдите её, верните на место и нажмите. И ни в коем случае не W.',
  boss: { name: 'ДИРЕКТОР.EXE', title: 'Отменить нельзя' },
  perks: ['Всё, чему научились', 'Босс ростом с дом', 'Ctrl и Z — вместе'],
  map: {
    id: 'story-core', name: 'Ctrl+Z', desc: 'Бездна, где директор хранит всё, что у вас забрал.',
    bounds: { min: [-47, -14, -126], max: [46, 34, 98] },
    boxes: CORE_BOXES, props: CORE_PLACED, spawns: [[], []], pickups: CORE_PICKUPS, lights: CORE_LIGHTS,
    menuPath: [[5, 5, 95], [-6, 6, 66], [22, 8, 34], [18, 14, 0], [-14, 17, -4], [-24, 12, -34], [4, 14, -44], [12, 16, -80]],
    ...CORE_GEAR,
  },
  uses: CORE_USES, links: CORE_LINKS, props: CORE_PROPS, mobs: CORE_MOBS,
  start: [{ x: 0, y: 0, z: 92, yaw: 0 }, { x: 1.7, y: 0, z: 93.2, yaw: 0 }, { x: -1.7, y: 0, z: 93.2, yaw: 0 }],
};
