/** Таблица хватов. Числа: вправо, вверх, вперёд (минус) от середины плеч вдоль взгляда; наклон, разворот, крен оружия. */
import type { Stance } from './locomotion';

export type Frame6 = readonly [number, number, number, number, number, number];
type P3 = readonly [number, number, number];

export interface Hold {
  /** Расслабленно, у прицела, при приближении, в спринте. */
  ready: Frame6; aim: Frame6; zoom: Frame6 | null; sprint: Frame6;
  /** Откуда появляется при доставании и сколько прокручивается вокруг ствола. */
  draw: Frame6; flip: number;
  /** Прокрутка на пальце при доставании, радианы: вокруг спусковой скобы. */
  twirl?: number;
  /** На спине: смещение от лопаток и поворот. */
  back: Frame6; backScale: number;
  /** Насколько оружие поворачивается за грудью, а не за взглядом. */
  follow: number;
  /** pistol — рукоять в кулаке, ствол вдоль предплечья; stick — держим как палку. */
  grip: 'pistol' | 'stick'; foreGrip: 'stick' | 'pistol'; palmL: number;
  /** Куда ложится левая: цевьё модели, своя точка (обнимает) или никуда. */
  left: 'foregrip' | 'free' | P3;
  poleR: P3; poleL: P3;
  /** Разворот корпуса боком к цели, отклонение назад под тяжестью, прижатая щека. */
  blade: number; leanBack: number; cheek: number;
  shake: number;
  /** Качать рукой на бегу вместо удержания перед собой. */
  pump: number;
  kick: { back: number; climb: number; yaw: number; roll: number; torso: number };
  stance: Stance;
}

const RIFLE: Stance = { lx: -0.03, lz: -0.13, lw: 0.1, rx: 0.05, rz: 0.14, rw: -0.55 };
const WIDE: Stance = { lx: -0.08, lz: -0.09, lw: 0.25, rx: 0.08, rz: 0.1, rw: -0.4 };
/** Дуэлянт: оружная нога впереди, корпус правым плечом к цели. */
const DUEL: Stance = { lx: -0.05, lz: 0.13, lw: 0.55, rx: 0.03, rz: -0.13, rw: -0.05 };
const BAT: Stance = { lx: -0.06, lz: -0.12, lw: 0.2, rx: 0.06, rz: 0.13, rw: -0.6 };

