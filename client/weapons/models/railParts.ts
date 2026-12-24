/**
 * Части Рельсы: слоёный корпус видеокарты, планка с портами, кабель питания, ускоритель, монокль, приклад из блока питания.
 * fp — вид из глаз: там тыл и низ карты почти не видны, поэтому треугольники уходят в торец, левый бок и верх.
 */
import * as THREE from 'three';
import { clamp01 } from '../../gfx/kit';
import { ANOD, bundle, circle, COPPER, fillet, type Forge, FX, GOLD, METAL, type Opt, roundRect, RUBBER, SOFT, STEEL, VOID } from './forge';
import { cable, comb, depthShade, edgePins, fins, plugPins, port, portHole, powerPlug, rivet, screw, slots, thumbScrew, zipTie, type PortKind } from './hardware';

export const FAN_Z = [-0.045, -0.19, -0.335] as const;
export const FAN_X = -0.0405;
export const CY = 0.137;
/** Ось монокля над рукоятью: по ней вид от первого лица подносит прицел к глазу. */
export const SCOPE = { y: 0.292, z: -0.05 } as const;
/** Где на планке стоит столбик заряда. */
export const CHARGE = { x: -0.0295, y: 0.1125, step: 0.0158 } as const;

const DARK = '#1e222e', TITAN = '#8f98aa', INK = '#12141c', GOLDEN = '#d9a02e', LIME = '#76e600', ALU = '#b6bfcd', CUPRUM = '#d98452', SHEET = '#b4bbc8';
const LEFT = -Math.PI / 2, RIGHT = Math.PI / 2;
const Y0 = 0.052, Y1 = 0.222, Z0 = 0.028, Z1 = -0.43, LEN = Z0 - Z1, MID = (Z0 + Z1) / 2;
const PAINT: Opt = { metal: 0.25, rough: 0.34, tex: 'cast', texK: 0.35 };

/** Накладка между кругами вентиляторов: стороны идут по дугам, поэтому зазор до ободов ровный. */
function gusset(zc: number, up: number, near: number, far: number, l: number, r: number, n: number): number[][] {
  const R = 0.0722, half = 0.0725, A: number[][] = [], B: number[][] = [];
  for (let i = 0; i <= n; i++) { const d = near + ((far - near) * i) / n, w = half - Math.sqrt(Math.max(0, R * R - d * d)); A.push([zc - w * l, CY + up * d]); B.push([zc + w * r, CY + up * d]); }
  return [...A, ...B.reverse()];
}

