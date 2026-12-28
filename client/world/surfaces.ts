/** Покрытия арены: рисунки из canvas и общие материалы. Масштаб — сколько метров накрывает один повтор. */
import * as THREE from 'three';
import { canvasTexture } from '../gfx/kit';
import type { DustMat, FactoryMat, LevelMat, SurfaceMat } from '../../shared/maps/types';
import { skinFor, type SkinId, type SkinScale } from './blocks';
import { DUST_SIDES, DUST_SKINS } from './skins/dust';
import { FACTORY_SIDES, FACTORY_SKINS } from './skins/factory';
import { brick, cloth, concrete, metal, plaster as stucco, stone, tile, wood, type Crumb } from './skins/crumbs';
import { blotches, fill, grain, rng, type G } from './skins/paint';
import type { ExtraSkin, Sides, Skin } from './skins/types';

/** Стена этажа высотой 3.6 м: плинтус, нижняя панель, цветная линия. Повтор по высоте совпадает с этажом антресоли. */
function plaster(base: string, low: string, line: string, skirt: string) {
  return canvasTexture(1024, 1024, (g, w, h) => {
    const m = h / 3.6, y = (v: number) => h - v * m;
    fill(g, base, 0, 0, w, h);
    fill(g, low, 0, y(1.02), w, 1.02 * m);
    blotches(g, w, h, 26, ['rgba(255,255,255,.07)', 'rgba(40,20,60,.05)'], 90, 260);
    fill(g, line, 0, y(1.08), w, 0.055 * m); fill(g, 'rgba(0,0,0,.18)', 0, y(1.026), w, 2);
    fill(g, skirt, 0, y(0.11), w, 0.11 * m); fill(g, 'rgba(255,255,255,.35)', 0, y(0.11), w, 3); fill(g, 'rgba(0,0,0,.3)', 0, y(0.114) - 1, w, 2);
    grain(g, w, h, 9);
  });
}

function herringbone(tones: string[], N = 24, L = 4) {
  return canvasTexture(1024, 1024, (g, w) => {
    const c = w / N, r = rng(11);
    for (let y = -L; y < N + L; y++) for (let x = -L; x < N + L; x++) {
      const d = (((x - y) % (2 * L)) + 2 * L) % (2 * L);
      if (d !== 0 && d !== 2 * L - 1) continue;
      const horiz = d === 0, pw = horiz ? L * c : c, ph = horiz ? c : L * c;
      // Цвет зависит от места по модулю рисунка: дощечка на шве совпадает с продолжением.
      const s = rng((((x % N) + N) % N) * 71 + (((y % N) + N) % N) * 1913 + (horiz ? 1 : 0)); s(); s();
      fill(g, tones[Math.floor(s() * tones.length)], x * c, y * c, pw, ph);
      g.globalAlpha = 0.13;
      for (let i = 0; i < 4; i++) { const o = s() * c * 0.9; fill(g, s() > 0.4 ? '#3c1d0c' : '#ffe3b8', horiz ? x * c : x * c + o, horiz ? y * c + o : y * c, horiz ? pw : 1.6, horiz ? 1.6 : ph); }
      g.globalAlpha = 1;
      g.strokeStyle = 'rgba(50,24,10,.5)'; g.lineWidth = 1.6; g.strokeRect(x * c, y * c, pw, ph);
    }
    void r; grain(g, w, w, 8);
  });
}

function tiles(n: number, base: string[], grout: string, gw: number, seed = 5) {
  return canvasTexture(512, 512, (g, w, h) => {
    const r = rng(seed), c = w / n;
    fill(g, grout, 0, 0, w, h);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      fill(g, base[(x + y * (n % 2 ? 1 : 0) + (r() > 0.75 ? 1 : 0) + (y % 2)) % base.length], x * c + gw, y * c + gw, c - gw * 2, c - gw * 2);
      fill(g, 'rgba(255,255,255,.28)', x * c + gw, y * c + gw, c - gw * 2, 2.5); fill(g, 'rgba(255,255,255,.16)', x * c + gw, y * c + gw, 2.5, c - gw * 2);
      fill(g, 'rgba(0,0,0,.12)', x * c + gw, y * c + c - gw - 2.5, c - gw * 2, 2.5);
    }
    grain(g, w, h, 6);
  });
}


