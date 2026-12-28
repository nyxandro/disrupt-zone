/** Переговорка, серверная и туалет. */
import { glass, seeded, type Region } from './build';
import { mat } from '../../gfx/kit';
import * as F from './forms';
import { STICKERS, label } from './labels';
import { boardArt } from './posters';
import { MONO, dot, fill, onTick, picture, rr, screenMat, text, whole } from './paint';
import { tvScreen } from './screens';
import type { PropSpec } from './spec';
import { CHROME, DARK, GOLD, INK, WHITE } from './work';

const meetingTable: PropSpec = { variants: 2, make(b, v) {
  const [top, leg, strip] = ([['#e0a467', '#4a4f69', '#22d3ee'], ['#4b3f6b', '#ffb020', '#ff4fa3']] as const)[v]!;
  b.plate(3.8, 0.055, 1.5, 0.55, top, 0, 0.7325, 0, { seg: 7, c: 0.018 }); b.plate(3.6, 0.03, 1.32, 0.46, INK, 0, 0.69, 0, { seg: 4 });
  b.as('loose', () => { b.plate(1.5, 0.004, 0.2, 0.09, INK, 0, 0.7595, 0, { c: 0.001 }); for (let i = 0; i < 4; i++) b.box(0.12, 0.003, 0.09, i % 2 ? CHROME : strip, -0.51 + i * 0.34, 0.7615, 0, { c: 0 }); });
  for (const s of [-1, 1]) { b.box(0.16, 0.6, 0.62, leg, s * 1.12, 0.38, 0, { c: 0.03 }); b.box(0.3, 0.05, 0.95, leg, s * 1.12, 0.025, 0, { c: 0.018 }); b.box(0.28, 0.04, 0.85, leg, s * 1.12, 0.665, 0, { c: 0.012 }); }
  b.box(2.1, 0.09, 0.07, leg, 0, 0.3, 0, { c: 0.02 });
} };

const whiteboard: PropSpec = { variants: 5, base: 0.85, make(b, v) {
  b.box(2.12, 1.17, 0.02, '#fbfcff', 0, 0.655, 0.014, { c: 0 }); b.pic(2.08, 1.13, boardArt(v), 0, 0.655, 0.0255);
  for (const y of [0.085, 1.2275]) b.box(2.2, 0.045, 0.04, CHROME, 0, y, 0.02, { f: 'metal', c: 0.01 }); for (const s of [-1, 1]) b.box(0.045, 1.18, 0.04, CHROME, s * 1.0775, 0.655, 0.02, { f: 'metal', c: 0.01 });
  for (const x of [-1.075, 1.075]) for (const y of [0.09, 1.2225]) b.box(0.07, 0.07, 0.046, ['#ff6b35', '#22b8d6', '#7b3ff2', '#ff4fa3', '#10a37f'][v]!, x * 0.99, y * 0.996, 0.023, { c: 0.014 });
  b.box(1.0, 0.018, 0.075, CHROME, 0.2, 0.052, 0.05, { f: 'metal', c: 0.005 }); (['#ff3b47', '#3d7bff', '#10a37f'] as const).forEach((c, i) => b.cyl(0.011, 0.011, 0.12, c, -0.15 + i * 0.15, 0.073, 0.06, { r: [0, 0.1 * i, Math.PI / 2], seg: 6, c: 0.003 })); b.box(0.15, 0.04, 0.05, '#ffd23f', 0.5, 0.081, 0.058, { c: 0.008 });
} };

const tv: PropSpec = { variants: 5, base: 0.85, shared: true, make(b, v) {
  b.box(0.7, 0.5, 0.05, DARK, 0, 0.56, 0.025, { c: 0.01 }); b.box(1.9, 1.07, 0.05, INK, 0, 0.565, 0.07, { c: 0.016, f: 'gloss' }); b.pic(1.85, 1.0, tvScreen(v), 0, 0.575, 0.0965); b.box(0.5, 0.03, 0.045, DARK, 0, 0.015, 0.07, { c: 0.008 }); b.box(0.03, 0.008, 0.01, '#ff3b47', 0.85, 0.05, 0.095, { c: 0 });
} };

// ───────────── Серверная ─────────────