/** Слоёный пирог карты слева направо: кожух, рёбра с трубками, текстолит, тыльная пластина. */
export function card(f: Forge, tc: string, fp: boolean) {
  const screwL = (x: number, y: number, z: number, r = 0.004) => (fp ? screw(f, r, x, y, z, { ry: LEFT, kind: 'hex', seg: 9 }) : rivet(f, r, x, y, z, ALU, { ry: LEFT }));
  // Кожух лепится в развороте: x — вдоль карты, y — вверх, лицо смотрит влево
  f.at(-0.0415, 0, 0, { ry: LEFT }, () => {
    f.prism(fillet([[Z0, Y0 + 0.012, 0.004], [Z0 - 0.012, Y0, 0.004], [-0.16, Y0], [-0.168, Y0 + 0.006], [-0.212, Y0 + 0.006], [-0.22, Y0], [Z1 + 0.024, Y0, 0.006], [Z1, Y0 + 0.024, 0.006], [Z1, Y1 - 0.04, 0.006], [Z1 + 0.04, Y1, 0.006], [-0.25, Y1], [-0.258, Y1 - 0.005], [-0.3, Y1 - 0.005], [-0.308, Y1], [Z0 - 0.012, Y1, 0.004], [Z0, Y1 - 0.012, 0.004]], 1),
      0.013, DARK, 0, 0, 0, { rough: 0.44, texK: 1.2, bevel: fp ? 0.0022 : 0, back: false, holes: FAN_Z.map((z) => circle(0.0685, fp ? 24 : 14, z, CY)) });
    // Второй слой: шлифованный титан между кругами и крашеные уголки
    const plate = (pts: number[][], color: string, o: Opt) => f.prism(pts, 0.0036, color, 0, 0, 0.0073, { bevel: 0.0011, back: false, crease: 30, ...o }), n = fp ? 3 : 2;
    for (const m of [-0.1175, -0.2625]) for (const s of [1, -1]) plate(gusset(m, s, 0.037, 0.081, 1, 1, n), TITAN, { ...STEEL, rough: 0.34 });
    for (const s of [1, -1]) { plate(gusset(Z0 - 0.0005, s, 0.046, 0.0815, 1, 0, n), tc, PAINT); plate(gusset(-0.4075, s, 0.05, s > 0 ? 0.074 : 0.079, 0, 1, n), tc, PAINT); }
    // Колодцы вентиляторов и ободки подсветки: плоская лента со скосом светит и вбок, и назад, на стрелка
    for (const z of FAN_Z) {
      f.turned([[0.0684, -0.018], [0.0684, 0.005]], '#0c0e15', z, CY, 0, { rough: 0.6, tex: 'none', shade: depthShade(f, 0.35, 0.024) }, fp ? 18 : 10);
      f.turned([[0.068, 0.0058], [0.069, 0.0082], [0.0706, 0.0064]], '#fff', z, CY, 0, { glow: FX.rainbow + 0.9, phase: (p) => Math.atan2(p.y - CY, p.z - z) / 6.2832 }, fp ? 27 : 14);
    }
  });
  for (const m of [-0.1175, -0.2625]) { screwL(-0.0506, CY + 0.067, m, 0.0043); if (fp) rivet(f, 0.0043, -0.0506, CY - 0.067, m, ALU, { ry: LEFT }); }
  screwL(-0.0506, CY + 0.074, 0.017); rivet(f, 0.004, -0.0506, CY - 0.074, 0.017, ALU, { ry: LEFT });
  // Верхняя полка кожуха со щелями, в них видны рёбра; нижняя — глухая
  f.at(-0.031, Y1 - 0.0005, MID, { rx: LEFT }, () => { f.prism([[0.0085, -LEN / 2], [0.0085, -0.09], [0.002, -0.08], [0.002, 0.05], [0.0085, 0.06], [0.0085, LEN / 2], [-0.012, LEN / 2], [-0.012, -LEN / 2]], 0.0045, DARK, 0, 0, 0, { rough: 0.44, bevel: 0.0012, back: false, holes: fp ? slots(4, 0.0068, 0.024, 0.034, { x: -0.0035, y: 0.138, vertical: true }) : [] }); });
  f.box(0.021, 0.0045, LEN, fp ? 0 : 0.001, DARK, -0.0335, Y0 + 0.0005, MID, { rough: 0.44 });
  f.box(0.0022, 0.0022, LEN - 0.1, 0, '#fff', -0.0225, Y1 + 0.0022, MID - 0.02, { glow: FX.rainbow + 0.8, phase: (p) => p.z * 2.4 });
  f.box(0.0022, 0.0022, LEN - 0.06, 0, '#fff', -0.0355, Y0 - 0.0024, MID, { glow: FX.rainbow + 0.8, phase: (p) => p.z * 2.4 + 0.3 });
  // Радиатор: сверху и в вентиляторах видны только кромки рёбер
  f.at(-0.007, CY - 0.0015, MID - 0.004, {}, () => fins(f, 0.054, 0.155, LEN - 0.02, fp ? 27 : 14, ALU, { sides: fp ? 'lt' : 'ltb', band: 0.018, t: fp ? 0.0017 : 0.005 }));
  // Кристалл под средним вентилятором: медная подошва и зеркальный чип — на него при перезарядке ложится термопаста
  f.at(-0.0345, CY, FAN_Z[1], { ry: LEFT }, () => {
    f.box(0.066, 0.066, 0.006, 0.0015, CUPRUM, 0, 0, -0.002, COPPER); f.box(0.036, 0.036, 0.0024, 0, '#0d1a17', 0, 0, 0.002, { rough: 0.08, metal: 0.7, tex: 'none' });
    if (fp) f.decal('seal', 0.012, 0.012, CUPRUM, 0.0245, -0.0245, 0.0012, { ...COPPER, tex: 'none' });
  });
  // Теплотрубки: выныривают из рёбер сверху и петлёй огибают передний торец
  for (let i = 0; i < (fp ? 3 : 2); i++) {
    const x = -0.0155 + i * (fp ? 0.0125 : 0.018), r = fp ? 0.0047 : 0.0056;
    f.hose([[x, 0.2, -0.27], [x, 0.2205, -0.302], [x, 0.2205, -0.41], [x, 0.206, -0.446], [x, 0.172, -0.452], [x, 0.145, -0.43]], r, CUPRUM, { ...COPPER, wear: 0, rad: fp ? 6 : 4 }, fp ? 10 : 6);
    if (fp) f.hose([[x, 0.2, 0.012], [x, 0.219, -0.01], [x, 0.219, -0.052], [x, 0.2, -0.082]], r, CUPRUM, { ...COPPER, wear: 0, rad: 5 }, 5);
  }
  // Текстолит: видна кромка с деталями и золотой гребень
  f.box(0.0026, 0.174, LEN - 0.014, 0, '#0c3b2c', 0.0245, CY, MID - 0.009, { rough: 0.4, tex: 'none' });
  f.at(0.0245, Y1 + 0.001, -0.363, { ry: RIGHT }, () => edgePins(f, 0.104, 0.0165, 0.0028, fp ? 15 : 7, 0, 0, 0, { notch: -0.012 }));
  for (let i = 0; i < (fp ? 5 : 3); i++) { const z = -0.28 + i * (fp ? 0.047 : 0.08), odd = i % 2; f.box(0.0072, odd ? 0.011 : 0.008, fp ? 0.0135 : 0.022, 0, odd ? '#8d95a3' : '#23252e', 0.0305, Y1 - 0.0035, z, { rough: 0.4, metal: odd ? 0.8 : 0.1 }); }
  backplate(f, tc, fp);
  logo(f, tc, fp);
  // Нижняя направляющая: на ней сидят рукояти
  f.slab(fillet([[0.024, 0.052], [0.024, 0.041, 0.005], [-0.012, 0.038], [-0.092, 0.041], [-0.108, 0.052]], 1), 0.036, fp ? 0.002 : 0, INK, 0, 0, 0, ANOD);
  f.box(0.062, 0.008, 0.2, 0, '#262a36', 0, 0.0505, -0.075, ANOD);
  f.box(0.019, 0.009, 0.13, 0.002, '#2a2e3b', 0, 0.049, -0.335, { ...ANOD, tex: 'ribs' });
}

