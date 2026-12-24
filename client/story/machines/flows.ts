/** Потоки: лента несёт, ветер сдувает, восходящая струя поднимает. Куда — видно по стрелкам, струям и пылинкам. */
import * as THREE from 'three';
import type { FlowDef } from '../../../shared/sim/machines';
import { S } from '../../fx/styles';
import * as Form from '../../world/props/forms';
import { arrow, tape } from './art';
import { BELT } from './parts';
import { K } from './sheets';
import { drop, rnd, toward, v3, type Shop, type Unit } from './shop';
import { hue } from './theme';

interface Zone { x: number; y: number; z: number; w: number; h: number; d: number; /** Пол под потоком. */ floor: number }
type Move = (k: number, dt: number, t: number, near: boolean) => void;
type Look = (s: Shop, f: FlowDef, z: Zone) => Move;

const X90 = [Math.PI / 2, 0, 0] as const, Z90 = [0, 0, Math.PI / 2] as const, UP = [-Math.PI / 2, 0, 0] as const;

const belt: Look = (s, f, z) => {
  const { theme: T, parts } = s, speed = Math.hypot(f.v[0], f.v[2]), yaw = Math.atan2(-f.v[0], -f.v[2]), side = Math.abs(f.v[0]) > Math.abs(f.v[2]), L = side ? z.w : z.d, W = side ? z.d : z.w;
  const root = parts.add(null).at(z.x, z.floor, z.z).turn(0, yaw, 0);
  parts.add((b) => {
    for (const q of [-1, 1]) {
      const x = q * (W / 2 - 0.06); b.box(0.16, 0.12, L, T.frame, x, 0.05, 0, { c: 0.03 }); b.box(0.05, 0.05, L - 0.1, T.steel, x - q * 0.07, 0.085, 0, { c: 0.01, f: 'metal' }); tape(b, L - 0.1, 0.07, x + q * 0.002, 0.1115, 0, [-Math.PI / 2, 0, Math.PI / 2]);
      for (let d = -L / 2 + 0.5; d < L / 2; d += 1) b.cyl(0.035, 0.035, 0.05, T.accent, x + q * 0.07, 0.05, d, { r: Z90, seg: 8 });
    }
    for (const e of [-1, 1]) { b.cyl(0.075, 0.075, W - 0.2, T.steel, 0, 0.012, e * (L / 2 - 0.02), { r: Z90, seg: 14, f: 'metal' }); b.box(W, 0.1, 0.12, T.dark, 0, 0.02, e * (L / 2 + 0.1), { c: 0.03 }); }
  }, { up: root });
  const lamps = parts.add((b) => { for (const q of [-1, 1]) for (let d = -L / 2 + 0.75; d < L / 2 - 0.4; d += 1.5) b.lamp(Form.box(0.03, 0.035, 0.5, 0), T.glow, 2.2, q * (W / 2 + 0.022), 0.06, d); }, { up: root });
  // Развёртка ленты в метрах: поперёк — от середины, вдоль — по ходу.
  const lane = parts.add((b) => b.art(Form.quad(W - 0.24, L), { mat: BELT, u0: -(W - 0.24) / 2, u1: (W - 0.24) / 2, v0: 0, v1: L }, 0, 0.03, 0, { r: UP }), { up: root }), c = hue(T.glow);
  let way = 0;
  return (k, dt, t, near) => { way = (way + dt * speed * k) % 1000; lane.scroll = way; lane.glow = 0.2 + k; lamps.glow = 0.08 + k * (0.75 + 0.25 * Math.sin(t * 6)); if (near) for (const q of [-1, 1]) s.light.floor(K.glow, z.x + (side ? 0 : (q * W) / 2), z.floor + 0.02, z.z + (side ? (q * W) / 2 : 0), side ? L : 0.9, side ? 0.9 : L, 0, c, 0.8, 0.22 * k); };
};

const wind: Look = (s, f, z) => {
  const c = hue('#ffffff'), tint = hue(s.theme.glow), dir = v3(f.v[0], f.v[1], f.v[2]), force = dir.length(); dir.normalize();
  const L = Math.abs(dir.x) * z.w + Math.abs(dir.y) * z.h + Math.abs(dir.z) * z.d, up = Math.abs(dir.y) > 0.8, side = v3().crossVectors(dir, up ? v3(1, 0, 0) : v3(0, 1, 0)).normalize(), over = v3().crossVectors(side, dir), W = Math.abs(side.x) * z.w + Math.abs(side.y) * z.h + Math.abs(side.z) * z.d, H = Math.abs(over.x) * z.w + Math.abs(over.y) * z.h + Math.abs(over.z) * z.d;
  const o = v3(), x = dir.clone().multiplyScalar(L), y = over.clone().multiplyScalar(H), flat = side.clone().multiplyScalar(W), mid = v3(z.x, z.y + z.h / 2, z.z), n = Math.max(2, Math.min(5, Math.round(W / 1.4))), speed = 6 + force * 0.45;
  return (k, dt, _t, near) => {
    if (!near || k < 0.02) return;
    for (let i = 0; i < n; i++) { o.copy(mid).addScaledVector(side, ((i + 0.5) / n - 0.5) * W); s.light.plane(K.wind, o, x, y, i % 2 ? tint : c, 1.2, 0.5 * k, speed, 1.3); }
    for (const q of [-0.32, 0.12]) { o.copy(mid).addScaledVector(over, q * H); s.light.plane(K.wind, o, x, flat, c, 1.1, 0.34 * k, speed * 1.1, 1.1); }
    for (let i = 0; i < 2; i++) { o.copy(mid).addScaledVector(dir, -L * 0.42).addScaledVector(side, rnd(-0.5, 0.5) * W).addScaledVector(over, rnd(-0.5, 0.5) * H); s.motes.spray(i ? S.boostLine : S.confetti, i ? 26 * k : 3 * k, dt, o.x, o.y, o.z, dir.x * speed, dir.y * speed + 0.4, dir.z * speed, 0.2, 0.7, i ? 0.8 : 1.3); }
  };
};

