/**
 * Капча-граната: корпус-куб, на четырёх гранях — экраны с картинками, сверху — запал с галочкой «Я не робот», скоба и чека.
 * Пищит всё чаще и моргает маячком. Верх +Y.
 */
import * as THREE from 'three';
import { rr, text, type G } from './atlas';
import { deskForged, deskPart, ink, stick } from './deskArt';
import { ANOD, fillet, type Forge, GOLD, METAL, roundRect, RUBBER, STEEL } from './forge';
import { rivet, screw } from './hardware';
import { chamfer } from './rings';

const BLUE = '#2f6fe8';
type Pic = 'light' | 'bus' | 'hydrant' | 'zebra' | 'robot' | 'cat' | 'bridge' | 'stairs' | 'chimney';
/** Уличная фотография плохого качества: небо, дома, асфальт и то, что ищут. */
function photo(g: G, kind: Pic, s: number, seed: number) {
  const r = (i: number) => { const v = Math.sin((seed + 1) * 71.7 + i * 13.3) * 4375.5; return v - Math.floor(v); }, dusk = r(1);
  const sky = g.createLinearGradient(0, 0, 0, s * 0.7); sky.addColorStop(0, dusk > 0.6 ? '#6f8fc4' : '#8fc3ea'); sky.addColorStop(1, dusk > 0.6 ? '#f3c9a0' : '#e2eef4'); g.fillStyle = sky; g.fillRect(0, 0, s, s);
  for (let i = 0, x = -4; x < s; i++) { const w = 8 + r(i + 3) * 12, h = s * (0.24 + r(i + 9) * 0.34); g.fillStyle = ['#a99a8c', '#8e97a6', '#b8a48f', '#7f8796'][(i + seed) % 4]; g.fillRect(x, s * 0.7 - h, w, h); g.fillStyle = 'rgba(40,46,60,.5)'; for (let a = 0; a < 3; a++) for (let b = 0; b < 5; b++) g.fillRect(x + 2 + a * 4, s * 0.7 - h + 3 + b * 5, 2, 3); x += w + 1; }
  g.fillStyle = '#6a6f7b'; g.fillRect(0, s * 0.7, s, s * 0.3); g.fillStyle = '#9aa0ab'; g.fillRect(0, s * 0.69, s, s * 0.035);
  const cx = s * (0.42 + r(2) * 0.16), dot = (x: number, y: number, q: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); };
  switch (kind) {
    case 'light': g.fillStyle = '#3a3e49'; g.fillRect(cx - 1.4, s * 0.5, 2.8, s * 0.5); rr(g, cx - s * 0.15, s * 0.06, s * 0.3, s * 0.62, 4, '#23262f'); ['#ff4438', '#ffc928', '#35d45c'].forEach((c, i) => { const y = s * (0.18 + i * 0.19), on = i === seed % 3; dot(cx, y, s * 0.075, on ? c : '#3d4350'); if (on) { const l = g.createRadialGradient(cx, y, 1, cx, y, s * 0.2); l.addColorStop(0, c); l.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.6; g.fillStyle = l; g.fillRect(cx - s * 0.2, y - s * 0.2, s * 0.4, s * 0.4); g.globalAlpha = 1; } }); break;
    case 'bus': rr(g, s * 0.08, s * 0.3, s * 0.84, s * 0.46, 5, '#f0a51c'); g.fillStyle = '#2b3a4d'; for (let i = 0; i < 4; i++) g.fillRect(s * (0.13 + i * 0.19), s * 0.37, s * 0.155, s * 0.15); g.fillStyle = '#fff'; g.fillRect(s * 0.1, s * 0.57, s * 0.8, 1.5); for (const k of [0.27, 0.73]) { dot(s * k, s * 0.77, s * 0.09, '#1c1e26'); dot(s * k, s * 0.77, s * 0.04, '#8c93a0'); } break;
    case 'hydrant': g.fillStyle = '#c9291f'; g.fillRect(cx - s * 0.12, s * 0.36, s * 0.24, s * 0.48); dot(cx, s * 0.36, s * 0.12, '#dc3a2d'); g.fillStyle = '#b01f17'; g.fillRect(cx - s * 0.24, s * 0.46, s * 0.48, s * 0.13); g.fillRect(cx - s * 0.18, s * 0.82, s * 0.36, s * 0.07); dot(cx, s * 0.525, s * 0.07, '#f2b8a8'); break;
    case 'zebra': g.fillStyle = '#eef0f2'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(s * (0.18 + i * 0.15), s * 0.74); g.lineTo(s * (0.25 + i * 0.15), s * 0.74); g.lineTo(s * (0.08 + i * 0.23), s); g.lineTo(s * (-0.04 + i * 0.23), s); g.fill(); } break;
    case 'bridge': g.strokeStyle = '#a23a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, s * 0.62); g.lineTo(s, s * 0.62); g.stroke(); g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, s * 0.3); g.quadraticCurveTo(s * 0.5, s * 0.78, s, s * 0.3); g.stroke(); for (let i = 1; i < 8; i++) { const x = (i / 8) * s, y = s * (0.3 + 0.96 * (i / 8) * (1 - i / 8)); g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x, s * 0.62); g.stroke(); } break;
    case 'stairs': for (let i = 0; i < 6; i++) { g.fillStyle = i & 1 ? '#c9c2b4' : '#a79f90'; g.fillRect(s * 0.1 * i, s * (0.36 + i * 0.1), s, s * 0.1); } break;
    case 'chimney': g.fillStyle = '#a5503a'; g.fillRect(cx - s * 0.12, s * 0.28, s * 0.24, s * 0.45); g.fillStyle = '#7f3a2a'; g.fillRect(cx - s * 0.16, s * 0.24, s * 0.32, s * 0.08); for (let i = 0; i < 4; i++) dot(cx + i * 4, s * (0.2 - i * 0.05), 3 + i, 'rgba(235,235,240,.65)'); break;
    case 'robot': rr(g, s * 0.2, s * 0.26, s * 0.6, s * 0.5, 7, '#dfe5ec'); rr(g, s * 0.27, s * 0.35, s * 0.46, s * 0.22, 5, '#15202b'); for (const k of [0.38, 0.62]) dot(s * k, s * 0.46, s * 0.055, '#39e6c0'); g.fillStyle = '#8c97a6'; g.fillRect(s * 0.4, s * 0.64, s * 0.2, s * 0.045); g.fillRect(s * 0.485, s * 0.12, s * 0.03, s * 0.15); dot(s * 0.5, s * 0.12, s * 0.05, '#ff5a4a'); break;
    case 'cat': dot(s * 0.5, s * 0.6, s * 0.3, '#e08a35'); for (const k of [-1, 1]) { g.fillStyle = '#e08a35'; g.beginPath(); g.moveTo(s * (0.5 + k * 0.29), s * 0.16); g.lineTo(s * (0.5 + k * 0.06), s * 0.36); g.lineTo(s * (0.5 + k * 0.3), s * 0.55); g.fill(); dot(s * (0.5 + k * 0.12), s * 0.55, s * 0.065, '#d9f26a'); g.fillStyle = '#14151b'; g.fillRect(s * (0.5 + k * 0.12) - 1, s * 0.5, 2, s * 0.1); } g.fillStyle = '#f7d9b8'; g.beginPath(); g.ellipse(s * 0.5, s * 0.72, s * 0.12, s * 0.08, 0, 0, 7); g.fill(); dot(s * 0.5, s * 0.67, s * 0.028, '#c2504a'); g.strokeStyle = '#fff'; g.lineWidth = 0.8; for (const k of [-1, 1]) for (const q of [0, 1]) { g.beginPath(); g.moveTo(s * (0.5 + k * 0.12), s * (0.7 + q * 0.04)); g.lineTo(s * (0.5 + k * 0.4), s * (0.66 + q * 0.1)); g.stroke(); } break;
  }
  // Зерно и виньетка: снято на домофон
  g.fillStyle = 'rgba(20,24,40,.12)'; for (let i = 0; i < 40; i++) g.fillRect(r(i + 20) * s, r(i + 70) * s, 1.2, 1.2);
}
const task = (name: string, x: number, title: string, what: string, pics: readonly Pic[], picked: readonly number[], button: string) => ink(name, x, 532, 2.2, 150, 168, (g, w, h) => {
  g.fillStyle = '#dde1e9'; g.fillRect(0, 0, w, h); g.fillStyle = BLUE; g.fillRect(4, 4, w - 8, 31);
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '600 8px Arial, "DejaVu Sans", sans-serif'; g.fillText(title, 10, 12, w - 20); g.font = '900 15px "Arial Black", "DejaVu Sans", sans-serif'; g.fillText(what, 10, 25, w - 20);
  const s = 34.5, x0 = (w - s * 3 - 4) / 2;
  pics.forEach((k, i) => {
    const a = x0 + (i % 3) * (s + 2), b = 38 + Math.floor(i / 3) * (s + 2), on = picked.includes(i);
    g.save(); g.translate(a, b); if (on) { g.translate(s * 0.08, s * 0.08); g.scale(0.84, 0.84); } g.beginPath(); g.rect(0, 0, s, s); g.clip(); photo(g, k, s, i + x); g.restore();
    if (on) { g.fillStyle = BLUE; g.beginPath(); g.arc(a + 6, b + 6, 6, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(a + 3, b + 6); g.lineTo(a + 5.3, b + 8.4); g.lineTo(a + 9.2, b + 3.6); g.stroke(); }
  });
  rr(g, w - 68, h - 17, 62, 13, 2, BLUE); text(g, button, w - 37, h - 10, 7.5, '#fff', 58);
  g.strokeStyle = '#7d8492'; g.lineWidth = 1.4; g.beginPath(); g.arc(13, h - 10.5, 4, 0.6, 5.6); g.stroke(); g.beginPath(); g.arc(28, h - 10.5, 4.4, 0, 7); g.moveTo(28, h - 12); g.lineTo(28, h - 8.4); g.stroke();
});
const SIDES = [
  task('cap/a', 892, 'Выберите все квадраты, где есть', 'СВЕТОФОРЫ', ['light', 'bus', 'zebra', 'chimney', 'light', 'hydrant', 'light', 'cat', 'bridge'], [0, 4], 'УСПЕТЬ'),
  task('cap/b', 1224, 'Отметьте всех, кто похож на', 'РОБОТОВ', ['cat', 'robot', 'cat', 'hydrant', 'cat', 'robot', 'robot', 'bus', 'cat'], [1, 5, 6], 'ЭТО Я'),
  task('cap/c', 1556, 'Найдите на картинках', 'СМЫСЛ ЖИЗНИ', ['stairs', 'cat', 'bridge', 'bus', 'zebra', 'chimney', 'light', 'hydrant', 'stairs'], [], 'СДАТЬСЯ'),
];
const LABEL = ink('cap/label', 892, 906, 2.2, 150, 50, (g, w, h) => {
  rr(g, 0, 0, w, h, 4, '#ffd23f'); g.fillStyle = '#17181f'; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(i * 14 - 4, h); g.lineTo(i * 14 + 3, h); g.lineTo(i * 14 + 11, h - 9); g.lineTo(i * 14 + 4, h - 9); g.fill(); }
  text(g, 'ОСКОЛКОВ: 9 КВАДРАТОВ', w / 2, 11, 10, '#17181f', w - 10); text(g, 'до взрыва подтвердите,', w / 2, 23, 8.5, '#17181f', w - 12, 700); text(g, 'что вы не робот', w / 2, 33, 8.5, '#c2281e', w - 12);
});
const TICK = ink('cap/tick', 1224, 906, 2.2, 150, 44, (g, w, h) => {
  g.fillStyle = '#dde1e9'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a8afbc'; g.lineWidth = 1; g.strokeRect(1, 1, w - 2, h - 2);
  g.fillStyle = '#20222b'; g.font = '700 14px Arial, "DejaVu Sans", sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('Я не робот', 44, 18, 88); g.font = '600 7px Arial, "DejaVu Sans", sans-serif'; g.fillStyle = '#7d8492'; g.fillText('честно-честно · 1,35 сек', 44, 32, 98);
});