/** Тыльная пластина справа: сквозные щели для потока, гравировка, крест прижима. */
function backplate(f: Forge, tc: string, fp: boolean) {
  const x = 0.0385, plate = '#4b5364', o: Opt = { rough: 0.36, metal: 0.75 };
  f.at(x, 0, 0, { ry: RIGHT }, () => {
    f.prism(fillet([[-Z0, Y0 + 0.004], [-Z0 + 0.02, Y0 - 0.002], [-Z1 - 0.02, Y0 - 0.002, 0.005], [-Z1, Y0 + 0.018, 0.005], [-Z1, Y1 - 0.024, 0.005], [-Z1 - 0.024, Y1 + 0.002, 0.005], [0.3, Y1 + 0.002], [0.292, Y1 - 0.004], [0.03, Y1 - 0.004], [0.022, Y1 + 0.002], [-Z0, Y1 + 0.002]], 1), 0.0046, plate, 0, 0, 0, { ...o, bevel: 0.0012, back: false, holes: slots(fp ? 5 : 3, fp ? 0.0115 : 0.018, 0.118, fp ? 0.0205 : 0.034, { x: 0.352, y: CY, skew: -0.02 }) });
    f.add(new THREE.PlaneGeometry(0.11, 0.13), '#07080c', 0.352, CY, -0.0044, VOID);
    f.decal('back', 0.262, 0.101, plate, 0.138, CY + 0.024, 0.0025, { ...o, glow: FX.engrave + 1 });
    f.decal('cert', 0.104, 0.018, plate, 0.226, 0.074, 0.0025, { ...o, glow: FX.engrave + 0.8 });
    f.box(0.068, 0.026, 0.0008, 0, '#eef0f4', 0.03, 0.082, 0.0026, { rough: 0.4, tex: 'none' }); f.decal('serial', 0.0665, 0.0254, '#eef0f4', 0.03, 0.082, 0.0032, { rough: 0.4, tex: 'none' });
    f.box(0.24, 0.0028, 0.0012, 0, tc, 0.16, 0.2085, 0.0025, { glow: 0.35 });
    // Прижимной крест
    for (const s of [-1, 1]) f.box(0.074, 0.004, 0.0026, fp ? 0.0008 : 0, TITAN, 0.118, 0.094, 0.0034, { ...STEEL, rz: s * 0.42 });
  });
  for (const [y, z] of [[0.079, -0.151], [0.109, -0.151], [0.079, -0.085], [0.109, -0.085]]) rivet(f, 0.0042, x + 0.003, y, z, ALU, { ry: RIGHT });
  for (const [y, z] of [[0.21, -0.012], [0.206, -0.41], [0.064, -0.41], [0.064, 0.012]]) rivet(f, 0.0042, x + 0.0023, y, z, ALU, { ry: RIGHT });
}

