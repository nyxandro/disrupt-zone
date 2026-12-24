/** Чьи это руки: у каждого героя своя кисть, рукав и мелочи. Форма — shape.ts, краски — skinPaint.ts, ткань — cloth.ts. */
import * as THREE from 'three';
import type { HeroDef } from '../../../shared/heroes';
import { bevelBox, drum, latheZ, mix, ring } from '../models/forge';
import { ArmBuilder, GILT } from './builder';
import { bareFore, dye, foreBind, foreV, Folds, fleece, FW, FX0, knit, onFore, poplin, profile, rib, seam, stitches, STITCH, tube, twill, weave, type Row } from './cloth';
import type { Paint } from './paint';
import { clayPaint, finPaint } from './strangePaint';
import { buildDroid, droidHand, droidPaint } from './droid';
import { boneOf, buildHand, planar, TEX, type Digit, type HandPlan } from './shape';
import { fleshOf, paintFlesh, rgba, tone, type Flesh } from './skinPaint';
import { armband, CELLS, drawCell, fingerRing, label, nails, patch, strap, watch, wrap, wristband } from './trinkets';

export interface ArmPlan {
  hand: HandPlan;
  /** Множитель сгиба: роботы и плавники гнутся меньше. */
  curl: number;
  /** Ворс ткани на просвет и цвет подкожного света. */
  fuzz: number; glowUnder: string;
  base: string; rough: number;
  build(b: ArmBuilder, digits: readonly Digit[], team: string): void;
  paint(p: Paint, digits: Digit[]): void;
}

/** Человеческая кисть: r — толщина пальцев, len — длина, wide — ширина ладони. */
const human = (o: { r?: number; len?: number; wide?: number; thick?: number; bony?: number; wrist?: [number, number] }): HandPlan => {
  const r = o.r ?? 1, L = o.len ?? 1, w = o.wide ?? 1, one = (x: number, y: number, z: number, rad: number, len: [number, number, number], lean: number, pose: number, thumb = false) => ({ at: [x, y * w, z] as const, r: rad * r, len: [len[0] * L, len[1] * L, len[2] * L] as const, lean, pose, thumb });
  return { web: 0.021, thick: o.thick ?? 1, bony: o.bony ?? 0.5, wrist: o.wrist ?? [0.0172, 0.0245], shape: 'flesh', digits: [
    one(0.001, 0.0335, -0.087, 0.0111, [0.043, 0.027, 0.0235], 0.07, 0), one(0.003, 0.0112, -0.091, 0.0113, [0.047, 0.03, 0.0245], 0.015, 1), one(0.002, -0.0112, -0.087, 0.0108, [0.0435, 0.0285, 0.024], -0.04, 2),
    one(-0.002, -0.0322, -0.079, 0.0097, [0.0345, 0.022, 0.0215], -0.11, 3), one(-0.007, 0.0225, -0.024, 0.0123, [0.04, 0.032, 0.0275], 0, 0, true)] };
};
/** Профиль рукава от изнанки манжеты к плечу. lip — где край, cuff — длина манжеты, tight — радиус у кисти. */
const sleeveRows = (lip: number, cuff: number, tight: number, body: number, thick = 0.0032, puff = 1): Row[] => [
  { z: lip + 0.03, r: tight - thick, v: lip + 0.02, ao: 0.25, fold: 0 }, { z: lip + 0.004, r: tight - thick, v: lip + 0.006, ao: 0.45, fold: 0 }, { z: lip, r: tight - thick * 0.45, fold: 0 }, { z: lip + 0.0025, r: tight + thick * 0.25, fold: 0 },
  { z: lip + cuff * 0.45, r: tight + thick * 0.45, fold: 0 }, { z: lip + cuff - 0.003, r: tight + thick * 0.3, fold: 0 }, { z: lip + cuff, r: tight - thick * 0.1, fold: 0, ao: 0.62 }, { z: lip + cuff + 0.0045, r: tight + thick * (0.9 + puff), fold: 0.7 },
  { z: lip + cuff + 0.013, r: tight + (body - tight) * 0.6 }, { z: lip + cuff + 0.022, r: tight + (body - tight) * 0.72 }, { z: lip + cuff + 0.033, r: tight + (body - tight) * 0.82 }, { z: lip + cuff + 0.046, r: tight + (body - tight) * 0.9 }, { z: lip + cuff + 0.062, r: body * 0.985 }, { z: lip + cuff + 0.082, r: body }, { z: lip + cuff + 0.106, r: body },
  { z: 0.19, r: body }, { z: 0.25, r: body * 0.98 }, { z: 0.305, r: body * 0.99 }, { z: 0.335, r: body * 1.01 }, { z: 0.365, r: body * 1.02 }, { z: 0.42, r: body * 1.05 }, { z: 0.65, r: body * 1.15 }].filter((r, i, a) => !i || i < 14 || r.z > a[14].z + 0.012);
const fleshNails = (color: string, long = 0): Flesh['nails'] => ({ color, bed: tone(color, 0.93, 1.05), long, gloss: 0.24 });

