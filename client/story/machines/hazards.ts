/** Ловушки карты. Цикл видно без подсказок: на полу наливается разметка, механизм готовится, потом бьёт ровно по своему блоку. */
import * as THREE from 'three';
import { hazardAt, type HazardDef, type HazardState } from '../../../shared/sim/machines';
import type { Path } from '../../../shared/sim/paths';
import { S } from '../../fx/styles';
import type { Builder } from '../../world/props/build';
import * as Form from '../../world/props/forms';
import { INK, danger, plate, print, tape } from './art';
import { K } from './sheets';
import { BLAZE, drop, rise, rnd, v3, type Shop, type Unit } from './shop';
import { SIGN, hue } from './theme';

/** Блок ловушки: размеры, середина относительно её точки и пол под ней. */
interface Body { w: number; h: number; d: number; x: number; y: number; z: number; /** Низ блока. */ low: number; def: HazardDef; path: Path | null; note: string; /** Сколько от верха блока до потолка; 9 — его нет. */ sky: number }
/** on — бьёт 0..1 плавно, warn — предупреждение 0..1, power — включена ли вообще. */
interface Now { on: number; warn: number; hot: boolean; power: number; p: THREE.Vector3; since: number }
type Move = (n: Now, dt: number, t: number, near: boolean) => void;
interface Look { /** Рисовать ли полосатую разметку на полу. */ mark: boolean; build(s: Shop, b: Body): Move }

const X90 = [Math.PI / 2, 0, 0] as const, UP = [-Math.PI / 2, 0, 0] as const, BACK = [0, Math.PI, 0] as const, NO = [0, 0, 0] as const;
const box = (b: Builder, w: number, h: number, d: number, c: string, x: number, y: number, z: number, cut = 0.02) => b.box(w, h, d, c, x, y, z, { c: cut });
const RED = hue(SIGN.danger), AMBER = hue(SIGN.warn), WHITE = hue('#ffffff'), ARC = hue('#7fdcff');

/** Вдоль чего бьёт струя или луч: самая длинная сторона блока. */
function axis(b: Body): { u: THREE.Vector3; len: number; cross: number; tall: boolean } {
  if (b.h > b.w * 1.15 && b.h > b.d * 1.15) return { u: v3(0, 1, 0), len: b.h, cross: Math.max(b.w, b.d), tall: true };
  return b.w >= b.d ? { u: v3(1, 0, 0), len: b.w, cross: b.h, tall: false } : { u: v3(0, 0, 1), len: b.d, cross: b.h, tall: false };
}

const laser: Look = { mark: false, build(s, k) {
  const { theme: T, parts } = s, a = axis(k), rows = a.tall ? 1 : Math.max(1, Math.min(6, Math.round(k.h / 0.36))), ys = Array.from({ length: rows }, (_, i) => (rows === 1 ? 0 : ((i + 0.5) / rows - 0.5) * k.h)), root = parts.add(null), yaw = Math.abs(a.u.z) > 0.5 ? Math.PI / 2 : 0;
  // Узел в середине блока, X вдоль луча.
  const at = parts.add(null, { up: root }).at(k.x, k.y, k.z).turn(0, yaw, a.tall ? Math.PI / 2 : 0), foot = k.h / 2;
  parts.add((b) => { for (const q of [-1, 1]) b.in(q * (a.len / 2 + 0.1), 0, 0, [0, q > 0 ? Math.PI : 0, 0], () => {
    if (!a.tall) { box(b, 0.2, k.h + 0.34, 0.3, T.frame, 0, 0.1, 0, 0.05); box(b, 0.36, 0.14, 0.46, T.dark, 0, -foot + 0.07, 0, 0.03); box(b, 0.24, 0.08, 0.34, T.accent, 0, k.h / 2 + 0.2, 0, 0.02); for (const z of [-1, 1]) { b.pic(0.17, 0.17, danger('hot'), 0, k.h / 2 + 0.06, z * 0.152, z > 0 ? {} : { r: BACK }); } }
    for (const y of ys) { b.cyl(0.075, 0.1, 0.14, T.dark, 0.12, y, 0, { r: [0, 0, -Math.PI / 2], seg: 12, c: 0.015 }); b.add(new THREE.TorusGeometry(0.075, 0.02, 6, 14), T.steel, 0.19, y, 0, { r: [0, Math.PI / 2, 0], f: 'metal' }); }
  }); }, { up: at });
  const eyes = parts.add((b) => { for (const q of [-1, 1]) { for (const y of ys) b.lamp(Form.puff(0.09, 0.09, 0.09, 2.4, 2), SIGN.danger, 3, q * (a.len / 2 - 0.08), y, 0); if (!a.tall) b.lamp(Form.puff(0.12, 0.1, 0.12, 2.4, 2), SIGN.danger, 2.6, q * (a.len / 2 + 0.1), k.h / 2 + 0.28, 0); } }, { up: at }), p = v3(), q = v3();
  return (n, dt, t, near) => {
    root.p.copy(n.p); eyes.glow = 0.06 + n.power * (n.on * 1 + n.warn * (0.4 + 0.6 * Math.max(0, Math.sin(t * 26)))); if (!near || !n.power) return;
    if (n.on > 0.01 || n.warn > 0) for (const y of ys) {
      const L = a.len / 2 - 0.06; p.set(-L, y, 0).applyMatrix4(at.world); q.set(L, y, 0).applyMatrix4(at.world);
      if (n.on > 0.01) { s.light.ribbon(K.bar, p, q, 0.34 * n.on, RED, 2.6, 1, 0, 0.03, 0, 0, 0.04); if (Math.random() < dt * 9) s.motes.burst(S.spark, 3, q.x, q.y, q.z, 0, 0.6, 0, 0.02, 1.4, 0.7); }
      else s.light.ribbon(K.bar, p, q, 0.06, RED, 2, 0.35 + 0.5 * n.warn, 2.2, 0.03);
    }
    s.light.floor(K.glow, n.p.x + k.x, n.p.y + k.low + 0.03, n.p.z + k.z, k.w + 1.2, k.d + 1.2, 0, RED, 1, 0.18 * n.warn + 0.45 * n.on);
  };
} };

