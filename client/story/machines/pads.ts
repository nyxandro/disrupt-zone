/** Катапульты, грибы, вентиляторы и пружины. Над ними висит дуга из огоньков: видно, куда бросит. */
import * as THREE from 'three';
import { MOVE } from '../../../shared/config';
import type { Pad } from '../../../shared/sim/world';
import { S } from '../../fx/styles';
import { Spring } from '../../gfx/kit';
import type { Builder } from '../../world/props/build';
import * as Form from '../../world/props/forms';
import { arrow, art, danger, dot, fill, plate, tape } from './art';
import type { Part } from './parts';
import { K } from './sheets';
import { drop, toward, v3, type Shop, type Unit } from './shop';
import { hue } from './theme';

/** Что двигается: k — включена 0..1, shot — секунд после выстрела. */
type Move = (k: number, dt: number, t: number, near: boolean, shot: number) => void;
/** root стоит на поверхности катапульты и повёрнут носом (-Z) туда, куда она бросает; under — сколько от неё до видимого пола. */
type Look = (s: Shop, root: Part, p: Pad['def'], under: number) => Move;

const X90 = [Math.PI / 2, 0, 0] as const, Z90 = [0, 0, Math.PI / 2] as const, UP = [-Math.PI / 2, 0, 0] as const;
const box = (b: Builder, w: number, h: number, d: number, c: string, x: number, y: number, z: number, cut = 0.02) => b.box(w, h, d, c, x, y, z, { c: cut });

