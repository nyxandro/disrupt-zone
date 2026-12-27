/** Лицо: какое выражение сейчас главнее, рот под речь, потёки и вспышка попадания. */
import type { CharacterFrame, Expression, HeroRig } from '../../contracts';
import type { Ctx } from './ctx';
import { sat } from './keys';
import { Mouth } from './mouth';

export interface Mood { hurt: number; disgust: number; gloat: number; combat: number }

export class Face {
  private shown: Expression | null = null;
  readonly mouth = new Mouth();
  private open = 0; private pee = -1; private wet = -1; private flashed = 0; private sentFlash = 0;
  constructor(private readonly rig: HeroRig) {}
  reset(): void { this.shown = null; this.mouth.shut(); this.flashed = 0; }
  flash(): void { this.flashed = 1; }
  private show(e: Expression): void { if (e !== this.shown) { this.shown = e; this.rig.setExpression(e); } }
  private common(dt: number, f: CharacterFrame): void {
    if (Math.abs(f.pee - this.pee) > 0.01 || Math.abs(f.wet - this.wet) > 0.01) { this.pee = f.pee; this.wet = f.wet; this.rig.setSoak(sat(f.pee), sat(f.wet)); }
    this.flashed = Math.max(0, this.flashed - dt / 0.16);
    if (this.flashed !== this.sentFlash) { this.sentFlash = this.flashed; this.rig.setFlash(this.flashed); }
  }
  dead(dt: number, f: CharacterFrame): void {
    this.show('dead'); this.common(dt, f); this.mouth.shut();
    if (this.open !== 0) { this.open = 0; this.rig.setMouth(0); }
  }
  update(dt: number, t: number, f: CharacterFrame, c: Ctx, m: Mood): void {
    this.common(dt, f);
    if (m.hurt > 0.98) this.flashed = 1;
    const open = this.mouth.step(dt, t, c.mouth);
    if (Math.abs(open - this.open) > 0.002) { this.open = open; this.rig.setMouth(open); }
    this.show(this.pick(f, c, m));
  }
  private pick(f: CharacterFrame, c: Ctx, m: Mood): Expression {
    if (m.hurt > 0.15) return 'pain';
    if (c.face) return c.face;
    if (m.disgust > 0.1) return 'disgust';
    if (f.blind) return 'shock';
    if (f.tilt) return 'angry';
    if (m.gloat > 0) return 'laugh';
    if (f.pee > 0.35) return 'disgust';
    if (m.combat > 0.25) return 'angry';
    return f.frozen || f.boost ? 'smug' : 'idle';
  }
}