/** Вязаный узор по петлям: строки снизу вверх, точка — фон. */
function fairIsle(p: Paint, z0: number, art: readonly string[], ink: Record<string, string>) {
  const w = art[0].length, y0 = Math.round(foreV(z0) / STITCH.h) * STITCH.h;
  art.forEach((row, j) => { for (let c = 0; c < FW / STITCH.w; c++) { const k = ink[row[c % w]]; if (k) { p.g.fillStyle = k; p.g.fillRect(FX0 + c * STITCH.w, y0 + j * STITCH.h, STITCH.w, STITCH.h); } } });
}
const DEER = ['x.x.x.x.x.x.x.x.', '.x.x.x.x.x.x.x.x', '................', '..a...a.........', '..a.a.a.....s...', '...aaa.....sss..', '....aaa.....s...', '....a...........', '...aaaaaaaa.....', '...aaaaaaaaa....', '...aaaaaaaaa..s.', '...aaaaaaaa..sss', '...a.a..a.a...s.', '...a.a..a.a.....', '...a.a..a.a.....', '................', 'r.r.r.r.r.r.r.r.', '.r.r.r.r.r.r.r.r'];

const plans = new Map<string, ArmPlan>();
/** Чертёж рук героя: один на всю игру, поэтому и вылепленная кисть, и складки рукава второй раз не считаются. */
export function armOf(h: HeroDef): ArmPlan { let p = plans.get(h.key); if (!p) plans.set(h.key, p = draft(h)); return p; }
function draft(h: HeroDef): ArmPlan {
  const { skin, main, accent } = h.colors;
  switch (h.key) {
    case 'ilon': {
      const flesh = fleshOf(skin, 0.84), half = profile([[0.02, 0.0172], [0.06, 0.0195], [0.12, 0.0275], [0.19, 0.0335], [0.26, 0.0345], [0.33, 0.034], [0.45, 0.041], [0.66, 0.046]], [[0.02, 0.0245], [0.06, 0.0258], [0.12, 0.031], [0.19, 0.036], [0.26, 0.0365], [0.33, 0.0355], [0.45, 0.0425], [0.66, 0.047]]);
      return { hand: human({}), curl: 1, fuzz: 0.8, glowUnder: '#ff5230', base: flesh, rough: 0.5,
        build(b, d, team) {
          const hb = buildHand(b, this.hand); nails(b, d, 0.0004);
          bareFore(b, hb.cuff, half, 0.44, b.side < 0 ? { u0: 0.5, u1: 1 } : { u0: 0, u1: 0.5 });
          // Короткий рукав чёрной футболки, повязка под ним
          tube(b, [{ z: 0.41, r: 0.043, v: 0.28, ao: 0.3 }, { z: 0.394, r: 0.0445, v: 0.27, ao: 0.6 }, { z: 0.39, r: 0.047, v: 0.27 }, { z: 0.4, r: 0.049, v: 0.27 }, { z: 0.5, r: 0.052, v: 0.27 }, { z: 0.65, r: 0.055, v: 0.27 }], { seg: 14, tint: [0.05, 0.055, 0.075] });
          armband(b, team, 0.205, 0.0375, 0.93);
          if (b.side < 0) watch(b, 0.036, 0.0205, 0.0262, { band: '#ffc531', case: '#ffd76a', face: CELLS.a, look: GILT, round: true, glow: 1.1, links: true });
          else { // Барский перстень с иксом и чёрный титановый браслет
            const at = fingerRing(b, d[3], 0.026, '#ffc531', 0.0055); b.add(bevelBox(0.0125, 0.0045, 0.0125, 0.0016), '#ffc531', 0, 0.0106, 0, () => [boneOf(3, 0), 1], GILT, at);
            for (const s of [-1, 1]) b.add(bevelBox(0.0022, 0.002, 0.0115, 0.0005), '#1b1a2b', 0, 0.0132, 0, () => [boneOf(3, 0), 1], { ry: s * 0.75, rough: 0.35 }, at);
            wristband(b, '#22242c', 0.034, 0.0196, 0.0258, 0.0075, 0.0022, { rough: 0.3, metal: 0.6 }); b.add(bevelBox(0.0036, 0.013, 0.0095, 0.001), accent, 0.0214, 0, 0.034, onFore, { rough: 0.3 });
          }
        },
        paint(p, d) {
          paintFlesh(p, d, { skin: flesh, nails: fleshNails(tone('#f2b9a6', 0.9)), age: 0.35, seed: 11 });
          foreFlesh(p, flesh, 0.4, 11);
          // Правая — ракета на Марс, левая — обещания
          ink(p, 0.13, 0.13, (g) => { g.rotate(Math.PI); rocketInk(g); });
          ink(p, 0.63, 0.14, (g) => { g.rotate(-Math.PI / 2); label(g, 'НА МАРС', 0, -17, 27, '#26303f'); label(g, 'В СЛЕД. ГОДУ', 0, 9, 17, '#26303f'); g.strokeStyle = '#8c3a34'; g.lineWidth = 3; g.beginPath(); g.moveTo(-62, 10); g.lineTo(62, 8); g.stroke(); label(g, 'ТОЧНО', 0, 32, 19, '#8c3a34'); });
          drawCell(p, CELLS.a, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 6, w / 2, w / 2, w / 2); q.addColorStop(0, '#5df3ff'); q.addColorStop(1, '#0d8fb0'); g.fillStyle = q; g.fillRect(0, 0, w, w); g.strokeStyle = '#04303c'; g.lineWidth = 4; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 44, w / 2 + Math.sin(a) * 44); g.lineTo(w / 2 + Math.cos(a) * 53, w / 2 + Math.sin(a) * 53); g.stroke(); } g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2, w / 2); g.lineTo(w / 2 + 6, w / 2 - 32); g.moveTo(w / 2, w / 2); g.lineTo(w / 2 + 24, w / 2 + 12); g.stroke(); label(g, 'X', w / 2, w * 0.76, 20, '#04303c'); });
        } };
    }
    case 'altush': {
      const flesh = fleshOf(skin, 0.86), wool = tone(main, 0.86), folds = new Folds(21, { amp: 0.0032, soft: 0.0085, count: 15, cuff: 0.058, calm: [0.5, 0.118, 0.09, 0.024] });
      return { hand: human({ r: 0.96, len: 1.03, wide: 0.98, bony: 0.55 }), curl: 1, fuzz: 1.6, glowUnder: '#ff5a36', base: flesh, rough: 0.52,
        build(b, d, team) {
          buildHand(b, this.hand); nails(b, d, 0.0002); tube(b, sleeveRows(0.022, 0.03, 0.0315, 0.0435, 0.0036), { folds }); armband(b, team, 0.168, 0.0455, 0.9, folds);
          if (b.side > 0) { wristband(b, '#0e8f72', 0.0135, 0.0206, 0.0282, 0.0125, 0.0022, { rough: 0.6 }); patch(b, CELLS.a, 0.33, 0.0135, 0.2, 0.0105, 0.0308, 0.735, { glow: 1.6, rough: 0.5 }, undefined, false); }
          patch(b, CELLS.b, 0.5, 0.118, 0.11, 0.032, 0.0432, 0.9, { rough: 0.8 }, folds);
        },
        paint(p, d) {
          paintFlesh(p, d, { skin: flesh, nails: fleshNails(tone('#f4c3ae', 0.9)), age: 0.2, freckles: '#a8613c', seed: 5 });
          // Недели до AGI отмечает ручкой прямо на руке
          const g = p.g; g.save(); g.strokeStyle = rgba('#2c4fae', 0.72); g.lineWidth = 2.4; g.lineCap = 'round'; for (let n = 0; n < 2; n++) { for (let i = 0; i < 4; i++) { const [x, y] = planar(0.012 - n * 0.015 - i * 0.0023, -0.036 - n * 0.002); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2 - i, y + 24 + (i % 2) * 3); g.stroke(); } const [x, y] = planar(0.0135 - n * 0.015, -0.0415 - n * 0.002); g.beginPath(); g.moveTo(x + 4, y - 6); g.lineTo(x - 38, y + 9); g.stroke(); } g.restore();
          dye(p, 0, 0.34, wool); folds.paint(p, 0.052, 0.34, 1);
          weave(p, 0, 0.0535, rib(32, 0.0011), 0.95); weave(p, 0.0535, 0.34, knit(0.0011), 0.95); dyeRib(p, 0, 0.0535, tone(wool, 0.86));
          // Косы по бокам, как на свитере
          for (const u of [0.25, 0.75, 0.5]) for (let i = 0; i < 17; i++) for (const s of [-1, 1]) { const x = FX0 + u * FW, y = foreV(0.06) + i * 48; p.groove([[x - s * 26, y], [x - s * 14, y + 14], [x + s * 14, y + 34], [x + s * 26, y + 48]], s > 0 ? 10 : 9, s > 0 ? -0.0017 : -0.0011, 0.1); }
          drawCell(p, CELLS.a, (c, w, hh) => { c.fillStyle = '#07231d'; c.fillRect(0, 0, w, hh); label(c, 'AGI', w / 2, hh * 0.32, 40, '#4dffc9'); label(c, '2 НЕД.', w / 2, hh * 0.72, 30, '#ffd23f', w - 10); });
          drawCell(p, CELLS.b, (c, w, hh) => { c.fillStyle = '#0c7f64'; c.fillRect(0, 0, w, hh); c.strokeStyle = '#d6fff2'; c.lineWidth = 4; c.setLineDash([9, 6]); c.strokeRect(8, 8, w - 16, hh - 16); label(c, 'AGI', w / 2, hh * 0.4, 40, '#ffffff'); label(c, 'СКОРО', w / 2, hh * 0.72, 22, '#ffffff'); });
        } };
    }
    case 'valera': {
      const flesh = fleshOf(skin, 0.86), pink = tone(main, 0.9), folds = new Folds(33, { amp: 0.0042, soft: 0.0075, count: 20, cuff: 0.052, gather: 0.0011, calm: [0.5, 0.112, 0.12, 0.042] });
      return { hand: human({ r: 0.98, len: 1.02, bony: 0.6 }), curl: 1, fuzz: 1.5, glowUnder: '#ff5230', base: flesh, rough: 0.52,
        build(b, d, team) {
          buildHand(b, this.hand); nails(b, d, 0.0006); for (const f of d) glove(b, f);
          tube(b, sleeveRows(0.012, 0.037, 0.031, 0.046, 0.0036, 1.4), { folds }); armband(b, team, 0.175, 0.048, 0.9, folds);
          patch(b, CELLS.wide, 0.5, 0.112, 0.16, 0.062, 0.0455, 0.9, { rough: 0.45 }, folds);
          if (b.side < 0) for (const [i, c] of ['#22d3ee', '#ffd23f', accent].entries()) wristband(b, c, 0.0075 - i * 0.0042, 0.0212, 0.0288, 0.0036, 0.002, { rough: 0.5, glow: i === 2 ? 0.9 : 0.15 });
        },
        paint(p, d) {
          paintFlesh(p, d, { skin: flesh, nails: { color: '#23202e', long: 0, gloss: 0.16, polish: true, chipped: true }, age: 0.25, seed: 9 });
          glovePaint(p, d, accent);
          dye(p, 0, 0.34, pink); folds.paint(p, 0.046, 0.34, 1, '#5a0a3a'); weave(p, 0, 0.0485, rib(32, 0.0012), 0.92); weave(p, 0.0485, 0.34, fleece(0.00005), 0.9); dyeRib(p, 0, 0.0485, tone(pink, 0.8));
          stitches(p, 0.0535, tone(pink, 0.72)); seam(p, 0.02, 0.055, 0.33, tone(pink, 0.6)); seam(p, 0.92, 0.055, 0.33, tone(pink, 0.6));
          drawCell(p, CELLS.wide, (c, w, hh) => { c.fillStyle = '#1a1626'; c.fillRect(0, 0, w, hh); c.strokeStyle = accent; c.lineWidth = 6; c.strokeRect(9, 9, w - 18, hh - 18); label(c, '</vibe>', w / 2, hh * 0.45, 52, accent, w - 34); label(c, 'КОД НЕ ЧИТАЛ', w / 2, hh * 0.79, 19, '#ff8fcb'); });
          CELL_BUMP(p, CELLS.wide);
        } };
    }
    case 'palych': {
      const flesh = fleshOf(skin, 0.86), wool = tone(main, 0.92), red = '#a5282f', folds = new Folds(47, { amp: 0.0034, soft: 0.009, count: 14, cuff: 0.062 });
      return { hand: human({ r: 1.12, len: 0.98, wide: 1.11, thick: 1.1, bony: 0.8, wrist: [0.0195, 0.0275] }), curl: 0.98, fuzz: 1.8, glowUnder: '#ff4a28', base: flesh, rough: 0.58,
        build(b, d, team) {
          buildHand(b, this.hand); nails(b, d, 0.0011); tube(b, sleeveRows(0.027, 0.032, 0.0345, 0.0465, 0.004), { folds }); armband(b, team, 0.205, 0.0485, 0.9, folds);
          if (b.side > 0) wrap(b, d[0], [[0.0265, -0.0004], [0.0269, 0.0009], [0.034, 0.0011], [0.0445, 0.0009], [0.0449, -0.0004]], '#d99a6e'); // пластырь
          else { // Патч-корд вместо браслета, штекер торчит
            for (let i = 0; i < 3; i++) b.add(new THREE.TorusGeometry(1, 0.1, 5, 16), i === 1 ? '#ffd23f' : '#2f6fe0', 0, 0, 0.004 + i * 0.0058, foreBind, { rx: 0.07 * (i - 1), sx: 0.0215, sy: 0.0295, sz: 0.029, rough: 0.35 });
            b.add(bevelBox(0.0085, 0.012, 0.021, 0.0012), '#e8f1fa', 0.0235, 0.006, -0.006, foreBind, { rx: 0.35, rough: 0.12 }); for (let i = 0; i < 4; i++) b.add(bevelBox(0.0012, 0.0014, 0.007, 0), '#ffc531', 0.0278, 0.0025 + i * 0.0022, -0.0125, foreBind, { rx: 0.35, ...GILT }); b.add(bevelBox(0.0075, 0.0095, 0.012, 0.003), '#2f6fe0', 0.0235, 0.0005, 0.009, foreBind, { rx: 0.35, rough: 0.5 });
          }
        },
        paint(p, d) {
          paintFlesh(p, d, { skin: flesh, nails: { color: tone('#d9ab8c', 0.86), bed: tone('#c98d74', 0.86), long: 0.0004, gloss: 0.4 }, age: 1, hair: '#4c4238', seed: 23 });
          const g = p.g; g.save(); g.globalCompositeOperation = 'multiply'; // термопаста и пыль серверной
          for (const [y, z, w] of [[0.02, -0.03, 14], [-0.012, -0.104, 8], [0.03, -0.128, 7]]) { const [x, q] = planar(y, z); g.fillStyle = 'rgba(120,124,132,.55)'; g.beginPath(); g.ellipse(x, q, w, w * 0.45, 0.6, 0, 7); g.fill(); } g.restore();
          dye(p, 0, 0.34, wool); fairIsle(p, 0.082, DEER, { x: '#d8c08a', a: '#e4d3a4', r: '#b8323a', s: '#d8c08a' });
          folds.paint(p, 0.057, 0.34, 0.9); weave(p, 0.06, 0.34, knit(0.0013), 0.96); weave(p, 0, 0.06, rib(32, 0.0014), 0.95); dyeRib(p, 0, 0.06, red);
        } };
    }
    case 'snezhana': {
      const flesh = fleshOf(skin, 0.9), suit = tone(main, 0.84), folds = new Folds(58, { amp: 0.0026, soft: 0.0062, count: 16, cuff: 0.052 });
      return { hand: human({ r: 0.86, len: 1.06, wide: 0.91, thick: 0.92, bony: 0.45, wrist: [0.0152, 0.0215] }), curl: 1, fuzz: 0.7, glowUnder: '#ff5a48', base: flesh, rough: 0.44,
        build(b, d, team) {
          buildHand(b, this.hand); nails(b, d, 0.0125);
          tube(b, [{ z: 0.045, r: 0.0268, v: 0.008, ao: 0.4 }, { z: 0.028, r: 0.0268, v: 0.004, ao: 0.6 }, { z: 0.0255, r: 0.0282, v: 0.002 }, { z: 0.0275, r: 0.0297, v: 0.004 }, { z: 0.055, r: 0.0297, v: 0.02, ao: 0.6 }]);
          tube(b, sleeveRows(0.042, 0.012, 0.0332, 0.0432, 0.0026, 0.1), { folds }); armband(b, team, 0.172, 0.0452, 0.9, folds);
          for (let i = 0; i < 3; i++) b.add(new THREE.SphereGeometry(0.0052, 8, 2, 0, Math.PI * 2, 0, Math.PI / 2), '#ffc531', 0.0318 + i * 0.0014, -0.0112, 0.058 + i * 0.0145, onFore, { rz: -Math.PI / 2 - 0.32, sy: 0.55, ...GILT });
          b.add(drum(0.0048, 0.004, 0.003, 0.0008, 10), '#ffc531', 0.0262, -0.0085, 0.0345, foreBind, { ry: Math.PI / 2, ...GILT });
          if (b.side > 0) { const at = fingerRing(b, d[2], 0.027, '#ffc531', 0.003); b.add(new THREE.OctahedronGeometry(0.0062, 0), '#59e7ff', 0, 0.0136, 0, () => [boneOf(2, 0), 1], { sy: 0.8, rough: 0.04, metal: 0.15, glow: 0.55 }, at); for (const s of [-1, 1]) b.add(bevelBox(0.0014, 0.005, 0.0014, 0), '#ffc531', s * 0.0045, 0.0118, 0, () => [boneOf(2, 0), 1], { rz: s * 0.5, ...GILT }, at); }
          else { wristband(b, '#ffc531', 0.0125, 0.0164, 0.0232, 0.0026, 0.0012, GILT, 14); b.add(ring(0.0052, 0.0036, 0.0022, 8), '#ffc531', 0.0178, -0.006, 0.0125, foreBind, { ry: Math.PI / 2, ...GILT }); fingerRing(b, d[1], 0.027, '#ffc531', 0.0026); }
        },
        paint(p, d) {
          paintFlesh(p, d, { skin: flesh, nails: { color: '#d3122f', bed: '#a80a24', long: 0.0125, gloss: 0.1, polish: true }, age: 0.04, seed: 3 });
          dye(p, 0, 0.034, '#f3efe6'); weave(p, 0, 0.034, poplin(0.00005), 0.8); stitches(p, 0.0065, '#cfc8ba', 7, 4, 0.0002); stitches(p, 0.022, '#cfc8ba', 7, 4, 0.0002);
          dye(p, 0.034, 0.34, suit); for (let x = 0; x < FW; x += 64) { p.g.fillStyle = rgba('#d9c6ff', 0.34); p.g.fillRect(FX0 + x + 30, foreV(0.034), 3, 920); } folds.paint(p, 0.05, 0.34, 0.8, '#160540'); weave(p, 0.034, 0.34, twill(0.00007), 0.82); stitches(p, 0.0455, tone(suit, 1.3), 6, 4, 0.0002); seam(p, 0.12, 0.034, 0.115, tone(suit, 0.5)); seam(p, 0.02, 0.034, 0.33, tone(suit, 0.5));
        } };
    }
    case 'zhpt': return { hand: droidHand(), curl: 0.98, fuzz: 0, glowUnder: '#ffffff', base: '#e9eef2', rough: 0.4, build(b, d, team) { buildDroid(b, d, accent, team); }, paint: (p, d) => droidPaint(p, d, accent) };
    case 'klod': {
      const clay = tone(main, 0.86, 1.05), cream = '#efe3d2', shirt = '#f1ece2', folds = new Folds(71, { amp: 0.0036, soft: 0.0055, count: 24, cuff: 0.058, gather: 0.0006, calm: [0.47, 0.09, 0.1, 0.026] }), base = human({ r: 1.07, len: 0.99, wide: 1.07, thick: 1.04 });
      return { hand: { ...base, shape: 'clay' }, curl: 0.98, fuzz: 0.6, glowUnder: '#ff6a3a', base: clay, rough: 0.62,
        build(b, _d, team) {
          buildHand(b, this.hand); tube(b, sleeveRows(0.02, 0.038, 0.0318, 0.0455, 0.003, 1.5), { folds }); armband(b, team, 0.21, 0.0475, 0.9, folds);
          b.add(drum(0.0062, 0.0056, 0.0036, 0.001, 14), '#ffc531', 0.0305, -0.004, 0.039, foreBind, { ry: Math.PI / 2, ...GILT }); for (let i = 0; i < 4; i++) b.add(bevelBox(0.0016, 0.0013, 0.0092, 0), '#8a4630', 0.0326, -0.004, 0.039, foreBind, { rx: i * Math.PI / 4, rough: 0.5 });
          // Подтяжка рукава, как у счетовода, и бумажка с извинениями
          strap(b, '#7d3f2a', 0.148, 0.0455, 0.012, 0.9, folds); b.add(bevelBox(0.0035, 0.011, 0.011, 0.001), '#ffc531', 0.0445, 0.004, 0.148, foreBind, GILT);
          if (b.side < 0) patch(b, CELLS.b, 0.47, 0.09, 0.13, 0.035, 0.0465, 0.9, { rough: 0.9 }, folds);
        },
        paint(p, d) { clayPaint(p, d, clay, cream, h.colors.hair); dye(p, 0, 0.34, shirt); folds.paint(p, 0.05, 0.34, 1.1, '#6a5a60'); weave(p, 0, 0.34, poplin(0.00006), 0.82); stitches(p, 0.0255, '#cdc3b4', 8, 4, 0.0003); stitches(p, 0.052, '#cdc3b4', 8, 4, 0.0003); seam(p, 0.02, 0.06, 0.33, '#b8ad9e');
          drawCell(p, CELLS.b, (c, w, hh) => { c.fillStyle = '#ffe169'; c.fillRect(0, 0, w, hh); c.fillStyle = 'rgba(160,110,0,.16)'; c.fillRect(0, 0, w, 22); label(c, 'ИЗВИНИТЬСЯ', w / 2, 40, 17, '#3a2c22', w - 10); ['до ✓', 'после ✓', 'ещё раз'].forEach((s, i) => label(c, s, w / 2, 62 + i * 21, 16, i === 2 ? '#b8323a' : '#3a2c22')); });
        } };
    }
    case 'dipsik': {
      const blue = mix(skin, '#7f95ff', 0.3), pale = tone(h.colors.hair, 0.96), half = profile([[0.02, 0.022], [0.07, 0.0265], [0.13, 0.033], [0.2, 0.038], [0.33, 0.039], [0.45, 0.046], [0.66, 0.05]], [[0.02, 0.0285], [0.07, 0.033], [0.13, 0.039], [0.2, 0.042], [0.33, 0.041], [0.45, 0.048], [0.66, 0.052]]);
      const hand: HandPlan = { web: 0.036, thick: 1.12, bony: 0, wrist: [0.0225, 0.029], shape: 'fin', digits: [
        { at: [0, 0.031, -0.08], r: 0.0165, len: [0.044, 0.031, 0.029], lean: 0.1, pose: 0 }, { at: [0.0015, 0, -0.085], r: 0.0168, len: [0.047, 0.034, 0.031], lean: 0, pose: 1 }, { at: [-0.001, -0.031, -0.076], r: 0.0155, len: [0.037, 0.028, 0.027], lean: -0.13, pose: 3 }, { at: [-0.007, 0.0235, -0.023], r: 0.0142, len: [0.041, 0.031, 0.029], lean: 0, pose: 0, thumb: true }] };
      return { hand, curl: 0.94, fuzz: 0, glowUnder: '#5a7bff', base: blue, rough: 0.3,
        build(b, _d, team) {
          const hb = buildHand(b, hand); bareFore(b, hb.cuff, half, 0.66, undefined, [0.075, 0.11, 0.15, 0.19, 0.235, 0.28, 0.31, 0.335, 0.365, 0.41, 0.5]); armband(b, team, 0.17, 0.0418, 0.92);
          // Цепь в палец толщиной и монета в шесть копеек — на левой
          for (let i = 0; i < 18; i++) { const a = (i + 0.5) / 18 * Math.PI * 2, x = Math.sin(a) * 0.0272, y = -Math.cos(a) * 0.0338, at = new THREE.Matrix4().makeRotationZ(Math.atan2(Math.sin(a) * 0.0338, Math.cos(a) * 0.0272)).setPosition(x, y, 0.05); b.add(new THREE.TorusGeometry(0.0052, 0.0019, 5, 9), '#ffc531', 0, 0, 0, foreBind, { rx: i & 1 ? 1.45 : 0.3, sx: 1.4, ...GILT }, at); }
          if (b.side < 0) { b.add(drum(0.0132, 0.0132, 0.003, 0.0008, 20), '#ffc531', 0.0325, 0.004, 0.038, foreBind, { ry: Math.PI / 2, rx: 0.1, ...GILT }); patchCoin(b); }
          else for (const [y, z, r] of [[0.012, 0.092, 0.0052], [0.004, 0.1, 0.0036], [0.016, 0.103, 0.003]]) barnacle(b, y, z, r, half); // прилипалы
        },
        paint: (p, d) => { finPaint(p, d, blue, pale); drawCell(p, CELLS.a, (g, w) => { g.fillStyle = '#ffc531'; g.fillRect(0, 0, w, w); g.strokeStyle = '#9a6410'; g.lineWidth = 5; g.beginPath(); g.arc(w / 2, w / 2, w * 0.41, 0, 7); g.stroke(); label(g, '6', w / 2, w * 0.4, 56, '#8a5208'); label(g, 'КОП', w / 2, w * 0.74, 26, '#8a5208'); }); } };
    }
    default: throw new Error(`VIEWMODEL_HERO_UNKNOWN: нет рук для героя «${h.key}»`);
  }
}

