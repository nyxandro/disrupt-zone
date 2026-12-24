/** Летящее: снаряд Диффузора, кружка лучшего сотрудника и капча-граната. */
import * as THREE from 'three';
import type { ProjectileKind } from '../../../shared/sim/projectile';
import { PALETTE as C } from '../../gfx/kit';
import { blob, forged, FX, part, uber } from './forge';

type Flying = { object: THREE.Object3D; update?(dt: number, t: number): void };
const PIXELS = 26;
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();

/** Комок из шести пальцев в облаке недогенерированных пикселей. Летит вперёд по −Z. */
function rocket(): Flying {
  const object = new THREE.Group();
  const hand = part(forged('fly/hand', (f) => {
    const skin = '#ffb59a', nail = '#ff4fa3';
    f.add(blob(0.13, 0.13, 0.12, 0.85, 12), skin, 0, 0, 0.02, { rough: 0.35 });
    // Шестой палец — лишний, зато самый уверенный
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3, c = Math.cos(a), sn = Math.sin(a), k = i === 5 ? 1.5 : 1;
      f.tube([[c * 0.03, sn * 0.03, 0], [c * 0.075, sn * 0.075, -0.045 * k], [c * 0.105, sn * 0.105, -0.1 * k], [c * (0.1 + 0.015 * k), sn * (0.1 + 0.015 * k), -0.15 * k]], 0.019, skin, { rough: 0.35 }, 7, 7);
      f.ball(0.019, skin, c * (0.1 + 0.015 * k), sn * (0.1 + 0.015 * k), -0.15 * k, { rough: 0.35 }, 7);
      f.box(0.02, 0.012, 0.02, 0.004, nail, c * (0.116 + 0.015 * k), sn * (0.116 + 0.015 * k), -0.15 * k, { rz: a + Math.PI / 2, glow: 0.7 });
    }
    f.ball(0.05, '#fff', 0, 0, -0.045, { glow: FX.rainbow + 1.8, phase: (v) => v.z * 9 }, 10);
    f.drum(0.045, 0.05, '#fff', 0, 0, 0.09, { glow: FX.rainbow + 1.6, phase: (v) => v.z * 9 }, 10);
  }));
  const cloud = new THREE.InstancedMesh(forged('fly/pixel', (f) => { f.box(1, 1, 1, 0, '#ffffff', 0, 0, 0, { glow: 1.1, rough: 0.6 }); }), uber(), PIXELS);
  const col = new THREE.Color(), cols = ['#22d3ee', '#ff4fa3', '#ffd23f', '#7b3ff2', '#7cff5b', '#ffffff'];
  for (let i = 0; i < PIXELS; i++) cloud.setColorAt(i, col.set(cols[i % cols.length]));
  cloud.frustumCulled = false; cloud.castShadow = false;
  object.add(hand, cloud);
  return {
    object,
    update(_dt, t) {
      hand.rotation.z = t * 7;
      // Кубики сидят в сетке и перескакивают рывками, как недосчитанное изображение.
      const beat = Math.floor(t * 18);
      for (let i = 0; i < PIXELS; i++) {
        const a = i * 2.399 + (beat % 40) * 0.31 * (i & 1 ? 1 : -1), back = (i / PIXELS) * 0.32 - 0.1, r = 0.1 + ((i * 7) % 5) * 0.014 - back * 0.12;
        const g = 0.022, z = 0.013 + ((i * 5 + beat) % 4) * 0.0055;
        m.compose(p.set(Math.round((Math.cos(a) * r) / g) * g, Math.round((Math.sin(a) * r) / g) * g, Math.round(back / g) * g), q.identity(), s.setScalar(z * (1.25 - i / PIXELS * 0.5)));
        cloud.setMatrixAt(i, m);
      }
      cloud.instanceMatrix.needsUpdate = true;
    },
  };
}

