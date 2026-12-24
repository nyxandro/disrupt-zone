/**
 * Части Диффузора: корпус офисного принтера, труба из карбона, люк казённика, кольца-шумоподавители, рука-дульный срез.
 * fp — вид из глаз: казённик, пульт и картридж подробны, низ и правый бок — экономно.
 */
import * as THREE from 'three';
import { rr, text } from './atlas';
import { INKS } from './diffusion';
import { ANOD, CARBON, fillet, type Forge, GOLD, type Opt, roundRect, RUBBER, STEEL, VOID } from './forge';
import { screw, slots } from './hardware';
import { defineArt, onArt, sticker } from './officeArt';

export const TY = 0.13;
/** Кольца: первое — комок недосчитанных кубиков, последнее — ровный обруч. */
export const RING = { n: 5, z: -0.301, step: 0.0365, r: 0.0752, w: 0.0092 } as const;
/** Ось люка казённика и место экрана: их крутит анимация. */
export const HATCH = { x: 0.08, r: 0.068 } as const;
export const SCREEN = { x: -0.0905, y: 0.142, z: -0.0635, w: 0.15, h: 0.1125 } as const;
/** Корни пальцев и второй сустав в плоскости «радиус — ось»: вокруг них гнёт шейдер. */
export const JOINT = { r0: 0.064, z0: -0.512, r1: 0.0905, z1: -0.584 } as const;

export const IVORY = '#cfc4ab', GRAPH = '#2a2d39', INK = '#13141b', ALU = '#959cab';
const SAND = '#a89c82', LEFT = -Math.PI / 2, RIGHT = Math.PI / 2;
export const ABS: Opt = { rough: 0.38, texK: 0.75, wear: 0.25 }, SATIN: Opt = { rough: 0.4, texK: 0.8, wear: 0.4 };

const LCD = defineArt('diff/lcd', 210, 84, (g, w, h) => {
  text(g, 'ЗАМЯТИЕ', w / 2 + 14, 21, 27, '#1b260a', 150); text(g, 'ОДНОГО ПАЛЬЦА', w / 2, 48, 21, '#1b260a', w - 10); text(g, 'осталось: 6 · лоток 2', w / 2, 70, 14.5, '#1b260a', w - 12, 700);
  g.strokeStyle = '#1b260a'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); g.moveTo(23, 8); g.lineTo(38, 33); g.lineTo(8, 33); g.closePath(); g.stroke(); g.fillStyle = '#1b260a'; g.fillRect(21.6, 16, 3, 9); g.fillRect(21.6, 27, 3, 3);
});
const DIAL = defineArt('diff/dial', 500, 21, (g, w, h) => { ['◂ ШУМ', 'НЕ СОВАТЬ ПАЛЬЦЫ', 'ИХ И ТАК ШЕСТЬ', 'ВЗРЫВ ▸'].forEach((t, i) => text(g, t, w * (i + 0.5) / 4, h / 2 + 1, 12.5, '#c4bfae', w / 4 - 8)); });
export const TONER = defineArt('diff/toner', 216, 84, (g, w, h) => {
  [['C', 'слёзы', 'дизайнера'], ['M', 'стыд', 'заказчика'], ['Y', 'жёлтая', 'пресса']].forEach(([a, b, c], i) => { const x = i * 72; rr(g, x + 3, 3, 66, h - 6, 6, '#c2beb2'); rr(g, x + 3, 3, 66, 14, 5, INKS[i]); text(g, a, x + 36, 38, 34, '#15161f'); text(g, b, x + 36, 60, 11, '#15161f', 60); text(g, c, x + 36, 72, 11, '#15161f', 60); });
});
export const SHEET = defineArt('diff/sheet', 130, 168, (g, w, h) => {
  g.fillStyle = '#bdb9ac'; g.fillRect(0, 0, w, h); const b = g.createRadialGradient(65, 58, 6, 65, 58, 62); b.addColorStop(0, '#fff3b0'); b.addColorStop(0.35, '#ff9a2e'); b.addColorStop(0.7, '#d4326c'); b.addColorStop(1, '#4a1d86'); g.fillStyle = b; g.fillRect(12, 12, 106, 92);
  g.fillStyle = '#ffd23f'; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i * 0.2618, r = i & 1 ? 25 : 40; g.lineTo(65 + Math.cos(a) * r, 58 + Math.sin(a) * r); } g.fill();
  g.strokeStyle = '#7a2438'; g.lineCap = 'round'; for (const [lw, c] of [[11, '#7a2438'], [7.5, '#f5ab88']] as const) { g.strokeStyle = c; g.lineWidth = lw; for (let i = 0; i < 6; i++) { const a = -2.5 + i * 0.38; g.beginPath(); g.moveTo(65, 74); g.lineTo(65 + Math.cos(a) * 32, 74 + Math.sin(a) * 34); g.stroke(); } g.lineWidth = lw * 2.4; g.beginPath(); g.moveTo(65, 77); g.lineTo(65, 92); g.stroke(); }
  text(g, 'ВЗРЫЪВ (генер.)', 65, 118, 13, '#15161f', 104); text(g, '100% сделано человеком', 65, 132, 8, '#8b2f3c', 104, 700); g.fillStyle = '#9a9ba6'; for (let i = 0; i < 3; i++) g.fillRect(12, 142 + i * 7, i === 2 ? 48 : 106, 3);
});
const TAG = defineArt('diff/tag', 170, 70, (g, w, h) => {
  rr(g, 1, 1, w - 2, h - 2, 7, '#c8c4b8'); rr(g, 1, 1, w - 2, 18, 7, '#d3232f'); text(g, 'ОТК · ПРИНЯТО НЕ ГЛЯДЯ', w / 2, 11, 10.5, '#fff', w - 14); text(g, 'пальцев по ГОСТу: 5', 62, 31, 9.5, '#15161f', 108, 700); text(g, 'по факту: 6 (бонус)', 62, 44, 9.5, '#15161f', 108, 700); text(g, 'инженер: GPT-подвал', 62, 57, 9.5, '#15161f', 108, 700);
  g.strokeStyle = '#2a50c8'; g.lineWidth = 2; g.beginPath(); g.arc(143, 43, 17, 0, 7); g.stroke(); text(g, 'БРАК', 143, 40, 10, '#2a50c8', 28); text(g, 'НОРМА', 143, 50, 7.5, '#2a50c8', 28);
});