/** Светящаяся вывеска на верхней кромке: наклонена к стрелку, иначе от бедра её не видно. */
function logo(f: Forge, tc: string, fp: boolean) {
  f.at(-0.001, 0.2305, -0.183, { rx: LEFT, ry: 0 }, () => f.at(0, 0, 0, { ry: -0.5 }, () => {
    f.prism(roundRect(0.0345, 0.216, 0.005, fp ? 2 : 1), 0.011, TITAN, 0, 0, 0, { ...STEEL, rough: 0.34, bevel: 0.002, back: false });
    f.box(0.0295, 0.2, 0.0016, 0, '#07090e', 0, 0, 0.0056, { rough: 0.62, tex: 'none' });
    f.decal('rtx', 0.186, 0.0285, '#07090e', 0, 0, 0.0066, { rz: LEFT, glow: 0.72, rough: 0.8, tex: 'none' });
    for (const s of [-1, 1]) f.box(0.0352, 0.0036, 0.0118, 0, tc, 0, s * 0.1035, 0.0004, PAINT);
  }));
  // Клинья под вывеской: держат наклон
  for (const s of [-1, 1]) f.box(0.03, 0.016, 0.006, 0, INK, 0.004, 0.2205, -0.183 + s * 0.085, ANOD);
}

/** Крепёжная планка: то, на что стрелок смотрит всю игру. */
export function bracket(f: Forge, tc: string, fp: boolean) {
  const z = 0.0325, t = 0.0046, front = z + t / 2, yc = 0.1395, W = 0.098, H = 0.203, S = 2.35, px = 0.0172, steel: Opt = { ...STEEL, rough: 0.34, texK: 0.75 };
  const ports: [PortKind, number][] = [['dp', 0.1795], ['dp', 0.1575], ['dp', 0.1355], ['hdmi', 0.1125]];
  f.prism(fillet([[-W / 2, yc - H / 2, 0.007], [W / 2, yc - H / 2, 0.007], [W / 2, yc + H / 2 - 0.012, 0.003], [W / 2 - 0.012, yc + H / 2, 0.003], [-W / 2 + 0.018, yc + H / 2, 0.003], [-W / 2, yc + H / 2 - 0.018, 0.003]], 1), t, SHEET, 0, 0, z, { ...steel, bevel: fp ? 0.0011 : 0, back: !fp, shade: (p) => (p.z < front - 0.0014 ? 0.6 : 0),
    holes: [...ports.map(([k, y]) => portHole(k, S, 0.5, px, y, 0)), ...slots(fp ? 7 : 4, fp ? 0.0066 : 0.012, 0.0355, fp ? 0.0112 : 0.02, { x: -0.001, y: 0.0705, skew: 0.007, seg: 1 }), ...(fp ? [roundRect(0.026, 0.0885, 0.004, 1, CHARGE.x, 0.14425)] : [])] });
  f.box(0.088, 0.045, 0.001, 0, '#06070b', 0, 0.0705, z - 0.012, VOID);
  if (fp) for (let i = 0; i < 6; i++) f.box(0.084, 0.0012, 0.009, 0, ALU, 0, 0.056 + i * 0.0058, z - 0.008, { ...METAL, rx: 0.5, ao: 0.5 });
  // Уплотнитель между планкой и картой: без него в щель просвечивает небо
  if (fp) for (const [x, y, w, h] of [[-0.0435, 0.137, 0.007, 0.168], [0.037, 0.137, 0.006, 0.168], [-0.003, 0.2195, 0.08, 0.004], [-0.003, 0.0545, 0.08, 0.004]]) f.box(w, h, 0.0042, 0, '#0b0c11', x, y, 0.0288, { ...VOID, ao: 0.8 });
  f.add(new THREE.PlaneGeometry(0.03, 0.168), '#07080c', 0.034, 0.137, 0.016, { ...VOID, ry: LEFT });
  // Отбортовка по краям: планка — это гнутый лист, а не дощечка
  for (const s of [-1, 1]) f.box(0.0036, H - 0.05, 0.0135, fp ? 0.0015 : 0, SHEET, s * (W / 2 - 0.0008), yc - 0.004, z + 0.0048, { ...steel, ao: 0 });
  for (const [k, y] of ports) port(f, k, px, y, front, S, { deep: fp ? 6 : 3, lip: 1.1, lite: !fp });
  if (fp) ports.forEach(([, y], i) => f.decal('portTags', 0.029, 0.0055, SHEET, px + 0.0062, y - 0.0112, front + 0.0002, { ...steel, sub: [0, i, 1, 5], ao: 0 }));
  // Колодец индикатора заряда
  f.box(0.0255, 0.088, 0.002, 0, '#07090e', CHARGE.x, 0.14425, fp ? z - 0.0006 : front, { rough: 0.12, tex: 'none', ao: 0.2 });
  // Барашки снизу, наклейка сверху, цветная черта над решёткой
  for (const s of [-1, 1]) fp ? thumbScrew(f, 0.0066, 0.0105, s * 0.0385, 0.0485, front, '#cfd5df', { seg: 10 }) : rivet(f, 0.006, s * 0.0385, 0.0485, front);
  f.box(0.0235, 0.015, 0.0007, 0, '#ffcf2e', -0.0338, 0.2085, front + 0.0002, { rough: 0.45, tex: 'none', ao: 0 }); f.decal('hot', 0.0233, 0.0148, '#ffcf2e', -0.0338, 0.2085, front + 0.0007, { rough: 0.45, tex: 'none', ao: 0 });
  f.box(W - 0.03, 0.0022, 0.0012, 0, tc, -0.001, 0.0945, front + 0.0004, { rough: 0.35, ao: 0 });
}

