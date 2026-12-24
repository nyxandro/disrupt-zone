/** Чьи это руки: кожа, рукава, манжеты, часы, ногти, роботские пластины и китовые плавники. */
import * as THREE from 'three';
import type { HeroDef } from '../../../shared/heroes';
import { PALETTE as C } from '../../gfx/kit';
import { blob, type Forge, GOLD, METAL, mix, type Opt } from '../models/forge';

export interface FingerPlan {
  x: number; y: number; z: number; r: number; len: [number, number, number]; color: string;
  /** Из какой четвёрки поз берёт сгиб. */
  pose: number; lean: number; thumb?: boolean; tip?: number;
  /** Сплющивание по толщине и ширина: у кита пальцы срослись в плавник. */
  flat?: number; wide?: number;
}
type Skin = NonNullable<Opt['skin']>;
export interface Skins { hand: Skin; fore: Skin; upper: Skin; wrist: Skin }
export interface ArmPlan {
  fingers: FingerPlan[]; rough: number;
  /** Множитель сгиба: роботы и плавники гнутся меньше. */
  curl: number;
  finger?(f: Forge, i: number, fg: FingerPlan, skin: Skin, s: 1 | -1): void;
  build(f: Forge, k: Skins, s: 1 | -1): void;
}

const human = (color: string, r = 0.0122, k = 1): FingerPlan[] => {
  const row = [0.0345, 0.0116, -0.0113, -0.0335], scale = [1, 1.08, 1.01, 0.84], z = [-0.084, -0.088, -0.085, -0.078];
  const out: FingerPlan[] = row.map((y, i) => ({ x: -0.003, y: y * k, z: z[i], r: r * (i === 3 ? 0.9 : 1), len: [0.034 * scale[i], 0.025 * scale[i], 0.024 * scale[i]], color, pose: i, lean: [-0.03, 0, 0.02, 0.06][i] * -1 }));
  out.push({ x: -0.01, y: 0.027 * k, z: -0.026, r: r * 1.12, len: [0.03, 0.026, 0.025], color, pose: 0, lean: 0, thumb: true });
  return out;
};
/** Ноготь на последней фаланге: снаружи, со стороны тыла ладони. */
const nail = (color: string, long: number, glow = 0) => (f: Forge, _i: number, fg: FingerPlan, skin: Skin, s: 1 | -1) => {
  const L = fg.len[0] + fg.len[1] + fg.len[2], back = fg.r * 0.8;
  const o: Opt = { skin, rough: 0.15, glow };
  if (fg.thumb) f.box(0.0125, 0.005, 0.015 + long, 0.002, color, 0, back, -L + 0.0075 - long / 2, o);
  else f.box(0.005, 0.0125, 0.013 + long, 0.002, color, back * s, 0, -L + 0.0065 - long / 2, o);
};

