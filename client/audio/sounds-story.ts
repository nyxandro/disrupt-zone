/** Звуки прохождения: мобы, боссы, механизмы. */
import type { SoundDef } from './catalog';
import type { StorySound } from '../contracts';
import { BODY_SOUNDS } from './sounds-body';
import { UI_SOUNDS } from './sounds-ui';
import { WEAPON_SOUNDS } from './sounds-weapons';

const base: Record<string, SoundDef> = { ...WEAPON_SOUNDS, ...BODY_SOUNDS, ...UI_SOUNDS };
const as = (id: string) => base[id];

export const STORY_SOUNDS: Record<StorySound, SoundDef> = {
  mobSpawn: as('respawn'), mobHit: as('hitmarker'), mobCrit: as('headshot'), shieldHit: as('impactWall'), shieldBreak: as('glass'), mobDie: as('death'),
  bugBite: as('hitKeyboard'), virusHop: as('jump'), virusSplit: as('splat'), botShot: as('shot0'), turretShot: as('shot2'), trollShot: as('shot2'), spam: as('captcha'), stamp: as('impactWall'),
  coin: as('uiClick'), bomb: as('explosion'), yell: as('tilt'), charge: as('swingHeavy'), bossRoar: as('explosion'), bossHit: as('hitKeyboard'), bossDie: as('explosion'),
  slam: as('explosion'), shock: as('shot2'), laser: as('captcha'),
  gate: as('land'), lever: as('uiClick'), useTick: as('uiHover'), useDone: as('go'), lift: as('land'), launch: as('jump'), railOn: as('draw'), railOff: as('jump'), jetOn: as('swing'),
  alarm: as('countdown'), checkpoint: as('streak'), goal: as('uiClick'), down: as('sad'), revive: as('respawn'), ammo: as('reloadEnd'), propHit: as('impactWall'), propBreak: as('glass'), sparks: as('dry'),
};