const catapult: Look = (s, root, p, under) => {
  const { theme: T, parts } = s, R = Math.min(p.hx, p.hz), L = R * 2.6, back = R * 1.55;
  parts.add((b) => {
    // Станина: две балки, ось, противовес, лебёдка.
    for (const q of [-1, 1]) {
      const x = q * (R + 0.14); box(b, 0.16, 0.22, L + 0.7, T.frame, x, 0.11, back * 0.35, 0.04); for (const z of [-L / 2 + 0.05, L / 2 + 0.35]) box(b, 0.28, 0.1, 0.3, T.dark, x, 0.05, z + back * 0.1, 0.03);
      b.add(Form.sideProfile([[-0.34, 0], [0.34, 0], [0.12, 0.62], [-0.12, 0.62]], 0.12, 0.02), T.accent, x, 0.18, back); b.cyl(0.13, 0.13, 0.18, T.steel, x, 0.72, back, { r: Z90, seg: 14, f: 'metal' });
      b.lamp(Form.box(0.02, 0.05, L * 0.7, 0), T.glow, 1.8, x + q * 0.085, 0.13, 0);
    }
    box(b, R * 2 + 0.4, 0.14, 0.16, T.dark, 0, 0.08, back + 0.5, 0.03); b.cyl(0.05, 0.05, R * 2 + 0.6, T.steel, 0, 0.72, back, { r: Z90, seg: 10, f: 'metal' });
    b.pic(0.34, 0.34, danger('bang'), R + 0.231, 0.42, back, { r: [0, Math.PI / 2, 0] }); b.pic(0.34, 0.34, danger('bang'), -R - 0.231, 0.42, back, { r: [0, -Math.PI / 2, 0] });
    b.pic(R * 2, 0.13, plate(['ВЫХОД ИЗ ЗОНЫ КОМФОРТА'], T.dark, T.glow, { w: 512, h: 44, lit: true }), 0, 0.1, back + 0.585);
    if (under > 0.3) { box(b, R * 2 + 0.6, 0.14, L + 0.8, T.dark, 0, -0.07, back * 0.35, 0.04); for (const q of [-1, 1]) for (const e of [-1, 1]) { const x = q * (R + 0.1), z = back * 0.35 + e * (L / 2 + 0.15); box(b, 0.16, under - 0.1, 0.16, T.frame, x, -under / 2 - 0.05, z, 0.03); box(b, 0.32, 0.08, 0.32, T.dark, x, -under + 0.04, z, 0.02); } }
  }, { up: root, height: 1, base: 0.6 });
  // Рычаг держится за ось сзади; ложка — под ногами.
  const arm = parts.add((b) => {
    for (const q of [-1, 1]) b.box(0.13, 0.16, back + R * 0.7, T.main, q * R * 0.42, -0.62 + 0.06, -(back) / 2 + 0.1, { c: 0.03 }); b.box(0.13, 0.72, 0.16, T.main, R * 0.42, -0.28, 0.02, { c: 0.03 }); b.box(0.13, 0.72, 0.16, T.main, -R * 0.42, -0.28, 0.02, { c: 0.03 });
    b.plate(R * 1.86, 0.07, R * 1.86, R * 0.3, T.accent, 0, -0.655, -back, { c: 0.025 }); b.plate(R * 1.56, 0.02, R * 1.56, R * 0.24, T.dark, 0, -0.62, -back, { c: 0.006 });
    b.pic(R * 1.1, R * 1.1, art(`pad|${T.glow}`, 256, 256, (g, w, h) => { fill(g, '#1c2147', 0, 0, w, h); for (const r of [112, 74, 36]) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.lineWidth = 16; g.strokeStyle = T.glow; g.stroke(); } dot(g, 128, 128, 14, '#ffffff'); }, true), 0, -0.609, -back, { r: UP });
    b.cyl(0.22, 0.22, R * 0.9, T.dark, 0, 0.1, 0.42, { r: Z90, seg: 16, c: 0.04 }); for (const q of [-1, 1]) b.cyl(0.24, 0.24, 0.08, T.accent, q * R * 0.35, 0.1, 0.42, { r: Z90, seg: 16 }); b.box(0.12, 0.12, 0.5, T.main, 0, 0.05, 0.2, { c: 0.02 });
  }, { up: root }).at(0, 0.72, back);
  const coil = [-1, 1].map((q) => parts.add((b) => spiral(b, 0.1, 0.022, 7, 1, T.steel), { up: root }).at(q * (R + 0.14), 0.24, back - 0.5));
  const swing = new Spring(0, 60, 5.5);
  return (k, dt, t, _near, shot) => {
    const hit = shot < 0.14 ? 1 : 0, rest = shot > 0.14 && shot < 1.6 ? 1 - (shot - 0.14) / 1.46 : 0;
    // Выстрел мгновенный, взводится рычаг медленно, с дрожью у самого конца.
    const to = hit ? -1.25 : -1.05 * rest * rest; swing.update(to, dt); if (!hit && rest === 0) { swing.x *= Math.exp(-dt * 8); }
    arm.r.x = swing.x * -1 + (k > 0.5 && shot > 1.8 ? Math.sin(t * 38) * 0.003 : 0); for (const c of coil) c.s.y = 0.42 + Math.min(0.5, Math.abs(swing.x) * 0.35); arm.glow = 0.12 + k * (0.7 + 0.3 * Math.sin(t * 5)) + hit * 2;
  };
};
/** Витая пружина высотой 1: тянется масштабом по Y. */
function spiral(b: Builder, R: number, r: number, turns: number, h: number, c: string) { b.tube(Array.from({ length: turns * 8 + 1 }, (_, i) => [Math.cos((i / 8) * Math.PI * 2) * R, (i / (turns * 8)) * h, Math.sin((i / 8) * Math.PI * 2) * R] as const), r, c, { seg: turns * 14, rad: 6, f: 'metal' }); }

