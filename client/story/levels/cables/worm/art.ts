/** Лист картинок червя: клавиатуры, платы, наклейки, глаза-мониторы и бегущий код 1987 года. */
import * as THREE from 'three';
import { canvasTexture } from '../../../../gfx/kit';
import { FAT, HAND, MONO, SANS, block, dot, fill, line, rr, text, type G } from '../../../../world/props/paint';

const INK = '#10143a', W = 2048, H = 1024;
/** Место в листе: слева, сверху, ширина, высота. */
const CELLS = {
  keys: [0, 0, 512, 170], keysB: [0, 174, 512, 170], pc: [516, 0, 256, 256], pcb: [776, 0, 256, 256], vent: [516, 260, 256, 128], hazard: [776, 260, 256, 64],
  lid: [0, 348, 256, 256], socket: [260, 392, 256, 256], floppyA: [520, 392, 128, 128], floppyB: [652, 392, 128, 128], floppyC: [784, 392, 128, 128], floppyD: [916, 392, 128, 128],
  s1987: [520, 524, 256, 80], sTouch: [780, 524, 256, 80], sTemp: [520, 608, 256, 80], sTodo: [780, 608, 256, 80], sVasya: [520, 692, 256, 80], sRoot: [780, 692, 256, 80],
  codeA: [1040, 0, 256, 1024], codeB: [1300, 0, 256, 1024],
  open: [1560, 0, 240, 180], mad: [1804, 0, 240, 180], blink: [1560, 184, 240, 180], hurt: [1804, 184, 240, 180], ice: [1560, 368, 240, 180], dead: [1804, 368, 240, 180], bsod: [1560, 552, 240, 180], laugh: [1804, 552, 240, 180], hot: [1560, 736, 240, 180], bye: [1804, 736, 240, 180],
} as const satisfies Record<string, readonly [number, number, number, number]>;
export type WormCell = keyof typeof CELLS;
/** Пустое место листа: у деталей без картинки. */
export const BLANK = [400 / W, 1 - 900 / H] as const;

