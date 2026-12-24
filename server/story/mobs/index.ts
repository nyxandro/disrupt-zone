/** Мозги общих мобов прохождения по ключу. */
import type { MobBrain } from '../api';
import { Chief, Top, Trojan } from './heavy';
import { Bug, Hr, Intern, Virus } from './melee';
import { Chatbot, Drone, Spammer, Troll, Turret } from './ranged';

export const COMMON_BRAINS: Record<string, () => MobBrain> = {
  intern: () => new Intern(),
  hr: () => new Hr(),
  chief: () => new Chief(),
  virus: () => new Virus({ up: 6.6, far: 4.8, dmg: 11, pause: 0.4, split: 2 }),
  virusling: () => new Virus({ up: 5, far: 3.4, dmg: 5, pause: 0.35, split: 0 }),
  bug: () => new Bug(),
  chatbot: () => new Chatbot(),
  drone: () => new Drone(),
  trojan: () => new Trojan(),
  turret: () => new Turret(),
  troll: () => new Troll(),
  spammer: () => new Spammer(),
  top: () => new Top(),
};
