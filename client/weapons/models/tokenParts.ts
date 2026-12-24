/**
 * Части Токеномёта: эмалевый корпус игрового автомата, касса с лампами, перфорированный кожух, блок стволов, барабан-лототрон.
 * fp — вид из глаз: там видны затыльник, касса и левый бок, поэтому треугольники уходят туда.
 */
import * as THREE from 'three';
import { clamp01 } from '../../gfx/kit';
import { ANOD, circle, fillet, type Forge, FX, GOLD, type Opt, roundRect, RUBBER, SOFT, STEEL, VOID } from './forge';
import { led, rivet, screw, slots } from './hardware';
import { ART, PIC } from './tokenArt';
import { DRUM } from './tokenBin';
import { DESK, DIAL, SLOT, TUBE } from './tokenRegister';

const CREAM = '#f0dfbd', INK = '#14161e', IRON = '#3a4152', TITAN = '#98a1b1', BRASS = '#d3992f', ALU = '#b9c1cd';
const LEFT = -Math.PI / 2, RIGHT = Math.PI / 2;
/** Эмаль по литому металлу и цветная эмаль команды. */
const ENAMEL: Opt = { rough: 0.3, metal: 0.05, tex: 'cast', texK: 0.3, wear: 0.4 }, PAINT: Opt = { rough: 0.32, metal: 0.2, tex: 'cast', texK: 0.3, wear: 0.4 };
const BR: Opt = { ...GOLD, rough: 0.34, tex: 'brushed', texK: 0.22 };
/** Ось стволов. */
export const BY = 0.112;
export const FORE = -0.345;

const shell = (w: number, y0: number, y1: number, r: number, foot: number, seg: number) => fillet([[w, y0, foot], [w, y1, r], [-w, y1, r], [-w, y0, foot]], seg);

/** Корпус: рама, эмалевая коробка, железный блок подачи, цапфа. */
export function receiver(f: Forge, tc: string, fp: boolean) {
  const q = 2, b = fp ? 0.0028 : 0;
  // Чёрная сердцевина просвечивает в стыках: зазор между деталями — настоящий
  f.prism(shell(0.0362, 0.074, 0.1555, 0.016, 0, 2), 0.336, '#0a0b10', 0, 0, -0.066, { ...VOID, ao: 0.85 });
  f.slab(fillet([[0.0965, 0.0785], [0.0965, 0.063, 0.006], [0.084, 0.055, 0.008], [0.036, 0.049, 0.01], [-0.095, 0.049], [-0.12, 0.052], [-0.24, 0.052, 0.004], [-0.24, 0.0785]], q - 1), 0.067, b, IRON, 0, 0, 0, ANOD);
  // Полоса команды лежит в зазоре между рамой и коробкой
  f.box(0.0755, 0.0046, 0.2, 0, tc, 0, 0.0812, -0.0035, { ...PAINT, glow: 0.12 });
  f.prism(shell(0.0388, 0.0842, 0.158, 0.018, 0.002, q), 0.2095, CREAM, 0, 0, -0.0085, { ...ENAMEL, bevel: b, seg: 1 });
  f.prism(shell(0.0408, 0.0665, 0.1592, 0.012, 0.004, q - 1), 0.1105, IRON, 0, 0, -0.1715, { ...ANOD, bevel: fp ? 0.0032 : 0 });
  f.turned(fp ? [[0.03, -0.2275], [0.049, -0.2275], [0.0515, -0.23], [0.0515, -0.2365], [0.049, -0.239], [0.046, -0.239]] : [[0.03, -0.2275], [0.051, -0.2275], [0.051, -0.239], [0.046, -0.239]], BRASS, 0, BY, 0, BR, fp ? 24 : 12);
  if (fp) {
    // Швы и крышка на левом боку блока подачи
    f.groove([[-0.041, 0.0995, -0.119], [-0.041, 0.0995, -0.2235]], [-1, 0, 0], 0.0016, '#0c0e14'); f.groove([[-0.041, 0.0995, -0.1465], [-0.041, 0.147, -0.1465]], [-1, 0, 0], 0.0016, '#0c0e14');
    f.at(-0.0408, 0.1215, -0.1325, { ry: LEFT }, () => { f.prism(roundRect(0.0165, 0.031, 0.003, 1), 0.0022, '#4b5366', 0, 0, 0.0008, { ...ANOD, bevel: 0.0007, back: false }); for (const s of [-1, 1]) rivet(f, 0.0019, 0, s * 0.0115, 0.0018, ALU); });
    for (const z of [-0.1255, -0.2175]) rivet(f, 0.0032, -0.0408, 0.0885, z, ALU, { ry: LEFT });
  }
  leftSide(f, tc, fp); rightSide(f, tc, fp); top(f, tc, fp);
}

