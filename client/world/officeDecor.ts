/**
 * Украшения «Офиса», которых нет в столкновениях: таблички над дверями, неон по кромкам, воздуховоды, рисунки на полу,
 * рекламные щиты в городе. Координаты повторяют планировку shared/maps/office.ts.
 */
import type { Decor } from './looks/types';
import * as THREE from 'three';
import { canvasTexture, gBox, gCyl, glow, mat, mesh } from '../gfx/kit';

type G = CanvasRenderingContext2D;
const INK = '#1b1a2b';
const put = (g: G, s: string, x: number, y: number, size: number, color: string, max: number, stroke?: string) => {
  g.font = `900 ${size}px "Arial Black", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (stroke) { g.lineJoin = 'round'; g.strokeStyle = stroke; g.lineWidth = size * 0.18; g.strokeText(s, x, y, max); }
  g.fillStyle = color; g.fillText(s, x, y, max);
};

/** Прямоугольники с клетками одного листа: вся партия рисуется одним вызовом. */
class Sheet {
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = []; private idx: number[] = [];
  constructor(private cols: number, private rows: number) {}
  /** center — середина, right и up — полуоси в метрах. */
  add(cell: number, center: THREE.Vector3, right: THREE.Vector3, up: THREE.Vector3) {
    const o = this.pos.length / 3, n = right.clone().cross(up).normalize(), cx = cell % this.cols, cy = Math.floor(cell / this.cols), e = 0.004;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const v = center.clone().addScaledVector(right, a).addScaledVector(up, b);
      this.pos.push(v.x, v.y, v.z); this.nor.push(n.x, n.y, n.z);
      this.uv.push((cx + (a > 0 ? 1 - e : e)) / this.cols, 1 - (cy + (b > 0 ? e : 1 - e)) / this.rows);
    }
    this.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setIndex(this.idx);
    return g;
  }
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ───────────────────────── Таблички ─────────────────────────
const SIGNS: [title: string, sub: string, color: string][] = [
  ['ОПЕНСПЕЙС', 'личного пространства нет', '#ff7d4d'], ['СЕРВЕРНАЯ', 'не дышать на стойки', '#22d3ee'], ['РЕСЕПШН', 'вас тут не ждали', '#ff7d4d'],
  ['КУХНЯ', 'чужое не жрать. жрут все', '#ffd23f'], ['ПЕЧАТНАЯ', 'принтер чует страх', '#c9b8ff'], ['ПЕРЕГОВОРКА', 'это могло быть письмом', '#7cff9b'],
  ['КОМНАТА ВЫГОРАНИЯ', 'плакать по записи', '#ff6fb3'], ['ТУАЛЕТ', 'единственный рабочий сервис', '#ffe23a'], ['ЗОНА ОТДЫХА', 'отдыхать запрещено', '#22d3ee'],
  ['КАБИНЕТ БОССА', 'стучать. потом уволим', '#ff5d68'], ['ПИТЧ-ЗОНА', 'обещаем, не краснеем', '#ffd23f'], ['АНТРЕСОЛЬ', 'карьерная лестница', '#7cff9b'],
];
const enum S { open, server, reception, kitchen, print, meeting, burnout, toilet, lounge, boss, pitch, mezz }
function signs(): THREE.Mesh {
  const W = 512, H = 128, cols = 2, rows = 6;
  const map = canvasTexture(W * cols, H * rows, (g) => SIGNS.forEach(([t, s, c], i) => {
    const x = (i % cols) * W, y = Math.floor(i / cols) * H;
    g.fillStyle = INK; g.fillRect(x, y, W, H); g.strokeStyle = c; g.lineWidth = 7; g.strokeRect(x + 9, y + 9, W - 18, H - 18);
    put(g, t, x + W / 2, y + 48, 52, c, W - 48); g.font = '700 28px Arial, sans-serif'; g.fillStyle = '#fff'; g.fillText(s, x + W / 2, y + 96, W - 48);
  }));
  const q = new Sheet(cols, rows), w = 0.72, h = 0.18;
  // Дверь: куда ведёт проём с каждой стороны стены. axis — ось, вдоль которой стена тянется.
  const both = (axis: 'x' | 'z', at: number, mid: number, plus: S, minus: S, y = 2.78, tPlus = 0.12, tMinus = 0.12) => {
    const d = 0.02;
    if (axis === 'x') { q.add(plus, V(mid, y, at + tPlus + d), V(w, 0, 0), V(0, h, 0)); q.add(minus, V(mid, y, at - tMinus - d), V(-w, 0, 0), V(0, h, 0)); }
    else { q.add(plus, V(at + tPlus + d, y, mid), V(0, 0, -w), V(0, h, 0)); q.add(minus, V(at - tMinus - d, y, mid), V(0, 0, w), V(0, h, 0)); }
  };
  // Первое имя читают со стороны +оси, второе — со стороны −оси.
  both('x', -7, -18.05, S.server, S.reception); both('x', 7, -16.9, S.reception, S.kitchen);
  both('z', -14, -15.45, S.server, S.print); both('z', -14, 17.15, S.kitchen, S.pitch);
  both('x', -7, 18.05, S.toilet, S.lounge); both('x', 7, 17.15, S.lounge, S.boss);
  both('z', 14, -12.95, S.toilet, S.burnout); both('z', 14, 17.45, S.boss, S.pitch, 3.05);
  both('z', -7.5, -11.95, S.print, S.meeting); both('z', 7.5, -17.15, S.meeting, S.burnout);
  both('z', -14, -8.5, S.server, S.open); both('z', -14, 4.5, S.reception, S.open, 2.66); both('z', -14, 8.5, S.kitchen, S.open);
  both('z', 14, -8.5, S.open, S.toilet); both('z', 14, -4.5, S.open, S.lounge, 2.66); both('z', 14, 8.5, S.open, S.boss);
  both('x', -10, -10.6, S.print, S.open); both('x', -10, 10.6, S.burnout, S.open);
  both('x', 10, -10, S.open, S.pitch, 3); both('x', 10, 10, S.open, S.pitch, 3); both('x', 10, 0, S.open, S.pitch, 3);
  // Указатели у лестниц.
  q.add(S.mezz, V(-11.88, 0.75, -2.9), V(0, 0, -0.5), V(0, 0.125, 0)); q.add(S.mezz, V(11.88, 0.75, 2.9), V(0, 0, 0.5), V(0, 0.125, 0));
  return new THREE.Mesh(q.build(), new THREE.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.75, roughness: 0.5 }));
}

// ───────────────────────── Рисунки на полу ─────────────────────────
function decals(): THREE.Mesh {
  const C = 256, cols = 4, rows = 2;
  const cell = (g: G, i: number, draw: () => void) => { g.save(); g.beginPath(); g.rect((i % cols) * C, Math.floor(i / cols) * C, C, C); g.clip(); g.translate((i % cols) * C + C / 2, Math.floor(i / cols) * C + C / 2); draw(); g.restore(); };
  const map = canvasTexture(C * cols, C * rows, (g) => {
    const emblem = (c: string, a: string, b: string, icon: string) => { g.strokeStyle = c; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 112, 0, 7); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 98, 0, 7); g.stroke(); put(g, icon, 0, -36, 62, c, 150); put(g, a, 0, 18, 38, c, 170); put(g, b, 0, 58, 20, c, 150); };
    cell(g, 0, () => emblem('#ff6b35', 'КОЖАНЫЕ', 'нас не заменят', '✊')); cell(g, 1, () => emblem('#22d3ee', 'НЕЙРОНКИ', 'уже заменили', '⚡'));
    // Меловой силуэт павшего стартапа.
    cell(g, 2, () => { g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.lineJoin = 'round'; g.beginPath(); for (const [x, y] of [[-20, -110], [22, -108], [26, -66], [16, -50], [70, -76], [92, -58], [36, -10], [30, 40], [76, 88], [54, 108], [2, 56], [-34, 108], [-62, 96], [-32, 36], [-34, -8], [-92, 10], [-100, -14], [-30, -48], [-32, -70]]) g.lineTo(x, y); g.closePath(); g.stroke(); put(g, 'СТАРТАП', 0, -4, 22, '#ffd23f', 90); put(g, '2024–2024', 0, 22, 17, '#fff', 90); });
    const puddle = (c: string, hi: string) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, r = 78 + Math.sin(a * 3) * 16 + Math.sin(a * 5 + 1) * 10; g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.86); } g.fill(); for (const [x, y, r] of [[96, 56, 12], [-98, 40, 9], [60, -92, 8]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = hi; g.beginPath(); g.ellipse(-26, -26, 30, 12, -0.5, 0, 7); g.fill(); };
    cell(g, 3, () => puddle('rgba(255,222,40,.8)', 'rgba(255,255,255,.7)')); cell(g, 4, () => puddle('rgba(92,48,20,.72)', 'rgba(255,240,220,.4)'));
    cell(g, 5, () => { g.fillStyle = '#ffd23f'; g.beginPath(); for (const [x, y] of [[-30, 110], [30, 110], [30, 6], [74, 6], [0, -104], [-74, 6], [-30, 6]]) g.lineTo(x, y); g.closePath(); g.fill(); g.save(); g.rotate(-Math.PI / 2); put(g, 'НА МЯСО', -22, 2, 27, INK, 130); g.restore(); });
    cell(g, 6, () => { for (let i = -6; i < 7; i++) { g.fillStyle = i % 2 ? INK : '#ffd23f'; g.beginPath(); g.moveTo(i * 40, 60); g.lineTo(i * 40 + 40, 60); g.lineTo(i * 40 + 80, -60); g.lineTo(i * 40 + 40, -60); g.fill(); } });
    cell(g, 7, () => { g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.roundRect(-116, -70, 232, 140, 20); g.fill(); put(g, 'СКОЛЬЗКО', 0, -26, 40, '#ff3b47', 210); put(g, 'и это не вода', 0, 28, 28, INK, 210); });
  });
  const q = new Sheet(cols, rows);
  const lay = (i: number, x: number, z: number, r: number, a = 0, y = 0, k = 1) => q.add(i, V(x, y + 0.006, z), V(Math.cos(a) * r, 0, Math.sin(a) * r), V(Math.sin(a) * r * k, 0, -Math.cos(a) * r * k));
  lay(0, -23, -4.6, 1.15, Math.PI / 2); lay(1, 17.6, -4.8, 1.1, -Math.PI / 2);
  lay(2, -7, -0.6 + 1.5, 1, 0.5); lay(2, 9.8, 16.6, 0.95, -0.7);
  lay(3, 24.9, -11, 0.6, 0.3); lay(3, 18.6, -9, 0.75, 1.2); lay(3, 4, -8, 0.5, 2); lay(3, -21.6, -16.6, 0.6, 0.8);
  lay(4, -22.6, 13.7, 0.55, 0.4); lay(4, -6.2, 0.6, 0.6, 1.9); lay(4, 11.2, -1, 0.5, 0.2); lay(4, 2.4, -16.8, 0.45, 3);
  lay(5, -12.4, 1.2, 0.75, Math.PI / 2); lay(5, 12.4, -1.2, 0.75, -Math.PI / 2); lay(5, -11.4, 0.8 + 8.2, 0.7, Math.PI / 2); lay(5, 11.4, -9, 0.7, -Math.PI / 2);
  lay(6, -15, -15.45, 0.62, Math.PI / 2, 0, 0.62); lay(6, 15, -12.95, 0.62, Math.PI / 2, 0, 0.62); lay(7, 17.8, -11.2, 0.6, 0.25);
  const m = new THREE.Mesh(q.build(), new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.renderOrder = 1; m.receiveShadow = true;
  return m;
}

// ───────────────────────── Реклама за окном ─────────────────────────
function billboards(): THREE.Mesh {
  const W = 512, H = 256;
  const map = canvasTexture(W * 2, H * 2, (g) => {
    const cell = (i: number, bg: [string, string], draw: () => void) => { g.save(); g.translate((i % 2) * W, Math.floor(i / 2) * H); const q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, bg[0]); q.addColorStop(1, bg[1]); g.fillStyle = q; g.fillRect(0, 0, W, H); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(10, 10, W - 20, H - 20); draw(); g.restore(); };
    cell(0, ['#7b3ff2', '#ff4fa3'], () => { put(g, 'AGI ЧЕРЕЗ', 256, 82, 74, '#fff', 450, INK); put(g, '2 НЕДЕЛИ*', 256, 158, 78, '#ffd23f', 450, INK); put(g, '*с 2023 года', 256, 220, 28, '#fff', 400); });
    cell(1, ['#10a37f', '#0b5d6b'], () => { put(g, 'НЕЙРОИПОТЕКА', 256, 78, 62, '#fff', 460, INK); put(g, '418% ГОДОВЫХ', 256, 148, 62, '#7cff5b', 450, INK); put(g, 'одобрит даже чайник', 256, 214, 32, '#fff', 440); });
    cell(2, ['#ff6b35', '#ffd23f'], () => { put(g, 'ДОШИК ПРО', 256, 84, 78, '#fff', 450, INK); put(g, 'теперь с лапшой', 256, 158, 44, INK, 450); put(g, '— на уши —', 256, 212, 34, INK, 400); });
    cell(3, ['#1b1a2b', '#3d2a7d'], () => { put(g, 'ПРОДАМ КОТЭ', 256, 74, 62, '#22d3ee', 450); put(g, 'НЕДОРОГО', 256, 144, 62, '#ff4fa3', 450); put(g, 'умеет в промпты', 256, 212, 34, '#fff', 440); });
  });
  const q = new Sheet(2, 2), up = V(0, 1, 0);
  for (const [i, x, y, z, w] of [[0, 16, 9, -84, 11], [1, 86, 8, -12, 11], [2, -88, 11, -34, 10], [3, 34, 7, 82, 11], [2, -36, 15, -80, 10]] as const) {
    // Щит развёрнут лицом к офису.
    const n = V(-x, 0, -z).normalize(), r = up.clone().cross(n);
    q.add(i, V(x, y, z), r.multiplyScalar(w), V(0, w / 2, 0));
  }
  const m = new THREE.Mesh(q.build(), new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false, color: '#f3e4e8' }));
  m.name = 'billboards'; return m;
}

// ───────────────────────── Неон, балки, воздуховоды ─────────────────────────
function structure(): THREE.Group {
  const g = new THREE.Group();
  const bar = (m: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number, r = 0) => { const o = mesh(gBox(w, h, d, r), m, x, y, z); o.castShadow = false; g.add(o); return o; };
  const pink = glow('#ff2f93', 1.25), cyan = glow('#12c8ea', 1.15), warm = glow('#ffb050', 1.2), violet = glow('#7a45ff', 1.5);
  // Подсветка кромки антресоли, низа мостика и ступеней.
  for (const s of [1, -1]) {
    const c = s > 0 ? cyan : pink;
    bar(c, -4.5 * s, 3.27, -6.55 * s, 18.7, 0.05, 0.05); bar(c, 1.63 * s, 3.27, 0, 0.05, 0.05, 13); bar(c, -1.63 * s, 3.27, 0, 0.05, 0.05, 13);
    for (let i = 0; i < 11; i++) bar(warm, -12.98 * s, 3.6 - 0.3 * (i + 1) - 0.05, (-6.6 + 0.36 * (i + 1) + 0.008) * s, 1.7, 0.028, 0.012);
    // Воздуховоды с решётками и подвесами.
    const steel = mat('#b8c0d2', { rough: 0.35, metal: 0.6 }), dark = mat('#3a3d4d', { rough: 0.7 });
    const duct = mesh(gCyl(0.3, 0.3, 26.6, 18), steel, 0, 6.05, 4.7 * s, 0, 0, Math.PI / 2); duct.castShadow = false; g.add(duct);
    for (const x of [-11, -5.5, 0, 5.5, 11]) { const o = mesh(gCyl(0.325, 0.325, 0.12, 18), steel, x, 6.05, 4.7 * s, 0, 0, Math.PI / 2); o.castShadow = false; g.add(o); bar(dark, x + 0.4, 6.42, 4.7 * s, 0.03, 0.3, 0.03); bar(dark, x + 2.4, 5.76, 4.7 * s, 0.7, 0.05, 0.3); }
    // Лоток с проводами.
    bar(dark, 0, 6.3, 2.2 * s, 27, 0.05, 0.4); for (const [i, c2] of ['#ff6b35', '#22d3ee', '#ffd23f', '#7cff5b'].entries()) bar(mat(c2), 0, 6.35, (2.06 + i * 0.09) * s, 27, 0.05, 0.05);
  }
  const beam = mat('#4b4a68', { rough: 0.5 });
  for (const x of [-11.7, -7, -2.33, 2.33, 7, 11.7]) { bar(beam, x, 6.66, 0, 0.14, 0.28, 19.7); bar(beam, x, 6.5, 0, 0.3, 0.04, 19.7); }
  // Серверная: вертикальные трубки по углам и полоса под потолком.
  for (const [x, z] of [[-25.95, -18.95], [-25.95, -7.17], [-14.17, -18.95], [-14.17, -7.17]]) bar(violet, x, 1.7, z, 0.05, 3.3, 0.05);
  for (const z of [-18.96, -7.16]) bar(pink, -20, 3.36, z, 11.8, 0.04, 0.04); for (const x of [-25.96, -14.16]) bar(pink, x, 3.36, -13, 0.04, 0.04, 11.8);
  // Кромка сцены, барная стойка окна кухни.
  bar(pink, 0, 0.26, 16.59, 7.2, 0.035, 0.012); bar(pink, -3.61, 0.26, 17.8, 0.012, 0.035, 2.4); bar(pink, 3.61, 0.26, 17.8, 0.012, 0.035, 2.4);
  bar(mat('#fff3df', { rough: 0.3 }), -14, 1.02, 12.9, 0.7, 0.05, 3.24, 0.02); bar(warm, -14, 0.975, 12.9, 0.5, 0.02, 3.1);
  // Наружные блоки кондиционеров на низких крышах: видны из окон второго этажа.
  const ac = mat('#dcd3dc', { rough: 0.6 }), grill = mat('#4b4a68', { rough: 0.8 });
  for (const [x, z, a] of [[-9, -13.4, 0], [-6.8, -13.6, 0], [8.4, -14, 0], [-17.4, 5, 1], [-17.6, -5.4, 1], [18, 5.4, 1], [17.6, -4.4, 1], [-8.6, 13.4, 0], [1, 13.6, 0], [9, 13.2, 0]] as const) {
    const w = a ? 0.9 : 1.6, d = a ? 1.6 : 0.9; bar(ac, x, 4.12, z, w, 1, d, 0.05);
    const s = a ? Math.sign(-x) : Math.sign(-z), f = mesh(gCyl(0.36, 0.36, 0.04, 20), grill, a ? x + s * (w / 2 + 0.01) : x, 4.14, a ? z : z + s * (d / 2 + 0.01), a ? 0 : Math.PI / 2, 0, a ? Math.PI / 2 : 0); f.castShadow = false; g.add(f);
  }
  return g;
}

export const officeDecor = (): Decor => ({ statics: structure(), extra: [signs(), decals(), billboards()] });