function humanPalm(f: Forge, k: Skins, s: number, color: string, wide = 1, rough = 0.55) {
  const o: Opt = { skin: k.hand, rough };
  f.add(blob(0.041, 0.098 * wide, 0.104, 0.62, 14), color, 0, 0.0005, -0.047, o);
  f.add(blob(0.036, 0.048, 0.066, 0.85, 9), color, -0.012 * s, 0.028 * wide, -0.034, { ...o, rx: 0.5 });
  f.lathe([[0.027, 0.075], [0.026, 0.03], [0.0275, 0.0], [0.029, -0.02], [0.02, -0.035]], color, 0, 0, 0, { skin: k.wrist, sx: 0.86, rough }, 12);
}
/** Рукав: труба с мягкими складками. rows — [радиус, z] от локтя к запястью. */
function sleeve(f: Forge, k: Skins, color: string, cuff: string, r = 0.047, end = 0.045, folds = 3, o: Opt = {}) {
  const p: number[][] = [[r * 1.12, 0.335]];
  for (let i = 0; i <= folds * 2; i++) { const z = 0.29 - (i / (folds * 2)) * (0.29 - end - 0.03); p.push([r * (1.1 - i * 0.022) + (i & 1 ? 0.0035 : -0.001), z]); }
  p.push([r * 0.86, end + 0.022]);
  f.lathe(p, color, 0, 0, 0, { skin: k.fore, rough: 0.9, ...o }, 14);
  f.lathe([[r * 0.84, end + 0.034], [r * 0.93, end + 0.028], [r * 0.93, end + 0.004], [r * 0.86, end], [0.02, end + 0.001]], cuff, 0, 0, 0, { skin: k.fore, rough: 0.9, ...o }, 14);
  upperArm(f, k, color, r);
}
const upperArm = (f: Forge, k: Skins, color: string, r: number) => f.lathe([[r * 1.2, 0.33 + 0.32], [r * 1.25, 0.5], [r * 1.12, 0.34], [r * 0.9, 0.31]], color, 0, 0, 0, { skin: k.upper, rough: 0.9 }, 10);
/** Командная повязка: светится, чтобы свой цвет был всегда на виду. */
const band = (f: Forge, k: Skins, color: string, r: number, z: number, h = 0.016) => f.ring(r, r - 0.012, h, color, 0, 0, z, { skin: k.fore, glow: 0.8, rough: 0.4 }, 16);