/** Четыре кадра огоньков и крутящегося вентилятора; шевелит их сдвиг общей текстуры. */
let rack: Record<'a' | 'b' | 'c' | 'hdd' | 'fan' | 'hot', Region> | undefined;
function rackArt() {
  if (rack) return rack;
  const t = picture('rack', 512, 512, (g) => {
    fill(g, '#06070d', 0, 0, 512, 512); const led = ['#39ff6a', '#39ff6a', '#22d3ee', '#ffb020', '#ff3b47'];
    for (let f = 0; f < 4; f++) {
      const X = (f % 2) * 256, Y = Math.floor(f / 2) * 256; g.save(); g.translate(X, Y);
      for (let s = 0; s < 3; s++) { const rnd = seeded(s * 31 + 7), blink = seeded(s * 97 + f * 13 + 5); for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) { const c = led[Math.floor(rnd() * 5)]!, on = blink() > 0.38; dot(g, 12 + i * 15.4, 12 + s * 40 + r * 16, 5, on ? c : '#1a2230'); } }
      for (let i = 0; i < 8; i++) { rr(g, 6 + i * 23, 194, 19, 54, 3, '#1c2030', '#3a4160', 2); dot(g, 15 + i * 23, 238, 4, (i * 3 + f) % 4 ? '#39ff6a' : '#ffb020'); fill(g, '#3a4160', 11 + i * 23, 202, 9, 24); }
      g.save(); g.translate(34, 156); dot(g, 0, 0, 33, '#22d3ee'); dot(g, 0, 0, 28, '#0a1420'); g.rotate((f / 4) * (Math.PI * 2 / 5)); g.fillStyle = '#1fa8c4'; for (let k = 0; k < 5; k++) { g.rotate(Math.PI * 2 / 5); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(9, -20, -4, -26); g.quadraticCurveTo(-17, -22, 0, 0); g.fill(); } dot(g, 0, 0, 8, '#e9eef2'); g.restore();
      rr(g, 76, 124, 176, 64, 6, f % 2 ? '#5c0a16' : '#8a0f20'); text(g, ['104°C', 'ГОРИТ!', '104°C', 'ПАЛЫЧ!'][f]!, 164, 158, { size: 44, font: MONO, weight: 800, color: '#ffd23f', max: 160 }); g.restore();
    }
  });
  onTick((time) => { const f = Math.floor(time * 9) % 4; t.offset.set((f % 2) / 2, -Math.floor(f / 2) / 2); });
  const m = screenMat(t, 1.5), R = (x: number, y: number, w: number, h: number): Region => ({ mat: m, u0: x / 512, u1: (x + w) / 512, v0: 1 - (y + h) / 512, v1: 1 - y / 512 });
  return (rack = { a: R(3, 2, 250, 36), b: R(3, 42, 250, 36), c: R(3, 82, 250, 36), hdd: R(4, 192, 186, 58), fan: R(1, 123, 66, 66), hot: R(77, 125, 174, 62) });
}
type Unit = 'a' | 'b' | 'c' | 'hdd' | 'fan' | 'hot' | 'ports' | 'blank';
const RACKS: Unit[][] = [['a', 'ports', 'hdd', 'fan', 'b', 'hot', 'hdd', 'c', 'ports', 'fan'], ['fan', 'c', 'hdd', 'hdd', 'ports', 'a', 'fan', 'b', 'hdd', 'blank'], ['hot', 'fan', 'a', 'ports', 'b', 'ports', 'hdd', 'fan', 'c', 'hdd']];
const H: Record<Unit, number> = { a: 0.115, b: 0.115, c: 0.115, hdd: 0.21, fan: 0.25, hot: 0.21, ports: 0.115, blank: 0.115 };
/** На каком этапе из стойки вылетает сервер: по одному, а не все разом. */
const PULL = [2, 3, 1, 2, 3, 2, 1, 3, 2, 3] as const;
const serverRack: PropSpec = { variants: 3, shared: true, make(b, v) {
  const art = rackArt(), acc = ['#22d3ee', '#ff4fa3', '#ffd23f'][v]!, body = ['#34374f', '#2b2d45', '#3b3557'][v]!;
  b.box(0.75, 0.09, 1, INK, 0, 0.045, 0, { c: 0.01 }); b.box(0.75, 0.07, 1, body, 0, 2.115, 0, { c: 0.018 });
  for (const s of [-1, 1]) { b.box(0.05, 2.0, 0.98, body, s * 0.35, 1.085, 0, { c: 0.014 }); b.box(0.012, 1.86, 0.012, acc, s * 0.322, 1.08, 0.488, { c: 0 }); b.box(0.008, 1.5, 0.7, '#41456a', s * 0.3725, 1.1, 0, { c: 0.003 }); }
  b.box(0.66, 2.0, 0.03, '#22243a', 0, 1.085, -0.475, { c: 0.005 }); for (let i = 0; i < 6; i++) b.box(0.5, 0.05, 0.012, INK, 0, 0.45 + i * 0.25, -0.494, { c: 0 }); b.box(0.63, 1.98, 0.8, '#14151f', 0, 1.085, 0.02, { c: 0 });
  let y = 0.13;
  RACKS[v]!.forEach((u, i) => {
    const h = H[u]; y += h / 2; b.as('door', () => { b.box(0.62, h - 0.014, 0.05, i % 3 === 1 ? '#565b80' : '#41456a', 0, y, 0.44, { c: 0.007 });
    const z = 0.4665;
    if (u === 'fan') for (let k = 0; k < 3; k++) b.pic(0.185, 0.185, art.fan, -0.2 + k * 0.2, y, z);
    else if (u === 'hdd') b.pic(0.56, 0.165, art.hdd, 0, y, z); else if (u === 'hot') { b.pic(0.4, 0.143, art.hot, -0.08, y, z); b.puff(0.07, 0.07, 0.03, '#ff3b47', 0.22, y, z, { p: 2, seg: 2, f: 'gloss' }); }
    else if (u === 'ports') { b.pic(0.34, 0.085, label('ports'), -0.1, y, z); b.tube([[-0.2, y, z], [-0.17, y - 0.04, z + 0.022], [0.1, y - 0.09, z + 0.026], [0.2, y - 0.01, z]], 0.007, acc, { seg: 7, rad: 4 }); b.tube([[-0.05, y, z], [0.0, y - 0.05, z + 0.022], [0.17, y - 0.05, z + 0.024], [0.24, y + 0.01, z]], 0.007, '#7cff5b', { seg: 7, rad: 4 }); }
    else if (u !== 'blank') b.pic(0.54, 0.0778, art[u], 0, y, z);
    }, { slide: true, inside: 'tech', at: PULL[i]! });
    y += h / 2;
  });
  b.box(0.62, 2.075 - y, 0.04, '#41456a', 0, (y + 2.075) / 2, 0.44, { c: 0.007 }); b.pic(0.5, 0.14, label((['rackProd', 'rackTest', 'rackPalych'] as const)[v]!), 0, (y + 2.075) / 2 + 0.01, 0.4615, { r: [0, 0, 0.03] });
  for (const s of [-1, 1]) b.pic(0.2, 0.2, label(STICKERS[(v * 2 + (s > 0 ? 1 : 3)) % STICKERS.length]!), s * 0.3772, 1.45, 0.12, { r: [0, s * Math.PI / 2, 0] });
} };

