/**
 * Перед Диффузора: кольца-шумоподавители, манжета и шестипалая рука вместо дульного среза,
 * а ещё картридж, лист бумаги, корпус экрана и передняя рукоять.
 */
import * as THREE from 'three';
import { clamp01 } from '../../gfx/kit';
import { INKS, type Panes } from './diffusion';
import { ABS, ALU, GRAPH, INK, IVORY, JOINT, RING, SATIN, SCREEN, SHEET, TONER, TY } from './diffuserParts';
import { ANOD, fillet, type Forge, GOLD, ownUber, roundRect, RUBBER, SOFT, STEEL, type UberMaterial, VOID } from './forge';
import { screw } from './hardware';
import { onArt, sticker } from './officeArt';
import { Path } from './path';

const LEFT = -Math.PI / 2, RIGHT = Math.PI / 2, TAU = Math.PI * 2;
const hash = (i: number) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
const PIXELS = ['#22d3ee', '#ff4fa3', '#ffd23f', '#e9ecf2', '#7b3ff2', '#5b6072'];

/**
 * Шумоподавление видно на самих кольцах: первое ещё рассыпается на кубики, каждое следующее ровнее,
 * последнее — точёный обруч. Ленту между бортиками светит экранный шейдер.
 */
export function rings(f: Forge, fp: boolean) {
  const n = fp ? 24 : 15, { r, w } = RING;
  for (let j = 0; j < RING.n; j++) {
    const z = RING.z - j * RING.step, mess = [1, 0.62, 0.3, 0.1, 0][j];
    f.at(0, TY, z, {}, () => {
      const half = [[0.0585, w * 0.66], [r + 0.0008, w * 0.96], [r + 0.0024, w * 0.78], [r - 0.0008, w * 0.5]], o = { ...STEEL, rough: 0.36 };
      f.turned(fp ? half : [half[0], half[1], half[3]], ALU, 0, 0, 0, o, n); f.turned((fp ? [half[2], half[3]] : [half[0], half[1], half[3]]).map(([a, b]) => [a, -b]).reverse(), ALU, 0, 0, 0, o, n);
      // Недосчитанные кубики: липнут к бортикам и парят рядом, чем дальше к дулу — тем меньше
      const cubes = Math.round((fp ? 12 : 7) * mess);
      for (let i = 0; i < cubes; i++) {
        const k = j * 60 + i, a = TAU * ((i + hash(k) * 0.8) / cubes), s = (fp ? 1 : 1.35) * (0.0042 + 0.0052 * hash(k + 9)), d = r + 0.0015 + mess * 0.0085 * hash(k + 21) ** 2;
        f.box(s, s, s, 0, PIXELS[Math.floor(hash(k + 33) * 6)], Math.cos(a) * d, Math.sin(a) * d, (hash(k + 5) - 0.5) * w * (1.5 + mess), { rz: a, glow: hash(k + 70) > 0.55 ? 0.7 : 0, rough: 0.35, tex: 'none', ao: 0.05 });
      }
    });
  }
  // Хребет под кольцами: в нём тонут их нижние края, на нём держится рукоять
  f.slab(fillet([[-0.268, 0.071], [-0.268, 0.05, 0.004], [-0.45, 0.05, 0.008], [-0.462, 0.062, 0.006], [-0.462, 0.071]], fp ? 2 : 1), 0.05, fp ? 0.0025 : 0, GRAPH, 0, 0, 0, SATIN);
  if (fp) for (const z of [-0.29, -0.435]) screw(f, 0.0042, -0.0253, 0.0595, z, { ry: LEFT, kind: 'hex', seg: 9 });
}
export const bands = (p: Panes, seg: number) => { for (let j = 0; j < RING.n; j++) p.band(j, RING.r - 0.0006, TY, RING.z - j * RING.step, RING.w * 1.02, seg); return p; };

/** Снабжение красками, как у СНПЧ: три прозрачных шланга из гнезда картриджа к первому кольцу. */
export function inkLines(f: Forge, fp: boolean) {
  INKS.forEach((c, i) => {
    const x = -0.071 - i * 0.0002, d = i * 0.0078;
    f.hose([[-0.064, 0.2145, -0.088 - i * 0.016], [-0.075 - d * 0.2, 0.2225 + d * 0.3, -0.096 - i * 0.017], [-0.083, 0.2225 - d, -0.15 - i * 0.012], [x, 0.2195 - d * 1.1, -0.23], [-0.062 + d * 0.1, 0.199 - d * 1.35, -0.285], [-0.0535, 0.1765 - d * 1.2, -0.293]], 0.0031, c, { rough: 0.12, tex: 'none', rad: fp ? 5 : 3 }, fp ? 11 : 6);
    if (fp) f.box(0.012, 0.0085, 0.0085, 0, ALU, -0.067, 0.2125, -0.088 - i * 0.016, STEEL);
  });
  if (fp) f.box(0.0065, 0.0285, 0.0075, 0.0018, INK, -0.0835, 0.2145, -0.163, SATIN);
}

