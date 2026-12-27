/**
 * Клавиши: раскладка 60 %, профиль рядов, надписи и дребезг. У клавиш свой вариант материала: в вершинах лежит, какой клавише они принадлежат, поэтому каждая подпрыгивает сама, а рисуются все разом.
 */
import * as THREE from 'three';
import type { G } from './atlas';
import { DESK, deskForged, deskTexture, ink } from './deskArt';
import { type Forge, FX, ownUber, roundRect, type Opt, type UberMaterial } from './forge';
import { type Knot, rows } from './rings';

/** Клавиатура в системе хвата: боковое ребро z0 чуть заходит за середину ладони, длина, ширина; U — шаг клавиш, YC — середина их поля, PLATE и BASE — высота пластины и низа колпачков. */
export const KB = { z0: 0.02, len: 0.453, h: 0.184, U: 0.0286, YC: -0.0095, PLATE: 0.0022, BASE: 0.0112 } as const;
export const MID = KB.z0 - KB.len / 2;
/** Место второй ладони: настолько же внутрь от дальнего ребра, насколько первая — от ближнего. */
export const FAR = KB.z0 * 2 - KB.len;

type Kind = 'alpha' | 'mod' | 'team' | 'copy' | 'ai' | 'space';
interface Key { u: number; w: number; row: number; name: string; sub: string; kind: Kind }
const R = (row: number, list: readonly (readonly [string, number?, Kind?])[], subs: string): Key[] => {
  let u = 0, n = 0; const marks = subs.split(' ');
  return list.map(([name, w = 1, kind = 'alpha']) => { const k = { u, w, row, name, kind, sub: kind === 'alpha' ? marks[n++] : '' }; u += w; return k; });
};
const letters = (s: string) => [...s].map((c): [string] => [c]);
export const KEYBOARD: readonly Key[] = [
  ...R(0, [['Esc', 1, 'team'], ...letters('1234567890-='), ['back', 2, 'mod']], '! " № ; % : ? * ( ) _ +'),
  ...R(1, [['tab', 1.5, 'mod'], ...letters('ЙЦУКЕНГШЩЗХЪ'), ['\\', 1.5, 'mod']], 'Q W E R T Y U I O P [ ]'),
  ...R(2, [['КАПС', 1.75, 'mod'], ...letters('ФЫВАПРОЛДЖЭ'), ['enter', 2.25, 'team']], "A S D F G H J K L ; '"),
  ...R(3, [['shift', 2.25, 'mod'], ...letters('ЯЧСМИТЬБЮ.'), ['shift', 2.75, 'mod']], 'Z X C V B N M , . /'),
  ...R(4, [['Ctrl', 1.25, 'mod'], ['AI', 1.25, 'ai'], ['Alt', 1.25, 'mod'], ['', 6.25, 'space'], ['C', 1.25, 'copy'], ['V', 1.25, 'copy'], ['?', 1.25, 'mod'], ['Ctrl', 1.25, 'mod']], ''),
];
/** Место клавиши на поле: x вдоль клавиатуры от её середины, y вверх. */
export const keyAt = (k: { u: number; w: number; row: number }) => ({ x: (k.u + k.w / 2 - 7.5) * KB.U, y: KB.YC + (2 - k.row) * KB.U });
/** Выбита в прошлом бою; еле держится; затёрты до блеска. */
export const LOST = KEYBOARD.find((k) => k.name === 'Щ')!;
const LOOSE = 'Ъ', WORN = 'ЦФЫВ';

// ───────── Надписи ─────────

const TW = DESK.w, TH = DESK.h, PX = 112, ROW = 88, SIDE = 0.28, HIGH = 0.76, INK = '#23242e', LATIN = '#b4472a';
/** Полоска, где свет снизу гаснет кверху: k — высота от подсветки до верха колпачка. */
const GLOW = [1356, 500] as const, GLOW_U = (GLOW[0] + 8) / TW, glowV = (k: number) => 1 - (GLOW[1] + 2 + 24 * (1 - k)) / TH;
const cells = new Map<Key, readonly [number, number, number, number]>();
{ let x = 2, row = 0; for (const k of KEYBOARD) { if (k.row !== row) { row = k.row; x = 2; } const w = (k.w - SIDE) * PX; if (k.kind === 'space') { cells.set(k, [2, 5 * ROW + 2, w, HIGH * PX]); continue; } cells.set(k, [x, row * ROW + 2, w, HIGH * PX]); x += w + 2; } }
const FACE = 'Arial, "Liberation Sans", "DejaVu Sans", sans-serif';
const put = (g: G, s: string, x: number, y: number, px: number, color: string, o: { w?: number; max?: number; left?: boolean } = {}) => { g.font = `${o.w ?? 700} ${px}px ${FACE}`; g.fillStyle = color; g.textAlign = o.left ? 'left' : 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y, o.max); };
const path = (g: G, pts: readonly (readonly number[])[], w: number, color: string, fill = false) => { g.strokeStyle = g.fillStyle = color; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (fill) { g.closePath(); g.fill(); } else g.stroke(); };

