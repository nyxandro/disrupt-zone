/** Живость этажей HR: салют и снег, табло очереди, подглядывающая Генеральная, кресло, мелкая живность и отклики на сценарий. */
import * as THREE from 'three';
import type { V3 } from '../../../../shared/protocol';
import { BOSS } from '../../../../shared/story/levels/hr/mobs';
import { ATRIUM, OFFICE } from '../../../../shared/story/levels/hr/plan';
import type { WorldView } from '../../../contracts';
import { damp } from '../../../gfx/kit';
import type { LevelLife, LevelScene, MobFrame } from '../../contracts';
import { General } from './boss/view';
import { crowd } from './crowd';
import { SALUTE, fireworks } from './fireworks';
import { drawBoard } from './props/back';
import { SNOW } from './sky';
import { STATE, resetState } from './state';
import { Throne } from './throne';

const LAST = 9_999_999;
/** Ходит за окнами кабинета, пока отряд в атриуме: постоит у одного, посмотрит вниз, протопает к другому. */
const WINDOWS = [-1.5, 23.5] as const, STAY = 6.5, WALK = 6;

export function hrLife(s: LevelScene, view: WorldView): LevelLife {
  resetState();
  const root = new THREE.Group(), throne = new Throne(s), bits = crowd(), salute = fireworks(), eye = new THREE.Vector3(), v = new THREE.Vector3(), { fx, audio } = s;
  // Она же, но без щита и печатей: та же лепка, вторая копия стоит только косточек.
  const ghost = new General(s, true); ghost.root.visible = false;
  root.name = 'hr-life'; root.add(throne.root, salute, ghost.root, ...bits.flatMap((b) => b.mesh)); s.scene.add(root);
  const p: [number, number, number, number, number, number, number, number] = [-0.2, 0.3, 0, 2.7, 4.6, -2.6, -2.6, -2.6], f: MobFrame = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, speed: 0, hp: 1, act: 0, actTime: 0, flags: 0, p, eye };
  const pose = (lean: number, sway: number, r: V3, lx: number, lz: number) => { p[1] = lean; p[2] = sway; p[3] = r[0]; p[4] = r[1]; p[5] = r[2]; p[6] = lx; p[7] = lz; };
  let peek = 0, peeking = false, office = false, door = false, duck = 0, counting = -1, boardAt = 0, ticks = 0, now = 0, party = 0;
  const act = (a: number, dt: number) => { if (f.act !== a) { f.act = a; f.actTime = 0; } else f.actTime += dt; };
  /** Из-за стекла приёмной: вырастает по грудь, водит глазами, уходит. */
  const hall = (dt: number, t: number) => { f.x = -73.4; f.z = -4.5; f.y = -30 + peek * 14.4; f.yaw = -Math.PI / 2; f.speed = 0; pose(0.24, Math.sin(t * 0.9) * 0.6, [2.4, 8.6, -2.6], -2.7, -3.4); act(BOSS.TALK, dt); };
  /** Она выше окон, поэтому стоит ниже пола: снизу, из атриума, видно плечи и лицо. Дверь открылась — приседает и уходит за стол. */
  const balcony = (dt: number, t: number) => {
    const L = 2 * (STAY + WALK), u = t % L, back = u > L / 2, w = u % (L / 2), go = Math.max(0, w - STAY) / WALK, from = back ? WINDOWS[1] : WINDOWS[0], to = back ? WINDOWS[0] : WINDOWS[1], turn = Math.min(1, go * 9, (1 - go) * 9) * (go > 0 ? 1 : 0);
    f.x = OFFICE.x0 + 4.8; f.y = OFFICE.y - 9.8 - duck * 16; f.z = from + (to - from) * go; f.speed = go > 0 ? Math.abs(to - from) / WALK : 0; f.yaw = Math.PI / 2 + turn * (back ? -1 : 1) * (Math.PI / 2);
    // У окна грозит печатью.
    const shake = go === 0 && w > 1.5 && w < 4.5; pose(go > 0 ? 0.08 : 0.5, 0, [2.4, shake ? 9.4 + Math.sin(t * 9) * 0.5 : 4.6, -1.3], -2.3, -1.2); act(shake ? BOSS.SUMMON : BOSS.TALK, dt);
  };
  const board = (n: number, hot: boolean) => drawBoard(n, hot);
  /** Бесконечную приёмную видно только из приёмной и архива. */
  const endless = view.group.children.filter((o) => o.name === 'hr-crowd' || o.name === 'hr-lamps' || o.name === 'hr-endless');
  const far = (p: V3) => Math.hypot(p[0] - eye.x, p[1] - eye.y, p[2] - eye.z);
  return {
    update(dt, t, camera) {
      now = t; eye.setFromMatrixPosition(camera.matrixWorld); SNOW.uTime.value = SALUTE.uTime.value = t;
      { const near = eye.x < -29 && eye.z < 9 && eye.z > -39 && eye.y < 8; for (const o of endless) o.visible = near; }
      throne.update(dt); for (const b of bits) b.update(t, eye); salute.visible = eye.z < -20 ? eye.x > -31 : true;
      // Табло мотает очередь: сперва нехотя, потом миллионами.
      if (counting >= 0) { counting += dt; if (t > boardAt) { boardAt = t + 0.09; const k = Math.min(1, counting / 25); board(Math.min(LAST - 18, Math.floor(17 + (LAST - 40) * k ** 4 + Math.random() * 9)), true); if ((ticks = (ticks + 1) % 3) === 0 && far([-49, 4, -15]) < 26) audio.play('useTick', { at: [-49, 4.5, -15.6], vol: 0.25, pitch: 1 + k }); } }
      peek = damp(peek, peeking ? 1 : 0, peeking ? 3.2 : 4.5, dt);
      const inAtrium = !office && eye.x > ATRIUM.x0 && eye.x < ATRIUM.x1 - 0.5 && eye.z > ATRIUM.z0 && eye.y > -3, show = peek > 0.02 || inAtrium; ghost.root.visible = show;
      duck = damp(duck, door ? 1 : 0, 3, dt);
      if (show) { if (peek > 0.02) hall(dt, t); else balcony(dt, t); ghost.root.position.set(f.x, f.y, f.z); ghost.update(dt, t, f); }
      if (party > 0) { party -= dt; if (Math.random() < dt * 16) fx.burst('confetti', v.set(eye.x + (Math.random() - 0.5) * 16, eye.y + 2 + Math.random() * 5, eye.z + (Math.random() - 0.5) * 16)); }
    },
    cue(what, o) {
      const at = o.p, n = o.n ?? 0;
      switch (what) {
        case 'bell': audio.play('coin', { at: [-49, 1.4, 26.6], vol: 1, pitch: 1.5 }); fx.burst('confetti', v.set(-49, 2, 26.6)); return;
        case 'gate': audio.play('sparks', { at: [-49, 2, 15], vol: 1 }); for (const x of [-55, -52, -49, -46, -43]) fx.burst('land', v.set(x, 1.2, 15), '#ff4f96'); return;
        case 'board': counting = -1; board(n, n >= LAST); if (n >= LAST) { audio.play('win', { vol: 0.5 }); party = 2.2; } return;
        case 'count': counting = 0; return;
        case 'peek': peeking = n > 0; if (peeking) { audio.play('bossRoar', { at: [-70, 4, -4], vol: 0.55, pitch: 1.4 }); s.shake([-60, 1, -4], 0.6); } return;
        case 'scan': audio.play('laser', { at: [-20.4, 1.5, -11.6], vol: 0.8, pitch: 1.4 }); fx.burst('spawn', v.set(-20.4, 1.6, -11.8), '#4dff9a'); return;
        case 'tube': if (at) { audio.play('launch', { at, vol: 0.8, pitch: 0.7 }); fx.burst('spawn', v.set(at[0], at[1] + 1, at[2]), '#3cecc4'); } return;
        case 'pressure': audio.play('lift', { at: [ATRIUM.cx, 1, ATRIUM.cz], vol: 1 }); for (let i = 0; i < 4; i++) fx.burst('land', v.set(ATRIUM.cx + (i % 2 ? 3 : -3), 0.4, ATRIUM.cz + (i > 1 ? 3 : -3)), '#d6fff2'); return;
        case 'chair': office = true; if (n < 0) STATE.crack.fill(-1); throne.cue(n); return;
        case 'ring': if (n) audio.play('alarm', { vol: 0.35, pitch: 1.7 }); return;
        case 'crack': if (at) { STATE.crack[n] = now; audio.play('propBreak', { at, vol: 1, pitch: 0.6 }); s.shake(at, 0.5); for (let i = 0; i < 5; i++) fx.burst('land', v.set(at[0] + (Math.random() - 0.5) * 6, at[1] + 0.1, at[2] + (Math.random() - 0.5) * 6), '#ffcf9a'); } return;
        case 'fall': if (at) { audio.play('slam', { at, vol: 1, pitch: 0.7 }); s.shake(at, 0.8); s.physics.debris('bolt', [at[0], at[1] + 0.3, at[2]], [0, 5, 0], 10); } return;
        case 'won': party = 7; return;
      }
    },
    switched(id, on) { if (id === 'e_door') { door = on; if (on) office = false; } },
    dispose() {
      s.scene.remove(root); ghost.dispose(); salute.geometry.dispose(); (salute.material as THREE.Material).dispose(); for (const b of bits) for (const m of b.mesh) m.dispose();
    },
  };
}