const LOGO = defineArt('diff/logo', 240, 48, (g, w, h) => { text(g, 'ДИФФУЗОР', w / 2, h * 0.4, 33, '#22242f', w - 8); [...INKS, '#22242f'].forEach((c, i) => { g.fillStyle = c; g.fillRect(24 + i * 50, h - 9, 43, 6); }); });

const shell = (grow: number, seg: number) => fillet([[0.086 + grow, 0.06 - grow, 0.03], [0.086 + grow, 0.206 + grow, 0.02], [-0.086 - grow, 0.206 + grow, 0.02], [-0.086 - grow, 0.06 - grow, 0.03]], seg);

/** Корпус принтера: тёмный сердечник и три оболочки со щелями между ними. */
export function printer(f: Forge, tc: string, fp: boolean) {
  const s = fp ? 3 : 1;
  f.prism(shell(-0.003, s), 0.236, INK, 0, 0, -0.15, { rough: 0.7, tex: 'none', back: false });
  f.prism(shell(0.001, s), 0.015, GRAPH, 0, 0, -0.0355, { ...SATIN, bevel: 0.003, seg: fp ? 2 : 1, back: false });
  f.prism(shell(0, s), 0.158, IVORY, 0, 0, -0.1245, { ...ABS, bevel: fp ? 0.0014 : 0, back: false });
  f.at(0, 0, -0.2415, { ry: Math.PI }, () => f.prism(shell(0, s), 0.072, IVORY, 0, 0, 0, { ...ABS, bevel: 0.016, seg: fp ? 3 : 1, back: false }));
  // Уплотнители там, где труба выходит из корпуса; цветная полоска в щели; лоток с бумагой под брюхом
  if (fp) { f.torus(0.0615, 0.0036, INK, 0, TY, -0.0275, { ...RUBBER, tex: 'none' }, 26, 3); f.torus(0.0605, 0.0036, INK, 0, TY, -0.2785, { ...RUBBER, tex: 'none' }, 14, 3); }
  f.prism(shell(0.0006, s), 0.0032, tc, 0, 0, -0.0452, { rough: 0.35, back: false });
  f.prism(roundRect(0.138, 0.017, 0.004, 1, 0, 0.0525), 0.19, GRAPH, 0, 0, -0.14, { ...SATIN, bevel: fp ? 0.002 : 0 });
  f.box(0.124, 0.0052, 0.192, 0, '#c9c5b8', 0, 0.0535, -0.14, { rough: 0.8, tex: 'ribs', texS: 0.12, texK: 0.5 });
  if (fp) {
    // Тыльная рамка лицом к стрелку: винты, прорези, гнездо с флешкой «взрыв_финал_ФИНАЛ2»
    for (const [x, y] of [[-0.0755, 0.1605], [-0.0655, 0.0745]]) screw(f, 0.0038, x, y, -0.028, { kind: 'cross', seg: 8 });
    for (let i = 0; i < 4; i++) f.add(new THREE.PlaneGeometry(0.0125, 0.0024), '#07080b', -0.0725, 0.1465 - i * 0.0052, -0.0277, VOID);
    f.box(0.0165, 0.0085, 0.0016, 0, '#c3c9d4', -0.0705, 0.0985, -0.0278, { ...STEEL, tex: 'none' }); f.box(0.0135, 0.0056, 0.018, 0, '#aeb6c4', -0.0705, 0.0985, -0.021, { ...STEEL, tex: 'none' });
    f.box(0.0175, 0.0088, 0.029, 0.0022, tc, -0.0705, 0.0985, -0.0005, { rough: 0.3, tex: 'none' }); f.box(0.0042, 0.0022, 0.0008, 0, '#7dff9a', -0.0705, 0.0985, 0.0143, { glow: 1.1, ao: 0 });
    f.box(0.05, 0.007, 0.004, 0.0015, INK, 0, 0.0485, -0.0435, SATIN); f.groove([[-0.0864, 0.075, -0.05], [-0.0864, 0.075, -0.2]], [-1, 0, 0], 0.0018, INK);
  }
  // Правый бок виден только со стороны: вывеска, решётка, наклейка приёмки
  if (!fp) f.at(0.086, 0, 0, { ry: RIGHT }, () => {
    sticker(f, LOGO, 0.15, 0.03, IVORY, 0.125, 0.172, 0.0006, ABS); sticker(f, TAG, 0.068, 0.028, '#f3efe4', 0.082, 0.128, 0.0007, { rough: 0.5, tex: 'none', rz: 0.04 });
    f.prism(roundRect(0.064, 0.044, 0.005, 1, 0.164, 0.122), 0.0026, SAND, 0, 0, 0.0004, { ...ABS, bevel: 0.0008, back: false, holes: slots(4, 0.052, 0.0042, 0.0095, { x: 0.164, y: 0.122, vertical: true }) }); f.add(new THREE.PlaneGeometry(0.058, 0.04), INK, 0.164, 0.122, 0.0003, VOID);
    f.box(0.14, 0.0032, 0.0012, 0, tc, 0.125, 0.092, 0.0002, { rough: 0.35 });
  });
  // Гнездо картриджа: рамка, чёрное дно, золотые контакты
  f.at(0, 0.206, -0.12, { rx: LEFT }, () => {
    f.prism(roundRect(0.138, 0.106, 0.011, fp ? 3 : 1), 0.013, GRAPH, 0, 0, 0.0035, { ...SATIN, bevel: fp ? 0.0022 : 0, back: false, holes: [roundRect(0.123, 0.091, 0.006, fp ? 1 : 0)] });
    f.add(new THREE.PlaneGeometry(0.123, 0.091), INK, 0, 0, 0.0004, VOID);
    for (let i = 0; i < (fp ? 6 : 0); i++) f.box(0.0082, 0.012, 0.0008, 0, '#ffc93d', (i - 2.5) * 0.0155, 0.03, 0.0008, { ...GOLD, tex: 'none' });
  });
  feeder(f, fp);
}