function leftSide(f: Forge, tc: string, fp: boolean) {
  const x = -0.0388;
  f.decal(ART, 0.158, 0.03, CREAM, x - 0.0002, 0.1205, 0.017, { sub: PIC.logo, ...ENAMEL, ry: LEFT });
  // Жалюзи: стальная пластина с косыми щелями, в них чернота
  f.at(x, 0.12, -0.0855, { ry: LEFT }, () => {
    f.prism(roundRect(0.037, 0.05, 0.005, fp ? 2 : 1), 0.0024, TITAN, 0, 0, 0.0008, { ...STEEL, bevel: fp ? 0.0008 : 0, back: false, holes: slots(fp ? 4 : 3, fp ? 0.0042 : 0.006, 0.033, fp ? 0.0076 : 0.0105, { skew: 0.006 }) });
    f.add(new THREE.PlaneGeometry(0.034, 0.046), '#06070a', 0, 0, 0.0003, VOID);
  });
  const bolts = [[0.1475, -0.0705], [0.0925, -0.0705], [0.1475, -0.1005], [0.0925, -0.1005]], own = [[0.1465, 0.0855], [0.0935, 0.0855]];
  for (const [y, z] of fp ? own : []) screw(f, 0.0034, x, y, z, { ry: LEFT, kind: 'slot', seg: 9, h: 0.0016, color: ALU });
  if (fp) for (const [y, z] of bolts) rivet(f, 0.0021, x - 0.0018, y + (y > 0.12 ? -0.0055 : 0.0055), z, ALU, { ry: LEFT });
  // Приёмник ленты: латунный лоток с роликом
  f.at(-0.0408, 0.1255, -0.1755, { ry: LEFT }, () => {
    const out = roundRect(0.043, 0.037, 0.006, fp ? 2 : 1), hole = roundRect(0.033, 0.0265, 0.003, 1);
    f.prism(out, 0.011, BRASS, 0, 0, 0.0052, { ...BR, bevel: fp ? 0.0014 : 0, back: false, holes: [hole] });
    f.add(new THREE.PlaneGeometry(0.036, 0.03), '#05060a', 0, 0, 0.0006, VOID);
    if (fp) for (const s of [-1, 1]) rivet(f, 0.0024, s * 0.0186, -0.0155, 0.0106, ALU);
  });
  // Горловина барабана, откуда лента выходит
  f.at(-0.0355, 0.034, -0.1045, { ry: LEFT, rz: 0 }, () => { f.prism(roundRect(0.03, 0.034, 0.007, 1), 0.013, IRON, 0, 0, 0, { ...ANOD, bevel: fp ? 0.0016 : 0, back: false, holes: [roundRect(0.021, 0.025, 0.004, 1)] }); f.add(new THREE.PlaneGeometry(0.026, 0.03), '#05060a', 0, 0, 0.001, VOID); });
}

function rightSide(f: Forge, tc: string, fp: boolean) {
  const x = 0.0388;
  f.decal(ART, 0.082, 0.0394, '#1c1f2b', x + 0.0002, 0.12, -0.025, { sub: PIC.price, ry: RIGHT, rough: 0.35, tex: 'none' });
  // Окно, откуда вылетает потраченный токен, и лоток для сдачи, которой не будет
  f.at(0.0408, 0.124, -0.1, { ry: RIGHT }, () => {
    f.prism(roundRect(0.036, 0.028, 0.005, 1), 0.006, ALU, 0, 0, 0.0018, { ...STEEL, back: false, holes: [roundRect(0.028, 0.0195, 0.003, 1)] });
    f.add(new THREE.PlaneGeometry(0.03, 0.022), '#06070a', 0, 0, 0.0006, VOID);
    if (!fp) f.slab(fillet([[0.002, -0.014], [0.018, -0.017, 0.004], [0.02, -0.006], [0.0165, -0.006], [0.0155, -0.012], [0.002, -0.011]], 1), 0.036, 0, ALU, 0, 0, 0, STEEL);
  });
  if (!fp) for (const [y, z] of [[0.147, 0.085], [0.093, 0.085], [0.147, -0.07]]) rivet(f, 0.0034, x, y, z, ALU, { ry: RIGHT });
  // Гнездо рычага «однорукого бандита»
  f.at(x, 0.112, 0.048, { ry: RIGHT }, () => { f.turned([[0, 0.006], [0.0085, 0.006], [0.0105, 0.004], [0.0135, 0.0035], [0.0145, 0]], BRASS, 0, 0, 0, BR, fp ? 9 : 8); });
}

