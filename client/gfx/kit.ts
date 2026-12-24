/**
 * Общие кирпичики внешнего вида. Стиль: «виниловая игрушка» — скруглённые формы, сочные плотные цвета,
 * мягкий блик, светящиеся неоновые акценты. Материалы и геометрии кэшируются: не создавать дубли и не менять чужие.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const PALETTE = {
  ink: '#1b1a2b', night: '#2a2745', cream: '#fff3df', paper: '#f7f4ec', steel: '#9aa6b8', graphite: '#3a3d4d',
  orange: '#ff6b35', cyan: '#22d3ee', pink: '#ff4fa3', lime: '#7cff5b', yellow: '#ffd23f', violet: '#7b3ff2',
  red: '#ff3b47', blue: '#3d7bff', green: '#10a37f', wood: '#c98b55', woodDark: '#7d4f2e', pee: '#ffe23a', water: '#7fd8ff',
} as const;

export interface MatOptions { rough?: number; metal?: number; emissive?: string; glow?: number; opacity?: number; flat?: boolean; map?: THREE.Texture; side?: THREE.Side }

const mats = new Map<string, THREE.MeshStandardMaterial>();
/** Общий материал по цвету и свойствам. Нужен свой изменяемый — делайте .clone(). */
export function mat(color: string, o: MatOptions = {}): THREE.MeshStandardMaterial {
  const key = [color, o.rough, o.metal, o.emissive, o.glow, o.opacity, o.flat, o.map?.uuid, o.side].join('|');
  let m = mats.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color, roughness: o.rough ?? 0.55, metalness: o.metal ?? 0, flatShading: o.flat ?? false,
      emissive: o.emissive ?? '#000000', emissiveIntensity: o.emissive ? o.glow ?? 1.5 : 0,
      transparent: o.opacity !== undefined && o.opacity < 1, opacity: o.opacity ?? 1, map: o.map ?? null, side: o.side ?? THREE.FrontSide,
    });
    mats.set(key, m);
  }
  return m;
}
/** Светящийся материал: неон, экраны, лампочки. */
export const glow = (color: string, k = 2) => mat(color, { emissive: color, glow: k, rough: 0.4 });

const geos = new Map<string, THREE.BufferGeometry>();
function geo<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geos.get(key) as T | undefined;
  if (!g) { g = make(); geos.set(key, g); }
  return g;
}
const n = (v: number) => v.toFixed(3);
export const gBox = (w: number, h: number, d: number, r = 0.03, seg = 2) =>
  geo(`b${n(w)},${n(h)},${n(d)},${n(r)},${seg}`, () => (r <= 0 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01))));
export const gSphere = (r: number, seg = 16) => geo(`s${n(r)},${seg}`, () => new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7))));
export const gCyl = (rt: number, rb: number, h: number, seg = 16) => geo(`c${n(rt)},${n(rb)},${n(h)},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
export const gCapsule = (r: number, len: number, seg = 10) => geo(`p${n(r)},${n(len)},${seg}`, () => new THREE.CapsuleGeometry(r, len, Math.max(3, seg >> 1), seg));
export const gTorus = (r: number, tube: number, seg = 20) => geo(`t${n(r)},${n(tube)},${seg}`, () => new THREE.TorusGeometry(r, tube, 8, seg));
export const gCone = (r: number, h: number, seg = 14) => geo(`k${n(r)},${n(h)},${seg}`, () => new THREE.ConeGeometry(r, h, seg));

/** Меш с местом и поворотом одной строкой. */
export function mesh(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): THREE.Mesh {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z); o.rotation.set(rx, ry, rz);
  o.castShadow = true; o.receiveShadow = true;
  return o;
}

/** Текстура, нарисованная кодом. Рисовать крупно: читается с нескольких метров. read — точки холста читают обратно: такой живёт в обычной памяти, иначе каждое чтение ждёт видеокарту. */
export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, read = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: read });
  if (!g) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал 2D-холст для текстуры');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Общие кривые для анимаций. */
export const ease = {
  out: (t: number) => 1 - (1 - t) ** 3,
  in: (t: number) => t ** 3,
  inOut: (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  back: (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2,
  elastic: (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
};
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Сглаживание, не зависящее от частоты кадров: rate — скорость догоняния. */
export const damp = (a: number, b: number, rate: number, dt: number) => lerp(a, b, 1 - Math.exp(-rate * dt));
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Пружина с перелётом: отдача, приземления, сочная инерция. */
export class Spring {
  v = 0;
  constructor(public x = 0, public stiffness = 180, public damping = 16) {}
  update(target: number, dt: number): number {
    const steps = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) { this.v += ((target - this.x) * this.stiffness - this.v * this.damping) * h; this.x += this.v * h; }
    return this.x;
  }
  kick(v: number) { this.v += v; }
}