const sticker = (bg: string, ink: string, lines: string[], font = FAT) => (g: G, w: number, h: number) => { fill(g, bg, 0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10); block(g, lines, 14, 8, w - 28, h - 16, { color: ink, font }); };
const keys = (seed: number) => (g: G, w: number, h: number) => { fill(g, '#a8925c', 0, 0, w, h); const s = 'ЙЦУКЕНГШЩЗХФЫВАПРОЛДЖЭЯЧСМИТЬБЮ0123456789'; for (let y = 0; y < 4; y++) for (let x = 0; x < 12; x++) { const px = 6 + x * 42, py = 6 + y * 41, odd = (x * 7 + y * 5 + seed) % 13; rr(g, px, py + 3, 37, 35, 6, '#7a6636'); rr(g, px, py, 37, 33, 6, odd === 0 ? '#e0283c' : odd === 5 ? '#b9a67a' : '#f4e6c0'); if (odd !== 9) text(g, s[(x * 5 + y * 11 + seed) % s.length]!, px + 18, py + 17, { size: 19, color: '#4a3c1c', font: SANS, weight: 800 }); else fill(g, '#2a2210', px, py, 37, 36); } };
const floppy = (c: string, lines: string[]) => (g: G, w: number, h: number) => { fill(g, c, 0, 0, w, h); rr(g, 34, 0, 60, 38, 4, '#c9d2ee', INK, 3); fill(g, INK, 68, 5, 14, 28); rr(g, 14, 52, 100, 72, 5, '#fff7dc', INK, 3); block(g, lines, 20, 56, 88, 64, { color: INK, font: HAND, weight: 700 }); };
const PASCAL = ['program Zarplata;', 'uses Crt, Sovest;', 'var rub: integer;', 'begin', '  rub := 0;', '  { не трогать! }', '  while true do', '    Obeshat(rub);', '  if god = 2000', '    then Halt;', '  goto 1987;', 'end.', '', '{ (c) Вася }', '{ Вася уволен }', 'procedure Bol;'];
const COBOL = ['IDENTIFICATION', 'DIVISION.', 'PROGRAM-ID. CHERV.', 'WORKING-STORAGE.', '77 PREMIA PIC 9.', 'PROCEDURE', 'DIVISION.', 'MOVE 0 TO PREMIA.', 'PERFORM UVOLIT', 'UNTIL LUDI = 0.', 'DISPLAY "ПОТОМ".', 'GO TO NACHALO.', '* TODO ПЕРЕПИСАТЬ', '* 1991: ПОТОМ', '* 2004: ПОТОМ', 'STOP RUN.'];
const code = (list: string[], ink: string, bg: string) => (g: G, w: number, h: number) => { fill(g, bg, 0, 0, w, h); g.font = `700 25px ${MONO}`; g.textAlign = 'left'; g.textBaseline = 'middle'; for (let i = 0; i < 32; i++) { const s = list[i % 16]!; g.fillStyle = i % 16 > 11 ? '#ffffff' : ink; const q = g.measureText(s).width; g.save(); g.translate(10, 16 + i * 32); if (q > w - 20) g.scale((w - 20) / q, 1); g.fillText(s, 0, 0); g.restore(); } };
/** Глаз на кинескопе: янтарный зрачок в зелёном люминофоре. */
const eye = (look: 'open' | 'mad' | 'blink' | 'hurt' | 'ice' | 'dead' | 'laugh' | 'hot' | 'bye') => (g: G, w: number, h: number) => {
  const bg = look === 'ice' ? '#0a2a4a' : look === 'hot' ? '#3a0604' : '#052410', c = look === 'ice' ? '#bff2ff' : look === 'hot' ? '#ff7a2a' : look === 'mad' ? '#ffb02a' : '#8dff6a', x = w / 2, y = h / 2 + 6;
  fill(g, bg, 0, 0, w, h); g.lineCap = g.lineJoin = 'round';
  if (look === 'open' || look === 'mad' || look === 'hot') { g.beginPath(); g.ellipse(x, y, 88, 62, 0, 0, 7); g.fillStyle = c; g.fill(); dot(g, x, y, 40, bg); g.beginPath(); g.ellipse(x, y, 13, 36, 0, 0, 7); g.fillStyle = look === 'open' ? '#ffb02a' : '#ff3a2a'; g.fill(); dot(g, x + 18, y - 18, 9, '#fff'); if (look !== 'open') line(g, [[x - 104, y - 88], [x + 104, y - 34], [x + 104, y - 100]], bg, 2, true, bg); }
  else if (look === 'blink') line(g, [[x - 84, y], [x, y + 16], [x + 84, y]], c, 16);
  else if (look === 'hurt') { line(g, [[x - 70, y - 50], [x + 44, y], [x - 70, y + 50]], c, 20); }
  else if (look === 'ice') { for (let i = 0; i < 3; i++) { const a = i * 1.047, q = 68; line(g, [[x - Math.cos(a) * q, y - Math.sin(a) * q], [x + Math.cos(a) * q, y + Math.sin(a) * q]], c, 12); } dot(g, x, y, 15, '#fff'); }
  else if (look === 'dead') { for (const s of [-1, 1]) line(g, [[x - 54, y - 54 * s], [x + 54, y + 54 * s]], '#ff5a4a', 22); }
  else if (look === 'laugh') line(g, [[x - 74, y + 34], [x, y - 40], [x + 74, y + 34]], c, 20);
  else { block(g, ['ПОКА.', 'БЫЛ РАД', 'РАБОТАТЬ'], 16, 14, w - 32, h - 28, { color: c, font: MONO }); }
  g.fillStyle = 'rgba(0,0,0,.24)'; for (let i = 0; i < h; i += 5) g.fillRect(0, i, w, 2);
};
const ART: Record<WormCell, (g: G, w: number, h: number) => void> = {
  keys: keys(3), keysB: keys(8), hazard: (g, w, h) => { fill(g, '#ffc928', 0, 0, w, h); g.fillStyle = INK; for (let x = -h; x < w + h; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, h); g.lineTo(x + 32 + h, 0); g.lineTo(x + h, 0); g.fill(); } },
  pc(g, w, h) {
    fill(g, '#e6d5a8', 0, 0, w, h); for (let i = 0; i < 9; i++) fill(g, '#b39b62', 14, 20 + i * 13, 74, 6);
    for (const y of [18, 74]) { rr(g, 104, y, 136, 46, 6, '#f6ebcb', '#8f7a4c', 4); fill(g, INK, 114, y + 18, 116, 9); fill(g, '#8f7a4c', 196, y + 32, 30, 8); }
    rr(g, 104, 134, 136, 34, 6, '#cdb984', '#8f7a4c', 4); dot(g, 124, 151, 7, '#6dff4a'); dot(g, 146, 151, 7, '#ffb02a'); text(g, 'ТУРБО', 196, 151, { size: 20, color: '#6b2f1c' });
    rr(g, 16, 156, 70, 70, 12, '#e0283c', '#7a1020', 6); text(g, 'ВКЛ', 51, 192, { size: 24, color: '#fff' }); fill(g, 'rgba(110,70,20,.18)', 0, 190, w, 66); text(g, 'КОРВЕТ-86', 168, 208, { size: 26, color: '#6b2f1c', max: 136 }); fill(g, 'rgba(255,255,255,.35)', 0, 0, w, 5); fill(g, 'rgba(90,60,20,.4)', 0, h - 6, w, 6);
  },
  pcb(g, w, h) {
    fill(g, '#157a48', 0, 0, w, h); g.strokeStyle = '#3fd07a'; g.lineWidth = 4; for (let i = 0; i < 15; i++) { const y = 10 + i * 17; g.beginPath(); g.moveTo(0, y); g.lineTo(50 + (i * 37) % 90, y); g.lineTo(80 + (i * 37) % 90, y + (i % 2 ? 26 : -20)); g.lineTo(w, y + (i % 2 ? 26 : -20)); g.stroke(); }
    for (const [x, y, a, b] of [[26, 30, 84, 58], [150, 22, 70, 70], [40, 130, 60, 92], [140, 140, 92, 48]] as const) { for (let i = 0; i < 7; i++) { fill(g, '#ffd76a', x + 5 + (i * (a - 10)) / 7, y - 7, 6, b + 14); } rr(g, x, y, a, b, 5, '#161a30'); fill(g, '#5a6390', x + 8, y + 9, a * 0.6, 5); fill(g, '#5a6390', x + 8, y + 20, a * 0.4, 5); }
    for (let i = 0; i < 9; i++) dot(g, 150 + (i % 3) * 32, 208 + Math.floor(i / 3) * 16, 6, '#ffd76a');
  },
  vent(g, w, h) { fill(g, '#b7a068', 0, 0, w, h); for (let y = 8; y < h; y += 20) { fill(g, '#2a2210', 10, y, w - 20, 11); fill(g, '#f6e8bd', 10, y + 11, w - 20, 3); } },
  lid(g, w, h) { fill(g, '#ffc928', 0, 0, w, h); g.strokeStyle = INK; g.lineWidth = 12; g.strokeRect(10, 10, w - 20, h - 20); text(g, 'РАЗЪЁМ', w / 2, 62, { size: 46, color: INK, max: 200 }); line(g, [[w / 2, 92], [w / 2 - 34, 158], [w / 2 + 34, 158]], INK, 8, true, '#ff3a48'); text(g, '!', w / 2, 138, { size: 40, color: '#fff' }); block(g, ['НЕ ОТКРЫВАТЬ', 'НА МОРОЗЕ'], 22, 178, w - 44, 56, { color: INK }); },
  socket(g, w, h) { fill(g, '#ffb52e', 0, 0, w, h); rr(g, 12, 12, w - 24, h - 24, 40, '#3a1c04', '#fff2b0', 10); for (let y = 0; y < 5; y++) for (let x = 0; x < 6 - (y % 2); x++) { const px = 52 + x * 30 + (y % 2) * 15, py = 60 + y * 34; dot(g, px, py, 12, '#ffdf6a'); dot(g, px, py, 5, '#5a2c04'); } },
  floppyA: floppy('#1a1f4a', ['ЗАРПЛАТА', 'не читается']), floppyB: floppy('#c3202e', ['БЭКАП', '1998']), floppyC: floppy('#0f7a8a', ['DOOM', '(рабочее)']), floppyD: floppy('#e08a1a', ['СОВЕСТЬ', 'disk 1/40']),
  s1987: sticker('#fff3cf', '#6b2f1c', ['СДЕЛАНО В 1987']), sTouch: sticker('#ffe45c', INK, ['РАБОТАЕТ —', 'НЕ ТРОГАЙ'], HAND), sTemp: sticker('#e0283c', '#ffffff', ['ВРЕМЕННОЕ РЕШЕНИЕ', '1991']), sTodo: sticker('#9dffb0', INK, ['TODO:', 'переписать всё'], HAND), sVasya: sticker('#ffffff', '#1c4fd0', ['ТУТ БЫЛ ВАСЯ']), sRoot: sticker('#1b2150', '#22e2f5', ['ДОКУМЕНТАЦИЯ:', 'спроси Васю']),
  codeA: code(PASCAL, '#6dff5a', '#032008'), codeB: code(COBOL, '#ffb83a', '#241202'),
  open: eye('open'), mad: eye('mad'), blink: eye('blink'), hurt: eye('hurt'), ice: eye('ice'), dead: eye('dead'), laugh: eye('laugh'), hot: eye('hot'), bye: eye('bye'),
  bsod(g, w, h) { fill(g, '#1747d8', 0, 0, w, h); text(g, ':(', 46, 48, { size: 56, color: '#fff', font: SANS, weight: 400 }); block(g, ['Легаси столкнулось', 'с проблемой: 2026', 'год. Ой.'], 14, 84, w - 28, 86, { color: '#fff', font: SANS, weight: 600, align: 'left' }); },
};
let sheet: THREE.CanvasTexture | undefined;
export function wormAtlas(): THREE.CanvasTexture {
  if (sheet) return sheet;
  sheet = canvasTexture(W, H, (g) => { for (const [name, draw] of Object.entries(ART)) { const [x, y, w, h] = CELLS[name as WormCell]; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g, w, h); g.restore(); } });
  sheet.anisotropy = 8;
  return sheet;
}
/** Прямоугольник картинки: левый нижний угол и размер в долях листа. */
export function wormRect(name: WormCell, out = new THREE.Vector4()): THREE.Vector4 { const [x, y, w, h] = CELLS[name]; return out.set((x + 1.5) / W, 1 - (y + h - 1.5) / H, (w - 3) / W, (h - 3) / H); }
export const wormRatio = (name: WormCell): number => CELLS[name][3] / CELLS[name][2];