const mushroom: Look = (s, root, p, under) => {
  const { theme: T, parts } = s, R = Math.max(p.hx, p.hz) * 1.28, tall = under > 0.35, stem = tall ? under : 0.05, cap = '#ff4f6d', H = R * 0.42;
  parts.add((b) => {
    if (tall) { b.add(Form.turn([[0.001, 0], [R * 0.46, 0], [R * 0.4, stem * 0.12], [R * 0.26, stem * 0.4], [R * 0.25, stem * 0.75], [R * 0.36, stem], [0.001, stem]], 16), '#fff3df', 0, -stem, 0, { f: 'soft' }); b.add(Form.turn([[R * 0.27, 0], [R * 0.5, -0.12], [R * 0.52, -0.16], [R * 0.44, -0.12], [R * 0.27, -0.05]], 18), '#ffe2c4', 0, -Math.min(0.5, stem * 0.3), 0, { f: 'soft' }); }
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.4, d = R * (tall ? 0.52 : 1.04) + (i % 3) * 0.1, h = 0.16 + (i % 3) * 0.09, x = Math.cos(a) * d, z = Math.sin(a) * d; b.cyl(0.03, 0.045, h, '#fff3df', x, -stem + h / 2, z, { seg: 7, f: 'soft' }); b.add(Form.puff(0.17, 0.12, 0.17, 2.4, 2), i % 2 ? T.accent : T.glow2, x, -stem + h, z); }
    for (let i = 0; i < 12; i++) { const a = i * 0.52, d = R * (tall ? 0.6 : 1.12); b.add(Form.leaf(0.34, 0.09, 0.5), i % 2 ? '#3fc77a' : '#2aa562', Math.cos(a) * d, -stem, Math.sin(a) * d, { r: [-1.0, -a + Math.PI / 2, 0], f: 'leaf' }); }
  }, { up: root });
  const top = parts.add((b) => {
    // Шляпка с ямкой: ноги встают ровно на высоту катапульты.
    b.add(Form.turn([[0.001, -H * 0.5], [R * 0.5, -H * 0.55], [R * 0.95, -H * 0.42], [R * 1.02, -H * 0.2], [R * 0.93, H * 0.12], [R * 0.72, H * 0.3], [R * 0.45, H * 0.28], [R * 0.2, H * 0.12], [0.001, H * 0.06]], 26), cap, 0, 0, 0, { f: 'gloss' });
    b.add(Form.turn([[0.001, -H * 0.62], [R * 0.4, -H * 0.66], [R * 0.92, -H * 0.46], [R * 0.9, -H * 0.4], [0.001, -H * 0.5]], 26), '#ffe2c4', 0, 0, 0, { f: 'soft' });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, d = R * (0.52 + (i % 3) * 0.16), r = 0.09 + ((i * 5) % 4) * 0.028, y = d > R * 0.8 ? H * 0.16 : H * 0.28; b.add(Form.puff(r * 2, 0.06, r * 2, 2.6, 2), '#fff8ea', Math.cos(a) * d, y, Math.sin(a) * d, { r: [Math.sin(a) * (d / R - 0.5) * 1.2, 0, -Math.cos(a) * (d / R - 0.5) * 1.2] }); }
    b.add(new THREE.TorusGeometry(R * 0.3, 0.035, 6, 22), '#ff9bb0', 0, H * 0.15, 0, { r: X90, s: [1, 1, 0.5] });
    // Мордочка сбоку: гриб рад гостям.
    for (const q of [-1, 1]) { b.add(Form.puff(0.13, 0.17, 0.08, 2.4, 2), '#1c2147', q * 0.16, -H * 0.14, R * 0.99); b.add(Form.puff(0.05, 0.06, 0.03, 2.4, 2), '#ffffff', q * 0.16 + 0.02, -H * 0.05, R * 1.03); } b.tube([[-0.09, -H * 0.3, R * 1.0], [0, -H * 0.42, R * 1.01], [0.09, -H * 0.3, R * 1.0]], 0.018, '#1c2147', { seg: 6, rad: 5 });
  }, { up: root }).turn(0, 0.5, 0);
  const squash = new Spring(1, 210, 7), c = hue(T.glow);
  let was = 9;
  return (k, dt, t, near, shot) => {
    if (shot < was) { squash.x = 0.45; squash.v = 9; } was = shot; const y = squash.update(1 + Math.sin(t * 2.2) * 0.035 * k, dt), w = 1 + (1 - y) * 0.45;
    top.s.set(w, y, w); if (near && k > 0.5) s.motes.spray(S.risePixel, 5, dt, p.x, p.y + 0.15, p.z, 0, 0.9, 0, R * 0.6, 0.25, 1.1); if (near && shot < 0.05) { s.motes.burst(S.rainbowPuff, 10, p.x, p.y + 0.1, p.z, 0, 1.4, 0, R * 0.4, 2, 2.4); s.motes.burst(S.star, 6, p.x, p.y + 0.3, p.z, 0, 3, 0, 0.2, 2.6); }
    if (near) s.light.floor(K.glow, p.x, p.y + 0.03, p.z, R * 2.2, R * 2.2, 0, c, 0.9, 0.35 * k * (0.8 + 0.2 * Math.sin(t * 4)));
  };
};