function top(f: Forge, tc: string, fp: boolean) {
  // Хребет с рифлением и откидная мушка-диоптр
  f.box(0.026, 0.0042, 0.088, fp ? 0.0012 : 0, IRON, 0, 0.1595, -0.05, { ...ANOD, tex: 'ribs', texS: 1.3 });
  f.prism(fillet([[0.012, 0.158], [0.012, 0.166], [0.0085, 0.182, 0.008], [-0.0085, 0.182, 0.008], [-0.012, 0.166], [-0.012, 0.158]], 1), 0.005, IRON, 0, 0, -0.012, { ...ANOD, bevel: fp ? 0.001 : 0, holeBevel: 0, holes: [circle(0.0044, 8, 0, 0.1735)] });
  // Горло воронки: латунный раструб в чёрном колодце
  f.at(0, 0.1585, DRUM.z, { rx: LEFT }, () => {
    f.turned([[0.024, -0.03], [0.0335, 0.0026], [0.0352, 0], [0.0352, -0.004]], BRASS, 0, 0, 0, { ...BR, shade: (p) => clamp01((0.156 - p.y) / 0.024) }, fp ? 16 : 10);
    f.add(new THREE.CircleGeometry(0.026, 10), '#05060a', 0, 0, -0.026, VOID);
  });
}

/** Затыльник: прибор бюджета, монетоприёмник с застрявшей монетой, табличка, тумблер под колпачком. */
export function backPanel(f: Forge, tc: string, fp: boolean) {
  const z = 0.0962, bez = shell(0.0398, 0.0628, 0.1592, 0.019, 0.007, fp ? 3 : 2), inn = shell(0.0342, 0.0688, 0.1532, 0.0145, 0.004, fp ? 3 : 2);
  f.prism(bez, 0.0125, ALU, 0, 0, z + 0.0055, { ...STEEL, rough: 0.26, texK: 0.4, bevel: fp ? 0.0024 : 0, seg: 2, back: false, holes: [inn], holeBevel: 0, ao: 0 });
  f.prism(shell(0.0352, 0.0678, 0.1542, 0.0145, 0.004, 1), 0.004, '#232836', 0, 0, z + 0.004, { ...ANOD, rough: 0.55, texK: 1.6, wear: 0, back: false, shade: (p) => { const d = Math.min(0.0342 - Math.abs(p.x), p.y - 0.0688, 0.1532 - p.y); return clamp01(0.5 - d * 60) * 0.7; } });
  const face = z + 0.006;
  if (!fp) { stock(f, tc); return; }
  // Прибор
  f.at(DIAL.x, DIAL.y, face, {}, () => {
    f.turned([[0.0146, 0.0052], [0.0156, 0.0064], [0.017, 0.0062], [0.0182, 0.0042], [0.0182, 0]], BRASS, 0, 0, 0, { ...BR, tex: 'none', ao: 0 }, 22);
    f.turned([[0.0148, 0.0012], [0.0146, 0.0052]], '#6b4a16', 0, 0, 0, { ...BR, ao: 0.4 }, 14);
    f.decal(ART, 0.03, 0.03, '#f6ecd4', 0, 0, 0.003, { sub: PIC.budget, tex: 'none', rough: 0.5, ao: 0 });
    f.turned([[0, 0.0066], [0.0022, 0.006], [0.0026, 0.0035]], BRASS, 0, 0, 0, { ...BR, tex: 'none', ao: 0 }, 10);
  });
  // Монетоприёмник: одна уже застряла
  f.at(0.0186, 0.1325, face, {}, () => {
    f.prism(roundRect(0.0235, 0.0385, 0.006, 2), 0.0032, BRASS, 0, 0, 0.0014, { ...BR, bevel: 0.0009, back: false, ao: 0, holes: [roundRect(0.0062, 0.0272, 0.003, 2)] });
    f.box(0.0056, 0.0262, 0.0006, 0, '#4a1204', 0, 0, 0.0006, { glow: 1.1, ao: 0, tex: 'none' });
    f.at(0.0002, 0.0045, 0.0052, { ry: RIGHT }, () => f.turned([[0, 0.0017], [0.0102, 0.0017], [0.0102, -0.0017], [0, -0.0017]], '#ffc02e', 0, 0, 0, { ...GOLD, rough: 0.3, tex: 'none', cell: ART, sub: PIC.coin, glow: FX.engrave + 1.4, ao: 0 }, 14));
    for (const s of [-1, 1]) screw(f, 0.0024, 0, s * 0.0166, 0.0028, { kind: 'slot', seg: 8, h: 0.0011, color: '#e2b95a', rz: 0.5 + s });
  });
  f.prism(roundRect(0.0605, 0.0128, 0.002, 1), 0.0014, BRASS, 0, 0.1033, face + 0.0004, { ...BR, back: false, bevel: 0.0004, ao: 0 });
  f.decal(ART, 0.0598, 0.0124, BRASS, 0, 0.1033, face + 0.0013, { sub: PIC.plate, ...BR, tex: 'none', glow: FX.engrave + 1.3, ao: 0 });
  // Тумблер под красным колпачком и две лампы
  f.at(-0.0195, 0.0825, face, {}, () => {
    f.box(0.02, 0.0165, 0.003, 0.001, INK, 0, 0, 0.0008, { rough: 0.4, ao: 0.1 });
    f.turned([[0, 0.0045], [0.0036, 0.0045], [0.0044, 0.0036], [0.0044, 0.002]], ALU, 0, -0.0015, 0, { ...STEEL, ao: 0 }, 8);
    f.hose([[0, -0.0015, 0.004], [0, 0.0012, 0.0085], [0, 0.0034, 0.0118]], (t) => 0.0012 + t * 0.0009, '#dfe4ec', { ...STEEL, tex: 'none', rad: 6, caps: true, ao: 0 }, 3);
    f.at(0, 0.0072, 0.003, { rx: -0.95 }, () => { for (const s of [-1, 1]) f.box(0.0014, 0.013, 0.0072, 0, '#d3232f', s * 0.0072, 0.0068, 0, { rough: 0.25, tex: 'none', ao: 0 }); f.box(0.0158, 0.0132, 0.0016, 0.0005, '#d3232f', 0, 0.0068, 0.0036, { rough: 0.25, tex: 'none', ao: 0 }); });
  });
  led(f, 0.0036, '#3ddc5b', 0.0065, 0.0825, face, { power: 0.9 }); led(f, 0.0036, '#ff8a1f', 0.0225, 0.0825, face, { power: 0.9 });
  for (const s of [-1, 1]) screw(f, 0.0023, s * 0.0305, 0.0725, face, { kind: 'slot', seg: 8, h: 0.0012 });
}

