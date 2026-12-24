/**
 * Точки действий: кнопки, рубильники, терминалы, плиты, грузы и гнёзда. Доступная зовёт к себе — кольцо на полу, стрелка
 * над ней, дышащий свет; недоступная тусклая; сделанная спокойно горит зелёным.
 */
import * as THREE from 'three';
import type { Story } from '../../../shared/schema';
import type { UseSpot } from '../../../shared/story/types';
import { S } from '../../fx/styles';
import { Spring, clamp01, damp } from '../../gfx/kit';
import type { Builder } from '../../world/props/build';
import * as Form from '../../world/props/forms';
import { INK, arrow, art, danger, dot, fill, keycap, line, plate, tape, text } from './art';
import { ITEMS, fanBlades } from './items';
import type { Part } from './parts';
import { K } from './sheets';
import { drop, toward, v3, type Shop, type Unit } from './shop';
import { SIGN, hue } from './theme';

interface Now {
  /** Доступна, сделана, нажата или занята — плавно 0..1. */
  live: number; done: number; press: number;
  /** Ход удержания 0..1 и сколько людей держат. */
  k: number; by: number; ready: boolean; finished: boolean;
  /** Общая яркость огней с учётом пульса. */
  glow: number;
  /** Где точка сейчас: уроненный груз лежит не на своём месте. */
  p: THREE.Vector3; yaw: number;
}
type Move = (n: Now, dt: number, t: number, near: boolean) => void;
/** Что модель сообщает о себе: на какой высоте над точкой висит стрелка и какого размера кольцо на полу (0 — рисует своё). */
interface Built { move: Move; tip: number; ring: number }
/** root стоит в точке и повёрнут лицом в +Z; under — сколько до пола; больше WALL — точка висит на стене, а не стоит. */
type Look = (s: Shop, root: Part, u: UseSpot, under: number, note: string) => Built;
const WALL = 0.35;

const X90 = [Math.PI / 2, 0, 0] as const, Z90 = [0, 0, Math.PI / 2] as const, UP = [-Math.PI / 2, 0, 0] as const, BACK = [0, Math.PI, 0] as const, NO = [0, 0, 0] as const;
const box = (b: Builder, w: number, h: number, d: number, c: string, x: number, y: number, z: number, cut = 0.02) => b.box(w, h, d, c, x, y, z, { c: cut });
const GO = hue(SIGN.go);

/** Тумба с наклонной крышкой на высоте руки; на стене — плоский ящик. Возвращает узел рабочей поверхности: Y наружу из неё. */
function stand(s: Shop, root: Part, under: number, w: number, top: number, sign: readonly string[]): { face: Part; wall: boolean; y: number } {
  const { theme: T, parts } = s, wall = under > WALL, tilt = 0.5;
  if (wall) {
    parts.add((b) => { box(b, w + 0.14, w + 0.34, 0.12, T.frame, 0, 0, -0.12, 0.04); box(b, w + 0.02, w + 0.2, 0.1, T.main, 0, 0, -0.06, 0.03); for (const q of [-1, 1]) for (const e of [-1, 1]) b.cyl(0.025, 0.025, 0.03, T.steel, q * (w / 2 + 0.02), e * (w / 2 + 0.11), -0.05, { r: X90, seg: 6, f: 'metal' }); b.tube([[0, w / 2 + 0.16, -0.1], [0, w / 2 + 0.6, -0.12], [0.1, w / 2 + 1.0, -0.14]], 0.03, T.dark, { seg: 8, rad: 6 }); b.pic(w * 0.96, 0.1, plate(sign, T.dark, T.glow, { w: 320, h: 40, lit: true }), 0, -w / 2 - 0.03, -0.005); }, { up: root });
    return { face: parts.add(null, { up: root }).at(0, 0.03, -0.01).turn(Math.PI / 2, 0, 0), wall, y: 0 };
  }
  parts.add((b) => {
    box(b, w + 0.26, 0.1, 0.62, T.dark, 0, 0.05, 0, 0.03); b.add(Form.sideProfile([[-0.2, 0.08], [0.2, 0.08], [0.15, 0.3], [0.17, top - 0.16], [-0.15, top - 0.02], [-0.17, 0.3]], w * 0.66, 0.03), T.frame, 0, 0, 0); box(b, w * 0.4, top - 0.5, 0.03, T.dark, 0, top * 0.46, 0.165, 0.01);
    for (let y = 0.3; y < top - 0.35; y += 0.11) box(b, w * 0.3, 0.03, 0.02, T.accent, 0, y, 0.185, 0.006); for (const q of [-1, 1]) b.tube([[q * w * 0.36, 0.1, -0.12], [q * w * 0.42, 0.3, -0.24], [q * w * 0.38, top * 0.6, -0.22], [q * w * 0.3, top - 0.12, -0.12]], 0.03, T.dark, { seg: 12, rad: 6 });
    b.in(0, top, 0, [tilt, 0, 0], () => { box(b, w + 0.12, 0.13, w + 0.06, T.main, 0, -0.03, 0, 0.045); box(b, w - 0.02, 0.03, w - 0.1, T.dark, 0, 0.032, 0, 0.012); }); b.in(0, top - 0.12, w * 0.5 - 0.01, [tilt - 0.2, 0, 0], () => b.pic(w * 0.92, 0.1, plate(sign, T.dark, T.glow, { w: 320, h: 40, lit: true }), 0, -0.02, 0.04));
  }, { up: root, height: 1, base: 0.6 });
  return { face: parts.add(null, { up: root }).at(0, top, 0).turn(tilt, 0, 0), wall, y: top };
}

