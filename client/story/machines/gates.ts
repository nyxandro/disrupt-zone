/** Ворота. k = 0 — закрыты, 1 — открыты; створки уезжают в стены, пол и притолоку: лишнее срезается по краям проёма. */
import * as THREE from 'three';
import type { GateDef } from '../../../shared/sim/machines';
import type { V3 } from '../../../shared/protocol';
import { S } from '../../fx/styles';
import { ease } from '../../gfx/kit';
import * as Form from '../../world/props/forms';
import type { Builder } from '../../world/props/build';
import { danger, plate, tape } from './art';
import { K } from './sheets';
import { axesOf, frameOf, rnd, toward, v3, type Frame, type Shop, type Unit } from './shop';
import { SIGN, hue } from './theme';

type Move = (k: number, dt: number, t: number, near: boolean, opening: boolean) => void;
interface Look { /** Секунд на открытие. */ seconds: number; build(s: Shop, f: Frame, note: string): Move }

const NO = [0, 0, 0] as const, X90 = [Math.PI / 2, 0, 0] as const, Z90 = [0, 0, Math.PI / 2] as const, BACK = [0, Math.PI, 0] as const;
const span = (k: number, a: number, b: number) => Math.min(1, Math.max(0, (k - a) / (b - a)));
const box = (b: Builder, w: number, h: number, d: number, c: string, x: number, y: number, z: number, cut = 0.02) => b.box(w, h, d, c, x, y, z, { c: cut });

/** Рама проёма: стойки с подсветкой, притолока, порог и огни «закрыто / открыто». */
function portal(s: Shop, f: Frame, o: { lintel?: number; sign?: readonly string[] } = {}): (k: number, t: number) => void {
  const { theme: T, parts } = s, { w, h } = f, d = Math.max(f.d + 0.14, 0.34), top = o.lintel ?? 0.24;
  parts.add((b) => {
    for (const q of [-1, 1]) {
      const x = q * (w / 2 - 0.09);
      box(b, 0.2, h, d, T.frame, x, h / 2, 0, 0.035); box(b, 0.3, 0.34, d + 0.1, T.dark, x, 0.17, 0, 0.04); box(b, 0.26, 0.1, d + 0.06, T.accent, x, 0.42, 0, 0.02);
      for (const z of [-1, 1]) {
        box(b, 0.07, h - 1.05, 0.03, T.dark, x, (h - top) / 2 + 0.28, z * (d / 2 + 0.004), 0.008);
        for (let y = 0.75; y < h - 0.5; y += 0.9) b.cyl(0.022, 0.022, 0.02, T.steel, x + q * 0.055, y, z * (d / 2 + 0.006), { r: X90, seg: 6, f: 'metal' });
      }
      box(b, 0.04, h - 0.7, d * 0.5, T.dark, x - q * 0.1, h / 2 + 0.1, 0, 0.01);
    }
    box(b, w, top, d + 0.06, T.main, 0, h - top / 2, 0, 0.04); box(b, w - 0.3, 0.05, d + 0.1, T.accent, 0, h - top - 0.005, 0, 0.012);
    box(b, w - 0.3, 0.035, d * 0.92, T.dark, 0, 0.012, 0, 0.012);
    for (const z of [-1, 1]) tape(b, w - 0.44, 0.1, 0, 0.031, z * d * 0.36, [-Math.PI / 2, 0, 0]);
    if (o.sign) { const p = plate(o.sign, T.dark, T.glow, { w: 384, h: 72, edge: T.glow, lit: true }); for (const z of [-1, 1]) { box(b, Math.min(1.7, w * 0.6), 0.32, 0.04, T.dark, 0, h - top / 2, z * (d / 2 + 0.045), 0.015); b.pic(Math.min(1.6, w * 0.56), 0.27, p, 0, h - top / 2, z * (d / 2 + 0.067), z > 0 ? {} : { r: BACK }); } }
  }, { up: f.root, height: h, base: 0.55 });
  const lamps = [SIGN.danger, SIGN.go].map((c) => parts.add((b) => {
    for (const q of [-1, 1]) for (const z of [-1, 1]) { b.lamp(Form.box(0.03, h - 1.15, 0.02, 0), c, 1.6, q * (w / 2 - 0.09), (h - top) / 2 + 0.28, z * (d / 2 + 0.013)); b.lamp(Form.puff(0.13, 0.1, 0.08, 4, 2), c, 2.6, q * (w / 2 - 0.3), h - top / 2, z * (d / 2 + 0.05)); }
  }, { up: f.root }));
  return (k, t) => { const open = k > 0.03; lamps[0].show(!open); lamps[1].show(open); lamps[0].glow = 0.8 + 0.2 * Math.sin(t * 3); lamps[1].glow = k < 0.97 ? 0.7 + 0.6 * Math.max(0, Math.sin(t * 14)) : 0.9; };
}
/** Пыль и искры вдоль порога. */
function puffs(s: Shop, f: Frame, dt: number, rate: number, y: number, scale = 1) {
  const a = axesOf(f), x = rnd(-0.5, 0.5) * (f.w - 0.4);
  s.motes.spray(S.dust, rate * f.w, dt, a.o.x + a.x.x * x + a.y.x * y, a.o.y + a.x.y * x + a.y.y * y, a.o.z + a.x.z * x + a.y.z * y, 0, 0.3, 0, 0.2, 0.6, scale);
}
/** Точка проёма в мире. */
const spot = (a: ReturnType<typeof axesOf>, x: number, y: number, z: number, out: THREE.Vector3) => out.copy(a.o).addScaledVector(a.x, x).addScaledVector(a.y, y).addScaledVector(a.z, z);