const cableMess: PropSpec = { variants: 3, base: 0.7, make(b, v) {
  const rnd = seeded(v + 3), col = ['#ff3b47', '#22d3ee', '#ffd23f', '#7cff5b', '#ff4fa3', '#1b1a2b', '#3d7bff'];
  for (let i = 0; i < 7; i++) {
    const pts: [number, number, number][] = [], a0 = rnd() * 6.28, turnBy = (rnd() > 0.5 ? 1 : -1) * (0.9 + rnd() * 0.7);
    for (let k = 0; k < 7; k++) { const a = a0 + k * turnBy, r = k === 0 || k === 6 ? 0.5 + rnd() * 0.05 : 0.14 + rnd() * 0.32; pts.push([Math.cos(a) * r, k === 0 || k === 6 ? 0.016 : 0.018 + rnd() * 0.072, Math.sin(a) * r]); }
    b.tube(pts, 0.012, col[(i + v) % col.length]!, { seg: 20, rad: 4 }); const e = pts[0]!; b.box(0.03, 0.028, 0.05, i % 2 ? WHITE : INK, e[0], 0.017, e[2], { r: [0, -a0 + Math.PI / 2, 0], c: 0.004 });
  }
  b.box(0.42, 0.055, 0.075, WHITE, 0.08, 0.0275, 0.06, { r: [0, 0.5, 0], c: 0.012 }); b.in(0.08, 0.055, 0.06, [0, 0.5, 0], () => { for (let i = 0; i < 4; i++) b.cyl(0.024, 0.024, 0.006, DARK, -0.13 + i * 0.085, 0.002, 0, { seg: 8, c: 0.001 }); b.box(0.025, 0.02, 0.03, '#ff3b47', 0.185, 0.006, 0, { c: 0.005 }); });
} };

