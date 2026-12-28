/** Обитатели холодного зала: азотные бочки, кондиционеры, замороженные проекты и пингвин с правами root. */
import type { PropSpec } from '../../../../world/props/spec';
import * as F from '../../../../world/props/forms';
import { smoke } from '../../../../world/props/factoryFx';
import { blades } from '../../../../world/props/factoryPlant';
import { piece } from '../../../../world/props/factoryKit';
import { glass, seeded, type Builder } from '../../../../world/props/build';
import { tickShared } from '../../../../world/props/paint';
import { screenArt, tagArt } from '../art';
import { BACK, C, LEFT, RIGHT, X90, raw, ring, tag } from './kit';

/** Сосульки вдоль края. */
export function icicles(b: Builder, n: number, x0: number, x1: number, y: number, z: number, long: number, seed: number): void { const r = seeded(seed); for (let i = 0; i < n; i++) { const h = long * (0.35 + r() * 0.65), w = 0.022 + r() * 0.03; b.as('loose', () => b.cyl(w, 0.003, h, C.ice, x0 + ((x1 - x0) * (i + 0.5)) / n, y - h / 2, z + (r() - 0.5) * 0.04, { seg: 5, c: 0, f: 'gloss' }), { at: i % 2 ? 1 : 2 }); } }

/** Дьюар с окном: внутри то, что решили сохранить. */
const cryo: PropSpec = { variants: 3, base: 0.7, make(b, v) {
  const paint = ['#3a7fd8', '#2fa7b8', '#8a5cd8'][v]!;
  for (let i = 0; i < 4; i++) { const a = 0.785 + i * 1.571; b.box(0.16, 0.24, 0.16, C.ink, Math.cos(a) * 0.42, 0.12, Math.sin(a) * 0.42, { c: 0.03 }); }
  b.add(F.turn([[0, 0.18], [0.36, 0.2], [0.53, 0.32], [0.56, 0.5], [0.56, 1.72], [0.5, 1.95], [0.3, 2.1], [0, 2.14]], 22), C.white, 0, 0, 0, { f: 'gloss' }); for (const y of [0.52, 1.72]) b.cyl(0.575, 0.575, 0.1, paint, 0, y, 0, { seg: 22 });
  b.cyl(0.2, 0.24, 0.1, paint, 0, 2.16, 0, { seg: 14 }); b.as('loose', () => { b.cyl(0.06, 0.06, 0.16, C.steel, 0, 2.27, 0, { seg: 9, f: 'metal' }); b.add(ring(0.11, 0.02, 14, 5), C.red, 0, 2.34, 0, { r: X90 }); });
  // Окно: рамка, подсвеченный лёд и содержимое.
  // Всё окно — одна дверца: отлетает вместе с тем, что хранили.
  b.as('door', () => { b.box(0.62, 0.86, 0.12, C.ink, 0, 1.12, 0.512, { c: 0.04 }); b.lamp(F.box(0.5, 0.74, 0.02, 0), '#58b8e8', 0.9, 0, 1.12, 0.566);
  if (v === 0) for (let i = 0; i < 11; i++) { const x = -0.16 + (i % 3) * 0.155 + (i % 2) * 0.03, y = 0.84 + Math.floor(i / 3) * 0.165; b.puff(0.13, 0.1, 0.05, C.cream, x, y, 0.585, { p: 2.3, seg: 2, r: [0, 0, i * 1.1] }); b.add(ring(0.055, 0.012, 10, 4), '#e8d6a8', x, y, 0.59, { s: [1.15, 0.85, 1], r: [0, 0, i * 1.1] }); }
  else if (v === 1) { b.puff(0.2, 0.22, 0.07, '#ffd3b0', 0, 1.24, 0.585, { p: 2.4, seg: 3 }); for (const s of [-1, 1]) { b.puff(0.045, 0.05, 0.02, C.white, s * 0.045, 1.26, 0.622, { p: 2.2, seg: 1 }); b.puff(0.02, 0.022, 0.012, C.ink, s * 0.045, 1.258, 0.633, { p: 2.2, seg: 1 }); b.puff(0.06, 0.11, 0.05, '#ffd3b0', s * 0.17, 1.02, 0.6, { p: 2.4, seg: 2, r: [0, 0, -s * 0.3] }); } b.puff(0.21, 0.09, 0.08, '#6a3c1c', 0, 1.345, 0.58, { p: 2.4, seg: 2 }); b.puff(0.05, 0.07, 0.02, '#7a2a2a', 0, 1.175, 0.622, { p: 2.2, seg: 2 }); b.puff(0.3, 0.3, 0.06, '#4a7fd8', 0, 0.92, 0.575, { p: 3, seg: 2 }); }
  else for (let i = 0; i < 6; i++) b.box(0.24, 0.17, 0.008, C.white, (i % 2 ? 0.07 : -0.07), 0.86 + i * 0.1, 0.572 + i * 0.004, { r: [0, 0, Math.sin(i * 2.7) * 0.4], c: 0 });
  b.raw(F.box(0.5, 0.74, 0.06, 0.02), glass('#c8f0ff', 0.34), 0, 1.12, 0.62); for (const [x, y, r] of [[-0.2, 1.4, 0.2], [0.2, 0.82, -0.3], [0.21, 1.42, 0.5]] as const) b.box(0.14, 0.1, 0.02, C.white, x, y, 0.645, { r: [0, 0, r], c: 0.008, f: 'soft' }); }, { inside: 'empty' });
  tag(b, (['cryo', 'cryoB', 'cryoC'] as const)[v]!, 0.5, 0, 0.62, 0.585); b.in(0, 0, 0, [0, 0.95, 0], () => { tag(b, 'nitro', 0.3, 0, 1.3, 0.566); b.as('loose', () => { b.cyl(0.1, 0.1, 0.05, C.ink, 0, 1.02, 0.56, { r: X90, seg: 14 }); b.cyl(0.082, 0.082, 0.012, C.white, 0, 1.02, 0.59, { r: X90, seg: 14, c: 0 }); raw(b, 0.012, 0.07, 0.006, C.red, 0.016, 1.045, 0.599, { r: [0, 0, -0.6] }); }); });
  icicles(b, 9, -0.3, 0.3, 0.69, 0.55, 0.12, 5 + v); b.tube([[0.3, 2.02, 0], [0.5, 2.1, 0.05], [0.6, 1.8, 0.02], [0.6, 0.3, 0]], 0.035, C.steel, { seg: 12, rad: 6, f: 'metal' }); b.puff(0.9, 0.05, 0.9, C.white, 0, 0.012, 0, { p: 2.6, seg: 3, f: 'soft' });
}, live(group, _v, seed) { const f = smoke(1.5); f.position.set(0, 2.3, 0); group.add(f); return (dt, t) => { tickShared(dt, t); f.visible = Math.sin(t * 0.5 + seed) > -0.4; }; } };