/** Подача бумаги: щель, наклонная опора и два ограничителя. */
function feeder(f: Forge, fp: boolean) {
  f.box(0.128, 0.018, 0.034, fp ? 0.005 : 0.003, GRAPH, 0, 0.209, -0.209, SATIN); f.box(0.108, 0.002, 0.007, 0, INK, 0, 0.2178, -0.2015, VOID);
  f.at(0, 0.2135, -0.2125, { rx: -0.5 }, () => {
    f.prism(fillet([[0.058, 0, 0], [0.052, 0.062, 0.01], [0.03, 0.074, 0.012], [-0.03, 0.074, 0.012], [-0.052, 0.062, 0.01], [-0.058, 0, 0]], fp ? 2 : 1), 0.0045, IVORY, 0, 0, -0.004, { ...ABS, bevel: 0.0014, back: !fp });
    if (fp) for (const x of [-1, 1]) { f.box(0.004, 0.034, 0.012, 0, '#2c6fd6', x * 0.0535, 0.026, 0.0045, { rough: 0.3 }); f.box(0.013, 0.009, 0.0035, 0, '#2c6fd6', x * 0.0475, 0.014, 0.001, { rough: 0.3 }); }
  });
}

/** Пульт копира лицом к стрелку: зелёный экранчик, ПУСК, СТОП и пара клавиш, которых никто не нажимал. */
export function desk(f: Forge, tc: string, fp: boolean) {
  f.slab(fillet([[-0.03, 0.2], [-0.012, 0.176, 0.004], [-0.0035, 0.18, 0.004], [-0.0195, 0.2295, 0.005], [-0.047, 0.2235, 0.006], [-0.058, 0.2]], fp ? 2 : 1), 0.156, 0.0028, GRAPH, 0, 0, 0, SATIN);
  f.at(0, 0.2045, -0.0112, { rx: -0.31 }, () => {
    if (fp) f.prism(roundRect(0.148, 0.043, 0.005, 2), 0.0026, INK, 0, 0, 0.0006, { rough: 0.22, tex: 'none', bevel: 0.0008, back: false, holes: [roundRect(0.0845, 0.0325, 0.002, 1, -0.0265, 0)] });
    f.box(0.0845, 0.0325, 0.001, 0, '#a9c43a', -0.0265, 0, 0.0003, { glow: 0.42, rough: 0.25, ao: 0 });
    sticker(f, LCD, 0.0815, 0.0326, '#a9c43a', -0.0265, 0, 0.001, { glow: 0.42, rough: 0.25, tex: 'none', ao: 0 }); // подложка в цвет экрана: иначе края букв темнеют и надпись слипается
    if (!fp) { f.drum(0.0085, 0.006, '#23d05a', 0.056, 0, 0.002, { glow: 0.7 }, 8); f.drum(0.0062, 0.006, '#ff3b47', 0.0325, 0, 0.002, { glow: 0.6 }, 6); return; }
    const button = (x: number, y: number, r: number, c: string, k: number) => { f.turned([[r * 0.98, 0.0022], [r * 1.12, 0.0034], [r * 1.24, 0.0032], [r * 1.3, 0.0016]], ALU, x, y, 0, STEEL, 12); f.turned([[0, 0.0052], [r * 0.6, 0.0049], [r * 0.88, 0.0038], [r * 0.97, 0.002]], c, x, y, 0, { glow: k, rough: 0.18, tex: 'none' }, 12); };
    button(0.0585, 0, 0.0082, '#1fd45c', 0.75); button(0.0345, 0.0062, 0.0056, '#ff3540', 0.6);
    // Треугольник пуска и квадрат стопа
    f.prism([[0.0038, 0], [-0.0022, 0.0034], [-0.0022, -0.0034]], 0.0008, '#f4fff6', 0.0588, 0, 0.0054, { rough: 0.4, tex: 'none', ao: 0 }); f.box(0.0034, 0.0034, 0.0008, 0, '#fff2f2', 0.0345, 0.0062, 0.0046, { tex: 'none', ao: 0 });
    for (let i = 0; i < 3; i++) f.box(0.0062, 0.0046, 0.0034, 0.0011, ['#8d919d', '#8d919d', tc][i], 0.0267 + i * 0.0078, -0.0088, 0.0026, { rough: 0.45 });
  });
}