const button: Look = (s, root, _u, under, note) => {
  const { theme: T, parts, light } = s, { face, wall, y } = stand(s, root, under, 0.52, 0.86, [note || 'НЕ НАЖИМАТЬ']), top = 0.045;
  parts.add((b) => { b.add(Form.turn([[0.001, 0], [0.235, 0], [0.245, 0.03], [0.21, 0.07], [0.185, 0.07], [0.18, 0.02], [0.001, 0.02]], 26), SIGN.yellow, 0, top, 0, { f: 'gloss' }); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.box(0.05, 0.012, 0.03, INK, Math.cos(a) * 0.215, top + 0.064, Math.sin(a) * 0.215, { r: [0, -a, 0], c: 0 }); } }, { up: face });
  const cap = parts.add((b) => { b.cyl(0.168, 0.172, 0.12, '#c51f30', 0, 0.04, 0, { seg: 24, c: 0.02, f: 'gloss' }); b.add(Form.turn([[0.001, 0.155], [0.07, 0.15], [0.125, 0.13], [0.16, 0.095], [0.166, 0.07], [0.001, 0.07]].reverse() as [number, number][], 26), SIGN.danger, 0, 0, 0, { f: 'gloss' }); }, { up: face }).at(0, top, 0);
  const ring = parts.add((b) => { b.lamp(new THREE.TorusGeometry(0.195, 0.014, 6, 30), SIGN.danger, 3, 0, 0.075, 0, { r: X90 }); }, { up: face }).at(0, top, 0), ok = parts.add((b) => b.lamp(new THREE.TorusGeometry(0.195, 0.015, 6, 30), SIGN.go, 3, 0, 0.076, 0, { r: X90 }), { up: face }).at(0, top, 0);
  const jump = new Spring(0, 420, 18), p = v3(), red = hue(SIGN.danger);
  return { tip: wall ? 0.75 : y + 0.72, ring: 0.8, move(n, dt, t, near) {
    cap.p.y = top - jump.update(n.press * 0.062 + n.live * 0.006 * Math.sin(t * 5), dt); ring.show(!n.finished); ok.show(n.finished); ring.glow = n.glow; ok.glow = 0.9; if (!near) return;
    cap.point(0, 0.16, 0, p); light.glow(p.x, p.y, p.z, 0.9 + 0.15 * Math.sin(t * 5), n.finished ? GO : red, 1.5, n.finished ? 0.35 : 0.75 * n.live * (0.75 + 0.25 * Math.sin(t * 5)), 0.12);
  } };
};

