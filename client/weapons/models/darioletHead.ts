/** Дариолет по деталям: шкура, пасть, глаза, уши, грива, уздечка, рукоять. Миллиметры лепки, каждая деталь привязана к своей косточке. */
import * as THREE from 'three';
import { BRAND, TAG } from './darioletArt';
import { B, CREST, EAR, EYE, EYE_R, EYE_TILT, HEAD, HEAD_CUTS, JAW, JAW_CUTS, NOSE, ON_HEAD } from './darioletClay';
import { type Beast, bell, hide, lock, MM, once, patch, sheet, ss, stick, strap, type V3 } from './darioletShape';
import { grip } from './bits';
import { FX, GOLD, type Opt, STEEL } from './forge';

const COAT = '#9c5a2e', DEEP = new THREE.Color('#5d2f18'), WARM = new THREE.Color('#bd7842'), CREAM = new THREE.Color('#c99c7a'), WHITE = new THREE.Color('#dccdb6'), PINK = new THREE.Color('#cf8178'), DARK = new THREE.Color('#2b0e0f'), GUM = new THREE.Color('#b3464c');
const LEATHER = '#3a1c17', BRASS = '#d99a34', TOOTH = '#efdca0', HAIR = '#2b181b';
const FUR: Opt = { rough: 0.5, tex: 'brushed', texK: 0.3, texS: 0.5, wear: 0 };
const c1 = new THREE.Color(), dice = (i: number, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
/** Место вершины — обратно в миллиметры лепки: у модели для чужих голова крупнее. */
export type Back = (p: THREE.Vector3) => THREE.Vector3;
const q = new THREE.Vector3();

function coat(back: Back, upper = true) {
  return (p: THREE.Vector3, c: THREE.Color) => {
    const { x, y, z } = back(q.copy(p)), ax = Math.abs(x);
    // Щёки светлее, хребет и подглазья темнее
    c.lerp(WARM, 0.75 * bell((y - 104) ** 2 + (z + 84) ** 2, 38)).lerp(DEEP, 0.55 * bell((y - 146) ** 2 + (z + 112) ** 2, 24)).lerp(DEEP, z > -40 ? 0.5 * ss(60, 20, ax * 3) * ss(100, 150, y + z) : 0);
    // Проточина: звезда на лбу, узкая перемычка, широкий конец на храпе
    const w = z > -120 ? 15 - 7 * ss(-92, -124, z) - 14 * ss(-84, -62, z) : 8 + 9 * ss(-150, -205, z), top = y - (150 + (z + 100) * 0.24);
    const muzzle = ss(-172, -222, z + (y - 115) * 0.25);
    c.lerp(CREAM, muzzle).lerp(WHITE, ss(w + 5, w - 4, ax) * ss(-14, 4, top) * (z < -58 ? 1 : 0));
    c.lerp(PINK, 0.8 * ss(108, 96, y) * ss(-226, -244, z)).lerp(PINK, 0.65 * bell((ax - NOSE[0]) ** 2 + (y - NOSE[1]) ** 2 + (z - NOSE[2]) ** 2, 15));
    c.lerp(DARK, ss(12, 6, Math.hypot((ax - NOSE[0]) * 0.95, (y - NOSE[1]) * 0.85, z - NOSE[2] + 1)));
    if (upper && y < 99 && z < -170) c.lerp(GUM, ss(20, 15, ax) * ss(-246, -238, z));
    c.lerp(DEEP, 0.7 * ss(23, 17, Math.hypot(ax - EYE[0] - 6, y - EYE[1], z - EYE[2])));
  };
}
/** Углы вокруг оси: у ноздрей и глаз гуще. */
const turns = (half: readonly number[]) => [...half, ...half.slice(0, -1).reverse().map((a) => 360 - a)];

export function hideOf(f: Beast, fp: boolean, back: Back) {
  const us = fp ? [0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4, 2.7, 3, 3.3, 3.65, 4, 4.35, 4.7, 5, 5.25, 5.5, 5.75, 6, 6.25, 6.5, 6.8, 7.2, 7.7, 8.2, 8.7, 9.1, 9.5, 10] : [0, 0.8, 1.7, 2.6, 3.4, 4.1, 4.7, 5.1, 5.6, 6.1, 6.7, 7.5, 8.4, 9.2, 10];
  const dome = fp ? [7, 14, 21, 28, 34, 40, 47, 55, 64, 76, 90] : [12, 24, 36, 50, 68, 90];
  const round = turns(fp ? [0, 10, 20, 30, 40, 50, 60, 69, 78, 87, 97, 107, 118, 130, 143, 160, 180] : [0, 20, 40, 58, 74, 90, 108, 130, 155, 180]);
  const inMouth = (p: THREE.Vector3) => { const m = back(q.copy(p)); return m.y < 101 && m.z < -165 && m.z > -244 ? 0.35 : -1; };
  f.on(ON_HEAD, () => f.add(once(`head${fp}`, () => hide(HEAD, HEAD_CUTS, us, dome, round)), COAT, 0, 0, 0, { ...FUR, tint: coat(back), shade: inMouth }));
  f.on(B.jaw, () => {
    const paint = coat(back, false), cuts = fp ? [0, 0.6, 1.2, 1.7, 2.2, 2.6, 3, 3.5, 4] : [0, 1, 2, 3, 4];
    f.add(once(`jaw${fp}`, () => hide(JAW, JAW_CUTS, cuts, fp ? [12, 24, 36, 50, 65, 78, 90] : [25, 50, 75, 90], turns(fp ? [0, 10, 20, 30, 42, 54, 66, 78, 90, 104, 120, 138, 158, 180] : [0, 18, 38, 60, 85, 115, 148, 180]))), COAT, 0, 0, 0, { ...FUR, shade: (p) => (back(q.copy(p)).y > 90 ? 0.3 : -1), tint: (p, c) => {
      paint(p, c); const m = back(q.copy(p)); c.lerp(GUM, ss(14.5, 12, Math.abs(m.x)) * ss(88, 92, m.y) * ss(-238, -230, m.z));
    } });
  });
}

export function mouthOf(f: Beast, fp: boolean) {
  // Резцы дугой, вразнобой; один золотой
  const row = (up: boolean) => {
    const n = up ? 6 : 6, cy = up ? 98 : 89, cz = up ? -234 : -225, R = up ? 18.5 : 15.5;
    for (let i = 0; i < n; i++) {
      const a = ((i - (n - 1) / 2) * (up ? 25 : 24) * Math.PI) / 180, k = 1 - 0.3 * Math.abs(a), w = (up ? 9.4 : 7.4) * k, h = (up ? 17 : 13) * (0.9 + 0.1 * k), x = Math.sin(a) * R, z = cz - Math.cos(a) * R * 0.92, gold = up && i === 1;
      f.box(w * MM, h * MM, 5.4 * MM, 2 * MM, gold ? '#f0b230' : TOOTH, x * MM, (cy - (up ? h * 0.36 : -h * 0.36)) * MM, z * MM, { rx: up ? 0.16 : -0.1, ry: -a, rz: (dice(i, up ? 1 : 2) - 0.5) * 0.16, rough: gold ? 0.2 : 0.24, metal: gold ? 0.9 : 0, tex: 'none', wear: 0, seg: fp && up ? 2 : 1, ao: 0, tint: (p, c) => { c.lerp(c1.set('#c98f45'), gold ? 0 : 0.5 * (up ? ss(88, 97, p.y / MM) : ss(95, 87, p.y / MM))); } });
    }
  };
  f.on(B.head, () => row(true)); f.on(B.jaw, () => row(false));
  // Темнота в глубине пасти: видна, только когда она распахнута
  f.on(B.head, () => f.ball(MM, '#4a0f18', 0, 92 * MM, -138 * MM, { sx: 16, sy: 15, sz: 38, rough: 0.35, tex: 'none', ao: 0.55 }, fp ? 12 : 8));
  // Язык лежит в корытце и свешивается через губу на сторону хозяина
  const path: V3[] = [[0, 91, -150], [-3, 92, -180], [-9, 95, -206], [-18, 98, -224], [-29, 93, -235], [-35, 78, -240], [-37, 60, -238]];
  f.on((x, y, z) => { const t = ss(-206, -230, z) * (x < -8 ? 1 : 0.4); return [[B.jaw, 0.001], [B.tongue, 1 - t], [B.tip, t]]; }, () => f.add(lock(path, (t) => 11.5 * Math.sqrt(Math.max(0, 1 - ss(0.72, 1, t) ** 2)) + 0.05, (t) => 3.4 * Math.sqrt(Math.max(0, 1 - ss(0.8, 1, t) ** 2)) + 0.05, [0.94, 0.05, 0.35], fp ? 11 : 7, fp ? 8 : 6), '#e8637c', 0, 0, 0, { rough: 0.22, tex: 'grain', texK: 0.5, wear: 0, ao: 0.05, tint: (p, c) => { c.lerp(c1.set('#b23350'), 0.5 * ss(-190, -150, p.z / MM)); } }));
}

/** Глаз смотрит вдоль +Z своего узла; радужка и зрачок — отдельные кольца, края резкие. */
export function eyesOf(f: Beast, fp: boolean) {
  const cap = (r: number, a0: number, a1: number, m: number, n: number) => sheet((u, v) => { const a = a0 + (a1 - a0) * u, b = v * Math.PI * 2; return [Math.cos(b) * Math.sin(a) * r, Math.sin(b) * Math.sin(a) * r, Math.cos(a) * r]; }, m, n);
  const wet: Opt = { rough: 0.1, tex: 'none', wear: 0, ao: 0 };
  for (const s of [-1, 1]) f.on(s < 0 ? B.eyeL : B.eyeR, () => f.at(EYE[0] * s * MM, EYE[1] * MM, EYE[2] * MM, { ry: (Math.PI / 2 + EYE_TILT) * s }, () => {
    // Правый глаз хозяин видит редко
    const R = EYE_R, n = fp ? (s < 0 ? 24 : 14) : 12, inv = f.pre!.clone().invert();
    f.add(cap(R, 0.52, 2.3, fp ? 7 : 5, n), '#e9e1d2', 0, 0, 0, { ...wet, rough: 0.2, tint: (p, c) => { q.copy(p).applyMatrix4(inv); c.lerp(c1.set('#d99482'), 0.6 * ss(1.1, 1.9, Math.acos(q.z / q.length()))); } });
    f.add(cap(R + 0.25, 0.44, 0.56, 1, n), '#2a0f08', 0, 0, 0, wet);
    f.add(cap(R + 0.35, 0.25, 0.45, fp ? 2 : 1, n), '#c8741f', 0, 0, 0, { ...wet, glow: 0.12, tint: (p, c) => { const y = q.copy(p).applyMatrix4(inv).y / MM / 7; c.lerp(c1.set('#ffb648'), 0.7 * ss(0.3, -0.9, y)); } });
    f.add(cap(R + 0.55, 0, 0.27, 1, n), '#0b0507', 0, 0, 0, wet);
    // Блики: большой и малый — взгляд сразу живой
    for (const [a, b, r] of [[0.19, 0.22, 2.5], [-0.17, -0.2, 1.3]] as const) f.at(Math.sin(a) * R * MM, Math.sin(b) * R * MM, Math.cos(a) * Math.cos(b) * (R + 0.7) * MM, { dir: [Math.sin(a), Math.sin(b), 1] }, () => f.add(new THREE.CircleGeometry(r * MM, fp ? 10 : 6), '#ffffff', 0, 0, 0, { glow: 0.9, tex: 'none', ao: 0 }));
  }));
  // Мясистые уголки глаз прячут стык век
  f.on(B.head, () => { for (const s of [-1, 1]) for (const k of [-1, 1]) f.ball(4.6 * MM, '#7d4424', (EYE[0] * s + Math.sin(EYE_TILT) * s * k * 18 - s * 1.2) * MM, EYE[1] * MM, (EYE[2] + Math.cos(EYE_TILT) * k * 18) * MM, { ...FUR, sz: 1.3, ao: 0.1 }, fp && s < 0 ? 7 : 6); });
  // Веки: доли сферы на оси вдоль морды; в покое верхнее приоткрыто на 40°
  const lid = (s: number, from: number, to: number, r: number) => sheet((u, v) => { const a = ((from + (to - from) * u) * Math.PI) / 180, b = (v - 0.5) * Math.PI * 0.98; return [Math.cos(b) * Math.cos(a) * r * s, Math.cos(b) * Math.sin(a) * r, Math.sin(b) * r]; }, fp ? 6 : 4, fp && s < 0 ? 12 : 7, s < 0 !== to < from);
  for (const s of [-1, 1]) for (const up of [true, false]) f.on(up ? (s < 0 ? B.lidL : B.lidR) : s < 0 ? B.lowL : B.lowR, () => f.at(EYE[0] * s * MM, EYE[1] * MM, EYE[2] * MM, { ry: EYE_TILT * s }, () => {
    const a0 = up ? 40 : -46, a1 = up ? 182 : -150, r = EYE_R + (up ? 1.9 : 1.6), e = (a0 * Math.PI) / 180;
    f.add(lid(s, a0, a1, r), up ? '#7a4020' : '#8a4c29', 0, 0, 0, { ...FUR, ao: 0 });
    const edge = Array.from({ length: 9 }, (_, i) => { const b = (i / 8 - 0.5) * Math.PI * 0.96; return [Math.cos(b) * Math.cos(e) * (r - 0.2) * s * MM, Math.cos(b) * Math.sin(e) * (r - 0.2) * MM, Math.sin(b) * (r - 0.2) * MM]; });
    f.hose(edge, (up ? 1.7 : 1.3) * MM, up ? '#2e1510' : '#6e3524', { rough: 0.4, tex: 'none', ao: 0, rad: fp ? 5 : 4 }, fp && s < 0 ? 10 : 6);
    if (up) for (let i = 0; i < (fp ? 6 : 4); i++) { // Ресницы
      const b = ((i + 0.5) / (fp ? 6 : 4) - 0.5) * 2.1, x = Math.cos(b) * Math.cos(e) * r * s, y = Math.cos(b) * Math.sin(e) * r, z = Math.sin(b) * r;
      f.add(lock([[x, y, z], [x * 1.35 + s * 2, y * 1.15 + 1, z * 1.25], [x * 1.55 + s * 4, y * 1.6 + 6, z * 1.5]], (t) => 1.5 * (1 - t) + 0.1, (t) => 0.9 * (1 - t) + 0.1, [0, 0, 1], 4, 5), '#1b0d0d', 0, 0, 0, { rough: 0.5, tex: 'none', wear: 0, ao: 0 });
    }
  }));
}

export function earsOf(f: Beast, fp: boolean, back: Back) {
  const H = 90, W = 23, c2 = new THREE.Color(COAT);
  for (const s of [-1, 1]) f.on(s < 0 ? B.earL : B.earR, () => f.at(EAR[0] * s * MM, (EAR[1] - 5) * MM, EAR[2] * MM, { ry: -0.95 * s + Math.PI, rz: 0.2 * s }, () => {
    // Свёрнутый лист: у корня трубочка, выше раскрыт, кончик загнут внутрь
    const wide = (t: number) => W * (0.2 + 0.8 * Math.sin(Math.min(1, t * 1.9) * Math.PI * 0.5) ** 1.3) * Math.sqrt(Math.max(0, 1 - ss(0.36, 1.01, t) ** 1.15)), wrap = (t: number) => 6.2 - 4 * ss(0.02, 0.5, t) - 0.7 * ss(0.5, 1, t);
    const at = (r: number) => (u: number, v: number): V3 => { const t = u ** 0.9, w = wide(t) + r * Math.min(1, (1.03 - t) * 6), a = (v - 0.5) * wrap(t); return [Math.sin(a) * w, t * H, -Math.cos(a) * w * 0.85 + W * 0.42 * ss(0, 0.45, t) + 9 * t * t]; };
    const inv = f.pre!.clone().invert(), tip = (p: THREE.Vector3, c: THREE.Color) => { c.lerp(DEEP, 0.85 * ss(EAR[1] + 40, EAR[1] + 74, back(q.copy(p)).y)); };
    f.add(sheet(at(1.6), fp ? 9 : 6, fp ? 10 : 7), COAT, 0, 0, 0, { ...FUR, ao: 0, tint: tip });
    // Внутри: розовое дно, к краю — шерсть
    f.add(sheet(at(0), fp ? 9 : 6, fp ? 10 : 6, true), '#c06a5c', 0, 0, 0, { rough: 0.62, tex: 'brushed', texK: 0.5, wear: 0, ao: 0, tint: (p, c) => { q.copy(p).applyMatrix4(inv); const t = q.y / MM / H, x = Math.abs(q.x) / MM / Math.max(2, wide(t)); c.lerp(DARK, 0.6 * ss(0.4, 0, x) * ss(0.75, 0.1, t)).lerp(c2, ss(0.72, 0.96, x)).lerp(c1.set('#e8a58f'), 0.45 * ss(0.3, 0.6, x) * ss(0.95, 0.7, x)); tip(p, c); } });
  }));
}

/** Грива-ирокез: пряди от чёлки до холки, каждая своей длины и своего разворота; яркие — цвета команды. */
export function maneOf(f: Beast, team: string, fp: boolean) {
  const crest = new THREE.CatmullRomCurve3(CREST.map((p) => new THREE.Vector3(...p))), n = fp ? 22 : 11, BONE = [B.fore, B.mane, B.mane2, B.mane3, B.mane4, B.mane5], team0 = new THREE.Color(team).multiplyScalar(0.45);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), p = crest.getPointAt(t), d = crest.getTangentAt(t), up = [0, d.z, -d.y], k = Math.min(BONE.length - 1, Math.round(t * 5)), fore = i < (fp ? 3 : 2), low = ss(0.45, 1, t), tight = p.z < -14 && !fore ? 0.35 : 1;
    for (const x of fp ? [-1, 0, 1] : [-0.6, 0.6]) {
      if (fp && x && !fore && p.z < -24) continue; // между ушами тесно: только середина
      const j = i * 3 + x, r = (m: number) => dice(j, m) - 0.5, L = (fore ? 46 : 56 - 12 * low) * (1 - 0.14 * Math.abs(x)) * (1 + 0.42 * r(5)), base = stick(HEAD, [x * 7 * (0.45 + 0.55 * tight), p.y, p.z + r(9) * 6], -4.5), hot = fp ? [1, 18, 32, 44, 58].includes(j) : j === 0.4 || j === 12.6 || j === 21.6;
      const e = (u: number, along: number, side: number): V3 => [base[0] + side, base[1] + up[1] * u + d.y * along, base[2] + up[2] * u + d.z * along], bend = (r(1) * 16 - 6 - 14 * low) * tight;
      // Чёлка валится вперёд на лоб; остальное торчит вверх, а ниже по шее заваливается назад и к хозяину
      const path: V3[] = fore ? [[base[0], base[1], base[2]], [base[0] + x * 4, base[1] + L * 0.42, base[2] - 4], [base[0] + x * 8 + bend * 0.5, base[1] + L * 0.38, base[2] - L * 0.45], [base[0] + x * 12 + bend, base[1] - 2 + 6 * dice(j, 3), base[2] - L * 0.86]] : [e(0, 0, 0), e(L * 0.4, 1, x * 3 * tight), e(L * 0.76, L * (0.12 + 0.1 * low), x * 5 * tight + bend * 0.35), e(L * (0.98 - 0.16 * low), L * (0.34 + 0.2 * low + 0.24 * r(2)), x * 7 * tight + bend)];
      const w = (4.4 + 2.6 * dice(j, 4)) * (fp ? 1 : 1.5), a = r(7) * 1.9 + 0.5;
      f.on(BONE[k], () => f.add(lock(path, (u) => w * (0.8 + 0.5 * u) * (1 - u ** 2.2) + 0.1, (u) => 3.4 * (1 - u ** 1.6) + 0.1, fore ? [1, 0, 0] : [Math.cos(a), d.y * Math.sin(a), d.z * Math.sin(a)], fp ? 5 : 4, fp ? 5 : 4), hot ? team : HAIR, 0, 0, 0, { rough: 0.44, tex: 'brushed', texK: 0.9, texS: 0.35, wear: 0, glow: hot ? 0.2 : 0, tint: (v, c) => { const m = Math.min(1, Math.hypot(v.x / MM - base[0], v.y / MM - base[1], v.z / MM - base[2]) / L); hot ? c.lerp(team0, 0.7 * (1 - m)) : c.lerp(c1.set('#7a4630'), (0.12 + 0.5 * dice(j, 6)) * m); } }));
    }
  }
}