/** Прецизионный кондиционер: две турбины и табло «жарковато». */
const crac: PropSpec = { variants: 2, base: 0.66, shared: true, make(b, v) {
  const p = v ? '#7f9cc8' : C.white; b.box(1.7, 2.1, 0.8, p, 0, 1.12, -0.03, { c: 0.05 }); raw(b, 1.62, 0.1, 0.72, C.ink, 0, 0.05, -0.03); b.box(1.76, 0.1, 0.86, C.frame, 0, 2.2, -0.03, { c: 0.025 });
  for (const s of [-1, 1]) { b.add(F.turn([[0.34, 0], [0.4, 0], [0.4, 0.1], [0.33, 0.1], [0.34, 0]], 20), C.frame, s * 0.42, 1.56, 0.365, { r: X90 }); b.cyl(0.34, 0.34, 0.012, C.ink, s * 0.42, 1.56, 0.374, { r: X90, seg: 20, c: 0 }); for (const a of [0.3, 1.35, 2.4]) raw(b, 0.72, 0.018, 0.014, C.steel, s * 0.42, 1.56, 0.458, { r: [0, 0, a] }); }
  b.box(0.52, 0.4, 0.04, C.ink, -0.5, 0.84, 0.374, { c: 0.012 }); b.pic(0.46, 0.345, screenArt('temp'), -0.5, 0.84, 0.396); b.pic(0.9, 0.42, tagArt('louver'), 0.32, 0.84, 0.3725); tag(b, 'crac', 1.4, 0, 0.42, 0.3725); b.lamp(F.box(1.5, 0.03, 0.02, 0), '#7fe6ff', 3, 0, 1.12, 0.376);
  icicles(b, 17, -0.8, 0.8, 1.1, 0.39, 0.2, 40 + v); icicles(b, 12, -0.8, 0.8, 2.16, 0.41, 0.16, 50 + v); b.puff(1.66, 0.09, 0.86, C.white, 0, 2.265, -0.03, { p: 3.4, seg: 4, f: 'soft' });
  for (const s of [-1, 1]) b.pic(0.6, 1.3, tagArt('louver'), s * 0.8515, 1.2, -0.03, { r: s > 0 ? RIGHT : LEFT }); b.pic(1.4, 1.3, tagArt('louver'), 0, 1.2, -0.4315, { r: BACK });
}, live(group, _v, seed) {
  const f = [-1, 1].map((s) => { const p = piece(group, 'cab-crac', 2, (b) => blades(b, 0.31, 6, '#5fc8f0', C.white), 0.9); p.position.set(s * 0.42, 1.56, 0.385); return p; });
  return (dt, t) => { tickShared(dt, t); f[0]!.rotation.z = -(t + seed) * 9; f[1]!.rotation.z = (t + seed) * 7.4; };
} };