/** Горелка или паровой клапан: откуда бьёт — подсказывает толчок, иначе ближняя стена. */
function nozzle(s: Shop, k: Body, fire: boolean): Move {
  const { theme: T, parts, world } = s, a = axis(k), { at, push } = k.def, m = v3(at[0] + k.x, at[1] + k.y, at[2] + k.z), along = push ? push[0] * a.u.x + push[1] * a.u.y + push[2] * a.u.z : 0;
  const far = (q: number) => world.ray(m.x, m.y, m.z, a.u.x * q, a.u.y * q, a.u.z * q, 20, true)?.t ?? 20, sign = a.tall ? 1 : Math.abs(along) > 0.1 ? Math.sign(along) : far(-1) <= far(1) ? 1 : -1, dir = a.u.clone().multiplyScalar(sign);
  const R = Math.min(0.34, Math.max(0.17, (a.tall ? Math.min(k.w, k.d) : Math.min(k.h, Math.min(k.w, k.d))) * 0.3)), root = parts.add(null), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), dir));
  // Сопло: Y вдоль струи, срез на границе блока.
  const jet = parts.add((b) => {
    b.add(Form.turn(fire ? [[0.001, -0.62], [R * 0.7, -0.62], [R * 0.74, -0.3], [R * 1.15, -0.16], [R * 1.2, 0.02], [R * 0.95, 0.02], [R * 0.86, -0.12], [0.001, -0.14]] : [[0.001, -0.6], [R * 0.62, -0.6], [R * 0.64, -0.08], [R * 0.9, -0.05], [R * 0.9, 0.02], [R * 0.6, 0.02], [R * 0.55, -0.1], [0.001, -0.12]], 18), fire ? T.frame : T.steel, 0, 0, 0, { f: fire ? 'plastic' : 'metal' });
    for (const y of [-0.46, -0.3]) b.add(new THREE.TorusGeometry(R * 0.78, 0.035, 6, 18), fire ? T.accent : SIGN.danger, 0, y, 0, { r: X90 }); b.cyl(R * 1.35, R * 1.35, 0.07, T.dark, 0, -0.62, 0, { seg: 18, c: 0.02 });
    for (let i = 0; i < 6; i++) { const q = (i / 6) * Math.PI * 2; b.cyl(0.03, 0.03, 0.05, T.steel, Math.cos(q) * R * 1.15, -0.57, Math.sin(q) * R * 1.15, { seg: 6, f: 'metal' }); }
    if (fire) for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2 + 0.78; b.box(0.05, 0.16, 0.05, INK, Math.cos(q) * R * 1.12, 0.02, Math.sin(q) * R * 1.12, { r: [Math.sin(q) * -0.3, 0, Math.cos(q) * 0.3], c: 0.01 }); } else b.tube([[R * 0.6, -0.36, 0], [R * 1.6, -0.36, 0], [R * 1.75, -0.36, 0.1]], 0.03, T.accent, { seg: 6, rad: 6 });
  }, { up: root }).at(k.x - (dir.x * k.w) / 2, k.y - (dir.y * k.h) / 2, k.z - (dir.z * k.d) / 2).turn(e.x, e.y, e.z);
  const pilot = parts.add((b) => b.lamp(new THREE.TorusGeometry(R * 1.02, 0.028, 6, 18), fire ? '#ffa23a' : T.glow, 2.6, 0, 0.025, 0, { r: X90 }), { up: jet });
  parts.add((b) => { b.box(0.42, 0.42, 0.03, T.dark, 0, 0, 0, { c: 0.02 }); b.pic(0.36, 0.36, danger(fire ? 'fire' : 'hot'), 0, 0, 0.0165); b.pic(0.36, 0.36, danger(fire ? 'fire' : 'hot'), 0, 0, -0.0165, { r: BACK }); b.cyl(0.02, 0.02, 0.5, T.steel, 0, -0.42, 0, { seg: 6, f: 'metal' }); }, { up: root }).at(k.x - (dir.x * k.w) / 2 + (a.tall ? 0 : dir.z * (k.w / 2 + 0.3)) + (a.tall ? k.w / 2 + 0.3 : 0), k.low + 0.68, k.z - (dir.z * k.d) / 2 + dir.x * (k.d / 2 + 0.3)).turn(0, Math.atan2(dir.x, dir.z), 0);
  const o = v3(), z = v3(), side = v3().crossVectors(dir, Math.abs(dir.y) > 0.9 ? v3(1, 0, 0) : v3(0, 1, 0)).normalize(), over = v3().crossVectors(side, dir), W = Math.abs(side.x) * k.w + Math.abs(side.z) * k.d, H = a.tall ? k.d : k.h, hot = hue('#ffffff'), smoke = hue('#eef4ff'), ember = hue('#ff9a3c'), L = a.len;
  return (n, dt, t, near) => {
    root.p.copy(n.p); pilot.glow = 0.1 + n.power * (0.35 + 0.3 * Math.sin(t * 9) + n.warn * 0.8 * (0.6 + 0.4 * Math.sin(t * 40)) + n.on); if (!near || !n.power) return;
    o.set(n.p.x + k.x - (dir.x * k.w) / 2, n.p.y + k.y - (dir.y * k.h) / 2, n.p.z + k.z - (dir.z * k.d) / 2);
    if (n.on > 0.01) {
      const wide = Math.max(W, H) * 1.45; for (let i = 0; i < 3; i++) { const f = (i - 1) * 0.24; z.copy(o).addScaledVector(dir, L * 1.36).addScaledVector(side, f * W * 0.9).addScaledVector(over, (i % 2 ? 0.1 : -0.06) * H); s.light.ribbon(fire ? K.flame : K.steam, o, z, wide * (i === 1 ? 1 : 0.8), fire ? hot : smoke, 1, fire ? 0.95 : 0.9, Math.min(1, n.on * 1.1), i * 0.37 + 0.2); }
      const v = L * 1.9; s.motes.spray(fire ? BLAZE : S.steam, (fire ? 22 : 34) * n.on, dt, o.x + dir.x * 0.4, o.y + dir.y * 0.4, o.z + dir.z * 0.4, dir.x * v * 1.6, dir.y * v * 1.6, dir.z * v * 1.6, R * 0.6, 0.9, fire ? 0.85 : 3); if (fire) s.motes.spray(S.sparkFar, 14 * n.on, dt, o.x, o.y, o.z, dir.x * v, dir.y * v + 1.5, dir.z * v, R * 0.5, 2, 0.8);
      if (fire) for (const f of [0.25, 0.7]) s.light.floor(K.glow, o.x + dir.x * L * f, n.p.y + k.low + 0.03, o.z + dir.z * L * f, 3, 3, 0, ember, 1.1, 0.32 * n.on);
    } else {
      // Дежурный огонёк или шипение, перед залпом — громче.
      s.light.glow(o.x + dir.x * 0.08, o.y + dir.y * 0.08, o.z + dir.z * 0.08, R * (1.5 + n.warn * 2 + 0.2 * Math.sin(t * 17)), fire ? ember : smoke, fire ? 1.8 : 0.8, fire ? 0.7 : 0.25 + n.warn * 0.4, 0.1);
      if (n.warn > 0.05) { z.copy(o).addScaledVector(dir, 0.7 + n.warn * 0.9); s.light.ribbon(fire ? K.flame : K.steam, o, z, 0.4 + n.warn * 0.35, fire ? hot : smoke, 1, fire ? 0.9 : 0.35 + n.warn * 0.5, 1, 0.6); s.motes.spray(fire ? S.spark : S.steam, 30 * n.warn, dt, o.x, o.y, o.z, dir.x * 3, dir.y * 3 + 0.8, dir.z * 3, 0.06, 1.2, fire ? 0.8 : 1.6); }
    }
  };
}
const fire: Look = { mark: true, build: (s, k) => nozzle(s, k, true) };
const steam: Look = { mark: true, build: (s, k) => nozzle(s, k, false) };