export const HOLDS: readonly Hold[] = [
  { // Токеномёт
    ready: [0.09, -0.25, -0.25, -0.42, 0.34, 0.12], aim: [0.12, -0.14, -0.26, 0, 0.02, 0], zoom: [0.09, -0.03, -0.26, 0, 0, 0], sprint: [0.1, -0.24, -0.2, 0.62, 0.85, 0.25],
    draw: [0.24, -0.42, 0.02, -1.3, -0.3, 0.4], flip: 0, back: [0.02, -0.05, 0.05, 0.9, 1.5, 0], backScale: 0.9, follow: 0.15,
    grip: 'pistol', foreGrip: 'pistol', palmL: 0, left: 'foregrip', poleR: [0.6, -0.8, 0.3], poleL: [-0.55, -0.85, 0.1],
    blade: 0.6, leanBack: 0, cheek: 1, shake: 1, pump: 0,
    kick: { back: 0.55, climb: 0.55, yaw: 0.35, roll: 0.5, torso: 0.22 }, stance: RIFLE,
  },
  { // Галлюциноген
    ready: [0.1, -0.25, -0.23, -0.4, 0.38, 0.1], aim: [0.13, -0.15, -0.24, 0, 0.02, 0], zoom: null, sprint: [0.12, -0.23, -0.19, 0.7, 0.8, 0.3],
    draw: [0.22, 0.22, 0.2, 1.9, 0.2, 0.3], flip: 0, back: [-0.02, -0.05, 0.05, 0.95, 1.5, 0], backScale: 0.9, follow: 0.15,
    grip: 'pistol', foreGrip: 'stick', palmL: 2.3, left: 'foregrip', poleR: [0.6, -0.75, 0.35], poleL: [-0.6, -0.8, 0.1],
    blade: 0.58, leanBack: 0, cheek: 1, shake: 1, pump: 0,
    kick: { back: 2.6, climb: 7.5, yaw: 1.4, roll: 1.8, torso: 2.6 }, stance: RIFLE,
  },
  { // Рельса
    ready: [0.11, -0.27, -0.22, -0.34, 0.36, 0.1], aim: [0.14, -0.17, -0.23, 0, 0.02, 0], zoom: [0.1, -0.09, -0.24, 0, 0, 0], sprint: [0.13, -0.24, -0.18, 0.75, 0.7, 0.3],
    draw: [0.22, 0.24, 0.22, 2.0, 0.2, 0.2], flip: 0, back: [0, -0.02, 0.05, 1.0, 1.5, 0], backScale: 0.85, follow: 0.12,
    grip: 'pistol', foreGrip: 'pistol', palmL: 0, left: 'foregrip', poleR: [0.75, -0.55, 0.3], poleL: [-0.5, -0.85, 0.05],
    blade: 0.65, leanBack: 0.02, cheek: 1, shake: 1, pump: 0,
    kick: { back: 4.2, climb: 9, yaw: 1.2, roll: 2.4, torso: 4.2 }, stance: RIFLE,
  },
  { // Диффузор — на плече
    ready: [0.24, -0.05, -0.16, -0.05, 0.08, 0], aim: [0.24, -0.04, -0.18, 0, 0.02, 0], zoom: null, sprint: [0.25, -0.05, -0.15, 0.3, 0.2, 0],
    draw: [0.25, 0.1, 0.2, 1.7, 0.2, 0.5], flip: 0, back: [0, -0.02, 0.1, 1.0, 1.5, 0], backScale: 0.8, follow: 0.12,
    grip: 'pistol', foreGrip: 'pistol', palmL: 0, left: 'foregrip', poleR: [0.75, -0.8, -0.1], poleL: [-0.5, -0.85, 0],
    blade: 0.42, leanBack: 0.05, cheek: 0.5, shake: 1, pump: 0,
    kick: { back: 3.2, climb: 6.5, yaw: 1.5, roll: 2, torso: 3.6 }, stance: WIDE,
  },
  { // Кулер — в обнимку
    ready: [0.1, -0.3, -0.2, -0.02, 0.16, 0.05], aim: [0.1, -0.27, -0.22, 0, 0.02, 0], zoom: null, sprint: [0.1, -0.26, -0.2, 0.3, 0.2, 0.1],
    draw: [0.2, -0.6, -0.1, -0.9, 0, 0.3], flip: 0, back: [0.1, -0.24, 0.07, 0.15, 1.57, 0], backScale: 0.85, follow: 0.4,
    grip: 'pistol', foreGrip: 'stick', palmL: 1.9, left: [-0.07, 0.05, -0.2], poleR: [0.9, -0.4, 0.3], poleL: [-0.95, -0.35, 0.05],
    blade: 0.12, leanBack: 0.1, cheek: 0, shake: 1.5, pump: 0,
    kick: { back: 0.1, climb: 0.1, yaw: 0.15, roll: 0.25, torso: 0.05 }, stance: WIDE,
  },
  { // Клавиатура — за боковое ребро в одной руке, полотном вверх
    ready: [0.29, -0.17, -0.18, 1.2, 0.15, 0.75], aim: [0.29, -0.13, -0.18, 1.25, 0.1, 0.7], zoom: null, sprint: [0.29, -0.17, -0.18, 1.2, 0.15, 0.75],
    draw: [0.28, -0.4, 0.05, -1.2, 0.2, 0], flip: 6.28, back: [-0.04, 0.02, 0.04, 1.0, 1.5, 0], backScale: 0.9, follow: 0.85,
    grip: 'pistol', foreGrip: 'pistol', palmL: 0, left: 'free', poleR: [0.7, -0.7, 0.45], poleL: [-0.7, -0.75, 0.2],
    blade: 0.45, leanBack: 0, cheek: 0, shake: 0, pump: 1,
    kick: { back: 0, climb: 0, yaw: 0, roll: 0, torso: 0 }, stance: BAT,
  },
  { // Дариолет — одной вытянутой рукой, левая свободна; за спиной лошадь выглядывает из-за плеча
    ready: [0.16, -0.12, -0.49, -0.08, 0.14, 0.04], aim: [0.12, -0.04, -0.585, 0, 0.02, 0], zoom: null, sprint: [0.2, -0.2, -0.3, 0.4, 0.45, 0.12],
    draw: [0.31, -0.43, -0.13, -0.9, 0.1, 0.1], flip: 0, twirl: 6.28, back: [0.215, 0.16, 0.0, 0.12, -0.12, -0.1], backScale: 0.95, follow: 0.12,
    grip: 'pistol', foreGrip: 'pistol', palmL: 0, left: 'free', poleR: [0.45, -0.95, 0.15], poleL: [-0.55, -0.85, 0.1],
    blade: -0.55, leanBack: 0.02, cheek: 0, shake: 0, pump: 0,
    kick: { back: 3.4, climb: 15, yaw: 0.9, roll: 1.6, torso: 2.2 }, stance: DUEL,
  },
];
