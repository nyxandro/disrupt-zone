/** Рельса RTX 9090: снайперка, собранная вокруг огромной видеокарты; приклад — блок питания, прицел — монокль. */
import { W, WEAPONS } from '../../../shared/weapons';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TEAMS, type TeamId } from '../../../shared/config';
import type { WeaponModel } from '../../contracts';
import { clamp01, damp } from '../../gfx/kit';
import { anchor, forged, GOLD, lensGlass, ownUber, part, turned } from './forge';
import { Dangle, Gauge, grip, hump, span } from './bits';
import { fan } from './hardware';
import { accelerator, bracket, card, CHARGE, coilSet, CY, FAN_X, FAN_Z, foregripBody, monocle, power, SCOPE, stock } from './railParts';

export { SCOPE } from './railParts';

let lensShape: THREE.BufferGeometry | undefined;
function lensGeo() {
  if (lensShape) return lensShape;
  const dome = turned([[0, 0.0046], [0.009, 0.0043], [0.018, 0.0033], [0.027, 0.0016], [0.0342, -0.0006]], 18);
  const back = dome.clone().rotateY(Math.PI);
  lensShape = mergeGeometries([dome, back]); return lensShape;
}

/** Клякса термопасты лицом в −X: рваный край и завитки, как после размазывания пальцем. */
function dollop(): THREE.BufferGeometry {
  const rows = 8, n = 30, pos = [-0.0062, 0, 0], idx: number[] = [], g = new THREE.BufferGeometry();
  for (let i = 1; i <= rows; i++) for (let j = 0; j < n; j++) {
    const q = i / rows, a = (j / n) * Math.PI * 2, edge = q * (1 + 0.1 * Math.sin(a * 3 + 0.7) + 0.07 * Math.sin(a * 5 + 2) + 0.05 * Math.sin(a * 8));
    pos.push(-0.0048 * (1 - q ** 3) ** 0.6 - 0.0021 * Math.sin(q * 13 - a * 2) * (1 - q ** 6) * Math.min(1, q * 3), Math.cos(a) * edge * 0.02, Math.sin(a) * edge * 0.026);
    const at = 1 + (i - 1) * n, k = (j + 1) % n;
    if (i === 1) idx.push(0, at + k, at + j); else idx.push(at - n + j, at + k, at + j, at - n + j, at - n + k, at + k);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function railGun(team: TeamId, fp = false): WeaponModel {
  const tc = TEAMS[team].color, lod = fp ? '/fp' : '';
  const root = new THREE.Group();
  const body = part(forged(`rail/body/${team}${lod}`, (f) => {
    grip(f, '#2b2f3c', '#15171f', { fine: fp, accent: tc });
    card(f, tc, fp); bracket(f, tc, fp); power(f, tc, fp);
    accelerator(f, tc, fp); monocle(f, fp); foregripBody(f, tc, fp);
    if (!fp) stock(f, tc);
  }));

  const hotMat = ownUber();
  const coils = part(forged(`rail/coils${lod}`, (f) => coilSet(f, fp)), 0, CY, -0.5, hotMat);

  const fans = FAN_Z.map((z) => part(forged(`rail/fan${lod}`, (f) => {
    f.at(0, 0, 0, { ry: -Math.PI / 2 }, () => {
      fan(f, { r: 0.0665, hub: 0.0195, n: 9, depth: 0.0155, color: '#262b37', blade: '#4a5163', ringed: fp, sec: fp ? 3 : 2, seg: fp ? 2 : 1, sides: fp ? 12 : 7 });
      f.decal('hub', 0.0322, 0.0322, '#262b37', 0, 0, 0.0089, { rough: 0.3 });
    });
  }), FAN_X, CY, z));
  // Линза: два купола спина к спине, поэтому стекло видно с обеих сторон, а рисуется одним проходом
  const lens = new THREE.Mesh(lensGeo(), lensGlass());
  lens.position.set(0, SCOPE.y, SCOPE.z);
  // Тюбик термопасты живёт в модели: при перезарядке он «выезжает» на кристалл
  const paste = part(forged('rail/paste', (f) => { f.add(dollop(), '#98a2b0', 0, 0, 0, { rough: 0.34, metal: 0.25, tex: 'none', wear: 0, ao: 0 }); }), -0.0395, CY, FAN_Z[1]);
  paste.visible = false;
  const chain = new Dangle('monocle', fp ? 4 : 3, 0.0225, (f) => { for (const i of [0, 1]) f.torus(0.0046, 0.0012, '#d9a02e', 0, 0, -0.0055 - i * 0.0112, { ry: Math.PI / 2, rz: i * Math.PI / 2, sx: 1.5, ...GOLD, tex: 'none' }, fp ? 7 : 5, 3); }, null, { stiff: 55, follow: 60, damp: 3.5 });
  chain.group.position.set(0.0452, SCOPE.y - 0.0075, SCOPE.z);

  // Заряд виден стрелку на планке: столбик светящихся кирпичиков
  const charge = new Gauge(WEAPONS[W.RAIL].mag, (f, i) => f.box(0.0188, 0.0112, 0.0042, fp ? 0.0014 : 0, '#fff', CHARGE.x, CHARGE.y + i * CHARGE.step, 0.0345, { rough: 0.2 }), (i) => (i ? '#4cc400' : '#ff6a0c'), '#1a1e29', 0.8);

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
      fans[1].position.set(FAN_X - off * 0.05, CY + off * 0.095, FAN_Z[1] + off * 0.02);
      fans[1].rotation.z = off * 1.2;
      paste.visible = rl > 0.26 && rl < 0.7;
      if (paste.visible) { const k = span(rl, 0.26, 0.4), q = span(rl, 0.42, 0.58); paste.scale.set(k * (1 - q * 0.6), k * (1 + q * 1.1), k * (1 + q)); }
      if (rl > 0.8) for (let i = 0; i < 3; i++) if (rl > 0.8 + i * 0.05) ang[i] += dt * 30;
      charge.set(rl < 0 ? s.ammo : Math.max(0, Math.floor((rl - 0.74) * 21)));
      lens.rotation.z = t * 0.1;
      chain.update(dt);
    },
    dispose() { chain.dispose(); charge.dispose(); hotMat.dispose(); },
  };
}
