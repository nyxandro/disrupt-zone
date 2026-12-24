/** Рисунки облака: мостовая островов, борта, медальоны, бумажный и светящийся листы надписей. */
import * as THREE from 'three';
import type { Builder, Region } from '../../../world/props/build';
import { canvasTexture } from '../../../gfx/kit';
import { FAT, HAND, MONO, SANS, block, cat, dot, duck, fill, heart, icon, line, paperMat, picture, poop, robot, rr, screenMat, server, skull, text, type G } from '../../../world/props/paint';
import { blotches, grain, rng } from '../../../world/skins/paint';

export const INK = '#2a2350', GOLD = '#f2bd5a', GOLD_D = '#b9772a', MARBLE = '#f7efec', TEAL = '#1d6f9a', SKY = '#8fd8ff', CORAL = '#ff7d6a', PLUM = '#6a4a9c', MINT = '#9fe6c8';

/** Прожилки мрамора: ломаные с ветками. */
export function veins(g: G, x: number, y: number, w: number, h: number, n: number, c: string, seed: number, lw = 2) {
  const r = rng(seed); r(); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = c; g.lineCap = 'round';
  for (let i = 0; i < n; i++) { let px = x + r() * w, py = y + r() * h, a = r() * 6.28; g.globalAlpha = 0.25 + r() * 0.5; g.lineWidth = lw * (0.4 + r()); g.beginPath(); g.moveTo(px, py); for (let k = 0; k < 9; k++) { a += (r() - 0.5) * 1.1; px += Math.cos(a) * w * 0.09; py += Math.sin(a) * w * 0.09; g.lineTo(px, py); } g.stroke(); }
  g.restore();
}
const cloudIcon = (c: string, edge = INK) => (g: G) => { g.beginPath(); g.moveTo(-70, 40); g.arc(-52, 8, 34, Math.PI * 0.75, Math.PI * 1.55); g.arc(-8, -22, 44, Math.PI * 1.1, Math.PI * 1.85); g.arc(44, 2, 36, Math.PI * 1.4, Math.PI * 0.4); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = edge; g.lineWidth = 9; g.lineJoin = 'round'; g.stroke(); };
export { cloudIcon };

// ───────────── Мостовая: восемь поясов по четыре плиты ─────────────

export const COURSE = { marble: 0, lilac: 1, inlay: 2, grass: 3, arena: 4, slate: 5, crack: 6, led: 7 } as const;
const ROWS = 8, TOP = 2048;
function courses(glow: boolean) {
  return canvasTexture(TOP, TOP, (g, W) => {
    const h = TOP / ROWS, w = W / 4, y = (r: number) => (ROWS - 1 - r) * h;
    fill(g, glow ? '#000' : '#cbbfd6', 0, 0, W, TOP);
    const slab = (row: number, i: number, c: string, vein: string, seed: number) => {
      const x = i * w, t = y(row); fill(g, '#9c8cb8', x, t, w, h); fill(g, c, x + 4, t + 4, w - 8, h - 8); veins(g, x + 5, t + 5, w - 10, h - 10, 5, vein, seed, 3);
      fill(g, 'rgba(255,255,255,.75)', x + 4, t + 4, w - 8, 4); fill(g, 'rgba(255,255,255,.4)', x + 4, t + 4, 4, h - 8); fill(g, 'rgba(70,40,110,.22)', x + 4, t + h - 10, w - 8, 6); fill(g, 'rgba(70,40,110,.16)', x + w - 9, t + 4, 5, h - 8);
    };
    if (!glow) {
      for (let i = 0; i < 4; i++) { slab(0, i, ['#fbf4f0', '#f4e9ea', '#fff8f2', '#f0e6ee'][i], '#c9a8b8', 11 + i); slab(1, i, ['#d9c8ea', '#cdbbe4', '#e0d0ec', '#c8b6e0'][i], '#f6ecff', 31 + i); slab(4, i, ['#ffe6d6', '#f8dccb', '#ffeadb', '#f4d6c8'][i], '#e0a58e', 51 + i); }
      // Арена: золотой шеврон на каждой второй плите.
      for (const i of [0, 2]) { const x = (i + 0.5) * w, t = y(4) + h / 2; for (const [c, d] of [[GOLD_D, 5], [GOLD, 0]] as const) line(g, [[x - 90, t + 50 + d], [x, t - 50 + d], [x + 90, t + 50 + d]], c, 26); }
      // Золотая инкрустация: меандр из нулей и единиц.
      { const t = y(2); fill(g, '#b88a3c', 0, t, W, h); fill(g, GOLD, 0, t + 10, W, h - 20); fill(g, '#fff0c0', 0, t + 10, W, 6); fill(g, '#33407e', 0, t + 44, W, h - 88); for (let i = 0; i < 16; i++) text(g, (i * 7 + 3) % 5 < 2 ? '1' : '0', (i + 0.5) * W / 16, t + h / 2 + 4, { size: 120, color: GOLD, font: MONO }); }
      { const t = y(3), r = rng(9); fill(g, '#6fd0a8', 0, t, W, h); g.save(); g.beginPath(); g.rect(0, t, W, h); g.clip(); for (let i = 0; i < 2600; i++) { const x = r() * W, q = t + r() * h, l = 14 + r() * 26; g.strokeStyle = ['#4fb890', '#8fe6bc', '#b6f2c8', '#5cc49a', '#e4f7b0'][Math.floor(r() * 5)]; g.lineWidth = 2 + r() * 3; g.beginPath(); g.moveTo(x, q); g.lineTo(x + (r() - 0.5) * 16, q - l); g.stroke(); } for (let i = 0; i < 60; i++) { const x = r() * W, q = t + 14 + r() * (h - 28); for (let k = 0; k < 5; k++) dot(g, x + Math.cos(k * 1.256) * 6, q + Math.sin(k * 1.256) * 6, 4.5, ['#fff', '#ffd6ea', '#ffe58a'][i % 3]); dot(g, x, q, 3.5, '#ffb13a'); } g.restore(); }
      for (let i = 0; i < 4; i++) { slab(5, i, ['#4b4a76', '#403f68', '#555280', '#454470'][i], '#7f7bb4', 71 + i); slab(6, i, ['#3b3a62', '#44436e', '#38375e', '#474674'][i], '#5e5a90', 81 + i); }
      { const t = y(7); fill(g, '#33407e', 0, t, W, h); for (let i = 0; i < 16; i++) { rr(g, i * W / 16 + 8, t + 26, W / 16 - 16, h - 52, 14, '#223066', '#5f78c8', 5); } }
      blotches(g, W, TOP, 40, ['rgba(255,255,255,.10)', 'rgba(120,70,150,.07)'], 90, 260, 4);
      grain(g, W, TOP, 6);
    } else {
      for (let i = 0; i < 16; i++) { const x = (i + 0.5) * W / 16, t = y(7) + h / 2; rr(g, x - 40, t - 44, 80, 88, 12, i % 4 === 1 ? '#2a6a8a' : '#164a66'); rr(g, x - 24, t - 8, 48, 16, 8, '#9ff0ff'); }
      for (let i = 0; i < 16; i++) { dot(g, (i + 0.5) * W / 16, y(2) + 27, 7, '#ffd27a'); dot(g, i * W / 16 + 2, y(2) + h - 27, 7, '#ffd27a'); }
      // Трещины тучи: по ним ходит ток.
      const r = rng(77), t = y(6); g.save(); g.beginPath(); g.rect(0, t, W, h); g.clip(); g.lineJoin = 'round';
      for (let i = 0; i < 9; i++) { let x = r() * W, q = t + r() * h; const p: [number, number][] = [[x, q]]; for (let k = 0; k < 8; k++) { x += 20 + r() * 50; q += (r() - 0.5) * 90; p.push([x, q]); } line(g, p, 'rgba(70,90,255,.35)', 16); line(g, p, '#8fa4ff', 5); }
      g.restore();
    }
  });
}

