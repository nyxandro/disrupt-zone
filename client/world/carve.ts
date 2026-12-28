/**
 * Куски предметов. Всё, что отлетает или колется, готовится один раз на вид предмета, в координатах модели и без света:
 * деталь — как нарисована, каркас — расколотым. Дальше кусок только переносится на место конкретной копии и красится её светом,
 * поэтому сам разлёт в бою почти ничего не стоит.
 */
import * as THREE from 'three';
import type { Stuff } from '../../shared/breakables';
import { CUTS, cavityMark, cutRough } from './cutaway';
import { holding, type Box, type Cavity, type Piece, type Plan } from './details';
import type { Fold } from './fold';
import { fracture, Pace, sow, STRIDE, type Cap, type Soup } from './fracture';
import { seeded, type Model } from './props/build';
import type { LightCube } from './statics';
import { STUFF } from './stuff';

/** Кусок с картинками: вершины лежат относительно его середины. */
export interface Chunk { x: number; y: number; z: number; hx: number; hy: number; hz: number; verts: Float32Array; faces: { skin: number; idx: Uint32Array }[] }
/** Куда поставлена копия предмета. */
export interface Place { x: number; y: number; z: number; yaw: number; cube: LightCube | null }
/** Кто знает материалы мира: сведённый вид материала модели и номер картинки среди материалов кусков. */
export interface Skins { fold(m: THREE.Material): Fold; skin(m: THREE.MeshStandardMaterial): number }

const DARK = new THREE.Color('#0c0e18'), WHITE = new THREE.Color('#ffffff'), c = new THREE.Color(), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), light = new Float32Array(3);
/** Сколько расколотых каркасов держим: в среднем по 175 КБ каждый. */
export const KEEP = 40;
/** Досчитать до конца, не прерываясь. */
const rush = <T>(g: Generator<void, T>): T => { for (;;) { const r = g.next(); if (r.done) return r.value; } };

/** Вид и вариант предмета, разобранный на куски. */
export class Carcass {
  private readonly bits = new Map<number, Chunk>();
  private cracked: Chunk[] | null = null;
  private links: number[][] | null = null;
  private adrift: Set<number> | null = null;
  private making: Generator<void, void> | null = null;
  private done = false;
  /** tone — цвет свежего скола, если он у предмета свой. */
  constructor(readonly model: Model, readonly plan: Plan, private readonly stuff: Stuff, private readonly stays: boolean, private readonly skins: Skins, private readonly tone: string | null = null) {}

