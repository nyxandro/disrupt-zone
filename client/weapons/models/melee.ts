/**
 * Ближний бой: Механическая клавиатура «КЛАЦ-9000». Держат за боковое ребро, полотно уходит в −Z, клавишами влево.
 * Корпус — в kbCase.ts, клавиши с надписями и дребезгом — в keycaps.ts.
 */
import * as THREE from 'three';
import { TEAMS, type TeamId } from '../../../shared/config';
import type { WeaponModel } from '../../contracts';
import { Dangle } from './bits';
import { deskForged, deskPart } from './deskArt';
import { anchor } from './forge';
import { chassis, CORD, cordLink, cordTip, socket } from './kbCase';
import { FAR, KB, keyMaterial, keysGeometry } from './keycaps';

/** Рывок полотна, с которого клавиши начинают греметь, и рывок, при котором гремят в полную силу, м/с за кадр. */
const JOLT = { from: 2.2, full: 9 } as const;

export function keyboard(team: TeamId, fp = false): WeaponModel {
  const tc = TEAMS[team].color, lod = fp ? '/fp' : '';
  const root = new THREE.Group();
  const body = deskPart(deskForged(`kb/body/${team}${lod}`, (f) => { chassis(f, tc, fp); socket(f, tc, fp); }));
  const caps = keyMaterial(), keys = deskPart(keysGeometry(tc, team, fp), 0, 0, 0, caps);
  const cable = new Dangle(`kbcord/${team}${lod}`, 9, CORD.link, cordLink(tc, fp), cordTip(tc, fp), { stiff: 62, follow: 80, damp: 3, exit: new THREE.Vector3(0, -0.45, 0.85) });
  cable.group.position.set(...CORD.at);
  const muzzle = anchor(0, 0, KB.z0 - KB.len), foregrip = anchor(0, 0, FAR);
  // Полотно без провода: за него берётся левая при сильном ударе
  const board = new THREE.Group(); board.add(body, keys);
  root.add(board, cable.group, muzzle, foregrip);

  // Удар модель чувствует сама: полотно, которое только что летело, встало как вкопанное.
  const tip = new THREE.Vector3(), prev = new THREE.Vector3(), speed = new THREE.Vector3(), was = new THREE.Vector3(); let warm = 0;
  return {
    root, muzzle, foregrip, parts: { board, keys, cable: cable.group },
    update(dt) {
      cable.update(dt);
      caps.hit.x += dt;
      if (dt <= 0) return;
      const e = keys.matrixWorld.elements, s = Math.hypot(e[0], e[1], e[2]) || 1;
      tip.set(0, 0, KB.z0 - KB.len * 0.7).applyMatrix4(keys.matrixWorld);
      speed.subVectors(tip, prev).divideScalar(dt * s); prev.copy(tip);
      const jolt = speed.distanceTo(was); was.copy(speed);
      // Первые кадры и перенос на другое место — не удар
      if (++warm > 3 && jolt < 60) { const k = Math.min(1, (jolt - JOLT.from) / (JOLT.full - JOLT.from)); if (k > 0 && k > caps.hit.y * Math.exp(-caps.hit.x * 7)) caps.hit.set(0, k); } else if (jolt >= 60) warm = 0;
    },
    dispose() { cable.dispose(); caps.dispose(); },
  };
}
