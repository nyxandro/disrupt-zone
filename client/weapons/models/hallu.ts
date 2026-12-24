/** Галлюциноген 9000: толстый дробовик-мегафон с радужными трубками и глазом, который за всеми следит. */
import { W, WEAPONS } from '../../../shared/weapons';
import * as THREE from 'three';
import { TEAMS, type TeamId } from '../../../shared/config';
import type { WeaponModel } from '../../contracts';
import { PALETTE as C, Spring } from '../../gfx/kit';
import { anchor, blob, forged, FX, GOLD, METAL, part, RUBBER } from './forge';
import { Gauge, grip, hump, span } from './bits';

const PUMP_Z = -0.3;
/** Передёргивание: через сколько секунд после выстрела цевьё пошло назад и сколько длится ход. */
export const PUMP = { delay: 0.2, back: 0.13, forward: 0.17, travel: 0.085 } as const;

export function halluGun(team: TeamId, fp = false): WeaponModel {
  const tc = TEAMS[team].color;
  const root = new THREE.Group();
  const body = part(forged(`hallu/body/${team}${fp ? '/fp' : ''}`, (f) => {
    grip(f, '#4b1fa8', C.ink);
    f.add(blob(0.112, 0.118, 0.31, 0.62, 12), C.violet, 0, 0.112, -0.055);
    f.ring(0.0605, 0.05, 0.016, tc, 0, 0.112, -0.178, { glow: 0.5 }, 14);
    f.ring(0.0605, 0.05, 0.016, '#ffd23f', 0, 0.112, 0.05, GOLD, 14);
    f.decal('hallu', 0.13, 0.044, C.violet, -0.0565, 0.115, -0.06, { ry: -Math.PI / 2 });
    f.decal('hallu', 0.13, 0.044, C.violet, 0.0565, 0.115, -0.06, { ry: Math.PI / 2 });
    f.decal('trust', 0.09, 0.027, C.violet, -0.049, 0.07, 0.015, { ry: -Math.PI / 2, rz: 0.06, rx: 0.5 });
    // Приклад-запятая
    if (!fp) f.slab([[0.06, 0.15], [0.14, 0.135], [0.24, 0.142], [0.262, 0.125], [0.262, 0.022], [0.236, 0.008], [0.19, 0.045], [0.13, 0.08], [0.06, 0.075]], 0.044, 0.01, C.pink);
    if (!fp) f.box(0.05, 0.125, 0.022, 0.01, C.ink, 0, 0.074, 0.266, RUBBER);
    else { f.drum(0.03, 0.014, C.pink, 0, 0.108, 0.1, {}, 14); f.ring(0.034, 0.026, 0.01, '#ffd23f', 0, 0.108, 0.1, GOLD, 14); }
    // Ствол, трубчатый магазин
    f.rod(0.036, 0.26, '#4b1fa8', 0, 0.118, -0.31, {}, 12);
    f.rod(0.017, 0.25, C.steel, 0, 0.064, -0.31, METAL, 8);
    f.box(0.03, 0.05, 0.02, 0.006, C.ink, 0, 0.082, -0.425);
    // Раструб мегафона: снаружи кремовый, внутри радуга уходит в глубину
    f.lathe([[0.036, -0.41], [0.044, -0.44], [0.062, -0.5], [0.092, -0.555], [0.124, -0.6]], C.cream, 0, 0.118, 0, {}, 18);
    f.lathe([[0.116, -0.6], [0.09, -0.565], [0.058, -0.505], [0.002, -0.43]], '#ffffff', 0, 0.118, 0, { glow: FX.rainbow + 0.8, phase: (p) => p.z * 7 }, 18);
    f.ring(0.128, 0.112, 0.016, tc, 0, 0.118, -0.6, { glow: 0.35 }, 18);
    // Кнопка громкости мегафона и ремешок
    f.box(0.02, 0.018, 0.05, 0.006, C.ink, 0.048, 0.155, -0.12); f.box(0.012, 0.01, 0.016, 0.003, '#ff3b47', 0.056, 0.161, -0.11, { glow: 1.2 });
    // Глазница
    f.lathe([[0.02, -0.03], [0.046, -0.02], [0.05, 0], [0.044, 0.016]].map(([r, z]) => [r, -z]), '#4b1fa8', 0, 0.183, 0.0, { rx: Math.PI / 2 }, 16);
  }));
  const tubes = part(forged('hallu/tubes', (f) => {
    // Трубки обвивают ствол и ныряют в раструб
    for (let k = 0; k < 4; k++) {
      const a0 = 0.35 + k * 0.82;
      const pts = [0, 1, 2, 3, 4, 5, 6].map((i) => { const u = i / 6, a = a0 + u * 2.2, r = 0.047 + Math.sin(u * Math.PI) * 0.018; return [Math.cos(a) * r, 0.118 + Math.sin(a) * r, -0.13 - u * 0.33]; });
      f.tube(pts, 0.0085, '#ffffff', { glow: FX.rainbow + 1.5, phase: (p) => p.z * 3.2 + k * 0.25 }, 11, 5);
    }
  }));
  const pump = part(forged(`hallu/pump/${team}`, (f) => {
    f.drum(0.033, 0.125, '#ff6b35', 0, 0, 0, { rough: 0.7 }, 10);
    for (let i = 0; i < 4; i++) f.ring(0.037, 0.028, 0.014, C.ink, 0, 0, -0.042 + i * 0.028, RUBBER, 10);
    f.box(0.012, 0.018, 0.06, 0.004, tc, 0, 0.036, 0.01);
  }), 0, 0.062, PUMP_Z);
  const foregrip = anchor(0, 0, 0);
  pump.add(foregrip);

  const eye = new THREE.Group();
  eye.position.set(0, 0.196, 0);
  const ball = part(forged('hallu/eye', (f) => {
    const cap = (a: number, b: number, r: number, n: number) => Array.from({ length: n }, (_, i) => { const q = b + ((a - b) * i) / (n - 1); return [Math.sin(q) * r, -Math.cos(q) * r]; });
    f.lathe(cap(0.52, 2.3, 0.042, 5), '#fffdf6', 0, 0, 0, { rough: 0.12 }, 14);
    f.lathe(cap(0.24, 0.53, 0.0422, 2), '#7cff5b', 0, 0, 0, { rough: 0.1, glow: 0.55 }, 14);
    f.lathe(cap(0, 0.26, 0.0425, 2), '#0b0714', 0, 0, 0, { rough: 0.05 }, 12);
    f.ball(0.006, '#ffffff', 0.009, 0.013, -0.0405, { glow: 1.6 }, 6);
    // Красные прожилки: не спал с прошлого релиза
    for (const [a, l] of [[0.5, 0.9], [2.1, 1], [3.7, 0.85], [5.2, 1.05]]) f.tube([0, 0.5, 1].map((u) => { const q = 0.75 + u * 0.55 * l, w = a + Math.sin(u * 5) * 0.14; return [Math.sin(q) * Math.cos(w) * 0.0422, Math.sin(q) * Math.sin(w) * 0.0422, -Math.cos(q) * 0.0422]; }), 0.0008, '#ff5a66', {}, 3, 3);
  }));
  const shell = (key: string, color: string) => part(forged(key, (f) => {
    const g = new THREE.SphereGeometry(0.0455, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    f.add(g, color, 0, 0, 0); f.ring(0.0475, 0.0435, 0.006, '#4b1fa8', 0, 0.0005, 0, { rx: Math.PI / 2 }, 12);
  }));
  const lidUp = shell('hallu/lid', C.pink), lidLow = shell('hallu/lid', C.pink);
  eye.add(ball, lidUp, lidLow);

  const shells = new Gauge(WEAPONS[W.HALLU].mag, (f, i) => f.rod(0.0062, 0.008, '#fff', Math.cos(2.6 - i * 0.52) * 0.04, 0.112 + Math.sin(2.6 - i * 0.52) * 0.04, 0.1, {}, 6), (i) => ['#ff3b47', '#ff6b35', '#ffd23f', '#7cff5b', '#22d3ee'][i]);
  const muzzle = anchor(0, 0.118, -0.6);
  root.add(body, tubes, pump, eye, shells.mesh, muzzle);

  const lx = new Spring(0, 160, 15), ly = new Spring(0, 160, 15), lids = new Spring(0.62, 260, 17), size = new Spring(1, 320, 13);
  let nextLook = 0, tx = 0, ty = 0, blink = 1.4, prevAmmo = -1, pumpT = 9;
  const seed = Math.random() * 40;
  return {
    root, muzzle, foregrip, parts: { pump, eye, ball, lidUp, lidLow, tubes },
    update(dt, t, s) {
      const rl = s.reload;
      if (prevAmmo > s.ammo && rl < 0) { pumpT = 0; size.kick(7); lids.kick(-9); ly.kick(-6); }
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
      const p = pumpT - PUMP.delay;
      let slide = p < 0 ? 0 : p < PUMP.back ? span(p, 0, PUMP.back) ** 0.6 : 1 - span(p, PUMP.back + 0.03, PUMP.back + 0.03 + PUMP.forward) ** 2;
      if (rl >= 0) slide = Math.max(hump(rl, 0.04, 0.1, 0.84, 0.88), hump(rl, 0.89, 0.92, 0.93, 0.97));
      pump.position.z = PUMP_Z + slide * PUMP.travel;
      shells.set(rl < 0 ? s.ammo : Math.max(s.ammo * (1 - span(rl, 0.05, 0.12)), Math.floor(span(rl, 0.24, 0.8) * (WEAPONS[W.HALLU].mag + 0.01))) | 0);
    },
    dispose() { shells.dispose(); },
  };
}
