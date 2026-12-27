/** Рисунки крошки (атлас частиц) и щербин от пуль (атлас следов). Белые: цвет даёт покрытие, в которое попали. */
import { TAU, blobPath, radial, seeded, type G, type Sprite } from './draw';

const DARK = 'rgba(24,18,34,.55)';
/** Кусочек: заливка со светом сверху слева, тёмная кромка. */
function bit(g: G, path: () => void, hi = '#ffffff', lo = '#b4aebe', line = 3): void {
  path(); g.lineJoin = 'round'; g.lineWidth = line * 2; g.strokeStyle = DARK; g.stroke();
  const l = g.createLinearGradient(8, 4, 54, 60); l.addColorStop(0, hi); l.addColorStop(0.55, '#e6e2ea'); l.addColorStop(1, lo); path(); g.fillStyle = l; g.fill();
}
const poly = (g: G, pts: readonly (readonly [number, number])[]) => () => { g.beginPath(); for (const [x, y] of pts) g.lineTo(x, y); g.closePath(); };
const small = (draw: (g: G) => void): Sprite => [64, 64, draw];
const grit = (g: G, n: number, seed: number) => { const r = seeded(seed); g.fillStyle = 'rgba(40,30,50,.35)'; for (let i = 0; i < n; i++) g.fillRect(16 + r() * 30, 16 + r() * 30, 2 + r() * 3, 2 + r() * 3); };