  /** Подготовлено всё, что может понадобиться в бою. */
  get ready(): boolean { return this.done; }
  /** Цельный прикрученный каркас не трескается и не разлетается: колоть его не нужно вовсе. */
  private get firm(): boolean { return this.plan.whole && this.stays; }
  /** Подготовить ещё немного, около миллисекунды. true — готово: всё или, если touch не нужен, хотя бы сами осколки. */
  step(touch = true): boolean {
    if (this.done || (!touch && this.cracked)) return true;
    this.making ??= this.make();
    if (this.making.next().done) { this.making = null; this.done = true; }
    return this.done || (!touch && this.cracked !== null);
  }
  private *make(): Generator<void, void> {
    const pace = new Pace(), { pieces, whole } = this.plan;
    for (const p of pieces) { this.bit(p); if (pace.due) { yield; pace.go(); } }
    if (this.firm) return;
    this.cracked = yield* this.crack(pace);
    if (!whole) this.links = yield* contacts(this.cracked, pace);
  }
  /** Деталь целиком. */
  bit(p: Piece): Chunk {
    let b = this.bits.get(p.id);
    if (!b) this.bits.set(p.id, (b = whole(rush(this.soup(p.parts, null, new Pace())))));
    return b;
  }
  /** Каркас, расколотый на куски: одинаково у всех копий и у всех игроков. Ещё не готов — досчитываем сразу. */
  get shards(): Chunk[] { while (!this.cracked && !this.step(false)); return this.cracked ?? []; }
  private *crack(pace: Pace): Generator<void, Chunk[]> {
    const look = STUFF[this.stuff], s = yield* this.soup(this.plan.frame, this.plan.cavities, pace), size = s.box.getSize(new THREE.Vector3());
    if (!look.shards || !s.tris.length) return s.tris.length ? [whole(s)] : [];
    const long = size.x > size.z ? 0 : 2, big = Math.cbrt(Math.max(0.0004, size.x * size.y * size.z)), slim = 1 / look.grain;
    // Доска вдоль волокон держится, поперёк — ломается: куски длинные.
    const axes: [number, number, number] = size.y > size.x * 1.5 && size.y > size.z * 1.5 ? [1, slim, 1] : [long === 0 ? slim : 1, 1, long === 2 ? slim : 1];
    const count = Math.round(THREE.MathUtils.clamp(look.shards * (0.7 + big * 0.55) + (this.stays ? 3 : 0), 6, 16)), rnd = seeded(this.model.key.length * 131 + this.plan.frame.length * 7 + 11), heart = s.box.getCenter(new THREE.Vector3());
    // Свежий скол светлее крашеной поверхности. Шкаф, ящик и горшок внутри пусты, пень и валун — сплошные.
    if (this.tone) c.set(this.tone).lerp(WHITE, 0.22); else c.set(look.cap);
    const cap: Cap | null = look.cut === 'hollow' ? null : { r: c.r, g: c.g, b: c.b, rough: cutRough(look.cut, look.rough), metal: look.metal, full: !look.vessel && !this.plan.cavities.length, light: (_x, _y, _z, out, o) => out.fill(1, o, o + 3) };
    const seeds = sow(s, count, 0, [heart.x, heart.y, heart.z], axes, rnd), list = yield* fracture(s, seeds, axes, cap, pace);
    return list.map((k) => ({ x: k.x, y: k.y, z: k.z, hx: k.hx, hy: k.hy, hz: k.hz, verts: k.verts, faces: k.tris.flatMap((t, n) => (t.length ? [{ skin: s.ids[n], idx: Uint32Array.from(t) }] : [])) }));
  }
  /** Кто из осколков каркаса касается друг друга. Нужно только тем, кто осыпается постепенно. */
  get near(): number[][] { while (!this.links && !this.step()); return this.links ?? []; }
  get weight(): number { return this.cracked?.reduce((s, k) => s + k.verts.byteLength, 0) ?? 0; }