/** Рубашечная манжета с запонкой: дуло носит офисный рукав. */
export function cuff(f: Forge, tc: string, fp: boolean) {
  const n = fp ? 26 : 15, cloth = { rough: 0.92, tex: 'braid', texS: 0.22, texK: 0.45, wear: 0 } as const;
  f.turned(fp ? [[0.058, -0.445], [0.077, -0.447], [0.0795, -0.452], [0.0788, -0.4765], [0.072, -0.4775]] : [[0.058, -0.445], [0.0785, -0.4475], [0.0785, -0.4775]], '#28304a', 0, TY, 0, cloth, n);
  f.turned(fp ? [[0.0735, -0.475], [0.0765, -0.494], [0.0752, -0.4985], [0.0665, -0.4975]] : [[0.0735, -0.47], [0.0742, -0.4985], [0.066, -0.496]], '#c9ced8', 0, TY, 0, cloth, n);
  // Запонка и строчка
  f.at(-0.0742, TY + 0.012, -0.4875, { dir: [-1, 0.16, 0] }, () => { f.turned([[0, 0.0036], [0.0032, 0.0034], [0.0052, 0.0022], [0.0056, 0.0008], [0.004, 0]], '#d9a02e', 0, 0, 0, { ...GOLD, tex: 'none' }, fp ? 12 : 6); f.prism([[0.0024, 0], [0, 0.0024], [-0.0024, 0], [0, -0.0024]], 0.0012, tc, 0, 0, 0.0039, { glow: 0.4, rough: 0.1 }); });
}

const SKIN = '#e0926f', FLUSH = new THREE.Color('#bf5347'), TIP = new THREE.Color('#ec9c84'), SHADE = new THREE.Color('#7d3230');
/** Пальцы: длина, толщина. Первый торчит вверх, дальше против часовой; шестой — большой и лишний. */
const FINGERS = [[1, 1], [1.1, 1.02], [1.04, 1], [0.93, 0.95], [0.84, 0.9], [0.9, 1.16]] as const;
const NAILS = ['#0f9fc2', '#e81f7c', '#eab000', '#15161f', '#4fc02c', '#e81f7c'];
const bead = (t: number, c: number, w: number) => Math.exp(-(((t - c) / w) ** 2));
/** Сечения пальца по длине: гуще у суставов и на подушечке. */
const STATIONS = { fine: [0, 0.14, 0.27, 0.37, 0.46, 0.58, 0.68, 0.78, 0.88, 0.955, 0.992], rough: [0, 0.2, 0.38, 0.55, 0.7, 0.88, 0.985] };

