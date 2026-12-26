/** Модели оружия и снарядов. Начало координат — рукоять, ствол в −Z, верх +Y, метры. */
import { W } from '../../shared/weapons';
import type { TeamId } from '../../shared/config';
import type { BuildProjectileModel, BuildWeaponModel, WeaponModel } from '../contracts';
import { setForgeTime } from './models/forge';
import { tokenGun } from './models/token';
import { halluGun } from './models/hallu';
import { railGun } from './models/rail';
import { diffuserGun } from './models/diffuser';
import { coolerGun } from './models/cooler';
import { keyboard } from './models/melee';
import { darioletGun } from './models/dariolet';
import { buildFlying } from './models/projectiles';

function make(weapon: number, team: TeamId, fp: boolean): WeaponModel {
  switch (weapon) {
    case W.TOKEN: return tokenGun(team, fp);
    case W.HALLU: return halluGun(team, fp);
    case W.RAIL: return railGun(team, fp);
    case W.DIFFUSER: return diffuserGun(team, fp);
    case W.COOLER: return coolerGun(team, fp);
    case W.KEYBOARD: return keyboard(team, fp);
    case W.DARIOLET: return darioletGun(team, fp);
    default: throw new Error(`WEAPON_MODEL_UNKNOWN: нет модели оружия с номером ${weapon}`);
  }
}

/** Та же модель, но без приклада: от первого лица он торчал бы сквозь глаз. */
export const buildFirstPersonModel: BuildWeaponModel = (weapon, team) => finish(weapon, team, true);
export const buildWeaponModel: BuildWeaponModel = (weapon, team) => finish(weapon, team, false);

function finish(weapon: number, team: TeamId, fp: boolean): WeaponModel {
  const m = make(weapon, team, fp), inner = m.update;
  m.root.name = `weapon${weapon}`;
  // Радуга на всех стволах идёт от одних часов.
  m.update = (dt, t, s) => { setForgeTime(t); inner.call(m, dt, t, s); };
  return m;
}

export const buildProjectileModel: BuildProjectileModel = (kind) => buildFlying(kind);
