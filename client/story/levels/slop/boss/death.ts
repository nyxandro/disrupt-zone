/**
 * Прощание Шестипалого, девять с половиной секунд: лишний палец отлетает и уползает, рука встаёт, пересчитывает пальцы —
 * ровно пять! — прыгает от счастья в колодец и тонет в нём, показывая большой палец, как положено терминатору.
 */
import * as THREE from 'three';
import { SIXTH, SIZE } from '../../../../../shared/story/levels/slop/hand';
import { ARENA } from '../../../../../shared/story/levels/slop/spots';
import { clamp01, damp, ease } from '../../../../gfx/kit';
import type { MobFrame } from '../../../contracts';
import { SLEEVE, SLEEVES, joint, pushFinger, setPalm } from './rig';
import type { HandView } from './view';

const v = new THREE.Vector3(), w = new THREE.Vector3(), m = new THREE.Matrix4(), id = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
/** Секунды сцен: отлетел, посчитал, обрадовался, прыгнул, тонет. */
const RISE = 0.9, COUNT = 1.1, STEP = 0.32, JOY = 2.9, HOP = 3.5, LAND = 4.35, END = 9.6;
const wave = (k: number) => k * k * (3 - 2 * k);

export class Farewell {
  readonly seconds = END;
  private t = 0; private said = 0; private splash = false; private hopped = false; private quiet = 0;
  private readonly tilt: number; private readonly lift: number;
  private readonly at = new THREE.Vector3(); private readonly tip = new THREE.Matrix4();
  private readonly well = new THREE.Vector3(); private placed = false;

  constructor(private readonly h: HandView) {
    // Откуда начинаем: рука лежит, как её застал последний кадр.
    const p = h.palm.elements; this.tilt = Math.atan2(-p[6], p[5]); this.lift = p[13];
    this.at.setFromMatrixPosition(h.mats[joint(SIXTH, 0)]);
    const at = h.where(joint(SIXTH, 0)), a: [number, number, number] = [at.x, at.y, at.z];
    h.scene.fx.burst('confetti', at.clone()); h.scene.fx.burst('spawn', at.clone(), '#b6ff3a'); h.scene.audio.play('mugBreak', { at: a, pitch: 0.5 }); h.scene.audio.play('launch', { at: a, pitch: 0.8 }); h.scene.shake(a, 0.8);
    h.rings.visible = true; h.skin.u.uAct.value = 0;
  }

