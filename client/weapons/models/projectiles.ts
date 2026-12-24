/** Летящее и бросаемое: снаряд Диффузора, кружка лучшего сотрудника и капча-граната. Сами вещи — в sixHand.ts, mug.ts и captcha.ts. */
import * as THREE from 'three';
import type { ProjectileKind } from '../../../shared/sim/projectile';
import { buildCaptcha } from './captcha';
import { deskPart } from './deskArt';
import { buildMug, MUG_MID, splash } from './mug';
import { buildSixHand } from './sixHand';
import { buildMobShot } from '../../story/mobs/shots';

type Flying = { object: THREE.Object3D; update?(dt: number, t: number): void };

export const mugMesh = (): THREE.Object3D => buildMug().object;
const way = new THREE.Vector3();
function mug(): Flying {
  const object = new THREE.Group(), spin = new THREE.Group(), m = buildMug(), wave = deskPart(splash()), last = new THREE.Vector3(1e9, 0, 0);
  m.object.position.copy(MUG_MID).negate(); m.object.add(wave); spin.add(m.object); object.add(spin);
  return { object, update(dt, t) {
    spin.rotation.x -= dt * 11; spin.rotation.y += dt * 3;
    // Кофе то выплёскивается, то догоняет кружку
    const k = 0.75 + 0.35 * Math.sin(t * 13); wave.scale.set(1, k, 1); wave.position.y = (1 - k) * 0.034;
    // Пар отстаёт от летящей кружки
    if (dt > 0) { way.subVectors(last, object.position).divideScalar(dt * 6); if (way.length() < 8) m.drift.lerp(way, 0.4); else m.drift.set(0, 0, 0); last.copy(object.position); }
  } };
}

export const captchaMesh = (): THREE.Object3D => buildCaptcha().object;
function captcha(): Flying {
  const object = new THREE.Group(), { object: body, lamp } = buildCaptcha(); object.add(body);
  let age = 0, seen = -1;
  return { object, update(dt, t) {
    // Модели берутся из запаса повторно: новый бросок — новый отсчёт.
    if (t - seen > 0.3) age = 0;
    seen = t; age += dt;
    body.rotation.x -= dt * 7; body.rotation.z += dt * 4;
    // Пищит всё чаще: раздувается в такт перед хлопком.
    const beat = Math.sin(age * age * 26) > 0.2;
    lamp.scale.setScalar(beat ? 1.35 : 0.8); body.scale.setScalar(beat ? 1.07 : 1);
  } };
}

export function buildFlying(kind: ProjectileKind): Flying {
  switch (kind) {
    case 'rocket': return buildSixHand();
    case 'mug': return mug();
    case 'captcha': return captcha();
    default: return buildMobShot(kind);
  }
}