const BURN = new THREE.Color('#090605');
/** Шестнадцатиконтактное питание: подгоревшая колодка и жгут жил в оплётке. */
export function power(f: Forge, tc: string, fp: boolean) {
  const x = 0.0095, y = 0.2155, z = 0.047, w = 0.05, h = 0.0215, d = 0.024, hot = new THREE.Vector3(x - 0.019, y + 0.004, z + 0.006);
  // Копоть расползается от левого края: там контакт, который «сидел не до конца»
  const soot = (p: THREE.Vector3, c: THREE.Color) => { const k = 1 - clamp01((p.distanceTo(hot) - 0.008) / 0.032); c.lerp(BURN, k * k * 0.95); };
  f.box(w + 0.005, h + 0.006, 0.009, fp ? 0.002 : 0, INK, x, y, 0.038, { rough: 0.5 });
  if (fp) powerPlug(f, w, h, d, '#2f3340', x, y, z + 0.004, { mat: { tint: soot } }); else f.box(w, h, d, 0.002, '#2f3340', x, y, z + 0.004, { tint: soot });
  // Оплавленный бок: капли пластика и тлеющие угольки
  if (fp) { f.ball(0.0058, '#0c0908', x - w / 2 + 0.001, y - 0.004, z + 0.01, { sx: 0.7, sy: 1.5, sz: 1.2, rough: 0.35, tex: 'cast', texK: 2 }, 6); f.ball(0.0012, '#ff5a10', x - w / 2 + 0.0008, y - 0.0075, z + 0.0168, { glow: 1.8 }, 5); }
  f.ball(0.0017, '#ff7a1f', x - w / 2 - 0.0028, y - 0.001, z + 0.0125, { glow: 2.2 }, 5);
  const out = z + 0.004 + d / 2, cols = fp ? 4 : 2, r = fp ? 0.0039 : 0.006, pal = [INK, '#e8ebf0', tc];
  const path = fp ? [[x, y, out], [x + 0.002, y + 0.003, out + 0.02], [x + 0.018, y + 0.003, out + 0.044], [0.056, y - 0.018, out + 0.056], [0.084, 0.14, out + 0.046], [0.098, 0.05, out + 0.03], [0.104, -0.08, out + 0.02], [0.1, -0.3, out + 0.03]] : [[x, y, out], [x, y + 0.002, out + 0.025], [0.004, 0.192, 0.14], [0, 0.15, 0.17]];
  const pins = plugPins(w, h, cols).slice(0, fp ? 8 : 2), wires = bundle(path, fp ? pins : pins.map(([a]) => [a, 0]), [1, 0, 0], { n: fp ? 22 : 5, spread: (t) => 1 - 0.3 * Math.min(1, t * 6), twist: fp ? -0.9 : 0, slack: 0.0014 });
  wires.forEach((p, i) => cable(f, p, r, fp ? pal[[0, 1, 2, 0][i % 4]] : pal[i * 2], { seg: fp ? 15 : 6, rad: fp ? 5 : 4, pace: fp ? (t) => (t < 0.8 ? t * 0.6 : 0.48 + (t - 0.8) * 2.6) : undefined, mat: { tint: soot } }));
  if (!fp) return;
  // Гребёнка, моток синей изоленты и стяжка охватывают жгут: место и разворот снимаем с самих жил
  const n = wires[0].length - 1, on = (t: number, make: (f: Forge) => void) => {
    const i = Math.min(n - 1, Math.floor(t * n)), k = t * n - i, spot = (w: number, j = i, q = k) => new THREE.Vector3(...(wires[w][j].map((v, a) => v + (wires[w][j + 1][a] - v) * q) as [number, number, number]));
    const c = new THREE.Vector3(); for (let w = 0; w < wires.length; w++) c.addScaledVector(spot(w), 1 / wires.length);
    const z = spot(0, i, 1).sub(spot(0, i, 0)).normalize(), across = spot(3).sub(spot(0)), up = new THREE.Vector3().crossVectors(z, across).normalize(), e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(across.crossVectors(up, z).normalize(), up, z));
    f.at(c.x, c.y, c.z, { rx: e.x, ry: e.y, rz: e.z }, make);
  };
  on(0.07, () => comb(f, 4, 0.0098, 0.0039, '#d8dce4', 0, 0, 0, { rows: 2, mat: { rough: 0.2, tex: 'none' } }));
  for (const [t, turn, k] of [[0.255, 0, 1], [0.281, 0.09, 0.97]]) on(t, () => f.prism(roundRect(0.0378 * k, 0.0212 * k, 0.0085, 2), 0.0195, '#1c63d6', 0, 0, 0, { ry: turn, rough: 0.3, tex: 'none', bevel: 0.0012, wear: 0 }));
  on(0.42, () => zipTie(f, 0.034, 0.0165, '#e9edf3', 0, 0, 0));
}

