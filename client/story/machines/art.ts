/** Надписи, наклейки и клавиши механизмов: один холст, картинки ложатся на него по мере надобности. */
import * as THREE from 'three';
import type { Builder, Region } from '../../world/props/build';
import { block, dot, fill, line, rr, text, FAT, HAND, MONO, SANS, type G } from '../../world/props/paint';

const SIZE = 2048, GAP = 6;
interface Spot { u0: number; v0: number; u1: number; v1: number }
/** Холст одного уровня. Материалы на нём и рисуют груз в руках, и подсказывают Parts, что цвет берут с холста: 1 — краска, 2 — светится. */
export interface Book { canvas: HTMLCanvasElement; texture: THREE.CanvasTexture; flat: THREE.MeshStandardMaterial; lit: THREE.MeshStandardMaterial; spots: Map<string, Spot>; shelves: { y: number; h: number; x: number }[]; dispose(): void }
let book: Book | null = null;
/** Новый холст: зовут механизмы очередного уровня, чтобы надписи прошлых не копились. */
export function openBook(): Book {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = SIZE;
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
  const flat = new THREE.MeshStandardMaterial({ name: 'machine:art', map: texture, roughness: 0.55 }), lit = new THREE.MeshStandardMaterial({ name: 'machine:art-glow', map: texture, emissiveMap: texture, emissive: '#ffffff', roughness: 0.55 });
  flat.userData.art = 1; lit.userData.art = 2;
  return (book = { canvas, texture, flat, lit, spots: new Map(), shelves: [], dispose() { texture.dispose(); flat.dispose(); lit.dispose(); } });
}
export const currentBook = (): Book => book ?? openBook();
export const artTexture = (): THREE.CanvasTexture => currentBook().texture;

/** Место картинки на холсте; рисуется один раз на уровень. */
export function picture(name: string, w: number, h: number, draw: (g: G, w: number, h: number) => void): Spot {
  const b = currentBook();
  let s = b.spots.get(name);
  if (s) return s;
  const g = b.canvas.getContext('2d');
  if (!g) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал 2D-холст для надписей на механизмах');
  // Полка подходящей высоты, а не просто последняя: иначе низкие таблички съедали бы место под высокими картинками.
  let row = b.shelves.find((r) => r.h >= h && r.h <= h * 1.35 + 8 && r.x + w + GAP <= SIZE);
  if (!row) { const last = b.shelves.at(-1); row = { y: last ? last.y + last.h + GAP : GAP, h, x: GAP }; if (row.y + h + GAP > SIZE) throw new Error(`MACHINE_ART_FULL: надпись «${name}» не поместилась на общий холст механизмов`); b.shelves.push(row); }
  const { x, y } = row; row.x += w + GAP;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, w, h); g.restore();
  s = { u0: x / SIZE, v0: 1 - (y + h) / SIZE, u1: (x + w) / SIZE, v1: 1 - y / SIZE };
  b.spots.set(name, s); b.texture.needsUpdate = true;
  return s;
}
const region = (s: Spot, lit: boolean): Region => ({ mat: lit ? currentBook().lit : currentBook().flat, u0: s.u0, v0: s.v0, u1: s.u1, v1: s.v1 });
/** Картинка для Builder.pic: lit — светится как экран. */
export const art = (name: string, w: number, h: number, draw: (g: G, w: number, h: number) => void, lit = false): Region => region(picture(name, w, h, draw), lit);