const S = 0.1, H2 = S / 2;
function shell(f: Forge) {
  // Сердечник и четыре рамы с экранами: боковина — пластина с окном, экран утоплен за стеклом
  f.box(S - 0.012, S - 0.004, S - 0.012, 0.004, '#1c2030', 0, 0, 0, { rough: 0.5 });
  const face = roundRect(S - 0.014, S - 0.014, 0.008, 3), win = roundRect(0.0735, 0.0805, 0.0035, 2);
  for (let i = 0; i < 4; i++) f.at(0, 0, 0, { ry: (i * Math.PI) / 2 }, () => {
    f.prism(face, 0.008, BLUE, 0, 0, H2 - 0.003, { ...ANOD, rough: 0.42, metal: 0.55, bevel: 0.0014, holeBevel: 0.0008, back: false, holes: [win], texS: 0.4, texK: 0.25 });
    f.add(chamfer(face, 0.0014, H2 + 0.0011), '#cfe0ff', 0, 0, 0, { rough: 0.2, metal: 1, tex: 'none', wear: 0, ao: 0 });
    f.add(chamfer(win, 0.0008, H2 + 0.0011, true), '#cfe0ff', 0, 0, 0, { rough: 0.2, metal: 1, tex: 'none', wear: 0, ao: 0 });
    stick(f, SIDES[i % 3], 0.0735, 0.0823, '#ffffff', 0, 0, H2 - 0.0032, { clear: false, glow: 0.38, rough: 0.12, tex: 'none', ao: 0.85 });
  });
  // Резиновые углы и стяжные винты
  for (let i = 0; i < 8; i++) {
    const [x, y, z] = [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1];
    f.box(0.0235, 0.0235, 0.0235, 0.0066, '#191b24', x * (H2 - 0.0082), y * (H2 - 0.0082), z * (H2 - 0.0082), { ...RUBBER, tex: 'stipple', texK: 0.45, seg: 2 });
    screw(f, 0.0036, x * (H2 - 0.0088), y * (H2 + 0.0033), z * (H2 - 0.0088), { rx: -y * Math.PI / 2, kind: 'torx', seg: 9, h: 0.0016 });
  }
  // Рёбра между углами
  for (const s of [-1, 1]) for (const t of [-1, 1]) for (const r of [{ rx: Math.PI / 2 }, { rz: Math.PI / 2 }, {}] as const) { const v = 'rx' in r ? [s, t, 0] : 'rz' in r ? [0, s, t] : [s, 0, t]; f.box(0.0125, S - 0.034, 0.0125, 0.003, '#234f9e', v[0] * (H2 - 0.0066), v[1] * (H2 - 0.0066), v[2] * (H2 - 0.0066), { ...ANOD, rough: 0.45, texK: 0.22, texS: 0.4, ...('rx' in r ? { rx: Math.PI / 2 } : 'rz' in r ? { rz: Math.PI / 2 } : {}) }); }
  // Дно: крышка батареи с предупреждением
  f.at(0, -H2, 0, { rx: Math.PI / 2 }, () => { f.plate(0.076, 0.076, 0.004, 0.006, '#2a2f40', 0, 0, 0.0004, { ...ANOD, bevel: 0.001, back: false }); f.box(0.069, 0.0232, 0.0006, 0, '#ffd23f', 0, 0.012, 0.0026, { rough: 0.5, tex: 'none' }); stick(f, LABEL, 0.0675, 0.0225, '#ffd23f', 0, 0.012, 0.0031, { rough: 0.5, tex: 'none' }); for (const s of [-1, 1]) f.box(0.014, 0.0022, 0.0012, 0.0004, '#0e1018', s * 0.018, -0.018, 0.0024, { rough: 0.6 }); });
}
/** Верх: табличка с галочкой, запал, скоба вдоль боковины и чека с кольцом. */
function fuse(f: Forge) {
  f.at(0, H2, 0, { rx: -Math.PI / 2 }, () => {
    f.plate(0.076, 0.076, 0.0045, 0.006, '#262b3a', 0, 0, 0.0006, { ...ANOD, rough: 0.46, texK: 0.22, texS: 0.4, bevel: 0.001, back: false, wear: 0.2 });
    // Табличка «Я не робот»: квадратик — настоящая кнопка с горящей галочкой
    f.box(0.0705, 0.0215, 0.0008, 0, '#c9ced8', 0, -0.0245, 0.003, { rough: 0.5, tex: 'none', ao: 0.5 }); stick(f, TICK, 0.07, 0.0205, '#dde1e9', 0, -0.0245, 0.0035, { rough: 0.5, tex: 'none', ao: 0.7 });
    f.prism(roundRect(0.0142, 0.0142, 0.0022, 2), 0.0022, '#8b93a3', -0.0245, -0.0245, 0.0038, { ...STEEL, bevel: 0.0005, back: false, holes: [roundRect(0.0112, 0.0112, 0.0014, 1)] });
    f.box(0.0112, 0.0112, 0.002, 0.0005, '#e4e8ee', -0.0245, -0.0245, 0.0036, { rough: 0.4, tex: 'none', ao: 0.4 });
    f.prism(fillet([[-0.0044, 0.0002], [-0.0028, 0.0016], [-0.001, -0.0004], [0.0038, 0.0044], [0.0054, 0.0028], [-0.001, -0.0036]], 0), 0.0012, '#1fc45f', -0.0247, -0.0247, 0.005, { glow: 0.85, rough: 0.3, back: false });
    // Запал: резьба, гайка с накаткой, гнездо маячка
    f.at(0, 0.01, 0, {}, () => {
      f.turned(fillet([[0.0125, 0.0085], [0.0192, 0.0085, 0.0014], [0.0192, 0.003], [0.0212, 0.0024]], 2, false), '#20242f', 0, 0, 0, { rough: 0.42, metal: 0.6 }, 26);
      f.turned([[0.0148, 0.0205], [0.0155, 0.0196], [0.0155, 0.0118], [0.0146, 0.0108], [0.0135, 0.0105], [0.0135, 0.008]], '#c9b06a', 0, 0, 0, { ...GOLD, rough: 0.34, tex: 'knurl' }, 24);
      f.turned([[0.0092, 0.0262], [0.0112, 0.0262], [0.0122, 0.025], [0.0122, 0.0198]], '#8f97a6', 0, 0, 0, { ...STEEL, rough: 0.4 }, 20);
      f.turned([[0.0086, 0.0225], [0.0092, 0.0262]], '#0c0e15', 0, 0, 0, { rough: 0.6, ao: 0.5 }, 16);
    });
  });
  // Спусковая скоба: гнутая стальная лента с ребром, обнимает правую грань
  const path = [[-0.012, H2 + 0.0205], [0.014, H2 + 0.0222, 0.01], [0.0405, H2 + 0.0185, 0.014], [0.0615, H2 - 0.002, 0.018], [0.062, -0.012, 0.03], [0.0572, -0.0315]], c = fillet([...path, ...[...path].reverse().map(([x, y, r], i) => { const j = path.length - 1 - i, a = path[Math.max(0, j - 1)], b = path[Math.min(path.length - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x + ((b[1] - a[1]) / l) * 0.0016, y - ((b[0] - a[0]) / l) * 0.0016, r]; })], 4);
  f.prism(c, 0.0185, '#8a92a1', 0, 0, -0.01, { ...STEEL, rough: 0.42, bevel: 0.0005 });
  f.hose([[-0.004, H2 + 0.0222, -0.01], [0.016, H2 + 0.0226, -0.01], [0.0395, H2 + 0.0188, -0.01], [0.0598, H2 - 0.001, -0.01], [0.0624, -0.008, -0.01], [0.0588, -0.027, -0.01]], 0.0022, '#9aa2b1', { ...STEEL, rough: 0.4, rad: 6, caps: true }, 22);
  // Чека: шплинт сквозь запал и кольцо с биркой
  f.rod(0.0013, 0.046, '#c3cad6', -0.0005, H2 + 0.0158, -0.0125, { ...METAL, rough: 0.4 }, 7);
  f.at(-0.0005, H2 + 0.0158, -0.0345, { ry: Math.PI - 0.25, rx: 1.2 }, () => { f.torus(0.0142, 0.0014, '#c3cad6', 0, -0.0135, 0, { ...METAL, tex: 'none', rough: 0.38 }, 26, 6); });
}
const lampShape = () => deskForged('fly/lamp', (f) => { f.lathe([[0, 0.0092], [0.0052, 0.0076], [0.0082, 0.0034], [0.0086, -0.003]], '#e3121f', 0, 0, 0, { glow: 0.95, rough: 0.2, tex: 'none', wear: 0, rx: -Math.PI / 2 }, 20); });
export const LAMP_AT = [0, H2 + 0.0265, -0.01] as const;

export interface Captcha { object: THREE.Group; lamp: THREE.Mesh }
export function buildCaptcha(): Captcha {
  const object = new THREE.Group(), lamp = deskPart(lampShape(), ...LAMP_AT); lamp.userData.soft = true;
  object.add(deskPart(deskForged('fly/captcha', (f) => { shell(f); fuse(f); for (const s of [-1, 1]) rivet(f, 0.0026, s * 0.031, H2 + 0.0028, -0.031, '#aeb6c4', { rx: -Math.PI / 2 }); })), lamp);
  return { object, lamp };
}
