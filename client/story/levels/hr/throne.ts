/** Кресло Генеральной: стёганый трон на колёсиках. Отвёрнуто к окну, разворачивается к гостям, откатывается к окну, когда она встаёт. */
import * as THREE from 'three';
import { BOSS_Z } from '../../../../shared/story/levels/hr/mobs';
import { OFFICE, SEAT_X } from '../../../../shared/story/levels/hr/plan';
import { Spring } from '../../../gfx/kit';
import { Builder, instantiate } from '../../../world/props/build';
import * as F from '../../../world/props/forms';
import type { LevelScene } from '../../contracts';
import { C, X90, Z90, neonSmile, ringForm, tag } from './props/kit';
import { STATE } from './state';

/** Кресло лепится под рост позы, поэтому растёт вместе с хозяйкой. */
const X = SEAT_X, SEAT_Y = 2.95;
/** Куда откатывается, когда она встаёт: спинкой до самого окна. */
const ROLL = 3.1, ROLL_SEC = 0.7;
function build(): THREE.Group {
  const b = new Builder(12, 0.75), velvet = '#a81c56', deep = '#7c0f3c';
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + 0.3; b.in(0, 0, 0, [0, a, 0], () => { b.tube([[0, 0.75, 0], [0, 0.62, 1.2], [0, 0.42, 2.2]], 0.17, C.gold, { seg: 8, rad: 8, f: 'metal' }); b.cyl(0.24, 0.24, 0.3, C.ink, 0, 0.24, 2.25, { r: Z90, seg: 18 }); b.cyl(0.1, 0.1, 0.34, C.gold, 0, 0.24, 2.25, { r: Z90, seg: 12, f: 'metal' }); }); }
  b.cyl(0.24, 0.3, 1.8, C.gold, 0, 1.3, 0, { seg: 18, f: 'metal' }); b.cyl(0.6, 0.4, 0.3, C.plum, 0, 2.1, 0, { seg: 20 });
  b.puff(4.9, 1.0, 4.2, velvet, 0, SEAT_Y - 0.42, 0.15, { p: 4.2, seg: 7, f: 'soft' }); b.add(ringForm(1, 0.045, 44, 6), C.gold, 0, SEAT_Y - 0.75, 0.15, { r: X90, s: [2.42, 2.08, 1.6], f: 'metal' });
  // Спинка сердцем: стёжка с пуговицами, золотой кант, корона.
  const shape = new THREE.Shape(); shape.moveTo(-2.3, 0); shape.bezierCurveTo(-2.9, 3, -3.5, 6.2, -2.7, 8.1); shape.bezierCurveTo(-2.1, 9.4, -0.6, 9.5, 0, 8.4); shape.bezierCurveTo(0.6, 9.5, 2.1, 9.4, 2.7, 8.1); shape.bezierCurveTo(3.5, 6.2, 2.9, 3, 2.3, 0); shape.closePath();
  const back = F.form('hr-throne', () => new THREE.ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: true, bevelSize: 0.22, bevelThickness: 0.24, bevelSegments: 4, curveSegments: 14 })), edge = shape.getPoints(16).map((p) => [p.x * 1.075, p.y * 1.03 - 0.1, 0.25] as const);
  b.in(0, SEAT_Y - 0.2, 1.7, [0.07, 0, 0], () => {
    b.add(back, velvet, 0, 0, 0, { f: 'soft' }); b.tube(edge.slice(0, -1), 0.13, C.gold, { seg: 110, rad: 7, f: 'metal' });
    for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) { const x = (i - 2 + (j % 2) * 0.5) * 1.05, y = 1.1 + j * 1.02; if (Math.abs(x) > 2.35 || (y > 7.6 && Math.abs(x) < 0.6)) continue; b.puff(0.95, 0.98, 0.3, j % 2 ? velvet : '#b8225f', x, y + 0.5, -0.26, { p: 2.6, seg: 3, f: 'soft' }); b.puff(0.17, 0.17, 0.14, C.gold, x + 0.52, y, -0.34, { p: 2.1, seg: 2, f: 'metal' }); }
    // Сзади — неоновая улыбка и табличка: это видят от двери.
    b.in(0, 5.1, 0.78, [0, 0, 0], () => { b.cyl(2.05, 2.05, 0.1, deep, 0, 0, 0, { r: X90, seg: 40, f: 'soft' }); neonSmile(b, 1.8, 0, 0, 0.12, C.neon, 2.5); b.lamp(ringForm(2.02, 0.05, 48, 6), '#ffb45a', 2.2, 0, 0, 0.08); tag(b, 's5', 3.1, 0, -2.75, 0.1); });
    b.in(0, 8.9, 0.25, [0, 0, 0], () => { b.cyl(0.95, 0.82, 0.42, C.gold, 0, 0.1, 0, { seg: 24, f: 'metal' }); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; b.cyl(0.02, 0.2, 0.75, C.gold, Math.cos(a) * 0.86, 0.6, Math.sin(a) * 0.86, { seg: 8, f: 'metal' }); b.puff(0.24, 0.24, 0.24, i % 2 ? C.hot : C.teal, Math.cos(a) * 0.86, 1.05, Math.sin(a) * 0.86, { p: 2.1, seg: 3, f: 'gloss' }); } });
  });
  for (const s of [-1, 1]) { b.tube([[s * 2.3, SEAT_Y - 0.7, 1.2], [s * 2.75, SEAT_Y + 0.4, 1.0], [s * 2.7, SEAT_Y + 0.85, 0.4], [s * 2.7, SEAT_Y + 0.9, -1.2]], 0.16, C.gold, { seg: 18, rad: 8, f: 'metal' }); b.puff(0.85, 0.5, 2.6, velvet, s * 2.7, SEAT_Y + 1.1, -0.2, { p: 3.4, seg: 4, f: 'soft' }); }
  return instantiate(b.bake());
}

