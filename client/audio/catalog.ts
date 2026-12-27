/** Полный каталог разовых звуков: рецепт, громкость, дальность. */
import type { SoundId } from '../contracts';
import type { Recipe } from './render';
import { BODY_SOUNDS } from './sounds-body';
import { CRUMB_SOUNDS } from './sounds-crumbs';
import { HORSE_SOUNDS } from './sounds-horse';
import { STORY_SOUNDS } from './sounds-story';
import { UI_SOUNDS } from './sounds-ui';
import { WEAPON_SOUNDS } from './sounds-weapons';

export interface SoundDef extends Recipe {
  /** Целевая громкость самого громкого места, дБ. Весь баланс игры — в этих числах. */
  db: number;
  /** До какого расстояния звук слышен в полную силу, м. */
  ref: number;
  /** Сколько вариаций отрисовать. */
  vars?: number;
  /** Случайный разброс высоты при каждом проигрывании, доли. */
  jitter?: number;
  /** Не чаще, чем раз в столько секунд: девять дробинок в одну стену — это один шлепок погромче. */
  gap?: number;
}

export const SOUNDS: Record<SoundId, SoundDef> = { ...WEAPON_SOUNDS, ...HORSE_SOUNDS, ...BODY_SOUNDS, ...UI_SOUNDS, ...CRUMB_SOUNDS, ...STORY_SOUNDS };
/** Нужные всем и всегда; звуки прохождения готовятся отдельно, кроме ящика с токенами и битой мебели: они есть и на аренах. */
export const ARENA_SOUND_IDS = [...Object.keys({ ...WEAPON_SOUNDS, ...HORSE_SOUNDS, ...BODY_SOUNDS, ...UI_SOUNDS, ...CRUMB_SOUNDS }), 'ammo', 'propHit', 'propBreak', 'sparks'] as SoundId[];