const roll: Look = { seconds: 1.25, build(s, f, note) {
  const { theme: T, parts } = s, { w, h } = f, d = Math.max(f.d, 0.24), mark = portal(s, f, { lintel: 0.5, sign: [note || 'ПРОХОДА НЕТ'] }), up = h - 0.5, slat = 0.17, n = Math.ceil(up / slat);
  parts.add((b) => { b.cyl(0.2, 0.2, w - 0.5, T.dark, 0, h - 0.24, 0, { r: Z90, seg: 14 }); for (const q of [-1, 1]) for (const z of [-1, 1]) b.cyl(0.06, 0.06, 0.05, T.steel, q * (w / 2 - 0.55), h - 0.13, z * (d / 2 + 0.13), { r: X90, seg: 8, f: 'metal' }); }, { up: f.root });
  const sheet = parts.add((b) => {
    for (let i = 0; i < n; i++) { const y = 0.16 + (i + 0.5) * slat; b.box(w - 0.38, slat - 0.012, 0.09, i % 6 === 5 ? T.accent : T.main, 0, y, 0, { c: 0.035, f: 'metal' }); b.box(w - 0.4, 0.03, 0.05, T.dark, 0, y + slat / 2, 0, { c: 0 }); }
    box(b, w - 0.34, 0.17, 0.17, T.dark, 0, 0.085, 0, 0.04);
    for (const z of [-1, 1]) {
      tape(b, w - 0.44, 0.1, 0, 0.09, z * 0.0865, z > 0 ? NO : BACK);
      const pw = Math.min(1.5, w * 0.55); b.pic(pw, pw * 0.42, plate(['ЗАКРЫТО', 'НА ОПТИМИЗАЦИЮ'], '#fff3df', '#d01530', { w: 384, h: 160, edge: '#d01530' }), 0, Math.min(1.55, h * 0.45), z * 0.049, z > 0 ? { r: [0, 0, 0.05] } : { r: [0, Math.PI, 0.05] });
      for (const q of [-1, 1]) b.tube([[q * 0.35 - 0.12, 0.42, z * 0.05], [q * 0.35 - 0.1, 0.42, z * 0.13], [q * 0.35 + 0.1, 0.42, z * 0.13], [q * 0.35 + 0.12, 0.42, z * 0.05]], 0.02, T.steel, { seg: 6, rad: 5, f: 'metal' });
    }
  }, { up: f.root }).cut({ ...f.tall, hi: f.tall.hi - 0.46 });
  return (k, dt, t, near) => {
    mark(k, t);
    const go = k > 0 && k < 1; sheet.show(k < 1); sheet.p.y = ease.inOut(k) * (up + 0.1) + (go ? Math.sin(t * 70) * 0.006 : 0);
    if (near && go) puffs(s, f, dt, k < 0.25 ? 14 : 2, 0.1);
  };
} };