// ───────────── Туалет ─────────────
const PORC = '#fbfbff';
const toilet: PropSpec = { variants: 2, make(b, v) {
  b.add(F.turn([[0, 0], [0.13, 0], [0.135, 0.03], [0.105, 0.1], [0.1, 0.18], [0.15, 0.29], [0.19, 0.36], [0.2, 0.395], [0.185, 0.405], [0.15, 0.4], [0.13, 0.34], [0.06, 0.25], [0, 0.24]], 18), PORC, 0, 0, 0.09, { f: 'gloss', s: [1, 1, 1.28] });
  b.box(0.22, 0.44, 0.24, PORC, 0, 0.22, -0.19, { f: 'gloss', c: 0.04 });
  b.as('part', () => b.add(F.tube([[0.168, 0, 0], [0.12, 0, 0.16], [0, 0, 0.225], [-0.12, 0, 0.16], [-0.168, 0, 0], [-0.12, 0, -0.15], [0, 0, -0.18], [0.12, 0, -0.15]], 0.026, 20, 6, true), ['#ff6b35', '#22b8d6'][v]!, 0, 0.415, 0.085, { f: 'gloss', s: [1, 0.7, 1] }));
  b.raw(F.cyl(0.1, 0.1, 0.004, 12, 0), waterMat, 0, 0.29, 0.1);
  b.as('loose', () => b.in(0, 0.43, -0.13, [-1.42, 0, 0], () => { b.plate(0.37, 0.025, 0.4, 0.16, ['#ff6b35', '#22b8d6'][v]!, 0, 0, 0.2, { f: 'gloss', seg: 5 }); b.pic(0.26, 0.106, label('wc'), 0, -0.0135, 0.21, { r: [Math.PI / 2, 0, 0] }); }));
  b.box(0.44, 0.36, 0.17, PORC, 0, 0.6, -0.265, { f: 'gloss', c: 0.035 }); b.as('part', () => { b.box(0.47, 0.045, 0.19, PORC, 0, 0.8, -0.262, { f: 'gloss', c: 0.016 }); b.cyl(0.03, 0.03, 0.02, CHROME, 0, 0.83, -0.26, { f: 'metal', seg: 10 }); });
} };
const waterMat = glass('#7fd8ff', 0.8), puddle = mat('#ffe23a', { rough: 0.1 });

const urinal: PropSpec = { variants: 2, base: 0.8, make(b, v) {
  b.box(0.42, 0.72, 0.06, PORC, 0, 0.38, 0.03, { f: 'gloss', c: 0.028 });
  for (const s of [-1, 1]) b.puff(0.075, 0.62, 0.25, PORC, s * 0.172, 0.36, 0.14, { f: 'gloss', p: 4, seg: 3 });
  b.puff(0.4, 0.2, 0.33, PORC, 0, 0.12, 0.185, { f: 'gloss', p: 3.2 }); b.puff(0.38, 0.12, 0.2, PORC, 0, 0.62, 0.11, { f: 'gloss', p: 3.6 });
  b.puff(0.27, 0.05, 0.2, '#d5dbe8', 0, 0.2, 0.19, { f: 'gloss', p: 2.6, seg: 2 }); b.raw(F.puff(0.18, 0.05, 0.13, 2.4, 2), puddle, 0, 0.206, 0.2);
  b.puff(0.05, 0.035, 0.05, ['#22d3ee', '#ff4fa3'][v]!, 0.04, 0.228, 0.2, { p: 3, seg: 2, f: 'gloss' }); b.pic(0.17, 0.128, label('aim'), 0, 0.42, 0.0615);
  b.cyl(0.02, 0.02, 0.1, CHROME, 0, 0.7, 0.05, { f: 'metal', seg: 8 }); b.cyl(0.026, 0.026, 0.025, CHROME, 0, 0.715, 0.09, { f: 'metal', seg: 10, r: [Math.PI / 2, 0, 0] });
} };

