/** Краска и следы поверх стен и земли: буквы точек, колея, масло под техникой, куриные следы. Один лист, один вызов. */
import * as THREE from 'three';
import { DUST } from '../../shared/maps/dust';
import { canvasTexture } from '../gfx/kit';
import type { Baker } from './bake';
import { shadeWithoutMap } from './dustShade';
import { hash, wave, type P3, type Site } from './dustForge';
import { text } from './props/paint';
import { rng, type G } from './skins/paint';

const S = 1024, B = 512, C = 256;
/** Клетки листа: x, y, сторона в пикселях. */
const CELL = { a: [0, 0, B], b: [B, 0, B], tread: [0, B, C], oil: [C, B, C], hen: [2 * C, B, C], boots: [3 * C, B, C], crack: [0, B + C, C], splat: [C, B + C, C], chalk: [2 * C, B + C, B, C] } as const;
type Cell = keyof typeof CELL;

function sheet(): THREE.CanvasTexture {
  return canvasTexture(S, S, (g) => {
    const cell = (id: Cell, draw: (w: number, h: number) => void) => { const [x, y, w, h = w] = CELL[id] as readonly number[]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(w, h); g.restore(); };
    /** Краска по камню: местами не прокрасилась и облезла. */
    const worn = (w: number, h: number, count: number, seed: number) => { const r = rng(seed); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < count; i++) { g.fillStyle = `rgba(0,0,0,${0.35 + r() * 0.6})`; g.beginPath(); g.ellipse(r() * w, r() * h, 1.5 + r() ** 3 * 13, 1 + r() ** 3 * 8, r() * 3, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; };
    const letter = (id: Cell, s: string, seed: number) => cell(id, (w) => {
      const m = w / 2, r = rng(seed); g.strokeStyle = '#fff6e2'; g.lineWidth = 30; g.beginPath(); g.arc(m, m, 214, 0, 7); g.stroke();
      g.fillStyle = 'rgba(255,246,226,.92)'; g.beginPath(); g.arc(m, m, 186, 0, 7); g.fill();
      text(g, s, m, m + 14, { size: 330, color: '#d8362a' });
      // Подтёки из-под трафарета.
      for (let i = 0; i < 9; i++) { const x = m - 130 + r() * 260, y = m + 84 + r() * 30, l = 26 + r() * 96, t = 5 + r() * 6; g.fillStyle = '#d8362a'; g.beginPath(); g.roundRect(x, y, t, l, t / 2); g.fill(); }
      worn(w, w, 520, seed);
    });
    letter('a', 'А', 5); letter('b', 'Б', 9);
    // Протектор: ёлочка, стыкуется сама с собой по вертикали.
    cell('tread', (w) => { const n = 8, h = w / n; for (let i = -1; i <= n; i++) for (const s of [-1, 1]) for (const [c, o] of [['rgba(255,232,182,.26)', 4], ['rgba(96,56,22,.34)', 0]] as const) { g.strokeStyle = c; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(w / 2 + s * 12, i * h + o + 8); g.lineTo(w / 2 + s * 84, i * h + o + 30); g.stroke(); } g.fillStyle = 'rgba(96,56,22,.10)'; g.fillRect(w / 2 - 98, 0, 196, w); });
    const blob = (x: number, y: number, r0: number, seed: number) => { g.beginPath(); for (let i = 0; i <= 44; i++) { const a = (i / 44) * Math.PI * 2, r = r0 * (0.86 + 0.13 * Math.sin(a * 3 + seed) + 0.09 * Math.sin(a * 5 + seed * 2)); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); };
    cell('oil', (w) => { const m = w / 2; g.fillStyle = 'rgba(46,30,24,.34)'; blob(m, m, 108, 1); g.fill(); g.fillStyle = 'rgba(30,20,24,.72)'; blob(m - 6, m + 4, 78, 3); g.fill(); for (const [x, y, r] of [[210, 60, 11], [40, 196, 13], [222, 190, 8]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.strokeStyle = 'rgba(150,120,220,.4)'; g.lineWidth = 7; g.beginPath(); g.arc(m - 14, m - 6, 44, 3.4, 5.2); g.stroke(); g.strokeStyle = 'rgba(110,220,220,.35)'; g.beginPath(); g.arc(m - 14, m - 6, 34, 3.5, 5); g.stroke(); });
    cell('hen', (w) => { const r = rng(12); g.strokeStyle = 'rgba(92,52,20,.6)'; g.lineCap = 'round'; g.lineWidth = 5; for (let i = 0; i < 9; i++) { const t = i / 9, x = 40 + t * 170 + Math.sin(t * 7) * 26, y = 226 - t * 200, a = -0.6 + Math.sin(t * 7 + 1) * 0.5; g.save(); g.translate(x + (i % 2 ? 11 : -11), y + r() * 6); g.rotate(-a); for (const q of [-0.6, 0, 0.6]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(q) * 19, -Math.cos(q) * 19); g.stroke(); } g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 9); g.stroke(); g.restore(); } void w; });
    cell('boots', () => { for (let i = 0; i < 6; i++) { g.save(); g.translate(128 + (i % 2 ? 30 : -30), 232 - i * 40); g.rotate(i % 2 ? 0.14 : -0.14); g.fillStyle = 'rgba(96,56,22,.34)'; g.beginPath(); g.ellipse(0, -9, 11, 17, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 18, 9, 9, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,232,182,.3)'; g.lineWidth = 2.5; for (let k = -3; k < 3; k++) { g.beginPath(); g.moveTo(-8, -9 + k * 5); g.lineTo(8, -9 + k * 5); g.stroke(); } g.restore(); } });
    cell('crack', (w) => { const r = rng(33); g.lineCap = 'round'; for (let i = 0; i < 7; i++) { let x = w / 2, y = w / 2, a = (i / 7) * 6.28; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * 15; y += Math.sin(a) * 15; g.lineTo(x, y); } g.strokeStyle = 'rgba(92,52,20,.55)'; g.lineWidth = 4; g.stroke(); } });
    cell('splat', (w) => { g.fillStyle = 'rgba(110,66,30,.30)'; blob(w / 2, w / 2, 100, 5); g.fill(); g.fillStyle = 'rgba(110,66,30,.22)'; blob(w / 2 + 8, w / 2, 70, 7); g.fill(); });
    cell('chalk', (w, h) => { text(g, 'ДЕПЛОЙ ПО ПЯТНИЦАМ', w / 2, 86, { size: 66, max: w - 40, color: '#fff6e2' }); text(g, '↓ СЮДА ↓', w / 2, 178, { size: 74, max: w - 60, color: '#d8362a' }); worn(w, h, 300, 44); });
  });
}

/** Наклейки: середина, полуоси, клетка листа. */
class Stickers {
  private readonly pos: number[] = []; private readonly nor: number[] = []; private readonly uv: number[] = []; private readonly col: number[] = []; private readonly idx: number[] = [];
  private readonly c = new THREE.Color();
  constructor(private readonly baker: Baker) {}
  quad(id: Cell, p: readonly P3[], n: P3, v0 = 0, v1 = 1) {
    const [x, y, w, h = w] = CELL[id] as readonly number[], e = 1.5, o = this.pos.length / 3, u = [x + e, x + w - e, x + w - e, x + e], v = [y + h * (1 - v0) - e, y + h * (1 - v0) - e, y + h * (1 - v1) + e, y + h * (1 - v1) + e];
    p.forEach((q, i) => { this.pos.push(...q); this.nor.push(...n); this.uv.push(u[i] / S, 1 - v[i] / S); this.baker.sample(q[0] + n[0] * 0.03, q[1] + n[1] * 0.03, q[2] + n[2] * 0.03, ...n, this.c); this.col.push(this.c.r, this.c.g, this.c.b); });
    this.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  floor(id: Cell, x: number, y: number, z: number, r: number, a: number, k = 1) { const c = Math.cos(a) * r, s = Math.sin(a) * r, h = y + 0.012; this.quad(id, [[x - c + s * k, h, z + s + c * k], [x + c + s * k, h, z - s + c * k], [x + c - s * k, h, z - s - c * k], [x - c - s * k, h, z + s - c * k]], [0, 1, 0]); }
  build(): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setIndex(this.idx);
    const mt = new THREE.MeshLambertMaterial({ map: sheet(), vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    mt.onBeforeCompile = shadeWithoutMap; mt.customProgramCacheKey = () => 'dz-dust-marks';
    const m = new THREE.Mesh(g, mt);
    m.name = 'marks'; m.renderOrder = 1; m.receiveShadow = true; m.matrixAutoUpdate = false;
    return m;
  }
}

/** Ровная ли земля под точкой: пол сразу под y, над ним пусто. */
const flat = (site: Site, x: number, y: number, z: number) => site.solid(x, y - 0.05, z, true) && !site.solid(x, y + 0.05, z);

/** Две полосы протектора от точки в сторону a, пока под колёсами ровно. */
function track(q: Stickers, site: Site, x: number, y: number, z: number, a: number, length: number, gauge: number, seed: number) {
  const STEP = 0.5, half = 0.2; let px = x, pz = z, dir = a, k = 0;
  while (k * STEP < length) {
    const nd = dir + (wave(k * STEP, 3, seed) - 0.5) * 0.11, dx = Math.sin(dir), dz = Math.cos(dir), ex = Math.sin(nd), ez = Math.cos(nd), qx = px + ex * STEP, qz = pz + ez * STEP;
    let any = false;
    for (const s of [-1, 1]) {
      const w = (cx: number, cz: number, ux: number, uz: number, o: number): P3 => [cx + uz * (s * gauge + o), y + 0.01, cz - ux * (s * gauge + o)];
      const p0 = w(px, pz, dx, dz, 0), p1 = w(qx, qz, ex, ez, 0); if (!flat(site, p0[0], y, p0[2]) || !flat(site, p1[0], y, p1[2])) continue;
      any = true; const v = (k % 2) / 2; q.quad('tread', [w(px, pz, dx, dz, half), w(px, pz, dx, dz, -half), w(qx, qz, ex, ez, -half), w(qx, qz, ex, ez, half)], [0, 1, 0], v, v + 0.5);
    }
    if (!any && k > 0) return;
    px = qx; pz = qz; dir = nd; k++;
  }
}

/** Буквы точек: ищем вокруг метки ровный кусок стены без предметов и карнизов. */
function letters(q: Stickers, site: Site) {
  for (const p of DUST.props) {
    if (p.kind !== 'siteMark') continue;
    const id: Cell = (p.variant ?? 0) % 2 ? 'b' : 'a', R = 1.4, found: { t: number; c: P3; n: P3 }[] = [];
    for (const [dx, dz] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      let best: (typeof found)[number] | null = null;
      for (let o = -7; o <= 7; o += 0.7) {
        const y = p.y + 3.05, ox = p.x + dz * o, oz = p.z + dx * o, mid = site.world.ray(ox, y, oz, dx, 0, dz, 17, true);
        if (!mid || mid.t < 3 || mid.box >= site.boxes.length) continue;
        // Стена должна быть ровной и ничем не заставленной: решётка лучей с шагом полметра.
        let whole = true;
        for (let u = -1.5; u <= 1.5 && whole; u += 0.5) for (let v = -1.5; v <= 1.5 && whole; v += 0.3) { const h = site.world.ray(ox + dz * u, y + v, oz + dx * u, dx, 0, dz, 17, true); whole = h !== null && Math.abs(h.t - mid.t) < 0.02 && h.box < site.boxes.length; }
        const rank = Math.abs(mid.t - 8) + Math.abs(o) * 0.6;
        const c: P3 = [ox + dx * (mid.t - 0.012), y, oz + dz * (mid.t - 0.012)], n: P3 = [-dx, 0, -dz];
        if (whole && (!best || rank < best.t) && !site.covered(c, n, R + 0.1, R + 0.1)) best = { t: rank, c, n };
      }
      if (best) found.push(best);
    }
    found.sort((a, b) => a.t - b.t);
    for (const { c, n } of found.slice(0, 2)) { const rx = n[2], rz = -n[0], at = (u: number, v: number): P3 => [c[0] + rx * u * R, c[1] + v * R, c[2] + rz * u * R]; q.quad(id, [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], n); }
    q.floor('chalk', p.x, p.y, p.z - 2.6, 1.5, 0, 0.5);
  }
}

export function marks(site: Site, baker: Baker): THREE.Mesh {
  const q = new Stickers(baker);
  letters(q, site);
  for (const [i, p] of DUST.props.entries()) {
    const a = (p.rot ?? 0) * (Math.PI / 2);
    if (p.kind === 'oldCar' || p.kind === 'cyberPickup') { q.floor('oil', p.x + 0.2, p.y, p.z, 0.8, i); track(q, site, p.x - Math.sin(a) * 2.7, p.y, p.z - Math.cos(a) * 2.7, a + Math.PI, 9, 0.74, i); }
    else if (p.kind === 'dieselGen') q.floor('oil', p.x + Math.sin(a) * 0.9, p.y, p.z + Math.cos(a) * 0.9, 0.7, i);
    else if (p.kind === 'chicken') q.floor('hen', p.x + 0.7, p.y, p.z + 0.5, 0.75, i * 2.1);
  }
  for (const [i, f] of site.boxes.entries()) {
    if (f.mat !== 'sandGround' && f.mat !== 'cobble') continue;
    const w = f.max[0] - f.min[0], d = f.max[2] - f.min[2], y = f.max[1], cx = (f.min[0] + f.max[0]) / 2, cz = (f.min[2] + f.max[2]) / 2, long = Math.max(w, d), short = Math.min(w, d);
    if (f.mat === 'sandGround' && long > 6 && short > 3) { const o = (hash(i, 1) - 0.5) * (short - 2.6), alongX = w > d; track(q, site, alongX ? f.min[0] + 0.6 : cx + o, y, alongX ? cz + o : f.min[2] + 0.6, alongX ? Math.PI / 2 : 0, long - 1, 0.74, i); }
    // Мелочь вразброс: примерно одна отметина на двадцать квадратов.
    for (let k = 0; k < Math.floor((w * d) / 20); k++) { const x = f.min[0] + 0.8 + hash(i, k + 2) * (w - 1.6), z = f.min[2] + 0.8 + hash(i + 9, k) * (d - 1.6), id = (['boots', 'crack', 'splat', 'hen', 'boots'] as const)[Math.floor(hash(k, i) * 5)]; if (short > 1.8 && flat(site, x, y, z) && flat(site, x + 0.5, y, z + 0.5) && flat(site, x - 0.5, y, z - 0.5) && flat(site, x + 0.5, y, z - 0.5) && flat(site, x - 0.5, y, z + 0.5)) q.floor(id, x, y, z, 0.45 + hash(i, k) * 0.35, hash(i + 3, k) * 6.3); }
  }
  return q.build();
}
