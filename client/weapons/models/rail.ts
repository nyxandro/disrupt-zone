/** Рельса RTX 9090: снайперка, собранная вокруг огромной видеокарты; приклад — блок питания, прицел — монокль. */
import { W, WEAPONS } from '../../../shared/weapons';
import * as THREE from 'three';
import { TEAMS, type TeamId } from '../../../shared/config';
import type { WeaponModel } from '../../contracts';
import { clamp01, damp, mat, PALETTE as C } from '../../gfx/kit';
import { anchor, forged, FX, GOLD, METAL, ownUber, part, RUBBER } from './forge';
import { Dangle, Gauge, grip, hump, span } from './bits';

const FAN_Z = [-0.045, -0.19, -0.335];
const CY = 0.137;
/** Ось монокля над рукоятью: по ней вид от первого лица подносит прицел к глазу. */
export const SCOPE = { y: 0.292, z: -0.05 } as const;

export function railGun(team: TeamId, fp = false): WeaponModel {
  const tc = TEAMS[team].color;
  const root = new THREE.Group();
  const body = part(forged(`rail/body/${team}${fp ? '/fp' : ''}`, (f) => {
    grip(f, C.graphite, C.ink);
    // Карта: кожух, скосы, подсветка
    f.box(0.07, 0.17, 0.46, 0.014, '#262a38', 0, CY, -0.2, { rough: 0.35, metal: 0.3 });
    f.box(0.076, 0.03, 0.12, 0.008, C.steel, 0, 0.062, -0.38, { rx: 0.18, ...METAL });
    f.box(0.076, 0.03, 0.1, 0.008, C.steel, 0, 0.214, 0.0, { rx: -0.1, ...METAL });
    f.box(0.0745, 0.007, 0.44, 0.002, '#fff', 0, 0.055, -0.2, { glow: FX.rainbow + 1.1, phase: (p) => p.z * 2.4 });
    f.box(0.0745, 0.007, 0.44, 0.002, '#fff', 0, 0.219, -0.2, { glow: FX.rainbow + 1.1, phase: (p) => p.z * 2.4 + 0.3 });
    for (const z of FAN_Z) {
      f.add(new THREE.CircleGeometry(0.0655, 16), '#0a0c13', -0.0365, CY, z, { ry: -Math.PI / 2 });
      f.ring(0.0705, 0.0625, 0.014, '#fff', -0.038, CY, z, { ry: Math.PI / 2, glow: FX.rainbow + 1.3, phase: (p) => Math.atan2(p.y - CY, p.z - z) / 6.2832 }, 18);
    }
    // Верхняя кромка: светящийся логотип и золотые контакты
    f.decal('rtx', 0.17, 0.034, '#262a38', 0, 0.2305, -0.135, { rx: -Math.PI / 2, rz: Math.PI / 2, glow: 1.4 });
    f.box(0.062, 0.018, 0.13, 0.003, '#0d3b2a', 0, 0.228, -0.345, { rough: 0.4 });
    for (let i = 0; i < 11; i++) f.box(0.064, 0.0175, 0.0072, 0, '#ffc531', 0, 0.2295, -0.292 - i * 0.0108, GOLD);
    // Тыльная пластина справа
    f.box(0.006, 0.156, 0.43, 0.002, '#3b4152', 0.037, CY, -0.2, { rough: 0.3, metal: 0.7 });
    f.decal('back', 0.3, 0.115, '#3b4152', 0.0403, CY, -0.2, { ry: Math.PI / 2, metal: 0.5, rough: 0.35 });
    // Крепёжная планка с портами — её видит сам стрелок
    f.box(0.084, 0.196, 0.008, 0.002, C.steel, 0, CY, 0.036, METAL);
    for (let i = 0; i < 3; i++) { f.box(0.036, 0.018, 0.006, 0, C.ink, 0.006, 0.182 - i * 0.03, 0.04); f.box(0.028, 0.006, 0.002, 0, '#ffc531', 0.006, 0.182 - i * 0.03, 0.0435, GOLD); }
    f.decal('hot', 0.03, 0.03, C.steel, -0.026, 0.205, 0.0405, METAL);
    // Приклад — блок питания; провода к нему слегка подгорели
    if (!fp) {
    f.box(0.06, 0.115, 0.15, 0.01, '#1e212c', 0, 0.1, 0.225, { rough: 0.6 });
    f.box(0.03, 0.03, 0.13, 0.008, C.graphite, 0, 0.082, 0.1, METAL);
    f.decal('psu', 0.105, 0.07, '#1e212c', -0.0305, 0.108, 0.225, { ry: -Math.PI / 2 });
    f.decal('psu', 0.105, 0.07, '#1e212c', 0.0305, 0.108, 0.225, { ry: Math.PI / 2 });
    f.box(0.052, 0.128, 0.026, 0.012, tc, 0, 0.098, 0.31, RUBBER);
    }
    f.box(0.04, 0.02, 0.022, 0.004, '#120d0a', 0, 0.212, 0.062); f.box(0.042, 0.008, 0.012, 0.002, '#ff6b35', 0, 0.212, 0.054, { glow: 0.9 });
    for (let i = 0; i < 4; i++) f.tube(fp ? [[-0.015 + i * 0.01, 0.212, 0.07], [-0.008 + i * 0.012, 0.208, 0.095], [0.015 + i * 0.011, 0.16, 0.1], [0.045 + i * 0.009, 0.1, 0.075], [0.06, 0.03, 0.04]] : [[-0.015 + i * 0.01, 0.212, 0.072], [-0.018 + i * 0.012, 0.222, 0.115], [-0.015 + i * 0.01, 0.196, 0.15], [-0.012 + i * 0.008, 0.155, 0.17]], 0.0042, i & 1 ? '#ffd23f' : '#14151d', { rough: 0.6 }, 5, 4);
    // Передняя рукоять
    f.box(0.034, 0.1, 0.042, 0.014, C.graphite, 0, 0.002, -0.33, { rx: 0.16, rough: 0.8 });
    f.box(0.05, 0.016, 0.07, 0.006, C.ink, 0, 0.05, -0.335);
    f.box(0.038, 0.012, 0.047, 0.005, tc, 0, -0.047, -0.338, { rx: 0.16 });
    // Рельсы и кольца
    for (const s of [-1, 1]) {
      f.box(0.018, 0.03, 0.42, 0.005, '#c47a45', s * 0.03, CY, -0.6, { rough: 0.25, metal: 0.85 });
      f.slab([[-0.78, 0.022], [-0.84, 0.012], [-0.84, -0.012], [-0.78, -0.022]], 0.02, 0.003, C.steel, s * 0.03, CY, 0, METAL);
    }
    f.box(0.082, 0.06, 0.05, 0.012, C.ink, 0, CY, -0.445);
    // Стойка монокля и оправа
    f.tube([[0, 0.222, SCOPE.z], [0.012, 0.236, SCOPE.z], [0, 0.254, SCOPE.z]], 0.006, '#ffc531', GOLD, 6, 6);
    f.ring(0.041, 0.033, 0.012, '#ffc531', 0, SCOPE.y, SCOPE.z, GOLD, 22);
    f.ball(0.006, '#ffc531', 0.041, SCOPE.y - 0.004, SCOPE.z, GOLD, 6);
    f.box(0.003, 0.012, 0.003, 0, '#76e600', 0, SCOPE.y - 0.028, SCOPE.z, { glow: 2 });
  }));

  const hotMat = ownUber();
  const coils = part(forged('rail/coils', (f) => {
    for (let i = 0; i < 6; i++) f.ring(0.044 - i * 0.0022, 0.03 - i * 0.0018, 0.016, '#2c1a14', 0, 0, -i * 0.056, { glow: FX.heat + 0.8, metal: 0.5, rough: 0.4 }, 10);
    f.box(0.012, 0.012, 0.37, 0.003, '#10241c', 0, 0, -0.13, { glow: FX.heat + 1.6 });
  }), 0, CY, -0.5, hotMat);

  const fans = FAN_Z.map((z) => {
    const g = part(forged('rail/fan', (f) => {
      // Лопасти изогнуты: каждая — плоская пластина с подкруткой
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        f.box(0.0025, 0.043, 0.028, 0, i % 3 ? '#79839a' : '#b9c3d6', 0, c * 0.037, s * 0.037, { rx: a, ry: 0.55, rough: 0.35 });
      }
      f.drum(0.0175, 0.014, C.ink, -0.002, 0, 0, { ry: Math.PI / 2 }, 10);
      f.add(new THREE.CircleGeometry(0.0105, 9), '#76e600', -0.0095, 0, 0, { ry: -Math.PI / 2, glow: 1.2 });
      f.box(0.0025, 0.012, 0.003, 0, C.ink, -0.0115, 0.002, 0);
    }), -0.0405, CY, z);
    return g;
  });
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.034, 20), mat('#9ff6ff', { opacity: 0.22, rough: 0.05, metal: 0.2, side: THREE.DoubleSide }));
  lens.position.set(0, SCOPE.y, SCOPE.z);
  // Тюбик термопасты живёт в модели: при перезарядке он «выезжает» на кристалл
  const paste = part(forged('rail/paste', (f) => { f.add(new THREE.SphereGeometry(1, 10, 6), '#dfe6f2', 0, 0, 0, { sx: 0.006, sy: 0.02, sz: 0.026, rough: 0.2, metal: 0.4 }); }), -0.045, CY, FAN_Z[1]);
  paste.visible = false;
  const chain = new Dangle('monocle', 9, 0.013, (f) => f.ring(0.0062, 0.0036, 0.003, '#ffc531', 0, 0, -0.006, { rx: Math.PI / 2, ...GOLD }, 5), null, { stiff: 55, follow: 60, damp: 3.5 });
  chain.group.position.set(0.041, SCOPE.y - 0.004, SCOPE.z);

  // Заряд виден стрелку на планке: четыре диода
  const charge = new Gauge(WEAPONS[W.RAIL].mag, (f, i) => f.box(0.013, 0.011, 0.005, 0, '#fff', -0.027, 0.0865 + i * 0.0175, 0.0415), (i) => (i ? '#76e600' : '#ff8a1f'), '#20242f', 1.8);

  const muzzle = anchor(0, CY, -0.85), foregrip = anchor(0, 0.002, -0.33), scope = anchor(0, SCOPE.y, SCOPE.z);
  root.add(body, coils, ...fans, lens, paste, chain.group, charge.mesh, muzzle, foregrip, scope);

  let heat = 0, speed = 3, boost = 0, prevAmmo = -1;
  const ang = [0, 1, 2];
  return {
    root, muzzle, foregrip, parts: { fan0: fans[0], fan1: fans[1], fan2: fans[2], coils, lens, paste, scope },
    update(dt, t, s) {
      const rl = s.reload;
      if (prevAmmo > s.ammo && rl < 0) { boost = 1; heat = Math.max(heat, 0.95); }
      prevAmmo = s.ammo;
      boost = Math.max(0, boost - dt * 0.8);
      heat = damp(heat, Math.max(clamp01(s.heat), rl >= 0 ? 0.25 * (1 - rl) : 0), 2.2, dt);
      hotMat.u.uHeat.value = heat + (boost > 0.8 ? 0.4 : 0);
      speed = damp(speed, rl >= 0 && rl < 0.8 ? 0 : 3 + heat * 26 + boost * 22, rl >= 0 ? 9 : 5, dt);
      for (let i = 0; i < 3; i++) { ang[i] += speed * dt * (i === 1 ? -1.1 : 1); fans[i].rotation.x = ang[i]; }
      // Перезарядка: средний вентилятор снят, на кристалл выдавлена паста, потом щелчком запускаем.
      const off = rl < 0 ? 0 : hump(rl, 0.1, 0.18, 0.62, 0.7);
      fans[1].position.set(-0.0405 - off * 0.05, CY + off * 0.095, FAN_Z[1] + off * 0.02);
      fans[1].rotation.z = off * 1.2;
      paste.visible = rl > 0.26 && rl < 0.7;
      if (paste.visible) { const k = span(rl, 0.26, 0.4), q = span(rl, 0.42, 0.58); paste.scale.set(k * (1 - q * 0.6), k * (1 + q * 1.1), k * (1 + q)); }
      if (rl > 0.8) for (let i = 0; i < 3; i++) if (rl > 0.8 + i * 0.05) ang[i] += dt * 30;
      charge.set(rl < 0 ? s.ammo : Math.max(0, Math.floor((rl - 0.74) * 21)));
      lens.rotation.z = t * 0.1;
      chain.update(dt);
    },
    dispose() { chain.dispose(); charge.dispose(); hotMat.dispose(); lens.geometry.dispose(); },
  };
}