const lever: Look = (s, root, _u, under, note) => {
  const { theme: T, parts, light } = s, wall = under > WALL, y = wall ? 0 : 1.02;
  // Рубильник из фильма про сумасшедшего учёного: щит, медные губки, перекидная скоба.
  parts.add((b) => {
    if (!wall) { box(b, 0.7, 0.1, 0.5, T.dark, 0, 0.05, 0, 0.03); for (const q of [-1, 1]) { b.cyl(0.045, 0.05, 1.4, T.steel, q * 0.24, 0.72, -0.1, { seg: 10, f: 'metal' }); b.cyl(0.08, 0.09, 0.08, T.accent, q * 0.24, 0.13, -0.1, { seg: 10 }); } }
    b.in(0, y, wall ? -0.06 : -0.02, NO, () => {
      box(b, 0.72, 0.92, 0.12, T.frame, 0, 0, -0.02, 0.05); box(b, 0.56, 0.74, 0.05, '#e8dccb', 0, 0, 0.05, 0.02); for (const q of [-1, 1]) for (const e of [-1, 1]) b.cyl(0.026, 0.026, 0.03, T.steel, q * 0.31, e * 0.41, 0.045, { r: X90, seg: 6, f: 'metal' });
      for (const q of [-1, 1]) { for (const e of [1, -1]) { box(b, 0.03, 0.14, 0.12, '#d98a3a', q * 0.13 - 0.028, e * 0.22, 0.12, 0.006); box(b, 0.03, 0.14, 0.12, '#d98a3a', q * 0.13 + 0.028, e * 0.22, 0.12, 0.006); box(b, 0.13, 0.17, 0.03, '#b9702a', q * 0.13, e * 0.22, 0.078, 0.006); } b.cyl(0.035, 0.035, 0.09, T.steel, q * 0.13, 0, 0.12, { r: Z90, seg: 10, f: 'metal' }); b.tube([[q * 0.13, -0.3, 0.07], [q * 0.15, -0.5, 0.05], [q * 0.22, -0.72, wall ? -0.05 : -0.08]], 0.022, INK, { seg: 8, rad: 6 }); }
      b.pic(0.2, 0.08, plate(['ВКЛ'], SIGN.go, INK, { w: 160, h: 64 }), 0, -0.35, 0.0765); b.pic(0.2, 0.08, plate(['ВЫКЛ'], SIGN.danger, '#ffffff', { w: 160, h: 64 }), 0, 0.35, 0.0765); b.pic(0.17, 0.17, danger('bolt'), -0.19, 0.0, 0.0766); b.pic(0.5, 0.08, plate([note || 'ДЕРЖАТЬ, НЕ ОТПУСКАТЬ'], T.dark, T.glow, { w: 420, h: 60, lit: true }), 0, 0.505, 0.03);
    });
  }, { up: root, height: 1, base: 0.6 });
  const arm = parts.add((b) => { for (const q of [-1, 1]) box(b, 0.026, 0.34, 0.05, '#e39a48', q * 0.13, 0.15, 0, 0.006); box(b, 0.32, 0.05, 0.05, INK, 0, 0.32, 0, 0.015); b.cyl(0.03, 0.03, 0.2, INK, 0, 0.42, 0, { seg: 10 }); b.add(Form.puff(0.15, 0.15, 0.15, 2.2, 3), SIGN.danger, 0, 0.55, 0, { f: 'gloss' }); }, { up: root }).at(0, y, wall ? 0.06 : 0.1);
  const lamps = [SIGN.warn, SIGN.go].map((c) => parts.add((b) => { b.lamp(Form.puff(0.11, 0.11, 0.09, 2.4, 2), c, 3, 0.2, 0.0, 0.08); }, { up: root }).at(0, y, wall ? -0.06 : -0.02)), jump = new Spring(0, 170, 13), c = hue(T.glow), p = v3(), q2 = v3();
  let was = false;
  return { tip: wall ? 1.0 : y + 1.0, ring: 0.8, move(n, dt, t, near) {
    const on = n.press; arm.r.x = 0.42 + jump.update(on, dt) * 2.35; lamps[0].show(!n.finished); lamps[1].show(n.finished); lamps[0].glow = n.glow; lamps[1].glow = 1; if (!near) return;
    arm.point(0, 0.55, 0, p); light.glow(p.x, p.y, p.z, 0.6, n.finished ? GO : c, 1.5, (n.finished ? 0.4 : 0.7 * n.live) * (0.75 + 0.25 * Math.sin(t * 5)), 0.12);
    const hot = on > 0.5; if (hot !== was) { was = hot; root.point(0, y - 0.2, 0.18, p); s.motes.burst(S.sparkCyan, 16, p.x, p.y, p.z, 0, 1.6, 0, 0.1, 2.2); }
    if (hot && Math.sin(t * 9) > 0.6) { root.point(-0.13, y - 0.22, 0.16, p); root.point(0.13, y - 0.22, 0.16, q2); light.ribbon(K.bolt, p, q2, 0.3, hue('#7fdcff'), 2, 0.9, 1, 0, 0, 0, 0.05); }
  } };
};

const terminal: Look = (s, root, _u, under, note) => {
  const { theme: T, parts, light } = s, wall = under > WALL, y = wall ? 0.05 : 1.12, tilt = wall ? 0 : -0.24, W = 0.86, H = 0.56;
  parts.add((b) => {
    if (!wall) {
      box(b, 0.86, 0.1, 0.62, T.dark, 0, 0.05, 0, 0.03); b.add(Form.sideProfile([[-0.22, 0.08], [0.2, 0.08], [0.13, 0.3], [0.05, 0.86], [-0.12, 0.9], [-0.2, 0.3]], 0.42, 0.03), T.frame, 0, 0, 0); for (const q of [-1, 1]) b.lamp(Form.box(0.018, 0.42, 0.03, 0), T.glow, 1.7, q * 0.222, 0.5, 0.0);
      b.in(0, 0.83, 0.2, [0.3, 0, 0], () => { box(b, 0.8, 0.055, 0.3, T.main, 0, 0, 0, 0.025); for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) if (r < 3 || i < 3 || i > 8) box(b, 0.05, 0.03, 0.05, (r * 5 + i) % 11 === 3 ? T.accent : '#f1f4ff', (i - 5.5) * 0.06, 0.035, (r - 1.5) * 0.062, 0.008); box(b, 0.34, 0.03, 0.05, '#f1f4ff', 0, 0.035, 0.093, 0.008); });
      b.tube([[0.3, 0.1, -0.2], [0.36, 0.4, -0.3], [0.2, 0.9, -0.26], [0.1, y, -0.12]], 0.03, T.dark, { seg: 14, rad: 6 });
    }
    b.in(0, y + (wall ? 0 : 0.16), 0, [tilt, 0, 0], () => {
      box(b, W + 0.16, H + 0.18, 0.14, T.main, 0, 0, -0.08, 0.05); box(b, W + 0.05, H + 0.07, 0.03, INK, 0, 0, -0.004, 0.012); box(b, W * 0.6, H * 0.7, 0.12, T.frame, 0, 0, -0.18, 0.04); b.pic(0.5, 0.05, plate([note || 'ГигаЧё ОС · не беспокоить'], T.main, T.dark, { w: 420, h: 42 }), 0, -H / 2 - 0.058, -0.0085);
      for (const q of [-1, 1]) { b.cyl(0.02, 0.026, 0.3, T.steel, q * 0.3, H / 2 + 0.2, -0.1, { r: [0, 0, q * -0.3], seg: 8, f: 'metal' }); b.add(Form.puff(0.07, 0.07, 0.07, 2.2, 2), T.accent, q * 0.345, H / 2 + 0.35, -0.1); }
    });
  }, { up: root, height: 1.4, base: 0.65 });
  const ring = parts.add((b) => { for (const [x, yy, w, h] of [[0, H / 2 + 0.06, W + 0.08, 0.02], [0, -H / 2 - 0.028, W + 0.08, 0.02], [W / 2 + 0.04, 0.016, 0.02, H + 0.09], [-W / 2 - 0.04, 0.016, 0.02, H + 0.09]] as const) b.lamp(Form.box(w, h, 0.014, 0), T.glow, 2.4, x, yy, -0.006); }, { up: root }).at(0, y + (wall ? 0 : 0.16), 0).turn(tilt, 0, 0);
  const c = hue(T.glow), o = v3(), x = v3(), yy = v3(), z = v3();
  return { tip: wall ? 0.85 : y + 0.95, ring: 0.85, move(n, _dt, t, near) {
    ring.glow = n.finished ? 0.8 : n.glow + (n.by ? 0.5 + 0.5 * Math.sin(t * 16) : 0); ring.world.extractBasis(x, yy, z); ring.point(0, 0, 0.0135, o); const col = n.finished ? GO : c, st = n.finished ? 2 : n.ready ? 1 : 0;
    light.plane(K.code, o, x.setLength(W), yy.setLength(H), col, st ? 1.15 : 0.28, 1, n.k, st, 0, 0, 0.004); if (near && st) light.glow(o.x + z.x * 0.25, o.y, o.z + z.z * 0.25, 1.9, col, 1, 0.28 + (n.by ? 0.15 : 0), 0);
    if (near && n.by) { s.motes.spray(S.bytes, 7 * n.by, dt60, o.x, o.y + 0.2, o.z, z.x * 0.8, 1, z.z * 0.8, 0.25, 0.5, 0.8); }
  } };
};
const dt60 = 1 / 60;

