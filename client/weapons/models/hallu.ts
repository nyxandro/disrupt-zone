/** Галлюциноген 9000: дробовик-граммофон из вишни и латуни. В ампулах кипят ответы, глаз следит за всеми, раструб выдаёт девять версий сразу. */
import { W, WEAPONS } from '../../../shared/weapons';
import * as THREE from 'three';
import { TEAMS, type TeamId } from '../../../shared/config';
import type { WeaponModel } from '../../contracts';
import { damp, Spring } from '../../gfx/kit';
import { grip, hump, span } from './bits';
import { anchor, forged, hose, part, turned } from './forge';
import { glassware } from './glassware';
import { brewGeometry, HalluBrew } from './halluBrew';
import { barrel, COIL, eyeball, eyelid, EYE, fittings, FLASK, gauge, goo, horn, HY, LENS, MOUTH, pump as pumpShape, rear, receiver, socket, stock, TUBES, vessels } from './halluParts';

const PUMP_Z = -0.3;
/** Передёргивание: через сколько секунд после выстрела цевьё пошло назад и сколько длится ход. */
export const PUMP = { delay: 0.2, back: 0.13, forward: 0.17, travel: 0.085 } as const;
const brews = new Map<boolean, THREE.BufferGeometry>();

export function halluGun(team: TeamId, fp = false): WeaponModel {
  const tc = TEAMS[team].color, lod = fp ? '/fp' : '', MAG = WEAPONS[W.HALLU].mag;
  const root = new THREE.Group();
  const body = part(forged(`hallu/body/${team}${lod}`, (f) => {
    grip(f, '#571a10', '#1f0d0c', { fine: fp, accent: '#cf9330' });
    receiver(f, tc, fp); barrel(f, tc, fp); horn(f, tc, fp); fittings(f, tc, fp); socket(f, tc, fp); rear(f, fp); gauge(f, fp);
    if (!fp) stock(f);
  }));
  const tubes = part(forged(`hallu/tubes${lod}`, (f) => goo(f, fp)));
  tubes.castShadow = false;
  const pump = part(forged(`hallu/pump/${team}${lod}`, (f) => pumpShape(f, tc, fp)), 0, 0.0635, PUMP_Z);
  const foregrip = anchor(0, 0, 0);
  pump.add(foregrip);

  const eye = new THREE.Group();
  eye.position.set(0, EYE.y, 0);
  const ball = part(forged(`hallu/eye${lod}`, (f) => eyeball(f, fp)));
  // Роговица: выпуклое стекло поверх радужки, в нём бегает отражение окна
  if (fp) ball.add(glassware('hallu/cornea', (put) => put(turned([0, 0.14, 0.28, 0.4, 0.5].map((a) => [Math.sin(a) * (EYE.r + 0.0012), -Math.cos(a) * (EYE.r + 0.0012) - 0.0022 * (1 - (a / 0.5) ** 2)]).reverse(), 18))));
  const lidUp = part(forged(`hallu/lid${lod}`, (f) => eyelid(f, fp, true))), lidLow = part(forged(`hallu/lidLow${lod}`, (f) => eyelid(f, fp, false)));
  eye.add(ball, lidUp, lidLow);

  const list = vessels(fp);
  if (!brews.has(fp)) brews.set(fp, brewGeometry(list, fp ? 8 : 5));
  const brew = new HalluBrew(brews.get(fp)!);
  const glass = glassware(`hallu${lod}`, (put) => {
    const { x, y, z, r } = FLASK, n = fp ? 16 : 9, up = -Math.PI / 2;
    // Колба: шар с горлышком
    const wall: number[][] = [[0.0118, 0.044], [0.011, 0.036]]; for (let i = 0; i <= 8; i++) { const a = 0.38 + (i / 8) * (Math.PI - 0.38); wall.push([Math.sin(a) * r, Math.cos(a) * r]); }
    put(turned(wall, n, 70), x, y, z, up);
    for (const t of TUBES(fp)) put(hose(t, fp ? 0.0078 : 0.009, { seg: fp ? 13 : 7, rad: fp ? 5 : 3 }));
    put(hose(COIL, 0.0048, { seg: fp ? 11 : 6, rad: fp ? 5 : 3 }));
    for (const v of list.slice(1)) put(turned([[v.r + 0.0015, v.half], [v.r + 0.0015, -v.half]], fp ? 10 : 5), v.x, v.y, v.z, up);
    // Линза в раструбе
    put(turned([[LENS.r, LENS.z], [0.066, LENS.z - 0.0095], [0.046, LENS.z - 0.0165], [0.023, LENS.z - 0.0205], [0, LENS.z - 0.022]], fp ? 20 : 12), 0, HY, 0);
  });
  glass.renderOrder = 1;

  const muzzle = anchor(0, HY, MOUTH);
  root.add(body, tubes, pump, eye, brew.mesh, glass, muzzle);

  const lx = new Spring(0, 160, 15), ly = new Spring(0, 160, 15), lids = new Spring(0.62, 260, 17), size = new Spring(1, 320, 13);
  let nextLook = 0, tx = 0, ty = 0, blink = 1.4, prevAmmo = -1, pumpT = 9, boil = 0;
  const seed = Math.random() * 40;
  return {
    root, muzzle, foregrip, parts: { pump, eye, ball, lidUp, lidLow, tubes, glass },
    update(dt, t, s) {
      const rl = s.reload;
      if (prevAmmo > s.ammo && rl < 0) { pumpT = 0; size.kick(7); lids.kick(-9); ly.kick(-6); boil = 1; }
      prevAmmo = s.ammo;
      pumpT += dt;
      // Взгляд: перескакивает с места на место, иногда косится на хозяина.
      if ((nextLook -= dt) <= 0) {
        nextLook = 0.35 + ((Math.sin((t + seed) * 91.7) + 1) / 2) * 1.5;
        const r = Math.sin((t + seed) * 53.1), q = Math.sin((t + seed) * 31.3);
        tx = q > 0.35 ? 2.7 * Math.sign(r || 1) : r * 1.5; ty = q > 0.35 ? 0.2 : q * 0.4;
      }
      if (rl >= 0) { // «Придумывает»: закатывает глаз и водит им по кругу
        const a = rl * 26; tx = Math.sin(a) * 0.9 + 2.6; ty = 0.45 + Math.cos(a) * 0.35;
      }
      eye.rotation.y = lx.update(tx, dt); ball.rotation.x = ly.update(ty, dt);
      if ((blink -= dt) < -0.13) blink = 1.6 + ((Math.sin(t * 17.3) + 1) / 2) * 3;
      const open = blink < 0 ? 0.04 : rl >= 0 ? 0.5 + Math.sin(rl * 40) * 0.12 : s.ammo === 0 ? 0.3 : 0.74;
      const o = Math.max(0, lids.update(open, dt));
      lidUp.rotation.x = o * 1.15; lidLow.rotation.x = Math.PI - o * 0.95;
      ball.scale.setScalar(size.update(1, dt));
      // Дышит: веки и шар медленно раздуваются, после выстрела — часто
      const puff = 1 + (0.012 + 0.012 * boil) * Math.sin(t * (1.9 + 3 * boil)); eye.scale.set(puff, 1 + (puff - 1) * 1.8, puff);
      const p = pumpT - PUMP.delay;
      let slide = p < 0 ? 0 : p < PUMP.back ? span(p, 0, PUMP.back) ** 0.6 : 1 - span(p, PUMP.back + 0.03, PUMP.back + 0.03 + PUMP.forward) ** 2;
      if (rl >= 0) slide = Math.max(hump(rl, 0.04, 0.1, 0.84, 0.88), hump(rl, 0.89, 0.92, 0.93, 0.97));
      pump.position.z = PUMP_Z + slide * PUMP.travel;
      // Ампула на выстрел: выкипает до дна; при перезарядке наполняются по одной
      const doses = rl < 0 ? s.ammo : Math.max(s.ammo * (1 - span(rl, 0.05, 0.12)), Math.floor(span(rl, 0.24, 0.8) * (MAG + 0.01))) | 0;
      for (let i = 0; i < MAG; i++) brew.fill[i + 1] = damp(brew.fill[i + 1], i < doses ? 1 : 0, 9, dt);
      boil = damp(boil, rl >= 0 ? 0.8 : 0, rl >= 0 ? 6 : 1.3, dt);
      brew.update(t, boil);
    },
    dispose() { brew.dispose(); },
  };
}
