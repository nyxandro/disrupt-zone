/** Верёвки над улицами: гирлянды флажков, провода с кроссовками, лампочки; связки кабелей вдоль стен. Всё одним вызовом. */
import * as THREE from 'three';
import { DUST_TIME } from './dustSky';
import { hash, Site, type Edge, type P3 } from './dustForge';

const FLAGS = ['#ff6b35', '#22d3ee', '#ffd23f', '#ff4fa3', '#7cff5b', '#fff3df', '#8f5bff'].map((c) => new THREE.Color(c).multiplyScalar(1.18));
const CABLES = ['#ff6b35', '#22b8d8', '#2b2a3b', '#ffd23f', '#e2483b'].map((c) => new THREE.Color(c));
const DARK = new THREE.Color('#2b2433'), CORD = new THREE.Color('#e8d5b0'), BULB = new THREE.Color('#ffcf62').multiplyScalar(2), SHOE = new THREE.Color('#f7f4ec'), SOLE = new THREE.Color('#ff4fa3');
/** Ниже этого над землёй ничего не свисает: прыгающий игрок не должен задевать головой. */
const CLEAR = 3;

/** Ломаные и лоскуты с цветом вершин; sway — насколько вершину качает ветром. */
class Threads {
  private readonly pos: number[] = []; private readonly nor: number[] = []; private readonly col: number[] = []; private readonly sway: number[] = []; private readonly idx: number[] = [];
  private v(p: P3, n: P3, c: THREE.Color, s: number) { this.pos.push(...p); this.nor.push(...n); this.col.push(c.r, c.g, c.b); this.sway.push(s); return this.pos.length / 3 - 1; }
  /** Провод трёхгранной призмой: издали круглый, стоит вчетверо дешевле трубки. */
  cord(pts: readonly P3[], r: number, c: THREE.Color, sway: (k: number) => number) {
    let prev: number[] | null = null;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, sx = -(b[2] - a[2]) / l, sz = (b[0] - a[0]) / l, s = sway(i / (pts.length - 1));
      const ring = [[0, 1], [0.87, -0.5], [-0.87, -0.5]].map(([u, w]) => this.v([p[0] + sx * u * r, p[1] + w * r, p[2] + sz * u * r], [sx * u, w, sz * u], c, s));
      if (prev) for (let k = 0; k < 3; k++) { const m = (k + 1) % 3; this.idx.push(prev[k], prev[m], ring[m], prev[k], ring[m], ring[k]); }
      prev = ring;
    });
  }
  pennant(a: P3, b: P3, drop: number, c: THREE.Color, s0: number) {
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, n: P3 = [-(b[2] - a[2]) / l, 0.25, (b[0] - a[0]) / l];
    this.idx.push(this.v(a, n, c, s0), this.v(b, n, c, s0), this.v([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - drop, (a[2] + b[2]) / 2], n, c, s0 + 1));
  }
  lump(p: P3, w: number, h: number, d: number, yaw: number, c: THREE.Color, s: number) {
    const cs = Math.cos(yaw), sn = Math.sin(yaw), at = (x: number, y: number, z: number): P3 => [p[0] + x * cs + z * sn, p[1] + y, p[2] - x * sn + z * cs];
    for (const [nx, ny, nz, q] of [[0, 1, 0, [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]], [0, -1, 0, [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]], [0, 0, 1, [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [0, 0, -1, [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]], [1, 0, 0, [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]], [-1, 0, 0, [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]]] as [number, number, number, number[][]][]) {
      const n: P3 = [nx * cs + nz * sn, ny, -nx * sn + nz * cs], [a, b, e, f] = q.map(([x, y, z]) => this.v(at((x * w) / 2, (y * h) / 2, (z * d) / 2), n, c, s)); this.idx.push(a, b, e, a, e, f);
    }
  }
  build(): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('sway', new THREE.Float32BufferAttribute(this.sway, 1)); g.setIndex(this.idx);
    const mt = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    // Ветер считает видеокарта: фаза зависит от места, поэтому флажки полощутся вразнобой.
    mt.onBeforeCompile = (s) => {
      s.uniforms.uT = DUST_TIME;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sway; uniform float uT;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float ph = position.x * 1.7 + position.z * 1.3, gust = 0.6 + 0.4 * sin(uT * 0.55 + position.x * 0.12);
          transformed.xz += sway * gust * vec2(sin(uT * 3.1 + ph) * 0.10 + 0.04, cos(uT * 2.6 + ph * 1.2) * 0.10);
          transformed.y += sway * gust * (0.5 + 0.5 * sin(uT * 3.7 + ph)) * 0.05;`);
    };
    mt.customProgramCacheKey = () => 'dz-dust-ropes';
    const m = new THREE.Mesh(g, mt); m.name = 'ropes'; m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false;
    return m;
  }
}

/** Провисающая линия между двумя точками. */
const hang = (a: P3, b: P3, sag: number, n: number): P3[] => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k] as const; });

interface Span { a: P3; b: P3; len: number; key: number }
/** Пары стен напротив: из точек под карнизом стреляем через улицу и чуть наискось. */
function spans(site: Site, edges: readonly Edge[]): Span[] {
  const all: Span[] = [];
  for (const [i, e] of edges.entries()) for (let s = e.a + 0.8; s < e.b - 0.7; s += 1.3) {
    const y = e.top - 0.78, o = Site.at(e, s, y, 0.05), n = Site.normal(e), slant = (hash(i, s) - 0.5) * 0.55, l = Math.hypot(1, slant), d: P3 = [(n[0] + n[2] * slant) / l, 0, (n[2] + n[0] * slant) / l];
    const h = site.world.ray(o[0], o[1], o[2], d[0], 0, d[2], 15, true);
    if (!h || h.t < 3.6 || h.t > 14 || h.box >= site.boxes.length || site.boxes[h.box].max[1] < y + 0.45 || h.nx * d[0] + h.nz * d[2] > -0.7) continue;
    const b: P3 = [o[0] + d[0] * h.t, y, o[2] + d[2] * h.t], m: P3 = [(o[0] + b[0]) / 2, y - h.t * 0.07, (o[2] + b[2]) / 2], down = site.world.ray(m[0], m[1], m[2], 0, -1, 0, 20, true);
    if (!down || down.t < CLEAR + 0.45) continue;
    all.push({ a: o, b, len: h.t, key: hash(i * 7.3, s) });
  }
  // Равномерно по карте: берём в случайном порядке, соседей ближе пяти метров пропускаем.
  all.sort((p, q) => p.key - q.key);
  const taken: Span[] = [], mid = (s: Span) => [(s.a[0] + s.b[0]) / 2, (s.a[2] + s.b[2]) / 2];
  for (const s of all) { const [x, z] = mid(s); if (taken.every((t) => { const [u, w] = mid(t); return Math.hypot(u - x, w - z) > 4.6; })) taken.push(s); }
  return taken;
}

export function ropes(site: Site, edges: readonly Edge[]): THREE.Mesh {
  const t = new Threads();
  spans(site, edges).forEach((s, i) => {
    const kind = i % 5, sag = s.len * (0.055 + s.key * 0.03), soft = (k: number) => Math.sin(k * Math.PI) * 0.35;
    if (kind === 1 || kind === 3) {
      // Пучок проводов: один толстый и два тонких провисают по-разному.
      t.cord(hang(s.a, s.b, sag * 0.8, 14), 0.032, DARK, () => 0);
      t.cord(hang([s.a[0], s.a[1] + 0.07, s.a[2]], [s.b[0], s.b[1] - 0.05, s.b[2]], sag * 1.15, 14), 0.02, CABLES[i % CABLES.length], () => 0); t.cord(hang([s.a[0], s.a[1] - 0.08, s.a[2]], [s.b[0], s.b[1] + 0.08, s.b[2]], sag * 0.55, 12), 0.018, CABLES[(i + 2) % CABLES.length], () => 0);
      if (kind === 3) {
        // Кроссовки на проводах: шнурки через кабель, пара висит на разной высоте.
        const p = hang(s.a, s.b, sag * 0.8, 10)[4], yaw = s.key * 6; for (const [o, dy] of [[-0.07, 0.34], [0.07, 0.46]] as const) { const q: P3 = [p[0] + Math.cos(yaw) * o, p[1] - dy, p[2] - Math.sin(yaw) * o]; t.cord([[p[0], p[1] + 0.02, p[2]], q], 0.008, SHOE, (k) => k * 0.4); t.lump([q[0], q[1] - 0.05, q[2]], 0.1, 0.1, 0.27, yaw + o * 3, SHOE, 0.4); t.lump([q[0], q[1] - 0.115, q[2]], 0.115, 0.04, 0.29, yaw + o * 3, SOLE, 0.4); }
      }
      return;
    }
    const n = Math.max(6, Math.round(s.len / 0.44)), line = hang(s.a, s.b, sag, n); t.cord(line, 0.014, kind === 4 ? DARK : CORD, soft);
    for (let k = 0; k < n; k++) {
      const a = line[k], b = line[k + 1], g = soft((k + 0.5) / n);
      if (kind === 4) { if (k > 0) { t.cord([a, [a[0], a[1] - 0.09, a[2]]], 0.02, DARK, () => g); t.lump([a[0], a[1] - 0.14, a[2]], 0.09, 0.11, 0.09, k, BULB, g); } continue; }
      const q = (m: number): P3 => [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m - 0.005, a[2] + (b[2] - a[2]) * m];
      t.pennant(q(0.1), q(0.9), 0.42, FLAGS[(k * (kind === 0 ? 1 : 3) + i) % FLAGS.length], g);
    }
  });
  // Кабели дата-центра вдоль каменных стен: провисают между скобами под карнизом.
  for (const [i, e] of edges.entries()) {
    if (e.mat !== 'sandstone' || e.b - e.a < 3.2 || hash(i, 5) > 0.62) continue;
    const L = e.b - e.a - 0.5, n = Math.max(2, Math.round(L / 1.7)), y = e.top - 0.5, pt = (s: number, dy: number, out: number): P3 => Site.at(e, s, y + dy, out);
    for (let k = 0; k < n; k++) {
      const s0 = e.a + 0.25 + (L * k) / n, s1 = e.a + 0.25 + (L * (k + 1)) / n;
      // Мимо ставен и вывесок: на занятом куске стены кабель уходит внутрь дома.
      if (site.covered(pt((s0 + s1) / 2, -0.12, 0), Site.normal(e), (s1 - s0) / 2, 0.22)) continue;
      for (let c = 0; c < 3; c++) t.cord(hang(pt(s0, -c * 0.07, 0.05), pt(s1, -c * 0.07, 0.05), 0.07 + hash(i + k, c) * 0.16, 4), c === 0 ? 0.034 : 0.024, CABLES[(i + c) % CABLES.length], () => 0);
      for (const s of [s0, s1]) t.lump(pt(s, -0.07, 0.05), e.axis === 'x' ? 0.06 : 0.12, 0.26, e.axis === 'x' ? 0.12 : 0.06, 0, DARK, 0);
    }
  }
  return t.build();
}