const plateLook: Look = (s, root, u, _under, note) => {
  const { theme: T, parts, light } = s, r = u.reach ?? 0.9, w = r * 2, foot = art('step', 256, 256, (g, W, H) => { fill(g, '#1c2147', 0, 0, W, H); g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.setLineDash([26, 18]); g.strokeRect(20, 20, W - 40, H - 40); g.setLineDash([]); g.fillStyle = '#ffffff'; for (const q of [-1, 1]) { g.save(); g.translate(128 + q * 34, 118 + q * 12); g.rotate(q * 0.12); g.beginPath(); g.ellipse(0, -20, 22, 34, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 40, 16, 19, 0, 0, 7); g.fill(); g.restore(); } });
  parts.add((b) => { for (const [x, z, yaw] of [[0, r, 0], [0, -r, Math.PI], [r, 0, Math.PI / 2], [-r, 0, -Math.PI / 2]] as const) b.in(x, 0, z, [0, yaw, 0], () => { b.box(w + 0.2, 0.07, 0.16, T.frame, 0, 0.03, 0.06, { c: 0.025 }); tape(b, w - 0.1, 0.06, 0, 0.0665, 0.07, UP); }); for (const q of [-1, 1]) for (const e of [-1, 1]) { b.cyl(0.14, 0.16, 0.1, T.dark, q * (r + 0.05), 0.05, e * (r + 0.05), { seg: 14, c: 0.02 }); } box(b, w, 0.02, w, INK, 0, 0.008, 0, 0); }, { up: root });
  const slab = parts.add((b) => { b.plate(w - 0.06, 0.06, w - 0.06, 0.1, T.main, 0, 0, 0, { c: 0.02 }); b.pic(w * 0.72, w * 0.72, foot, 0, 0.0315, 0, { r: UP }); if (note) b.pic(w * 0.7, w * 0.12, plate([note], T.main, T.dark, { w: 384, h: 64 }), 0, 0.0316, w * 0.425, { r: UP }); }, { up: root });
  const lamps = [T.glow, SIGN.go].map((c) => parts.add((b) => { for (const q of [-1, 1]) for (const e of [-1, 1]) b.lamp(Form.puff(0.13, 0.08, 0.13, 2.4, 2), c, 3, q * (r + 0.05), 0.12, e * (r + 0.05)); for (const [x, z, yaw] of [[0, r, 0], [0, -r, Math.PI], [r, 0, Math.PI / 2], [-r, 0, -Math.PI / 2]] as const) b.lamp(Form.box(w - 0.24, 0.02, 0.022, 0), c, 2.4, x + Math.sin(yaw) * 0.142, 0.045, z + Math.cos(yaw) * 0.142, { r: [0, yaw, 0] }); }, { up: root })), jump = new Spring(0, 300, 20), c = hue(T.glow), a = v3(), z = v3();
  return { tip: 1.5, ring: 0, move(n, dt, t, near) {
    slab.p.y = 0.075 - jump.update(n.press, dt) * 0.055; lamps[0].show(!n.finished); lamps[1].show(n.finished); lamps[0].glow = n.glow; lamps[1].glow = 1; const col = n.finished ? GO : c, on = Math.max(n.live, n.done); if (!near || on < 0.02) return;
    light.floor(K.glow, n.p.x, n.p.y + 0.12, n.p.z, w * 1.5, w * 1.5, n.yaw, col, 1.1, 0.4 * on * (0.75 + 0.25 * Math.sin(t * 4))); light.floor(K.spot, n.p.x, n.p.y + 0.13, n.p.z, w * 1.36, w * 1.36, n.yaw, col, 1.3, 0.8 * on, n.finished ? 0 : 1, n.finished ? n.k : 0, 0);
    // Лёгкий занавес света по краям: видно через весь зал.
    for (let i = 0; i < 4; i++) { const q = n.yaw + (i * Math.PI) / 2, h = n.finished ? 1.3 : 0.75 + 0.15 * Math.sin(t * 3); a.set(n.p.x + Math.sin(q) * r, n.p.y + 0.08 + h / 2, n.p.z + Math.cos(q) * r); z.set(Math.cos(q) * w, 0, -Math.sin(q) * w); light.plane(K.column, a, z, v3y.set(0, h, 0), col, 1, 0.42 * on, 4, 1, 0.35, 1); }
  } };
};
const v3y = v3();

