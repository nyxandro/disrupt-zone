/**
 * Битая мебель глазами мира: прячет предмет во всех общих буферах, показывает его треснувшим, отдаёт куски для разлёта
 * и возвращает на место. Сам разлёт, звук и крошка — в shatter.ts.
 */
import * as THREE from 'three';
import { breakable, type Stuff } from '../../shared/breakables';
import type { MapDef } from '../../shared/maps/types';
import { propDef } from '../../shared/props';
import type { V3 } from '../../shared/protocol';
import type { ContactShadows } from './contact';
import { cutRough, withCuts } from './cutaway';
import { fracture, sow, STRIDE, type Cap, type Shard, type Soup } from './fracture';
import { layout, Patch } from './patch';
import { seeded } from './props/build';
import { Puffs } from './puffs';
import type { StaticMerger } from './statics';
import { STUFF } from './stuff';

export type Stage = 0 | 1 | 2;
/** Живая часть предмета: узлы, которые мир обновляет каждый кадр. */
export interface LivePart { root: THREE.Object3D | null; /** Предмет разбит или ещё не вернулся. */ off?: boolean; /** Побит: работает рывками. */ hurt?: boolean }
export interface Casters { set(prop: number, on: boolean): void }
export interface Wares { map: MapDef; merger: StaticMerger; contact: ContactShadows; casters: Casters; live: ReadonlyMap<number, LivePart>; refreshShadow(): void }

/** Куски, готовые к полёту: общая сетка и описание каждого. */
export interface Broken {
  stuff: Stuff; shards: Shard[]; skins: number[];
  /** Габарит предмета в мире. */
  box: THREE.Box3;
  /** Стёкла и вода предмета: их габарит, если они были. */
  panes: THREE.Box3 | null;
}
interface Wound { hit: V3; seeds: number[]; axes: readonly [number, number, number]; /** Середины кусков, отлетевших ещё при первом ударе. */ lost: V3[]; next: number; beat: number }
interface Item { stage: Stage; wound: Wound | null; /** До какого мгновения прятать вернувшийся предмет. */ wait: number; /** Запомненные индексы спрятанных отрезков. */ kept: Uint32Array[] | null }

const DARK = new THREE.Color('#0c0e18');
/** Дальше стольких метров разлёт не показываем: предмет просто исчезает, глазом там не разобрать. */
const RANGE = 42;
/** Сколько миллисекунд за кадр тратим на раскол: взрыв посреди офиса ломает десяток предметов разом, остальные рассыплются в следующих кадрах. */
const BUDGET = 4;
/** Больше кусков от одного предмета не летит: самая мелочь уходит в крошку. */
const FLY = 14;
let warmed = false;
const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color(), size = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Euler();

export class Breakage {
  readonly group = new THREE.Group();
  readonly puffs = new Puffs();
  /** Доля кусков и частиц по качеству графики. */
  set detail(k: number) { this.puffs.amount = k; this.fly = Math.round(FLY * Math.max(0.5, k)); }
  private fly = FLY;
  /** Кто озвучит искры побитой техники: задаёт первый же разбор события. */
  onSpark: ((at: V3) => void) | null = null;
  private readonly items: Item[];
  /** Материалы кусков: [0] — без картинки. Для летящих — отдельные копии: у них своя программа видеокарты. */
  private readonly skins: { still: THREE.Material; flying: THREE.Material; patch: Patch }[] = [];
  private readonly skinOf = new Map<string, number>();
  /** Стадии, о которых сообщило состояние комнаты. Применяем в конце кадра: вдруг это же событие уже разбирает shatter.ts, и красиво. */
  private readonly want = new Map<number, Stage>();
  private readonly hurt = new Set<number>();
  private readonly waiting = new Set<number>();
  /** Разборы событий, которым не хватило времени в своём кадре, и какой стадии они ждут. */
  private readonly jobs: { i: number; stage: Stage; run: () => void }[] = [];
  private spent = 0;
  private now = 0;
  private readonly eye = new THREE.Vector3();

