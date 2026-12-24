/** Уровень 2: «Кабель-менеджмент». */
import type { StoryLevel } from '../types';

export const CABLES: StoryLevel = {
  key: 'cables', no: 2, title: 'Кабель-менеджмент', tagline: '', intro: '', boss: { name: '', title: '' }, perks: [],
  map: {
    id: 'story-cables', name: 'Кабель-менеджмент', desc: '', bounds: { min: [-20, -10, -20], max: [20, 20, 20] },
    boxes: [{ min: [-10, -1, -10], max: [10, 0, 10], mat: 'concrete' }],
    props: [], spawns: [[], []], pickups: [], lights: [], menuPath: [[0, 3, 8], [8, 3, 0], [0, 3, -8], [-8, 3, 0]],
  },
  uses: [], links: [], start: [{ x: 0, y: 0, z: 6, yaw: 0 }, { x: 1.5, y: 0, z: 6, yaw: 0 }, { x: -1.5, y: 0, z: 6, yaw: 0 }],
};