const valve: Look = (s, root, _u, under, note) => {
  const { theme: T, parts, light } = s, wall = under > WALL, y = wall ? 0 : 1.0;
  parts.add((b) => {
    if (!wall) { box(b, 0.62, 0.1, 0.5, T.dark, 0, 0.05, 0, 0.03); b.cyl(0.12, 0.12, y - 0.08, T.steel, 0, (y - 0.08) / 2 + 0.08, -0.08, { seg: 16, c: 0.01, f: 'metal' }); for (const h of [0.2, y - 0.24]) { b.cyl(0.19, 0.19, 0.07, T.accent, 0, h, -0.08, { seg: 16, c: 0.015 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; b.cyl(0.022, 0.022, 0.1, INK, Math.cos(a) * 0.155, h, -0.08 + Math.sin(a) * 0.155, { seg: 6 }); } } }
    b.in(0, y, -0.08, NO, () => { b.add(Form.puff(0.42, 0.42, 0.36, 3, 4), T.frame, 0, 0, 0); for (const q of [-1, 1]) { b.cyl(0.11, 0.11, 0.36, T.steel, q * 0.36, 0, 0, { r: Z90, seg: 14, c: 0.01, f: 'metal' }); b.cyl(0.18, 0.18, 0.07, T.accent, q * 0.5, 0, 0, { r: Z90, seg: 16, c: 0.015 }); if (wall) b.tube([[q * 0.5, 0, 0], [q * 0.72, 0, 0], [q * 0.78, -0.08, 0], [q * 0.78, -0.5, 0]], 0.1, T.steel, { seg: 12, rad: 10, f: 'metal' }); }
      b.cyl(0.05, 0.05, 0.34, T.steel, 0, 0, 0.24, { r: X90, seg: 10, f: 'metal' }); b.cyl(0.035, 0.035, 0.3, T.steel, 0, 0.32, -0.02, { seg: 8, f: 'metal' }); b.cyl(0.19, 0.19, 0.09, T.dark, 0, 0.6, 0, { r: X90, seg: 22, c: 0.02 }); b.pic(0.3, 0.3, art('gauge', 192, 192, (g) => { fill(g, '#323c78', 0, 0, 192, 192); dot(g, 96, 96, 92, '#f6f7ff'); for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.8 + 0.14 * i); line(g, [[96 + Math.cos(a) * 66, 96 + Math.sin(a) * 66], [96 + Math.cos(a) * 84, 96 + Math.sin(a) * 84]], i > 7 ? '#ff3040' : INK, 7); } text(g, 'НЕРВЫ', 96, 142, { size: 26, color: INK, max: 90 }); }), 0, 0.6, 0.0465);
      b.pic(0.44, 0.085, plate([note || 'КРУТИ, НЕ ЛОМАЙ'], T.dark, T.glow, { w: 384, h: 64, lit: true }), 0, -0.3, 0.14); });
  }, { up: root, height: 1, base: 0.65 });
  const wheel = parts.add((b) => { b.add(new THREE.TorusGeometry(0.29, 0.04, 9, 28), SIGN.danger, 0, 0, 0, { f: 'gloss' }); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; b.box(0.045, 0.27, 0.035, SIGN.danger, Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0, { r: [0, 0, a - Math.PI / 2], c: 0.01, f: 'gloss' }); b.add(Form.puff(0.1, 0.1, 0.09, 2.4, 2), '#f6f7ff', Math.cos(a) * 0.29, Math.sin(a) * 0.29, 0); } b.cyl(0.075, 0.075, 0.08, T.steel, 0, 0, 0, { r: X90, seg: 6, f: 'metal' }); }, { up: root }).at(0, y, 0.32);
  const needle = parts.add((b) => { b.box(0.014, 0.12, 0.008, SIGN.danger, 0, 0.045, 0, { c: 0 }); b.cyl(0.02, 0.02, 0.014, INK, 0, 0, 0, { r: X90, seg: 10, c: 0 }); }, { up: root }).at(0, y + 0.6, -0.02), ring = parts.add((b) => b.lamp(new THREE.TorusGeometry(0.2, 0.013, 6, 28), T.glow, 2.6, 0, 0.6, -0.034), { up: root }).at(0, y, 0), c = hue(T.glow), p = v3(), q = v3();
  let turn = 0;
  return { tip: y + 1.2, ring: 0.8, move(n, dt, t, near) {
    turn = damp(turn, n.k * 14 + (n.live - n.done) * 0.12 * Math.sin(t * 2.6), 12, dt); wheel.r.z = -turn; needle.r.z = 1.9 - 3.6 * clamp01(n.k) + Math.sin(t * 22) * 0.04 * n.live; ring.glow = n.finished ? 0.9 : n.glow; if (!near) return;
    wheel.point(0, 0, 0.05, p); light.glow(p.x, p.y, p.z, 1.15, n.finished ? GO : c, 1.3, (n.finished ? 0.35 : 0.55 * n.live) * (0.75 + 0.25 * Math.sin(t * 5)), 0.1);
    if (n.by || n.live > 0.5) { root.point(0.6, y + 0.04, -0.02, q); s.motes.spray(S.steam, n.by ? 26 : 5, dt, q.x, q.y, q.z, Math.cos(n.yaw) * 1.4, 0.8, -Math.sin(n.yaw) * 1.4, 0.03, 0.35, n.by ? 1.8 : 1.1); }
  } };
};