/** Приклад виден только со стороны: две стальные тяги, щека и рубчатый затыльник. */
function stock(f: Forge, tc: string) {
  for (const s of [-1, 1]) f.hose([[s * 0.022, 0.138, 0.1], [s * 0.02, 0.1395, 0.2], [s * 0.016, 0.137, 0.275]], 0.0068, TITAN, { ...STEEL, rad: 6 }, 3);
  f.hose([[0, 0.074, 0.1], [0, 0.066, 0.17], [0, 0.048, 0.278]], 0.0085, TITAN, { ...STEEL, rad: 6 }, 3);
  f.slab(fillet([[0.135, 0.147], [0.262, 0.1475, 0.008], [0.264, 0.128, 0.008], [0.14, 0.13, 0.006]], 1), 0.05, 0.004, CREAM, 0, 0.004, 0, ENAMEL);
  f.box(0.0512, 0.004, 0.1, 0, tc, 0, 0.1375, 0.2, PAINT);
  f.slab(fillet([[0.272, 0.166, 0.008], [0.292, 0.166, 0.01], [0.297, 0.09], [0.29, 0.02, 0.01], [0.272, 0.02, 0.006]], 1), 0.046, 0.004, IRON, 0, 0, 0, ANOD);
  f.slab(fillet([[0.292, 0.163, 0.006], [0.304, 0.16, 0.008], [0.309, 0.09], [0.302, 0.026, 0.008], [0.29, 0.023, 0.006]], 1), 0.044, 0.004, INK, 0, 0, 0, { ...RUBBER, tex: 'ribs' });
  f.hose([[0, 0.05, 0.27], [0, 0.082, 0.25], [0, 0.128, 0.235]], 0.0055, BRASS, { ...BR, rad: 5 }, 4);
}

