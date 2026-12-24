/**
 * Гибель Генеральной, 8 секунд: ужас → сама себе ставит «ОТКАЗ» в лоб → плывёт → рассыпается вихрем отказов;
 * улыбка висит в воздухе дольше всех, потом падает и разбивается.
 */
import * as THREE from 'three';
import { clamp01, ease } from '../../../../gfx/kit';
import { J } from '../../../mobs/people/pose';
import { GROWN, seg } from './paint';
import type { General } from './view';

export const DEATH = 8.4;
const HIT = 2.3, FALL = 6.5, v = new THREE.Vector3();
const raise0 = (T: number) => seg(0.4, 1.2, T);
const at = (was: number, T: number, x: number) => was < x && T >= x;

export function dying(g: General, dt: number, T: number): void {
  const { pose: p, t, right: R, left: L, scene } = g, was = T - dt, f = g.frame!, hips = f.p[0], lean = f.p[1], k = 1 - seg(0, 0.6, T), stand = -0.1;
  // Доворачивается к зрителю: у каждого игрока улыбка повиснет лицом к нему.
  const want = Math.atan2(f.x - f.eye.x, f.z - f.eye.z), yaw = g.root.rotation.y; g.root.rotation.y = yaw + Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * (1 - Math.exp(-2.4 * dt * raise0(T)));
  // Из любой позы выпрямляется.
  const h = hips * k + stand * (1 - k), raise = seg(0.8, 1.7, T), down = seg(HIT - 0.14, HIT, T), woozy = seg(HIT + 0.15, HIT + 0.7, T) * (1 - seg(5.4, 6.2, T)), a = t * 2.6;
  p.hipsAdd((0.4 * f.p[2] * k) / 6 + Math.sin(a) * 0.05 * woozy, h / 6 - woozy * 0.05, 0).add(J.hips, -lean * 0.6 * k + Math.sin(a) * 0.1 * woozy, 0, Math.cos(a) * 0.1 * woozy).add(J.spine, -lean * 0.35 * k + 0.14 * raise * (1 - down), 0, Math.cos(a + 0.6) * 0.13 * woozy).add(J.chest, 0.1 * raise * (1 - down) - 0.12 * down * (1 - woozy), 0, 0);
  p.add(J.head, 0.34 * raise * (1 - down) - 0.05 + 0.3 * down * Math.exp(-Math.max(0, T - HIT) * 5) + Math.sin(a + 1) * 0.16 * woozy, 0, Math.cos(a + 1) * 0.24 * woozy);
  for (const s of [0, 1] as const) p.foot(s, (s ? 1 : -1) * (0.045 + 0.03 * woozy), 0, s ? -0.05 : 0.04, 0, (s ? -1 : 1) * 0.15);
  // Правая: печать взлетает над головой, дрожит и бьёт в лоб. Левая хватается за грудь, потом висит.
  const shiver = Math.sin(t * 47) * 0.12 * raise * (1 - down); R.set(2.6 + shiver, 6 + h, -2.6).lerp(v.set(1.2 + shiver, 14.2, -2.4), raise).lerp(v.set(0.25, 11.4 + h, -2.5), down).lerp(v.set(3.3 + Math.sin(a) * 0.8, 4.6, -1.2), seg(HIT + 0.35, HIT + 1.1, T));
  L.set(-1.6, 7 + h, -2).lerp(v.set(-3.4 + Math.cos(a) * 0.8, 4.4, -1), seg(HIT, HIT + 0.8, T));
  g.bone('phone').scale.setScalar(1e-4); g.bone('fan').scale.setScalar(1e-4); g.fingers(dt, t); g.mood(T < HIT ? 'shock' : 'dead'); if (T > HIT && T < 5.4) for (const n of ['pupL', 'pupR']) g.bone(n).rotation.set(Math.sin(t * 9 * (n === 'pupL' ? 1 : -1)) * 0.45, Math.cos(t * 9) * 0.45, 0);
  if (at(was, T, 0.1)) g.sound('yell', 1, 1.3);
  if (at(was, T, 0.85)) g.sound('charge', 1, 1.3);
  if (at(was, T, HIT)) { const p0 = g.headAt(); g.bone('mark').scale.setScalar(1); g.sound('stamp', 1, 0.55); g.sound('slam', 1, 0.8); scene.shake(p0, 1); g.papers.burst(p0, 40, 15, 9); scene.fx.burst('confetti', new THREE.Vector3(p0[0] - 1.5, p0[1] + 1, p0[2])); }
  // Тело уходит в бумагу, вихрь поднимается от туфель к причёске.
  const gone = seg(3.7, 5.9, T); g.u.uGhost.value = gone * 2.7; if (gone > 0.9) g.bone('hips').scale.setScalar(1);
  if (T > 3.2 && T < 6.1) { const n = Math.floor(T * 100) - Math.floor(was * 100); g.papers.swirl(f.x, f.z, f.y + 0.6 + seg(3.2, 5.8, T) * 14.2 * GROWN, (2.9 + Math.sin(T * 3) * 0.7) * GROWN, n); if (Math.floor(T * 5) !== Math.floor(was * 5)) { g.sound('throw', 0.8, 0.5 + (T - 3) * 0.25, [f.x, f.y + 5, f.z]); scene.shake([f.x, f.y, f.z], 0.3); } }
  if (T > 3.6 && T < 7.6 && Math.floor(T * 6) !== Math.floor(was * 6)) scene.fx.burst('confetti', v.set(f.x - 3 - Math.random() * 9, f.y + 6 + Math.random() * 8, f.z + (Math.random() - 0.5) * 18));
  // Чеширская улыбка: растёт, покачивается, роняет себя на пол.
  const mouth = g.face.mouth.mesh, fall = clamp01((T - FALL) / 0.62), big = 1 + 0.7 * seg(4.6, 6, T), drop = ease.in(fall) * 10.6, over = Math.max(0, T - FALL - 0.62), hop = Math.abs(Math.sin(over * 9)) * 1.5 * Math.exp(-over * 3.4);
  mouth.scale.setScalar(big); g.mouthY = -0.058 * (big - 1) + Math.sin(T * 5) * 0.02 * gone - (drop - hop) / 6; mouth.position.z = 0.17 * (big - 1); mouth.rotation.z = fall * 0.35 + over * 0.2 * Math.exp(-over);
  g.mouthU.uGhost.value = seg(7.5, 8.1, T) * 2.7;
  if (at(was, T, FALL + 0.62)) { const p0 = [f.x - 1, f.y, f.z] as const; g.sound('glass', 1, 0.8, [...p0]); g.sound('coin', 0.9, 0.7, [...p0]); scene.shake([...p0], 0.6); g.papers.burst([...p0], 30, 8, 7); }
  if (gone >= 1) for (const n of ['mark', 'mask']) g.bone(n).scale.setScalar(1e-4);
}