const slide: Look = { seconds: 0.85, build(s, f, note) {
  const { theme: T, parts } = s, { w, h } = f, d = Math.min(0.26, Math.max(0.16, f.d * 0.7)), mark = portal(s, f, note ? { sign: [note] } : {}), lw = w / 2 - 0.1, lh = h - 0.24;
  const leaves = [-1, 1].map((q) => parts.add((b) => {
    // Своя система: x от створа к стене.
    const X = (x: number) => q * x;
    box(b, lw, lh, d * 0.7, T.main, X(lw / 2), lh / 2, 0, 0.03); box(b, 0.14, lh, d, T.dark, X(0.07), lh / 2, 0, 0.03);
    for (const z of [-1, 1]) {
      const zz = z * d * 0.36;
      box(b, lw - 0.34, lh * 0.3, 0.05, T.frame, X(lw / 2 + 0.1), lh * 0.19, zz, 0.02); box(b, lw - 0.34, lh * 0.24, 0.05, T.frame, X(lw / 2 + 0.1), lh * 0.83, zz, 0.02);
      box(b, lw - 0.34, lh * 0.28, 0.03, T.dark, X(lw / 2 + 0.1), lh * 0.53, zz, 0.02);
      for (let i = 0; i < 4; i++) b.box(0.07, lh * 0.2, 0.035, T.accent, X(0.34 + i * 0.14), lh * 0.53, zz + z * 0.02, { r: [0, 0, q * 0.5], c: 0.01 });
      b.cyl(0.05, 0.05, 0.05, T.steel, X(lw - 0.2), lh * 0.53, zz + z * 0.02, { r: X90, seg: 10, f: 'metal' });
      for (const y of [0.06, 0.32, 0.7, 0.96]) b.cyl(0.025, 0.025, 0.03, T.steel, X(0.24), lh * y, zz + z * 0.01, { r: X90, seg: 6, f: 'metal' });
      b.lamp(Form.box(lw - 0.5, 0.035, 0.02, 0), T.glow, 1.5, X(lw / 2 + 0.1), lh * 0.365, zz + z * 0.012);
      if (lw > 0.9) b.pic(0.3, 0.3, danger('bang'), X(lw - 0.42), lh * 0.83, zz + z * 0.027, z > 0 ? {} : { r: BACK });
    }
  }, { up: f.root }).cut(f.wide));
  const seam = parts.add((b) => { for (const z of [-1, 1]) b.lamp(Form.box(0.035, lh - 0.2, 0.012, 0), SIGN.danger, 2.4, 0, lh / 2, z * (d / 2 + 0.004)); }, { up: f.root });
  return (k, dt, t, near) => {
    mark(k, t);
    const e = ease.inOut(span(k, 0.12, 1)); for (const l of leaves) l.show(k < 1); leaves[0].p.x = -e * lw; leaves[1].p.x = e * lw; seam.show(k < 0.12); seam.glow = 0.8 + 0.2 * Math.sin(t * 4);
    if (near && k > 0.05 && k < 0.5) puffs(s, f, dt, 6, 0.1, 0.8);
  };
} };