/** Касса: эмалевый ящик с окном, две лампы в цоколях, щель для чека с зубчатым ножом. */
export function desk(f: Forge, tc: string, fp: boolean) {
  f.at(0, DESK.y, DESK.z, { rx: DESK.rx }, () => {
    f.box(0.07, 0.013, 0.043, fp ? 0.0025 : 0, IRON, 0, 0.0005, -0.004, ANOD);
    f.prism(fillet([[0.0405, 0.0065, 0.004], [0.0405, 0.0625, 0.014], [-0.0405, 0.0625, 0.014], [-0.0405, 0.0065, 0.004]], fp ? 3 : 2), 0.025, CREAM, 0, 0, -0.0065, { ...ENAMEL, bevel: fp ? 0.003 : 0, seg: 2, holeBevel: 0, holes: fp ? [roundRect(0.066, 0.043, 0.007, 2, 0, TUBE.y)] : [] });
    // Латунная рамка окна
    f.prism(roundRect(0.0705, 0.0475, 0.009, fp ? 3 : 1, 0, TUBE.y), 0.0036, BRASS, 0, 0, 0.0062, { ...BR, bevel: fp ? 0.0011 : 0, back: false, holeBevel: 0, holes: [roundRect(0.0635, 0.0405, 0.006, fp ? 3 : 1, 0, TUBE.y)], ao: 0 });
    f.box(0.066, 0.0435, 0.001, 0, '#07080c', 0, TUBE.y, fp ? -0.0085 : 0.0062, { ...VOID, ao: 0.9 });
    // Боковые щёки цвета команды и валик протяжки
    for (const s of [-1, 1]) f.box(0.0026, 0.034, 0.0165, fp ? 0.0008 : 0, tc, s * 0.0412, 0.032, -0.0065, PAINT);
    if (fp) for (const s of [-1, 1]) f.at(s * 0.0425, 0.0545, -0.0065, { ry: s * RIGHT }, () => { f.turned([[0, 0.0052], [0.0042, 0.0052], [0.005, 0.0042]], INK, 0, 0, 0, { rough: 0.4, ao: 0 }, 8); f.turned([[0.005, 0.0042], [0.005, -0.002]], INK, 0, 0, 0, { rough: 0.4, tex: 'knurl', texS: 0.7, ao: 0 }, 8); });
    // Щель и нож
    f.box(SLOT.w + 0.005, 0.003, 0.0095, fp ? 0.0008 : 0, IRON, SLOT.x, SLOT.y + 0.0003, SLOT.z, { ...ANOD, ao: 0 });
    f.box(SLOT.w, 0.0004, 0.0026, 0, '#050608', SLOT.x, SLOT.y + 0.002, SLOT.z, { ...VOID, ao: 1 });
    if (fp) { const n = 12, w = SLOT.w; f.prism([[-w / 2, 0], [w / 2, 0], ...Array.from({ length: n * 2 + 1 }, (_, i) => [w / 2 - (i / (n * 2)) * w, 0.0032 + (i & 1 ? 0.0016 : 0)])], 0.0007, ALU, SLOT.x, SLOT.y + 0.001, SLOT.z + 0.0034, { ...STEEL, tex: 'none', ao: 0, back: false }); }
    if (!fp) return;
    // Цоколи ламп, ножки-выводы, слюдяные шайбы и анодная сетка
    for (const s of [-1, 1]) f.at(s * TUBE.x, TUBE.y, TUBE.z, { rx: LEFT }, () => {
      f.turned([[0.0128, -0.0165], [0.0148, -0.0165], [0.0155, -0.0182], [0.0155, -0.0225]], '#1a1c25', 0, 0, 0, { rough: 0.35, tex: 'none', ao: 0.15 }, 11);
      f.turned([[0, -0.0163], [0.0124, -0.0163]], '#8f979f', 0, 0, 0, { rough: 0.6, tex: 'none', ao: 0.3 }, 12);
      f.turned([[0, 0.0191], [0.0105, 0.0191], [0.0118, 0.0186], [0.0118, 0.0176]], '#c9d1da', 0, 0, 0, { rough: 0.2, metal: 0.9, tex: 'none', ao: 0 }, 12);
      for (const x of [-0.0125, 0.0125]) f.rod(0.0004, 0.034, '#aeb6c4', x, -0.001, 0.001, { tex: 'none', metal: 0.8, ao: 0 }, 3);
    });
    for (const s of [-1, 1]) screw(f, 0.0022, s * 0.0365, 0.0125, 0.006, { kind: 'slot', seg: 8, h: 0.001 });
  });
}

/** Щёки барабана: точёные обода, вилка с осью, стяжки. Стекло — отдельно, в общем стеклянном меше. */
export function drumFrame(f: Forge, tc: string, fp: boolean) {
  const { y, z, r, half } = DRUM, seg = fp ? 28 : 14;
  for (const s of [-1, 1]) f.at(s * half, y, z, { ry: s * RIGHT }, () => {
    f.turned(fp && s < 0 ? [[r - 0.0085, 0.0008], [r - 0.0074, 0.0046], [r + 0.0018, 0.0046], [r + 0.0034, 0.0026], [r + 0.0034, -0.004]] : [[r - 0.0085, 0.0008], [r - 0.006, 0.005], [r + 0.0034, 0.002], [r + 0.0034, -0.004]], BRASS, 0, 0, 0, { ...BR, ao: 0 }, fp && s > 0 ? 20 : seg);
    if (fp && s < 0) for (let i = 0; i < 8; i++) { const a = 0.31 + (i / 8) * 6.2832; rivet(f, 0.0021, Math.cos(a) * (r - 0.0042), Math.sin(a) * (r - 0.0042), 0.0046, ALU); }
    // Вилка: держит ось и уходит вверх под блок подачи; ступица с маслёнкой
    f.prism(fillet([[0.0095, 0.106], [0.0125, 0.03, 0.02], [0.0205, 0], [0.0145, -0.0165, 0.012], [-0.0145, -0.0165, 0.012], [-0.0205, 0], [-0.0125, 0.03, 0.02], [-0.0095, 0.106]], fp && s < 0 ? 2 : 1), 0.0048, IRON, 0, 0, 0.0088, { ...ANOD, bevel: fp && s < 0 ? 0.0013 : 0, back: false });
    f.turned(fp && s < 0 ? [[0, 0.0175], [0.006, 0.0175], [0.0072, 0.0163], [0.0072, 0.0142], [0.0112, 0.0138], [0.0122, 0.0126], [0.0122, 0.0106]] : [[0, 0.017], [0.0115, 0.0145], [0.0122, 0.0106]], BRASS, 0, 0, 0, { ...BR, ao: 0 }, fp ? 11 : 8);
    if (fp && s < 0) { screw(f, 0.0032, 0, 0.0865, 0.0112, { kind: 'hex', seg: 8, h: 0.0016 }); f.prism(roundRect(0.0072, 0.034, 0.0036, 2, 0, 0.0525), 0.0012, tc, 0, 0, 0.0114, { ...PAINT, back: false, ao: 0 }); }
  });
  // Стяжки между ободами
  for (const a of fp ? [-0.35, -1.57, -2.79] : [-0.7, -2.44]) f.at(0, y + Math.sin(a) * (r + 0.0052), z - Math.cos(a) * (r + 0.0052), { ry: RIGHT }, () => { f.rod(0.0036, half * 2 + 0.004, ALU, 0, 0, 0, STEEL, fp ? 7 : 5); if (fp) for (const s of [-1, 1]) f.turned([[0, 0.0032], [0.0048, 0.0024], [0.0052, -0.006]], BRASS, 0, 0, s * (half + 0.001), { ...BR, tex: 'none', rx: s < 0 ? Math.PI : 0 }, 6); });
}

