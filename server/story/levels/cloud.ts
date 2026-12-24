/** Сценарий уровня «Счёт за облако»: причал, три маяка, гроза, отмена подписки и охота на кита. */
import type { LevelScript } from '../api';
import { BEACONS } from './cloud/beacons';
import { BILLING } from './cloud/billing';
import { Architect, Invoice } from './cloud/folk';
import { HUNT } from './cloud/hunt';
import { PIER } from './cloud/pier';
import { STORM } from './cloud/storm';
import { Whale } from './cloud/whale';

export const script: LevelScript = {
  sections: [PIER, BEACONS, STORM, BILLING, HUNT],
  brains: { 'cloud:invoice': () => new Invoice(), 'cloud:architect': () => new Architect(), 'cloud:bill': () => new Whale() },
};