const beam: Look = { mark: false, build(s, k) {
  const { theme: T, parts } = s, long = k.w >= k.d, L = long ? k.w : k.d, D = long ? k.d : k.w, H = k.h, words = (k.note || 'ПРИГНИСЬ, СЕНЬОР').split(':');
  const root = parts.add((b) => b.in(k.x, k.y, k.z, [0, long ? 0 : Math.PI / 2, 0], () => {
    // Двутавр с торцами и фонарями: полки повторяют блок, стенка утоплена.
    for (const q of [-1, 1]) box(b, L, H * 0.22, D, SIGN.yellow, 0, q * (H / 2 - H * 0.11), 0, 0.02); box(b, L - 0.04, H * 0.6, D * 0.34, SIGN.yellow, 0, 0, 0, 0.01);
    for (const z of [-1, 1]) { const o = z > 0 ? NO : BACK; tape(b, L - 0.06, H * 0.17, 0, H / 2 - H * 0.11, z * (D / 2 + 0.003), o); tape(b, L - 0.06, H * 0.17, 0, -H / 2 + H * 0.11, z * (D / 2 + 0.003), o); const pw = Math.min(L * 0.55, H * 4.5); b.pic(pw, H * 0.44, plate(words, '#1c2147', SIGN.yellow, { w: 420, h: 64 }), 0, 0, z * (D * 0.17 + 0.008), z > 0 ? {} : { r: BACK }); }
    const n = Math.max(3, Math.round(L / 0.7)); for (let i = 0; i <= n; i++) for (const z of [-1, 1]) if (Math.abs(i / n - 0.5) * L > Math.min(L * 0.55, H * 4.5) / 2) b.box(0.05, H * 0.58, D * 0.32, T.dark, (i / n - 0.5) * (L - 0.2), 0, z * D * 0.32, { c: 0.01 });
    for (const q of [-1, 1]) { box(b, 0.08, H + 0.08, D + 0.08, T.dark, q * (L / 2 - 0.02), 0, 0, 0.02); for (const z of [-1, 1]) b.cyl(H * 0.17, H * 0.2, 0.08, T.dark, q * (L / 2 - 0.3), 0, z * (D / 2 - 0.02), { r: X90, seg: 12 }); }
  }));
  const lamps = parts.add((b) => b.in(k.x, k.y, k.z, [0, long ? 0 : Math.PI / 2, 0], () => { for (const q of [-1, 1]) for (const z of [-1, 1]) b.lamp(Form.puff(H * 0.32, H * 0.32, 0.08, 2.6, 2), SIGN.danger, 3, q * (L / 2 - 0.3), 0, z * (D / 2 + 0.03)); }), { up: root });
  return (n, _dt, t, near) => {
    const live = n.power > 0 && n.hot; root.show(live); root.p.copy(n.p); const beat = Math.sin(t * 12) > 0 ? 1 : 0.25; lamps.glow = beat; if (!near || !live) return;
    for (const q of [-1, 1]) s.light.glow(n.p.x + k.x + (long ? q * (L / 2 - 0.3) : 0), n.p.y + k.y, n.p.z + k.z + (long ? 0 : q * (L / 2 - 0.3)), 1.5, RED, 1.6, 0.6 * beat, 0.2);
  };
} };