const blast: Look = { seconds: 2.4, build(s, f, note) {
  const { theme: T, parts } = s, { w, h } = f, d = Math.min(0.5, Math.max(0.3, f.d * 0.85)), mark = portal(s, f, { lintel: 0.42, sign: [note || 'ГЕРМОЗОНА'] }), lh = h - 0.4, R = Math.min(w, lh) * 0.2, cy = Math.min(1.35, lh * 0.5), cut = { ...f.tall, hi: f.tall.hi - 0.4 };
  const door = parts.add((b) => {
    box(b, w - 0.34, lh, d, T.main, 0, lh / 2, 0, 0.05);
    for (const z of [-1, 1]) {
      const zz = z * d / 2;
      for (const y of [0.13, lh - 0.15]) box(b, w - 0.4, 0.2, 0.07, T.frame, 0, y, zz, 0.025); for (const q of [-1, 1]) box(b, 0.2, lh - 0.1, 0.07, T.frame, q * (w / 2 - 0.29), lh / 2, zz, 0.025);
      for (const q of [-1, 1]) for (const y of [-1, 1]) b.box(0.13, Math.hypot(w / 2 - R, lh / 2 - R) * 0.86, 0.06, T.frame, q * (w / 4 + R * 0.25), cy + y * (lh / 4 + R * 0.1), zz, { r: [0, 0, -q * y * Math.atan2(w / 2, lh / 2)], c: 0.02 });
      b.cyl(R * 1.5, R * 1.62, 0.1, T.dark, 0, cy, zz + z * 0.03, { r: X90, seg: 24, c: 0.03 }); b.cyl(R * 1.32, R * 1.32, 0.04, T.steel, 0, cy, zz + z * 0.09, { r: X90, seg: 24, f: 'metal' });
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; b.cyl(0.03, 0.03, 0.03, T.steel, Math.cos(a) * R * 1.41, cy + Math.sin(a) * R * 1.41, zz + z * 0.085, { r: X90, seg: 6, f: 'metal' }); }
      for (let y = 0.3; y < lh - 0.2; y += 0.42) for (const q of [-1, 1]) b.cyl(0.032, 0.032, 0.03, T.steel, q * (w / 2 - 0.29), y, zz + z * 0.045, { r: X90, seg: 6, f: 'metal' });
      tape(b, w - 0.62, 0.13, 0, 0.13, zz + z * 0.037, z > 0 ? NO : BACK);
    }
  }, { up: f.root }).cut(cut);
  const wheels = [-1, 1].map((z) => parts.add((b) => {
    b.add(new THREE.TorusGeometry(R * 1.02, R * 0.13, 8, 24), T.accent); b.cyl(R * 0.3, R * 0.3, 0.14, T.dark, 0, 0, 0, { r: X90, seg: 14, c: 0.03 }); b.cyl(R * 0.16, R * 0.16, 0.18, T.steel, 0, 0, 0, { r: X90, seg: 10, f: 'metal' });
    for (let i = 0; i < 3; i++) b.cyl(R * 0.085, R * 0.085, R * 2, T.accent, 0, 0, 0, { r: [0, 0, (i * Math.PI) / 3], seg: 8 });
    for (let i = 0; i < 6; i++) { const a = ((i + 0.5) * Math.PI) / 3; b.add(Form.puff(R * 0.3, R * 0.3, R * 0.3, 2.4, 2), T.steel, Math.cos(a) * R * 1.02, Math.sin(a) * R * 1.02, 0, { f: 'metal' }); }
  }, { up: door }).at(0, cy, z * (d / 2 + 0.2)).cut(cut));
  const bolts = [-1, 1].map((q) => parts.add((b) => { for (const y of [0.22, 0.5, 0.78]) for (const z of [-1, 1]) { b.cyl(0.055, 0.055, 0.5, T.steel, 0, lh * y, z * (d / 2 + 0.05), { r: Z90, seg: 10, f: 'metal' }); b.cyl(0.085, 0.085, 0.09, T.accent, -q * 0.2, lh * y, z * (d / 2 + 0.05), { r: Z90, seg: 10 }); } }, { up: door }).cut(cut));
  return (k, dt, t, near, opening) => {
    mark(k, t);
    const spin = ease.inOut(span(k, 0, 0.42)), lift = ease.inOut(span(k, 0.46, 1)), busy = k > 0 && k < 1;
    door.show(k < 1); wheels[0].r.z = spin * 9; wheels[1].r.z = spin * 9;
    bolts.forEach((p, i) => { p.p.x = (i ? 1 : -1) * (w / 2 - 0.2 - span(k, 0.2, 0.44) * 0.34); });
    door.p.y = lift * (lh + 0.05) + (busy && lift > 0 ? Math.sin(t * 55) * 0.004 : 0);
    if (near && busy && k > 0.4 && k < 0.7) { const a = axesOf(f), q = rnd(-0.5, 0.5) * (w - 0.5); s.motes.spray(S.steam, 60, dt, a.o.x + a.x.x * q, a.o.y + 0.15 + lift * lh * 0.9, a.o.z + a.x.z * q, a.z.x * rnd(-2, 2), 0.4, a.z.z * rnd(-2, 2), 0.1, 0.5, 2.4, opening ? 1 : 0.5); }
  };
} };