const INK = '#1b1a2b';
/** Табличка: фон, рамка, строки. */
export const plate = (lines: readonly string[], bg: string, ink: string, o: { w?: number; h?: number; edge?: string; font?: string; lit?: boolean } = {}): Region => {
  const w = o.w ?? 256, h = o.h ?? 96;
  return art(`plate|${bg}|${ink}|${o.edge ?? ''}|${w}x${h}|${lines.join('/')}`, w, h, (g) => {
    fill(g, bg, 0, 0, w, h);
    if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = 7; g.strokeRect(7, 7, w - 14, h - 14); }
    block(g, [...lines], 18, 12, w - 36, h - 24, { color: ink, font: o.font ?? FAT });
  }, o.lit ?? false);
};
/** Косая жёлто-чёрная лента. */
export const stripes = (a = '#ffc928', b = INK): Region => art(`stripes|${a}|${b}`, 512, 64, (g, w, h) => {
  fill(g, a, 0, 0, w, h); g.fillStyle = b;
  for (let i = -1; i < 9; i++) { g.beginPath(); g.moveTo(i * 64, h); g.lineTo(i * 64 + 32, h); g.lineTo(i * 64 + 32 + h, 0); g.lineTo(i * 64 + h, 0); g.fill(); }
});
/** Лента w×h лицом в +Z, повёрнутая на r: полосы не растягиваются, сколько бы метров ни было. */
export function tape(b: Builder, w: number, h: number, x: number, y: number, z: number, r: readonly [number, number, number], colors?: readonly [string, string]): void {
  const s = stripes(...(colors ?? [])), unit = h * 8, n = Math.max(1, Math.round(w / unit));
  b.in(x, y, z, r, () => { for (let i = 0; i < n; i++) b.pic(w / n, h, s, -w / 2 + ((i + 0.5) * w) / n, 0, 0); });
}
/** Жёлтый треугольник со значком. */
export const danger = (what: 'bolt' | 'fire' | 'press' | 'saw' | 'hot' | 'bang'): Region => art(`danger|${what}`, 128, 128, (g, w, h) => {
  fill(g, '#2b3056', 0, 0, w, h); rr(g, 4, 4, w - 8, h - 8, 14, '#f1f4ff');
  line(g, [[64, 16], [116, 108], [12, 108]], INK, 10, true, '#ffc928');
  g.fillStyle = INK; g.strokeStyle = INK;
  if (what === 'bolt') { line(g, [[70, 34], [50, 72], [64, 72], [56, 100], [82, 62], [67, 62]], INK, 2, true, INK); }
  else if (what === 'fire' || what === 'hot') { g.beginPath(); g.moveTo(64, 98); g.bezierCurveTo(30, 94, 44, 66, 54, 62); g.bezierCurveTo(54, 74, 62, 70, 64, 40); g.bezierCurveTo(74, 60, 98, 70, 84, 88); g.bezierCurveTo(80, 98, 70, 98, 64, 98); g.fill(); }
  else if (what === 'press') { fill(g, INK, 40, 44, 48, 16); fill(g, INK, 59, 32, 10, 14); fill(g, INK, 40, 90, 48, 9); line(g, [[64, 64], [64, 82]], INK, 7); line(g, [[56, 75], [64, 84], [72, 75]], INK, 7); }
  else if (what === 'saw') { g.beginPath(); for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, r = i % 2 ? 17 : 27; g.lineTo(64 + Math.cos(a) * r, 74 + Math.sin(a) * r); } g.fill(); dot(g, 64, 74, 6, '#ffc928'); }
  else { fill(g, INK, 57, 46, 14, 34); dot(g, 64, 93, 8, INK); }
});
/** Жирная стрелка вверх с тёмным контуром: читается и на белой стене, и в темноте. Фон прозрачный, цвет даёт лист. */
export const arrow = (): Region => art('arrow', 128, 128, (g) => { const p = [[64, 16], [110, 66], [84, 66], [84, 112], [44, 112], [44, 66], [18, 66]] as const; line(g, p, '#07091c', 24, true, '#07091c'); line(g, p, '#ffffff', 5, true, '#ffffff'); });
/** Клавиша сверху: крупная подпись, как на настоящей. */
export const keycap = (label: string, face: string, ink: string): Region => art(`key|${label}|${face}|${ink}`, 384, 384, (g, w, h) => {
  fill(g, face, 0, 0, w, h);
  const l = g.createLinearGradient(0, 0, w, h); l.addColorStop(0, 'rgba(255,255,255,.35)'); l.addColorStop(0.5, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(0,0,0,.12)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 8; g.beginPath(); g.roundRect(22, 22, w - 44, h - 44, 34); g.stroke();
  text(g, label, w / 2, h / 2 + 8, { size: label.length > 1 ? 150 : 250, max: w - 90, color: ink });
});
/** Оттиск печати на полу: рисуется белым, цвет даёт лист. */
export const print = (word: string): Spot => picture(`print|${word}`, 512, 256, (g, w, h) => {
  g.strokeStyle = '#fff'; g.lineWidth = 16; g.beginPath(); g.roundRect(18, 18, w - 36, h - 36, 26); g.stroke();
  g.lineWidth = 5; g.beginPath(); g.roundRect(38, 38, w - 76, h - 76, 14); g.stroke();
  text(g, word, w / 2, h / 2 + 6, { size: 150, max: w - 110, color: '#fff' });
  // Краска легла неровно: иначе похоже на наклейку, а не на оттиск.
  g.globalCompositeOperation = 'destination-out'; let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { g.globalAlpha = 0.5 + rnd() * 0.5; g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * 4, 0, 7); g.fill(); }
});
export { FAT, HAND, MONO, SANS, INK, block, dot, fill, line, rr, text, type G };