const fan: Look = (s, root, p, under) => {
  const { theme: T, parts } = s, R = Math.max(p.hx, p.hz) * 1.12, deep = Math.min(0.55, Math.max(0.16, under)), dish = under > 0.3;
  parts.add((b) => {
    b.add(Form.turn([[R * 0.98, -deep], [R * 1.1, -deep], [R * 1.12, -0.06], [R * 1.08, 0.03], [R * 1.0, 0.03], [R * 0.97, -0.02], [R * 0.96, -deep]], 28), T.main, 0, 0, 0); b.add(new THREE.TorusGeometry(R * 1.04, 0.045, 8, 32), T.accent, 0, 0.02, 0, { r: X90 });
    b.cyl(R * 0.97, R * 0.97, 0.03, T.dark, 0, dish ? -deep + 0.02 : 0.004, 0, { seg: 24, c: 0 });
    // Решётка, по которой ходят: кольца и спицы.
    for (const r of [0.28, 0.5, 0.72]) b.add(new THREE.TorusGeometry(R * r, 0.016, 5, 28), T.steel, 0, 0.012, 0, { r: X90, f: 'metal' }); for (let i = 0; i < 6; i++) b.box(R * 1.96, 0.02, 0.03, T.steel, 0, 0.01, 0, { r: [0, (i * Math.PI) / 6, 0], c: 0, f: 'metal' }); b.cyl(R * 0.15, R * 0.17, 0.05, T.accent, 0, 0.015, 0, { seg: 14 });
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; b.in(Math.cos(a) * R * 1.12, -0.04, Math.sin(a) * R * 1.12, [0, -a, 0], () => { box(b, 0.2, 0.14, 0.28, T.frame, 0, 0, 0, 0.03); b.cyl(0.03, 0.03, 0.03, T.steel, 0.03, 0.08, 0, { seg: 6, f: 'metal' }); }); }
    if (dish) for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; if (under - deep > 0.1) box(b, 0.14, under - deep, 0.14, T.frame, Math.cos(a) * R * 0.85, -deep - (under - deep) / 2, Math.sin(a) * R * 0.85, 0.02); }
  }, { up: root });
  const ring = parts.add((b) => b.lamp(new THREE.TorusGeometry(R * 1.0, 0.028, 6, 32), T.glow, 2.4, 0, 0.035, 0, { r: X90 }), { up: root });
  const blades = parts.add((b) => { b.cyl(R * 0.17, R * 0.2, 0.1, T.dark, 0, 0, 0, { seg: 12 }); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; b.in(0, 0, 0, [0, a, 0], () => b.add(Form.puff(R * 0.74, 0.03, R * 0.36, 3, 3), i % 2 ? T.accent : T.main, R * 0.53, 0, 0, { r: [0.42, 0, 0] })); } }, { up: root }).at(0, dish ? -deep * 0.45 : -0.02, 0);
  const c = hue(T.glow), a = v3(), z = v3();
  let turn = 0;
  return (k, dt, t, near, shot) => {
    turn += dt * k * (17 + (shot < 1 ? 20 * (1 - shot) : 0)); blades.r.y = turn; ring.glow = 0.08 + k * (0.75 + 0.25 * Math.sin(t * 7)) + (shot < 0.3 ? 2 : 0); if (!near || k < 0.02) return;
    s.light.floor(K.swirl, p.x, p.y + 0.02, p.z, R * 1.9, R * 1.9, 0, c, 1, 0.4 * k, 2.4, 5, 0.12);
    for (let i = 0; i < 3; i++) { const f = (t * 0.8 + i / 3) % 1; s.light.floor(K.ripple, p.x, p.y + 0.1 + f * 1.9, p.z, R * (1.7 + f * 0.5), R * (1.7 + f * 0.5), 0, c, 1.4, k * Math.sin(f * Math.PI) * 0.55); }
    for (let i = 0; i < 2; i++) { const q = i * Math.PI + t * 0.4; a.set(p.x + Math.cos(q) * R * 0.5, p.y + 0.05, p.z + Math.sin(q) * R * 0.5); z.set(a.x, p.y + 2.5, a.z); s.light.ribbon(K.column, a, z, R * 1.1, c, 0.9, 0.25 * k, 3, 3, 0.1); }
    s.motes.spray(S.boostLine, 16 * k, dt, p.x, p.y + 0.1, p.z, 0, 7, 0, R * 0.6, 0.4, 0.9);
  };
};