/** Цвета побежалости: раскалённый торец уходит от меди в золото, пурпур и синь. */
const TEMPER = ['#d98452', '#e0a04e', '#b0567e', '#5a5fc0', '#4d7fb0'].map((c) => new THREE.Color(c));
const temper = (from: number, to: number) => (p: THREE.Vector3, c: THREE.Color) => { const k = clamp01((from - p.z) / (from - to)) * (TEMPER.length - 1), i = Math.min(TEMPER.length - 2, Math.floor(k)); c.copy(TEMPER[i]).lerp(TEMPER[i + 1], k - i); };

/** Ускоритель: казённик, две медные шины, керамические обоймы и стальные клыки на дульном срезе. */
export function accelerator(f: Forge, tc: string, fp: boolean) {
  const oct = (w: number, h: number, c: number) => [[w / 2, -h / 2 + c], [w / 2, h / 2 - c], [w / 2 - c, h / 2], [-w / 2 + c, h / 2], [-w / 2, h / 2 - c], [-w / 2, -h / 2 + c], [-w / 2 + c, -h / 2], [w / 2 - c, -h / 2]], b = (v: number) => (fp ? v : v * 0.8);
  f.prism(oct(0.092, 0.088, 0.02), 0.022, INK, 0, CY, -0.438, { ...ANOD, bevel: b(0.003), rx: Math.PI, back: false });
  f.prism(oct(0.106, 0.074, 0.018), 0.02, TITAN, 0, CY, -0.4575, { ...STEEL, rough: 0.36, bevel: b(0.003) });
  f.prism(oct(0.096, 0.064, 0.016), 0.012, tc, 0, CY, -0.4725, { ...PAINT, bevel: b(0.002), rx: Math.PI, back: false });
  for (const s of [-1, 1]) {
    // Шина: стальная подложка и медное тело с цветами побежалости; клык на конце
    f.box(0.013, 0.034, 0.28, fp ? 0.0025 : 0, CUPRUM, s * 0.029, CY, -0.6, { ...COPPER, tint: temper(-0.6, -0.84) });
    for (let i = 0; i < 4; i++) f.box(0.0128, 0.0338, 0.024, 0, CUPRUM, s * 0.029, CY, -0.738 - i * 0.024, { ...COPPER, tint: temper(-0.6, -0.84) });
    f.box(0.005, 0.022, 0.35, 0.0012, TITAN, s * 0.0375, CY, -0.647, STEEL);
    f.slab(fillet([[-0.805, 0.021], [-0.822, 0.021, 0.004], [-0.851, 0.006, 0.002], [-0.851, -0.006, 0.002], [-0.822, -0.021, 0.004], [-0.805, -0.021]], 1), 0.02, fp ? 0.0025 : 0, '#aeb6c4', s * 0.0305, CY, 0, { ...STEEL, tint: (p, c) => { if (p.z < -0.83) c.multiplyScalar(0.45); } });
  }
  // Хребет, на котором висят катушки
  f.box(0.0032, 0.0042, 0.335, 0, TITAN, 0, CY + 0.0495, -0.632, STEEL);
  // Обоймы держат шины: между ними живут катушки
  for (const z of [-0.528, -0.64, -0.752]) {
    f.prism(roundRect(0.1, 0.058, 0.012, 1), 0.013, '#262a36', 0, CY, z, { ...ANOD, bevel: fp ? 0.002 : 0, holes: [roundRect(0.05, 0.028, 0, 0)] });
    f.box(0.034, 0.004, 0.0136, 0, tc, 0, CY + 0.0285, z, PAINT);
    if (fp) for (const x of [-0.041, 0.041]) rivet(f, 0.004, x, CY + 0.02, z + 0.0062, ALU);
  }
  // Питание катушек: два провода идут над шинами скобками от обоймы к обойме
  for (const s of fp ? [-1, 1] : [-1]) f.hose([[s * 0.022, CY + 0.026, -0.462], [s * 0.03, CY + 0.043, -0.5], [s * 0.026, CY + 0.033, -0.528], [s * 0.03, CY + 0.046, -0.58], [s * 0.026, CY + 0.033, -0.64], [s * 0.03, CY + 0.046, -0.695], [s * 0.026, CY + 0.031, -0.752]], 0.0031, s > 0 ? '#d3232f' : INK, { rough: 0.7, tex: 'braid', rad: fp ? 4 : 3 }, fp ? 13 : 8);
}

