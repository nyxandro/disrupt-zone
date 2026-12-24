/** Все разовые звуки прохождения. Готовятся, только когда зашли в прохождение. */
import type { StorySound } from '../contracts';
import type { SoundDef } from './catalog';
import { BOSS_SOUNDS } from './sounds-boss';
import { GEAR_SOUNDS } from './sounds-gear';
import { MOB_SOUNDS } from './sounds-mobs';

export const STORY_SOUNDS: Record<StorySound, SoundDef> = { ...MOB_SOUNDS, ...BOSS_SOUNDS, ...GEAR_SOUNDS };
export const STORY_SOUND_IDS = Object.keys(STORY_SOUNDS) as StorySound[];