const patchCoin = (b: ArmBuilder) => b.add(new THREE.CircleGeometry(0.0122, 20), '#ffffff', 0.0342, 0.004, 0.038, foreBind, { ry: Math.PI / 2, rx: 0, cell: [CELLS.a[0] / TEX.w, CELLS.a[1] / TEX.h, (CELLS.a[0] + CELLS.a[2]) / TEX.w, (CELLS.a[1] + CELLS.a[3]) / TEX.h], rough: 0.3 });
/** Прилипала: гранёный конус с ямкой, сидит по нормали к руке. */
const barnacle = (b: ArmBuilder, y: number, z: number, r: number, half: (z: number) => readonly [number, number]) => {
  const [hx, hy] = half(z), x = hx * Math.sqrt(1 - (y / hy) ** 2), g = latheZ([[r * 0.05, r * 0.35], [r * 0.4, r * 0.5], [r * 0.52, r * 0.98], [r * 0.68, r * 0.9], [r * 1.05, r * 0.3], [r * 1.35, -r * 0.3]], 14), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), k = 1 + 0.13 * Math.cos(a * 7) * (p.getZ(i) < r * 0.95 ? 1 : 0.4); p.setXY(i, p.getX(i) * k, p.getY(i) * k); } g.computeVertexNormals();
  b.add(g, '#cfc6b2', x, y, z, foreBind, { ry: Math.PI / 2, rz: Math.asin(y / hy) * 0.8, rough: 0.9 });
};
/** Рельефный край нашивки. */
const CELL_BUMP = (p: Paint, c: readonly [number, number, number, number]) => { for (const [a, z] of [[[c[0] + 8, c[1] + 8], [c[0] + c[2] - 8, c[1] + 8]], [[c[0] + 8, c[1] + c[3] - 8], [c[0] + c[2] - 8, c[1] + c[3] - 8]]] as const) p.groove([a, z], 3, -0.0004, 0); };
/** Резинка: светлые столбики и тёмные ложбины. */
function dyeRib(p: Paint, z0: number, z1: number, color: string) { dye(p, z0, z1, color); const g = p.g, y = foreV(z0), hh = foreV(z1) - y; for (let x = 0; x < FW; x += 32) { const q = g.createLinearGradient(FX0 + x, 0, FX0 + x + 32, 0); q.addColorStop(0, 'rgba(15,8,24,.42)'); q.addColorStop(0.5, 'rgba(255,255,255,.07)'); q.addColorStop(1, 'rgba(15,8,24,.42)'); g.fillStyle = q; g.fillRect(FX0 + x, y, 32, hh); } }