/**
 * Перфорированный кожух: каждая ячейка — кусок трубы с удлинённым окном, у окна есть стенки. Изнутри трубу закрывают стволы,
 * поэтому внутренней стороны нет; у окон, которые стрелок никогда не увидит, нет и стенок.
 * Ось — Z, от z0 вперёд на len; ряды сдвинуты через один.
 */
function jacket(f: Forge, R: number, t: number, z0: number, len: number, cols: number, rows: number, color: string, fp: boolean, o: Opt) {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], out = [[-0.5, -0.5], [0, -0.5], [0.5, -0.5], [0.5, 0], [0.5, 0.5], [0, 0.5], [-0.5, 0.5], [-0.5, 0]], W = 0.31, H = 0.4, hole = [[-W, -H * 0.62], [0, -H], [W, -H * 0.62], [W, 0], [W, H * 0.62], [0, H], [-W, H * 0.62], [-W, 0]];
  const da = (Math.PI * 2) / cols, dz = len / rows;
  const v = (a: number, z: number, r: number, nx: number, ny: number, nz: number) => { pos.push(Math.cos(a) * r, Math.sin(a) * r, z); nor.push(nx, ny, nz); return pos.length / 3 - 1; };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a0 = (i + (j & 1) * 0.5) * da, zc = z0 - (j + 0.5) * dz, ring = [out, hole].map((c) => c.map(([u, w]) => { const a = a0 + u * da; return v(a, zc - w * dz, R, Math.cos(a), Math.sin(a), 0); }));
    for (let k = 0; k < 8; k++) { const n = (k + 1) % 8, [p, q, c, d] = [ring[0][k], ring[0][n], ring[1][n], ring[1][k]]; idx.push(p, c, q, p, d, c); }
    if (!fp || Math.cos(a0 - 2.4) < -0.1) continue;
    const wall = hole.map(([u, w]) => { const a = a0 + u * da, l = Math.hypot(u / W, w / H) || 1, tu = -u / W / l, tw = -w / H / l; return [R, R - t].map((r) => v(a, zc - w * dz, r, -Math.sin(a) * tu, Math.cos(a) * tu, -tw)); });
    for (let k = 0; k < 8; k++) { const n = (k + 1) % 8; idx.push(wall[k][0], wall[n][1], wall[n][0], wall[k][0], wall[k][1], wall[n][1]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  f.add(g, color, 0, BY, 0, { ...o, shade: (p) => (Math.hypot(p.x, p.y - BY) < R - t * 0.5 ? 0.7 : 0.05) });
}

/** Кожух охлаждения, кольца, зенитный прицел-паутинка и цевьё под левую руку. */
export function cooling(f: Forge, tc: string, fp: boolean) {
  const n = fp ? 20 : 12, z1 = -0.417;
  jacket(f, 0.0455, 0.003, -0.239, -z1 - 0.239, fp ? 8 : 7, fp ? 4 : 3, '#5a6273', fp, { ...STEEL, rough: 0.36, tex: 'none', wear: 0 });
  // Передняя обойма: латунь, цвет команды, проточка
  f.turned(fp ? [[0.0425, z1 + 0.003], [0.0486, z1 + 0.002], [0.0486, z1 - 0.004]] : [[0.0425, z1 + 0.002], [0.0486, z1 + 0.002], [0.0486, z1 - 0.004]], BRASS, 0, BY, 0, BR, n);
  f.turned([[0.0474, z1 - 0.004], [0.0474, z1 - 0.013]], tc, 0, BY, 0, { ...PAINT, glow: 0.12 }, n);
  f.turned(fp ? [[0.0486, z1 - 0.013], [0.0486, z1 - 0.0175], [0.0468, z1 - 0.0195], [0.0395, z1 - 0.0195], [0.039, z1 + 0.003]] : [[0.0486, z1 - 0.013], [0.0486, z1 - 0.019], [0.039, z1 - 0.019], [0.039, z1]], BRASS, 0, BY, 0, BR, n);
  // Паутинка: по ней водят, а не целятся
  const sy = BY + 0.0465, R = 0.0235, cy = sy + 0.0155 + R, zs = z1 - 0.006;
  f.box(0.013, 0.007, 0.012, fp ? 0.0015 : 0, IRON, 0, sy + 0.0025, zs, ANOD);
  f.rod(0.0021, 0.014, ALU, 0, sy + 0.0095, zs, { ...STEEL, rx: RIGHT }, 6);
  f.torus(R, fp ? 0.0014 : 0.0018, BRASS, 0, cy, zs, { ...BR, tex: 'none' }, fp ? 20 : 12, 3); f.torus(R * 0.46, 0.0009, BRASS, 0, cy, zs, { ...BR, tex: 'none' }, fp ? 14 : 8, 3);
  for (let i = 0; i < 4; i++) { const a = i * RIGHT + Math.PI / 4; f.box(R * 0.82, 0.0009, 0.0009, 0, BRASS, Math.cos(a) * R * 0.57, cy + Math.sin(a) * R * 0.57, zs, { ...BR, tex: 'none', rz: a }); }
  f.ball(0.0021, tc, 0, cy, zs, { glow: 1.6 }, 6);
  // Направляющая и цевьё: столбик монет в рубчатой обойме
  f.slab(fillet([[-0.238, 0.07], [-0.238, 0.054, 0.004], [-0.385, 0.054, 0.004], [-0.393, 0.066]], 1), 0.028, fp ? 0.0022 : 0, IRON, 0, 0, 0, ANOD);
  f.at(0, 0.052, FORE, { rx: LEFT }, () => {
    f.turned([[0.0158, 0.004], [0.0205, 0.002], [0.0205, -0.0045], [0.0168, -0.0085]], BRASS, 0, 0, 0, BR, fp ? 9 : 8);
    f.turned([[0.0168, -0.0085], [0.0184, -0.03], [0.0168, -0.08]], '#20242f', 0, 0, 0, { ...SOFT, tex: 'ribs', texS: 1.5, texK: 1.2 }, fp ? 10 : 8);
    f.turned([[0.0168, -0.08], [0.0192, -0.081], [0.0192, -0.0865], [0.0172, -0.0875]], tc, 0, 0, 0, PAINT, fp ? 10 : 8);
    f.turned([[0.0172, -0.0875], [0.0215, -0.0885], [0.0215, -0.0955], [0, -0.0962]], '#ffc02e', 0, 0, 0, { ...GOLD, tex: 'none', cell: ART, sub: PIC.coin, glow: FX.engrave + 1.4 }, fp ? 12 : 8);
  });
}

const TEMPER = ['#aab3c1', '#b3a68c', '#a08466', '#73708c', '#4c5568'].map((c) => new THREE.Color(c));
/** Цвета побежалости у дульного среза: очередями его греют, пока не посинеет. */
const temper = (p: THREE.Vector3, c: THREE.Color) => { const k = clamp01((-0.165 - p.z) / 0.085) * (TEMPER.length - 1), i = Math.min(TEMPER.length - 2, Math.floor(k)); c.copy(TEMPER[i]).lerp(TEMPER[i + 1], k - i); };

/** Блок стволов вокруг своей оси: шесть стволов с дульными срезами, обойма, раскалённая сердцевина. Начало — у цапфы. */
export function barrelBlock(f: Forge, fp: boolean) {
  const n = 6, R = 0.0268, seg = fp ? 8 : 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, x = Math.cos(a) * R, y = Math.sin(a) * R;
    f.turned([[0.0088, 0.03], [0.0088, -0.194]], '#aab3c1', x, y, 0, { ...STEEL, rough: 0.26 }, seg);
    // Дульное утолщение, скос среза, нарезная чернота внутри
    f.turned(fp ? [[0.0088, -0.1945], [0.0116, -0.196], [0.0116, -0.2205], [0.01, -0.2235], [0.0116, -0.2265], [0.0116, -0.2555], [0.0098, -0.26], [0.0068, -0.26]] : [[0.0088, -0.194], [0.0116, -0.2], [0.0116, -0.25], [0.0098, -0.26], [0.0062, -0.26]], '#aab3c1', x, y, 0, { ...STEEL, rough: 0.3, tint: temper, texK: 0.45 }, seg);
    if (fp) f.turned([[0.0068, -0.26], [0.0056, -0.238]], '#7a5a34', x, y, 0, { ...STEEL, shade: (p) => clamp01((-0.257 - p.z) / -0.016) }, 8);
    f.add(new THREE.CircleGeometry(0.0064, 8), '#040405', x, y, fp ? -0.24 : -0.2602, { ...VOID, ry: Math.PI });
  }
  f.rod(0.0092, 0.225, '#ff9a2b', 0, 0, -0.085, { glow: 0.95 }, fp ? 8 : 5);
  // Обойма стягивает стволы сразу за дульными утолщениями
  const ears = fillet(Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2, r = i & 1 ? 0.0315 : 0.0425; return [Math.cos(a) * r, Math.sin(a) * r, 0.007]; }), 1);
  f.prism(ears, 0.0095, BRASS, 0, 0, -0.1865, { ...BR, bevel: fp ? 0.0014 : 0 });
  f.turned([[0.012, -0.19], [0.012, -0.199], [0.009, -0.204], [0, -0.206]], ALU, 0, 0, 0, STEEL, fp ? 12 : 6);
}

