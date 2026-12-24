/** Игровые автоматы: 16 кадров пиксельной игры в одной текстуре и отдельный лист с вывеской и боковинами. */
import * as THREE from 'three';
import { pick, type Region } from './build';
import { SANS, bug, fill, flame, icon, onTick, paperMat, picture, rays, robot, screenMat, skull, text, type G } from './paint';

const C = 128;
/** Спрайт из строк: точка — пусто, буква — цвет из набора. */
function sprite(g: G, rows: string[], x: number, y: number, px: number, colors: Record<string, string>, flip = false) {
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = colors[r[flip ? r.length - 1 - i : i]!]; if (c) fill(g, c, Math.round(x) + i * px, Math.round(y) + j * px, px, px); } });
}
const pixText = (g: G, s: string, x: number, y: number, size: number, c: string, max = 120) => text(g, s, x, y, { size, font: SANS, weight: 900, color: c, max });

const BUG_A = ['..b..b..', '...bb...', '.bbbbbb.', 'bbwbbwbb', 'bbbbbbbb', '.b.bb.b.', 'b.b..b.b'], BUG_B = ['.b....b.', '..bbbb..', '.bbbbbb.', 'bbwbbwbb', 'bbbbbbbb', 'b.b..b.b', '.b.bb.b.'];
const SHIP = ['...cc...', '...cc...', '..cwwc..', 'cccccccc', 'cc.cc.cc'];
const MAN = ['..hhhh..', '..ssss..', '..s.s...', '.mmmmmm.', 'mmmmmmmm', 's.mmmm.s', '..llll..', '..l..l..', '.kk..kk.'];
const KICK = ['..hhhh..', '..ssss..', '..s.s...', '.mmmmmmm', 'mmmmmmss', 's.mmmm..', '..lllll.', '..l..lll', '.kk....k'];
const GHOST = ['..gggg..', '.gggggg.', 'gwwggwwg', 'gwkggwkg', 'gggggggg', 'gggggggg', 'g.gg.gg.'];

/** f — кадр 0..15, все движения зациклены на 16 кадрах. */
const GAMES: ((g: G, f: number) => void)[] = [
  // Баг-инвейдеры
  (g, f) => {
    fill(g, '#0a0818', 0, 0, C, C); for (let i = 0; i < 22; i++) fill(g, i % 3 ? '#4b4580' : '#fff', (i * 37) % C, (i * 53 + f * 8) % C, 2, 2);
    const sway = [0, 2, 4, 6, 8, 6, 4, 2, 0, -2, -4, -6, -8, -6, -4, -2][f]!;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { if (r === 2 && c === 2 && f > 8) { if (f < 12) { fill(g, '#ffd23f', 58 + sway, 62, 12, 3); fill(g, '#ff6b35', 62 + sway, 56, 4, 15); } continue; } sprite(g, f % 4 < 2 ? BUG_A : BUG_B, 13 + c * 22 + sway, 18 + r * 20, 2, { b: ['#ff4fa3', '#7cff5b', '#22d3ee'][r]!, w: '#fff' }); }
    if (f <= 8) fill(g, '#fff', 63, 104 - f * 5, 3, 9); sprite(g, SHIP, 56 + sway * -0.5, 110, 2, { c: '#ffd23f', w: '#fff' }); pixText(g, `БАГОВ: ${418 + f}`, 64, 9, 13, '#fff');
  },
  // Код-комбат
  (g, f) => {
    fill(g, '#3a1a5e', 0, 0, C, C); fill(g, '#ff6b35', 0, 44, C, 26); fill(g, '#ffd23f', 50, 30, 28, 28); fill(g, '#20123a', 0, 96, C, 32); for (let i = 0; i < 8; i++) fill(g, '#5a2f8a', i * 18 - 4, 96, 9, 4);
    const hit = f >= 6 && f < 10, a = [0, 1, 2, 4, 8, 12, 16, 16, 14, 10, 6, 4, 2, 1, 0, 0][f]!, back = hit ? 8 : f >= 10 && f < 14 ? 4 : 0;
    sprite(g, hit ? KICK : MAN, 14 + a, 58 + (f % 4 < 2 ? 0 : 1), 5, { h: '#241a33', s: '#f0c8a4', m: '#ff4fa3', l: '#3d7bff', k: '#fff' }); sprite(g, MAN, 76 + back, 58 + (f % 4 < 2 ? 1 : 0), 5, { h: '#8d8d8d', s: '#e8b08a', m: hit ? '#fff' : '#3f6b46', l: '#3a3d4d', k: '#fff' }, true);
    fill(g, '#fff', 4, 6, 54, 9); fill(g, '#7cff5b', 6, 8, 50, 5); fill(g, '#fff', 70, 6, 54, 9); fill(g, '#ff3b47', 72, 8, hit || f >= 10 ? 18 : 32, 5); if (hit) pixText(g, 'ХУЯК!', 82, 44, 26, '#fff', 84); else if (f >= 11) pixText(g, 'ДОБЕЙ ЕГО', 64, 30, 18, '#ff3b47');
  },
  // Пожиратель токенов
  (g, f) => {
    fill(g, '#07060f', 0, 0, C, C); g.strokeStyle = '#3d7bff'; g.lineWidth = 3; g.strokeRect(3, 20, 122, 104); for (const [x, y, w] of [[16, 34, 40], [72, 34, 40], [16, 98, 40], [72, 98, 40]] as const) g.strokeRect(x, y, w, 12);
    const x = f * 8; for (let i = 0; i < 16; i++) if (i * 8 > x + 4) fill(g, '#ffd23f', i * 8 + 2, 70, 4, 4); const m = [0.1, 0.5, 0.9, 0.5][f % 4]!;
    g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(x, 72); g.arc(x, 72, 12, m * 0.8, Math.PI * 2 - m * 0.8); g.fill(); sprite(g, GHOST, ((f * 8 - 38 + 160) % 160) - 14, 64, 2, { g: '#ff3b47', w: '#fff', k: '#1b1a2b' }); sprite(g, GHOST, ((f * 8 - 62 + 160) % 160) - 14, 64, 2, { g: '#22d3ee', w: '#fff', k: '#1b1a2b' }); pixText(g, `ТОКЕНЫ: −${f * 100}`, 64, 10, 13, '#fff');
  },
];