const SKINS: Record<Exclude<SkinId, 'glass' | 'window' | 'clip' | FactoryMat | DustMat | LevelMat | ExtraSkin>, Skin> = {
  wall: { crumb: stucco(['#f3e6d2', '#fff6e6', '#d9cfe6']), u: 3.6, v: 3.6, rough: 1, flat: true, map: () => plaster('#f3e6d2', '#d9cfe6', '#ff7d4d', '#4a4663') },
  wallAccent: {
    crumb: stucco(['#8573e6', '#a596f2', '#5e4cc4']),
    u: 3.6, v: 3.6, rough: 1, flat: true, map: () => {
      const t = plaster('#8573e6', '#5e4cc4', '#ffd23f', '#2f2863');
      const g = (t.image as HTMLCanvasElement).getContext('2d')!; g.globalAlpha = 0.16; g.lineWidth = 26; g.strokeStyle = '#ffffff';
      // Крупный зигзаг выше панели.
      for (let k = 0; k < 3; k++) { g.beginPath(); for (let i = 0; i <= 8; i++) g.lineTo(i * 128, 120 + k * 190 + (i % 2) * 90); g.stroke(); }
      g.globalAlpha = 1; return t;
    },
  },
  wallDark: {
    crumb: stucco(['#737fb8', '#5a649c'], '#8f8a99'),
    u: 3.6, v: 3.6, rough: 0.6, flat: true, glow: 1.6, map: () => canvasTexture(1024, 1024, (g, w, h) => {
      const m = w / 3.6; fill(g, '#737fb8', 0, 0, w, h); fill(g, '#5a649c', 0, h - 1.2 * m, w, 1.2 * m);
      blotches(g, w, h, 18, ['rgba(255,255,255,.06)', 'rgba(0,0,20,.10)'], 90, 240);
      for (let i = 0; i < 6; i++) { fill(g, 'rgba(10,10,35,.55)', i * 0.6 * m, 0, 4, h); fill(g, 'rgba(255,255,255,.14)', i * 0.6 * m + 4, 0, 2, h); }
      fill(g, '#20233f', 0, h - 0.12 * m, w, 0.12 * m); fill(g, '#9ff4ff', 0, h - 1.23 * m, w, 0.045 * m); grain(g, w, h, 7);
    }),
    glowMap: () => canvasTexture(64, 1024, (g, w, h) => { const m = h / 3.6; fill(g, '#000', 0, 0, w, h); fill(g, '#22d3ee', 0, h - 1.23 * m, w, 0.045 * m); const q = g.createLinearGradient(0, h - 1.5 * m, 0, h - 0.95 * m); q.addColorStop(0, 'rgba(34,211,238,0)'); q.addColorStop(0.5, 'rgba(34,211,238,.28)'); q.addColorStop(1, 'rgba(34,211,238,0)'); g.fillStyle = q; g.fillRect(0, h - 1.5 * m, w, 0.55 * m); }),
  },
  brick: {
    crumb: brick(['#c0654a', '#b35840', '#cc7453']),
    u: 2.4, v: 2.4, rough: 1, flat: true, map: () => canvasTexture(1024, 1024, (g, w, h) => {
      const r = rng(21), rows = 24, cols = 8, bh = h / rows, bw = w / cols, tones = ['#c0654a', '#b35840', '#cc7453', '#a94f3c', '#c96b4a', '#bd6a55'];
      fill(g, '#dfc9b4', 0, 0, w, h);
      for (let y = 0; y < rows; y++) for (let x = -1; x < cols; x++) {
        const bx = x * bw + (y % 2 ? bw / 2 : 0), s = rng(((x + cols) % cols) * 37 + y * 911); s(); s();
        fill(g, tones[Math.floor(s() * tones.length)], bx + 3, y * bh + 3, bw - 6, bh - 6);
        fill(g, 'rgba(255,225,190,.22)', bx + 3, y * bh + 3, bw - 6, 3); fill(g, 'rgba(50,10,10,.25)', bx + 3, y * bh + bh - 7, bw - 6, 4);
      }
      void r; blotches(g, w, h, 16, ['rgba(255,240,220,.10)', 'rgba(60,20,30,.12)'], 90, 220); grain(g, w, h, 16);
    }),
  },
  concrete: {
    crumb: concrete(['#b4b2bd', '#9a98a6', '#cfcdd6']),
    u: 2.4, v: 2.4, rough: 0.72, map: () => canvasTexture(1024, 1024, (g, w, h) => {
      fill(g, '#b4b2bd', 0, 0, w, h); blotches(g, w, h, 60, ['rgba(255,255,255,.08)', 'rgba(60,55,90,.05)', 'rgba(140,110,90,.05)'], 60, 260); grain(g, w, h, 12);
      for (const p of [0, 512]) { fill(g, 'rgba(45,42,70,.32)', p, 0, 3, h); fill(g, 'rgba(45,42,70,.32)', 0, p, w, 3); fill(g, 'rgba(255,255,255,.2)', p + 3, 0, 2, h); fill(g, 'rgba(255,255,255,.2)', 0, p + 3, w, 2); }
      const r = rng(9); for (const x of [90, 422, 602, 934]) for (const y of [90, 422, 602, 934]) { g.fillStyle = 'rgba(50,46,75,.42)'; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
      for (let i = 0; i < 60; i++) fill(g, 'rgba(50,46,75,.25)', r() * w, r() * h, 2 + r() * 3, 2 + r() * 2);
    }),
  },
  wood: {
    crumb: wood(['#cf9560', '#c08250', '#d9a26c']),
    u: 1.6, v: 1.6, rough: 0.5, map: () => canvasTexture(1024, 1024, (g, w, h) => {
      const n = 8, c = w / n, tones = ['#cf9560', '#c68a55', '#d9a26c', '#c08250', '#d29a63'];
      for (let i = 0; i < n; i++) {
        const s = rng(i * 137 + 5); s(); fill(g, tones[i % tones.length], i * c, 0, c, h);
        for (let k = 0; k < 9; k++) { const x = i * c + 6 + s() * (c - 14), a = 3 + s() * 5; g.strokeStyle = s() > 0.35 ? 'rgba(90,45,15,.22)' : 'rgba(255,230,190,.25)'; g.lineWidth = 1.5 + s() * 2; g.beginPath(); for (let y = 0; y <= h; y += 64) g.lineTo(x + Math.sin((y / h) * Math.PI * 2 + k) * a, y); g.stroke(); }
        fill(g, 'rgba(60,28,10,.62)', i * c, 0, 4, h); fill(g, 'rgba(255,235,205,.32)', i * c + 4, 0, 3, h);
      }
      grain(g, w, h, 7);
    }),
  },
  metal: {
    crumb: metal(['#b9c2d0', '#e4e9f2']),
    u: 1.2, v: 1.2, rough: 0.38, metal: 0.55, map: () => canvasTexture(512, 512, (g, w, h) => { fill(g, '#b9c2d0', 0, 0, w, h); const r = rng(4); for (let i = 0; i < 500; i++) fill(g, r() > 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(30,34,60,.08)', 0, r() * h, w, 1 + r()); }),
  },
  trim: { crumb: wood(['#4b4a68', '#6a688c'], 0.4, '#d9b48a'), u: 2, v: 2, rough: 0.42, map: () => canvasTexture(64, 64, (g, w, h) => { fill(g, '#4b4a68', 0, 0, w, h); grain(g, w, h, 6); }) },
  carpet: {
    crumb: cloth(['#7f8bb4', '#929cc4', '#646f98']),
    u: 2, v: 2, rough: 1, flat: true, map: () => canvasTexture(1024, 1024, (g, w, h) => {
      const t = ['#7f8bb4', '#8893bb', '#7984ad', '#929cc4'], c = w / 4;
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        fill(g, t[(x * 2 + y * 3 + (x & y)) % 4], x * c, y * c, c, c); g.globalAlpha = 0.09;
        // Ворс соседних плиток повёрнут поперёк.
        for (let i = 0; i < 42; i++) if ((x + y) % 2) fill(g, i % 2 ? '#fff' : '#20254a', x * c, y * c + (i * c) / 42, c, 3); else fill(g, i % 2 ? '#fff' : '#20254a', x * c + (i * c) / 42, y * c, 3, c);
        g.globalAlpha = 1; fill(g, 'rgba(30,34,75,.35)', x * c, y * c, c, 2); fill(g, 'rgba(30,34,75,.35)', x * c, y * c, 2, c);
      }
      grain(g, w, h, 30);
    }),
  },
  carpetAccent: {
    crumb: cloth(['#54459c', '#ff7d4d', '#22d3ee', '#ff6fb3']),
    u: 2.4, v: 2.4, rough: 1, flat: true, map: () => canvasTexture(1024, 1024, (g, w, h) => {
      fill(g, '#54459c', 0, 0, w, h); const r = rng(77), cs = ['#ff7d4d', '#22d3ee', '#ff6fb3', '#ffd23f', '#8f7ff0', '#7cff9b'];
      g.lineCap = 'round';
      // Мемфис-узор игрового зала; фигуры не касаются краёв, поэтому шва нет.
      for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
        const cx = (x + 0.5) * (w / 6) + (r() - 0.5) * 40, cy = (y + 0.5) * (h / 6) + (r() - 0.5) * 40, a = r() * 6.28, k = (x * 5 + y * 3) % 5, c = cs[Math.floor(r() * cs.length)];
        g.save(); g.translate(cx, cy); g.rotate(a); g.strokeStyle = g.fillStyle = c; g.lineWidth = 11;
        if (k === 0) { g.beginPath(); g.arc(0, 0, 25, 0, 7); g.stroke(); }
        else if (k === 1) { g.beginPath(); for (let i = 0; i < 5; i++) g.lineTo(-44 + i * 22, i % 2 ? 13 : -13); g.stroke(); }
        else if (k === 2) { g.beginPath(); g.moveTo(-26, 22); g.lineTo(26, 22); g.lineTo(0, -24); g.closePath(); g.fill(); }
        else if (k === 3) { g.fillRect(-32, -6, 64, 12); g.fillRect(-6, -32, 12, 64); }
        else { g.beginPath(); g.arc(0, 0, 30, 0, Math.PI); g.fill(); }
        g.restore();
      }
      grain(g, w, h, 34);
    }),
  },
  parquet: { crumb: wood(['#d79a5e', '#c98a52', '#e0a86d'], 0.1, '#f0cd98', { flat: true }), u: 2.4, v: 2.4, rough: 0.34, map: () => herringbone(['#d79a5e', '#cd8d50', '#e0a86d', '#c98a52', '#d9a065']) },
  tile: { crumb: tile(['#dcd6d4', '#cdc8d1', '#ffffff'], 0.3), u: 1.2, v: 1.2, rough: 0.22, map: () => tiles(4, ['#dcd6d4', '#cdc8d1', '#e2dcd6'], '#9d94a8', 3) },
  tileDark: { crumb: tile(['#4c6fa8', '#5b80bb', '#dfe6f4'], 0.3), u: 1.2, v: 1.2, rough: 0.2, map: () => tiles(4, ['#4c6fa8', '#5b80bb', '#43639a'], '#e4e2ec', 3, 8) },
  tileWall: {
    crumb: tile(['#f8f5ee', '#35b5ad', '#ffffff', '#ff7d4d'], 0.15),
    u: 1.8, v: 3.6, rough: 0.24, map: () => canvasTexture(1024, 2048, (g, w, h) => {
      const m = w / 1.8, c = 0.15 * m, r = rng(31); fill(g, '#cfc8d2', 0, 0, w, h);
      for (let row = 0; row < 24; row++) for (let x = 0; x < 12; x++) {
        const low = row < 9, band = row === 9, y = h - (row + 1) * c;
        const col = low ? ['#35b5ad', '#2ea69f', '#41c2b8'][Math.floor(r() * 3)] : band ? ((x % 2) ? '#ff7d4d' : '#ffd23f') : ['#f8f5ee', '#efece9', '#fbf9f4'][Math.floor(r() * 3)];
        fill(g, col, x * c + 2.5, y + 2.5, c - 5, c - 5); fill(g, 'rgba(255,255,255,.35)', x * c + 2.5, y + 2.5, c - 5, 3); fill(g, 'rgba(0,0,0,.12)', x * c + 2.5, y + c - 6, c - 5, 3);
      }
      grain(g, w, h, 5);
    }),
  },
  serverFloor: {
    crumb: metal(['#4f5a86', '#465079']),
    u: 1.2, v: 1.2, rough: 0.35, metal: 0.25, glow: 1.4, map: () => canvasTexture(512, 512, (g, w) => {
      const c = w / 2; fill(g, '#1f2340', 0, 0, w, w);
      for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
        fill(g, (x + y) % 2 ? '#4f5a86' : '#465079', x * c + 5, y * c + 5, c - 10, c - 10); fill(g, 'rgba(255,255,255,.22)', x * c + 5, y * c + 5, c - 10, 3);
        if ((x + y) % 2 === 0) for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { g.fillStyle = '#191c33'; g.beginPath(); g.arc(x * c + 32 + i * 24, y * c + 32 + j * 24, 6, 0, 7); g.fill(); }
      }
      grain(g, w, w, 8);
    }),
    glowMap: () => canvasTexture(256, 256, (g, w) => { fill(g, '#000', 0, 0, w, w); for (const p of [0, 128]) { fill(g, '#0d6c86', p - 2, 0, 4, w); fill(g, '#0d6c86', 0, p - 2, w, 4); } fill(g, '#0d6c86', 254, 0, 2, w); fill(g, '#0d6c86', 0, 254, w, 2); }),
  },
  ceiling: {
    crumb: stucco(['#efeae4', '#ffffff'], '#8f8a99'),
    u: 3.6, v: 3.6, rough: 1, flat: true, glow: 1.25, map: () => canvasTexture(1024, 1024, (g, w, h) => {
      const c = w / 6, r = rng(13); fill(g, '#efeae4', 0, 0, w, h);
      for (let i = 0; i < 2600; i++) fill(g, 'rgba(110,100,130,.28)', r() * w, r() * h, 2.4, 2.4);
      for (let i = 0; i < 6; i++) { fill(g, '#b9b3c4', i * c - 3, 0, 6, h); fill(g, '#b9b3c4', 0, i * c - 3, w, 6); fill(g, '#fff', i * c + 3, 0, 2, h); fill(g, '#fff', 0, i * c + 3, w, 2); }
      fill(g, '#b9b3c4', w - 3, 0, 3, h); fill(g, '#b9b3c4', 0, h - 3, w, 3); led(g, c);
      // Вентиляция.
      fill(g, '#d5cfdb', 4 * c + 8, 1 * c + 8, c - 16, c - 16); for (let i = 0; i < 6; i++) fill(g, '#6e6884', 4 * c + 18, c + 22 + i * 23, c - 36, 9);
    }),
    glowMap: () => canvasTexture(1024, 1024, (g, w, h) => { fill(g, '#000', 0, 0, w, h); led(g, w / 6); }),
  },
  darkCeiling: { crumb: stucco(['#6872ac', '#454d7c'], '#8f8a99'), u: 2.4, v: 2.4, rough: 1, flat: true, map: () => canvasTexture(256, 256, (g, w) => { fill(g, '#6872ac', 0, 0, w, w); for (const p of [0, 64, 128, 192]) { fill(g, '#454d7c', p, 0, 3, w); fill(g, '#454d7c', 0, p, w, 3); } grain(g, w, w, 8); }) },
  roof: { crumb: stone(['#6d6474', '#8a8092']), u: 3, v: 3, rough: 1, flat: true, map: () => canvasTexture(512, 512, (g, w) => { fill(g, '#6d6474', 0, 0, w, w); blotches(g, w, w, 24, ['rgba(255,200,170,.10)', 'rgba(30,20,50,.15)'], 40, 130); fill(g, 'rgba(30,25,50,.5)', 0, 0, w, 4); fill(g, 'rgba(30,25,50,.5)', 0, 0, 4, w); grain(g, w, w, 26); }) },
};
/** Светящиеся потолочные панели: две на участок 3.6×3.6 м. */
function led(g: G, c: number) {
  for (const [x, y] of [[1, 1], [2, 1], [4, 4], [3, 4]] as const) { fill(g, '#fff3df', x * c + 7, y * c + 7, c - 14, c - 14); }
}

const ALL: Partial<Record<string, Skin>> = { ...SKINS, ...FACTORY_SKINS, ...DUST_SKINS };
const SIDES: Sides = { ...FACTORY_SIDES, ...DUST_SIDES };
/** Покрытия уровня прохождения: «уровень:имя». */
export function registerSkins(level: string, skins: Record<string, Skin>, sides: Record<string, NonNullable<Sides[SurfaceMat]>>): void {
  for (const [k, s] of Object.entries(skins)) {
    if (!s.crumb) throw new Error(`SKIN_CRUMB_MISSING: покрытие «${level}:${k}» не сказало, чем крошится: впиши crumb из client/world/skins/crumbs.ts`);
    ALL[`${level}:${k}`] = s; SIDES[`${level}:${k}` as SurfaceMat] = sides[k] ?? {};
  }
}
/** Свои верх и низ есть у материалов новых карт; у офисных правила прописаны в blocks. */
export const sidesOf = (m: SurfaceMat) => SIDES[m] ?? (Object.hasOwn(FACTORY_SKINS, m) || Object.hasOwn(DUST_SKINS, m) ? {} : undefined);

export const skinScale = (s: SkinId): SkinScale => skinOf(s);
/** Чем крошится грань блока из материала mat: у пола, стены и верха покрытия разные. */
export const crumbOf = (mat: SurfaceMat, axis: number, sign: number, y: number): Crumb => skinOf(skinFor(sidesOf(mat), mat, axis, sign, y)).crumb;
function skinOf(s: SkinId): Skin {
  const k = ALL[s];
  if (!k) throw new Error(`SURFACE_UNKNOWN: нет отделки для материала «${s}»`);
  return k;
}

const cache = new Map<SkinId, THREE.Material>();
export function skinMaterial(s: SkinId): THREE.Material {
  let m = cache.get(s);
  if (m) return m;
  const k = skinOf(s), tex = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const map = tex(k.map()), glowMap = k.glowMap ? tex(k.glowMap()) : null;
  const common = { map, vertexColors: true, emissiveMap: glowMap, emissive: glowMap ? '#ffffff' : '#000000', emissiveIntensity: glowMap ? k.glow! : 0 };
  // Матовым поверхностям блик не нужен: Ламберт заметно дешевле, а их на экране большинство.
  m = k.flat ? new THREE.MeshLambertMaterial(common) : new THREE.MeshStandardMaterial({ ...common, roughness: k.rough, metalness: k.metal ?? 0 });
  m.name = `skin:${s}`;
  cache.set(s, m);
  return m;
}
/** Уровень пройден: его покрытия другим картам не нужны, а каждое — четыре мегабайта холста и столько же в видеокарте. */
export function dropSkins(level: string): void {
  for (const [id, m] of cache) {
    if (!id.startsWith(`${level}:`)) continue;
    const { map, emissiveMap } = m as THREE.MeshStandardMaterial;
    map?.dispose(); emissiveMap?.dispose(); m.dispose(); cache.delete(id);
  }
}