const laser: Look = { seconds: 0.8, build(s, f, note) {
  const { theme: T, parts } = s, { w, h } = f, mark = portal(s, f, { sign: [note || 'НЕ ДЫШАТЬ'] }), n = Math.max(4, Math.round((h - 0.5) / 0.34)), a = axesOf(f), ys = Array.from({ length: n }, (_, i) => 0.3 + (i * (h - 0.75)) / (n - 1));
  const eyes = parts.add((b) => { for (const y of ys) for (const q of [-1, 1]) b.lamp(Form.puff(0.08, 0.08, 0.08, 2.4, 2), SIGN.danger, 3, q * (w / 2 - 0.24), y, 0); }, { up: f.root });
  parts.add((b) => { for (const y of ys) for (const q of [-1, 1]) { b.cyl(0.055, 0.085, 0.12, T.dark, q * (w / 2 - 0.2), y, 0, { r: [0, 0, q * Math.PI / 2], seg: 10 }); b.add(new THREE.TorusGeometry(0.065, 0.016, 6, 12), T.steel, q * (w / 2 - 0.255), y, 0, { r: [0, Math.PI / 2, 0], f: 'metal' }); } }, { up: f.root });
  const red = hue(SIGN.danger), p = v3(), q = v3();
  return (k, _dt, t, near) => {
    mark(k, t); eyes.glow = k > 0.98 ? 0.05 : 1;
    if (!near) return;
    ys.forEach((y, i) => {
      // Лучи гаснут снизу вверх, каждый с парой мерцаний.
      const own = span(k, (i / n) * 0.7, (i / n) * 0.7 + 0.3), on = own <= 0 ? 1 : own >= 1 ? 0 : Math.sin(t * 60 + i) > own * 2 - 1 ? 1 : 0.1;
      if (on === 0) return;
      const yy = y + Math.sin(t * 1.3 + i * 0.9) * 0.02; spot(a, -w / 2 + 0.24, yy, 0, p); spot(a, w / 2 - 0.24, yy, 0, q);
      s.light.ribbon(K.bar, p, q, 0.26, red, 2.4, on * 0.95, 0, 0.05, 0, 0, 0.04);
    });
    if (k < 0.9) s.light.floor(K.glow, f.c.x, a.o.y + 0.03, f.c.z, a.x.x ** 2 > 0.5 ? w * 1.1 : 2.6, a.x.x ** 2 > 0.5 ? 2.6 : w * 1.1, 0, red, 0.9, 0.4 * (1 - k));
  };
} };

