/** Токеномёт: пулемёт из игрового автомата. Монеты пересыпаются в стеклянном барабане, лента тянет их в приёмник, касса печатает чек. */
import * as THREE from 'three';
import { TEAMS, type TeamId } from '../../../shared/config';
import type { WeaponModel } from '../../contracts';
import { damp, Spring } from '../../gfx/kit';
import { grip, hump, span } from './bits';
import { anchor, forged, part, turned } from './forge';
import { glassware } from './glassware';
import { CoinBin, DRUM } from './tokenBin';
import { agitator, backPanel, barrelBlock, BY, cooling, desk, drumFrame, FORE, lever, lid, receiver } from './tokenParts';
import { DESK, DIAL, Register, TUBE } from './tokenRegister';

export function tokenGun(team: TeamId, fp = false): WeaponModel {
  const tc = TEAMS[team].color, lod = fp ? '/fp' : '', COINS = fp ? 21 : 12;
  const root = new THREE.Group();
  const body = part(forged(`token/body/${team}${lod}`, (f) => {
    grip(f, '#2b303d', '#14161e', { fine: fp, accent: tc });
    receiver(f, tc, fp); backPanel(f, tc, fp); desk(f, tc, fp); drumFrame(f, tc, fp); cooling(f, tc, fp);
  }));
  const barrels = part(forged(`token/barrels${lod}`, (f) => barrelBlock(f, fp)), 0, BY, -0.27);
  const cover = part(forged(`token/lid/${team}${lod}`, (f) => lid(f, tc, fp)), 0, 0.162, DRUM.z - 0.045);
  const arm = part(forged(`token/lever${lod}`, (f) => lever(f, fp)), 0.0445, 0.112, 0.048);

  const rotor = new THREE.Group();
  rotor.position.set(0, DRUM.y, DRUM.z);
  rotor.add(part(forged(`token/agitator/${team}${lod}`, (f) => agitator(f, tc, fp))));
  const bin = new CoinBin(COINS, fp ? 3 : 2, fp);

  const glass = glassware(`token${lod}`, (put) => {
    const { y, z, r, half } = DRUM, seg = fp ? 26 : 14;
    put(turned([[0.0125, half - 0.001], [r - 0.008, half - 0.001]], seg), 0, y, z, 0, Math.PI / 2); put(turned([[0.0125, half - 0.001], [r - 0.008, half - 0.001]], seg), 0, y, z, 0, -Math.PI / 2);
    put(turned([[r, half - 0.004], [r, -half + 0.004]], seg), 0, y, z, 0, Math.PI / 2);
    if (!fp) return;
    const q = new THREE.Matrix4().makeRotationX(DESK.rx).setPosition(0, DESK.y, DESK.z), p = new THREE.Vector3();
    // Лампы: купол с запаянным носиком
    for (const s of [-1, 1]) { p.set(s * TUBE.x, TUBE.y, TUBE.z).applyMatrix4(q); put(turned([[0, 0.0246], [0.0021, 0.022], [0.0068, 0.0206], [0.0112, 0.018], [TUBE.r, 0.0134], [TUBE.r, -0.018]], 12), p.x, p.y, p.z, DESK.rx - Math.PI / 2, 0, 0.55); }
    put(turned([[0, 0.0032], [0.0095, 0.0021], [0.0147, 0]], 16), DIAL.x, DIAL.y, DIAL.z + 0.0006, 0, 0, 0.3);
  });
  const desktop = new Register(fp);
  desktop.mesh.userData.soft = true;

  const muzzle = anchor(0, BY, -0.53), foregrip = anchor(0, 0.0, FORE);
  root.add(body, barrels, cover, arm, rotor, bin.coins, bin.links, glass, desktop.mesh, muzzle, foregrip);

  const pull = new Spring(0, 210, 11);
  let spin = 0, angle = 0, tumble = 0, paper = 0.034, prevAmmo = -1, gauge = 1;
  return {
    root, muzzle, foregrip, parts: { barrels, lid: cover, drum: rotor, glass, lever: arm },
    update(dt, t, s) {
      const rl = s.reload;
      if (prevAmmo > s.ammo && rl < 0) { bin.pull(); bin.jolt(0.28); pull.kick(1.6); }
      prevAmmo = s.ammo;
      spin = damp(spin, s.firing ? 42 : rl > 0.86 ? 16 : 0, s.firing ? 14 : 2.6, dt);
      barrels.rotation.z -= spin * dt;
      cover.rotation.x = rl < 0 ? 0 : -2.1 * hump(rl, 0.1, 0.2, 0.8, 0.86);
      const left = s.ammo / s.mag, fill = rl < 0 ? left : rl < 0.3 ? left * (1 - span(rl, 0.12, 0.28)) : span(rl, 0.36, 0.76);
      // Барабан крутится, пока стреляем; после пересчёта монет его раскручивают рычагом
      tumble = damp(tumble, s.firing ? 7.5 : rl > 0.82 && rl < 0.95 ? 11 : 0, s.firing ? 9 : 3.4, dt); angle += tumble * dt; rotor.rotation.x = angle;
      bin.fill(Math.ceil(fill * COINS - 1e-4)); bin.update(dt, root.matrixWorld, tumble, rl < 0 ? s.ammo : rl > 0.8 ? s.mag : 0);
      arm.rotation.x = pull.update(rl < 0 ? 0 : hump(rl, 0.8, 0.86, 0.88, 0.95) * 1.15, dt);
      // Чек растёт с каждой потраченной монетой; перед закупкой его отрывают
      paper = damp(paper, rl < 0 ? 0.034 + (1 - left) * 0.07 : rl > 0.06 ? 0.006 : paper, rl < 0 ? 16 : 30, dt); desktop.paper(paper);
      gauge = damp(gauge, fill, 7, dt); desktop.needle(gauge + (spin > 1 ? Math.sin(t * 61) * 0.012 : 0));
      // Во время покупки токенов счётчик крутит случайные цифры, потом набегает.
      desktop.set(rl < 0 ? s.ammo : rl < 0.34 ? (t * 97) % 99 : fill * s.mag, rl < 0 && s.ammo <= s.mag * 0.25);
    },
    dispose() { desktop.dispose(); bin.dispose(); },
  };
}
