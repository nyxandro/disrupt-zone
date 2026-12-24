/** Боевой кулер: офисный кулер с перевёрнутой бутылью, краниками, шлангом и манометром. */
import * as THREE from 'three';
import { TEAMS, type TeamId } from '../../../shared/config';
import type { WeaponModel } from '../../contracts';
import { damp, mat, PALETTE as C, Spring } from '../../gfx/kit';
import { anchor, Forge, forged, latheZ, METAL, part, RUBBER, uber } from './forge';
import { grip, hump, span } from './bits';
import { Liquid } from './liquid';

const BOT = { x: 0, y: 0.158, z: -0.13, tiltX: -0.2, tiltZ: -0.16 } as const;
/** Профиль бутыли: [радиус, высота] от горлышка вверх. */
const PROFILE = [[0.018, 0], [0.018, 0.022], [0.03, 0.034], [0.066, 0.056], [0.077, 0.07], [0.077, 0.098], [0.0725, 0.104], [0.077, 0.11], [0.077, 0.148], [0.0725, 0.154], [0.077, 0.16], [0.077, 0.2], [0.068, 0.212], [0.05, 0.208], [0.001, 0.206]];
const MID = 0.12;
const bottleGeo = (shrink: number) => {
  const g = latheZ(PROFILE.map(([r, y]) => [Math.max(0.001, r - shrink), -(y + (y > 0.2 ? -shrink : 0))]), 16);
  g.rotateX(Math.PI / 2); g.translate(0, -MID, 0);
  return g;
};
let glassGeo: THREE.BufferGeometry | undefined, waterGeo: THREE.BufferGeometry | undefined;
const BUBBLES = 7;