const THEMES = [
  { a: '#22d3ee', b: '#2a2745', c: '#7cff5b', title: 'БАГ-ИНВЕЙДЕРЫ', side: ['УБЕЙ', 'ИХ ВСЕХ'], art: bug },
  { a: '#ff4fa3', b: '#7b3ff2', c: '#ffd23f', title: 'КОД-КОМБАТ', side: ['РЕВЬЮ', 'НОГАМИ'], art: skull },
  { a: '#ffd23f', b: '#ff3b47', c: '#22d3ee', title: 'ЖРУ ТОКЕНЫ', side: ['ЕЩЁ', 'ДЕПОЗИТ'], art: robot('#fff3df', '#ff3b47', 'evil') },
] as const;
export const ARCADE_COUNT = GAMES.length;

export interface ArcadeArt { screen: Region; marquee: Region; side: Region; theme: (typeof THEMES)[number] }
const ready = new Map<number, ArcadeArt>();
export function arcadeArt(variant: number): ArcadeArt {
  const i = pick(variant, GAMES.length);
  let art = ready.get(i);
  if (art) return art;
  const theme = THEMES[i]!;
  const film = picture(`game${i}`, 512, 512, (g) => { for (let f = 0; f < 16; f++) { g.save(); g.translate((f % 4) * C, Math.floor(f / 4) * C); g.beginPath(); g.rect(0, 0, C, C); g.clip(); GAMES[i]!(g, f); g.restore(); } });
  film.magFilter = THREE.NearestFilter;
  onTick((t) => { const f = Math.floor(t * 8 + i * 5) % 16; film.offset.set((f % 4) / 4, -Math.floor(f / 4) / 4); });
  const sheet = picture(`cab${i}`, 512, 512, (g) => {
    g.save(); g.beginPath(); g.rect(0, 0, 512, 120); g.clip(); rays(g, 256, 60, 18, theme.b, theme.a, 512, 120); text(g, theme.title, 256, 64, { size: 76, max: 484, stroke: '#1b1a2b', strokeW: 16 }); g.restore();
    g.save(); g.translate(0, 124); g.beginPath(); g.rect(0, 0, 250, 388); g.clip(); fill(g, theme.b, 0, 0, 250, 388); g.fillStyle = theme.a; g.beginPath(); g.moveTo(0, 260); g.lineTo(250, 120); g.lineTo(250, 210); g.lineTo(0, 350); g.fill(); g.fillStyle = theme.c; g.beginPath(); g.moveTo(0, 352); g.lineTo(250, 214); g.lineTo(250, 236); g.lineTo(0, 374); g.fill();
    icon(g, 125, 112, 84, theme.art); if (i === 1) icon(g, 52, 196, 40, flame()); text(g, theme.side[0], 125, 232, { size: 60, max: 226, stroke: '#1b1a2b', strokeW: 12 }); text(g, theme.side[1], 125, 292, { size: 52, max: 226, stroke: '#1b1a2b', strokeW: 12 }); g.restore();
  });
  const lit = screenMat(sheet, 1.1), paper = paperMat(sheet, 0.4);
  art = { theme, screen: { mat: screenMat(film, 1.2), u0: 0.002, u1: 0.248, v0: 0.752, v1: 0.998 }, marquee: { mat: lit, u0: 0.002, u1: 0.998, v0: 1 - 119 / 512, v1: 0.998 }, side: { mat: paper, u0: 0.002, u1: 249 / 512, v0: 0.002, v1: 1 - 125 / 512 } };
  ready.set(i, art);
  return art;
}
