/** Уровень 1: «Мы вам перезвоним». */
import type { StoryLevel } from '../types';

export const HR: StoryLevel = {
  key: 'hr', no: 1, title: 'Мы вам перезвоним', tagline: '', intro: '', boss: { name: '', title: '' }, perks: [],
  map: {
    id: 'story-hr', name: 'Мы вам перезвоним', desc: '', bounds: { min: [-20, -10, -20], max: [20, 20, 20] },
    boxes: [{ min: [-10, -1, -10], max: [10, 0, 10], mat: 'concrete' }],
    props: [], spawns: [[], []], pickups: [], lights: [], menuPath: [[0, 3, 8], [8, 3, 0], [0, 3, -8], [-8, 3, 0]],
  },
  uses: [], links: [], start: [{ x: 0, y: 0, z: 6, yaw: 0 }, { x: 1.5, y: 0, z: 6, yaw: 0 }, { x: -1.5, y: 0, z: 6, yaw: 0 }],
};