const shock: Look = { mark: true, build(s, k) {
  const { theme: T, parts } = s, root = parts.add(null), nodes = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const, px = k.w / 2 - 0.14, pz = k.d / 2 - 0.14, tip = 0.42;
  parts.add((b) => {
    const nx = Math.max(1, Math.round(k.w / 0.75)), nz = Math.max(1, Math.round(k.d / 0.75)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) b.box(k.w / nx - 0.04, 0.024, k.d / nz - 0.04, (i + j) % 2 ? T.steel : T.frame, k.x + ((i + 0.5) / nx - 0.5) * k.w, k.low + 0.012, k.z + ((j + 0.5) / nz - 0.5) * k.d, { c: 0.006, f: 'metal' });
    for (const [q, e] of nodes) b.in(k.x + q * px, k.low, k.z + e * pz, NO, () => { b.cyl(0.13, 0.15, 0.08, T.dark, 0, 0.04, 0, { seg: 12, c: 0.02 }); for (let i = 0; i < 3; i++) b.cyl(0.085 - i * 0.012, 0.085 - i * 0.012, 0.04, '#e8dccb', 0, 0.11 + i * 0.07, 0, { seg: 12, c: 0.012 }); b.cyl(0.03, 0.03, 0.28, T.steel, 0, 0.2, 0, { seg: 8, f: 'metal' }); b.add(Form.puff(0.13, 0.13, 0.13, 2.2, 2), T.steel, 0, tip, 0, { f: 'metal' }); });
    if (k.w > 1.4 && k.d > 1.4) b.pic(0.62, 0.62, danger('bolt'), k.x, k.low + 0.0262, k.z, { r: UP });
  }, { up: root });
  const tips = parts.add((b) => { for (const [q, e] of nodes) b.lamp(Form.puff(0.09, 0.09, 0.09, 2.2, 2), '#7fdcff', 3, k.x + q * px, k.low + tip + 0.07, k.z + e * pz); }, { up: root }), a = v3(), z = v3(), node = (i: number, out: THREE.Vector3, p: THREE.Vector3) => out.set(p.x + k.x + nodes[i][0] * px, p.y + k.low + tip, p.z + k.z + nodes[i][1] * pz);
  return (n, dt, t, near) => {
    root.p.copy(n.p); tips.glow = 0.05 + n.power * (n.on * (1 + Math.random() * 0.6) + n.warn * (0.3 + 0.7 * Math.random())); if (!near || !n.power) return; const force = Math.max(n.on, n.warn * 0.28), y = n.p.y + k.low; if (force <= 0.01) return;
    s.light.floor(K.arcs, n.p.x + k.x, y + 0.05, n.p.z + k.z, k.w, k.d, 0, ARC, 1.8, 1, force); s.light.floor(K.glow, n.p.x + k.x, y + 0.04, n.p.z + k.z, k.w * 1.7, k.d * 1.7, 0, ARC, 1, 0.55 * force);
    const seed = Math.floor(t * 12); for (let i = 0; i < 4; i++) if (n.on > 0.3 || (seed + i) % 5 === 0) { node(i, a, n.p); node((i + 1 + ((seed + i) % 3 === 0 ? 1 : 0)) % 4, z, n.p); s.light.ribbon(K.bolt, a, z, 0.6, ARC, 2.2, Math.min(1, force * 1.6), i * 1.7 + (seed % 7)); }
    if (n.on > 0.3) { for (let i = 0; i < 2; i++) { const q = rnd(-0.5, 0.5) * k.w, e = rnd(-0.5, 0.5) * k.d; if (Math.random() < 0.5) { a.set(n.p.x + k.x + q, y, n.p.z + k.z + e); z.set(a.x + rnd(-0.3, 0.3), y + rnd(0.4, 1.1), a.z + rnd(-0.3, 0.3)); s.light.ribbon(K.bolt, a, z, 0.4, ARC, 2, 0.9, rnd(0, 9)); } } s.motes.spray(S.sparkCyan, 40, dt, n.p.x + k.x, y + 0.08, n.p.z + k.z, 0, 2.6, 0, Math.min(k.w, k.d) * 0.45, 1.3, 0.9); }
  };
} };