function legend(g: G, k: Key, w: number, h: number) {
  const c = '#ffffff';
  switch (k.name) {
    case 'back': path(g, [[14, h / 2], [30, h / 2 - 14], [62, h / 2 - 14], [62, h / 2 + 14], [30, h / 2 + 14], [14, h / 2]], 4, c); path(g, [[38, h / 2 - 6], [50, h / 2 + 6]], 4, c); path(g, [[50, h / 2 - 6], [38, h / 2 + 6]], 4, c); put(g, 'стёр', 100, h / 2 + 1, 25, c); return;
    case 'tab': put(g, 'Tab', 36, h / 2 - 10, 24, c); path(g, [[16, h - 17], [60, h - 17]], 3.4, c); path(g, [[52, h - 24], [60, h - 17], [52, h - 10]], 3.4, c); path(g, [[67, h - 25], [67, h - 9]], 3.4, c); return;
    case 'shift': path(g, [[28, 12], [46, 31], [37, 31], [37, 50], [19, 50], [19, 31], [10, 31], [28, 12]], 4, c); put(g, 'Shift', 90, h / 2 + 1, 26, c); return;
    case 'enter': path(g, [[62, 14], [62, 36], [20, 36]], 6, c); path(g, [[32, 24], [19, 36], [32, 48]], 6, c); put(g, 'ВВОД', 118, h / 2 + 2, 27, c, { max: 72 }); return;
    case '': put(g, 'ПРОБЕЛ В ЗНАНИЯХ', w / 2, h / 2 + 2, 25, '#8a7f6c'); return;
    case 'КАПС': put(g, 'КАПС', w / 2 - 8, h / 2 + 1, 27, c, { max: 78 }); g.fillStyle = '#8dff4a'; g.beginPath(); g.arc(w - 20, 17, 5.5, 0, 7); g.fill(); return;
    case 'AI': put(g, 'AI', w / 2 + 2, h / 2 + 3, 40, c, { w: 900 }); for (const [x, y, r] of [[15, 15, 9], [27, 9, 4]]) path(g, Array.from({ length: 8 }, (_, i) => { const a = i * 0.7854, q = i & 1 ? r * 0.32 : r; return [x + Math.sin(a) * q, y - Math.cos(a) * q]; }), 1, c, true); return;
    case 'Esc': case 'Ctrl': case 'Alt': put(g, k.name, w / 2, h / 2 + 1, k.name === 'Esc' ? 25 : 27, c); return;
  }
  if (k.kind !== 'alpha') { put(g, k.name, w / 2, h / 2 + 3, 42, c, { w: 900 }); return; }
  // Кириллица крупно, латиница в углу, как на честной клавиатуре с рынка. У затёртых от неё остались воспоминания.
  put(g, k.sub, 9, 15, 19, LATIN, { left: true }); put(g, k.name, w * 0.57, h * 0.61, k.name === '.' ? 52 : 41, INK, { w: 900, max: 46 });
  if (WORN.includes(k.name)) { const l = g.createRadialGradient(w * 0.55, h * 0.62, 3, w * 0.55, h * 0.62, 27); l.addColorStop(0, 'rgba(0,0,0,.62)'); l.addColorStop(1, 'rgba(0,0,0,.08)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = l; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
}
/** Следы кружки, в клавишах от левого верхнего угла поля: [x, y, радиус, густота]. Второй след свежий, он заходит и на рамку. */
export const RINGS = [[4.3, 3.35, 1.36, 0.55], [11.55, 0.5, 1.42, 1]] as const;
const rand = (i: number) => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
/** Пятно рисуется в масштабе поля, поэтому само переходит с колпачка на колпачок и с колпачков на корпус. */
export function coffee(g: G) {
  for (const [cx, cy, r, k] of RINGS) {
    g.fillStyle = `rgba(122,72,28,${0.1 * k})`; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    // Кофе высыхает к краю: много тонких окружностей, чуть не попадающих друг в друга, дают живую кромку
    for (let i = 0; i < 20; i++) { const a = rand(i + cx) * 6.28, q = (rand(i + 50) - 0.35) * 0.1; g.strokeStyle = `rgba(${92 - i},${52 - i},20,${(0.13 * k).toFixed(3)})`; g.lineWidth = 0.02 + rand(i + 90) * 0.045; g.beginPath(); g.arc(cx + Math.cos(a) * 0.04, cy + Math.sin(a) * 0.04, r - q, 0, 7); g.stroke(); }
    const l = g.createRadialGradient(cx, cy, r * 0.72, cx, cy, r); l.addColorStop(0, 'rgba(110,60,20,0)'); l.addColorStop(1, `rgba(110,60,20,${0.2 * k})`); g.fillStyle = l; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  }
  const [cx, cy, r] = RINGS[1];
  for (let i = 0; i < 30; i++) { const a = rand(i + 7) * 6.28, d = r + 0.25 + rand(i + 31) ** 2 * 2.8, s = 0.03 + rand(i + 57) ** 3 * 0.2, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8; g.fillStyle = 'rgba(112,60,20,.36)'; g.beginPath(); g.ellipse(x, y, s, s * 0.85, a, 0, 7); g.fill(); g.strokeStyle = 'rgba(84,42,10,.5)'; g.lineWidth = 0.018; g.stroke(); }
}

ink('kb/keys', 0, 0, 1, 1340, 528, (g) => {
  for (const [k, [x, y, w, h]] of cells) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.save(); g.scale(PX / 84, PX / 84); legend(g, k, (w * 84) / PX, (h * 84) / PX); g.restore();
    if (k.kind === 'alpha' || k.kind === 'space') { g.scale(PX, PX); g.translate(-(k.u + SIDE / 2), -(k.row + (1 - HIGH) / 2)); coffee(g); }
    g.restore();
  }
});
ink('kb/glow', GLOW[0], GLOW[1], 1, 16, 28, (g) => { const l = g.createLinearGradient(0, 0, 0, 28); for (let i = 0; i <= 8; i++) l.addColorStop(i / 8, `rgba(255,255,255,${((i / 8) ** 2.2 * 0.9).toFixed(3)})`); g.fillStyle = l; g.fillRect(0, 0, 16, 28); });

// ───────── Колпачки ─────────

/** Высота и наклон рядов сверху вниз: ряды складываются чашей, как у настоящего профиля. */
const PROFILE = [[0.0172, 0.2], [0.0152, 0.12], [0.0138, 0.02], [0.014, -0.1], [0.0146, -0.17]] as const;
const CREAM = '#d8cdb6', DARK = '#343947', PAINT: Record<Kind, string> = { alpha: CREAM, space: CREAM, mod: DARK, team: '', copy: '#6a35dd', ai: '#0f9a78' };

/** Колпачок лицом в +Z, низ на z=0: сужается кверху, верх сдвинут назад и вогнут под палец; пробел, наоборот, выпуклый. */
function cap(k: Key, fine: boolean): { skirt: THREE.BufferGeometry; top: THREE.BufferGeometry; h: number } {
  const [h, tilt] = PROFILE[k.row], a0 = (k.w * KB.U) / 2 - 0.0007, b0 = KB.U / 2 - 0.0007, a1 = a0 - 0.0046, b1 = b0 - 0.0037, yo = 0.0006, space = k.kind === 'space', n = fine ? 2 : 1, dish = k.w > 2 ? 0.0011 : 0.0016;
  const z = (x: number, y: number) => h + (y - yo) * tilt + (space ? 0.0014 * (1 - (y / b1) ** 2) : -dish * (1 - Math.min(1, (x / a1) ** 2)));
  // Наклоны чуть преувеличены: вмятину должен ловить блик, а не линейка.
  const nx = (x: number) => (space ? 0 : (-2 * dish * x * 3) / a1 / a1), ny = (y: number) => -tilt + (space ? (2 * 0.0014 * y * 1.6) / b1 / b1 : 0);
  const [cx, cy, cw, ch] = cells.get(k)!, u = (x: number) => (cx + cw / 2 + (x / KB.U) * PX) / TW, v = (y: number) => 1 - (cy + ch / 2 - (y / KB.U) * PX) / TH;
  const outer = roundRect(a0 * 2, b0 * 2, 0.0016, n), edge = roundRect(a1 * 2 + 0.0012, b1 * 2 + 0.0012, 0.0046, n, 0, yo), lip = roundRect(a1 * 2 - 0.0012, b1 * 2 - 0.0012, 0.0036, n, 0, yo);
  const at = (c: number[][], q: number, side: number, drop: number) => c.map(([x, y, a, b]): Knot => { const X = x * q, Y = (y - yo) * q + yo; return [X, Y, z(X, Y) - drop, nx(X) + a * side, ny(Y) + b * side, 1, u(X), v(Y)]; });
  const skirt = rows([outer.map(([x, y, a, b]): Knot => [x, y, 0, a, b, 0.22, GLOW_U, glowV(0)]), edge.map(([x, y, a, b]): Knot => [x, y, z(x, y) - 0.0011, a, b, 0.3, GLOW_U, glowV(1)])]);
  const mid = z(0, yo), hub: Knot[] = [[0, yo, mid, 0, ny(yo), 1, u(0), v(yo)]];
  return { skirt, h, top: fine ? rows([at(edge, 1, 1.3, 0.0011), at(lip, 1, 0.12, 0), at(lip, 0.5, 0, 0), hub]) : rows([at(edge, 1, 0.3, 0.0011), hub]) };
}

/** Клавиши целиком. aKey: середина клавиши (y, z), её собственный нрав и насколько разболталась. */
export function keysGeometry(tc: string, team: number, fine: boolean): THREE.BufferGeometry {
  const own: number[] = [], g = deskForged(`kb/keys/${team}${fine ? '/fp' : ''}`, (f: Forge) => {
    f.at(0, 0, MID, { ry: -Math.PI / 2 }, () => {
      const phase = (p: THREE.Vector3) => p.z * 2.2 + p.y * 1.5;
      KEYBOARD.forEach((k, i) => {
        if (k === LOST) return;
        const { x, y } = keyAt(k), c = cap(k, fine), odd = k.name === LOOSE, bright = k.kind === 'alpha' || k.kind === 'space', worn = bright && WORN.includes(k.name || '-'), seed = Math.sin(i * 91.7) * 0.5 + 0.5;
        const color = '#' + new THREE.Color(k.kind === 'team' ? tc : PAINT[k.kind]).multiplyScalar(0.95 + seed * 0.08).getHexString();
        const low = -KB.BASE, o: Opt = { rawUv: true, wear: 0.2, texK: 0.45, texS: 0.6 };
        f.at(x, y, KB.BASE, odd ? { rx: 0.2, ry: -0.16, rz: 0.13, s: 1 } : { rz: (seed - 0.5) * 0.012 }, () => {
          const lift = odd ? 0.0034 : 0;
          f.add(c.skirt, color, 0, 0, lift, { ...o, phase, glow: FX.keycap + (bright ? 0.62 : 0.85), tex: 'grain', shade: (p) => Math.max(0, 0.72 * (1 - (low - p.x) / 0.0125)) });
          f.add(c.top, color, 0, 0, lift, bright ? { ...o, rough: worn ? 0.24 : 0.56, tex: 'grain', texK: worn ? 0.1 : 0.45, ao: 0 } : { ...o, phase, glow: FX.keycap + 0.78, tex: 'grain', ao: 0.42 });
        });
        const count = c.skirt.getAttribute('position').count + c.top.getAttribute('position').count;
        for (let j = 0; j < count; j++) own.push(y, MID + x, seed, odd ? 2.6 : 1);
      });
    });
  });
  if (!g.getAttribute('aKey')) g.setAttribute('aKey', new THREE.Float32BufferAttribute(own, 4));
  return g;
}

export type KeyMaterial = UberMaterial & { /** Секунд от удара, сила 0..1. */ hit: THREE.Vector2 };
/** Материал клавиш: общий, но с надписями и дребезгом. */
export function keyMaterial(): KeyMaterial {
  const m = ownUber() as KeyMaterial, base = m.onBeforeCompile, uHit = { value: (m.hit = new THREE.Vector2(9, 0)) };
  m.map = deskTexture();
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); s.uniforms.uHit = uHit;
    s.vertexShader = s.vertexShader.replace('attribute vec3 aMat;', 'attribute vec3 aMat; attribute vec4 aKey; uniform vec2 uHit;').replace('vLoc = aLoc;', /* glsl */`vLoc = aLoc;
      { // Волна бежит от места удара; каждая клавиша клюёт на своей пружине и перекашивается по-своему
        float k = uHit.y * exp(-uHit.x * 7.) * aKey.w, w = uHit.x * (74. + aKey.z * 34.) - length(aKey.xy - vec2(0., -.26)) * 26.;
        transformed.x += k * (.0026 * (.55 - .85 * sin(w)) + (position.y - aKey.x) * .13 * sin(w * .83 + aKey.z * 19.) + (position.z - aKey.y) * .1 * cos(w * .71 + aKey.z * 41.));
      }`);
  };
  m.customProgramCacheKey = () => 'dz-uber-keys';
  return m;
}