/** Крышка воронки: петля спереди, язычок под палец сзади. Начало — ось петли. */
export function lid(f: Forge, tc: string, fp: boolean) {
  f.prism(roundRect(0.066, 0.083, 0.009, fp ? 2 : 1), 0.0095, tc, 0, 0.0038, 0.0445, { ...PAINT, rx: LEFT, bevel: fp ? 0.0024 : 0, seg: 2, back: false });
  f.prism(roundRect(0.0675, 0.0845, 0.0095, fp ? 2 : 1), 0.0024, BRASS, 0, 0.0002, 0.0445, { ...BR, rx: LEFT });
  f.decal(ART, 0.045, 0.056, tc, 0, 0.0088, 0.0455, { sub: PIC.feed, ...PAINT, rx: LEFT });
  if (fp) for (const s of [-1, 1]) rivet(f, 0.0026, s * 0.0265, 0.0084, 0.0135, ALU, { rx: LEFT });
  // Изнанка видна, пока сыплешь мелочь
  f.box(0.054, 0.0012, 0.066, 0, INK, 0, -0.0012, 0.0445, { rough: 0.6, tex: 'stipple' }); if (fp) f.decal('pay', 0.044, 0.022, '#ffd23f', 0, -0.0021, 0.046, { rx: RIGHT, tex: 'none', rough: 0.5 });
  // Язычок и петля
  f.box(0.022, 0.0075, 0.013, fp ? 0.002 : 0, BRASS, 0, 0.0095, 0.0855, { ...BR, tex: 'none' });
  if (fp) for (let i = 0; i < 3; i++) f.box(0.0185, 0.0009, 0.0011, 0, '#7a5416', 0, 0.0135, 0.0822 + i * 0.003, { tex: 'none', ao: 0.4 });
  for (const x of [-0.021, 0, 0.021]) f.rod(0.0046, 0.0165, x ? IRON : BRASS, x, 0.0005, 0.0005, { ...STEEL, ry: RIGHT }, fp ? 7 : 5);
}

