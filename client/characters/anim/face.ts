/** Лицо: какое выражение сейчас главнее, рот под речь, потёки и вспышка попадания. */
import type { CharacterFrame, Expression, HeroRig } from '../../contracts';
import type { Ctx } from './ctx';
import { damp, sat } from './keys';

export interface Mood { hurt: number; disgust: number; gloat: number; combat: number }

export class Face {
  private shown: Expression | null = null;
  private talkT = 0;
  private mouth = 0; private pee = -1; private wet = -1; private flashed = 0; private sentFlash = 0;
  constructor(private readonly rig: HeroRig) {}
  reset(): void { this.shown = null; this.talkT = 0; this.flashed = 0; }
  talk(seconds: number): void { this.talkT = Math.max(this.talkT, seconds); }
  flash(): void { this.flashed = 1; }
  private show(e: Expression): void { if (e !== this.shown) { this.shown = e; this.rig.setExpression(e); } }
  private common(dt: number, f: CharacterFrame): void {
    if (Math.abs(f.pee - this.pee) > 0.01 || Math.abs(f.wet - this.wet) > 0.01) { this.pee = f.pee; this.wet = f.wet; this.rig.setSoak(sat(f.pee), sat(f.wet)); }
    this.flashed = Math.max(0, this.flashed - dt / 0.16);
    if (this.flashed !== this.sentFlash) { this.sentFlash = this.flashed; this.rig.setFlash(this.flashed); }
  }
  dead(dt: number, f: CharacterFrame): void {
    this.show('dead'); this.common(dt, f); this.talkT = 0;
    if (this.mouth !== 0) { this.mouth = 0; this.rig.setMouth(0); }
  }
  update(dt: number, t: number, f: CharacterFrame, c: Ctx, m: Mood): void {
    this.common(dt, f);
    if (m.hurt > 0.98) this.flashed = 1;
    this.talkT = Math.max(0, this.talkT - dt);
    // Слоги: быстрые раскрытия, промодулированные медленными словами с паузами.
    const word = sat(Math.sin(t * 5.3) * 1.4 + Math.sin(t * 3.1 + 1) + 0.9), open = this.talkT > 0 ? word * (0.25 + 0.75 * Math.abs(Math.sin(t * 13.7) * Math.cos(t * 4.9 + 0.6))) : 0;
    const mouth = damp(this.mouth, Math.max(open, c.mouth), 28, dt);
    if (Math.abs(mouth - this.mouth) > 0.002) this.rig.setMouth(mouth);
    this.mouth = mouth;
    this.show(this.pick(f, c, m));
  }
  get talking(): boolean { return this.talkT > 0; }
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
