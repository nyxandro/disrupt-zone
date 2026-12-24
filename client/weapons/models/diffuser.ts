/**
 * Диффузор: базука из офисного принтера. Из шума в казённике проступает взрыв о шести пальцах,
 * кольца по очереди гасят шум, а вместо дульного среза — рука, которая этот взрыв и кидает.
 */
import * as THREE from 'three';
import { TEAMS, type TeamId } from '../../../shared/config';
import type { WeaponModel } from '../../contracts';
import { damp, Spring } from '../../gfx/kit';
import { grip, hump, smooth, span } from './bits';
import { bands, cartridge, crown, cuff, foregripBody, handMaterial, inkLines, monitor, monitorMount, PANE_Z, rings, sheet } from './diffuserHand';
import { desk, fins, GRAPH, HATCH, hatch, INK, printer, SCREEN, tube, TY } from './diffuserParts';
import { diffusionMaterial, INKS, Panes } from './diffusion';
import { ANOD, anchor, fillet, forged, lensGlass, part as piece, turned } from './forge';
import { officeUber } from './officeArt';

export { INKS };
/** Насколько экран откинут к стрелку в покое. */
const FLIP = 0.16;
const part = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0) => piece(g, x, y, z, officeUber());
const cache = new Map<string, THREE.BufferGeometry>();
const once = (key: string, make: () => THREE.BufferGeometry) => { let g = cache.get(key); if (!g) { g = make(); cache.set(key, g); } return g; };