// ───────────── Борта: верхняя половина листа — мрамор и стойки, нижняя — камень тучи ─────────────

const SIDE_W = 2048, SIDE_H = 2048, HALF = SIDE_H / 2;
/** Где на листе кончаются пояса борта, пиксели сверху вниз. */
export const BAND = { lip: 56, text: 178, sill: 196, glass: 372, ring: 408, racks: 690, ring2: 724, core: 1000 } as const;
const MOTTO = ['ДОСТУПНОСТЬ 99,9 % (ДО ОБЕДА)', 'ВАШИ ДАННЫЕ ПАРЯТ', 'ВОЗДУХ НЕ ВКЛЮЧЁН В ТАРИФ'];
function sides(glow: boolean) {
  return canvasTexture(SIDE_W, SIDE_H, (g, W) => {
    const r = rng(41); fill(g, glow ? '#000' : '#efe2ea', 0, 0, W, SIDE_H);
    const led = ['#7ff0ff', '#ffd27a', '#ff8fb4', '#8fffb0'];
    if (!glow) {
      fill(g, '#fffaf4', 0, 0, W, BAND.lip); fill(g, 'rgba(120,70,130,.35)', 0, BAND.lip - 10, W, 10); fill(g, GOLD, 0, 18, W, 10); veins(g, 0, 0, W, BAND.text, 60, '#c9a0b4', 5, 3);
      g.font = `900 78px ${FAT}`; const tw = W / 2; MOTTO.slice(0, 2).forEach((s, i) => { text(g, s, (i + 0.5) * tw, (BAND.lip + BAND.text) / 2 + 3, { size: 78, color: '#fff7e6', max: tw - 160 }); text(g, s, (i + 0.5) * tw, (BAND.lip + BAND.text) / 2, { size: 78, color: GOLD_D, max: tw - 160 }); icon(g, i * tw + 2, (BAND.lip + BAND.text) / 2, 40, cloudIcon('#ffffff', GOLD_D)); icon(g, i * tw + tw - 2, (BAND.lip + BAND.text) / 2, 40, cloudIcon('#ffffff', GOLD_D)); });
      fill(g, GOLD_D, 0, BAND.text, W, BAND.sill - BAND.text); fill(g, '#ffe6a0', 0, BAND.text + 3, W, 6);
      // Стеклянный пояс: за ним стойки.
      fill(g, '#22386e', 0, BAND.sill, W, BAND.glass - BAND.sill); for (let i = 0; i < 32; i++) { const x = i * W / 32; rr(g, x + 5, BAND.sill + 10, W / 32 - 10, BAND.glass - BAND.sill - 20, 6, i % 3 ? '#1c2f60' : '#29447e', '#3f63a8', 3); for (let k = 0; k < 7; k++) fill(g, '#121f48', x + 11, BAND.sill + 18 + k * 21, W / 32 - 22, 14); }
      for (let i = 0; i < 9; i++) { const x = i * W / 9, q = g.createLinearGradient(x, 0, x + 120, 0); q.addColorStop(0, 'rgba(255,220,200,0)'); q.addColorStop(0.5, 'rgba(255,220,200,.22)'); q.addColorStop(1, 'rgba(255,220,200,0)'); g.fillStyle = q; g.fillRect(x, BAND.sill, 120, BAND.glass - BAND.sill); fill(g, '#f0d8a8', x, BAND.sill, 12, BAND.glass - BAND.sill); }
      for (const [a, b] of [[BAND.glass, BAND.ring], [BAND.racks, BAND.ring2]]) { fill(g, GOLD_D, 0, a, W, b - a); fill(g, GOLD, 0, a + 5, W, (b - a) * 0.6); fill(g, '#fff0c0', 0, a + 5, W, 4); for (let i = 0; i < 40; i++) dot(g, (i + 0.5) * W / 40, (a + b) / 2, 5, '#8a5520'); }
      fill(g, '#48538e', 0, BAND.ring, W, BAND.racks - BAND.ring); for (let i = 0; i < 24; i++) { const x = i * W / 24; rr(g, x + 5, BAND.ring + 8, W / 24 - 10, BAND.racks - BAND.ring - 16, 8, i % 4 === 2 ? '#e8dcea' : '#5a67a6', '#2c356a', 4); for (let k = 0; k < 9; k++) rr(g, x + 14, BAND.ring + 18 + k * 28, W / 24 - 28, 20, 4, i % 4 === 2 ? '#b8a8c8' : '#333d76'); }
      fill(g, '#6a5a9c', 0, BAND.ring2, W, HALF - BAND.ring2); for (let i = 0; i < 24; i++) { const x = i * W / 24; fill(g, i % 2 ? '#7a6ab0' : '#5a4a8c', x, BAND.ring2, W / 24, HALF - BAND.ring2); fill(g, 'rgba(255,255,255,.18)', x, BAND.ring2, 5, HALF - BAND.ring2); }
      // Туча: слоёный чёрный камень с вмёрзшим железом.
      const y0 = HALF; for (let i = 0; i < 26; i++) { fill(g, ['#3d3a66', '#34325a', '#474372', '#2c2a4e'][i % 4], 0, y0 + i * HALF / 26, W, HALF / 26 + 1); } blotches(g, W, SIDE_H, 0, [], 1, 1);
      for (let i = 0; i < 90; i++) { const x = r() * W, y = y0 + r() * HALF, w = 60 + r() * 240; fill(g, r() > 0.5 ? 'rgba(130,125,190,.22)' : 'rgba(10,8,34,.3)', x, y, w, 5 + r() * 12); }
      for (let i = 0; i < 14; i++) { const x = r() * (W - 160), y = y0 + 120 + r() * (HALF - 340); rr(g, x, y, 110 + r() * 60, 130 + r() * 60, 6, '#1d1f42', '#6a6ea8', 5); for (let k = 0; k < 5; k++) fill(g, '#0f1130', x + 12, y + 14 + k * 24, 80, 14); }
      grain(g, W, SIDE_H, 8);
    } else {
      for (let i = 0; i < 32; i++) for (let k = 0; k < 7; k++) { const x = i * W / 32 + 14; for (let j = 0; j < 3; j++) if (r() > 0.34) fill(g, led[Math.floor(r() * 4)], x + j * 13, BAND.sill + 22 + k * 21, 7, 6); }
      for (let i = 0; i < 24; i++) for (let k = 0; k < 9; k++) { const x = i * W / 24 + 18; if (r() > 0.25) fill(g, led[Math.floor(r() * 4)], x, BAND.ring + 24 + k * 28, 10, 8); if (r() > 0.55) fill(g, '#2f8fb4', x + 18, BAND.ring + 26 + k * 28, 24, 4); }
      const q = g.createLinearGradient(0, BAND.ring2, 0, HALF); q.addColorStop(0, '#000'); q.addColorStop(1, '#2f8fc0'); g.fillStyle = q; for (let i = 0; i < 24; i += 2) g.fillRect(i * W / 24 + W / 48 - 3, BAND.ring2, 6, HALF - BAND.ring2);
      for (let i = 0; i < 12; i++) { let x = r() * W, y = HALF + r() * HALF * 0.5; const p: [number, number][] = [[x, y]]; for (let k = 0; k < 7; k++) { x += (r() - 0.5) * 90; y += 20 + r() * 50; p.push([x, Math.min(SIDE_H - 6, y)]); } line(g, p, 'rgba(60,80,255,.4)', 14); line(g, p, '#8fa4ff', 4); }
    }
  });
}
const wrap = (t: THREE.Texture) => { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; return t; };
let made: { top: THREE.MeshStandardMaterial; side: THREE.MeshStandardMaterial; rose: THREE.MeshStandardMaterial } | null = null;
export function paving() {
  if (made) return made;
  const top = new THREE.MeshStandardMaterial({ map: wrap(courses(false)), emissiveMap: wrap(courses(true)), emissive: '#ffffff', emissiveIntensity: 1.5, roughness: 0.86, metalness: 0 });
  const side = new THREE.MeshStandardMaterial({ map: wrap(sides(false)), emissiveMap: wrap(sides(true)), emissive: '#ffffff', emissiveIntensity: 1.9, roughness: 0.5, metalness: 0.05 });
  const rose = new THREE.MeshStandardMaterial({ map: roses(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, roughness: 0.6, metalness: 0 });
  top.name = 'cloud:top'; side.name = 'cloud:side'; rose.name = 'cloud:rose';
  return (made = { top, side, rose });
}
/** Строка мостовой → v0, v1. Поля в пару пикселей прячут соседей на дальних уровнях. */
export const courseV = (row: number): [number, number] => [(row + 0.012) / ROWS, (row + 0.988) / ROWS];
/** Пиксель борта → v. dark — нижняя половина листа. */
export const sideV = (px: number, dark: boolean): number => 1 - (px + (dark ? HALF : 0) + (px < 4 ? 3 : 0)) / SIDE_H;

// ───────────── Медальоны ─────────────

const ring = (g: G, r: number, w: number, c: string) => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
function around(g: G, s: string, r: number, size: number, c: string, from = 0) { const n = s.length; for (let i = 0; i < n; i++) { g.save(); g.rotate(from + (i / n) * Math.PI * 2); text(g, s[i], 0, -r, { size, color: c }); g.restore(); } }
/** Четыре розы: ветров, глаз «ГигаЧё», колесо тарифов, мишень арены. */
function roses() {
  return canvasTexture(2048, 2048, (g) => {
    g.clearRect(0, 0, 2048, 2048);
    const cell = (i: number, draw: () => void) => { g.save(); g.translate(512 + (i % 2) * 1024, 512 + Math.floor(i / 2) * 1024); g.beginPath(); g.arc(0, 0, 500, 0, 7); g.clip(); draw(); g.restore(); };
    const disc = (c: string) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, 500, 0, 7); g.fill(); };
    cell(0, () => { disc('#f6e9ec'); veins(g, -500, -500, 1000, 1000, 40, '#d0aebe', 3, 4); ring(g, 480, 26, GOLD_D); ring(g, 480, 14, GOLD); ring(g, 372, 10, GOLD); around(g, 'РОЗА · ОБЛАКОВ · ДУЕТ · ОТОВСЮДУ · ', 424, 62, PLUM); for (let i = 0; i < 16; i++) { g.save(); g.rotate(i * Math.PI / 8); const L = i % 4 === 0 ? 350 : i % 2 === 0 ? 270 : 190; g.beginPath(); g.moveTo(0, -L); g.lineTo(38, 0); g.lineTo(0, 0); g.closePath(); g.fillStyle = i % 2 ? '#8f7ac8' : GOLD; g.fill(); g.beginPath(); g.moveTo(0, -L); g.lineTo(-38, 0); g.lineTo(0, 0); g.closePath(); g.fillStyle = i % 2 ? PLUM : GOLD_D; g.fill(); g.restore(); } dot(g, 0, 0, 86, '#fff', GOLD_D, 14); icon(g, 0, 4, 62, cloudIcon(SKY, PLUM)); });
    cell(1, () => { disc('#33407e'); ring(g, 478, 30, GOLD); ring(g, 380, 8, GOLD); around(g, 'ГИГАЧЁ · ОБЛАКО · ВИДИМ · ВСЁ · ', 428, 66, '#ffe6a8'); for (let i = 0; i < 40; i++) { g.save(); g.rotate(i * Math.PI / 20); fill(g, i % 2 ? '#4a5aa8' : '#7f94e0', -7, -366, 14, 150); g.restore(); } g.fillStyle = '#fff6ec'; g.beginPath(); g.moveTo(-250, 0); g.quadraticCurveTo(0, -210, 250, 0); g.quadraticCurveTo(0, 210, -250, 0); g.fill(); dot(g, 0, 0, 98, CORAL, '#c2443a', 12); dot(g, 0, 0, 48, INK); dot(g, -26, -28, 20, '#fff'); });
    cell(2, () => { disc('#fff3e6'); const cs = ['#ff9a7a', '#ffd27a', '#9fe0ff', '#c8a8f0', '#a4ecc4', '#ffb0cc', '#ffe58a', '#b4c8ff'], w = ['ВДОХ 9 ₽', 'ВЫДОХ 19 ₽', 'ВЗГЛЯД 5 ₽', 'ШАГ 2 ₽', 'ПРЫЖОК 49 ₽', 'МЫСЛЬ 99 ₽', 'ЗЕВОК 7 ₽', 'ВОЗРАТ —']; for (let i = 0; i < 8; i++) { g.fillStyle = cs[i]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 470, i * Math.PI / 4 - Math.PI / 2, (i + 1) * Math.PI / 4 - Math.PI / 2); g.fill(); g.save(); g.rotate((i + 0.5) * Math.PI / 4); text(g, w[i].replace('ВОЗРАТ', 'ВОЗВРАТ'), 0, -330, { size: 62, color: INK, max: 270 }); g.restore(); } ring(g, 482, 24, GOLD_D); ring(g, 482, 12, GOLD); dot(g, 0, 0, 130, '#fff', GOLD_D, 14); block(g, ['ТАРИФ', '«ДЫШИ»'], -104, -60, 208, 120, { color: '#d0453a' }); });
    cell(3, () => { disc('#ffe9dc'); veins(g, -500, -500, 1000, 1000, 36, '#e8b49c', 8, 4); ring(g, 470, 44, '#e0604a'); ring(g, 470, 20, '#ffe6a8'); ring(g, 330, 30, GOLD_D); ring(g, 330, 16, GOLD); for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); line(g, [[-34, -388], [0, -424], [34, -388]], '#e0604a', 18); g.restore(); } text(g, '₽', 0, 14, { size: 430, color: GOLD_D }); text(g, '₽', -6, 4, { size: 430, color: GOLD }); });
  });
}
/** Угол листа роз: номер → u0, v0, u1, v1. */
export const roseUv = (i: number): [number, number, number, number] => { const x = (i % 2) * 0.5, y = 0.5 - Math.floor(i / 2) * 0.5; return [x + 0.006, y + 0.006, x + 0.494, y + 0.494]; };