const item = (name: keyof typeof ITEMS): Look => (s, root, _u, under) => {
  const { theme: T, parts, light } = s, it = ITEMS[name], floor = under > 0.1 && under < 1.2 ? under : 0, body = parts.add((b) => it.make(b, T), { up: root }), lit = parts.add((b) => it.lit(b, T), { up: body }), fans = (it.fans ?? []).map((f) => parts.add((b) => fanBlades(b, f[3]), { up: body }).at(f[0], f[1], f[2])), c = hue(T.glow);
  // Подставка остаётся на месте, когда груз унесли.
  const dock = parts.add((b) => { b.cyl(it.r + 0.1, it.r + 0.16, 0.07, T.frame, 0, -floor + 0.035, 0, { seg: 24, c: 0.025 }); b.add(new THREE.TorusGeometry(it.r + 0.06, 0.018, 6, 28), T.accent, 0, -floor + 0.075, 0, { r: X90 }); }), home = v3(_u.x, _u.y, _u.z); dock.p.copy(home); dock.r.y = root.r.y;
  return { tip: it.h + 0.62, ring: 0.72, move(n, dt, t, near) {
    const gone = n.finished ? 0 : 1; body.show(gone > 0); if (!gone) return; const up = n.live * (0.16 + 0.05 * Math.sin(t * 2.4)); body.p.y = 0.075 + up; body.r.y = n.live * t * 0.9; lit.glow = 0.05 + n.glow; for (const f of fans) f.r.z -= dt * (1 + n.live * 16);
    if (!near) return; light.glow(n.p.x, n.p.y + it.h * 0.5 + up, n.p.z, it.h * 2.3, c, 1, 0.42 * n.live * (0.8 + 0.2 * Math.sin(t * 4)), -0.3); if (n.live > 0.3) s.motes.spray(S.twinkle, 4, dt, n.p.x, n.p.y + it.h * 0.6, n.p.z, 0, 0.5, 0, it.r * 1.3, 0.2, 0.9);
  } };
};