  update(dt: number, t: number, f: MobFrame): void {
    this.t += dt; const { h } = this, T = this.t;
    if (!this.placed) { this.placed = true; this.well.set(ARENA.x - f.x, 0, ARENA.z - f.z).applyAxisAngle(v.set(0, 1, 0), -f.yaw).divideScalar(SIZE); }
    const up = ease.back(clamp01((T - 0.25) / (RISE - 0.25))), hop = clamp01((T - HOP) / (LAND - HOP)), sink = clamp01((T - LAND - 0.7) / (END - LAND - 1.1));
    const joy = T > JOY && T < HOP ? Math.abs(Math.sin((T - JOY) * 10.5)) * 1.3 : 0, shake = T < 0.5 ? Math.sin(T * 60) * 0.16 * (1 - T * 2) : 0;
    // После прыжка наклоняется так, чтобы большой палец смотрел точно вверх.
    // Лежала — встала на манжету — в прыжке — в колодце, по запястье, потом глубже.
    let y = this.lift + (2.05 - this.lift) * up + joy; if (hop > 0) y = 2.05 + (0.9 - 2.05) * hop + 26 * hop * (1 - hop); y -= sink ** 1.3 * 9.6; if (T > LAND) y += Math.exp(-(T - LAND) * 3) * Math.sin((T - LAND) * 12) * 0.7;
    const lean = this.tilt * (1 - up) - (hop > 0 && hop < 1 ? Math.sin(hop * Math.PI) * 0.5 : 0) + shake - (T > LAND ? 0.95 * wave(clamp01((T - LAND) / 0.5)) : 0), roll = shake * 0.6 + Math.sin(T * 6) * 0.05;
    setPalm(h.palm, lean, y, (1.35 + Math.sin(T * 2.3) * 0.2 * (1 - hop)) * up, roll, joy > 0 ? -joy * 0.05 : 0);
    if (hop > 0) { h.palm.elements[12] += this.well.x * wave(hop); h.palm.elements[14] += this.well.z * wave(hop); }
    h.mats[0].copy(h.palm);
    // Пальцы: растопырились, загибаются по счёту, салютуют, кулак с большим вверх.
    const n5 = Math.floor((T - COUNT) / STEP) + 1, thumb = T > LAND - 0.25;
    for (let n = 0; n < 5; n++) {
      const down = T > COUNT && T < JOY - 0.15 && n < n5, k = h.curl[n], a = thumb ? (n ? 1.35 : -0.28) : down ? 1.25 : -0.05, b = thumb ? (n ? 1.6 : -0.12) : down ? 1.4 : 0.1, d = thumb ? (n ? 1.0 : -0.1) : down ? 0.9 : 0.06, r = thumb ? 9 : 17;
      k[0] = damp(k[0], a, r, dt); k[1] = damp(k[1], b, r, dt); k[2] = damp(k[2], d, r, dt); pushFinger(h.palm, n, k, h.mats); h.ring(n, 1);
    }
    if (T > COUNT && n5 > this.said && this.said < 5) { this.said++; const p = h.where(joint(this.said - 1, 2)); h.scene.audio.play('useDone', { at: [p.x, p.y, p.z], vol: 1, pitch: 0.85 + this.said * 0.13 }); h.scene.fx.burst('confetti', p); }
    if (T > JOY && !this.hopped) { this.hopped = true; const p = h.heart(); h.scene.audio.play('clap', { at: p }); h.scene.audio.play('win', { at: p, vol: 0.7, pitch: 0.8 }); }
    if (T > LAND && !this.splash) { this.splash = true; const p = h.where(0, 0, -1, 0); h.scene.audio.play('soaked', { at: [p.x, p.y, p.z], pitch: 0.4 }); h.scene.shake([p.x, p.y, p.z], 0.7); for (let i = 0; i < 9; i++) h.scene.fx.burst(i % 3 ? 'spawn' : 'land', v.set(p.x + Math.sin(i * 0.7) * 4, p.y + 0.5, p.z + Math.cos(i * 0.7) * 4), ['#ff4fc3', '#b6ff3a', '#5ff2ff'][i % 3]); }
    if (T > LAND) { this.quiet -= dt; if (this.quiet < 0) { this.quiet = 0.16; v.set(this.well.x, 0, this.well.z).applyMatrix4(h.inner.matrixWorld); h.scene.fx.burst(Math.random() < 0.5 ? 'soaked' : 'spawn', w.set(v.x + (Math.random() - 0.5) * 7, ARENA.y + 0.3, v.z + (Math.random() - 0.5) * 7), ['#ff4fc3', '#b6ff3a', '#5ff2ff', '#ffd23f'][Math.floor(Math.random() * 4)]); } }

    // Рукава больше нет, лицо живёт: ужас, счёт, счастье, слеза.
    for (let i = 0; i < SLEEVES; i++) h.mats[SLEEVE + i].makeScale(0, 0, 0).setPosition(this.well.x, -30, this.well.z);
    const happy = T > JOY; h.lid = damp(h.lid, T < COUNT ? 1.08 : happy ? (sink > 0.02 ? 0.5 : 0.1) : 0.8, 12, dt); h.mouth = damp(h.mouth, T < COUNT ? 1 : happy ? (sink > 0.02 ? 0.35 : 1.05) : 0.3, 12, dt); h.brow = damp(h.brow, T < COUNT ? 1 : happy ? 0.7 : -0.2, 10, dt); h.talk = happy && T < HOP ? 0.3 : 0; h.stalk = damp(h.stalk, T > LAND ? 0.7 : 0.9, 8, dt);
    w.copy(f.eye); w.x -= f.x; w.y -= f.y; w.z -= f.z; w.applyAxisAngle(v.set(0, 1, 0), -f.yaw).divideScalar(SIZE); if (T > COUNT && T < JOY) w.set(0, 30, -30); h.features(t, w.clone(), T < COUNT ? 1 : 0, 0);

    // Лишний палец кувыркается, шлёпается и ползёт прочь гусеницей.
    const air = clamp01(T / 1.05), crawl = Math.max(0, T - 1.5), b = [Math.sin(t * 9) * 0.35 + 0.1, Math.sin(t * 9 + 1.4) * 0.5 + 0.2, Math.sin(t * 9 + 2.8) * 0.4];
    pushFinger(id, SIXTH, b, h.mats); this.tip.copy(h.mats[joint(SIXTH, 0)]).invert();
    const lx = this.at.x + 1.4 * air, ly = this.at.y * (1 - air) + 0.75 * air + 22 * air * (1 - air), lz = this.at.z + 3.4 * air + crawl * 0.3;
    m.compose(v.set(lx, ly + Math.abs(Math.sin(t * 9)) * 0.12 * Math.min(1, crawl), lz), q.setFromEuler(e.set(air < 1 ? T * 13 : 1.5 + Math.sin(t * 9) * 0.18, air < 1 ? T * 5 : 0.2, 0)), v.clone().set(1, 1, 1)).multiply(this.tip);
    for (let j = 0; j < 3; j++) h.mats[joint(SIXTH, j)].premultiply(m);
    h.sixSkin.u.uSix.value = 0.6; h.sixSkin.u.uGone.value = clamp01((T - 7.6) / 1.6);
    h.skin.u.uGone.value = h.gear.u.uGone.value = clamp01((T - END + 0.9) / 0.85); if (T > END - 0.9) h.rings.visible = false;
  }
}