const spring: Look = (s, root, p, under) => {
  const { theme: T, parts } = s, R = Math.max(p.hx, p.hz) * 1.02, H = Math.max(0.1, Math.min(under, 1.1)), tall = under > 0.3;
  parts.add((b) => { b.cyl(R * 0.86, R * 0.98, 0.12, T.frame, 0, -H + 0.06, 0, { seg: 22, c: 0.03 }); if (tall) { b.cyl(R * 0.28, R * 0.32, 0.2, T.dark, 0, -H + 0.2, 0, { seg: 14 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; b.cyl(0.045, 0.045, 0.05, T.steel, Math.cos(a) * R * 0.76, -H + 0.13, Math.sin(a) * R * 0.76, { seg: 6, f: 'metal' }); } } else tapeRing(b, R * 1.04, -H + 0.02); }, { up: root });
  const coil = parts.add((b) => spiral(b, R * 0.56, 0.055, 4, 1, T.accent), { up: root }).at(0, -H + 0.1, 0);
  const lid = parts.add((b) => {
    b.cyl(R * 0.98, R * 0.94, 0.09, T.main, 0, -0.04, 0, { seg: 26, c: 0.03 }); b.add(new THREE.TorusGeometry(R * 0.97, 0.045, 8, 30), T.accent, 0, -0.03, 0, { r: X90 }); b.cyl(R * 0.8, R * 0.8, 0.02, T.dark, 0, 0.004, 0, { seg: 24, c: 0.004 });
    b.pic(R * 1.02, R * 1.02, art(`spring|${T.glow}|${T.main}`, 256, 256, (g, w, h) => { fill(g, '#1c2147', 0, 0, w, h); g.fillStyle = T.glow; for (const y of [30, 110]) { g.beginPath(); g.moveTo(128, y); g.lineTo(226, y + 92); g.lineTo(226, y + 132 - 18); g.lineTo(128, y + 48); g.lineTo(30, y + 114); g.lineTo(30, y + 92); g.fill(); } }, true), 0, 0.0155, 0, { r: UP });
  }, { up: root });
  const rim = parts.add((b) => b.lamp(new THREE.TorusGeometry(R * 0.86, 0.022, 6, 30), T.glow, 2.2, 0, 0.012, 0, { r: X90 }), { up: lid });
  const jump = new Spring(0, 260, 7), c = hue(T.glow);
  let was = 9;
  return (k, dt, t, near, shot) => {
    if (shot < was) { jump.x = -0.02; jump.v = 13; } was = shot; const y = Math.max(-H * 0.5, jump.update(0, dt)); lid.p.y = y; coil.s.y = Math.max(0.05, H - 0.16 + y); rim.glow = 0.08 + k * (0.7 + 0.3 * Math.sin(t * 5)) + (shot < 0.3 ? 2 : 0);
    if (!near || k < 0.02) return; const f = (t * 0.9) % 1; s.light.floor(K.ripple, p.x, p.y + 0.06 + f * 0.8, p.z, R * 1.8, R * 1.8, 0, c, 1.4, k * Math.sin(f * Math.PI) * 0.6); if (shot < 0.05) s.motes.burst(S.starFly, 7, p.x, p.y + 0.2, p.z, 0, 4, 0, 0.2, 3, 0.7);
  };
};
function tapeRing(b: Builder, R: number, y: number) { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; tape(b, R * 0.62, 0.09, Math.sin(a) * R, y, Math.cos(a) * R, [-Math.PI / 2, 0, a]); } }