const socket: Look = (s, root, _u, under, note) => {
  const { theme: T, parts, light, level } = s, name = note || (level.uses.find((x) => x.kind === 'item')?.look.split(':')[0] ?? 'battery'), it = ITEMS[name], wall = under > WALL;
  if (!it) throw new Error(`SOCKET_ITEM_UNKNOWN: гнездо «${_u.id}» ждёт груз «${name}», а есть только: ${Object.keys(ITEMS).join(', ')}`);
  const y = wall ? -0.3 : 0.5, w = it.r * 2 + 0.3;
  parts.add((b) => {
    if (!wall) { box(b, w + 0.3, 0.12, 0.8, T.dark, 0, 0.06, 0, 0.04); box(b, w + 0.08, y - 0.1, 0.62, T.frame, 0, y / 2 + 0.03, 0, 0.05); tape(b, w - 0.04, 0.08, 0, 0.2, 0.3115, NO); b.pic(Math.min(0.5, w * 0.8), 0.13, plate([name === 'gpu' ? 'СЮДА ВИДЕОКАРТУ' : 'СЮДА БАТАРЕЮ'], T.dark, T.glow, { w: 384, h: 84, lit: true }), 0, 0.36, 0.3118); } else box(b, w + 0.1, 0.12, 0.5, T.frame, 0, y - 0.06, 0.12, 0.03);
    // Колодец с губками и спинка с кабелями.
    b.plate(w + 0.02, 0.08, 0.6, 0.12, T.main, 0, y + 0.02, wall ? 0.12 : 0, { c: 0.025 }); b.cyl(it.r + 0.05, it.r + 0.05, 0.02, INK, 0, y + 0.062, wall ? 0.12 : 0, { seg: 22, c: 0 }); box(b, w + 0.02, it.h + 0.34, 0.12, T.frame, 0, y + it.h / 2 + 0.16, wall ? -0.12 : -0.26, 0.04); box(b, w - 0.16, it.h + 0.12, 0.04, T.dark, 0, y + it.h / 2 + 0.14, (wall ? -0.12 : -0.26) + 0.06, 0.015);
    for (const q of [-1, 1]) { box(b, 0.07, 0.2, 0.2, T.steel, q * (it.r + 0.08), y + 0.14, wall ? 0.12 : 0, 0.02); b.tube([[q * w * 0.36, y + it.h + 0.2, -0.28], [q * w * 0.5, y + it.h + 0.42, -0.34], [q * w * 0.62, y + it.h * 0.5, -0.42], [q * w * 0.5, 0.12, -0.36]], 0.034, q > 0 ? T.accent : T.dark, { seg: 14, rad: 7 }); }
  }, { up: root, height: 1, base: 0.65 });
  const zz = wall ? 0.12 : 0, rim = [T.glow, SIGN.go].map((c) => parts.add((b) => { b.lamp(new THREE.TorusGeometry(it.r + 0.07, 0.018, 6, 30), c, 2.8, 0, y + 0.068, zz, { r: X90 }); for (let i = 0; i < 4; i++) b.lamp(Form.box(w - 0.3, 0.028, 0.014, 0), c, 2.2, 0, y + 0.22 + (i * (it.h - 0.1)) / 4, (wall ? -0.12 : -0.26) + 0.087); }, { up: root }));
  const body = parts.add((b) => it.make(b, T), { up: root }).at(0, y + 0.07, zz), lit = parts.add((b) => it.lit(b, T), { up: body }), fans = (it.fans ?? []).map((f) => parts.add((b) => fanBlades(b, f[3]), { up: body }).at(f[0], f[1], f[2])), c = hue(T.glow), p = v3(), a = v3(), z = v3(), ar = arrow(), fall = new Spring(1, 190, 13);
  return { tip: 0, ring: 0.85, move(n, dt, t, near) {
    body.show(n.finished); if (n.finished) body.p.y = y + 0.07 + Math.max(0, fall.update(0, dt)) * 0.6; else { fall.x = 1; fall.v = 0; } lit.glow = 1; for (const f of fans) f.r.z -= dt * 20; rim[0].show(!n.finished); rim[1].show(n.finished); rim[0].glow = n.glow; rim[1].glow = 0.8 + 0.2 * Math.sin(t * 6); if (!near) return;
    root.point(0, y + 0.08, zz, p); if (n.live > 0.02 && !n.finished) { for (let i = 0; i < 2; i++) { const f = (t * 0.7 + i * 0.5) % 1; light.face(K.picture, p.x, p.y + 0.95 - f * 0.62, p.z, 0.34, -0.34, c, 1.5, n.live * Math.sin(f * Math.PI), ar.u0, ar.v0, ar.u1 - ar.u0, ar.v1 - ar.v0); } a.set(p.x, p.y, p.z); z.set(p.x, p.y + it.h + 0.5, p.z); light.ribbon(K.column, a, z, it.r * 2.2, c, 1, 0.5 * n.live, 5, 1.2, 0.35); }
    if (n.finished) { light.glow(p.x, p.y + it.h * 0.5, p.z, 1.7, GO, 1, 0.35, -0.2); if (Math.random() < dt * 3) s.motes.burst(S.sparkCyan, 5, p.x, p.y + 0.1, p.z, 0, 1.6, 0, it.r * 0.7, 1.4); }
  } };
};

const key: Look = (s, root, u, under, note) => {
  const { theme: T, parts, light } = s, r = u.reach ?? 0.9, w = r * 2, tall = under > 0.12, H = tall ? under : Math.min(0.5, 0.1 + r * 0.05), top = tall ? 0 : H, travel = tall ? Math.min(0.22, H * 0.3) : H * 0.55, label = note || 'E';
  // Клавиша-исполин: юбка с покатыми боками, подпись и свет из-под неё.
  parts.add((b) => { b.plate(w * 1.16, 0.06, w * 1.16, w * 0.09, T.dark, 0, -under + 0.03, 0, { c: 0.02, seg: 5 }); for (const q of [-1, 1]) for (const e of [-1, 1]) b.cyl(w * 0.03, w * 0.03, 0.05, T.steel, q * w * 0.52, -under + 0.07, e * w * 0.52, { seg: 8, f: 'metal' }); }, { up: root });
  const under2 = [T.glow, SIGN.go].map((c) => parts.add((b) => { for (const [x, z, yaw] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]] as const) b.lamp(Form.box(w * 0.9, 0.05, 0.05, 0), c, 3, x * w * 0.525, -under + 0.085, z * w * 0.525, { r: [0, yaw, 0] }); }, { up: root }));
  const cap = parts.add((b) => { b.add(skirt(w * 1.0, w * 0.86, H * 0.94, w * 0.1), '#d9d3c6', 0, -H * 0.47, 0); b.plate(w * 0.87, 0.04, w * 0.87, w * 0.1, '#fff8ea', 0, -0.014, 0, { c: 0.02, seg: 6 }); b.pic(w * 0.78, w * 0.78, keycap(label, '#fff8ea', INK), 0, 0.0065, 0, { r: UP }); }, { up: root }).at(0, top, 0);
  const jump = new Spring(0, 260, 20), c = hue(T.glow);
  return { tip: top + Math.max(1.5, w * 0.35 + 1), ring: 0, move(n, dt, t, near) {
    cap.p.y = top - Math.min(travel, Math.max(-0.02, jump.update(n.press, dt) * travel)); under2[0].show(!n.finished); under2[1].show(n.finished); under2[0].glow = n.glow; under2[1].glow = 1; const on = Math.max(n.live, n.done); if (!near || on < 0.02) return; const col = n.finished ? GO : c, y = n.p.y - under + 0.05, pulse = 0.75 + 0.25 * Math.sin(t * 4);
    light.floor(K.glow, n.p.x, y, n.p.z, w * 2.1, w * 2.1, n.yaw, col, 1.2, 0.6 * on * pulse); for (let i = 0; i < 4; i++) { const q = n.yaw + (i * Math.PI) / 2, h = (n.finished ? 1.5 : 0.8) * Math.max(1, w * 0.35); v3a.set(n.p.x + Math.sin(q) * w * 0.56, y + h / 2, n.p.z + Math.cos(q) * w * 0.56); v3b.set(Math.cos(q) * w * 1.12, 0, -Math.sin(q) * w * 1.12); light.plane(K.column, v3a, v3b, v3y.set(0, h, 0), col, 1, 0.4 * on * pulse, 3, 1, 0.35, 1); }
  } };
};
const v3a = v3(), v3b = v3();
/** Усечённая пирамида со скруглёнными рёбрами: низ w0, верх w1. */
function skirt(w0: number, w1: number, h: number, r: number): THREE.BufferGeometry { const g = Form.plate(w0, h, w0, r, 6, Math.min(0.03, h * 0.2)).clone(), P = g.getAttribute('position'); for (let i = 0; i < P.count; i++) { const k = (P.getY(i) + h / 2) / h, s = 1 + (w1 / w0 - 1) * k; P.setX(i, P.getX(i) * s); P.setZ(i, P.getZ(i) * s); } return g; }