/** Труба: рёбристый казённик с обоймой, карбоновый ствол, хомуты. Казённик заканчивается плоскостью z = zb. */
export function tube(f: Forge, tc: string, fp: boolean, zb: number) {
  const n = fp ? 22 : 16;
  f.turned([[0.0602, zb], [0.0602, -0.028]], GRAPH, 0, TY, 0, { rough: 0.55, tex: 'ribs', texS: 0.55, texK: 0.7 }, n);
  f.turned([[0.0585, -0.27], [0.0585, -0.462]], '#1d1f29', 0, TY, 0, { ...CARBON, rough: 0.2 }, fp ? 20 : 10);
  // Обойма люка: точёный алюминий с проточкой, внутри — патронник
  f.turned(fp ? [[0.0505, zb - 0.02], [0.0505, zb + 0.0135], [0.071, zb + 0.0145], [0.0728, zb + 0.0125], [0.0728, zb + 0.0068], [0.0702, zb + 0.005], [0.0728, zb + 0.0026], [0.0728, zb - 0.004], [0.06, zb - 0.0058]] : [[0.0505, zb - 0.03], [0.0505, zb + 0.0145], [0.0728, zb + 0.0145], [0.0728, zb - 0.0058], [0.06, zb - 0.0058]], ALU, 0, TY, 0, { ...STEEL, rough: 0.46, texK: 0.6 }, fp ? 34 : n);
  f.turned([[0.0712, zb + 0.0062], [0.0712, zb + 0.0034]], tc, 0, TY, 0, { glow: 0.55, ao: 0 }, fp ? 34 : n);
  for (let i = 0; i < (fp ? 6 : 0); i++) { const a = i * 1.0472 + 0.39; f.box(0.0075, 0.0032, 0.022, 0, '#ffc93d', Math.cos(a) * 0.0488, TY + Math.sin(a) * 0.0488, zb - 0.004, { ...GOLD, rz: a + RIGHT, tex: 'none' }); }
  // Неподвижная половина петли справа
  f.at(HATCH.x, TY, zb + 0.0125, {}, () => { f.box(0.017, 0.05, 0.013, 0, GRAPH, -0.006, 0, -0.0095, ANOD); for (const y of [-1, 1]) { f.rod(0.0056, 0.014, ALU, 0, y * 0.0185, 0, { ...STEEL, rx: RIGHT }, fp ? 10 : 6); if (fp) screw(f, 0.0036, 0, y * 0.0255, 0, { rx: -y * RIGHT, kind: 'hex', seg: 8 }); } });
}