/** Глыба льда с замороженным проектом. */
const iceberg: PropSpec = { variants: 3, base: 0.8, shared: true, make(b, v) {
  b.puff(1.3, 0.14, 1.12, C.white, 0, 0.05, 0, { p: 2.8, seg: 4, f: 'soft' });
  // Сначала трескается лёд, проект стоит до последнего.
  b.as('frame', () => { if (v === 0) { // нейронка, которую обещали дообучить
    b.box(0.5, 0.56, 0.36, C.white, 0, 0.74, 0, { c: 0.06 }); b.box(0.44, 0.36, 0.34, C.white, 0, 1.24, 0, { c: 0.06 }); b.box(0.36, 0.26, 0.02, C.ink, 0, 1.24, 0.172, { c: 0.01 }); for (const s of [-1, 1]) { raw(b, 0.09, 0.02, 0.012, C.cyan, s * 0.08, 1.26, 0.186); b.tube([[s * 0.26, 0.9, 0], [s * 0.42, 1.1, 0.06], [s * 0.38, 1.36, 0.1]], 0.05, C.steel, { seg: 7, rad: 6 }); b.box(0.13, 0.4, 0.16, C.frame, s * 0.13, 0.27, 0, { c: 0.03 }); } b.cyl(0.012, 0.012, 0.13, C.ink, 0, 1.47, 0, { seg: 5 }); b.puff(0.05, 0.05, 0.05, C.red, 0, 1.55, 0, { p: 2.2, seg: 1 });
  } else if (v === 1) { // кофемашина и мечта о кофе
    b.box(0.5, 0.24, 0.42, C.ink, 0, 0.18, 0, { c: 0.02 }); b.box(0.6, 0.9, 0.5, C.red, 0, 0.72, 0, { c: 0.05, f: 'gloss' }); b.box(0.5, 0.36, 0.05, C.ink, 0, 0.94, 0.25, { c: 0.02 }); b.pic(0.4, 0.3, screenArt('bsod'), 0, 0.94, 0.278); b.cyl(0.05, 0.04, 0.1, C.steel, 0, 0.64, 0.24, { seg: 8, f: 'metal' }); b.cyl(0.06, 0.05, 0.11, C.white, 0, 0.42, 0.26, { seg: 10 }); b.box(0.5, 0.05, 0.3, C.ink, 0, 0.34, 0.2, { c: 0.01 }); b.cyl(0.16, 0.2, 0.24, C.wood, 0, 1.3, 0, { seg: 12 });
  } else { // фикус, поливали по понедельникам
    b.cyl(0.2, 0.15, 0.36, C.card, 0, 0.26, 0, { seg: 12 }); b.cyl(0.02, 0.03, 0.7, C.wood, 0, 0.78, 0, { seg: 6 }); for (let i = 0; i < 11; i++) b.add(F.leaf(0.36, 0.16, 0.6, 0.3), i % 2 ? '#3fa86a' : '#2f8a56', 0, 0.72 + i * 0.075, 0, { r: [-0.5, i * 2.2, 0], f: 'leaf' });
  } });
  // Лёд: гранёная глыба с белыми рёбрами и снежной шапкой.
  const block = F.form(`iceberg${v}`, () => { const g = F.cyl(0.5, 0.6, 1.62, 7, 0.1).clone(), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const a = Math.round(Math.atan2(p.getZ(i), p.getX(i)) * 1.114) + (p.getY(i) > 0 ? 9 : 0), k = 0.93 + (Math.sin(a * 12.9 + v) * 0.5 + 0.5) * 0.12; p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k * 0.9); } const f = g.toNonIndexed(); f.computeVertexNormals(); f.setIndex(Array.from({ length: f.getAttribute('position').count }, (_, i) => i)); return f; });
  b.raw(block, glass('#aee6ff', 0.4, 0.04), 0, 0.84, 0); b.as('part', () => b.puff(0.74, 0.1, 0.66, C.white, 0.03, 1.64, 0, { p: 2.6, seg: 3, f: 'soft' })); icicles(b, 7, -0.36, 0.36, 1.62, 0.36, 0.3, 60 + v); icicles(b, 7, -0.36, 0.36, 1.62, -0.36, 0.3, 70 + v);
  b.as('loose', () => tag(b, 'frozen', 0.56, 0, 0.34, 0.56, [-0.06, 0, 0.04]), { at: 2 });
} };