  /** Треугольники деталей в координатах модели. Экраны и лампы — уже погасшие, прозрачное пропускаем. */
  private *soup(parts: readonly number[], cavities: readonly Cavity[] | null, pace: Pace): Generator<void, Soup & { ids: number[] }> {
    const verts: number[] = [], tris: number[] = [], skin: number[] = [], ids = [0], box = new THREE.Box3(), { model } = this;
    const broke = cutRough(this.stuff === 'glass' ? 'sign' : 'screen', 0.12), at = new THREE.Vector3(), rnd = seeded(parts.length + 5);
    for (const i of parts) {
      if (pace.due) { yield; pace.go(); }
      const p = model.parts[i], { geometry, material } = model.baked[p.mesh], src = material as THREE.MeshStandardMaterial;
      if (src.transparent) continue;
      const P = geometry.getAttribute('position').array, N = geometry.getAttribute('normal').array, U = geometry.getAttribute('uv').array, I = geometry.index!.array;
      // Листья и бельё чуть светятся на просвет, но это ткань, а не экран; в целой части u у них сила ветра.
      const f = this.skins.fold(src), sway = src.userData.sway === true, dead = f.glow && !sway, screen = dead && !f.tint, sampled = src.map && !f.uv && !dead ? sampler(src.map) : null, art = !dead && !!src.map && !sampled;
      let k = 0;
      if (art) { const id = this.skins.skin(src); k = ids.indexOf(id); if (k < 0) k = ids.push(id) - 1; }
      const base = verts.length / STRIDE, t = f.tint;
      // Паутина трещин — только на настоящем экране; полоска огоньков просто гаснет.
      const wide = screen && spanOf(P, p.v0, p.verts) > 0.24;
      // Удар в экран рисуем около его середины: где именно попали, у общих на все копии кусков не узнать.
      if (screen) { at.set(0, 0, 0); for (let j = p.v0; j < p.v0 + p.verts; j++) at.add(v.fromArray(P, j * 3)); at.divideScalar(p.verts); at.y += (rnd() - 0.4) * 0.12; at.x += (rnd() - 0.5) * 0.16; }
      for (let j = p.v0; j < p.v0 + p.verts; j++) {
        const x = P[j * 3], y = P[j * 3 + 1], z = P[j * 3 + 2], nx = N[j * 3], ny = N[j * 3 + 1], nz = N[j * 3 + 2]; let { rough, metal } = f, u = U[j * 2], w = U[j * 2 + 1];
        if (dead) {
          // Экран — чёрное стекло, лампа — мутный пластик своего цвета.
          if (screen) c.copy(DARK); else { const top = Math.max(1, t!.r, t!.g, t!.b); c.setRGB(t!.r / top, t!.g / top, t!.b / top).lerp(DARK, 0.62); }
          rough = wide ? broke : screen ? 0.12 : 0.4; metal = 0;
        } else { if (sampled) sampled(u, w, c); else c.setRGB(1, 1, 1); if (t) c.multiply(t); }
        if (sway) u -= Math.floor(u);
        if (art && f.uv) { u = f.uv[0] + u * f.uv[2]; w = f.uv[1] + w * f.uv[3]; }
        if (screen) { const l = Math.hypot(nx, nz) || 1; u = ((x - at.x) * nz - (z - at.z) * nx) / l; w = (y - at.y) / Math.max(0.3, l); }
        verts.push(x, y, z, nx, ny, nz, c.r, c.g, c.b, rough, metal, u, w); box.expandByPoint(v.set(x, y, z));
      }
      for (let n = p.i0; n < p.i0 + p.indices; n += 3) { tris.push(I[n] - p.v0 + base, I[n + 1] - p.v0 + base, I[n + 2] - p.v0 + base); skin.push(k); }
    }
    for (const h of cavities ?? []) pit(h, this.stuff, verts, tris, skin);
    return { verts: Float32Array.from(verts), tris: Uint32Array.from(tris), skin: Uint8Array.from(skin), skins: ids.length, box, ids };
  }
  /** Полости под дверцами отдельным куском: пока каркас цел, их видно только там, где дверцы нет. */
  hole(p: Piece): Chunk {
    const verts: number[] = [], tris: number[] = [], skin: number[] = [], box = new THREE.Box3();
    pit(p.cavity!, this.stuff, verts, tris, skin);
    for (let o = 0; o < verts.length; o += STRIDE) box.expandByPoint(v.set(verts[o], verts[o + 1], verts[o + 2]));
    return whole({ verts: Float32Array.from(verts), tris: Uint32Array.from(tris), skin: Uint8Array.from(skin), skins: 1, box, ids: [0] });
  }

