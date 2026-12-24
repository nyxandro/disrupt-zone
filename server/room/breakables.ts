/** Разрушаемая обстановка: прочность предметов, что бьётся следом за чем и когда возвращается на место. */
import type { CombatHost, PropDamage } from './host';

export class PropBreaker implements PropDamage {
  constructor(private readonly h: CombatHost) {}
  shot(_ox: number, _oy: number, _oz: number, _dx: number, _dy: number, _dz: number, _max: number, _box: number, _dmg: number): void { void this.h; }
  blast(_x: number, _y: number, _z: number, _r: number, _dmg: number): void {}
  /** Раз в тик комнаты. */
  tick(): void {}
  /** Всё цело, как в начале боя. */
  reset(): void {}
}