  constructor(private readonly o: Wares) {
    this.group.name = 'breakage';
    this.items = o.map.props.map(() => ({ stage: 0, wound: null, wait: 0, kept: null }));
    this.skin(null, null);
    for (const [i, p] of o.map.props.entries()) if (breakable(p.kind)) for (const { source, fold } of o.merger.of(i).spans) {
      const { map } = source as THREE.MeshStandardMaterial;
      // Чтение палитры с холста ждёт видеокарту: делаем его сейчас, под экраном загрузки, а не на первом же разбитом мониторе.
      if (textured(source)) this.skin(fold.material, map); else if (map) sampler(map);
    }
    this.group.add(this.puffs.mesh);
    this.warm();
  }

  /** Материал картинки по её сведённому материалу; одинаковые картинки получают один номер. */
  private skin(fold: THREE.Material | null, map: THREE.Texture | null): number {
    const key = (fold as THREE.MeshStandardMaterial | null)?.map?.uuid ?? '', was = this.skinOf.get(key);
    if (was !== undefined) return was;
    const base = this.o.merger.skin(new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide })).material, still = withCuts(base), flying = withCuts(base);
    const patch = new Patch(still); this.group.add(patch.mesh);
    this.skins.push({ still, flying, patch }); this.skinOf.set(key, this.skins.length - 1);
    return this.skins.length - 1;
  }

  /** Пробная сетка летящих кусков: по ней программы собираются под экраном загрузки, а не в бою. */
  sample(): THREE.SkinnedMesh {
    const g = new THREE.BufferGeometry();
    layout(g, new THREE.InterleavedBuffer(new Float32Array(3 * STRIDE), STRIDE)); bones(g, new Uint8Array(3));
    this.skins.forEach((_, i) => g.addGroup(0, 3, i));
    const m = new THREE.SkinnedMesh(g, this.skins.map((s) => s.flying));
    m.bind(new THREE.Skeleton([new THREE.Bone()]), new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.visible = false; m.name = 'chunk-sample';
    m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    return m;
  }

  /** Первые расколы браузер выполняет ещё не разогнанным кодом, вшестеро медленнее: разминаемся под экраном загрузки, на предметах разных видов. */
  private warm(): void {
    if (warmed) return;
    let left = 16; const seen = new Set<string>();
    for (const [i, p] of this.o.map.props.entries()) {
      if (!left || seen.has(p.kind) || !breakable(p.kind)) continue;
      seen.add(p.kind);
      const b = this.split(i, [p.x, p.y + 0.3, p.z], false);
      if (b?.shards.length) { this.bundle(b).geometry.dispose(); left--; }
    }
    warmed = left === 0;
  }

  private far(i: number): boolean { const p = this.o.map.props[i]; return this.eye.distanceTo(v.set(p.x, p.y, p.z)) > RANGE; }

  /** Разобрать событие сейчас или, если этот кадр уже занят расколом, в ближайший свободный. */
  queue(i: number, stage: Stage, run: () => void): void {
    this.want.delete(i);
    if (this.spent < BUDGET && !this.jobs.length) this.timed(run); else this.jobs.push({ i, stage, run });
  }
  private timed(run: () => void): void { const t = performance.now(); run(); this.spent += performance.now() - t; }

  /** Состояние из комнаты: без анимации, как есть. Если о том же придёт событие, оно окажется важнее. */
  set(i: number, stage: Stage): void {
    if (!this.items[i]) throw new Error(`PROP_UNKNOWN: предмета с номером ${i} на карте нет`);
    this.want.set(i, stage);
  }
  private settle(): void {
    for (const [i, stage] of this.want) {
      if (this.jobs.some((j) => j.i === i) || (stage === 1 && this.spent >= BUDGET)) continue;
      this.want.delete(i);
      const it = this.items[i], p = this.o.map.props[i];
      if (it.stage === stage) continue;
      this.turn(i, stage);
      if (stage === 1) this.timed(() => this.wound(i, [p.x, p.y + propDef(p.kind).size[1] * 0.7, p.z])); else this.show(i, stage === 0);
    }
  }
  /** Перевести в стадию: прежние трещины и ожидание больше не нужны. */
  private turn(i: number, stage: Stage): void {
    const it = this.items[i], live = this.o.live.get(i);
    if (it.wound) for (const s of this.skins) s.patch.drop(i);
    it.stage = stage; it.wait = 0; it.wound = null; this.waiting.delete(i); this.hurt.delete(i);
    if (live) live.hurt = false;
  }

  /** Побит на глазах: трескается вокруг точки p. Возвращает отлетевшие куски. */
  crack(i: number, p: V3): Broken | null {
    if (this.items[i].stage !== 0) return null;
    this.turn(i, 1);
    return this.wound(i, p);
  }

  /** Разбит: всё, что осталось от предмета, кусками. Сам он исчезает. */
  burst(i: number, p: V3): Broken | null {
    const it = this.items[i];
    if (it.stage === 2) return null;
    const b = this.far(i) ? null : this.split(i, it.wound?.hit ?? p, false), lost = it.wound?.lost;
    if (b && lost) b.shards = b.shards.filter((s) => !lost.some((l) => Math.hypot(s.x - l[0], s.y - l[1], s.z - l[2]) < 0.03));
    if (b) {
      if (b.shards.length > this.fly) b.shards = b.shards.sort((x, y) => mass(y) - mass(x)).slice(0, this.fly);
      this.soot(b.shards, p, b.box);
    }
    this.turn(i, 2); this.show(i, false);
    return b;
  }

  /** Возвращается через seconds; куски — чтобы собрать его из них. */
  rise(i: number, seconds: number): Broken | null {
    const it = this.items[i];
    if (it.stage === 0) return null;
    const p = this.o.map.props[i], b = this.far(i) ? null : this.split(i, [p.x, p.y, p.z], false);
    this.turn(i, 0);
    if (b) { it.wait = this.now + seconds; this.waiting.add(i); } else this.show(i, true);
    return b;
  }

  /** Общая сетка кусков: номер куска — в skinIndex. */
  bundle(b: Broken): { geometry: THREE.BufferGeometry; materials: THREE.Material[] } {
    const total = b.shards.reduce((s, x) => s + x.verts.length, 0), verts = new Float32Array(total), who = new Uint8Array(total / STRIDE), idx: number[] = [], g = new THREE.BufferGeometry();
    let o = 0;
    const base = b.shards.map((s, k) => { const at = o / STRIDE; verts.set(s.verts, o); who.fill(k, at, at + s.verts.length / STRIDE); o += s.verts.length; return at; });
    const materials: THREE.Material[] = [];
    b.skins.forEach((id, k) => {
      const from = idx.length;
      b.shards.forEach((s, j) => { for (const t of s.tris[k]) idx.push(t + base[j]); });
      if (idx.length > from) { g.addGroup(from, idx.length - from, materials.length); materials.push(this.skins[id].flying); }
    });
    layout(g, new THREE.InterleavedBuffer(verts, STRIDE)); bones(g, who); g.setIndex(idx);
    return { geometry: g, materials };
  }

  // ───────────── что внутри ─────────────

  /** Трещины, выбоина, копоть, погасшие лампы и экраны: предмет перерисован в отдельном буфере. */
  private wound(i: number, p: V3): Broken | null {
    const it = this.items[i], b = this.split(i, p, true), live = this.o.live.get(i), it2 = it.wound;
    if (live) live.hurt = true;
    if (!b || !it2) return null;
    const def = breakable(this.o.map.props[i].kind)!, rnd = seeded(i * 7 + 3);
    const reach = Math.max(0.12, b.box.getSize(size).length() * 0.3);
    const all = b.shards.reduce((s, x) => s + mass(x), 0), order = b.shards.map((s, k) => ({ k, s, d: Math.hypot(s.x - p[0], s.y - p[1], s.z - p[2]) })).sort((x, y) => x.d - y.d), lost = new Set<number>();
    let took = 0;
    for (const { k, s } of order) { if (lost.size >= (def.stays ? 1 : 2) || lost.size >= b.shards.length - 1) break; if (took + mass(s) > all * (def.stays ? 0.03 : 0.08)) continue; took += mass(s); lost.add(k); }
    it2.lost = [...lost].map((k) => [b.shards[k].x, b.shards[k].y, b.shards[k].z]);
    this.soot(b.shards, p, b.box);
    const total = order.reduce((n, { s }) => n + s.verts.length, 0), used = b.skins.map(() => 0), tris: number[][] = b.skins.map(() => []);
    const verts = b.skins.map((_, m) => new Float32Array(b.shards.some((s) => s.tris[m].length) ? total : 0)), seat = new Int32Array(total / STRIDE);
    for (const { k, s, d } of order) {
      if (lost.has(k)) continue;
      // Куски чуть разошлись и перекосились: щели между ними и есть трещины.
      const near = Math.exp(-((d / reach) ** 2)), t = 0.0035 + 0.011 * near, a = (def.stays ? 0.004 : 0.008) + 0.045 * near;
      e.set((rnd() - 0.5) * a * 2, (rnd() - 0.5) * a * 2, (rnd() - 0.5) * a * 2); q.setFromEuler(e);
      const sx = s.x + (rnd() - 0.5) * t * 2, sy = s.y + (rnd() - 0.6) * t, sz = s.z + (rnd() - 0.5) * t * 2;
      b.skins.forEach((_, m) => {
        if (!s.tris[m].length) return;
        const out = verts[m], V = s.verts, list = tris[m];
        // seat — куда вершина куска попала в общем буфере, плюс один; ноль — ещё не переносили.
        seat.fill(0, 0, V.length / STRIDE);
        for (const j of s.tris[m]) {
          if (!seat[j]) {
            const o = j * STRIDE, to = used[m]; used[m] += STRIDE; seat[j] = used[m] / STRIDE;
            v.set(V[o], V[o + 1], V[o + 2]).applyQuaternion(q); n.set(V[o + 3], V[o + 4], V[o + 5]).applyQuaternion(q);
            out[to] = v.x + sx; out[to + 1] = v.y + sy; out[to + 2] = v.z + sz; out[to + 3] = n.x; out[to + 4] = n.y; out[to + 5] = n.z;
            for (let r = 6; r < STRIDE; r++) out[to + r] = V[o + r];
          }
          list.push(seat[j] - 1);
        }
      });
    }
    b.skins.forEach((id, m) => { if (tris[m].length) this.skins[id].patch.put(i, verts[m].subarray(0, used[m]), tris[m]); });
    if (b.shards.length) this.show(i, false, true);
    this.hurt.add(i);
    b.shards = b.shards.filter((_, k) => lost.has(k));
    return b;
  }

  /** Расколоть предмет, стоящий на карте. first — запомнить зёрна, чтобы потом он разлетелся по тем же трещинам. */
  private split(i: number, p: V3, first: boolean): Broken | null {
    const it = this.items[i], pl = this.o.map.props[i], def = breakable(pl.kind);
    if (!def) throw new Error(`PROP_NOT_BREAKABLE: предмет «${pl.kind}» с номером ${i} разбит, хотя в таблице прочности его нет`);
    const look = STUFF[def.stuff], { soup, skins, panes } = this.gather(i, !first, it.wound?.hit ?? p);
    let w = it.wound;
    if (!look.shards || !soup.tris.length) {
      // Робот целиком живой: трескаться у него нечему, но искрить и заедать он будет.
      if (first) it.wound = { hit: p, axes: [1, 1, 1], seeds: [], lost: [], next: 0, beat: 0 };
      return { stuff: def.stuff, shards: [], skins, box: soup.box, panes };
    }
    if (!w?.seeds.length) {
      soup.box.getSize(size);
      const long = size.x > size.z ? 0 : 2, big = Math.cbrt(Math.max(0.0004, size.x * size.y * size.z)), slim = 1 / look.grain;
      // Доска вдоль волокон держится, поперёк — ломается: куски длинные.
      const axes: [number, number, number] = size.y > size.x * 1.5 && size.y > size.z * 1.5 ? [1, slim, 1] : [long === 0 ? slim : 1, 1, long === 2 ? slim : 1];
      const count = Math.round(THREE.MathUtils.clamp(look.shards * (0.55 + big * 0.55), 5, 14)), close = Math.ceil(count * (def.stays || def.stuff === 'glass' ? 0.7 : 0.35));
      w = { hit: p, axes, seeds: sow(soup, count, close, p, axes, seeded(i + 11)), lost: [], next: 0, beat: 0 };
      if (first) it.wound = w;
    }
    // Живые узлы запечённым светом не красятся, и срезы такого предмета — тоже.
    const { cube, spans } = this.o.merger.of(i); c.set(look.cap);
    const cap: Cap | null = look.cut === 'hollow' ? null : { r: c.r, g: c.g, b: c.b, rough: cutRough(look.cut, look.rough), metal: look.metal, light: (x, y, z, out, o) => { if (spans.length) cube.at(x, y, z, out, o); else out.fill(1, o, o + 3); } };
    return { stuff: def.stuff, shards: fracture(soup, w.seeds, w.axes, cap), skins, box: soup.box, panes };
  }

  /** Треугольники предмета из общих буферов мира (и живых узлов) с уже запечённым светом. Экраны и лампы — погасшие. */
  private gather(i: number, withLive: boolean, hit: V3): { soup: Soup; skins: number[]; panes: THREE.Box3 | null } {
    const { spans, cube } = this.o.merger.of(i), kept = this.items[i].kept, verts: number[] = [], tris: number[] = [], skin: number[] = [], skins = [0], box = new THREE.Box3();
    let panes: THREE.Box3 | null = null;
    // У телевизора бьётся матрица, у вывески просто гаснет стекло.
    const broke = cutRough(breakable(this.o.map.props[i].kind)!.stuff === 'glass' ? 'sign' : 'screen', 0.12);
    const light = new Float32Array(3), local = (id: number) => { let k = skins.indexOf(id); if (k < 0) k = skins.push(id) - 1; return k; };
    for (const [k, s] of spans.entries()) {
      const a = s.geometry.attributes as Record<string, THREE.BufferAttribute>, P = a.position.array, N = a.normal.array, C = a.color.array, F = a.surf.array, U = a.uv.array, src = s.source as THREE.MeshStandardMaterial;
      if (src.transparent) { panes ??= new THREE.Box3(); for (let j = s.v0; j < s.v0 + s.verts; j++) panes.expandByPoint(v.fromArray(P, j * 3)); continue; }
      const dead = s.fold.glow, screen = !s.fold.tint, sampled = src.map && !s.fold.uv && !dead ? sampler(src.map) : null, art = !dead && !!src.map && !sampled, m = art ? local(this.skin(s.fold.material, src.map)) : 0, base = verts.length / STRIDE;
      for (let j = s.v0; j < s.v0 + s.verts; j++) {
        const x = P[j * 3], y = P[j * 3 + 1], z = P[j * 3 + 2]; let r = C[j * 3], g = C[j * 3 + 1], b = C[j * 3 + 2], rough = F[j * 2], metal = F[j * 2 + 1];
        if (dead) {
          cube.at(N[j * 3], N[j * 3 + 1], N[j * 3 + 2], light, 0);
          // Экран — чёрное стекло, лампа — мутный пластик своего цвета.
          const top = Math.max(1, r, g, b); if (screen) c.copy(DARK); else c.setRGB(r / top, g / top, b / top).lerp(DARK, 0.62);
          r = c.r * light[0]; g = c.g * light[1]; b = c.b * light[2]; rough = screen ? broke : 0.4; metal = 0;
        } else if (sampled) { sampled(U[j * 2], U[j * 2 + 1], c); r *= c.r; g *= c.g; b *= c.b; }
        let u = U[j * 2], w = U[j * 2 + 1];
        if (screen) { const nx = N[j * 3], nz = N[j * 3 + 2], l = Math.hypot(nx, nz) || 1; u = ((x - hit[0]) * nz - (z - hit[2]) * nx) / l; w = (y - hit[1]) / Math.max(0.3, l); }
        verts.push(x, y, z, N[j * 3], N[j * 3 + 1], N[j * 3 + 2], r, g, b, rough, metal, u, w); box.expandByPoint(v.set(x, y, z));
      }
      // Предмет уже может быть спрятан: тогда его индексы лежат в запаснике.
      const I = kept ? kept[k] : (s.geometry.index!.array as Uint32Array).subarray(s.i0, s.i0 + s.indices);
      for (let t = 0; t < I.length; t += 3) { tris.push(I[t] - s.v0 + base, I[t + 1] - s.v0 + base, I[t + 2] - s.v0 + base); skin.push(m); }
    }
    if (withLive) this.o.live.get(i)?.root?.traverse((o) => {
      const mesh = o as THREE.Mesh, src = mesh.material as THREE.MeshStandardMaterial;
      if (!mesh.isMesh || (mesh as THREE.InstancedMesh).isInstancedMesh || !src.isMeshStandardMaterial || src.transparent) return;
      const g = mesh.geometry, P = g.getAttribute('position'), N = g.getAttribute('normal'), U = g.getAttribute('uv'), sampled = src.map && U ? sampler(src.map) : null, base = verts.length / STRIDE;
      nm.getNormalMatrix(mesh.matrixWorld);
      for (let j = 0; j < P.count; j++) {
        v.fromBufferAttribute(P, j).applyMatrix4(mesh.matrixWorld); n.fromBufferAttribute(N, j).applyMatrix3(nm).normalize();
        if (sampled) sampled(U.getX(j), U.getY(j), c); else c.copy(src.color);
        verts.push(v.x, v.y, v.z, n.x, n.y, n.z, c.r, c.g, c.b, src.roughness, src.metalness, 0, 0); box.expandByPoint(v);
      }
      const I = g.index, count = I ? I.count : P.count;
      for (let t = 0; t < count; t += 3) { for (let r = 0; r < 3; r++) tris.push(base + (I ? I.getX(t + r) : t + r)); skin.push(0); }
    });
    if (box.isEmpty()) { const p = this.o.map.props[i], d = propDef(p.kind).size; box.set(v.set(p.x - d[0] / 2, p.y, p.z - d[2] / 2).clone(), n.set(p.x + d[0] / 2, p.y + d[1], p.z + d[2] / 2).clone()); }
    return { soup: { verts: Float32Array.from(verts), tris: Uint32Array.from(tris), skin: Uint8Array.from(skin), skins: skins.length, box }, skins, panes };
  }

  /** Копоть и пыль: темнее всего у места удара, дальше — пятнами. */
  private soot(shards: Shard[], p: V3, box: THREE.Box3): void {
    const r = 0.16 + box.getSize(size).length() * 0.2;
    for (const s of shards) for (let o = 0; o < s.verts.length; o += STRIDE) {
      const V = s.verts, x = V[o] + s.x, y = V[o + 1] + s.y, z = V[o + 2] + s.z, d = Math.hypot(x - p[0], y - p[1], z - p[2]) / r;
      const spots = Math.sin(x * 9.1 + z * 4.3) * Math.sin(y * 7.7 - x * 3.1) * Math.sin(z * 8.3 + y * 2.9), k = (1 - 0.62 * Math.exp(-d * d)) * (0.84 + 0.16 * spots);
      V[o + 6] *= k; V[o + 7] *= k; V[o + 8] *= k * 1.02; if (V[o + 9] < 0.9) V[o + 9] += 0.1 * (1 - k);
    }
  }

  /**
   * Показать или спрятать предмет во всех общих буферах. still — его непрозрачная часть, rest — стёкла, живые узлы и тени:
   * у побитого они остаются, а непрозрачное переехало в заплатку.
   */
  private show(i: number, still: boolean, rest = still): void {
    const it = this.items[i], { spans } = this.o.merger.of(i), live = this.o.live.get(i);
    it.kept ??= spans.map((s) => (s.geometry.index!.array as Uint32Array).slice(s.i0, s.i0 + s.indices));
    for (const [k, s] of spans.entries()) {
      const a = s.geometry.index!, idx = a.array as Uint32Array;
      if (s.source.transparent ? rest : still) idx.set(it.kept[k], s.i0); else idx.fill(0, s.i0, s.i0 + s.indices);
      a.addUpdateRange(s.i0, s.indices); a.needsUpdate = true;
    }
    if (still && rest) it.kept = null;
    if (live) { live.off = !rest; if (live.root) live.root.visible = rest; }
    this.o.contact.set(i, rest); this.o.casters.set(i, rest); this.o.refreshShadow();
  }

  update(dt: number, camera: THREE.Vector3): void {
    this.now += dt; this.eye.copy(camera);
    this.puffs.update(dt);
    for (const i of this.waiting) if (this.now >= this.items[i].wait) { this.waiting.delete(i); this.show(i, true); }
    this.spent = 0;
    while (this.jobs.length && this.spent < BUDGET) this.timed(this.jobs.shift()!.run);
    this.settle();
    for (const i of this.hurt) this.ail(i);
  }

  /** Побитая техника искрит и дымит, аквариум и кулер подтекают. */
  private ail(i: number): void {
    const w = this.items[i].wound!, kind = STUFF[breakable(this.o.map.props[i].kind)!.stuff].live;
    if (!kind || this.now < w.next) return;
    v.set(w.hit[0], w.hit[1], w.hit[2]);
    if (v.distanceTo(this.eye) > 24) { w.next = this.now + 1; return; }
    const floor = this.o.map.props[i].y;
    if (kind === 'leak') { this.puffs.drops(v, n.set(0, 0.2, 0), 2, 0.5, floor); w.next = this.now + 0.07; return; }
    // Дымок тянется ровно, искры — редкими очередями по два-три щелчка.
    if (w.beat <= 0) w.beat = 14 + Math.floor(Math.random() * 26);
    w.beat--;
    if (w.beat < 3) { this.puffs.sparks(v, up, 9, 2, floor); if (w.beat === 2) this.onSpark?.([v.x, v.y, v.z]); w.next = this.now + 0.08 + Math.random() * 0.12; return; }
    this.puffs.smoke(v, '#4a4760', 0.34); w.next = this.now + 0.12 + Math.random() * 0.16;
  }

  dispose(): void {
    for (const s of this.skins) { s.patch.dispose(); s.still.dispose(); s.flying.dispose(); }
    this.puffs.dispose();
  }
}

const mass = (s: Shard) => s.hx * s.hy * s.hz;
const textured = (m: THREE.Material) => { const s = m as THREE.MeshStandardMaterial; return !!s.map && !s.transparent && s.map.generateMipmaps !== false; };
function bones(g: THREE.BufferGeometry, who: Uint8Array): void {
  const w = new Uint8Array(who.length * 4); for (let i = 0; i < w.length; i += 4) w[i] = 255;
  g.setAttribute('skinIndex', new THREE.BufferAttribute(who, 1)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true));
}

/** Цвет палитры предметов в точке развёртки: кускам не нужна картинка, хватает цвета вершин. Палитра растёт, поэтому следим за её версией. */
const palettes = new Map<string, { version: number; data: Uint8ClampedArray; w: number; h: number }>();
function sampler(t: THREE.Texture): ((u: number, w: number, out: THREE.Color) => void) | null {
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