const updraft: Look = (s, f, z) => {
  const { theme: T, parts } = s, c = hue(T.glow), R = Math.min(z.w, z.d) / 2;
  // Если пол рядом — внизу стоит турбина; иначе поток просто висит в пустоте.
  const grounded = z.y - z.floor < 0.6, root = parts.add(null).at(z.x, z.floor, z.z);
  const blades = grounded ? parts.add((b) => { b.cyl(R * 0.16, R * 0.2, 0.09, T.dark, 0, 0, 0, { seg: 12 }); for (let i = 0; i < 6; i++) b.in(0, 0, 0, [0, (i / 6) * Math.PI * 2, 0], () => b.add(Form.puff(R * 0.72, 0.026, R * 0.3, 3, 3), i % 2 ? T.accent : T.steel, R * 0.5, 0, 0, { r: [0.4, 0, 0] })); }, { up: root }).at(0, 0.05, 0) : null;
  if (grounded) parts.add((b) => { b.add(Form.turn([[R * 0.88, 0], [R * 1.02, 0], [R * 1.0, 0.13], [R * 0.93, 0.15], [R * 0.88, 0.1]], 28), T.frame, 0, 0, 0); b.cyl(R * 0.89, R * 0.89, 0.015, T.dark, 0, 0.01, 0, { seg: 26, c: 0 }); for (let i = 0; i < 4; i++) b.box(R * 1.8, 0.022, 0.035, T.steel, 0, 0.115, 0, { r: [0, (i * Math.PI) / 4, 0], c: 0, f: 'metal' }); b.add(new THREE.TorusGeometry(R * 0.5, 0.018, 5, 26), T.steel, 0, 0.118, 0, { r: X90, f: 'metal' }); }, { up: root });
  const lamp = grounded ? parts.add((b) => b.lamp(new THREE.TorusGeometry(R * 0.965, 0.026, 6, 32), T.glow, 2.4, 0, 0.145, 0, { r: X90 }), { up: root }) : null;
  const H = z.h, a = v3(), ar = arrow(), x = v3(), y = v3(0, H, 0), n = 10;
  let turn = 0;
  return (k, dt, t, near) => {
    turn += dt * 15 * k; if (blades) blades.r.y = turn; if (lamp) lamp.glow = 0.08 + k * (0.8 + 0.2 * Math.sin(t * 8)); if (!near || k < 0.02) return;
    // Стенка столба из граней: бегущие вверх струи гаснут к вершине.
    for (let i = 0; i < n; i++) { const q = (i / n) * Math.PI * 2 + t * 0.15, w = 2 * Math.tan(Math.PI / n); a.set(z.x + Math.cos(q) * z.w * 0.48, z.y + H / 2, z.z + Math.sin(q) * z.d * 0.48); x.set(-Math.sin(q) * z.w * 0.48 * w, 0, Math.cos(q) * z.d * 0.48 * w); s.light.plane(K.column, a, x, y, c, 0.95, 0.6 * k, 2.2, f.v[1] * 0.45, 0.1, 1); }
    for (let i = 0; i < 4; i++) { const q = (t * 0.32 + i / 4) % 1, w = 1.7 + Math.sin(q * 9 + i) * 0.12; s.light.floor(K.ripple, z.x, z.y + q * H * 0.92, z.z, z.w * 0.5 * w, z.d * 0.5 * w, 0, c, 1.3, k * 0.6 * Math.sin(Math.min(1, q * 4) * 1.57) * (1 - q)); }
    // Стрелки вверх всегда лицом к игроку: поток ни с чем не спутать.
    for (let i = 0; i < 3; i++) { const q = (t * 0.42 + i / 3) % 1; s.light.face(K.picture, z.x, z.y + 0.4 + q * Math.min(H - 0.6, 5), z.z, R * 0.62, R * 0.62, c, 1.5, 0.75 * k * Math.sin(q * Math.PI), ar.u0, ar.v0, ar.u1 - ar.u0, ar.v1 - ar.v0); }
    s.motes.spray(S.boostLine, 20 * k, dt, z.x, z.y + 0.3, z.z, 0, 8, 0, R * 0.7, 0.4, 1.1); s.motes.spray(S.risePixel, 26 * k, dt, z.x + rnd(-1, 1) * R * 0.6, z.y + rnd(0, H * 0.7), z.z + rnd(-1, 1) * R * 0.6, 0, 3.5, 0, 0.2, 0.5, 1.2);
  };
};

export const FLOWS: Record<string, Look> = { belt, wind, updraft };

export function buildFlow(s: Shop, f: FlowDef, look: Look): Unit {
  const w = f.max[0] - f.min[0], h = f.max[1] - f.min[1], d = f.max[2] - f.min[2], x = (f.min[0] + f.max[0]) / 2, z = (f.min[2] + f.max[2]) / 2, r = Math.hypot(w, h, d) / 2 + 0.5;
  const top = f.min[1] + Math.min(0.6, h * 0.5), floor = top - drop(s.world, x, top, z, 6);
  s.parts.focus(x, f.min[1], z, r);
  const move = look(s, f, { x, y: f.min[1], z, w, h, d, floor });
  let k = s.world.works(f) ? 1 : 0;
  return { id: f.id, at: v3(x, f.min[1] + h / 2, z), r, update(dt, t, near) { k = toward(k, s.world.works(f) ? 1 : 0, dt, 0.8); move(k, dt, t, near); } };
}