export function diffuserGun(team: TeamId, fp = false): WeaponModel {
  const tc = TEAMS[team].color, lod = fp ? '/fp' : '', zb = fp ? 0.054 : 0.19;
  const root = new THREE.Group();
  const body = part(forged(`diff/body/${team}${lod}`, (f) => {
    grip(f, GRAPH, INK, { fine: fp, accent: tc });
    // Ложемент: рукоять держит трубу снизу
    f.slab(fillet([[0.036, 0.076], [0.036, 0.052, 0.006], [0.004, 0.044, 0.01], [-0.09, 0.046, 0.008], [-0.112, 0.062], [-0.112, 0.076]], fp ? 3 : 1), 0.046, 0.0028, GRAPH, 0, 0, 0, ANOD);
    printer(f, tc, fp); desk(f, tc, fp); tube(f, tc, fp, zb); monitorMount(f, fp); inkLines(f, fp);
    rings(f, fp); cuff(f, tc, fp); foregripBody(f, tc, fp);
    fp ? fins(f, tc, fp, [Math.PI * 1.17, -Math.PI * 0.17], 0.012) : fins(f, tc, fp, [0.25, 0.75, 1.25, 1.75].map((k) => k * Math.PI), 0.135, 1.12);
  }));

  // Светящееся: патронник за стеклом люка и ленты колец
  const net = diffusionMaterial();
  const latent = new THREE.Mesh(once(`latent${lod}`, () => bands(new Panes().disc(0.0502, TY, zb + 0.002, fp ? 24 : 10).disc(0.0484, TY, -0.474, fp ? 14 : 12, true), fp ? 24 : 15).build()), net);
  const screen = new THREE.Group(); screen.position.set(SCREEN.x, SCREEN.y, SCREEN.z);
  const pane = new THREE.Mesh(once('screen', () => new Panes().screen(SCREEN.w, SCREEN.h, 0.004, 0).build()), net);
  pane.rotation.y = -Math.PI / 2; pane.position.set(-0.0006, 0, PANE_Z);
  screen.add(part(forged(`diff/monitor/${team}${lod}`, (f) => monitor(f, tc, fp))), pane);
  for (const m of [latent, pane]) m.userData.soft = true;

  const breech = new THREE.Group(); breech.position.set(HATCH.x, TY, zb + 0.0125);
  breech.add(part(forged(`diff/hatch/${team}${lod}`, (f) => hatch(f, tc, fp))));
  if (fp) { const glass = new THREE.Mesh(once('porthole', () => turned([[0, 0.0212], [0.02, 0.0196], [0.0355, 0.0152], [0.0448, 0.0108], [0.0446, 0.0025], [0, 0.0022]], 20)), lensGlass()); glass.position.x = -HATCH.x; glass.userData.soft = true; breech.add(glass); }

  const full = forged(`diff/cart${lod}`, (f) => cartridge(f, fp, false)), drained = forged(`diff/cart/dry${lod}`, (f) => cartridge(f, fp, true));
  const cart = part(full, 0, 0.214, -0.12);
  const paper = part(forged(`diff/paper${lod}`, (f) => sheet(f, fp)), 0, 0.218, -0.2);
  paper.rotation.x = -0.5; paper.userData.soft = true;
  const skin = handMaterial(), hand = piece(forged(`diff/crown${lod}`, (f) => crown(f, fp)), 0, TY, 0, skin);
  hand.userData.soft = true;

  const muzzle = anchor(0, TY, -0.55), foregrip = anchor(0, 0.012, -0.34);
  root.add(body, latent, screen, breech, cart, paper, hand, muzzle, foregrip);

  const flex = new Spring(0, 150, 9), flip = new Spring(FLIP, 220, 13), door = new Spring(0, 130, 10);
  let k = 1, shown = 1, feed = 1, prevAmmo = -1, since = 9;
  return {
    root, muzzle, foregrip, parts: { cart, paper, screen, breech, hand },
    update(dt, t, s) {
      const rl = s.reload, loaded = s.ammo > 0;
      since += dt;
      // Выстрел: пальцы разжимаются и кидают, по кольцам бежит волна.
      if (prevAmmo > s.ammo && rl < 0) { flex.kick(17); since = 0; }
      prevAmmo = s.ammo;
      // Заряд один: выстрелил — на экране шум и лист втянут, пока новый снаряд не «отрендерится» к концу перезарядки.
      k = rl >= 0 ? span(rl, 0.7, 1) : loaded ? Math.min(1, k + dt / 0.85) : 0;
      shown = damp(shown, k, 14, dt);
      net.u.uK.value = shown > 0.985 ? 1 : shown; net.u.uT.value = t; net.u.uPulse.value = Math.max(0, 1 - since * 1.6);
      feed = rl >= 0 ? smooth(span(rl, 0.68, 0.95)) : loaded ? Math.min(1, feed + dt * 1.1) : 0;
      const buzz = feed < 1 && feed > 0 ? Math.sin(t * 70) * 0.0012 : 0;
      paper.position.y = 0.128 + feed * 0.09 + buzz;
      paper.position.z = -0.151 - feed * 0.049;
      paper.visible = feed > 0.01;
      // Экран откинут к стрелку; палец при перезарядке прижимает его к корпусу, и он отщёлкивает обратно.
      screen.rotation.y = flip.update(rl > 0.78 && rl < 0.885 ? 0 : FLIP, dt);
      // Люк: распахнуть, вытряхнуть недосчитанное, захлопнуть кулаком.
      breech.rotation.y = Math.max(0, door.update(rl < 0 ? 0 : 1.4 * hump(rl, 0.225, 0.29, 0.705, 0.745), dt));
      // Пальцы: от скуки перебирают, пустые обвисают, ждут снаряд — барабанят, готово — потянулись.
      const wide = flex.update(0, dt), bored = loaded && rl < 0 ? 0 : 1, ready = rl < 0 ? 0 : hump(rl, 0.88, 0.94, 0.97, 1);
      for (let i = 0; i < 6; i++) {
        const drum = rl > 0.3 && rl < 0.88 ? Math.max(0, Math.sin(t * 9 - i * 0.75)) ** 3 * 0.3 : 0, idle = Math.sin(t * 1.25 + i * 1.7) * 0.045 + Math.sin(t * 0.7 + i * 2.6) * 0.035, b = skin.bend.value[i];
        b.x = damp(b.x, idle - bored * 0.26 + drum + ready * 0.5, 9, dt) ; b.y = damp(b.y, idle * 1.4 - bored * 0.5 - drum * 0.4 + ready * 0.45, 9, dt);
      }
      skin.open.value = wide;
      // Картридж: старый вылетает дугой влево перед лицом, новый возвращается той же дорогой и защёлкивается.
      const lift = rl < 0 ? 0 : hump(rl, 0.12, 0.24, 0.52, 0.64);
      // Новый перед установкой трясут, как тонер.
      const shake = rl < 0 ? 0 : hump(rl, 0.4, 0.42, 0.5, 0.52) * Math.sin(t * 36);
      cart.position.set(-lift * 0.42, 0.214 - lift * 0.05 + Math.sin(lift * Math.PI) * 0.13 + shake * 0.035, -0.12 - lift * 0.22);
      cart.rotation.set(0, 0, lift * 0.7 + shake * 0.2);
      cart.visible = !(rl > 0.25 && rl < 0.4);
      cart.geometry = loaded || rl >= 0.32 ? full : drained;
    },
    dispose() { net.dispose(); skin.dispose(); },
  };
}