/** Пресс и штамп ходят одинаково: ждут наверху, дрожат, падают, не спеша поднимаются. Вернёт подъём над полом, м. */
function plunge(travel: number): (n: Now, dt: number, t: number) => { y: number; slam: boolean } {
  let y = travel, down = false;
  return (n, dt, t) => {
    const ready = travel * (1 - 0.1 * n.warn), was = down; if (n.on > 0 && n.hot && n.power) { y = Math.max(0, y - dt * 34); down = y === 0; } else { down = false; y += (ready - y) * Math.min(1, dt * (n.warn > 0 ? 9 : 2.6)); }
    return { y: y + (n.warn > 0.35 && !n.hot ? Math.sin(t * 75) * 0.022 * n.warn : 0), slam: down && !was };
  };
}
/** Штанга к потолку, а под открытым небом — портал на четырёх ногах. */
function gantry(s: Shop, k: Body, head: number): number {
  const { theme: T, parts } = s, need = k.h + head + 0.7, open = k.sky >= 9, top = open ? need + 0.5 : k.h + k.sky;
  if (open) parts.add((b) => b.in(k.x, k.low, k.z, NO, () => {
    const px = k.w / 2 + 0.28, pz = k.d / 2 + 0.28; for (const q of [-1, 1]) for (const e of [-1, 1]) { box(b, 0.2, top, 0.2, T.frame, q * px, top / 2, e * pz, 0.04); box(b, 0.38, 0.12, 0.38, T.dark, q * px, 0.06, e * pz, 0.03); tape(b, 0.7, 0.1, q * (px + 0.103), 0.6, e * pz, [Math.PI / 2, (q * Math.PI) / 2, 0]); b.pic(0.17, 0.17, danger('press'), q * px, 1.35, e * (pz + 0.104), e > 0 ? {} : { r: BACK }); }
    for (const e of [-1, 1]) box(b, px * 2, 0.24, 0.2, T.frame, 0, top - 0.12, e * pz, 0.04); for (const q of [-1, 1]) box(b, 0.2, 0.24, pz * 2, T.frame, q * px, top - 0.12, 0, 0.04); box(b, k.w * 0.6, 0.34, pz * 2, T.main, 0, top - 0.1, 0, 0.05); box(b, px * 2, 0.34, k.d * 0.4, T.main, 0, top - 0.09, 0, 0.05);
  }), { height: 1.2, base: 0.6 }).at(...k.def.at); else parts.add((b) => b.in(k.x, k.low + top, k.z, NO, () => { box(b, k.w * 0.75, 0.22, k.d * 0.75, T.frame, 0, -0.11, 0, 0.05); b.cyl(0.26, 0.3, 0.3, T.dark, 0, -0.3, 0, { seg: 14 }); })).at(...k.def.at);
  return top;
}
function pressLook(stamp: boolean): Look { return { mark: true, build(s, k) {
  const { theme: T, parts } = s, head = stamp ? 1.15 : Math.min(1, Math.max(0.6, k.h * 0.45)), top = gantry(s, k, head), word = k.note || 'ОТКАЗ', W = k.w - 0.04, D = k.d - 0.04, ink = print(word), root = parts.add(null);
  const slab = parts.add((b) => b.in(k.x, k.low, k.z, NO, () => {
    if (stamp) {
      // Канцелярский штамп-переросток: резина, латунь, точёная ручка.
      b.plate(W, 0.14, D, 0.12, SIGN.danger, 0, 0.07, 0, { c: 0.02 }); b.plate(W * 0.97, 0.26, D * 0.97, 0.12, SIGN.wood, 0, 0.27, 0, { c: 0.05 }); b.plate(W * 0.98, 0.05, D * 0.98, 0.12, '#e9b949', 0, 0.17, 0, { c: 0.01, f: 'metal' });
      const R = Math.min(W, D) * 0.3; b.add(Form.turn([[0.001, 0.4], [R * 0.95, 0.4], [R * 0.8, 0.46], [R * 0.42, 0.56], [R * 0.36, 0.72], [R * 0.6, 0.86], [R * 0.72, 1.0], [R * 0.6, 1.13], [R * 0.3, 1.19], [0.001, 1.19]], 20), SIGN.woodDark, 0, 0, 0, { f: 'gloss' }); b.add(new THREE.TorusGeometry(R * 0.4, 0.035, 6, 20), '#e9b949', 0, 0.6, 0, { r: X90, f: 'metal' });
      for (const [x, z, len, yaw] of [[0, D * 0.486, W, 0], [0, -D * 0.486, W, Math.PI], [W * 0.486, 0, D, Math.PI / 2], [-W * 0.486, 0, D, -Math.PI / 2]] as const) b.pic(Math.min(1.5, len * 0.8), 0.18, plate([word], SIGN.wood, '#5a2d12', { w: 384, h: 56 }), x, 0.29, z, { r: [0, yaw, 0] });
    } else {
      box(b, W, head * 0.62, D, T.frame, 0, head * 0.42, 0, 0.06); box(b, W * 0.98, head * 0.14, D * 0.98, T.steel, 0, head * 0.07, 0, 0.02); box(b, W * 0.66, head * 0.34, D * 0.66, T.main, 0, head * 0.86, 0, 0.06);
      const nx = Math.max(3, Math.round(W / 0.36)), nz = Math.max(3, Math.round(D / 0.36)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) b.add(new THREE.ConeGeometry(0.075, 0.14, 4), T.steel, ((i + 0.5) / nx - 0.5) * (W - 0.1), 0.0, ((j + 0.5) / nz - 0.5) * (D - 0.1), { r: [Math.PI, 0.78, 0], f: 'metal' });
      for (const [x, z, len, yaw] of [[0, D / 2, W, 0], [0, -D / 2, W, Math.PI], [W / 2, 0, D, Math.PI / 2], [-W / 2, 0, D, -Math.PI / 2]] as const) b.in(x, 0, z, [0, yaw, 0], () => { tape(b, len - 0.14, 0.13, 0, head * 0.24, 0.003, NO); if (len > 1) b.pic(0.36, 0.36, danger('press'), 0, head * 0.52, 0.004); for (const q of [-1, 1]) b.cyl(0.04, 0.04, 0.04, T.steel, q * (len / 2 - 0.16), head * 0.6, 0.01, { r: X90, seg: 6, f: 'metal' }); });
    }
  }), { up: root });
  const rod = parts.add((b) => { b.cyl(0.16, 0.16, 1, T.steel, 0, 0.5, 0, { seg: 14, c: 0, f: 'metal' }); b.cyl(0.24, 0.24, 0.5, T.dark, 0, 0.75, 0, { seg: 14, c: 0.02 }); }, { up: root }).at(k.x, 0, k.z), act = plunge(k.h + 0.06);
  let mark = 0;
  return (n, dt, t, near) => {
    root.p.copy(n.p); const { y, slam } = act(n, dt, t), base = head + (stamp ? 0.03 : 0); slab.p.y = y; rod.p.y = k.low + y + base; rod.s.y = Math.max(0.05, top - y - base); mark = slam ? 1 : Math.max(0, mark - dt * 0.35); if (!near) return;
    const fx = n.p.x + k.x, fy = n.p.y + k.low, fz = n.p.z + k.z; if (slam) { s.motes.floor = fy; for (let i = 0; i < 30; i++) { const a = Math.random() * 6.28, c = Math.cos(a), e = Math.sin(a); s.motes.emit(stamp && i % 3 === 0 ? S.confetti : S.dust, fx + c * k.w * 0.5, fy + 0.08, fz + e * k.d * 0.5, c * rnd(1.5, 4), rnd(0.3, 1.4), e * rnd(1.5, 4), rnd(1.2, 2.6)); } s.motes.dye(s.motes.flat(S.shockFlat, fx, fy + 0.05, fz, 0, 1, 0, Math.max(k.w, k.d) * 2.2), stamp ? RED : AMBER, 1.3); s.motes.floor = -1e6; }
    if (stamp && mark > 0) s.light.floor(K.picture, fx, fy + 0.035, fz, k.w * 0.92, Math.min(k.d * 0.7, k.w * 0.46), 0, RED, 1.1, Math.min(1, mark * 2), ink.u0, ink.v0, ink.u1 - ink.u0, ink.v1 - ink.v0);
  };
} }; }