export const USES: Record<string, Look> = { button, lever, terminal, plate: plateLook, valve, battery: item('battery'), gpu: item('gpu'), socket, key };

export function buildUse(s: Shop, u: UseSpot, look: Look, note: string, story: () => Story | null): Unit {
  const yaw = (u.rot ?? 0) * (Math.PI / 2), at = v3(u.x, u.y, u.z), r = Math.max(1.8, (u.reach ?? 1) * 1.6); s.parts.focus(u.x, u.y, u.z, r + 1);
  const under = Math.min(6, drop(s.world, u.x, u.y + 0.1, u.z, 6) - 0.1), root = s.parts.add(null).at(u.x, u.y, u.z).turn(0, yaw, 0), { move, tip, ring } = look(s, root, u, Math.max(0, under), note), c = hue(s.theme.glow), ar = arrow(), mark = `use:${u.id}`, held = u.kind === 'lever' || u.kind === 'plate';
  const n: Now = { live: 0, done: 0, press: 0, k: 0, by: 0, ready: false, finished: false, glow: 0, p: at, yaw };
  let fresh = true, was = false;
  return { id: u.id, at, r, update(dt, t, near) {
    const st = story()?.uses.get(u.id), live = !!st?.live, done = !!st?.done, spot = u.kind === 'item' ? story()?.marks.get(mark) : undefined;
    // Уроненный груз лежит там, где стоит его метка: другого адреса у него нет.
    if (spot) { at.set(spot.x, spot.y, spot.z); root.p.copy(at); } else if (u.kind === 'item' && live) { at.set(u.x, u.y, u.z); root.p.copy(at); }
    const k = (st?.k ?? 0) / 100, press = u.kind === 'button' ? done : held ? done : (st?.by ?? 0) > 0; n.ready = live; n.finished = done; n.by = st?.by ?? 0;
    if (fresh) { fresh = false; was = done; n.live = live ? 1 : 0; n.done = done ? 1 : 0; n.press = press ? 1 : 0; n.k = k; }
    n.live = toward(n.live, live ? 1 : 0, dt, 0.35); n.done = toward(n.done, done ? 1 : 0, dt, 0.3); n.press = toward(n.press, press ? 1 : 0, dt, 0.08); n.k = done && !held ? 1 : damp(n.k, k, 14, dt);
    n.glow = done ? 0.8 : 0.05 + n.live * (0.75 + 0.35 * Math.sin(t * 5)); move(n, dt, t, near);
    if (done && !was && near) { const p = u.kind === 'item' ? S.star : S.check; s.motes.burst(p, 5, at.x, at.y + Math.min(1.2, tip * 0.7 + 0.2), at.z, 0, 2, 0, 0.15, 1.6, 0.8); s.motes.dye(s.motes.flat(S.shockFlat, at.x, at.y + 0.1, at.z, 0, 1, 0, 2.8), GO, 1.3); } was = done;
    if (!near || (n.live < 0.02 && n.done < 0.02) || (u.kind === 'item' && done)) return;
    const low = at.y - (under > WALL && under < 5 && u.kind !== 'item' ? under : 0), out = under > WALL ? 0.7 : 0, fx = at.x + Math.sin(yaw) * out, fz = at.z + Math.cos(yaw) * out, col = done ? GO : c;
    if (ring > 0) { const w = ring * 2 * (done ? 0.9 : 1); s.light.floor(K.spot, fx, low + 0.035, fz, w, w, yaw, col, 1.35, (done ? 0.45 : 0.95 * n.live), done ? 0 : 1, done ? 0 : n.k, done ? 1 : 0); }
    if (tip > 0 && !done && n.live > 0.02) { const y = at.y + tip + 0.07 * Math.sin(t * 4), w = 0.34; s.light.face(K.picture, at.x, y, at.z, w, -w, col, 1.6, 0.95 * n.live * (n.by ? 0.4 : 1), ar.u0, ar.v0, ar.u1 - ar.u0, ar.v1 - ar.v0, 0.1); s.light.glow(at.x, y, at.z, 0.9, col, 1, 0.3 * n.live, 0); }
  } };
}
