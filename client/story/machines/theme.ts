/** Краски механизмов: одни и те же модели на каждом уровне выглядят родными для него. */
import * as THREE from 'three';
import type { LevelKey } from '../../../shared/maps/types';

export interface Theme {
  /** Корпус, рама, тёмные части, накладки, мелкий металл. */
  main: string; frame: string; dark: string; accent: string; steel: string;
  /** Свечение рабочего механизма и второй цвет огней. */
  glow: string; glow2: string;
}
const T = (main: string, frame: string, dark: string, accent: string, steel: string, glow: string, glow2: string): Theme => ({ main, frame, dark, accent, steel, glow, glow2 });

export const THEMES: Record<LevelKey, Theme> = {
  hr: T('#fbe6ec', '#a99be0', '#5b4f8f', '#ff8fb8', '#d8dcf0', '#4fe8c4', '#ff7db4'),
  cables: T('#3a4488', '#2a3168', '#161a3c', '#ff3fa0', '#8d9bd6', '#22e2f5', '#ff3fa0'),
  slop: T('#ff9ad1', '#8a4bf0', '#43207a', '#ffd23f', '#c9b6ff', '#7cff5b', '#ff4fd8'),
  train: T('#d8483c', '#47548a', '#1f2748', '#ffc928', '#a3b0da', '#ffa23a', '#22e2f5'),
  vc: T('#efc04c', '#8f2444', '#43122a', '#1fae70', '#ffe7a6', '#ffcf4a', '#ff4f6d'),
  cloud: T('#fff3e2', '#86acf0', '#44639f', '#ff9a62', '#dbe8ff', '#7fe3ff', '#ffb46a'),
  core: T('#e9ebf4', '#3a3d4c', '#15161e', '#ff3040', '#9fa5b8', '#c9f4ff', '#ff3a48'),
};
/** Цвета опасности и порядка одинаковы везде: их читают на бегу. */
export const SIGN = { danger: '#ff3040', warn: '#ffb020', go: '#4dff9a', yellow: '#ffc928', ink: '#1c2147', white: '#f6f7ff', rubber: '#2b3056', wood: '#c08a52', woodDark: '#8a5a33' } as const;

const cache = new Map<string, THREE.Color>();
/** Общий линейный цвет по строке: только читать. */
export function hue(c: string): THREE.Color {
  let v = cache.get(c);
  if (!v) { v = new THREE.Color(c); cache.set(c, v); }
  return v;
}