export function mugMesh(): THREE.Mesh {
  return part(forged('fly/mug', (f) => {
    const up = { rx: Math.PI / 2 };
    // Стакан кружки: снаружи надпись, внутри кофе, который видел три созвона
    f.lathe([[0.002, 0.055], [0.036, 0.055], [0.041, 0.048], [0.042, -0.05], [0.041, -0.055], [0.0365, -0.053], [0.0365, -0.036]], '#fbfaf5', 0, 0, 0, { ...up, rough: 0.2 }, 20);
    const wrap = new THREE.CylinderGeometry(0.0426, 0.0422, 0.074, 22, 1, true, Math.PI * 0.62, Math.PI * 1.76);
    f.add(wrap, '#fbfaf5', 0, 0, 0, { cell: 'mug', rough: 0.2 });
    f.add(new THREE.CircleGeometry(0.037, 18), '#4a2511', 0, 0.036, 0, { rx: -Math.PI / 2, rough: 0.08 });
    f.ring(0.016, 0.008, 0.004, '#a87443', 0.012, 0.0372, 0.006, { rx: Math.PI / 2, rough: 0.2 }, 10);
    f.tube([[0.036, 0.032, 0], [0.066, 0.036, 0], [0.078, 0.008, 0], [0.066, -0.026, 0], [0.036, -0.03, 0]], 0.0078, '#ff3b47', { rough: 0.25 }, 12, 7);
    f.ring(0.0425, 0.0365, 0.007, '#ff3b47', 0, 0.055, 0, { ...up, rough: 0.25 }, 20);
  }));
}
function mug(): Flying {
  const object = new THREE.Group(), body = mugMesh();
  object.add(body);
  return { object, update(dt) { body.rotation.x -= dt * 11; body.rotation.y += dt * 3; } };
}

export function captchaMesh(): THREE.Mesh {
  return part(forged('fly/captcha', (f) => {
    const a = 0.1, h = a / 2 + 0.0006, w = 0.088, P2 = Math.PI / 2, o = { glow: 0.35, rough: 0.35 };
    f.box(a, a, a, 0.012, '#3d7bff', 0, 0, 0, { rough: 0.3 });
    f.decal('capA', w, w, '#fff', 0, 0, h, o); f.decal('capB', w, w, '#fff', 0, 0, -h, { ...o, ry: Math.PI });
    f.decal('capB', w, w, '#fff', h, 0, 0, { ...o, ry: P2 }); f.decal('capA', w, w, '#fff', -h, 0, 0, { ...o, ry: -P2 });
    f.decal('capC', w, w, '#fff', 0, h, 0, { ...o, rx: -P2 }); f.decal('capC', w, w, '#fff', 0, -h, 0, { ...o, rx: P2 });
    for (let i = 0; i < 8; i++) f.box(0.02, 0.02, 0.02, 0.006, C.ink, (i & 1 ? 1 : -1) * 0.046, (i & 2 ? 1 : -1) * 0.046, (i & 4 ? 1 : -1) * 0.046, { rough: 0.6 });
  }));
}
function captcha(): Flying {
  const object = new THREE.Group(), body = captchaMesh();
  const lamp = part(forged('fly/lamp', (f) => { f.ball(0.012, '#ff3b47', 0, 0, 0, { glow: 3 }, 8); }), 0.05, 0.05, 0.05);
  body.add(lamp); object.add(body);
  let age = 0;
  return { object, update(dt) {
    age += dt;
    body.rotation.x -= dt * 7; body.rotation.z += dt * 4;
    // Пищит всё чаще: раздувается в такт перед хлопком.
    const beat = Math.sin(age * age * 26) > 0.2;
    lamp.scale.setScalar(beat ? 1.5 : 0.7); body.scale.setScalar(beat ? 1.07 : 1);
  } };
}

export function buildFlying(kind: ProjectileKind): Flying {
  switch (kind) {
    case 'rocket': return rocket();
    case 'mug': return mug();
    case 'captcha': return captcha();
    default: throw new Error(`WEAPON_PROJECTILE_UNKNOWN: нет модели снаряда «${String(kind)}»`);
  }
}