export const PADS: Record<string, Look> = { catapult, mushroom, fan, spring };

export function buildPad(s: Shop, pad: Pad, look: Look): Unit {
  const { def, v, t: flight } = pad, at = v3(def.x, def.y, def.z), r = Math.max(def.hx, def.hz) + 1.5;
  s.parts.focus(def.x, def.y, def.z, r + 2.5);
  const yaw = Math.atan2(-v[0], -v[2]), root = s.parts.add(null).at(def.x, def.y, def.z).turn(0, yaw, 0);
  const move = look(s, root, def, Math.min(8, drop(s.world, def.x, def.y + 0.05, def.z, 8) - 0.05)), c = hue(s.theme.glow), ar = arrow(), ux = v3(), uy = v3(), o = v3();
  let k = s.world.works(def) ? 1 : 0, shot = 9;
  return { id: def.id, at, r, launched() { shot = 0; }, update(dt, t, near) {
    k = toward(k, s.world.works(def) ? 1 : 0, dt, 0.5); shot += dt; move(k, dt, t, near, shot);
    if (!near || k < 0.03) return;
    // Дуга полёта: огоньки бегут по настоящей траектории и гаснут к середине.
    const g = MOVE.gravity; for (let i = 0; i < 12; i++) { const q = ((t * 0.35 + i / 12) % 1) * Math.min(1.1, flight * 0.8), a = k * Math.max(0, 1 - q / Math.min(1.1, flight * 0.8)) * Math.min(1, q * 9); s.light.face(K.glow, def.x + v[0] * q, def.y + 0.25 + v[1] * q - (g * q * q) / 2, def.z + v[2] * q, 0.14 + a * 0.1, 0.14 + a * 0.1, c, 1.8, a, 1); }
    // Куда прилетишь.
    const beat = 0.5 + 0.5 * Math.sin(t * 3); s.light.floor(K.ripple, def.to[0], def.to[1] + 0.04, def.to[2], 1.5 + beat * 0.15, 1.5 + beat * 0.15, 0, c, 1.4, 0.55 * k); s.light.floor(K.glow, def.to[0], def.to[1] + 0.03, def.to[2], 1.5, 1.5, 0, c, 1, 0.22 * k);
    // Стрелка перед катапультой, если бросает вперёд, а не вверх.
    const flat = Math.hypot(v[0], v[2]); if (flat > 2.5) { const w = Math.max(def.hx, def.hz) + 0.55 + beat * 0.12; ux.set(Math.cos(yaw) * 0.5, 0, -Math.sin(yaw) * 0.5); uy.set((v[0] / flat) * 0.5, 0, (v[2] / flat) * 0.5); o.set(def.x + (v[0] / flat) * w, def.y + 0.05, def.z + (v[2] / flat) * w); s.light.plane(K.picture, o, ux, uy, c, 1.5, 0.85 * k, ar.u0, ar.v0, ar.u1 - ar.u0, ar.v1 - ar.v0, 0.04); }
    if (shot < 0.06) { s.motes.burst(S.dust, 14, def.x, def.y + 0.1, def.z, 0, 0.6, 0, 0.4, 2.6, 2); s.motes.dye(s.motes.flat(S.shockFlat, def.x, def.y + 0.08, def.z, 0, 1, 0, 4), c, 1.4); }
  } };
}