export function bridleOf(f: Beast, team: string, fp: boolean) {
  const o: Opt = { rough: 0.5, tex: 'grain', texK: 0.8, wear: 0.3 }, belt = (name: string, pts: readonly V3[], w: number, h: number, n: number, loop = false) => once(`${name}${fp}`, () => strap(HEAD, pts, w, h, fp ? n : Math.ceil(n * 0.45), loop));
  f.on(ON_HEAD, () => {
    // Нахрапник, налобник, нащёчный и затылочный ремни
    f.add(belt('nose', [[0, 156, -176], [-22, 144, -176], [-29, 122, -176], [-24, 101, -174], [0, 96, -172], [24, 101, -174], [29, 122, -176], [22, 144, -176]], 10, 2.2, 30, true), LEATHER, 0, 0, 0, o);
    for (const s of [-1, 1]) f.add(belt(`cheek${s}`, [[s * 27, 112, -176], [s * 34, 118, -140], [s * 38, 128, -98], [s * 38, 152, -62], [s * 28, 176, -50], [s * 10, 188, -46]], 8.5, 2, 20), LEATHER, 0, 0, 0, o);
    f.add(belt('brow', [[-37, 158, -62], [-28, 180, -70], [0, 188, -74], [28, 180, -70], [37, 158, -62]], 9, 1.4, 16), team, 0, 0, 0, { ...o, rough: 0.42 });
    f.add(belt('throat', [[-37, 150, -54], [-35, 110, -38], [-22, 80, -48], [0, 72, -58], [22, 80, -48], [35, 110, -38], [37, 150, -54]], 7, 1.8, 24), LEATHER, 0, 0, 0, o);
  });
  // Подшёрсток под гривой: из него растут пряди
  f.on(ON_HEAD, () => f.add(belt('crest', CREST, 19, 1.2, 18), HAIR, 0, 0, 0, { rough: 0.7, tex: 'brushed', wear: 0, ao: 0.3 }));
  for (const s of [-1, 1]) f.on(B.head, () => {
    const near = fp && s < 0, at = (p: number[], lift: number) => { const r = stick(HEAD, p, lift); return r.map((v) => v * MM) as [number, number, number]; };
    const ring = at([s * 30, 108, -176], 2.5), rose = at([s * 38, 157, -58], 1.5);
    f.at(...ring, { dir: [s, -0.1, -0.12] }, () => { f.torus(11 * MM, 2.3 * MM, BRASS, 0, 0, 0, { ...GOLD }, near ? 20 : 12, near ? 7 : 5); f.drum(4.4 * MM, 5 * MM, BRASS, 0, 9 * MM, 0, GOLD, near ? 10 : 7); });
    f.at(...rose, { dir: [s, 0.25, 0.1] }, () => { f.lathe([[8.6 * MM, -1.5 * MM], [8.6 * MM, 1 * MM], [7 * MM, 2.6 * MM], [4.6 * MM, 2 * MM]].reverse(), BRASS, 0, 0, 0, { rough: 0.42, metal: 0.65, tex: 'none' }, near ? 18 : 10); f.ball(5 * MM, team, 0, 0, 1 * MM, { rough: 0.3, glow: 0.25, tex: 'none' }, near ? 9 : 6); });
  });
  // Тавро на шее, где его видно хозяину
  f.on(ON_HEAD, () => { for (const s of fp ? [-1] : [-1, 1]) f.add(once(`brand${s}${fp}`, () => patch(HEAD, [s * 30, 116, 2], [0, -0.12, 0.99 * -s], [0, 0.99, 0.12], 33, 33, fp ? 6 : 4, fp ? 0.35 : 1.3)), COAT, 0, 0, 0, { cell: BRAND, clear: true, glow: FX.engrave + 1.2, rough: 0.6, tex: 'none', ao: 0 }); });
  // Бирка на кольце под щекой, лицом к хозяину
  f.on(B.tag, () => { for (const s of fp ? [-1] : [-1, 1]) f.at(34 * s * MM, 104 * MM, -98 * MM, { ry: (Math.PI / 2) * s }, () => {
    f.torus(5 * MM, 1.3 * MM, BRASS, 0, 0, 5 * MM, GOLD, fp ? 12 : 8, 4);
    f.plate(46 * MM, 21 * MM, 2.4 * MM, 5 * MM, '#ffc95e', 0, -15 * MM, 5 * MM, { rough: 0.3, metal: 0.35, tex: 'brushed', texK: 0.5, bevel: 0.0008, ao: 0 });
    f.decal(TAG, 44 * MM, 20 * MM, '#ffc95e', 0, -15 * MM, 6.35 * MM, { glow: FX.engrave + 1.4, metal: 0.35, rough: 0.3, tex: 'none', ao: 0 });
  }); });
}