/** n = −1 — отвёрнуто, 0 — крутится к гостям, 1 — отлетает к окну, бьётся о раму и кивает. */
export class Throne {
  readonly root = build();
  private mode = -1; private t = 0; private readonly turn = new Spring(Math.PI, 26, 5.2);
  constructor(private readonly s: LevelScene) { this.root.name = 'hr-throne'; this.root.scale.setScalar(BOSS_Z); this.cue(-1); }
  cue(n: number): void {
    this.mode = n; this.t = 0; const at: [number, number, number] = [X, OFFICE.y + 4, OFFICE.cz];
    if (n < 0) { this.turn.x = Math.PI; this.turn.v = 0; STATE.spin = Math.PI; STATE.seat = 0; } else this.s.audio.play(n ? 'swingHeavy' : 'gate', { at, vol: 1, pitch: n ? 0.6 : 0.8 });
  }
  update(dt: number): void {
    const { root } = this; this.t += dt;
    if (STATE.seat > 0 && this.mode < 0) { this.turn.x = this.turn.v = 0; this.cue(STATE.seat - 1); } else if (STATE.seat === 2 && this.mode < 1) this.cue(1);
    if (this.mode === 0) STATE.spin = this.turn.update(0, Math.min(dt, 0.05)); else if (this.mode > 0) STATE.spin = this.turn.x *= Math.exp(-dt * 6);
    let x = X, tip = 0;
    if (this.mode > 0) {
      const k = Math.min(1, this.t / ROLL_SEC), after = this.t - ROLL_SEC; x += k * k * ROLL;
      if (after > 0) tip = -0.09 * Math.exp(-after * 2.6) * Math.abs(Math.sin(after * 7));
      if (after > 0 && after - dt <= 0 && this.t < 2) { const p: [number, number, number] = [x + 3, OFFICE.y + 6, OFFICE.cz]; this.s.audio.play('slam', { at: p, vol: 0.9, pitch: 0.8 }); this.s.shake(p, 0.6); this.s.fx.burst('land', new THREE.Vector3(...p), '#ffd6e2'); }
    }
    root.position.set(x, OFFICE.y, OFFICE.cz); root.rotation.set(tip, Math.PI / 2 + STATE.spin + (this.mode > 0 ? 0.1 * Math.min(1, this.t / ROLL_SEC) : 0), 0, 'YXZ');
  }
}