/** Палец в плоскости XZ: ось гнётся по точкам, сечение — овал, спинка чуть площе. Заодно говорит, где сидит ноготь. */
function finger(path: number[][], R: number, fp: boolean) {
  const c = new Path(path.map((p) => [p[0], 0, p[1]])), ts = fp ? STATIONS.fine : STATIONS.rough, m = fp ? 8 : 5, TIPT = 0.87;
  const rad = (t: number) => { const b = R * (1.0 - 0.17 * t + 0.3 * Math.max(0, 1 - t / 0.16) ** 2 + 0.1 * bead(t, 0.37, 0.08) + 0.085 * bead(t, 0.68, 0.07) - 0.045 * bead(t, 0.52, 0.06) + 0.06 * bead(t, 0.86, 0.09)); return t < TIPT ? b : b * Math.sqrt(Math.max(0, 1 - ((t - TIPT) / (1 - TIPT)) ** 2)); };
  // Вокруг одного сечения точка и касательная одни и те же
  const known = new Map<number, { p: THREE.Vector3; g: THREE.Vector3 }>();
  const frame = (t: number) => { let s = known.get(t); if (!s) { s = { p: c.getPointAt(t), g: c.getTangentAt(t) }; known.set(t, s); } return s; };
  const at = (q: number, a: number, out: THREE.Vector3) => { const t = Math.min(1, Math.max(0, q)), { p, g } = frame(t), u = Math.cos(a), v = Math.sin(a), r = u < 0 ? rad(t) * (1 + u * 0.24 * Math.max(0, 1 - t / 0.16)) : rad(t); return out.set(p.x - g.z * u * r * (u > 0 ? 0.92 : 1), v * r * 1.03, p.z + g.x * u * r * (u > 0 ? 0.92 : 1)); };
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], P = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(), e = 0.004;
  ts.forEach((t, k) => { for (let j = 0; j <= m; j++) { const a = (j / m) * TAU; at(t, a, P); pos.push(P.x, P.y, P.z); at(t, a + 0.05, A); at(t, a - 0.05, B); N.subVectors(A, B); at(t + e, a, A); at(t - e, a, B); A.sub(B); N.cross(A).normalize(); nor.push(-N.x, -N.y, -N.z); uv.push(t, j / m); if (k && j) { const q = (k - 1) * (m + 1) + j - 1, w = k * (m + 1) + j - 1; idx.push(q, w, q + 1, q + 1, w, w + 1); } } });
  const end = c.getPointAt(1), g = c.getTangentAt(1), last = (ts.length - 1) * (m + 1), top = pos.length / 3; pos.push(end.x, 0, end.z); nor.push(g.x, 0, g.z); uv.push(1, 0); for (let j = 0; j < m; j++) idx.push(last + j, top, last + j + 1);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const probe = Array.from({ length: 41 }, (_, i) => c.getPointAt(i / 40)), n0 = c.getPointAt(0.895), n1 = c.getTangentAt(0.885), r = rad(0.885);
  return { geo, along: (x: number, z: number) => { let best = 9, t = 0; probe.forEach((q, i) => { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < best) { best = d; t = i / 40; } }); return t; }, nail: { x: n0.x - n1.z * r * 0.5, z: n0.z + n1.x * r * 0.5, turn: Math.atan2(-n1.x, -n1.z), r } };
}
/** Рука-дульный срез: ладонь кольцом вокруг ствола и шесть пальцев вперёд. Ось — X=0, Y=0, вдоль −Z. */
export function crown(f: Forge, fp: boolean) {
  const n = fp ? 26 : 15, flesh = { rough: 0.46, tex: 'grain', texK: 0.4, texS: 0.45, wear: 0 } as const;
  // Ладонь: мясистый бублик, валики у корней пальцев, чёрное резиновое горло
  f.add(palmRing(n, fp ? 5 : 4), SKIN, 0, 0, 0, { ...flesh, tint: (_p, c) => c.lerp(FLUSH, 0.12) });
  f.turned(fp ? [[0.0535, -0.5215], [0.0516, -0.5285], [0.0488, -0.527], [0.0478, -0.47]] : [[0.0525, -0.527], [0.0478, -0.47]], INK, 0, 0, 0, { ...RUBBER, tex: 'none' }, fp ? 18 : n);
  FINGERS.forEach(([len, fat], i) => {
    const a = RIGHT + (i * TAU) / 6, L = (z: number) => JOINT.z0 + (z - JOINT.z0) * len, { r0, r1 } = JOINT;
    f.at(0, 0, 0, { rz: a }, () => {
      const R = 0.0146 * fat, q = finger([[r0 + 0.0025, -0.5005], [r0 + 0.0085, L(-0.535)], [r1 - 0.0015, L(-0.578)], [r1 + 0.0005, L(-0.612)], [0.0815, L(-0.654)]], R, fp), inv = new THREE.Matrix4().makeRotationZ(-a), v = new THREE.Vector3();
      f.add(q.geo, SKIN, 0, 0, 0, { ...flesh, tint: (p, c) => {
        v.copy(p).applyMatrix4(inv); const t = q.along(v.x, v.z), back = clamp01((v.x - r1 + 0.012) * 70);
        c.lerp(FLUSH, 0.12 * clamp01(1 - t * 5)).lerp(TIP, clamp01((t - 0.72) * 3.4)).lerp(FLUSH, 0.45 * (bead(t, 0.37, 0.06) + bead(t, 0.68, 0.05)) * back).lerp(SHADE, 0.22 * bead(t, 0.86, 0.05) * back);
      } });
      // Ноготь с лаком: у каждого свой цвет картриджа
      f.at(q.nail.x, 0, q.nail.z, { ry: q.nail.turn }, () => f.add(new THREE.SphereGeometry(1, fp ? 8 : 5, fp ? 3 : 2, 0, TAU, 0, RIGHT).rotateZ(-RIGHT), NAILS[i], 0, 0, 0, { sx: 0.0058, sy: 0.0086 * fat, sz: 0.0118, rough: 0.09, tex: 'none', wear: 0, ao: 0 }));
    });
  });
}
/** Ладонь: сечение-капля вокруг ствола, чуть толще там, где сидят пальцы. */
function palmRing(seg: number, sides: number): THREE.BufferGeometry {
  const f = (a: number, b: number) => { const k = 0.5 + 0.5 * Math.cos((a - RIGHT) * 6), c = Math.cos(b), r = 0.0635 + c * (c > 0 ? 0.0125 + k * 0.003 : 0.0125), z = -0.5055 - Math.sin(b) * (0.0165 + k * 0.002); return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, z); };
  const g = new THREE.BufferGeometry(), pos: number[] = [], nor: number[] = [], idx: number[] = [], e = 0.02;
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= sides; j++) { const a = (i / seg) * TAU, b = (j / sides) * TAU, p = f(a, b), n = f(a, b + e).sub(f(a, b - e)).cross(f(a + e, b).sub(f(a - e, b))).normalize(); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); if (i && j) { const q = (i - 1) * (sides + 1) + j - 1, w = i * (sides + 1) + j - 1; idx.push(q, q + 1, w + 1, q, w + 1, w); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}