export function coolerGun(team: TeamId, fp = false): WeaponModel {
  const tc = TEAMS[team].color, white = '#f1f5fa';
  const root = new THREE.Group();
  const body = part(forged(`cooler/body/${team}${fp ? '/fp' : ''}`, (f) => {
    grip(f, '#1f6fe0', C.ink);
    f.box(0.12, 0.092, 0.27, 0.024, white, 0, 0.1, -0.1);
    f.box(0.125, 0.018, 0.274, 0.008, '#1f6fe0', 0, 0.066, -0.1);
    f.box(0.1245, 0.009, 0.25, 0.003, tc, 0, 0.13, -0.1, { glow: 0.45 });
    f.decal('water', 0.11, 0.046, white, 0.0605, 0.101, -0.09, { ry: Math.PI / 2 });
    // Ворот под бутыль
    f.lathe([[0.052, 0], [0.05, -0.012], [0.036, -0.02], [0.03, -0.016]], '#1f6fe0', 0, 0.143, BOT.z, { rx: Math.PI / 2 }, 18);
    // Приклад-ручка из трубы
    if (!fp) f.tube([[0, 0.12, 0.02], [0, 0.135, 0.12], [0, 0.13, 0.24], [0, 0.09, 0.265], [0, 0.035, 0.25], [0, 0.05, 0.12], [0, 0.06, 0.03]], 0.0115, C.steel, METAL, 14, 6);
    if (!fp) f.box(0.04, 0.12, 0.028, 0.012, C.ink, 0, 0.083, 0.27, RUBBER);
    else { for (let i = 0; i < 5; i++) f.box(0.07, 0.005, 0.004, 0, '#9fb0c4', 0, 0.115 - i * 0.011, 0.0355); f.ball(0.0055, '#3ddc5b', 0.045, 0.118, 0.036, { glow: 2 }, 6); f.ball(0.0055, '#ff3b47', 0.045, 0.1, 0.036, { glow: 1.6 }, 6); }
    // Сопло: труба, кольца, лейка
    f.drum(0.03, 0.12, C.steel, 0, 0.1, -0.29, METAL, 14);
    f.ring(0.038, 0.028, 0.018, '#1f6fe0', 0, 0.1, -0.25, {}, 13); f.ring(0.036, 0.028, 0.014, tc, 0, 0.1, -0.335, { glow: 0.5 }, 13);
    f.lathe([[0.026, -0.35], [0.03, -0.38], [0.046, -0.425], [0.048, -0.44], [0.042, -0.446], [0.002, -0.44]], '#22d3ee', 0, 0.1, 0, { rough: 0.25 }, 16);
    for (let i = 0; i < 6; i++) f.add(new THREE.CircleGeometry(0.0055, 5), '#0e3a52', Math.cos(i * 1.047) * 0.026, 0.1 + Math.sin(i * 1.047) * 0.026, -0.4445, { ry: Math.PI });
    // Гофрированный шланг петлёй сбоку
    const hose = [[0.055, 0.09, -0.02], [0.095, 0.07, -0.05], [0.108, 0.02, -0.14], [0.085, 0.0, -0.24], [0.05, 0.05, -0.3], [0.024, 0.09, -0.31]];
    f.tube(hose, 0.0125, '#22d3ee', { rough: 0.35 }, 13, 6);
    const curve = new THREE.CatmullRomCurve3(hose.map((h) => new THREE.Vector3(h[0], h[1], h[2])));
    for (let i = 1; i < 7; i++) { const c = curve.getPoint(i / 7), d = curve.getTangent(i / 7); f.ring(0.0165, 0.011, 0.008, '#1387b8', c.x, c.y, c.z, { ry: Math.atan2(-d.x, -d.z), rx: Math.asin(d.y) }, 6); }
    // Поддон для капель и стаканчики
    f.box(0.03, 0.01, 0.12, 0.004, C.graphite, -0.072, 0.058, -0.11);
    for (let i = 0; i < 3; i++) f.cone(0.0165 - i * 0.0006, 0.0125, 0.03, '#fffdf4', 0.068, 0.158 + i * 0.012, 0.005, { rx: -Math.PI / 2, rough: 0.8 }, 8, 0.001);
    f.ring(0.019, 0.015, 0.05, '#bfe6ff', 0.068, 0.16, 0.005, { rx: Math.PI / 2, rough: 0.2 }, 10);
    // Манометр к стрелку
    f.drum(0.027, 0.02, '#ffc531', -0.022, 0.172, 0.034, { rx: -0.3, rough: 0.25, metal: 0.9 }, 16);
    f.add(new THREE.CircleGeometry(0.0235, 16), white, -0.022, 0.1752, 0.0445, { rx: -0.3, cell: 'dial', glow: 0.2, rough: 0.2 });
    f.box(0.012, 0.03, 0.012, 0.003, C.steel, -0.022, 0.15, 0.03, METAL);
    // Передняя рукоять
    f.box(0.034, 0.1, 0.04, 0.014, '#1f6fe0', 0, 0.012, -0.32, { rx: 0.12, rough: 0.8 });
    f.box(0.03, 0.024, 0.05, 0.006, C.ink, 0, 0.062, -0.318);
  }));
  const tap = (color: string) => (f: Forge) => {
    f.box(0.03, 0.014, 0.016, 0.004, color, -0.012, 0, 0, { rough: 0.3 }); f.box(0.013, 0.03, 0.013, 0.004, color, -0.024, -0.013, 0, { rough: 0.3 });
    f.box(0.02, 0.008, 0.026, 0.003, C.ink, -0.018, 0.012, 0);
  };
  const tapHot = part(forged('cooler/tapHot', tap('#ff3b47')), -0.06, 0.108, -0.075);
  const tapCold = part(forged('cooler/tapCold', tap('#3d7bff')), -0.06, 0.108, -0.145);
  const needle = part(forged('cooler/needle', (f) => { f.box(0.0022, 0.02, 0.002, 0, '#ff3b47', 0, 0.007, 0, { glow: 0.6 }); f.drum(0.004, 0.003, C.ink, 0, 0, 0, {}, 7); }), -0.022, 0.1755, 0.0458);
  needle.rotation.x = -0.3;

  const bottle = new THREE.Group();
  bottle.position.set(BOT.x, BOT.y, BOT.z); bottle.rotation.set(BOT.tiltX, 0, BOT.tiltZ);
  glassGeo ??= bottleGeo(0); waterGeo ??= bottleGeo(0.004);
  const glass = new THREE.Mesh(glassGeo, mat('#a9dcff', { opacity: 0.26, rough: 0.06 }));
  const liquid = new Liquid(waterGeo, 0.095, 0.07);
  glass.position.y = liquid.mesh.position.y = MID;
  glass.renderOrder = 2;
  const bubbles = new THREE.InstancedMesh(forged('cooler/bubble', (f) => { f.ball(1, '#eafaff', 0, 0, 0, { glow: 0.5, rough: 0.2 }, 5); }), uber(), BUBBLES);
  bubbles.frustumCulled = false; bubbles.castShadow = false;
  bottle.add(glass, liquid.mesh, bubbles);

  const muzzle = anchor(0, 0.1, -0.45), foregrip = anchor(0, 0.012, -0.32);
  root.add(body, tapHot, tapCold, needle, bottle, muzzle, foregrip);

  const press = new Spring(0, 200, 9), nd = new Spring(0, 120, 9);
  const life = Float32Array.from({ length: BUBBLES }, () => 1);
  const m = new THREE.Matrix4();
  let gulp = 0, flow = 0;
  return {
    root, muzzle, foregrip, parts: { bottle, tapHot, tapCold, needle },
    update(dt, t, s) {
      const rl = s.reload;
      flow = damp(flow, s.firing ? 1 : 0, 12, dt);
      const o = press.update(s.firing ? 1 : 0, dt);
      tapHot.rotation.x = Math.sin(t * 38) * 0.18 * flow; tapCold.rotation.x = -o * 0.75; tapCold.rotation.z = -o * 0.15;
      // Бутыль: пустую вывинтили и выбросили влево-вниз, новую взгромоздили сверху.
      let fill = s.ammo / s.mag;
      if (rl < 0) { bottle.position.set(BOT.x, BOT.y, BOT.z); bottle.rotation.set(BOT.tiltX, 0, BOT.tiltZ); bottle.visible = true; }
      else if (rl < 0.36) {
        const twist = span(rl, 0.08, 0.17), up = span(rl, 0.15, 0.25), away = span(rl, 0.22, 0.36);
        bottle.position.set(BOT.x - away * away * 0.5, BOT.y + up * 0.07 - away * away * 0.35, BOT.z + away * 0.05);
        bottle.rotation.set(BOT.tiltX, twist * 2.4, BOT.tiltZ + away * 1.6);
        bottle.visible = rl < 0.35; fill *= 1 - span(rl, 0, 0.2);
      } else {
        const come = 1 - (1 - span(rl, 0.4, 0.6)) ** 3, down = span(rl, 0.62, 0.7) ** 2, sc = span(rl, 0.72, 0.84);
        bottle.position.set(BOT.x - (1 - come) * 0.42, BOT.y + 0.1 * (1 - down) - (1 - come) * 0.3, BOT.z + (1 - come) * 0.1);
        bottle.rotation.set(BOT.tiltX, (1 - sc) * -1.8, BOT.tiltZ + (1 - come) * 1.2);
        bottle.visible = rl > 0.38; fill = 1;
      }
      liquid.update(dt, fill, Math.max(flow * 0.7, hump(rl, 0.62, 0.68, 0.7, 0.95) * 2), t);
      needle.rotation.z = nd.update(2.05 - (rl >= 0 ? span(rl, 0.72, 0.95) : s.ammo / s.mag) * 4.1, dt) + Math.sin(t * 60) * 0.05 * flow;
      // Буль: пузыри идут вверх, пока льём и сразу после замены.
      gulp -= dt;
      const active = (s.firing || rl > 0.68) && fill > 0.08;
      for (let i = 0; i < BUBBLES; i++) {
        if (life[i] >= 1 && active && gulp <= 0) { life[i] = 0; gulp = 0.09; }
        life[i] = Math.min(1, life[i] + dt * 1.7);
        const l = life[i], a = i * 2.4 + 2.2, h = 0.075 + l * 0.115 * fill;
        const r = l >= 1 ? 0 : (0.005 + (i % 3) * 0.0028) * Math.sin(Math.min(1, l * 1.15) * Math.PI);
        m.makeScale(r, r, r).setPosition(Math.cos(a) * 0.071, h, Math.sin(a) * 0.071);
        bubbles.setMatrixAt(i, m);
      }
      bubbles.instanceMatrix.needsUpdate = true;
    },
    dispose() { liquid.dispose(); bubbles.dispose(); },
  };
}