// ───────────── Листы надписей ─────────────

interface Def { w: number; h: number; draw(g: G, w: number, h: number): void }
const D = (w: number, h: number, draw: Def['draw']): Def => ({ w, h, draw });
const plaque = (w: number, h: number, bg: string, lines: string[], ink = '#fff', edge?: string, font = FAT): Def => D(w, h, (g) => { fill(g, bg, 0, 0, w, h); if (edge) { g.strokeStyle = edge; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); } block(g, lines, 20, 12, w - 40, h - 24, { font, color: ink }); });
const beams = (g: G, w: number, h: number, a: string, b: string, y = 0.42) => { fill(g, a, 0, 0, w, h); g.fillStyle = b; for (let i = 0; i < 24; i += 2) { const p = i * Math.PI / 12; g.beginPath(); g.moveTo(w / 2, h * y); g.arc(w / 2, h * y, h, p, p + Math.PI / 12); g.fill(); } };
type Poster = (g: G, w: number, h: number) => void;
const POSTERS: Poster[] = [
  (g, w, h) => { beams(g, w, h, '#7fc4f0', '#93d2f8'); icon(g, w / 2, h * 0.44, 104, cloudIcon('#fff')); block(g, ['ВАШИ ФАЙЛЫ', 'В НАДЁЖНЫХ', 'ОСАДКАХ'], 16, 16, w - 32, 128, { color: INK }); block(g, ['дождь по расписанию'], 16, h - 66, w - 32, 46, { color: '#d0453a', font: HAND }); },
  (g, w, h) => { fill(g, '#ffe6a8', 0, 0, w, h); block(g, ['ОТМЕНИТЬ', 'ПОДПИСКУ?'], 16, 14, w - 32, 104, { color: '#d0453a' }); rr(g, 30, 150, w - 60, 62, 12, '#35b56a'); text(g, 'НЕТ', w / 2, 182, { size: 48 }); rr(g, 30, 226, w - 60, 62, 12, '#35b56a'); text(g, 'НЕТ, СПАСИБО', w / 2, 258, { size: 44, max: w - 90 }); text(g, 'да (платно)', w / 2, 316, { size: 20, font: SANS, weight: 600, color: '#b8a070' }); block(g, ['мы уважаем', 'ваш выбор'], 16, h - 82, w - 32, 66, { color: INK, font: HAND }); },
  (g, w, h) => { beams(g, w, h, '#8f6ad0', '#9f7ae0'); icon(g, w / 2, h * 0.46, 96, server('#e8dcf4')); block(g, ['СЕРВЕР', 'БЕЗ СЕРВЕРА'], 16, 14, w - 32, 100, { color: '#ffe6a8' }); block(g, ['деньги — настоящие'], 16, h - 70, w - 32, 50); },
  (g, w, h) => { fill(g, '#fff3ec', 0, 0, w, h); icon(g, w / 2, 168, 92, cat('#ffb27a', 'hang')); block(g, ['ДЕРЖИСЬ!', 'ДЕРЖАТЬСЯ', '49 ₽/ЧАС'], 16, 262, w - 32, 124, { color: '#d0453a' }); block(g, ['котик в облаке'], 16, 14, w - 32, 40, { color: PLUM, font: HAND }); },
  (g, w, h) => { beams(g, w, h, '#ff9a7a', '#ffaa88'); icon(g, w / 2, h * 0.44, 92, robot('#fff', '#22d3ee', 'love')); block(g, ['АРХИТЕКТОР', 'ЗНАЕТ, ГДЕ', 'ТЫ ОШИБСЯ'], 16, 14, w - 32, 122, { color: '#fff' }); block(g, ['(везде)'], 16, h - 74, w - 32, 54, { color: INK }); },
  (g, w, h) => { fill(g, '#33407e', 0, 0, w, h); icon(g, w / 2, 176, 96, skull); block(g, ['ЗАБЫЛ', 'ВЫКЛЮЧИТЬ', 'ИНСТАНС'], 16, 274, w - 32, 120, { color: '#ffd27a' }); block(g, ['вечная память бюджету'], 16, 14, w - 32, 44); },
  (g, w, h) => { fill(g, '#d8f4e6', 0, 0, w, h); icon(g, w / 2, 170, 90, duck); block(g, ['РЕЗЕРВНАЯ', 'КОПИЯ УТКИ'], 16, 14, w - 32, 90, { color: TEAL }); block(g, ['хранится в другой', 'утке'], 16, h - 100, w - 32, 82, { color: INK, font: HAND }); },
  (g, w, h) => { beams(g, w, h, '#ffd27a', '#ffdf98'); icon(g, w / 2, 178, 92, poop); block(g, ['СТРАТЕГИЯ', 'ОБЛАЧНОЙ', 'МИГРАЦИИ'], 16, 278, w - 32, 116, { color: '#8a4a2a' }); block(g, ['перенесли как есть'], 16, 14, w - 32, 44, { color: INK, font: HAND }); },
];
export const POSTER_COUNT = POSTERS.length;
const TAGS = {
  desk0: plaque(700, 170, '#33407e', ['РЕГИСТРАЦИЯ В ОБЛАКЕ'], '#ffe6a8', GOLD), desk1: plaque(700, 170, '#33407e', ['СДАЧА НАДЕЖД'], '#ffe6a8', GOLD), desk2: plaque(700, 170, '#33407e', ['ВЫДАЧА КРЫЛЬЕВ (Б/У)'], '#ffe6a8', GOLD),
  arch: plaque(700, 130, '#e0604a', ['СКАНЕР ПРАВ ДОСТУПА'], '#fff', '#ffe6a8'), jet: plaque(700, 130, '#e0604a', ['ДЖЕТПАКИ · НЕ ПО ОДНОМУ'], '#fff', '#ffe6a8'),
  sticker0: plaque(200, 130, '#ffe58a', ['ХРУПКОЕ', '(психика)'], INK), sticker1: plaque(200, 130, '#ff8f7a', ['ЛЕГАСИ', 'не вскрывать'], '#fff', '#fff'), sticker2: plaque(200, 130, '#8fd8ff', ['РУЧНАЯ', 'КЛАДЬ 80 кг'], INK), sticker3: plaque(200, 130, '#fff', ['КУДА: ВВЕРХ'], '#d0453a', '#d0453a'),
  can: D(512, 200, (g, w, h) => { fill(g, '#8fd8ff', 0, 0, w, h); fill(g, '#fff', 0, 0, w, 26); fill(g, '#fff', 0, h - 26, w, 26); for (const x of [128, 384]) { icon(g, x, 82, 42, cloudIcon('#fff')); text(g, 'ОБЛАКО', x, 134, { size: 40, color: INK, max: 220 }); text(g, 'в собственном соку', x, 164, { size: 22, color: TEAL, font: SANS, weight: 800, max: 230 }); } }),
  box0: plaque(300, 220, '#e2b07a', ['ПРАЙМ', 'доставка', 'в никуда'], INK, INK), box1: plaque(300, 220, '#d99f68', ['ВНУТРИ', 'ЕЩЁ ОДНА', 'КОРОБКА'], '#d0453a', INK), box2: plaque(300, 220, '#e2b07a', ['ВОЗДУХ', '0 кг · 990 ₽'], INK, INK),
  smile: D(300, 120, (g, w, h) => { fill(g, '#33407e', 0, 0, w, h); g.strokeStyle = '#ffb13a'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.arc(150, -40, 126, 0.75, 2.39); g.stroke(); line(g, [[236, 26], [242, 52], [214, 54]], '#ffb13a', 14); }),
  plinth0: plaque(420, 120, '#f6e9ec', ['СИСАДМИН', 'он всё перезагрузил'], GOLD_D, GOLD_D), plinth1: plaque(420, 120, '#f6e9ec', ['НЕИЗВЕСТНЫЙ', 'ПОДРЯДЧИК'], GOLD_D, GOLD_D), plinth2: plaque(420, 120, '#f6e9ec', ['ЗДЕСЬ БЫЛА', 'ПРЕМИЯ'], GOLD_D, GOLD_D),
  meter: plaque(900, 150, '#33407e', ['ВЫ УЖЕ ДОЛЖНЫ'], '#ffe6a8', GOLD), counter0: plaque(600, 130, '#7a4aa8', ['УДЕРЖАНИЕ КЛИЕНТОВ'], '#fff', GOLD), counter1: plaque(600, 130, '#1d6f9a', ['КАССА НЕ РАБОТАЕТ'], '#fff', GOLD), counter2: plaque(600, 130, '#e0604a', ['ОКНО ВОЗВРАТА (ЗАБИТО)'], '#fff', GOLD),
  sorter: plaque(420, 110, '#e0604a', ['ПЕЧАТЬ СЧЕТОВ 24/7'], '#fff', '#ffe6a8'), pediment: D(1400, 200, (g, w, h) => { fill(g, '#f8efe9', 0, 0, w, h); veins(g, 0, 0, w, h, 24, '#d8b4c0', 4, 3); block(g, ['ЦЕНТР ВЫСТАВЛЕНИЯ СЧЕТОВ'], 40, 20, w - 80, h - 40, { color: '#fff2d0' }); block(g, ['ЦЕНТР ВЫСТАВЛЕНИЯ СЧЕТОВ'], 36, 15, w - 80, h - 40, { color: GOLD_D }); }),
  plaque0: plaque(700, 190, '#33407e', ['ОТДЕЛ УДЕРЖАНИЯ', 'держим крепко'], '#ffe6a8', GOLD), plaque1: plaque(700, 190, '#33407e', ['ПРЕМИУМ-ЗОНА', 'дышать по-богатому'], '#ffe6a8', GOLD), plaque2: plaque(700, 190, '#33407e', ['КОМНАТА ПРИНЯТИЯ', '(условий договора)'], '#ffe6a8', GOLD),
  cabin: plaque(600, 130, '#e0604a', ['КАНАТКА «ДЕПЛОЙ»'], '#fff', '#ffe6a8'), cabin2: plaque(600, 130, '#fff3e6', ['обратных рейсов нет'], '#d0453a', '#d0453a', HAND),
  light0: plaque(420, 130, '#ff9a3a', ['АМАЗОНКА'], INK, INK), light1: plaque(420, 130, '#2f7fe0', ['АЖУР'], '#fff', '#fff'), light2: D(420, 130, (g, w, h) => { fill(g, '#fff', 0, 0, w, h); [...'ГУГЛЯ'].forEach((c, i) => text(g, c, 62 + i * 74, h / 2 + 4, { size: 104, color: ['#3f78f0', '#e84a3a', '#f8b81a', '#3f78f0', '#35a853'][i] })); }),
  whale: plaque(1200, 260, '#33407e', ['СЧЁТ ЗА ОБЛАКО'], '#ffe6a8', GOLD),
  ship0: plaque(900, 210, '#e0604a', ['ВАША РЕКЛАМА ЗДЕСЬ', 'ДОРОЖЕ ВАС'], '#fff', '#ffe6a8'), ship1: plaque(900, 210, '#33407e', ['АРЕНДА НЕБА', '1 м² = 1 ПОЧКА'], '#ffe6a8', GOLD), ship2: plaque(900, 210, '#2f9a78', ['С НОВЫМ', '2027-м ТАРИФОМ!'], '#fff', '#ffe6a8'),
  winch: plaque(420, 110, '#e0604a', ['ОТПИСКА ГАРПУНОМ'], '#fff', '#ffe6a8'), rack: plaque(260, 90, '#fff3e6', ['НЕ СЕРВЕР'], '#d0453a', '#d0453a'),
  banner0: D(400, 1000, (g, w, h) => { fill(g, '#7a4aa8', 0, 0, w, h); g.strokeStyle = GOLD; g.lineWidth = 14; g.strokeRect(20, 20, w - 40, h - 40); icon(g, w / 2, 230, 130, cloudIcon('#fff', GOLD_D)); block(g, ['ОБЛАКО', 'ЕСТЬ', 'ЧУЖОЙ', 'КОМПЬЮТЕР'], 44, 420, w - 88, 480, { color: '#ffe6a8' }); }),
};
const LIT = {
  sign0: D(420, 300, (g, w, h) => { board(g, w, h, ['ЗАЛ ВЫЛЕТА'], '#ffd27a'); arrow(g, w / 2, 205, 66, '#ffd27a', 0); }), sign1: D(420, 300, (g, w, h) => { board(g, w, h, ['К ТЕРРАСЕ'], '#7ff0ff'); arrow(g, w / 2, 205, 66, '#7ff0ff', Math.PI / 2); }),
  sign2: D(420, 300, (g, w, h) => { board(g, w, h, ['ЗАПРАВКА: СТОЙ', 'НА ЗЕМЛЕ'], '#8fffb0'); arrow(g, w / 2, 215, 56, '#8fffb0', 0); }), sign3: D(420, 300, (g, w, h) => { board(g, w, h, ['К МАЯКАМ'], '#ffd27a'); arrow(g, w / 2, 205, 66, '#ffd27a', -Math.PI / 4); }),
  sign4: D(420, 300, (g, w, h) => { board(g, w, h, ['АМАЗОНКА'], '#ffb13a'); arrow(g, w / 2, 205, 66, '#ffb13a', -Math.PI / 2); }), sign5: D(420, 300, (g, w, h) => { board(g, w, h, ['АЖУР (ВЫШЕ)'], '#7fb4ff'); arrow(g, w / 2, 205, 66, '#7fb4ff', -Math.PI / 4); }),
  sign6: D(420, 300, (g, w, h) => { board(g, w, h, ['ГУГЛЯ'], '#ff9a8a'); arrow(g, w / 2, 205, 66, '#ff9a8a', Math.PI / 2); }), sign7: D(420, 300, (g, w, h) => { board(g, w, h, ['ГРОЗА. ЗОНТ', 'НЕ ПОМОЖЕТ'], '#ff8f7a'); arrow(g, w / 2, 215, 56, '#ff8f7a', 0); }),
  kiosk0: D(320, 420, (g, w, h) => { fill(g, '#101a44', 0, 0, w, h); block(g, ['ОПЛАТА', 'ЗА ВДОХ'], 20, 20, w - 40, 110, { color: '#ffd27a' }); block(g, ['9 ₽'], 40, 150, w - 80, 110, { color: '#7ff0ff' }); rr(g, 40, 290, w - 80, 74, 16, '#35b56a'); text(g, 'ВДОХНУТЬ', w / 2, 328, { size: 40, max: 210 }); }),
  kiosk1: D(320, 420, (g, w, h) => { fill(g, '#101a44', 0, 0, w, h); block(g, ['ЧАЕВЫЕ', 'ОБЛАКУ?'], 20, 20, w - 40, 110, { color: '#ff9ac0' }); ['18 %', '25 %', '300 %'].forEach((s, i) => { rr(g, 30, 156 + i * 78, w - 60, 64, 14, ['#3f63a8', '#5a4aa8', '#e0604a'][i]); text(g, s, w / 2, 190 + i * 78, { size: 44 }); }); }),
  kiosk2: D(320, 420, (g, w, h) => { fill(g, '#101a44', 0, 0, w, h); icon(g, w / 2, 130, 84, heart('#ff6a7a')); block(g, ['ОЦЕНИТЕ', 'НАШ НИМБ'], 20, 230, w - 40, 96, { color: '#ffe6a8' }); text(g, '★★★★★', w / 2, 366, { size: 56, color: '#ffb13a', max: 270 }); }),
  ad: D(1000, 760, (g, w, h) => { beams(g, w, h, '#ff6a5a', '#ff7d6a', 0.55); block(g, ['ВЫ МИЛЛИОННЫЙ', 'ПОСЕТИТЕЛЬ ОБЛАКА!'], 40, 30, w - 80, 230, { color: '#ffe58a' }); icon(g, 250, 500, 170, robot('#fff', '#22d3ee', 'love')); rr(g, 470, 330, 470, 130, 26, '#35b56a', '#fff', 8); text(g, 'ЗАБРАТЬ ДОЛГ', 705, 398, { size: 74, max: 420 }); rr(g, 470, 490, 470, 130, 26, '#2f7fe0', '#fff', 8); text(g, 'ЗАБРАТЬ ДВА', 705, 558, { size: 74, max: 420 }); text(g, 'закрывая рекламу, вы соглашаетесь её открыть', w / 2, 712, { size: 34, font: SANS, weight: 700, max: w - 60 }); }),
  ticker0: D(1400, 160, (g, w, h) => { fill(g, '#0c1236', 0, 0, w, h); text(g, 'ВДОХ 9 ₽ ▲ · ВЫДОХ 19 ₽ ▲ · СОВЕСТЬ — СНЯТА С ТОРГОВ', w / 2, h / 2 + 4, { size: 84, font: MONO, color: '#ffb13a', max: w - 40 }); }),
  ticker1: D(1400, 160, (g, w, h) => { fill(g, '#0c1236', 0, 0, w, h); text(g, 'ОЖИДАНИЕ ОПЕРАТОРА: 11 ЛЕТ · ВЫ 9 999 999-Й · НЕ ВЕШАЙТЕСЬ', w / 2, h / 2 + 4, { size: 84, font: MONO, color: '#7ff0ff', max: w - 40 }); }),
  screen0: D(640, 400, (g, w, h) => { fill(g, '#0c1236', 0, 0, w, h); block(g, ['РАСХОДЫ'], 24, 14, w - 48, 60, { color: '#ffd27a' }); line(g, [[40, 350], [130, 330], [220, 318], [310, 270], [400, 210], [480, 120], [560, 60], [610, 20]], '#ff6a5a', 14); line(g, [[40, 360], [610, 356]], '#8fffb0', 8); text(g, 'доходы', 520, 330, { size: 34, color: '#8fffb0' }); }),
  screen1: D(640, 400, (g, w, h) => { fill(g, '#1746d8', 0, 0, w, h); text(g, ':)', 90, 90, { size: 130 }); block(g, ['Всё хорошо.', 'Просто проверяем,', 'читаете ли вы это.'], 40, 170, w - 80, 190, { font: SANS, align: 'left' }); }),
  screen2: D(640, 400, (g, w, h) => { fill(g, '#0c1236', 0, 0, w, h); block(g, ['ТОП ДОЛЖНИКОВ'], 24, 12, w - 48, 60, { color: '#ff9ac0' }); ['1. ВЫ', '2. ВЫ, НО ВЧЕРА', '3. ПЕТЯ (БЕЗ ВЕСТИ)', '4. СНОВА ВЫ'].forEach((s, i) => text(g, s, 40, 122 + i * 72, { size: 50, font: MONO, color: i ? '#cfe4ff' : '#ffd27a', align: 'left', max: w - 80 })); }),
  server: D(256, 640, (g, w, h) => { fill(g, '#0c1a44', 0, 0, w, h); const r = rng(8); for (let y = 0; y < 18; y++) { rr(g, 12, 10 + y * 35, w - 24, 28, 6, '#152a5c', '#2f63a8', 3); for (let i = 0; i < 8; i++) if (r() > 0.3) fill(g, ['#7ff0ff', '#8fffb0', '#ffd27a', '#ff8fb4'][Math.floor(r() * 4)], 24 + i * 18, 20 + y * 35, 10, 9); fill(g, '#3f9ac8', 176, 21 + y * 35, 12 + r() * 40, 7); } }),
  digits: D(1100, 110, (g, w, h) => { for (let i = 0; i < 11; i++) { rr(g, i * 100 + 3, 3, 94, h - 6, 10, '#1a1038', '#6a4aa8', 4); if (i < 10) text(g, String(i), i * 100 + 50, h / 2 + 5, { size: 92, color: '#ffb13a', font: MONO }); else text(g, '₽', i * 100 + 50, h / 2 + 5, { size: 84, color: '#ff6a5a' }); } }),
};
function board(g: G, w: number, h: number, lines: string[], c: string) { fill(g, '#101a44', 0, 0, w, h); rr(g, 10, 10, w - 20, h - 20, 18, undefined, c, 6); block(g, lines, 26, 22, w - 52, 100, { color: c }); }
function arrow(g: G, x: number, y: number, r: number, c: string, a: number) { g.save(); g.translate(x, y); g.rotate(a); line(g, [[0, -r], [r, r * 0.05], [r * 0.4, r * 0.05], [r * 0.4, r * 0.9], [-r * 0.4, r * 0.9], [-r * 0.4, r * 0.05], [-r, r * 0.05]], c, 4, true, c); g.restore(); }

