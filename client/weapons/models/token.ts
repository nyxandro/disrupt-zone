/** Токеномёт: пулемёт с прозрачным барабаном монеток-токенов, воронкой под мелочь и счётчиком расходов. */
import * as THREE from 'three';
import { TEAMS, type TeamId } from '../../../shared/config';
import type { WeaponModel } from '../../contracts';
import { damp, lerp, mat, PALETTE as C } from '../../gfx/kit';
import { anchor, drum, forged, GOLD, METAL, part, RUBBER, uber } from './forge';
import { Counter, grip, hump, span } from './bits';

const COINS = 16;
const DRUM_Y = -0.008, DRUM_Z = -0.185;

export function tokenGun(team: TeamId, fp = false): WeaponModel {
  const tc = TEAMS[team].color;
  const root = new THREE.Group();
  const body = part(forged(`token/body/${team}${fp ? '/fp' : ''}`, (f) => {
    grip(f, C.graphite, C.ink);
    f.box(0.074, 0.1, 0.35, 0.02, C.cream, 0, 0.108, -0.055);
    f.box(0.06, 0.034, 0.24, 0.01, C.ink, 0, 0.058, -0.06);
    f.box(0.0775, 0.014, 0.32, 0.004, tc, 0, 0.083, -0.06, { glow: 0.35 });
    f.decal('tokenLogo', 0.2, 0.04, C.cream, -0.0376, 0.123, -0.05, { ry: -Math.PI / 2 });
    f.decal('tokenLogo', 0.2, 0.04, C.cream, 0.0376, 0.123, -0.05, { ry: Math.PI / 2 });
    // Планка сверху, корпус табло и антенна
    f.box(0.03, 0.014, 0.1, 0.004, C.graphite, 0, 0.163, -0.06);
    f.box(0.07, 0.048, 0.034, 0.012, C.ink, 0, 0.186, 0.062, { rx: -0.35 });
    f.box(0.076, 0.012, 0.04, 0.005, tc, 0, 0.209, 0.056, { rx: -0.35 });
    f.rod(0.0022, 0.09, C.steel, 0.026, 0.235, 0.04, { rx: Math.PI / 2 - 0.25, ...METAL }, 4);
    f.ball(0.008, '#ff3b47', 0.026, 0.279, 0.0285, { glow: 2.5 }, 6);
    if (!fp) { // Приклад: две тяги и резиновый затыльник
      f.box(0.02, 0.02, 0.17, 0.007, C.steel, 0, 0.138, 0.19, METAL);
      f.box(0.02, 0.018, 0.16, 0.007, C.steel, 0, 0.066, 0.185, { rx: 0.12, ...METAL });
      f.box(0.044, 0.135, 0.034, 0.014, C.ink, 0, 0.094, 0.28, RUBBER);
      f.box(0.047, 0.03, 0.03, 0.008, tc, 0, 0.125, 0.281);
    } else { // От первого лица приклад у плеча не виден: вместо него крышка отсека
      f.box(0.052, 0.066, 0.008, 0.003, C.graphite, 0, 0.106, 0.121); f.box(0.03, 0.007, 0.006, 0.002, '#ffb020', 0, 0.118, 0.126, GOLD); f.ball(0.006, '#7cff5b', 0.013, 0.09, 0.126, { glow: 2 }, 6);
    }
    // Воронка для токенов под крышкой
    f.lathe([[0.012, -0.03], [0.034, 0.004], [0.037, 0.004], [0.037, -0.002]].map(([r, z]) => [r, -z]), '#ffb020', 0, 0.156, DRUM_Z, { rx: Math.PI / 2, sx: 0.85, ...GOLD }, 14);
    f.drum(0.022, 0.006, '#120b05', 0, 0.156, DRUM_Z, { rx: Math.PI / 2 }, 10);
    f.decal('pay', 0.05, 0.026, C.cream, -0.0378, 0.14, DRUM_Z, { ry: -Math.PI / 2 });
    // Кожух стволов и передняя рукоятка
    f.drum(0.05, 0.06, C.graphite, 0, 0.112, -0.255, METAL, 16);
    f.ring(0.055, 0.044, 0.014, tc, 0, 0.112, -0.288, { glow: 0.6 }, 16);
    f.box(0.028, 0.024, 0.14, 0.008, C.ink, 0, 0.055, -0.32);
    f.box(0.034, 0.1, 0.04, 0.014, C.graphite, 0, 0.0, -0.345, { rx: 0.12, rough: 0.8 });
    f.box(0.038, 0.012, 0.045, 0.005, tc, 0, -0.049, -0.35, { rx: 0.12 });
    // Обойма барабана: щёки и золотой обод
    for (const s of [-1, 1]) {
      f.ring(0.103, 0.088, 0.012, '#ffb020', s * 0.036, DRUM_Y, DRUM_Z, { ry: Math.PI / 2, ...GOLD }, 18);
      f.rod(0.02, 0.012, C.ink, s * 0.04, DRUM_Y, DRUM_Z, { ry: Math.PI / 2 }, 9);
    }
    f.box(0.052, 0.012, 0.03, 0.004, C.ink, 0, DRUM_Y - 0.1, DRUM_Z);
  }));

  const barrels = part(forged('token/barrels', (f) => {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; f.rod(0.0105, 0.25, C.steel, Math.cos(a) * 0.027, Math.sin(a) * 0.027, -0.125, METAL, 7); f.add(new THREE.CircleGeometry(0.0072, 6), '#ffb020', Math.cos(a) * 0.027, Math.sin(a) * 0.027, -0.2505, { glow: 1.6, ry: Math.PI }); }
    f.rod(0.012, 0.2, '#22d3ee', 0, 0, -0.1, { glow: 1.6 }, 6);
    f.ring(0.044, 0.012, 0.018, C.ink, 0, 0, -0.1, {}, 10);
    f.ring(0.046, 0.014, 0.022, '#ffb020', 0, 0, -0.215, GOLD, 10);
  }), 0, 0.112, -0.27);

  const lid = part(forged(`token/lid/${team}`, (f) => {
    f.box(0.064, 0.014, 0.09, 0.006, tc, 0, 0.004, 0.044);
    f.box(0.02, 0.012, 0.014, 0.004, C.ink, 0, 0.012, 0.086);
  }), 0, 0.162, DRUM_Z - 0.045);

  const rotor = new THREE.Group();
  rotor.position.set(0, DRUM_Y, DRUM_Z);
  const coins = new THREE.InstancedMesh(forged('token/coin', (f) => { f.add(new THREE.CylinderGeometry(0.0205, 0.0205, 0.008, 9).rotateX(Math.PI / 2), '#ffc21f', 0, 0, 0, { cell: 'coin', glow: 0.75, rough: 0.3, metal: 0.4 }); }), uber(), COINS);
  coins.castShadow = false; coins.frustumCulled = false;
  const m = new THREE.Matrix4(), rot = new THREE.Matrix4().makeRotationY(-Math.PI / 2);
  for (let i = 0; i < COINS; i++) {
    const a = ((i >> 1) / (COINS / 2)) * Math.PI * 2;
    m.makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(i & 1 ? 0.013 : -0.013, 0.063, 0)).multiply(rot);
    coins.setMatrixAt(i, m);
  }
  const hub = part(forged('token/hub', (f) => { f.drum(0.03, 0.05, '#ff6b35', 0, 0, 0, { ry: Math.PI / 2, glow: 0.3 }, 8); for (let i = 0; i < 4; i++) f.box(0.006, 0.17, 0.01, 0, C.graphite, 0, 0, 0, { rx: (i * Math.PI) / 4 }); }));
  rotor.add(coins, hub);
  const glass = new THREE.Mesh(drum(0.095, 0.095, 0.07, 0.008, 20).rotateY(Math.PI / 2), mat('#bff3ff', { opacity: 0.2, rough: 0.08, metal: 0.1 }));
  glass.position.set(0, DRUM_Y, DRUM_Z);

  const counter = new Counter(2, 0.05, 0.034, '#7cff5b');
  counter.mesh.position.set(0, 0.187, 0.0805); counter.mesh.rotation.x = -0.35;

  const muzzle = anchor(0, 0.112, -0.53), foregrip = anchor(0, 0.0, -0.345);
  root.add(body, barrels, lid, rotor, glass, counter.mesh, muzzle, foregrip);

  let spin = 0, angle = 0;
  return {
    root, muzzle, foregrip, parts: { barrels, lid, drum: rotor, glass },
    update(dt, t, s) {
      const rl = s.reload;
      spin = damp(spin, s.firing ? 42 : rl > 0.86 ? 16 : 0, s.firing ? 14 : 2.6, dt);
      barrels.rotation.z -= spin * dt;
      lid.rotation.x = rl < 0 ? 0 : -2.1 * hump(rl, 0.1, 0.2, 0.8, 0.86);
      const fill = rl < 0 ? s.ammo / s.mag : rl < 0.3 ? s.ammo / s.mag * (1 - span(rl, 0.12, 0.28)) : span(rl, 0.36, 0.76);
      coins.count = Math.ceil(fill * COINS - 1e-4);
      angle = rl >= 0 ? angle + dt * lerp(1.5, 13, span(rl, 0.82, 0.92)) : damp(angle, Math.round(angle / 6.2832) * 6.2832 + (s.ammo * Math.PI) / 8, 18, dt);
      rotor.rotation.x = angle;
      // Во время покупки токенов счётчик крутит случайные цифры, потом набегает.
      counter.set(rl < 0 ? s.ammo : rl < 0.34 ? (t * 97) % 99 : fill * s.mag, rl < 0 && s.ammo <= s.mag * 0.25);
    },
    dispose() { counter.dispose(); coins.dispose(); glass.geometry.dispose(); },
  };
}