export interface HandMaterial extends UberMaterial { bend: { value: THREE.Vector2[] }; open: { value: number } }
/**
 * Материал руки: каждый палец гнётся в двух суставах прямо в шейдере. Палец узнаём по углу вокруг ствола,
 * место на нём — по оси, поэтому лишних данных в вершинах нет.
 */
export function handMaterial(): HandMaterial {
  const m = ownUber() as HandMaterial, own = m.onBeforeCompile; m.bend = { value: Array.from({ length: 6 }, () => new THREE.Vector2()) }; m.open = { value: 0 };
  m.onBeforeCompile = (s, gl) => {
    own.call(m, s, gl); s.uniforms.uBend = m.bend; s.uniforms.uOpen = m.open;
    s.vertexShader = s.vertexShader.replace('#include <common>', /* glsl */`#include <common>
uniform vec2 uBend[6]; uniform float uOpen;
void dzBend(inout vec3 p, inout vec3 n) {
  float id = mod(floor((atan(p.y, p.x) - 1.5708) / 1.0472 + .5), 6.), th = 1.5708 + id * 1.0472; vec2 e = vec2(cos(th), sin(th)), b = uBend[int(id)] + vec2(uOpen, uOpen * .8);
  vec2 q = vec2(dot(p.xy, e), p.z), k = vec2(dot(n.xy, e), n.z); vec3 side = vec3(-e.y, e.x, 0.); float ps = dot(p, side), ns = dot(n, side);
  float w1 = smoothstep(${(JOINT.z1 + 0.012).toFixed(4)}, ${(JOINT.z1 - 0.014).toFixed(4)}, p.z) * b.y, w0 = smoothstep(${(JOINT.z0 + 0.004).toFixed(4)}, ${(JOINT.z0 - 0.026).toFixed(4)}, p.z) * b.x;
  mat2 r1 = mat2(cos(w1), sin(w1), -sin(w1), cos(w1)), r0 = mat2(cos(w0), sin(w0), -sin(w0), cos(w0)); vec2 c1 = vec2(${JOINT.r1.toFixed(4)}, ${JOINT.z1.toFixed(4)}), c0 = vec2(${JOINT.r0.toFixed(4)}, ${JOINT.z0.toFixed(4)});
  q = r0 * (r1 * (q - c1) + c1 - c0) + c0; k = r0 * (r1 * k);
  p = vec3(e * q.x + side.xy * ps, q.y); n = vec3(e * k.x + side.xy * ns, k.y);
}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 dzP = position; dzBend(dzP, objectNormal);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = dzP;');
  };
  m.customProgramCacheKey = () => 'dz-uber-hand';
  return m;
}

/** Корпус откидного экрана, как у видеокамеры. Ось — вертикальная петля у заднего края, экран смотрит влево и к стрелку. */
export function monitor(f: Forge, tc: string, fp: boolean) {
  const { w, h } = SCREEN, W = w + 0.0145, H = h + 0.0135, c = PANE_Z, s = fp ? 2 : 1;
  f.at(0, 0, 0, { ry: LEFT }, () => {
    f.prism(roundRect(W, H, 0.009, s, c, 0), 0.0105, IVORY, 0, 0, -0.0072, { ...ABS, bevel: 0.0024 });
    f.prism(roundRect(W - 0.0015, H - 0.0015, 0.0085, s, c, 0), 0.004, INK, 0, 0, 0.0002, { rough: 0.16, tex: 'none', bevel: fp ? 0.0013 : 0, back: false, holes: [roundRect(w + 0.0006, h + 0.0006, 0.0045, s, c, 0)], holeBevel: 0 });
    f.box(0.032, 0.0022, 0.0006, 0, '#8d919d', c, -H / 2 + 0.0044, 0.0023, { tex: 'none', ao: 0 }); f.box(0.0032, 0.0018, 0.0008, 0, '#2bff72', c + 0.052, -H / 2 + 0.0044, 0.0023, { glow: 1, ao: 0 });
    // Клавиши сверху у ближнего края
    if (fp) for (let i = 0; i < 3; i++) f.box(0.0115, 0.0022, 0.005, 0, i ? GRAPH : tc, -0.022 - i * 0.0155, H / 2 + 0.0004, -0.0074, { rough: 0.45, tex: 'none' });
  });
  // Петля: валик с блестящими втулками
  f.at(0.0072, 0, 0.0035, { rx: LEFT }, () => { f.rod(0.0062, h * 0.92, GRAPH, 0, 0, 0, ANOD, fp ? 11 : 6); for (const k of fp ? [-1, 1] : []) f.drum(0.0068, 0.013, ALU, 0, 0, k * h * 0.31, STEEL, 11, 0.0008); });
}
/** Середина картинки вдоль корпуса экрана: он тянется от петли вперёд, к дулу. */
export const PANE_Z = -((SCREEN.w + 0.0145) / 2 + 0.003);
/** Кронштейн петли на корпусе: остаётся на месте, когда экран складывают. */
export function monitorMount(f: Forge, fp: boolean) {
  for (const s of [-1, 1]) f.box(0.012, 0.011, 0.017, fp ? 0.0025 : 0, GRAPH, SCREEN.x + 0.0085, SCREEN.y + s * 0.0575, SCREEN.z + 0.0035, ANOD);
  if (fp) f.box(0.004, 0.062, 0.03, 0, INK, SCREEN.x + 0.0062, SCREEN.y, SCREEN.z - 0.02, { ...RUBBER, tex: 'ribs', texS: 0.3 });
}

/** Сами краски гуще, чем их цвет на экране: банка на свету светлеет. */
const DYE = ['#0389b5', '#d01468', '#e09a00'];
/** Картридж: три банки краски в каретке с ручкой. empty — выпитый: стекло серое, на дне капля. */
export function cartridge(f: Forge, fp: boolean, empty: boolean) {
  f.box(0.119, 0.0125, 0.087, fp ? 0.003 : 0.002, GRAPH, 0, -0.0025, 0, SATIN);
  for (const x of [-0.0575, 0.0575]) f.slab(fillet([[-0.041, 0.002], [0.041, 0.002], [0.041, 0.04, 0.01], [0.022, 0.056, 0.01], [-0.022, 0.056, 0.01], [-0.041, 0.04, 0.01]], fp ? 2 : 1), 0.004, 0.0012, GRAPH, x, 0, 0, SATIN);
  INKS.forEach((ink, i) => {
    const x = (i - 1) * 0.0372, full = new THREE.Color(DYE[i]), deep = full.clone().multiplyScalar(0.3), dry = new THREE.Color('#4a4f5e'), line = empty ? 0.008 : 0.0395;
    // Банка: краска темнеет ко дну и к углам, над уровнем — пустое стекло
    f.box(0.0342, 0.0445, 0.079, fp ? 0.0075 : 0.004, ink, x, 0.0255, 0, { seg: fp ? 2 : 1, rough: 0.07, tex: 'none', wear: 0, ao: 0.05, glow: empty ? 0 : 0.1, tint: (p, c) => { const k = clamp01((p.y - 0.004) / 0.036); c.copy(deep).lerp(full, 0.35 + 0.65 * k); if (p.y > line) c.lerp(dry, 0.75); } });
    if (fp) {
      // Мениск, пробка с накаткой, этикетка лицом к стрелку
      if (!empty) f.prism(roundRect(0.0345, 0.0793, 0.0077, 2), 0.0011, ink, x, 0.0398, 0, { rx: LEFT, bevel: 0, back: false, rough: 0.1, glow: 0.5, tex: 'none', ao: 0 });
      f.at(x, 0.0475, -0.017, { rx: LEFT }, () => { f.turned([[0, 0.0088], [0.0064, 0.0088], [0.0074, 0.0078]], ink, 0, 0, 0, { rough: 0.35, tex: 'none' }, 11); f.turned([[0.0074, 0.0078], [0.0074, 0.0004]], ink, 0, 0, 0, { rough: 0.4, tex: 'knurl' }, 11); });
      f.box(0.0245, 0.0292, 0.0008, 0, '#c2beb2', x, 0.0235, 0.0397, { rough: 0.5, tex: 'none', ao: 0 }); sticker(f, TONER, 0.0245, 0.0292, '#c2beb2', x, 0.0235, 0.0404, { sub: [i, 0, 3, 1], rough: 0.45, tex: 'none', ao: 0 });
    } else sticker(f, TONER, 0.022, 0.026, '#c2beb2', x, 0.0235, 0.0398, { clear: false, sub: [i, 0, 3, 1], rough: 0.5, tex: 'none', ao: 0 });
  });
  // Ручка-скоба под ладонь
  f.hose([[-0.0575, 0.046, 0.006], [-0.0572, 0.055, 0.006], [-0.0525, 0.0635, 0.006], [-0.043, 0.0668, 0.006], [0, 0.0672, 0.006], [0.043, 0.0668, 0.006], [0.0525, 0.0635, 0.006], [0.0572, 0.055, 0.006], [0.0575, 0.046, 0.006]], 0.0046, INK, { ...SOFT, tex: fp ? 'ribs' : 'none', texS: 0.5, rad: fp ? 7 : 4 }, fp ? 21 : 8);
  if (fp) screw(f, 0.0038, -0.0598, 0.047, 0.006, { ry: LEFT, kind: 'hex', seg: 8 });
}

/** Лист: отпечатанный взрыв, бумага чуть свёрнута лотком. Низ листа — начало координат. */
export function sheet(f: Forge, fp: boolean) {
  const rows = fp ? 6 : 3, W = 0.1, H = 0.13;
  for (const side of [1, -1]) {
    const g = new THREE.PlaneGeometry(W, H, fp ? 3 : 1, rows), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const t = p.getY(i) / H + 0.5, x = p.getX(i) / W; p.setXYZ(i, p.getX(i), t * H * (1 - 0.03 * t), 0.024 * t * t * t - 0.012 * (x * x - 0.1) * t + side * 0.0003); }
    if (side < 0) { const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } }
    g.computeVertexNormals(); f.add(side > 0 ? onArt(g, SHEET) : g, '#bdb9ac', 0, 0, 0, { rough: 0.75, texK: 0.3, wear: 0, ao: 0, ...(side > 0 ? { rawUv: true } : {}) });
  }
}

/** Передняя рукоять под хребтом: литая форма, пятка цвета команды. */
export function foregripBody(f: Forge, tc: string, fp: boolean) {
  f.box(0.036, 0.013, 0.058, fp ? 0.0035 : 0, INK, 0, 0.0485, -0.338, ANOD);
  f.at(0, 0.0445, -0.337, { rx: LEFT + 0.14 }, () => {
    const n = fp ? 7 : 3;
    f.loft(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, dent = fp ? 0.0026 * Math.sin(clamp01((t - 0.08) / 0.84) * Math.PI * 3) ** 2 : 0; return { z: -t * 0.076, w: 0.0315 + 0.004 * Math.sin(t * Math.PI), h: 0.0375 + 0.004 * Math.sin(t * Math.PI) - dent, p: 3, y: 0 }; }), GRAPH, 0, 0, 0, { ...SOFT, tex: 'stipple', texK: 0.7 }, fp ? 11 : 7);
    f.loft([{ z: -0.0755, w: 0.034, h: 0.0405, p: 3 }, { z: -0.0765, w: 0.0375, h: 0.0445, p: 3 }, { z: -0.0825, w: 0.0375, h: 0.0445, p: 3 }, { z: -0.0855, w: 0.032, h: 0.038, p: 3 }], tc, 0, 0, 0, { rough: 0.35 }, fp ? 12 : 7);
  });
}