const field: Look = { seconds: 0.9, build(s, f, note) {
  const { theme: T, parts } = s, { w, h } = f, mark = portal(s, f, { sign: [note || 'ТОЛЬКО ДЛЯ ИИ'] }), a = axesOf(f), c = hue(T.glow), mid = spot(a, 0, (h - 0.2) / 2, 0, v3()), x = a.x.clone().multiplyScalar(w - 0.36), y = a.y.clone().multiplyScalar(h - 0.24);
  const coils = [-1, 1].map((q) => parts.add((b) => {
    for (let i = 0; i < 4; i++) { const yy = 0.7 + (i * (h - 1.4)) / 3; b.cyl(0.13, 0.13, 0.2, T.dark, 0, yy, 0, { seg: 12, c: 0.02 }); for (const o of [-0.055, 0.055]) b.lamp(new THREE.TorusGeometry(0.135, 0.022, 6, 14), T.glow, 2.2, 0, yy + o, 0, { r: X90 }); b.cyl(0.05, 0.05, 0.34, T.steel, 0, yy, 0, { seg: 8, f: 'metal' }); }
  }, { up: f.root }).at(q * (w / 2 - 0.24), 0, 0));
  const p = v3(), q = v3();
  return (k, dt, t, near) => {
    mark(k, t); for (const o of coils) { o.r.y = t * (1 - k) * 2; o.glow = 0.12 + (1 - k) * (0.85 + 0.15 * Math.sin(t * 9)); }
    if (!near || k >= 1) return;
    s.light.plane(K.field, mid, x, y, c, 1.35, 1, k);
    for (const z of [-1, 1]) s.light.floor(K.glow, mid.x + a.z.x * z * 0.5, a.o.y + 0.03, mid.z + a.z.z * z * 0.5, a.x.x ** 2 > 0.5 ? w : 1.8, a.x.x ** 2 > 0.5 ? 1.8 : w, 0, c, 0.8, 0.35 * (1 - k));
    if (k > 0 || Math.sin(t * 1.9 + f.c.x) > 0.93) { spot(a, -w / 2 + 0.25, rnd(0.4, h - 0.4), 0, p); spot(a, w / 2 - 0.25, rnd(0.4, h - 0.4), 0, q); s.light.ribbon(K.bolt, p, q, 0.7, c, 2, 0.8, rnd(0, 9)); }
    if (k > 0.05) { const e = rnd(-0.5, 0.5) * w; s.motes.spray(S.risePixel, 50, dt, mid.x + a.x.x * e, a.o.y + rnd(0, h), mid.z + a.x.z * e, 0, 1, 0, 0.1, 0.8, 1.6); }
  };
} };

const bars: Look = { seconds: 1.1, build(s, f, note) {
  const { theme: T, parts } = s, { w, h } = f, mark = portal(s, f, note ? { sign: [note] } : {}), lh = h - 0.22, n = Math.max(5, Math.round((w - 0.5) / 0.24));
  const grid = parts.add((b) => {
    for (let i = 0; i < n; i++) { const x = -w / 2 + 0.34 + (i * (w - 0.68)) / (n - 1); b.cyl(0.04, 0.04, lh - 0.12, T.steel, x, lh / 2 - 0.06, 0, { seg: 8, f: 'metal' }); b.add(new THREE.ConeGeometry(0.058, 0.17, 8), T.accent, x, lh - 0.06, 0); b.cyl(0.055, 0.055, 0.05, T.dark, x, lh - 0.15, 0, { seg: 8 }); }
    for (const y of [0.35, lh * 0.5, lh - 0.32]) { box(b, w - 0.38, 0.12, 0.12, T.frame, 0, y, 0, 0.03); for (let i = 0; i < n; i++) for (const z of [-1, 1]) b.cyl(0.024, 0.024, 0.02, T.steel, -w / 2 + 0.34 + (i * (w - 0.68)) / (n - 1), y, z * 0.065, { r: X90, seg: 6, f: 'metal' }); }
    for (const z of [-1, 1]) { box(b, 0.62, 0.46, 0.05, T.dark, 0, lh * 0.5, z * 0.09, 0.03); b.pic(0.54, 0.38, plate(['ТУТ БЫЛ', 'СОЦПАКЕТ'], T.accent, SIGN.ink, { w: 256, h: 180 }), 0, lh * 0.5, z * 0.118, z > 0 ? {} : { r: BACK }); }
  }, { up: f.root }).cut({ ...f.tall, lo: f.tall.lo });
  return (k, dt, t, near) => { mark(k, t); const go = k > 0 && k < 1; grid.show(k < 1); grid.p.y = -ease.inOut(k) * (lh + 0.08) + (go ? Math.sin(t * 60) * 0.006 : 0); if (near && go) puffs(s, f, dt, 9, 0.08); };
} };