  /** Какие осколки каркаса ещё на опоре: снизу, у стены или под потолком; остальным держаться не за что. */
  held(lost: ReadonlySet<number>, anchor: Anchor): Set<number> {
    // У прикрученного модель бывает нарисована с зазором от пола: что ни на чём не стояло и целым, то и дальше держится само.
    if (this.stays && !this.adrift) { this.adrift = new Set(); const firm = this.held(NOBODY, anchor); this.shards.forEach((_, i) => { if (!firm.has(i)) this.adrift!.add(i); }); }
    const list = this.shards, b = this.plan.box, out = new Set<number>(), queue: number[] = [];
    const rooted = (k: Chunk) => anchor === 'free' || (anchor === 'floor' ? k.y - k.hy < this.plan.low + 0.06 : anchor === 'wall' ? k.z - k.hz < b[2] + 0.05 : k.y + k.hy > b[4] - 0.06);
    list.forEach((k, i) => { if (!lost.has(i) && (rooted(k) || this.adrift?.has(i))) { out.add(i); queue.push(i); } });
    for (let n = 0; n < queue.length; n++) for (const j of this.near[queue[n]]) if (!lost.has(j) && !out.has(j)) { out.add(j); queue.push(j); }
    return out;
  }
}
/** Частота проб поверхности, она же ячейка, в которой две пробы считаются касанием, м: у огромных предметов реже. */
const PROBE = 0.05, SPARSE = 36;
/** Кто кого касается. По габаритам судить нельзя: у чаши он накрывает и то, что висит в ней. Поэтому рассыпаем пробы по поверхностям. */
function* contacts(list: readonly Chunk[], pace: Pace): Generator<void, number[][]> {
  const wide = Math.max(...[0, 1, 2].map((a) => Math.max(...list.map((k) => boxOf(k)[a + 3])) - Math.min(...list.map((k) => boxOf(k)[a])))), probe = Math.max(PROBE, wide / SPARSE);
  const seen = new Map<number, number[]>(), near = list.map(() => new Set<number>()), W = 2048, cell = (v: number) => Math.floor(v / probe) + 1024;
  const meet = (a: readonly number[], b: readonly number[]) => { for (const i of a) for (const j of b) if (i !== j) { near[i].add(j); near[j].add(i); } };
  for (const [i, k] of list.entries()) {
    const V = k.verts, own = [i];
    for (const { idx } of k.faces) for (let t = 0; t < idx.length; t += 3) {
      if (t % 48 === 0 && pace.due) { yield; pace.go(); }
      const a = idx[t] * STRIDE, b = idx[t + 1] * STRIDE, c = idx[t + 2] * STRIDE, ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], wx = V[c] - V[a], wy = V[c + 1] - V[a + 1], wz = V[c + 2] - V[a + 2];
      const n = Math.max(1, Math.min(12, Math.ceil(Math.sqrt(Math.max(ux * ux + uy * uy + uz * uz, wx * wx + wy * wy + wz * wz)) / probe)));
      for (let p = 0; p <= n; p++) for (let q = 0; q <= n - p; q++) {
        const at = cell(k.x + V[a] + (ux * p + wx * q) / n) + W * (cell(k.y + V[a + 1] + (uy * p + wy * q) / n) + W * cell(k.z + V[a + 2] + (uz * p + wz * q) / n)), was = seen.get(at);
        if (!was) seen.set(at, own); else if (!was.includes(i)) seen.set(at, [...was, i]);
      }
    }
  }
  let n = 0;
  for (const [at, ids] of seen) { if ((++n & 255) === 0 && pace.due) { yield; pace.go(); } if (ids.length > 1) meet(ids, ids); for (const step of [1, W, W * W]) { const b = seen.get(at + step); if (b && b !== ids) meet(ids, b); } }
  return near.map((s) => [...s]);
}
const NOBODY: ReadonlySet<number> = new Set();
/** За что держится предмет. */
export type Anchor = 'floor' | 'wall' | 'top' | 'free';
export { holding };

/** Меньшая из двух больших сторон картинки, м. */
function spanOf(P: ArrayLike<number>, v0: number, n: number): number {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let o = v0 * 3, end = o + n * 3; o < end; o += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[o + k]); hi[k] = Math.max(hi[k], P[o + k]); }
  return [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]].sort((a, b) => b - a)[1];
}