/** Кожа предплечья: переход цвета, вены, выгоревшие волоски. Раскладка поделена пополам: правая и левая рука. */
function foreFlesh(p: Paint, skin: string, age: number, seed: number) {
  const g = p.g; for (const o of [0, 0.5]) {
    const X = (u: number) => FX0 + (o + u * 0.5) * FW; g.save(); g.beginPath(); g.rect(FX0 + o * FW, 0, FW / 2, TEX.h); g.clip();
    const q = g.createLinearGradient(X(0), 0, X(1), 0); for (const [k, c, a] of [[0, tone(skin, 1.03), 0.4], [0.25, tone(skin, 0.93, 1.1), 0.5], [0.6, skin, 0], [1, tone(skin, 1.03), 0.4]] as const) q.addColorStop(k, rgba(c, a)); g.fillStyle = q; g.fillRect(X(0), foreV(0.055), FW / 2, 950);
    const vein: [number, number][] = [[0.3, 0.05], [0.36, 0.09], [0.33, 0.13], [0.4, 0.18], [0.38, 0.24], [0.44, 0.32]]; const fine = new THREE.SplineCurve(vein.map(([u, z]) => new THREE.Vector2(X(u), foreV(z)))).getPoints(24).map((v) => [v.x, v.y] as [number, number]);
    p.groove(fine, 5, -0.0003 - age * 0.0002, 0.1); g.strokeStyle = rgba('#7f97a8', 0.2); g.lineWidth = 6; g.beginPath(); fine.forEach((v, i) => (i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.stroke();
    let s = seed; const r = () => ((s = (s * 16807) % 2147483647) & 0xffff) / 65536; for (let i = 0; i < 420; i++) { const x = X(0.06 + r() * 0.4), y = foreV(0.06 + r() * 0.26), l = 8 + r() * 10; g.strokeStyle = rgba('#5a3b26', 0.16 + r() * 0.2); g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 2, y + l * 0.5, x - 5 + r() * 4, y + l); g.stroke(); }
    g.restore();
  }
}
/** Татуировка: чернила впитались в кожу, края чуть расплылись. Начало координат — центр рисунка. */
function ink(p: Paint, u: number, z: number, draw: (g: CanvasRenderingContext2D) => void) { const g = p.g; g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.86; g.shadowColor = 'rgba(38,48,63,.5)'; g.shadowBlur = 2; g.translate(FX0 + u * FW, foreV(z)); g.scale(0.6, 1); draw(g); g.restore(); }
function rocketInk(g: CanvasRenderingContext2D) {
  g.strokeStyle = g.fillStyle = '#26303f'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -78); g.bezierCurveTo(30, -48, 32, 6, 20, 36); g.lineTo(-20, 36); g.bezierCurveTo(-32, 6, -30, -48, 0, -78); g.stroke();
  g.beginPath(); g.arc(0, -18, 10, 0, 7); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 25, 4); g.quadraticCurveTo(s * 48, 26, s * 42, 56); g.lineTo(s * 19, 36); g.fill(); }
  g.fillStyle = '#a63a30'; g.beginPath(); g.moveTo(-13, 42); g.quadraticCurveTo(0, 104, 13, 42); g.fill(); g.fillStyle = '#26303f'; for (const [x, y] of [[-58, -48], [55, -66], [62, -10], [-60, 18]]) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i & 1 ? 2.5 : 8; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
}