export const CHIP_SPRITES = {
  cTile0: small((g) => { bit(g, poly(g, [[10, 10], [54, 10], [54, 38], [40, 54], [10, 54]])); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(13, 13, 36, 5); }),
  cTile1: small((g) => { bit(g, poly(g, [[10, 16], [50, 8], [56, 34], [20, 54]])); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.moveTo(15, 19); g.lineTo(46, 12); g.lineTo(47, 17); g.lineTo(16, 25); g.fill(); }),
  cFlake0: small((g) => { bit(g, poly(g, [[6, 30], [20, 12], [42, 10], [58, 26], [48, 46], [26, 54], [12, 46]]), '#ffffff', '#cfc9d2', 2); }),
  cFlake1: small((g) => { bit(g, poly(g, [[8, 22], [34, 8], [56, 18], [52, 40], [30, 56], [14, 44]]), '#ffffff', '#c4bec8', 2); grit(g, 5, 4); }),
  cRock0: small((g) => { bit(g, poly(g, [[8, 34], [18, 12], [42, 8], [57, 28], [48, 52], [20, 56]]), '#ffffff', '#8c8696'); g.strokeStyle = 'rgba(60,50,70,.5)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(18, 12); g.lineTo(32, 30); g.lineTo(57, 28); g.moveTo(32, 30); g.lineTo(20, 56); g.stroke(); }),
  cRock1: small((g) => { bit(g, poly(g, [[12, 18], [40, 10], [55, 36], [36, 55], [10, 44]]), '#ffffff', '#847e90'); grit(g, 9, 8); }),
  cSplint0: [96, 24, (g: G) => { const p = poly(g, [[3, 13], [22, 5], [62, 3], [93, 11], [70, 17], [44, 15], [28, 21]]); p(); g.lineWidth = 4; g.strokeStyle = DARK; g.stroke(); const l = g.createLinearGradient(0, 2, 0, 22); l.addColorStop(0, '#ffffff'); l.addColorStop(1, '#b89c86'); p(); g.fillStyle = l; g.fill(); }],
  cSplint1: [96, 24, (g: G) => { const p = poly(g, [[2, 9], [40, 4], [90, 7], [94, 13], [52, 16], [30, 13], [12, 19]]); p(); g.lineWidth = 4; g.strokeStyle = DARK; g.stroke(); const l = g.createLinearGradient(0, 2, 0, 22); l.addColorStop(0, '#ffffff'); l.addColorStop(1, '#a88a72'); p(); g.fillStyle = l; g.fill(); }],
  cScale: small((g) => { bit(g, poly(g, [[8, 26], [26, 10], [50, 16], [56, 38], [34, 54], [14, 44]]), '#ffffff', '#cfcbd8', 2); }),
  cCurl: small((g) => { g.lineCap = 'round'; for (const [w, c] of [[13, DARK], [8, '#ffffff']] as const) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(30, 34, 17, -0.4, 4.1); g.quadraticCurveTo(46, 6, 56, 14); g.stroke(); } }),
  cIce0: small((g) => { const p = poly(g, [[14, 6], [40, 14], [56, 46], [30, 58], [8, 36]]); p(); const l = g.createLinearGradient(8, 4, 56, 60); l.addColorStop(0, '#ffffff'); l.addColorStop(0.5, 'rgba(255,255,255,.55)'); l.addColorStop(1, 'rgba(255,255,255,.9)'); g.fillStyle = l; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke(); g.beginPath(); g.moveTo(14, 6); g.lineTo(30, 32); g.lineTo(56, 46); g.moveTo(30, 32); g.lineTo(8, 36); g.lineWidth = 2; g.stroke(); }),
  cClod: small((g) => { const r = seeded(9); bit(g, () => blobPath(g, 32, 32, 25, 8, 0.4, seeded(15)), '#ffffff', '#7a6e76', 2); grit(g, 14, 3); void r; }),
  cPetal: small((g) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(32 + Math.cos(a) * 14, 32 + Math.sin(a) * 14, 12, 8, a, 0, TAU); g.fill(); } radial(g, 32, 32, 9, [[0, '#ffe680'], [0.8, '#ffd23f'], [1, 'rgba(255,210,63,0)']]); }),
  cTuft: small((g) => { const r = seeded(21); g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 12 + r() * 16; g.strokeStyle = i % 3 ? 'rgba(255,255,255,.95)' : 'rgba(170,160,180,.95)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(32, 32); g.quadraticCurveTo(32 + Math.cos(a + 0.6) * d * 0.7, 32 + Math.sin(a + 0.6) * d * 0.7, 32 + Math.cos(a) * d, 32 + Math.sin(a) * d); g.stroke(); } }),
  cChip: small((g) => { g.fillStyle = '#c9ced9'; for (let i = 0; i < 4; i++) for (const y of [8, 48]) g.fillRect(15 + i * 10, y, 5, 9); bit(g, poly(g, [[10, 15], [54, 15], [54, 49], [10, 49]]), '#ffffff', '#9a96a8', 2); g.fillStyle = 'rgba(30,26,44,.6)'; g.beginPath(); g.arc(18, 23, 3.4, 0, TAU); g.fill(); }),
  cLeaf: small((g) => { const p = () => { g.beginPath(); g.moveTo(6, 54); g.bezierCurveTo(2, 24, 30, 4, 58, 8); g.bezierCurveTo(60, 38, 36, 60, 6, 54); }; bit(g, p, '#ffffff', '#a8b4a4', 2); g.strokeStyle = 'rgba(30,60,30,.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(8, 53); g.quadraticCurveTo(26, 34, 54, 12); g.stroke(); }),
  cFeather: [80, 32, (g: G) => { g.beginPath(); g.moveTo(4, 18); g.bezierCurveTo(20, -2, 58, 0, 76, 14); g.bezierCurveTo(58, 32, 20, 34, 4, 18); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = 'rgba(120,110,130,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(2, 18); g.quadraticCurveTo(40, 14, 76, 14); g.stroke(); }],
  cBill: [80, 40, (g: G) => { g.fillStyle = '#bfe9bd'; g.fillRect(2, 2, 76, 36); g.strokeStyle = '#2f8f55'; g.lineWidth = 3; g.strokeRect(5, 5, 70, 30); g.fillStyle = '#2f8f55'; g.beginPath(); g.arc(40, 20, 9, 0, TAU); g.fill(); }],
  cSheet: [48, 64, (g: G) => { g.fillStyle = '#fbfaf4'; g.fillRect(3, 3, 42, 58); g.fillStyle = 'rgba(70,70,100,.55)'; for (let i = 0; i < 7; i++) g.fillRect(9, 12 + i * 7, 30 - (i * 7) % 12, 3); }],
} satisfies Record<string, Sprite>;

const sq = (n: number, draw: (g: G) => void): Sprite => [n, n, draw];
const notch = (g: G, seed: number, r: number, light: string, deep: string) => {
  blobPath(g, 48, 48, r, 9, 0.38, seeded(seed)); g.fillStyle = light; g.fill();
  g.save(); g.translate(2, 3); blobPath(g, 48, 48, r * 0.66, 8, 0.35, seeded(seed + 1)); g.fillStyle = deep; g.fill(); g.restore();
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(48, 49, r * 0.72, 0.4, 2.6); g.stroke();
};
const rays = (g: G, seed: number, n: number, r0: number, r1: number, color: string, w = 2) => { const r = seeded(seed); g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; for (let i = 0; i < n; i++) { let a = (i / n) * TAU + r() * 0.6, x = 48 + Math.cos(a) * r0, y = 48 + Math.sin(a) * r0; g.beginPath(); g.moveTo(x, y); for (let d = r0; d < r0 + (r1 - r0) * (0.5 + r() * 0.5); d += 8) { a += (r() - 0.5) * 0.8; x += Math.cos(a) * 8; y += Math.sin(a) * 8; g.lineTo(x, y); } g.stroke(); } };

/** Щербина от одной пули. Светлый скол красится материалом, дырка тёмная. */
export const POCK_SPRITES = {
  pTile: sq(96, (g) => { rays(g, 5, 7, 10, 46, 'rgba(40,34,50,.75)'); const p = poly(g, [[34, 26], [58, 24], [70, 42], [62, 66], [40, 70], [26, 52]]); p(); g.fillStyle = 'rgba(255,255,255,.95)'; g.fill(); poly(g, [[40, 34], [56, 34], [60, 50], [48, 62], [36, 50]])(); g.fillStyle = 'rgba(96,88,100,.95)'; g.fill(); }),
  pRock: sq(96, (g) => { rays(g, 12, 5, 14, 40, 'rgba(50,42,56,.5)'); notch(g, 3, 29, 'rgba(255,255,255,.92)', 'rgba(60,52,62,.92)'); }),
  pWood: sq(96, (g) => { g.lineCap = 'round'; const r = seeded(31); for (let i = 0; i < 14; i++) { const x = 34 + r() * 28, l = 10 + r() * 26; g.strokeStyle = i % 3 ? 'rgba(255,240,214,.95)' : 'rgba(70,38,20,.8)'; g.lineWidth = 2 + r() * 3; g.beginPath(); g.moveTo(x, 48 - l); g.lineTo(x + (r() - 0.5) * 5, 48 + l * (0.6 + r() * 0.5)); g.stroke(); } blobPath(g, 48, 48, 11, 7, 0.3, seeded(8)); g.fillStyle = 'rgba(40,22,14,.95)'; g.fill(); }),
  pMetal: sq(96, (g) => { radial(g, 48, 48, 34, [[0, 'rgba(10,10,20,.75)'], [0.42, 'rgba(20,20,36,.5)'], [0.6, 'rgba(255,255,255,.55)'], [0.78, 'rgba(255,255,255,.28)'], [1, 'rgba(255,255,255,0)']]); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3; g.beginPath(); g.arc(48, 48, 16, 0.3, 2.9); g.stroke(); rays(g, 17, 6, 18, 40, 'rgba(235,240,250,.75)', 2.5); g.fillStyle = 'rgba(8,8,14,.95)'; g.beginPath(); g.arc(47, 47, 9, 0, TAU); g.fill(); }),
  pSoft: sq(96, (g) => { rays(g, 23, 16, 9, 30, 'rgba(255,255,255,.7)', 2); blobPath(g, 48, 48, 15, 9, 0.5, seeded(6)); g.fillStyle = 'rgba(30,20,30,.9)'; g.fill(); }),
  pIce: sq(96, (g) => { rays(g, 41, 10, 6, 47, 'rgba(255,255,255,.95)', 2.2); radial(g, 48, 48, 22, [[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(235,248,255,.7)'], [1, 'rgba(235,248,255,0)']]); }),
  pPixel: sq(96, (g) => { const r = seeded(19); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const d = Math.hypot(x - 3.5, y - 3.5) / 4; if (r() < d * 1.2 - 0.15) continue; g.fillStyle = r() > 0.75 ? 'rgba(255,255,255,.95)' : 'rgba(12,12,18,.95)'; g.fillRect(x * 12, y * 12, 12, 12); } }),
} satisfies Record<string, Sprite>;