/** Пингвин-сисадмин: переминается, крутит головой, отвечает только на sudo. */
const penguin: PropSpec = { variants: 2, base: 0.9, make(b) { b.puff(0.4, 0.03, 0.36, C.white, 0, 0.012, 0, { p: 2.4, seg: 2, f: 'soft' }); },
live(group, v, seed) {
  const body = piece(group, `cab-pingu${v}`, 0.9, (b) => {
    b.puff(0.36, 0.5, 0.32, '#1c2147', 0, 0.3, 0, { p: 2.5, seg: 4, f: 'gloss' }); b.puff(0.27, 0.42, 0.2, C.white, 0, 0.27, 0.075, { p: 2.5, seg: 4 }); for (const s of [-1, 1]) { b.box(0.12, 0.035, 0.18, '#ff9a2e', s * 0.08, 0.02, 0.08, { c: 0.015 }); }
    b.tube([[-0.11, 0.48, 0.1], [0, 0.4, 0.17], [0.11, 0.48, 0.1]], 0.007, C.cyan, { seg: 6, rad: 4 }); tag(b, 'fish', 0.13, 0, 0.35, 0.182, [-0.1, 0, 0]);
  }, 0.95), head = piece(body as never, `cab-pingu-head${v}`, 0.9, (b) => {
    b.puff(0.27, 0.25, 0.26, '#1c2147', 0, 0.08, 0, { p: 2.3, seg: 4, f: 'gloss' }); for (const s of [-1, 1]) { b.puff(0.11, 0.13, 0.06, C.white, s * 0.058, 0.09, 0.1, { p: 2.3, seg: 2 }); b.puff(0.035, 0.045, 0.02, C.ink, s * 0.05, 0.09, 0.134, { p: 2.2, seg: 1 }); } b.puff(0.12, 0.06, 0.13, '#ff9a2e', 0, 0.035, 0.15, { p: 2.3, seg: 2 });
    if (v) { b.cyl(0.004, 0.1, 0.17, C.red, 0.01, 0.27, -0.01, { seg: 9, r: [0, 0, -0.16] }); b.puff(0.05, 0.05, 0.05, C.white, 0.028, 0.355, -0.01, { p: 2.2, seg: 1 }); b.add(ring(0.1, 0.022, 12, 5), C.white, 0, 0.19, 0, { r: X90 }); } else { b.add(ring(0.145, 0.014, 14, 5), C.ink, 0, 0.09, -0.01, {}); for (const s of [-1, 1]) b.cyl(0.05, 0.05, 0.04, C.lime, s * 0.14, 0.08, 0, { r: [0, 0, 1.571], seg: 10 }); }
  }, 0.95), wings = [-1, 1].map((s) => { const p = piece(body as never, `cab-pingu-wing${s}`, 0.9, (b) => b.puff(0.05, 0.27, 0.13, '#262c5c', s * 0.02, -0.12, 0, { p: 2.4, seg: 2, f: 'gloss' }), 0.95); p.position.set(s * 0.17, 0.44, 0); return p; });
  head.position.y = 0.53;
  return (_dt, t) => { const k = t + seed * 1.7, walk = Math.sin(k * 0.6) > -0.1 ? 1 : 0; body.rotation.z = Math.sin(k * 6) * 0.13 * walk; body.position.y = Math.abs(Math.sin(k * 6)) * 0.018 * walk; body.rotation.y = Math.sin(k * 0.35) * 0.9; head.rotation.y = Math.sin(k * 0.9) * 0.6 * (1 - walk * 0.6); head.rotation.x = walk ? 0 : Math.sin(k * 3) * 0.12; wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.z = s * (0.25 + (walk ? Math.abs(Math.sin(k * 6)) * 0.35 : Math.max(0, Math.sin(k * 15)) * 0.7)); }); };
} };

export const COLD: Record<string, PropSpec> = { cryo, crac, iceberg, penguin };