/** Мешалка лототрона на оси барабана: четыре лопатки гоняют монеты по кругу. */
export function agitator(f: Forge, tc: string, fp: boolean) {
  const w = DRUM.half * 2 - 0.006;
  f.at(0, 0, 0, { ry: RIGHT }, () => {
    f.turned([[0.0155, w / 2], [0.0125, w / 2 - 0.012], [0.0125, -w / 2 + 0.012], [0.0155, -w / 2]], tc, 0, 0, 0, { ...PAINT, glow: 0.1 }, fp ? 10 : 7);
    for (let i = 0; i < 4; i++) f.at(0, 0, 0, { rz: i * RIGHT }, () => f.prism(fillet([[0.01, -0.0035], [0.03, -0.0035, 0.01], [0.044, 0.005, 0.003], [0.0425, 0.008, 0.002], [0.029, 0.0012, 0.01], [0.01, 0.0035]], 1), w - 0.012, TITAN, 0, 0, 0, STEEL));
  });
}

/** Рычаг «однорукого бандита»: дёргаешь — барабан раскручивается, деньги тоже. Начало — ось рычага. */
export function lever(f: Forge, fp: boolean) {
  f.at(0, 0, 0, { ry: RIGHT }, () => f.turned([[0, 0.009], [0.0065, 0.009], [0.008, 0.007], [0.008, 0]], ALU, 0, 0, 0, STEEL, fp ? 12 : 7));
  f.hose([[0.0045, 0.002, 0], [0.007, 0.024, 0.0015], [0.0135, 0.05, 0.0025], [0.0165, 0.079, 0.003]], (t) => 0.0034 - t * 0.0009, '#dfe4ec', { ...STEEL, tex: 'none', rough: 0.16, rad: fp ? 6 : 4 }, fp ? 5 : 3);
  f.at(0.0165, 0.08, 0.003, { rx: LEFT, ry: 0.05 }, () => f.turned([[0.0032, 0.0045], [0.0058, 0.003], [0.0058, 0.0004], [0.0032, -0.001]], BRASS, 0, 0, 0, { ...BR, tex: 'none' }, fp ? 10 : 6));
  f.add(new THREE.SphereGeometry(0.0118, fp ? 13 : 8, fp ? 8 : 6), '#c8101f', 0.0168, 0.0935, 0.003, { rough: 0.08, tex: 'none', wear: 0, ao: 0 });
}