const sink: PropSpec = { variants: 2, make(b, v) {
  const c = ['#ff8a5c', '#7b5fc9'][v]!;
  b.box(0.58, 0.56, 0.4, c, 0, 0.36, -0.03, { c: 0.025 }); b.box(0.54, 0.09, 0.34, INK, 0, 0.045, -0.03, { c: 0.01 }); for (const s of [-1, 1]) { b.box(0.265, 0.48, 0.02, c, s * 0.14, 0.37, 0.175, { c: 0.01 }); b.box(0.02, 0.14, 0.02, CHROME, s * 0.035, 0.45, 0.192, { f: 'metal', c: 0.006 }); }
  // Борт раковины четырьмя сторонами, внутри — чаша
  b.box(0.65, 0.13, 0.08, PORC, 0, 0.7, 0.21, { f: 'gloss', c: 0.03 }); b.box(0.65, 0.13, 0.13, PORC, 0, 0.7, -0.185, { f: 'gloss', c: 0.03 }); for (const s of [-1, 1]) b.box(0.09, 0.13, 0.48, PORC, s * 0.28, 0.7, 0, { f: 'gloss', c: 0.03 }); b.box(0.5, 0.03, 0.34, '#dfe4ee', 0, 0.65, 0.02, { f: 'gloss', c: 0 }); b.cyl(0.022, 0.022, 0.006, CHROME, 0, 0.668, 0.03, { f: 'metal', seg: 8, c: 0.001 });
  b.cyl(0.03, 0.035, 0.03, CHROME, 0, 0.775, -0.19, { f: 'metal', seg: 10 }); b.tube([[0, 0.77, -0.19], [0, 0.88, -0.19], [0, 0.9, -0.12], [0, 0.89, -0.05], [0, 0.85, -0.04]], 0.015, CHROME, { f: 'metal', seg: 9, rad: 7 }); for (const s of [-1, 1]) { b.cyl(0.017, 0.02, 0.045, CHROME, s * 0.11, 0.785, -0.19, { f: 'metal', seg: 7 }); b.box(0.06, 0.016, 0.016, s < 0 ? '#ff3b47' : '#3d7bff', s * 0.11, 0.812, -0.19, { c: 0.005 }); }
  b.box(0.065, 0.12, 0.05, '#7cff5b', 0.25, 0.825, -0.19, { f: 'gloss', c: 0.014 }); b.cyl(0.012, 0.012, 0.03, WHITE, 0.25, 0.9, -0.19, { seg: 6 }); b.pic(0.22, 0.0825, label('sinkNote'), -0.145, 0.27, 0.1862, { r: [0, 0, 0.05] });
} };

const mirror: PropSpec = { variants: 2, base: 0.9, make(b, v) {
  const c = [GOLD, '#ff4fa3'][v]!;
  b.box(1.3, 0.95, 0.03, c, 0, 0.475, 0.015, { c: 0.012, f: v ? 'gloss' : 'metal' });
  // Настоящее отражение дорого: рисуем небо комнаты с диагональными бликами на полированном металле.
  const t = picture('mirror', 256, 192, (g) => { const l = g.createLinearGradient(0, 0, 0, 192); l.addColorStop(0, '#e6f5ff'); l.addColorStop(0.55, '#b9d3ea'); l.addColorStop(1, '#8fa9c9'); g.fillStyle = l; g.fillRect(0, 0, 256, 192); g.fillStyle = 'rgba(255,255,255,.5)'; for (const [x, w] of [[40, 34], [88, 12], [170, 22]] as const) { g.beginPath(); g.moveTo(x + 60, 0); g.lineTo(x + 60 + w, 0); g.lineTo(x + w - 40, 192); g.lineTo(x - 40, 192); g.fill(); } });
  b.pic(1.2, 0.85, whole(mat('#ffffff', { map: t, rough: 0.05, metal: 0.55 })), 0, 0.475, 0.0305); b.pic(0.8, 0.1875, label('mirrorNote'), 0, 0.17, 0.033, { r: [0, 0, 0.03] });
  for (const s of [-1, 1]) for (const y of [0.05, 0.9]) b.puff(0.08, 0.08, 0.03, c, s * 0.6, y, 0.034, { p: 2, seg: 2, f: v ? 'gloss' : 'metal' });
} };

export const TECH = { meetingTable, whiteboard, tv, serverRack, cableMess, toilet, urinal, sink, mirror };