/** Полки на одном листе. */
function sheet(key: string, defs: Record<string, Def>, W: number, H: number, material: (t: THREE.CanvasTexture) => THREE.Material): Record<string, Region> {
  const list = Object.entries(defs).sort((a, b) => b[1].h - a[1].h || b[1].w - a[1].w), spots: { d: Def; x: number; y: number }[] = [], out: Record<string, Region> = {};
  let x = 0, y = 0, row = 0;
  for (const [, d] of list) { if (x + d.w > W) { x = 0; y += row + 4; row = 0; } if (y + d.h > H) throw new Error(`CLOUD_ART_FULL: картинки «${key}» не помещаются в лист ${W}×${H}`); spots.push({ d, x, y }); x += d.w + 4; row = Math.max(row, d.h); }
  const m = material(picture(`cloud-${key}`, W, H, (g) => { for (const s of spots) { g.save(); g.translate(s.x, s.y); g.beginPath(); g.rect(0, 0, s.d.w, s.d.h); g.clip(); s.d.draw(g, s.d.w, s.d.h); g.restore(); } }));
  list.forEach(([k], i) => { const s = spots[i]; out[k] = { mat: m, u0: (s.x + 1) / W, u1: (s.x + s.d.w - 1) / W, v0: 1 - (s.y + s.d.h - 1) / H, v1: 1 - (s.y + 1) / H }; });
  return out;
}
export type Tag = keyof typeof TAGS | `poster${number}`; export type Lit = keyof typeof LIT;
let tags: Record<string, Region> | null = null, lits: Record<string, Region> | null = null;
const paperDefs: Record<string, Def> = { ...TAGS, ...Object.fromEntries(POSTERS.map((d, i) => [`poster${i}`, D(300, 410, d)])) };
export const tagArt = (k: Tag): Region => (tags ??= sheet('paper', paperDefs, 4096, 2048, (t) => paperMat(t, 0.7)))[k];
export const litArt = (k: Lit): Region => (lits ??= sheet('lit', LIT as Record<string, Def>, 3072, 1792, (t) => { const m = screenMat(t, 1.2); m.transparent = false; m.alphaTest = 0.02; return m; }))[k];
const sizes: Record<string, Def> = { ...paperDefs, ...LIT };
type R3 = readonly [number, number, number];
/** Табличка шириной w лицом в +Z: высота берётся из самой картинки. */
export function tag(b: Builder, k: Tag, w: number, x: number, y: number, z: number, r: R3 = [0, 0, 0]): void { const d = sizes[k]; b.pic(w, (w * d.h) / d.w, tagArt(k), x, y, z, { r }); }
export function lit(b: Builder, k: Lit, w: number, x: number, y: number, z: number, r: R3 = [0, 0, 0]): void { const d = sizes[k]; b.pic(w, (w * d.h) / d.w, litArt(k), x, y, z, { r }); }
/** Одна цифра счётчика из полосы digits: 0..9, 10 — рубль. */
export function digit(b: Builder, n: number, w: number, h: number, x: number, y: number, z: number): void { const q = litArt('digits'), s = (q.u1 - q.u0) / 11; b.pic(w, h, { ...q, u0: q.u0 + s * n, u1: q.u0 + s * (n + 1) }, x, y, z); }