/** Беспалая перчатка: валик по краю на каждом пальце, остальное — краской и рельефом. */
function glove(b: ArmBuilder, f: Digit) {
  const t = f.plan.thumb ? f.J[1] + 0.012 : f.J[1] * 0.74;
  wrap(b, f, [[t - 0.0024, -0.0006], [t - 0.0014, 0.0012], [t + 0.0012, 0.0012], [t + 0.002, -0.0006]], '#7cff5b', { rough: 0.7, glow: 0.3 });
}
function glovePaint(p: Paint, digits: Digit[], accent: string) {
  const g = p.g, dark = '#1d1b27', edge = planar(0, -0.1)[1];
  for (const palm of [false, true]) {
    const off = palm ? TEX.palm : 0; g.save(); g.beginPath(); g.rect(off, 0, TEX.palm, TEX.thumbY); g.clip(); g.fillStyle = dark; g.fillRect(off, 0, TEX.palm, edge); g.restore();
    // Сетка на тыле, замша на ладони
    p.field(off, 0, TEX.palm, edge, palm ? null : (x, y) => -0.00016 * Math.max(0, 1 - Math.hypot((x % 9) - 4.5, ((y + (Math.floor(x / 9) & 1) * 4) % 8) - 4) / 2.6), palm ? 0.95 : 0.8);
    for (const d of digits) {
      const t = d.plan.thumb ? d.J[1] + 0.012 : d.J[1] * 0.74, r = d.plan.r * 1.16, q = [d.px(0, -r), d.px(0, r), d.px(t, -r), d.px(t, r)], xs = q.map((v) => v[0]), ys = q.map((v) => v[1]), x0 = Math.round(Math.min(...xs)), y0 = Math.round(Math.min(...ys));
      p.onDigit(d, palm, (c) => { c.fillStyle = dark; c.fillRect(-r, -0.02, r * 2, t + 0.02); }); p.field(x0 + off, y0, Math.round(Math.max(...xs)) - x0, Math.round(Math.max(...ys)) - y0, null, palm ? 0.95 : 0.8);
    }
  }
  // Накладки на ладони: по одной под мышь, клавиатуру и энергетик
  for (const [y, z, rx, ry, turn] of [[0.024, -0.034, 44, 62, 0.35], [-0.026, -0.04, 32, 74, -0.06], [0.001, -0.083, 104, 20, 0.05]]) {
    const [x, v] = planar(y, z), cx = x + TEX.palm; g.save(); g.translate(cx, v); g.rotate(turn); g.beginPath(); g.roundRect(-rx, -ry, rx * 2, ry * 2, 16); g.fillStyle = '#2f2b3d'; g.fill(); g.strokeStyle = rgba(accent, 0.55); g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.roundRect(-rx + 6, -ry + 6, rx * 2 - 12, ry * 2 - 12, 11); g.stroke(); g.restore();
    const c = Math.cos(turn), s = Math.sin(turn), at = (a: number, b: number): [number, number] => [cx + (a * c - b * s), v + (a * s + b * c)]; const n = 28, rim = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2, e = (Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5) ** -0.2; return at(Math.cos(a) * e * rx, Math.sin(a) * e * ry); }); p.groove(rim, 3, 0.0005, 0);
  }
  // Лаймовая молния на тыле и прошивка у костяшек
  const pt = (y: number, z: number) => planar(y, z), bolt = [[0.014, -0.028], [-0.006, -0.05], [0.004, -0.0525], [-0.01, -0.074], [0.017, -0.047], [0.006, -0.0445], [0.02, -0.028]];
  g.fillStyle = accent; g.beginPath(); bolt.forEach(([y, z], i) => { const q = pt(y, z); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.fill();
  g.strokeStyle = rgba(accent, 0.75); g.lineWidth = 2; g.setLineDash([7, 5]); g.beginPath(); for (let i = 0; i <= 20; i++) { const y = -0.044 + i * 0.0044, q = pt(y, -0.073 - 0.007 * Math.cos(y * 40)); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); g.setLineDash([]);
  for (const d of digits.filter((x) => !x.plan.thumb)) { const [x, y] = d.px(0, 0); p.bump(x, y, 13, 15, 0.0012); p.groove(Array.from({ length: 13 }, (_, i) => [x + Math.cos(i / 6 * Math.PI) * 16, y + Math.sin(i / 6 * Math.PI) * 18] as [number, number]), 1.8, 0.0005, 0); }
}
