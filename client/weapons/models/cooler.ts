/** Боевой кулер: офисный кулер с перевёрнутой бутылью настоящей воды, краниками, помпой и пожарным стволом. */
import * as THREE from 'three';
import { TEAMS, type TeamId } from '../../../shared/config';
import type { WeaponModel } from '../../contracts';
import { damp, Spring } from '../../gfx/kit';
import { grip, hump, span } from './bits';
import { barrel, BOT, bottleTrim, casing, collar, DIAL, display, foregripBody, gauge, needle as needleShape, niche, plumbing, PUMP, pump as pumpShape, stock, tap } from './coolerParts';
import { anchor, forged, lensGlass, part as piece, turned } from './forge';
import { BUBBLES, Liquid } from './liquid';
import { officeUber } from './officeArt';

const part = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0) => piece(g, x, y, z, officeUber());
let lens: THREE.BufferGeometry | undefined;

export function coolerGun(team: TeamId, fp = false): WeaponModel {
  const tc = TEAMS[team].color, lod = fp ? '/fp' : '';
  const root = new THREE.Group();
  const body = part(forged(`cooler/body/${team}${lod}`, (f) => {
    grip(f, '#1a58bd', '#14161d', { fine: fp, accent: tc });
    casing(f, tc, fp); niche(f, fp); collar(f, fp); gauge(f, fp); display(f, fp); plumbing(f, fp); barrel(f, tc, fp); foregripBody(f, tc, fp);
    if (!fp) stock(f);
  }));
  const tapHot = part(forged(`cooler/tapHot${lod}`, (f) => tap(f, '#ab1420', fp)), -0.06, 0.108, -0.075);
  const tapCold = part(forged(`cooler/tapCold${lod}`, (f) => tap(f, '#134aa6', fp)), -0.06, 0.108, -0.145);
  const needle = part(forged('cooler/needle', needleShape), DIAL.x, DIAL.y + 0.0113 * Math.sin(-DIAL.rx), DIAL.z + 0.0113 * Math.cos(DIAL.rx));
  needle.rotation.x = DIAL.rx;
  const pump = part(forged(`cooler/pump/${team}${lod}`, (f) => pumpShape(f, tc, fp)), PUMP.x, PUMP.y, PUMP.z);

  const bottle = new THREE.Group();
  bottle.position.set(BOT.x, BOT.y, BOT.z); bottle.rotation.set(BOT.tiltX, 0, BOT.tiltZ);
  const liquid = new Liquid(fp);
  // Из глаз бутыль чуть меньше настоящей: полная закрывала врага справа от прицела
  const glassware = new THREE.Group(); glassware.scale.setScalar(fp ? 0.88 : 1); glassware.add(part(forged(`cooler/bottle${lod}`, (f) => bottleTrim(f, fp))), liquid.mesh); bottle.add(glassware);

  const muzzle = anchor(0, 0.1, -0.45), foregrip = anchor(0, 0.012, -0.32);
  root.add(body, tapHot, tapCold, needle, pump, bottle, muzzle, foregrip);
  if (fp) {
    lens ??= turned([[0, 0.0168], [0.0095, 0.0163], [0.018, 0.0149], [DIAL.r - 0.0034, 0.0128]], 26);
    const glass = new THREE.Mesh(lens, lensGlass()); glass.position.set(DIAL.x, DIAL.y, DIAL.z); glass.rotation.x = DIAL.rx; glass.userData.soft = true; root.add(glass);
  }

  const press = new Spring(0, 200, 9), nd = new Spring(0, 120, 9);
  const life = Float32Array.from({ length: BUBBLES }, () => 1), size = new Float32Array(BUBBLES);
  let gulp = 0, flow = 0, beat = 0;
  return {
    root, muzzle, foregrip, parts: { bottle, tapHot, tapCold, needle, pump },
    update(dt, t, s) {
      const rl = s.reload;
      flow = damp(flow, s.firing ? 1 : 0, 12, dt);
      const o = press.update(s.firing ? 1 : 0, dt);
      tapHot.rotation.x = Math.sin(t * 38) * 0.18 * flow; tapCold.rotation.x = -o * 0.75; tapCold.rotation.z = -o * 0.15;
      // Гармошка качает: резко вниз, упруго вверх; после замены бутыли — два контрольных качка.
      beat += dt * (flow > 0.05 ? 5.2 : 0); const c = beat % 1, prime = rl < 0 ? 0 : hump(rl, 0.86, 0.89, 0.89, 0.92) + hump(rl, 0.93, 0.96, 0.96, 0.99);
      pump.scale.set(1, 1 - 0.46 * Math.max(prime, flow * (c < 0.35 ? c / 0.35 : (1 - c) / 0.65)), 1);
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
      // Буль: крупные пузыри из горлышка, пока льём и сразу после замены; в покое изредка всплывает мелочь.
      gulp -= dt;
      const active = (s.firing || rl > 0.68) && fill > 0.08;
      for (let i = 0; i < BUBBLES; i++) {
        if (life[i] >= 1 && gulp <= 0 && fill > 0.08) { life[i] = 0; gulp = active ? 0.085 : 0.7 + (i % 4) * 0.35; size[i] = active ? 0.0045 + ((i * 7) % 5) * 0.0019 : 0.0021 + (i % 3) * 0.0008; }
        life[i] = Math.min(1, life[i] + dt * (active ? 1.7 : 0.75));
        const l = life[i], a = i * 2.4 + 2.2 + l * 1.6, w = (0.012 + ((i * 5) % 7) * 0.0062) * Math.min(1, 0.25 + l * 1.6), wob = Math.sin(l * 17 + i) * 0.0032;
        liquid.bubbles[i].set(Math.cos(a) * w + wob, 0.032 + l * (0.02 + 0.158 * fill), Math.sin(a) * w - wob, l >= 1 ? 0 : size[i] * (0.55 + 0.45 * l));
      }
    },
    dispose() { liquid.dispose(); },
  };
}