export function handleOf(f: Beast, fp: boolean) {
  f.on(B.base, () => {
    grip(f, '#4a2417', '#1d0f0d', { fine: fp, accent: BRASS });
    // Рама под шеей
    f.slab([[0.033, 0.046], [0.04, 0.06], [-0.087, 0.06], [-0.094, 0.054], [-0.088, 0.049], [-0.02, 0.046]], 0.031, fp ? 0.0025 : 0.001, '#34363f', 0, 0, 0, { ...STEEL, rough: 0.36, seg: 1 });
  });
  // Курок: кольцо-шпора
  f.on(B.hammer, () => f.slab([[0.036, 0.056], [0.046, 0.054], [0.052, 0.066], [0.066, 0.079], [0.066, 0.085], [0.056, 0.086], [0.045, 0.078], [0.038, 0.07]], 0.0095, fp ? 0.0016 : 0, BRASS, 0, 0, 0, { ...GOLD, seg: 1, holes: fp ? [Array.from({ length: 10 }, (_, i) => [0.0525 + Math.cos(i * 0.628) * 0.0035, 0.0765 + Math.sin(i * 0.628) * 0.0035])] : [] }));
}

/** Латунный воротник, из которого растёт шея. */
export function collarOf(f: Beast, team: string, fp: boolean) {
  f.on(B.base, () => {
    const loop = (k: number, y: number) => Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [Math.cos(a) * 0.0285 * k, y, Math.sin(a) * 0.0415 * k]; });
    f.hose(loop(1.02, 0.064), 0.0042, BRASS, { ...GOLD, closed: true, rad: fp ? 6 : 5 }, fp ? 24 : 14);
    f.hose(loop(1.0, 0.0705), 0.0022, team, { rough: 0.35, closed: true, rad: 4, glow: 0.15 }, fp ? 24 : 12);
  });
}