const saw: Look = { mark: false, build(s, k) {
  const { theme: T, parts } = s, long = k.w >= k.d, L = long ? k.w : k.d, R = L / 2, cy = k.h > R ? k.y : k.low + k.h - R, yaw = long ? 0 : Math.PI / 2, root = parts.add(null), th = 0.05;
  const blade = parts.add((b) => {
    const teeth = Math.max(16, Math.round(R * 26)), sh = new THREE.Shape(); for (let i = 0; i < teeth; i++) { const a = (i / teeth) * Math.PI * 2, st = (Math.PI * 2) / teeth; const pt = (q: number, r: number) => [Math.cos(q) * r, Math.sin(q) * r] as const; if (i === 0) sh.moveTo(...pt(a, R * 0.88)); else sh.lineTo(...pt(a, R * 0.88)); sh.lineTo(...pt(a + st * 0.12, R)); sh.lineTo(...pt(a + st * 0.8, R * 0.9)); }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, h = new THREE.Path(); h.absarc(Math.cos(a) * R * 0.52, Math.sin(a) * R * 0.52, R * 0.11, 0, Math.PI * 2, true); sh.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -th / 2); b.add(g, '#dbe4ff', 0, 0, 0, { f: 'metal' });
    for (const z of [-1, 1]) { b.add(new THREE.RingGeometry(R * 0.68, R * 0.76, 40), SIGN.danger, 0, 0, z * (th / 2 + 0.003), z > 0 ? {} : { r: BACK }); b.cyl(R * 0.24, R * 0.28, 0.06, T.dark, 0, 0, z * 0.05, { r: X90, seg: 16 }); b.cyl(R * 0.1, R * 0.1, 0.05, T.accent, 0, 0, z * 0.1, { r: X90, seg: 6 }); }
  }, { up: root }).at(k.x, cy, k.z).turn(0, yaw, 0); blade.r.order = 'YXZ';
  // Щель в полу вдоль всего пути и каретка, пока лезвие не парит.
  const sunk = cy - R < k.low + 0.02, p0 = k.path;
  if (sunk) { parts.add((b) => { const pts = p0 ? p0.pts : [[0, 0, 0], [0, 0, 0.001]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], c = pts[i], dx = c[0] - a[0], dz = c[2] - a[2], len = Math.hypot(dx, dz), turn = len > 0.01 ? Math.atan2(dx, dz) : yaw + Math.PI / 2, full = len + L * 0.96; b.in((a[0] + c[0]) / 2 + k.x, k.low + (a[1] + c[1]) / 2, (a[2] + c[2]) / 2 + k.z, [0, turn, 0], () => { b.box(0.46, 0.02, full + 0.2, T.frame, 0, 0.004, 0, { c: 0.005, f: 'metal' }); b.box(0.14, 0.024, full, '#07080f', 0, 0.006, 0, { c: 0 }); for (const q of [-1, 1]) tape(b, full, 0.09, q * 0.16, 0.0155, 0, [-Math.PI / 2, 0, Math.PI / 2]); }); } }).at(...k.def.at); }
  else parts.add((b) => { b.box(0.16, 0.16, Math.max(0.3, k.d), T.frame, k.x, cy, k.z, { c: 0.03 }); }, { up: root });
  let turn = 0;
  return (n, dt, _t, near) => {
    const live = n.power > 0 && (n.hot || !k.path); blade.show(live || !k.path); root.p.copy(n.p); turn += dt * (4 + n.on * 22) * n.power; blade.r.z = -turn; if (!near || !live) return;
    const x = n.p.x + k.x, z = n.p.z + k.z, y = n.p.y + k.low; s.light.plane(K.swirl, v3x.set(x, n.p.y + cy, z), v3y.set(long ? R * 2 : 0, 0, long ? 0 : R * 2), v3z.set(0, R * 2, 0), WHITE, 1, 0.3 * n.on, 3, 9, 0.05);
    if (n.on > 0.2) { s.light.glow(x, y + 0.05, z, 1.1, AMBER, 1.6, 0.6); s.motes.floor = y; s.motes.spray(S.spark, 60, dt, x, y + 0.04, z, (long ? 5 : 0) * rnd(0.4, 1), 2.4, (long ? 0 : 5) * rnd(0.4, 1), 0.04, 1.3, 1.2); s.motes.floor = -1e6; }
  };
} };
const v3x = v3(), v3y = v3(), v3z = v3();