/** Полость: прямоугольник, на котором шейдер рисует глубину с полками. */
function pit(h: Cavity, stuff: Stuff, verts: number[], tris: number[], skin: number[]): void {
  const base = verts.length / STRIDE, n: [number, number, number] = [0, 0, 0], look = STUFF[stuff]; n[h.axis] = h.sign;
  // Вправо от того, кто смотрит на грань: up × n.
  const rx = n[2], rz = -n[0], inside = h.inside ?? (look.cut === 'board' || stuff === 'metal' ? 'tech' : stuff === 'ceramic' || look.cut === 'plain' ? 'empty' : 'shelves'); c.set(inside === 'tech' ? '#2a3048' : look.cap).lerp(DARK, 0.25);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) verts.push(h.at[0] + rx * a * h.hw, h.at[1] + b * h.hh, h.at[2] + rz * a * h.hw, n[0], n[1], n[2], c.r, c.g, c.b, CUTS.cavity * 2 + 0.95, cavityMark(h.hw, h.hh, h.deep, inside), a * h.hw, b * h.hh);
  tris.push(base, base + 1, base + 2, base, base + 2, base + 3); skin.push(0, 0);
}

function whole(s: Soup & { ids: number[] }): Chunk {
  if (s.box.isEmpty()) return { x: 0, y: 0, z: 0, hx: 0, hy: 0, hz: 0, verts: s.verts, faces: [] };
  const m = s.box.getCenter(new THREE.Vector3()), h = s.box.getSize(new THREE.Vector3()).multiplyScalar(0.5), lists: number[][] = s.ids.map(() => []);
  for (let o = 0; o < s.verts.length; o += STRIDE) { s.verts[o] -= m.x; s.verts[o + 1] -= m.y; s.verts[o + 2] -= m.z; }
  s.skin.forEach((k, t) => lists[k].push(s.tris[t * 3], s.tris[t * 3 + 1], s.tris[t * 3 + 2]));
  return { x: m.x, y: m.y, z: m.z, hx: h.x, hy: h.y, hz: h.z, verts: s.verts, faces: lists.flatMap((l, k) => (l.length ? [{ skin: s.ids[k], idx: Uint32Array.from(l) }] : [])) };
}

export const boxOf = (k: Chunk): Box => [k.x - k.hx, k.y - k.hy, k.z - k.hz, k.x + k.hx, k.y + k.hy, k.z + k.hz];
export const massOf = (k: Chunk) => Math.max(0.01, k.hx) * Math.max(0.01, k.hy) * Math.max(0.01, k.hz);

/** Сдвиг куска перед тем, как поставить его на место: перекос треснувшего каркаса, распахнутая дверца. */
export interface Shift { dx: number; dy: number; dz: number; rx: number; ry: number; rz: number }

/** Кусок копии: на своём месте в мире, со светом этого места. */
export function put(k: Chunk, at: Place, shift: Shift | null = null): Chunk {
  const cs = Math.cos(at.yaw), sn = Math.sin(at.yaw), V = k.verts, out = new Float32Array(V.length), lx = k.x + (shift?.dx ?? 0), lz = k.z + (shift?.dz ?? 0);
  if (shift) q.setFromEuler(e.set(shift.rx, shift.ry, shift.rz));
  let hx = 0, hy = 0, hz = 0;
  for (let o = 0; o < V.length; o += STRIDE) {
    let x = V[o], y = V[o + 1], z = V[o + 2], nx = V[o + 3], ny = V[o + 4], nz = V[o + 5];
    if (shift) { v.set(x, y, z).applyQuaternion(q); x = v.x; y = v.y; z = v.z; v.set(nx, ny, nz).applyQuaternion(q); nx = v.x; ny = v.y; nz = v.z; }
    const px = x * cs + z * sn, pz = z * cs - x * sn, mx = nx * cs + nz * sn, mz = nz * cs - nx * sn;
    out[o] = px; out[o + 1] = y; out[o + 2] = pz; out[o + 3] = mx; out[o + 4] = ny; out[o + 5] = mz;
    if (Math.abs(px) > hx) hx = Math.abs(px); if (Math.abs(y) > hy) hy = Math.abs(y); if (Math.abs(pz) > hz) hz = Math.abs(pz);
    if (at.cube) { at.cube.at(mx, ny, mz, light, 0); out[o + 6] = V[o + 6] * light[0]; out[o + 7] = V[o + 7] * light[1]; out[o + 8] = V[o + 8] * light[2]; } else { out[o + 6] = V[o + 6]; out[o + 7] = V[o + 7]; out[o + 8] = V[o + 8]; }
    out[o + 9] = V[o + 9]; out[o + 10] = V[o + 10]; out[o + 11] = V[o + 11]; out[o + 12] = V[o + 12];
  }
  return { x: at.x + lx * cs + lz * sn, y: at.y + k.y + (shift?.dy ?? 0), z: at.z + lz * cs - lx * sn, hx, hy, hz, verts: out, faces: k.faces };
}

