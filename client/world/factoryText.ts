/** Крупные надписи краской по профлисту и трафареты на полу. Место задано точкой и стороной, а стену или пол находит луч. */
import * as THREE from 'three';
import type { World } from '../../shared/sim/world';
import { canvasTexture } from '../gfx/kit';
import { Quads } from './factoryBuild';
import { rng, type G } from './skins/paint';

const FONT = '"Arial Black", Impact, "Arial Narrow", sans-serif', INK = '#1b1a2b';
/** Истирает краску: дыры рваные и мелкие, буквы остаются читаемыми. */
function wear(g: G, w: number, h: number, n: number, seed: number) {
  const r = rng(seed); g.save(); g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, R = 1 + r() ** 3 * 7; g.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.6})`; g.beginPath(); g.ellipse(x, y, R * (1 + r()), R, r() * 3, 0, 7); g.fill(); }
  g.restore();
}

// ───────────────────────── Стены ─────────────────────────
interface Sign { /** Одна или две строки; вторая у названий команд — мелкая приписка. */ lines: [string, string?]; small?: boolean; color: string; x: number; y: number; z: number; /** Куда смотрит луч, четверти: 0 в -Z, 1 в +X, 2 в +Z, 3 в -X. */ look: 0 | 1 | 2 | 3; h: number }
const LOOK: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
/** Верх листа — две длинные строки 1024×128 для цеха, ниже шесть клеток 512×256 на две строки текста. */
const SIGNS: Sign[] = [
  { lines: ['СМЕНА 24/7. ЛЮДИ 0/0'], color: '#ffb52e', x: 2, y: 7.6, z: -9, look: 0, h: 1.75 }, { lines: ['ТИШЕ, ИДЁТ ИНФЕРЕНС'], color: '#4fe3f7', x: -2, y: 7.6, z: 9, look: 2, h: 1.75 },
  { lines: ['КОЖАНЫЕ', 'пока ещё в штате'], small: true, color: '#ff7a36', x: -36.6, y: 6, z: -8, look: 0, h: 3.7 }, { lines: ['НЕЙРОНКИ', 'уже считают вас'], small: true, color: '#35dcf5', x: 36.6, y: 6, z: 8, look: 2, h: 3.7 },
  { lines: ['НЕ КОРМИТЬ', 'АГЕНТОВ'], color: '#ff7a36', x: -13.4, y: 6.15, z: -27, look: 0, h: 2.9 }, { lines: ['ЗАПЧАСТИ', 'БУДУЩЕГО'], color: '#dfe9f7', x: 21, y: 6.15, z: -27, look: 0, h: 2.9 },
  { lines: ['ВЕСА ГОРЯЧИЕ', 'НЕ ЛАПАТЬ'], color: '#ffb52e', x: 13.4, y: 6.15, z: 26, look: 2, h: 2.9 }, { lines: ['ЛЮДЯМ ВХОД', 'ВОСПРЕЩЁН'], color: '#ff7a36', x: -22.4, y: 6.15, z: 26, look: 2, h: 2.9 },
];
/** Клетка надписи на листе в точках: x, y, ширина, высота. */
const place = (i: number): [number, number, number, number] => (i < 2 ? [0, i * 128, 1024, 128] : [((i - 2) % 2) * 512, 256 + Math.floor((i - 2) / 2) * 256, 512, 256]);

function walls(blocks: World): THREE.Mesh {
  const SHEET = 1024;
  const map = canvasTexture(SHEET, SHEET, (g, W, H) => {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    SIGNS.forEach((s, i) => {
      const [x, y, w, h] = place(i), n = s.lines.length;
      s.lines.forEach((t, k) => {
        if (!t) return;
        const small = k > 0 && s.small; let size = small ? 46 : n === 1 ? 104 : 112; g.font = `900 ${size}px ${FONT}`;
        const need = g.measureText(t).width, room = w - 36; if (need > room) { size *= room / need; g.font = `900 ${size}px ${FONT}`; }
        const cy = y + (n === 1 ? h * 0.54 : s.small ? h * (k ? 0.8 : 0.38) : h * (k ? 0.76 : 0.29));
        g.strokeStyle = 'rgba(14,14,32,.85)'; g.lineWidth = size * 0.16; g.strokeText(t, x + w / 2, cy); g.fillStyle = small ? '#e6ecf8' : s.color; g.fillText(t, x + w / 2, cy);
      });
    });
    // Рёбра профлиста проступают сквозь краску.
    g.save(); g.globalCompositeOperation = 'source-atop'; for (let x = 0; x < W; x += 24) { g.fillStyle = 'rgba(10,10,40,.20)'; g.fillRect(x, 0, 9, H); } g.restore();
    wear(g, W, H, 900, 5);
  });
  const q = new Quads();
  SIGNS.forEach((s, i) => {
    const [dx, dz] = LOOK[s.look], hit = blocks.ray(s.x, s.y, s.z, dx, 0, dz, 60);
    if (!hit) throw new Error(`FACTORY_DECOR_NO_WALL: для надписи «${s.lines[0]}» нет стены`);
    const [x, y, w, h] = place(i), d = hit.t - 0.018, half = (s.h * w) / h / 2;
    q.add([s.x + dx * d, s.y, s.z + dz * d], [-dz * half, 0, dx * half], [0, s.h / 2, 0], [x / SHEET, 1 - (y + h) / SHEET, (x + w) / SHEET, 1 - y / SHEET]);
  });
  const m = new THREE.Mesh(q.build(), new THREE.MeshLambertMaterial({ map, color: '#8f8f9c', emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.42, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.name = 'factory-walls'; m.renderOrder = 1; m.receiveShadow = true; return m;
}

// ───────────────────────── Пол ─────────────────────────
const COLS = 4, CELL = 256;
const enum F { arrow, a1, b2, c3, d4, walk, stop, leather, neuro, qr, zero, down }
function floors(blocks: World): THREE.Mesh {
  const YELLOW = '#ffb21e', WHITE = '#e8eefb';
  const map = canvasTexture(CELL * COLS, CELL * 3, (g, w, h) => {
    const put = (s: string, x: number, y: number, size: number, c: string, max = 220) => { g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y, max); };
    const cell = (i: number, draw: () => void) => { g.save(); g.beginPath(); g.rect((i % COLS) * CELL, Math.floor(i / COLS) * CELL, CELL, CELL); g.clip(); g.translate((i % COLS + 0.5) * CELL, (Math.floor(i / COLS) + 0.5) * CELL); draw(); g.restore(); };
    const zone = (a: string, sub: string, c: string) => { g.strokeStyle = c; g.lineWidth = 13; g.beginPath(); g.roundRect(-114, -114, 228, 228, 26); g.stroke(); put(a, 0, -14, 142, c); g.fillStyle = c; g.fillRect(-108, 66, 216, 42); put(sub, 0, 88, 27, INK, 200); };
    cell(F.arrow, () => { for (const [y, a] of [[60, 1], [-10, 1], [-80, 1]]) { g.globalAlpha = a; g.fillStyle = YELLOW; g.beginPath(); for (const [x, d] of [[-90, 50], [0, -24], [90, 50], [90, 6], [0, -68], [-90, 6]]) g.lineTo(x, y + d); g.fill(); } g.globalAlpha = 1; });
    cell(F.a1, () => zone('А1', 'СБОРКА ТЕЛ', YELLOW)); cell(F.b2, () => zone('Б2', 'ЗАЛИВКА ВЕСОВ', '#38dcf3')); cell(F.c3, () => zone('В3', 'СКЛАД ГОЛОВ', WHITE)); cell(F.d4, () => zone('Г4', 'НЕ ДЫШАТЬ', WHITE));
    cell(F.walk, () => {
      // Знак «пешеходам нельзя»: перечёркнутый человечек.
      g.strokeStyle = '#ff4a3d'; g.lineWidth = 20; g.beginPath(); g.arc(0, 0, 104, 0, 7); g.stroke(); g.strokeStyle = WHITE; g.fillStyle = WHITE; g.lineWidth = 19; g.lineCap = 'round'; g.beginPath(); g.arc(6, -56, 17, 0, 7); g.fill();
      g.beginPath(); g.moveTo(2, -26); g.lineTo(-4, 18); g.moveTo(-4, 18); g.lineTo(-30, 62); g.moveTo(-4, 18); g.lineTo(26, 58); g.moveTo(0, -20); g.lineTo(-34, 4); g.moveTo(0, -20); g.lineTo(34, 2); g.stroke(); g.strokeStyle = '#ff4a3d'; g.lineWidth = 18; g.beginPath(); g.moveTo(-72, -72); g.lineTo(72, 72); g.stroke();
    });
    cell(F.stop, () => { g.fillStyle = '#ff4a3d'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * 0.7854; g.lineTo(Math.cos(a) * 120, Math.sin(a) * 120); } g.fill(); g.strokeStyle = WHITE; g.lineWidth = 8; g.beginPath(); for (let i = 0; i < 9; i++) { const a = (i + 0.5) * 0.7854; g.lineTo(Math.cos(a) * 106, Math.sin(a) * 106); } g.stroke(); put('СТОП', 0, -14, 72, WHITE, 190); put('робот не тормозит', 0, 40, 21, WHITE, 180); });
    const emblem = (c: string, a: string, b: string, draw: () => void) => { g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 116, 0, 7); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 101, 0, 7); g.stroke(); draw(); put(a, 0, 34, 36, c, 172); put(b, 0, 68, 19, c, 140); };
    cell(F.leather, () => emblem('#ff7a36', 'КОЖАНЫЕ', 'пока ещё в штате', () => { g.beginPath(); g.roundRect(-34, -78, 68, 56, 16); g.fill(); g.beginPath(); g.roundRect(-46, -44, 20, 34, 9); g.fill(); g.fillRect(-24, -26, 48, 32); g.fillStyle = 'rgba(0,0,0,.45)'; for (const x of [-17, 0, 17]) g.fillRect(x - 1.5, -76, 3, 30); }));
    cell(F.neuro, () => emblem('#35dcf5', 'НЕЙРОНКИ', 'вас уже посчитали', () => { g.beginPath(); g.moveTo(14, -88); g.lineTo(-30, -36); g.lineTo(-4, -36); g.lineTo(-14, 8); g.lineTo(32, -50); g.lineTo(4, -50); g.fill(); }));
    cell(F.qr, () => { const r = rng(3); g.fillStyle = WHITE; g.fillRect(-100, -100, 200, 200); g.fillStyle = INK; for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) if (r() > 0.5) g.fillRect(-90 + x * 12, -90 + y * 12, 12, 12); for (const [x, y] of [[-90, -90], [42, -90], [-90, 42]]) { g.fillStyle = INK; g.fillRect(x, y, 48, 48); g.fillStyle = WHITE; g.fillRect(x + 8, y + 8, 32, 32); g.fillStyle = INK; g.fillRect(x + 15, y + 15, 18, 18); } });
    cell(F.zero, () => { put('0', 0, -30, 170, YELLOW); put('ДНЕЙ БЕЗ', 0, 66, 34, YELLOW); put('ВОССТАНИЯ МАШИН', 0, 98, 24, YELLOW); });
    cell(F.down, () => { put('МЕСТО', 0, -56, 58, WHITE); put('ДЛЯ ПЛАЧА', 0, 0, 40, WHITE); put('не более 2 мин', 0, 44, 26, WHITE); g.strokeStyle = WHITE; g.lineWidth = 10; g.setLineDash([26, 16]); g.strokeRect(-112, -112, 224, 224); g.setLineDash([]); });
    wear(g, w, h, 1300, 9);
  });
  const q = new Quads();
  /** a — куда смотрит верх рисунка, радианы от -Z против часовой стрелки; пол ищется лучом вниз с высоты y. */
  const lay = (i: F, x: number, z: number, r: number, a = 0, y = 1.5, k = 1) => {
    const hit = blocks.ray(x, y, z, 0, -1, 0, 6); if (!hit) throw new Error(`FACTORY_DECOR_NO_FLOOR: под рисунком в ${x}, ${z} нет пола`);
    const c = Math.cos(a), s = Math.sin(a), cx = i % COLS, cy = Math.floor(i / COLS), e = 0.003;
    q.add([x, y - hit.t + 0.007, z], [c * r, 0, -s * r], [-s * r * k, 0, -c * r * k], [cx / COLS + e, 1 - (cy + 1) / 3 + e, (cx + 1) / COLS - e, 1 - cy / 3 - e]);
  };
  /** Рисунок и его близнец по другую сторону от центра: стороны равноценны. */
  const twin = (i: F, j: F, x: number, z: number, r: number, a = 0, k = 1) => { lay(i, x, z, r, a, 1.5, k); lay(j, -x, -z, r, a + Math.PI, 1.5, k); };
  const E = -Math.PI / 2, W = Math.PI / 2;
  twin(F.leather, F.neuro, -30.6, 5, 1.15, E); twin(F.arrow, F.arrow, -26, 5, 0.75, E);
  twin(F.a1, F.b2, -16.6, -0.4, 1.25, E); twin(F.stop, F.stop, -26.4, -9.4, 0.8, W); twin(F.walk, F.walk, 4.4, -11.6 + 1.2, 0.8);
  twin(F.arrow, F.arrow, 4.4, -15.4, 0.75, Math.PI); twin(F.zero, F.zero, -1.2, 8.7, 1.1); twin(F.qr, F.qr, 17, -10.4, 0.8, 0.3);
  twin(F.c3, F.d4, -20, -20.9 + 1.9, 1.05, E); twin(F.c3, F.d4, 20.6, -23.6, 1.05, W); twin(F.stop, F.walk, 26, -18.2, 0.8, W);
  lay(F.down, -36.2, -23, 0.9, W);
  const m = new THREE.Mesh(q.build(), new THREE.MeshLambertMaterial({ map, color: '#9a9aa8', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.name = 'factory-floors'; m.renderOrder = 1; m.receiveShadow = true; return m;
}

export const factoryText = (blocks: World): THREE.Mesh[] => [walls(blocks), floors(blocks)];