/** Катушки и светящийся луч между шинами: отдельная деталь со своим нагревом. Начало — первая катушка. */
export function coilSet(f: Forge, fp: boolean) {
  for (let i = 0; i < 6; i++) {
    const z = 0.006 - i * 0.056, R = 0.0495 - i * 0.0008;
    f.torus(R, 0.0062, '#b8683a', 0, 0, z, { ...COPPER, tex: 'ribs', texS: 0.62, rough: 0.34, ao: 0.1 }, fp ? 16 : 10, fp ? 4 : 3);
    // Лента внутри витков: ей и светит нагрев
    f.turned([[R - 0.0066, -0.0022], [R - 0.0066, 0.0022]], '#2c1a14', 0, 0, z, { glow: FX.heat + 1.5 }, fp ? 12 : 8);
    f.box(0.006, 0.0165, 0.017, 0, '#262a36', 0, R, z, { rough: 0.5 });
  }
  f.box(0.0085, 0.0085, 0.36, 0, '#10241c', 0, 0, -0.13, { glow: FX.heat + 1.7 });
}

/** Монокль: золотая оправа с накаткой, гусиная шея на шарнире, прицельная нить. */
export function monocle(f: Forge, fp: boolean) {
  const { y, z } = SCOPE, seg = fp ? 36 : 14, G: Opt = { ...GOLD, rough: 0.32, tex: 'none', wear: 0 };
  f.at(0, y, z, {}, () => {
    f.turned(fp ? [[0.034, 0.0066], [0.0362, 0.0086], [0.0394, 0.0086], [0.0404, 0.0052], [0.0418, 0.0048], [0.0418, -0.0048], [0.0404, -0.0052], [0.0394, -0.0075], [0.034, -0.0064], [0.034, 0.0066]] : [[0.034, 0.007], [0.0375, 0.0088], [0.0418, 0.005], [0.0418, -0.005], [0.0375, -0.0078], [0.034, -0.006], [0.034, 0.007]], GOLDEN, 0, 0, 0, G, seg);
    if (fp) f.turned([[0.0421, 0.0038], [0.0421, -0.0038]], GOLDEN, 0, 0, 0, { ...G, tex: 'knurl', texS: 0.8 }, seg);
    // Прицельная нить: тонкий крест и светящаяся отметка
    if (fp) for (const a of [0, 1, 2]) f.box(0.0125, 0.0007, 0.0004, 0, INK, Math.cos(a * RIGHT + Math.PI) * 0.0268, -Math.abs(Math.sin(a * RIGHT)) * 0.0268, 0, { rz: a * RIGHT, tex: 'none' });
    f.torus(0.0052, fp ? 0.0004 : 0.0008, LIME, 0, 0, 0, { glow: 1.5 }, fp ? 16 : 8, 3);
    // Ушко для цепочки и винт резкости
    if (fp) { f.torus(0.0036, 0.0011, GOLDEN, 0.0452, -0.004, 0, { ...G, ry: 0.3 }, 9, 4); f.at(-0.0405, 0, 0, { ry: LEFT }, () => { f.turned([[0, 0.0088], [0.0046, 0.0088], [0.0053, 0.008]], GOLDEN, 0, 0, 0, G, 10); f.turned([[0.0053, 0.008], [0.0053, 0]], GOLDEN, 0, 0, 0, { ...G, tex: 'knurl', texS: 0.7 }, 10); }); }
  });
  const neck = y - 0.0415;
  f.hose([[0, 0.2255, z], [0.004, 0.2335, z + 0.002], [0.0045, 0.241, z + 0.001], [0, neck + 0.001, z]], (t) => 0.0054 - 0.0015 * Math.sin(t * Math.PI), GOLDEN, { ...G, rad: fp ? 7 : 4 }, fp ? 6 : 3);
  if (fp) f.ball(0.0066, GOLDEN, 0, neck - 0.001, z, G, 8);
  f.at(0, 0.2215, z, { rx: LEFT }, () => {
    f.turned(fp ? fillet([[0, 0.0105], [0.0075, 0.0105, 0.001], [0.0088, 0.0065], [0.0135, 0.0055, 0.0014], [0.0145, 0]], 1, false) : [[0, 0.009], [0.009, 0.007], [0.0145, 0]], GOLDEN, 0, 0, 0, G, fp ? 12 : 6);
    f.box(0.036, 0.036, 0.005, fp ? 0.0012 : 0, TITAN, 0, 0, -0.0005, STEEL);
  });
}