export const HAZARDS: Record<string, Look> = { laser, fire, steam, beam, shock, crusher: pressLook(false), saw, stamp: pressLook(true) };

export function buildHazard(s: Shop, def: HazardDef, path: Path | null, look: Look, note: string, clock: () => number): Unit {
  const b = def.box, w = b[3] - b[0], h = b[4] - b[1], d = b[5] - b[2], x = (b[0] + b[3]) / 2, y = (b[1] + b[4]) / 2, z = (b[2] + b[5]) / 2, lo = path?.min ?? [0, 0, 0], hi = path?.max ?? [0, 0, 0];
  const at = v3(def.at[0] + x + (lo[0] + hi[0]) / 2, def.at[1] + y + (lo[1] + hi[1]) / 2, def.at[2] + z + (lo[2] + hi[2]) / 2), r = Math.hypot(w, h, d) / 2 + Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + 2.5;
  s.parts.focus(at.x, at.y, at.z, r);
  const move = look.build(s, { w, h, d, x, y, z, low: b[1], def, path, note, sky: rise(s.world, def.at[0] + x, def.at[1] + b[4], def.at[2] + z, 9) });
  const st: HazardState = { phase: 'off', k: 0, pos: [0, 0, 0] }, now: Now = { on: 0, warn: 0, hot: false, power: 0, p: v3(), since: 0 };
  // Разметка ложится на пол под блоком, если он рядом.
  const gap = drop(s.world, def.at[0] + x, def.at[1] + b[1] + 0.1, def.at[2] + z, 2) - 0.1, floor = b[1] - (gap < 1.5 ? gap : 0);
  return { id: def.id, at, r, update(dt, t, near) {
    hazardAt(def, path, clock(), st); const works = s.world.works(def);
    now.power = works ? 1 : 0; now.hot = works && st.phase === 'on'; now.warn = works && st.phase === 'warn' ? st.k : 0; now.p.set(st.pos[0], st.pos[1], st.pos[2]); now.since = now.hot ? now.since + dt : 0;
    now.on += ((now.hot ? 1 : 0) - now.on) * Math.min(1, dt * (now.hot ? 26 : 9)); if (now.on < 0.01) now.on = 0;
    move(now, dt, t, near);
    if (near && look.mark && works && !path) s.light.floor(K.warn, now.p.x + x, now.p.y + floor + 0.03, now.p.z + z, w + 0.1, d + 0.1, 0, now.hot ? RED : now.warn > 0 ? AMBER : RED, 1.15, now.hot ? 0.75 : 0.55 + now.warn * 0.45, now.warn, now.hot ? 1 : 0);
  } };
}