/** Люк с иллюминатором, начало координат — ось петли: лицо в +Z, середина стекла слева. */
export function hatch(f: Forge, tc: string, fp: boolean) {
  const n = fp ? 32 : 16, R = HATCH.r;
  f.at(-HATCH.x, 0, 0, {}, () => {
    f.turned(fp ? [[0.0445, 0.002], [0.0445, 0.0145], [0.046, 0.0165], [0.0492, 0.0165], [0.0502, 0.0152]] : [[0.0445, 0.002], [0.0445, 0.0165], [0.0502, 0.0152]], '#23262f', 0, 0, 0, { rough: 0.7, tex: 'none' }, n);
    // Кольцо люка: наклонный циферблат, фаска, накатка под перчатку
    f.turned([[0.0502, 0.0152], [0.0516, 0.0172], [0.0634, 0.0136], [0.066, 0.0112]], '#4a4f5e', 0, 0, 0, { rough: 0.34, metal: 0.85, tex: 'brushed', texK: 0.7 }, n);
    f.turned([[0.066, 0.0112], [R, 0.009], [R, 0.0008]], '#4a4f5e', 0, 0, 0, { rough: 0.38, metal: 0.8, tex: fp ? 'knurl' : 'none', texK: 0.8 }, n); f.turned([[R, 0.0008], [0.0445, 0]], '#5d6373', 0, 0, 0, { ...STEEL, rough: 0.5 }, n); if (fp) f.turned([[0.0585, -0.0002], [0.055, -0.0022], [0.0515, -0.0002]], '#b3202b', 0, 0, 0, { ...RUBBER, tex: 'none' }, 22);
    f.torus(0.0506, 0.0013, tc, 0, 0, 0.0162, { glow: 0.5, rough: 0.3 }, n, 4);
    if (fp) {
      // Надпись по кругу: полоса картинки гнётся вдоль циферблата
      const g = new THREE.BufferGeometry(), pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], m = 30;
      for (let i = 0; i <= m; i++) { const a = Math.PI * (1.25 - (2 * i) / m), c = Math.cos(a), s = Math.sin(a); for (const [r, z, v] of [[0.0532, 0.0169, 0], [0.0632, 0.0139, 1]]) { pos.push(c * r, s * r, z); nor.push(c * 0.29, s * 0.29, 0.957); uv.push(i / m, v); } if (i) idx.push(i * 2 - 2, i * 2, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2 - 1); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      f.add(onArt(g, DIAL), '#f2eee2', 0, 0, 0.0002, { rawUv: true, clear: true, rough: 0.5, tex: 'none', ao: 0 });
    }
    // Подвижная половина петли и рычаг-защёлка с красной ручкой
    f.box(0.022, 0.021, 0.0085, fp ? 0.002 : 0, '#4a4f5e', HATCH.x - 0.011, 0, 0.0058, ANOD); f.rod(0.0056, 0.0215, ALU, HATCH.x, 0, 0, { ...STEEL, rx: RIGHT }, fp ? 10 : 6);
    f.at(-R - 0.001, 0, 0.004, {}, () => { f.box(0.014, 0.017, 0.01, fp ? 0.0025 : 0, ALU, 0.001, 0, 0.002, STEEL); f.slab(fillet([[0.012, 0.022, 0.003], [0.0075, 0.026, 0.002], [-0.003, 0.004, 0.003], [-0.003, -0.022, 0.0025], [0.0035, -0.022, 0.0025], [0.0045, 0.002, 0.006]], fp ? 2 : 1), 0.0095, fp ? 0.0018 : 0, '#d9232f', -0.0035, 0, 0.007, { rough: 0.28, tex: 'none' }); if (fp) for (let i = 0; i < 4; i++) f.box(0.0082, 0.0011, 0.0012, 0, '#7e1119', -0.0035, -0.0195 + i * 0.0032, 0.0108, { ao: 0.2, tex: 'none' }); if (fp) screw(f, 0.0032, -0.0088, 0, 0.0075, { ry: LEFT, kind: 'hex', seg: 8 }); });
  });
}