export function dressArm(h: HeroDef, team: string, side: 1 | -1): ArmPlan {
  const { skin, main, accent } = h.colors, left = side < 0;
  const nails = mix(skin, '#ffd9d0', 0.55);
  switch (h.key) {
    case 'ilon': return { fingers: human(skin), rough: 0.55, curl: 1, finger: nail(nails, 0), build(f, k, s) {
      humanPalm(f, k, s, skin);
      // Футболка: предплечье голое, на левой — часы за миллион, на правой — красный браслет
      f.lathe([[0.046, 0.335], [0.047, 0.24], [0.04, 0.13], [0.029, 0.05], [0.0265, 0.02]], skin, 0, 0, 0, { skin: k.fore, sx: 0.9 }, 14);
      upperArm(f, k, main, 0.05);
      if (left) {
        f.ring(0.0345, 0.024, 0.024, C.ink, 0, 0, 0.055, { skin: k.fore, sx: 0.92 }, 16);
        f.box(0.012, 0.036, 0.036, 0.006, C.steel, 0.031 * s, 0, 0.055, { skin: k.fore, ...METAL });
        f.decal('watch', 0.029, 0.029, C.ink, 0.0376 * s, 0, 0.055, { ry: (Math.PI / 2) * s, skin: k.fore, glow: 0.9 });
      } else for (let i = 0; i < 2; i++) f.ring(0.0335, 0.025, 0.01, i ? accent : C.ink, 0, 0, 0.05 + i * 0.012, { skin: k.fore, sx: 0.92, rough: 0.4 }, 14);
      band(f, k, team, 0.0485, 0.2);
    } };
    case 'altush': return { fingers: human(skin, 0.0116), rough: 0.55, curl: 1, finger: nail(nails, 0), build(f, k, s) {
      humanPalm(f, k, s, skin, 0.97);
      sleeve(f, k, main, mix(main, '#ffffff', 0.12), 0.05, 0.036, 4);
      // Резинка свитера и катышки
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; f.box(0.004, 0.004, 0.026, 0, mix(main, '#000000', 0.2), Math.cos(a) * 0.0462, Math.sin(a) * 0.0462, 0.052, { skin: k.fore, rz: a }); }
      if (!left) f.ring(0.0315, 0.024, 0.008, accent, 0, 0, 0.026, { skin: k.wrist, glow: 0.9 }, 14);
      band(f, k, team, 0.0605, 0.12);
    } };
    case 'valera': return { fingers: human(skin), rough: 0.55, curl: 1, finger: (f, i, fg, sk, s) => {
      nail(nails, 0)(f, i, fg, sk, s);
      // Беспалые перчатки геймера
      f.lathe([[fg.r * 1.02, 0.006], [fg.r * 1.16, -0.002], [fg.r * 1.16, -fg.len[0] * 0.62], [fg.r * 0.98, -fg.len[0] * 0.68]], C.ink, 0, 0, 0, { skin: sk, rough: 0.8 }, 9);
    }, build(f, k, s) {
      humanPalm(f, k, s, '#22202e', 1.02, 0.8);
      f.box(0.005, 0.05, 0.03, 0.002, accent, 0.0195 * s, 0, -0.05, { skin: k.hand, glow: 0.7 });
      sleeve(f, k, main, accent, 0.054, 0.032, 3);
      for (const a of [-0.5, 0.5]) f.box(0.003, 0.012, 0.22, 0, accent, Math.cos(a) * 0.0605 * s, Math.sin(a) * 0.0605, 0.18, { skin: k.fore, rz: a * s, rx: 0, glow: 0.4 });
      band(f, k, team, 0.065, 0.09);
    } };
    case 'palych': return { fingers: human(skin, 0.0136, 1.06), rough: 0.6, curl: 0.96, finger: (f, i, fg, sk, s) => {
      nail(mix(nails, '#8a7a50', 0.35), 0)(f, i, fg, sk, s);
      if (i === 1) f.ring(0.0158, 0.012, 0.016, '#f0c9a0', 0, 0, -0.02, { skin: sk, rough: 0.9 }, 10); // пластырь
    }, build(f, k, s) {
      humanPalm(f, k, s, skin, 1.07, 0.6);
      sleeve(f, k, main, accent, 0.057, 0.034, 3);
      // Олени по кругу — тот самый свитер
      const g = new THREE.CylinderGeometry(0.0655, 0.063, 0.05, 16, 1, true); g.rotateX(Math.PI / 2);
      f.add(g, accent, 0, 0, 0.145, { skin: k.fore, cell: 'deer', rough: 0.95 });
      for (const z of [0.105, 0.187]) f.ring(0.0665, 0.05, 0.008, '#a5282f', 0, 0, z, { skin: k.fore, rough: 0.9 }, 14);
      // Патч-корд вместо браслета
      if (left) for (let i = 0; i < 2; i++) f.ring(0.0355, 0.0285, 0.007, i ? '#ffd23f' : '#3d7bff', 0, 0.001 * i, 0.017 + i * 0.008, { skin: k.wrist, rx: 0.08 * (i ? 1 : -1) }, 12);
      band(f, k, team, 0.066, 0.08, 0.014);
    } };
    case 'snezhana': return { fingers: human(skin, 0.0106, 0.94), rough: 0.5, curl: 1, finger: nail('#ff2f55', 0.011, 0.15), build(f, k, s) {
      humanPalm(f, k, s, skin, 0.92, 0.5);
      f.lathe([[0.041, 0.07], [0.0415, 0.04], [0.037, 0.034], [0.02, 0.035]], '#fffdf6', 0, 0, 0, { skin: k.fore, rough: 0.8 }, 14);
      sleeve(f, k, main, mix(main, '#000000', 0.12), 0.05, 0.05, 2, { rough: 0.7 });
      for (let i = 0; i < 3; i++) f.drum(0.0058, 0.005, accent, 0.0475 * s, -0.012, 0.066 + i * 0.017, { skin: k.fore, ry: (Math.PI / 2) * s, ...GOLD }, 7);
      if (!left) { f.ring(0.0132, 0.0102, 0.005, '#ffc531', -0.003, 0.0108, -0.1, { skin: () => [6, 6, 0], ...GOLD }, 10); f.ball(0.006, '#7fe9ff', 0.0115 * s, 0.0108, -0.1, { skin: () => [6, 6, 0], glow: 0.8 }, 5); }
      else f.ring(0.0318, 0.026, 0.006, '#ffc531', 0, 0, 0.02, { skin: k.wrist, ...GOLD }, 14);
      band(f, k, team, 0.0595, 0.15);
    } };
    case 'zhpt': {
      // У Жопатэ-5 на каждой руке шесть пальцев: он уверен, что так и надо
      const fingers = human('#e9eef2', 0.0112);
      const row = [0.042, 0.021, 0, -0.021, -0.042];
      const five: FingerPlan[] = row.map((y, i) => ({ x: -0.003, y, z: -0.083, r: 0.0104, len: [0.032, 0.025, 0.023], color: '#e9eef2', pose: Math.min(3, i), lean: 0, tip: 1 }));
      return { fingers: [...five, fingers[4]], rough: 0.3, curl: 0.98, finger: (f, _i, fg, sk) => {
        for (const z of [0.001, -fg.len[0], -fg.len[0] - fg.len[1]]) f.ring(fg.r * 1.16, fg.r * 0.7, 0.007, C.graphite, 0, 0, z, { skin: sk, ...METAL }, 9);
        f.ball(fg.r * 0.62, accent, 0, 0, -fg.len[0] - fg.len[1] - fg.len[2] + 0.002, { skin: sk, glow: 1.6 }, 6);
      }, build(f, k, s) {
        f.box(0.036, 0.108, 0.082, 0.012, '#f4f7fa', 0, 0, -0.046, { skin: k.hand, rough: 0.28 });
        f.box(0.04, 0.05, 0.036, 0.008, C.graphite, 0.001, 0, -0.045, { skin: k.hand, ...METAL });
        f.box(0.0415, 0.032, 0.01, 0.003, accent, 0.001 * s, 0, -0.045, { skin: k.hand, glow: 1.4 });
        f.drum(0.02, 0.05, C.graphite, 0, 0, 0.012, { skin: k.wrist, ...METAL }, 10);
        f.ring(0.027, 0.018, 0.01, C.steel, 0, 0, 0.022, { skin: k.wrist, ...METAL }, 12);
        f.cone(0.05, 0.035, 0.18, '#f4f7fa', 0, 0, 0.135, { skin: k.fore, rough: 0.28 }, 12);
        f.box(0.05, 0.016, 0.13, 0.004, C.graphite, 0.022 * s, 0, 0.14, { skin: k.fore, rough: 0.4 });
        for (let i = 0; i < 4; i++) f.box(0.052, 0.009, 0.012, 0.002, accent, 0.0222 * s, 0, 0.095 + i * 0.027, { skin: k.fore, glow: 1.3 });
        band(f, k, team, 0.053, 0.225, 0.02);
        f.cone(0.055, 0.05, 0.08, '#e3e9ef', 0, 0, 0.28, { skin: k.fore, rough: 0.3 }, 12); upperArm(f, k, '#f4f7fa', 0.045);
      } };
    }
    case 'klod': {
      // Три толстых пальца, кремовые суставы и звёздочка на тыльной стороне
      const row = [0.031, 0, -0.031];
      const three: FingerPlan[] = row.map((y, i) => ({ x: -0.003, y, z: -0.08, r: 0.0152, len: [0.034, 0.027, 0.024], color: skin, pose: i === 2 ? 3 : i, lean: 0, tip: 0.96 }));
      const th = human(skin, 0.0142)[4];
      return { fingers: [...three, th], rough: 0.42, curl: 0.97, finger: (f, _i, fg, sk) => { for (const z of [-0.001, -fg.len[0], -fg.len[0] - fg.len[1]]) f.ring(fg.r * 1.1, fg.r * 0.8, 0.0065, accent, 0, 0, z, { skin: sk, rough: 0.5 }, 9); },
        build(f, k, s) {
          f.add(blob(0.045, 0.1, 0.098, 0.6, 12), main, 0, 0, -0.045, { skin: k.hand, rough: 0.42 });
          for (let i = 0; i < 6; i++) f.box(0.004, 0.0065, 0.036, 0.002, accent, 0.0215 * s, 0, -0.045, { skin: k.hand, rx: (i * Math.PI) / 6, glow: 0.35 });
          f.drum(0.024, 0.04, accent, 0, 0, 0.012, { skin: k.wrist, rough: 0.5 }, 12);
          f.cone(0.05, 0.037, 0.21, main, 0, 0, 0.145, { skin: k.fore, rough: 0.45 }, 14, 0.008);
          f.ring(0.0425, 0.032, 0.012, accent, 0, 0, 0.05, { skin: k.fore }, 14); f.ring(0.05, 0.04, 0.009, h.colors.hair, 0, 0, 0.115, { skin: k.fore }, 14);
          band(f, k, team, 0.0535, 0.2); f.cone(0.055, 0.05, 0.08, skin, 0, 0, 0.29, { skin: k.fore }, 12); upperArm(f, k, main, 0.045);
        } };
    }
    case 'dipsik': {
      // Плавник: широкие сросшиеся лопасти, светлые с изнанки
      const lobes: FingerPlan[] = [0.034, 0, -0.034].map((y, i) => ({ x: 0, y, z: -0.074, r: 0.021, len: [0.04 - i * 0.004, 0.032 - i * 0.004, 0.03 - i * 0.003], color: skin, pose: i === 2 ? 3 : i, lean: [0.07, 0, -0.1][i], tip: 0.72, flat: 0.62, wide: 1.25 }));
      const th: FingerPlan = { ...human(skin, 0.0165)[4], tip: 0.7, len: [0.032, 0.026, 0.022] };
      return { fingers: [...lobes, th], rough: 0.24, curl: 0.94, finger: (f, i, fg, sk, s) => {
        if (!fg.thumb) f.lathe([[fg.r * 0.5, 0], [fg.r * 0.82, -0.02], [fg.r * 0.8, -fg.len[0]], [fg.r * 0.76, -fg.len[0] - fg.len[1]], [fg.r * 0.3, -fg.len[0] - fg.len[1] - fg.len[2] * 0.7]], h.colors.hair, -0.0042 * s, 0, 0, { skin: sk, sx: 0.56, sy: 1.2, rough: 0.3 }, 8);
      }, build(f, k, s) {
        f.add(blob(0.047, 0.108, 0.108, 0.75, 14), skin, 0, 0, -0.043, { skin: k.hand, rough: 0.24 });
        f.add(blob(0.03, 0.086, 0.09, 0.8, 10), h.colors.hair, -0.013 * s, -0.003, -0.044, { skin: k.hand, rough: 0.3 });
        f.lathe([[0.056, 0.335], [0.058, 0.24], [0.05, 0.13], [0.036, 0.04], [0.032, 0.0], [0.026, -0.03]], skin, 0, 0, 0, { skin: k.wrist, sx: 0.9, rough: 0.24 }, 14);
        // Светлое брюшко вдоль руки и золотая цепь на запястье
        f.lathe([[0.03, 0.3], [0.04, 0.24], [0.034, 0.13], [0.022, 0.06], [0.008, 0.05]], h.colors.hair, -0.02 * s, 0, 0, { skin: k.fore, sx: 0.9, rough: 0.3 }, 10);
        for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283; f.ring(0.0125, 0.0068, 0.007, '#ffc531', Math.cos(a) * 0.0385, Math.sin(a) * 0.0425, 0.047, { skin: k.fore, rz: a, ry: i & 1 ? 1.2 : 0.3, ...GOLD }, 6); }
        band(f, k, team, 0.0605, 0.17); upperArm(f, k, main, 0.052);
      } };
    }
    default: throw new Error(`VIEWMODEL_HERO_UNKNOWN: нет рук для героя «${h.key}»`);
  }
}
