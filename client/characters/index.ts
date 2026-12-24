/** Герой от третьего лица: модель, оружие в руках и все движения. */
import type { CreateCharacter } from '../contracts';
import { buildWeaponModel } from '../weapons/models';
import { Character } from './anim/character';
import { buildHero } from './rig';

export const createCharacter: CreateCharacter = (hero, team) => new Character(hero, team, buildHero(hero, team), buildWeaponModel);