/** Кадиллачьи плавники-стабилизаторы с красными фонарями. */
export function fins(f: Forge, tc: string, fp: boolean, angles: readonly number[], z: number, s = 1) {
  for (const a of angles) f.at(0, TY, z, { rz: a, s }, () => {
    // В плоскости «радиус — ось»: x — наружу, рисуем в XY и кладём вдоль ствола
    f.at(0, 0, 0, { rx: RIGHT }, () => {
      f.prism(fillet([[0.057, -0.075], [0.068, -0.062, 0.02], [0.094, 0.004, 0.03], [0.118, 0.046, 0.004], [0.116, 0.054, 0.003], [0.09, 0.052, 0.012], [0.072, 0.036, 0.014], [0.057, 0.036]], fp ? 2 : 0), 0.0085, IVORY, 0, 0, 0, { ...ABS, rough: 0.26, bevel: fp ? 0.0026 : 0 });
      f.prism(fillet([[0.0635, -0.058], [0.0885, 0.006, 0.03], [0.1035, 0.037, 0.003], [0.0925, 0.037, 0.006], [0.079, 0.012, 0.02]], fp ? 2 : 0), 0.0098, tc, 0, 0, 0, { rough: 0.3, tex: 'none' });
    });
    f.at(0.1068, 0, 0.0505, {}, () => { f.turned(fp ? [[0.0058, 0.004], [0.0066, 0.0045], [0.0078, 0.001], [0.004, -0.022]] : [[0.0078, 0.004], [0.004, -0.022]], ALU, 0, 0, 0, { ...STEEL, tex: 'none', rough: 0.16 }, fp ? 8 : 5); f.turned(fp ? [[0, 0.013], [0.0026, 0.0108], [0.0048, 0.007], [0.0058, 0.003]] : [[0, 0.012], [0.0058, 0.003]], '#ff2430', 0, 0, 0, { glow: 0.95, rough: 0.12 }, fp ? 8 : 5); });
  });
}