/** Передняя рукоять на планке: точёный стакан с кольцами-упорами и мягкой накладкой. */
export function foregripBody(f: Forge, tc: string, fp: boolean) {
  const n = fp ? 12 : 7;
  f.box(0.03, 0.017, 0.056, fp ? 0.004 : 0, INK, 0, 0.0445, -0.335, ANOD);
  if (fp) screw(f, 0.0045, -0.015, 0.0445, -0.335, { ry: LEFT, kind: 'slot', seg: 10 });
  f.at(0, 0.036, -0.3345, { rx: LEFT + 0.16 }, () => {
    if (fp) f.turned([[0.012, 0.004], [0.0195, 0.002], [0.0195, -0.005], [0.0165, -0.0085], [0.0165, -0.012]], INK, 0, 0, 0, ANOD, n);
    // Сбоку воротника нет: стакан сам доходит до планки, иначе между ними видно небо
    f.turned([...(fp ? [] : [[0.0158, 0.004]]), [0.0163, -0.012], [0.0182, -0.026], [0.0179, -0.048], [0.0166, -0.066]], '#2a2e3b', 0, 0, 0, { ...SOFT, tex: 'ribs', texS: 1.6, texK: 1.3 }, n);
    f.turned([[0.0166, -0.066], [0.0192, -0.067], [0.0192, -0.0745], [0.0166, -0.0755]], tc, 0, 0, 0, PAINT, n);
    f.turned([[0.0166, -0.0755], [0.0182, -0.079], [0.017, -0.0865], [0, -0.0865]], INK, 0, 0, 0, { ...ANOD, tex: 'knurl', texK: 0.7 }, n);
  });
}

/** Приклад из блока питания: виден только со стороны, поэтому собран экономно. */
export function stock(f: Forge, tc: string) {
  f.box(0.064, 0.12, 0.15, 0.007, '#2a2e39', 0, 0.1, 0.225, { rough: 0.5, metal: 0.5, tex: 'cast' });
  for (const s of [-1, 1]) f.at(s * 0.0322, 0.1, 0.225, { ry: s * RIGHT }, () => {
    // Решётка вентилятора: проволочные кольца над чёрным окном
    f.add(new THREE.CircleGeometry(0.041, 16), '#090b10', s * -0.024, 0.003, 0.0003, VOID);
    for (let i = 0; i < 3; i++) f.turned([[0.0395 - i * 0.0125, 0.0022], [0.0415 - i * 0.0125, 0.0022]], ALU, s * -0.024, 0.003, 0, { ...STEEL, tex: 'none', ao: 0 }, 14);
    for (let i = 0; i < 2; i++) f.add(new THREE.PlaneGeometry(0.083, 0.0022), ALU, s * -0.024, 0.003, 0.0028, { rz: i * RIGHT + 0.78, ...METAL, ao: 0 });
    f.decal('psu', 0.0515, 0.0322, '#ffcf2e', s * 0.041, -0.03, 0.0006, { tex: 'none', rough: 0.45, ao: 0 });
    f.box(0.03, 0.022, 0.003, 0, '#0d0f15', s * 0.05, 0.03, 0.0008, { rough: 0.4 }); f.box(0.011, 0.015, 0.004, 0, '#d3232f', s * 0.05, 0.03, 0.0028, { ry: 0.12, rough: 0.3 });
  });
  // Тяга к карте, затыльник
  f.slab(fillet([[0.036, 0.098], [0.036, 0.064, 0.008], [0.16, 0.058], [0.16, 0.106], [0.09, 0.094, 0.02]], 1), 0.026, 0.003, '#2a2e3b', 0, 0, 0, ANOD);
  f.slab(fillet([[0.296, 0.166], [0.322, 0.164, 0.01], [0.327, 0.1], [0.32, 0.036, 0.01], [0.296, 0.034]], 1), 0.056, 0.006, tc, 0, 0, 0, { ...RUBBER, tex: 'stipple' });
  f.box(0.06, 0.124, 0.007, 0, INK, 0, 0.1, 0.299, ANOD);
}