/** Копоть и пыль: темнее всего у места удара, дальше — пятнами. r — докуда достаёт. */
export function soot(list: readonly Chunk[], p: readonly [number, number, number], r: number, power = 0.62): void {
  for (const s of list) for (let o = 0, V = s.verts; o < V.length; o += STRIDE) {
    const x = V[o] + s.x, y = V[o + 1] + s.y, z = V[o + 2] + s.z, d = Math.hypot(x - p[0], y - p[1], z - p[2]) / r;
    const spots = Math.sin(x * 9.1 + z * 4.3) * Math.sin(y * 7.7 - x * 3.1) * Math.sin(z * 8.3 + y * 2.9), k = (1 - power * Math.exp(-d * d)) * (0.84 + 0.16 * spots);
    V[o + 6] *= k; V[o + 7] *= k; V[o + 8] *= k * 1.02; if (V[o + 9] < 0.9) V[o + 9] += 0.1 * (1 - k);
  }
}

/** Разобранные виды предметов карты: давно не нужные каркасы забываются. */
export class Carcasses {
  private readonly all = new Map<string, Carcass>();
  constructor(private readonly make: (m: Model) => Carcass) {}
  of(m: Model): Carcass {
    let k = this.all.get(m.key);
    if (k) this.all.delete(m.key); else k = this.make(m);
    this.all.set(m.key, k);
    if (this.all.size > KEEP) this.all.delete(this.all.keys().next().value!);
    return k;
  }
  /** Готовый вид, если он ещё в запасе. */
  peek(key: string): Carcass | undefined { return this.all.get(key); }
  get bytes(): number { let n = 0; for (const k of this.all.values()) n += k.weight; return n; }
}

/** Цвет палитры предметов в точке развёртки: кускам не нужна картинка, хватает цвета вершин. Палитра растёт, поэтому следим за её версией. */
const palettes = new Map<string, { version: number; data: Uint8ClampedArray; w: number; h: number }>();
export function sampler(t: THREE.Texture): ((u: number, w: number, out: THREE.Color) => void) | null {
  if (t.generateMipmaps !== false) return null;
  let p = palettes.get(t.uuid);
  if (!p || p.version !== t.version) {
    const canvas = t.image as HTMLCanvasElement, g = canvas.getContext('2d');
    if (!g) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал прочитать палитру предметов');
    palettes.set(t.uuid, (p = { version: t.version, data: g.getImageData(0, 0, canvas.width, canvas.height).data, w: canvas.width, h: canvas.height }));
  }
  const { data, w, h } = p, clamp = THREE.MathUtils.clamp;
  return (x, y, out) => {
    const px = clamp(Math.floor(x * w), 0, w - 1), fy = clamp((1 - y) * h - 0.5, 0, h - 1), y0 = Math.floor(fy), k = fy - y0, a = (y0 * w + px) * 4, b = (Math.min(h - 1, y0 + 1) * w + px) * 4;
    out.setRGB((data[a] + (data[b] - data[a]) * k) / 255, (data[a + 1] + (data[b + 1] - data[a + 1]) * k) / 255, (data[a + 2] + (data[b + 2] - data[a + 2]) * k) / 255, THREE.SRGBColorSpace);
  };
}