const glassLook: Look = { seconds: 0.95, build(s, f, note) {
  const { theme: T, parts } = s, { w, h } = f, d = 0.1, mark = portal(s, f, note ? { sign: [note] } : {}), lw = w / 2 - 0.12, lh = h - 0.24, a = axesOf(f);
  const leaves = [-1, 1].map((q) => parts.add((b) => {
    const X = (x: number) => q * x;
    for (const y of [0.09, lh - 0.05]) box(b, lw, y < 1 ? 0.18 : 0.1, d, T.steel, X(lw / 2), y, 0, 0.02); for (const x of [0.03, lw - 0.03]) box(b, 0.06, lh, d, T.steel, X(x), lh / 2, 0, 0.015);
    for (const z of [-1, 1]) {
      b.cyl(0.025, 0.025, 0.9, T.accent, X(0.17), 1.15, z * 0.11, { seg: 8 }); for (const y of [0.78, 1.52]) b.cyl(0.018, 0.018, 0.08, T.steel, X(0.17), y, z * 0.075, { r: X90, seg: 6, f: 'metal' });
      box(b, 0.05, lh * 0.03, 0.02, T.accent, X(lw / 2), lh * 0.62, z * 0.02, 0.005);
      const pw = Math.min(0.62, lw * 0.6), o = z > 0 ? {} : { r: BACK };
      b.pic(pw, pw * 0.42, plate(q < 0 ? ['НА СЕБЯ'] : ['ОТ СЕБЯ'], T.accent, '#ffffff', { w: 192, h: 80 }), X(lw / 2 + 0.06), 1.62, z * 0.012, o); b.pic(pw, pw * 0.3, plate(['(сама уедет)'], '#ffffff', T.dark, { w: 192, h: 58 }), X(lw / 2 + 0.06), 1.62 - pw * 0.38, z * 0.012, o);
    }
  }, { up: f.root }).cut(f.wide));
  const o = v3(), x = v3(), y = a.y.clone().multiplyScalar(lh - 0.26), tint = hue('#c9f3ff');
  return (k, _dt, t, near) => {
    mark(k, t); const e = ease.inOut(k) * lw; for (const l of leaves) l.show(k < 1); leaves[0].p.x = -e; leaves[1].p.x = e;
    if (!near && k > 0) return;
    // Стекло режем по краю проёма сами: у листа света нет плоскостей среза.
    for (const q of [-1, 1]) { const from = e + 0.05, to = Math.min(w / 2, e + lw - 0.05), len = to - from; if (len < 0.02) continue; spot(a, q * (from + len / 2), lh / 2 + 0.05, 0, o); s.light.plane(K.glass, o, x.copy(a.x).multiplyScalar(len), y, tint, 1.1, 1); }
  };
} };

export const GATES: Record<string, Look> = { roll, slide, blast, laser, field, bars, glass: glassLook };

export function buildGate(s: Shop, def: GateDef, look: Look, note: string): Unit {
  const min: V3 = [Infinity, Infinity, Infinity], max: V3 = [-Infinity, -Infinity, -Infinity];
  for (const b of def.boxes) for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], b.min[i]); max[i] = Math.max(max[i], b.max[i]); }
  const r = Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2 + 0.6, at = v3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
  s.parts.focus(at.x, at.y, at.z, r);
  const f = frameOf(s, min, max), move = look.build(s, f, note), isOpen = () => (s.world.switched.get(def.id) ? 1 : 0);
  let k = isOpen();
  return { id: def.id, at, r, update(dt, t, near) { const to = isOpen(), was = k; k = toward(k, to, dt, look.seconds); move(k, dt, t, near, to > was); } };
}
