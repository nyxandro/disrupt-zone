/**
 * Битая мебель глазами мира. Знает, что от каждого предмета осталось, прячет отлетевшее во всех общих буферах,
 * рисует распахнутые дверцы и треснувший каркас отдельной заплаткой, отдаёт куски для разлёта и возвращает всё на место.
 * Сам разлёт, звук и крошка — в shatter.ts, разбор модели на детали — в details.ts, куски — в carve.ts.
 */
import * as THREE from 'three';
import { GONE, breakable, type PropStage, type Stuff } from '../../shared/breakables';
import type { MapDef } from '../../shared/maps/types';
import { propDef, type AnyProp } from '../../shared/props';
import type { V3 } from '../../shared/protocol';
import type { World } from '../../shared/sim/world';
import { Carcass, Carcasses, KEEP, boxOf, massOf, put, sampler, soot, type Anchor, type Chunk, type Place, type Shift } from './carve';
import type { ContactShadows } from './contact';
import { withCuts } from './cutaway';
import { boxOfPart, holding, planOf, type Box, type Piece } from './details';
import { STRIDE } from './fracture';
import { LiveBits } from './livebits';
import { layout, Patch } from './patch';
import { FINISH, seeded, type Model } from './props/build';
import { Puffs } from './puffs';
import type { StaticMerger } from './statics';
import { STUFF } from './stuff';
import { speckle, tonesOf } from './tones';

/** Живая часть предмета: узлы, которые мир обновляет каждый кадр. */
export interface LivePart { root: THREE.Object3D | null; /** Предмет разбит или ещё не вернулся. */ off?: boolean; /** Побит: работает рывками. */ hurt?: boolean }
export interface Casters { /** Тень предмета: вся, никакой или по габариту остатка. */ set(prop: number, on: boolean, rest?: THREE.Box3): void }
export interface Wares { map: MapDef; world: World; merger: StaticMerger; contact: ContactShadows; casters: Casters; live: ReadonlyMap<number, LivePart>; models: readonly (Model | null)[]; refreshShadow(): void }

/** Что отлетело за одно событие. */
export interface Broken {
  stuff: Stuff; chunks: Chunk[];
  /** С какого этапа и на какой перешёл предмет. */
  from: PropStage; to: PropStage;
  /** Габарит предмета в мире. */
  box: THREE.Box3;
  /** Разбившиеся стёкла и выплеснувшаяся вода: их габарит, если они были. */
  panes: THREE.Box3 | null;
  /** Где держались отлетевшие детали: следы от пуль на них повисли бы в воздухе. */
  torn: THREE.Box3[];
  /** Чем красить его крошку, если у вещества нет своего цвета: первый — главный. */
  tones: readonly string[] | null;
}
/** Что под пулей: насколько далеко ближайшая деталь, какого она цвета и чем отделана. */
export interface Touched { near: number; color: THREE.Color; finish: 'metal' | 'soft' | 'leaf' | 'plastic' }

interface Item {
  stage: PropStage; body: Carcass | null; hit: V3;
  /** Отлетевшие детали и осколки каркаса; приоткрытые дверцы и насколько. */
  gone: Set<number>; lost: Set<number>; open: Map<number, number>;
  /** Каркас треснул и рисуется заплаткой. */
  cracked: boolean;
  /** Колёса отлетели, и кузов лёг на землю: на сколько он опустился, м. */
  sink: number;
  bits: LiveBits | null; anchor: Anchor | null;
  /** До какого мгновения ждать, пока соберётся. */
  wait: number;
  /** Запомненные индексы отрезков и какие детали сейчас видны. */
  kept: Uint32Array[] | null; seen: Uint8Array | null;
  next: number; beat: number;
}

/** Дальше стольких метров разлёт не показываем: предмет просто меняется, глазом там не разобрать. */
const RANGE = 42;
/** Сколько миллисекунд за кадр тратим на раскол: взрыв посреди офиса ломает десяток предметов разом, остальные рассыплются в следующих кадрах. */
const BUDGET = 4;
/** Разлёт целиком на части не делится и сам стоит несколько миллисекунд: начинаем его, только если в этом кадре ещё почти ничего не делали. */
const FRESH = 1.5;
/**
 * Колем впрок, пока кадр свободен: столько ближайших видов не дальше стольких метров, список пересматриваем раз в столько секунд.
 * Тогда к первому выстрелу по предмету он уже разобран. Видов вдвое меньше запаса, чтобы готовое не вытесняло друг друга.
 */
const AHEAD = KEEP / 2, AROUND = 14, LOOK = 0.4;
/** Больше кусков от одного предмета за раз не летит: самая мелочь уходит в крошку. */
const FLY = 14;
/** Какая доля каркаса осыпается к этапам 1–3: у подвижного и у прикрученного. */
const SHED = [0, 0.07, 0.12, 0.5] as const, SHED_FIXED = [0, 0.04, 0.1, 0.33] as const;
/** Какая доля живых частей слетает к этапам 1–4. */
const TEAR = [0, 0.2, 0.55, 0.85, 1] as const, TEAR_FIXED = [0, 0, 0.34, 0.6, 0.6] as const;
let left = 10;
const tried = new Set<string>();
const v = new THREE.Vector3(), n = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), tone = new THREE.Color();

/** Брусок по габариту детали: восемь углов, без граней. Наклейке даём толщину: из плоского многоугольника физика тела не соберёт. */
const brick = (b: Box): Chunk => {
  const h = [0, 1, 2].map((k) => Math.max(0.008, (b[k + 3] - b[k]) / 2)), verts = new Float32Array(8 * STRIDE);
  for (let n = 0; n < 8; n++) for (let k = 0; k < 3; k++) verts[n * STRIDE + k] = (n >> k) & 1 ? h[k] : -h[k];
  return { x: mid(b, 0), y: mid(b, 1), z: mid(b, 2), hx: h[0], hy: h[1], hz: h[2], verts, faces: [] };
};

export class Breakage {
  readonly group = new THREE.Group();
  readonly puffs = new Puffs();
  /** Доля кусков и частиц по качеству графики. */
  set detail(k: number) { this.puffs.amount = k; this.fly = Math.round(FLY * Math.max(0.5, k)); }
  /** Сколько содержимого высыпать: на слабых настройках меньше. */
  get plenty(): number { return Math.max(0.4, this.puffs.amount); }
  private fly = FLY;
  /** Кто озвучит искры побитой техники: задаёт первый же разбор события. */
  onSpark: ((at: V3) => void) | null = null;
  /** Предмет снова целый, без события: физике пора вернуть ему прежние блоки. */
  onHeal: ((i: number) => void) | null = null;
  private readonly items: Item[];
  /** На ком что-то стоит: верх у такого держится, пока держится он сам. */
  private readonly bears = new Set<number>();
  /** Материалы кусков: [0] — без картинки. Для летящих — отдельные копии: у них своя программа видеокарты. */
  private readonly skins: { still: THREE.Material; flying: THREE.Material; patch: Patch }[] = [];
  private readonly skinOf = new Map<string, number>();
  private readonly bodies: Carcasses;
  /** Габариты деталей по видам предметов: пули спрашивают о них и там, где ничего не сломано. */
  private readonly boxes = new Map<string, Box[]>();
  /** Стадии, о которых сообщило состояние комнаты. Применяем в конце кадра: вдруг это же событие уже разбирает shatter.ts, и красиво. */
  private readonly want = new Map<number, PropStage>();
  private readonly hurt = new Set<number>();
  private readonly waiting = new Set<number>();
  /** Разборы событий, которым не хватило времени в своём кадре, и раскол под них. run делает один кусочек и говорит, закончено ли. */
  private readonly jobs: { i: number; run: () => boolean; /** Разлёт, а не кусочек раскола. */ long?: true }[] = [];
  /** Главные цвета предметов, у которых крошка своего цвета. */
  private readonly tones = new Map<string, readonly string[]>();
  /** Что колем впрок и когда снова оглядеться. */
  private coming: Carcass[] = [];
  private look = 0;
  private spent = 0;
  private now = 0;
  private readonly eye = new THREE.Vector3();

  constructor(private readonly o: Wares) {
    this.group.name = 'breakage';
    this.items = o.map.props.map(() => ({ stage: 0, body: null, hit: [0, 0, 0], gone: new Set(), lost: new Set(), open: new Map(), cracked: false, sink: 0, bits: null, anchor: null, wait: 0, kept: null, seen: null, next: 0, beat: 0 }));
    for (const [i, p] of o.map.props.entries()) {
      const d = propDef(p.kind), r = Math.max(d.size[0], d.size[2]) / 2;
      if (d.solid && (o.map.props.some((q, j) => j !== i && Math.abs(q.y - p.y - d.size[1]) < 0.13 && Math.hypot(q.x - p.x, q.z - p.z) < r) || o.map.pickups.some((q) => Math.abs(q.y - p.y - d.size[1]) < 0.13 && Math.hypot(q.x - p.x, q.z - p.z) < r))) this.bears.add(i);
    }
    this.skin(null, null);
    for (const [i, p] of o.map.props.entries()) if (breakable(p.kind)) for (const { source, fold } of o.merger.of(i).spans) {
      const { map } = source as THREE.MeshStandardMaterial;
      // Чтение палитры с холста ждёт видеокарту: делаем его сейчас, под экраном загрузки, а не на первом же разбитом мониторе.
      if (textured(source)) this.skin(fold.material, map); else if (map) sampler(map);
    }
    for (const [i, p] of o.map.props.entries()) {
      const d = ruins(p.kind), own = d && STUFF[d.stuff].own, m = o.models[i];
      if (own && m?.parts.length && !this.tones.has(m.key)) this.tones.set(m.key, speckle(tonesOf(m, own === 'gloss')));
    }
    this.bodies = new Carcasses((m) => {
      const d = breakable(m.key.slice(0, m.key.lastIndexOf('|')) as never)!;
      return new Carcass(m, planOf(m, d.stays === true, propDef(m.key.slice(0, m.key.lastIndexOf('|')) as never).wall === true), d.stuff, d.stays === true, { fold: (x) => o.merger.skin(x), skin: (x) => this.skin(o.merger.skin(x).material, x.map) }, this.tones.get(m.key)?.[0]);
    });
    this.group.add(this.puffs.mesh);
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

  /**
   * Первые расколы браузер выполняет ещё не разогнанным кодом, вшестеро медленнее: разминаемся до боя, на предметах разных видов.
   * Проходим весь путь от удара до починки, кадр между ними не рисуется. За вызов — один предмет; false — размялись.
   */
  limber(): boolean {
    const { props } = this.o.map, i = left > 0 ? props.findIndex((p, k) => !tried.has(p.kind) && ruins(p.kind) && this.o.models[k]?.parts.length && !this.items[k].stage && !this.want.has(k)) : -1;
    if (i < 0) return false;
    const p = props[i], at: V3 = [p.x, p.y + propDef(p.kind).size[1] * 0.6, p.z];
    tried.add(p.kind); left--;
    while (!this.body(i)!.step());
    const { shards } = this.items[i].body!;
    if (shards.length) this.bundle(shards.slice(0, FLY).map((k) => put(k, this.place(i)))).geometry.dispose();
    for (const s of breakable(p.kind)!.stays ? [1, 2, 3] as const : [1, 2, 3, GONE] as const) { this.hit(i, s, at); this.rest(i); }
    this.heal(i);
    return true;
  }

  /** Видно ли отсюда, что там сломалось. */
  near(p: THREE.Vector3): boolean { return this.eye.distanceTo(p) <= RANGE; }
  private far(i: number): boolean { const p = this.o.map.props[i]; return !this.near(v.set(p.x, p.y, p.z)); }
  private place(i: number): Place { const p = this.o.map.props[i], { cube, spans } = this.o.merger.of(i); return { x: p.x, y: p.y - this.items[i].sink, z: p.z, yaw: (p.rot ?? 0) * (Math.PI / 2) + (p.yaw ?? 0), cube: spans.length ? cube : null }; }
  private body(i: number): Carcass | null { const m = this.o.models[i]; return m && m.parts.length ? (this.items[i].body ??= this.bodies.of(m)) : null; }
  /** Точка мира в координатах модели. */
  private inside(i: number, p: V3): V3 { const a = this.place(i), c = Math.cos(a.yaw), s = Math.sin(a.yaw), x = p[0] - a.x, z = p[2] - a.z; return [x * c - z * s, p[1] - a.y, x * s + z * c]; }
  private outside(i: number, b: Box): THREE.Box3 {
    const a = this.place(i), c = Math.cos(a.yaw), s = Math.sin(a.yaw), out = new THREE.Box3();
    for (let k = 0; k < 8; k++) { const x = b[k & 1 ? 3 : 0], y = b[k & 2 ? 4 : 1], z = b[k & 4 ? 5 : 2]; out.expandByPoint(v.set(a.x + x * c + z * s, a.y + y, a.z + z * c - x * s)); }
    return out;
  }
  /** За что держится: пол, стена или потолок. Узнаём у самого мира, один раз на предмет. */
  private anchor(i: number): Anchor {
    const it = this.items[i]; if (it.anchor) return it.anchor;
    const p = this.o.map.props[i], d = propDef(p.kind), solid = (y: number, dy: number) => this.o.world.ray(p.x, y, p.z, 0, dy, 0, 0.35, true);
    return (it.anchor = d.wall ? 'wall' : solid(p.y + 0.1, -1) || solid(p.y + 0.02, -1) ? 'floor' : solid(p.y + d.size[1] - 0.1, 1) ? 'top' : p.y < 0.05 ? 'floor' : 'free');
  }

  /** Что надо доделать с моделью, прежде чем предмет перейдёт на этап; null — всё уже есть. */
  private prep(i: number, stage: PropStage): (() => boolean) | null {
    const from = this.items[i].stage;
    // Издали разлёта не видно, а чинится издали и без кусков.
    if (((stage === GONE || !stage) && this.far(i)) || (!stage && !from)) return null;
    const body = this.body(i), touch = stage > 0 && stage < GONE;
    // Цельный каркас не трескается: осколки ему нужны только к разлёту, поэтому до третьего этапа его не трогаем.
    return !body || body.ready || (body.plan.whole && touch && stage < 3) ? null : () => body.step(touch);
  }
  /** Разобрать событие сейчас или, если этот кадр уже занят расколом, в ближайший свободный. */
  queue(i: number, stage: PropStage, run: () => void): void {
    this.want.delete(i);
    const work = this.prep(i, stage), prep = work ? [{ i, run: work }] : [];
    // Первый раскол вида растягивается на несколько кадров, разлёт — за ним. На первом этапе каркас ещё цел, и колем его впрок.
    const early = stage === 1 && (this.items[i].body?.plan.pieces.length ?? 0) > 0;
    if (!early) this.jobs.push(...prep);
    if (this.spent < FRESH && !this.jobs.length) this.timed(run); else this.jobs.push({ i, run: () => { run(); return true; }, long: true });
    if (early) this.jobs.push(...prep);
  }
  private timed(run: () => void): void { const t = performance.now(); run(); this.spent += performance.now() - t; }

  /** Состояние из комнаты: без анимации, как есть. Если о том же придёт событие, оно окажется важнее. */
  set(i: number, stage: PropStage): void {
    if (!this.items[i]) throw new Error(`PROP_UNKNOWN: предмета с номером ${i} на карте нет`);
    this.want.set(i, stage);
  }
  private settle(): void {
    for (const [i, stage] of this.want) {
      if (this.jobs.some((j) => j.i === i) || (stage > 0 && this.spent >= BUDGET)) continue;
      const it = this.items[i], p = this.o.map.props[i];
      // Вошедшему посреди боя достаётся сразу десяток побитых предметов: их каркасы тоже колем по кусочкам.
      const work = stage && stage < GONE ? this.prep(i, stage) : null;
      if (work && it.stage !== stage) { this.jobs.push({ i, run: work }); continue; }
      this.want.delete(i);
      if (it.stage === stage) continue;
      this.timed(() => { if (stage < it.stage) this.heal(i); if (stage) this.hit(i, stage, [p.x, p.y + propDef(p.kind).size[1] * 0.7, p.z], false); });
    }
  }

  /** Перевести предмет на этап; возвращает всё, что с него слетело. Пропущенные этапы проходятся по порядку. fly — куски понадобятся. */
  hit(i: number, stage: PropStage, p: V3, fly = true): Broken | null {
    const it = this.items[i], def = breakable(this.o.map.props[i].kind);
    if (!def) throw new Error(`PROP_NOT_BREAKABLE: предмет «${this.o.map.props[i].kind}» с номером ${i} разбит, хотя в таблице прочности его нет`);
    if (this.waiting.has(i)) this.heal(i);
    if (stage <= it.stage) return null;
    const live = this.o.live.get(i), body = this.body(i), from = it.stage, spot = this.inside(i, p), far = !fly || this.far(i), at = this.place(i), out: Broken = { stuff: def.stuff, chunks: [], from, to: stage, box: body ? this.outside(i, body.plan.box) : this.bulk(i), panes: null, torn: [], tones: this.tones.get(this.o.models[i]?.key ?? '') ?? null };
    if (!from) it.hit = p;
    if (live?.root) it.bits ??= new LiveBits(live.root, !body);
    const fall = (k: Chunk, where: Box) => { out.torn.push(this.outside(i, where)); if (k.faces.length && !far) out.chunks.push(put(k, at)); };
    const drop = (q: Piece) => {
      if (it.gone.has(q.id)) return;
      it.gone.add(q.id);
      const open = it.open.get(q.id); it.open.delete(q.id);
      const bit = body!.bit(q);
      if (q.pane || !bit.faces.length) { (out.panes ??= new THREE.Box3()).union(this.outside(i, q.box)); out.torn.push(this.outside(i, q.box)); return; }
      if (open && !far) { out.torn.push(this.outside(i, q.box)); out.chunks.push(put(bit, at, swung(q, bit, open))); } else fall(bit, q.box);
    };
    const shed = (share: number, s: number) => {
      const list = body!.shards, all = list.reduce((m, k) => m + massOf(k), 0), b = body!.plan.box, tall = Math.max(0.05, b[4] - b[1]), wide = Math.hypot(b[3] - b[0], tall, b[5] - b[2]), root = this.anchor(i);
      // Сверху и ближе к удару осыпается первым; висящее — снизу.
      const worth = (k: Chunk) => (s < 3 || root === 'wall' || root === 'free' ? 0 : ((root === 'top' ? b[4] - k.y : k.y - b[1]) / tall) * 0.9) - Math.hypot(k.x - spot[0], k.y - spot[1], k.z - spot[2]) / wide;
      let took = [...it.lost].reduce((m, k) => m + massOf(list[k]), 0);
      // Пока сверху что-то стоит, столешница под ним не осыпается.
      const deck = this.bears.has(i) && (s < 3 || def.stays), order = list.map((k, j) => ({ k, j })).filter((x) => !it.lost.has(x.j) && !(deck && x.k.y + x.k.hy > b[4] - 0.03)).sort((x, y) => worth(y.k) - worth(x.k)), go = new Set(it.lost);
      const falls = () => { const held = body!.held(go, root); return held.size ? list.flatMap((_, j) => (held.has(j) ? [] : [j])) : [...go]; };
      for (const { k, j } of order) {
        if (go.size >= list.length - 1 || took >= all * share) break;
        if (go.has(j) || (s < 3 && took + massOf(k) > all * share * 1.35)) continue;
        go.add(j);
        if (!def.stays) { took += massOf(k); continue; }
        // Кусок, на котором держится всё остальное, у прикрученного не выбиваем: иначе одна пуля роняла бы весь остов.
        const down = falls(), sum = down.reduce((m, n) => m + massOf(list[n]), 0);
        if (sum > all * share * 1.35) go.delete(j); else { took = sum; for (const n of down) go.add(n); }
      }
      // Что осталось без опоры, падает вместе с остальным; но хоть что-то от предмета стоять обязано.
      for (const j of falls()) go.add(j);
      for (const j of go) if (!it.lost.has(j)) { it.lost.add(j); fall(list[j], boxOf(list[j])); }
    };
    for (let s = from + 1; s <= stage; s++) {
      if (it.bits) for (const k of it.bits.tear((def.stays ? TEAR_FIXED : TEAR)[s])) if (!far) out.chunks.push(k);
      if (!body) continue;
      const { pieces } = body.plan, near = (q: Piece) => Math.hypot(mid(q.box, 0) - spot[0], mid(q.box, 1) - spot[1], mid(q.box, 2) - spot[2]);
      if (s === 1) {
        const small = pieces.filter((q) => q.at === 1).sort((a, b) => near(a) - near(b)), count = Math.min(this.fly, Math.max(2, Math.ceil(small.length * 0.45)));
        small.slice(0, count).forEach(drop);
        const doors = pieces.filter((q) => q.swing && q.at === 2 && !it.gone.has(q.id)).sort((a, b) => near(a) - near(b)), rnd = seeded(i + 3);
        doors.slice(0, Math.ceil(doors.length * 0.34)).forEach((q, k) => it.open.set(q.id, (k ? 0.4 : 0.75) + rnd() * 0.3));
      } else for (const q of pieces) if (q.at <= s) drop(q);
      // Из-под чего выбили опору, то падает тоже.
      const held = holding(pieces, (q) => !it.gone.has(q.id));
      for (const q of pieces) if (!it.gone.has(q.id) && !held.has(q.id)) drop(q);
      // Разлетается всё сразу: осыпать каркас по этапам уже незачем.
      if (stage === GONE && s < GONE) continue;
      // Издали разлёта не видно, и колоть каркас незачем.
      if (s === GONE) { if (!far) body.shards.forEach((k, j) => { if (!it.lost.has(j)) fall(k, boxOf(k)); }); continue; }
      // Нечему было слететь — осыпается сам каркас: ни один этап не проходит незаметно.
      if (body.plan.whole) continue;
      if (s > 1 || (it.gone.size < 1 && it.open.size < 1 && !it.bits?.count)) { it.cracked = body.shards.length > 1; if (it.cracked) shed((def.stays ? SHED_FIXED : SHED)[s], s); }
    }
    // Всё, на чём предмет стоял, отлетело, а сам каркас земли не касается: кузов ложится на брюхо.
    if (body && it.cracked && !def.stays && !it.sink && body.plan.low > body.plan.box[1] + 0.05 && this.anchor(i) === 'floor' && !body.plan.pieces.some((q) => !it.gone.has(q.id) && q.box[1] < body.plan.box[1] + 0.03)) it.sink = body.plan.low - body.plan.box[1];
    it.stage = stage; it.next = 0; it.beat = 0;
    if (live) live.hurt = stage < GONE;
    if (stage === GONE) { this.hurt.delete(i); this.show(i, false); } else { this.hurt.add(i); this.redraw(i); }
    if (out.chunks.length) {
      if (out.chunks.length > this.fly) out.chunks = out.chunks.sort((x, y) => massOf(y) - massOf(x)).slice(0, this.fly);
      soot(out.chunks, p, 0.16 + out.box.getSize(v).length() * 0.2);
    }
    return out;
  }
  /** Габарит предмета, который весь живой. */
  private bulk(i: number): THREE.Box3 { const p = this.o.map.props[i], [w, h, d] = propDef(p.kind).size; return new THREE.Box3(new THREE.Vector3(p.x - w / 2, p.y, p.z - d / 2), new THREE.Vector3(p.x + w / 2, p.y + h, p.z + d / 2)); }

  /** Возвращается через seconds; куски — чтобы собрать его из них. */
  rise(i: number, seconds: number): Broken | null {
    const it = this.items[i], body = it.body; it.sink = 0;
    if (it.stage === 0) return null;
    const far = this.far(i), at = this.place(i), def = breakable(this.o.map.props[i].kind)!, chunks: Chunk[] = [], from = it.stage;
    if (!far && body) {
      const all = from === GONE;
      for (const q of body.plan.pieces) if ((all || it.gone.has(q.id)) && !q.pane) { const b = body.bit(q); if (b.faces.length) chunks.push(put(b, at)); }
      if (all || it.lost.size) body.shards.forEach((k, j) => { if (all || it.lost.has(j)) chunks.push(put(k, at)); });
    }
    const box = body ? this.outside(i, body.plan.box) : this.bulk(i);
    if (chunks.length) { it.stage = 0; it.wait = this.now + seconds; this.waiting.add(i); this.hurt.delete(i); } else this.heal(i);
    return { stuff: def.stuff, chunks: chunks.sort((x, y) => massOf(y) - massOf(x)).slice(0, this.fly), from, to: 0, box, panes: null, torn: [], tones: null };
  }
  /** Целый, как в начале. */
  private heal(i: number): void {
    const it = this.items[i], live = this.o.live.get(i);
    it.stage = 0; it.gone.clear(); it.lost.clear(); it.open.clear(); it.cracked = false; it.body = null; it.sink = it.wait = 0;
    this.waiting.delete(i); this.hurt.delete(i); it.bits?.restore();
    if (live) live.hurt = false;
    for (const s of this.skins) s.patch.drop(i);
    this.show(i, true); this.onHeal?.(i);
  }

  /** От чего теперь отскакивают обломки: у треснувшего предмета — от того, что осталось, а не от всего прежнего габарита. null — цел. */
  rest(i: number): Chunk[] | null {
    const it = this.items[i];
    if (!it.body || it.stage === 0 || it.stage === GONE) return null;
    const at = this.place(i), { plan, model } = it.body;
    // Пока каркас не раскололся, держат брусья его деталей, а не весь габарит: иначе слетевший мешок и груз со стеллажа повисли бы на невидимом коробе.
    if (plan.whole || !it.cracked) return [...plan.frame.map((k) => boxOfPart(model, k)), ...plan.pieces.flatMap((q) => (it.gone.has(q.id) || it.open.has(q.id) || q.pane ? [] : [q.box]))].map((b) => put(brick(b), at));
    return it.body.shards.flatMap((k, j) => (it.lost.has(j) ? [] : [put(k, at)]));
  }

  /** Общая сетка кусков: номер куска — в skinIndex. */
  bundle(list: readonly Chunk[]): { geometry: THREE.BufferGeometry; materials: THREE.Material[] } {
    const total = list.reduce((s, x) => s + x.verts.length, 0), verts = new Float32Array(total), who = new Uint8Array(total / STRIDE), idx: number[] = [], g = new THREE.BufferGeometry(), materials: THREE.Material[] = [];
    let o = 0;
    const base = list.map((s, k) => { const at = o / STRIDE; verts.set(s.verts, o); who.fill(k, at, at + s.verts.length / STRIDE); o += s.verts.length; return at; });
    this.skins.forEach((skin, id) => {
      const from = idx.length;
      list.forEach((s, j) => { for (const f of s.faces) if (f.skin === id) for (const t of f.idx) idx.push(t + base[j]); });
      if (idx.length > from) { g.addGroup(from, idx.length - from, materials.length); materials.push(skin.flying); }
    });
    layout(g, new THREE.InterleavedBuffer(verts, STRIDE)); bones(g, who); g.setIndex(idx);
    return { geometry: g, materials };
  }

  // ───────────── что от предмета видно ─────────────

  /** Перерисовать побитый предмет: отлетевшее спрятать, остальное показать как есть, распахнутое и треснувшее — заплаткой. */
  private redraw(i: number): void {
    const it = this.items[i], body = it.body;
    if (!body) return;
    const { plan } = body, at = this.place(i), list: Chunk[] = [], rnd = seeded(i * 7 + 3), hit = this.inside(i, it.hit), size = Math.hypot(plan.box[3] - plan.box[0], plan.box[4] - plan.box[1], plan.box[5] - plan.box[2]), reach = Math.max(0.12, size * 0.3), rest = new THREE.Box3(), stays = breakable(this.o.map.props[i].kind)!.stays;
    if (!it.cracked) for (const q of plan.pieces) if (q.cavity && (it.gone.has(q.id) || it.open.has(q.id))) list.push(put(body.hole(q), at));
    for (const [id, k] of it.open) { const q = plan.pieces[id], b = body.bit(q); list.push(put(b, at, swung(q, b, k))); }
    // Осевший предмет переезжает в заплатку целиком: в общих буферах мира его не сдвинуть.
    if (it.sink) for (const q of plan.pieces) if (!it.gone.has(q.id) && !it.open.has(q.id)) list.push(put(body.bit(q), at));
    if (it.cracked) body.shards.forEach((s, j) => {
      if (it.lost.has(j)) return;
      // Куски чуть разошлись и перекосились: щели между ними и есть трещины. К третьему этапу всё заметно покосилось.
      const near = Math.exp(-((Math.hypot(s.x - hit[0], s.y - hit[1], s.z - hit[2]) / reach) ** 2)), lean = stays ? 0.4 : it.stage === 3 ? 2.1 : 1, t = (0.0035 + 0.011 * near) * lean, a = (0.007 + 0.04 * near) * lean, high = Math.min(1, (s.y - plan.box[1]) / 0.5);
      list.push(put(s, at, { dx: (rnd() - 0.5) * t * 2, dy: (rnd() - 0.6) * t * high, dz: (rnd() - 0.5) * t * 2, rx: (rnd() - 0.5) * a * 2, ry: (rnd() - 0.5) * a * 2, rz: (rnd() - 0.5) * a * 2 }));
      rest.expandByPoint(v.set(list.at(-1)!.x - list.at(-1)!.hx, list.at(-1)!.y - list.at(-1)!.hy, list.at(-1)!.z - list.at(-1)!.hz)); rest.expandByPoint(v.set(list.at(-1)!.x + list.at(-1)!.hx, list.at(-1)!.y + list.at(-1)!.hy, list.at(-1)!.z + list.at(-1)!.hz));
    });
    soot(list, it.hit, 0.16 + size * 0.2, it.cracked ? 0.62 : 0.4);
    this.lay(i, list);
    this.mask(i);
    if (it.stage === 3 && !rest.isEmpty()) { this.o.casters.set(i, true, rest); this.o.refreshShadow(); }
  }
  /** Сложить куски в заплатки по материалам. */
  private lay(i: number, list: readonly Chunk[]): void {
    this.skins.forEach((skin, id) => {
      const mine = list.flatMap((k) => k.faces.filter((f) => f.skin === id).map((f) => ({ k, f })));
      if (!mine.length) { skin.patch.drop(i); return; }
      const verts = new Float32Array(mine.reduce((s, { k }) => s + k.verts.length, 0)), idx: number[] = []; let used = 0;
      for (const { k, f } of mine) {
        const seat = new Int32Array(k.verts.length / STRIDE), V = k.verts;
        for (const j of f.idx) {
          if (!seat[j]) { const o = j * STRIDE, to = used; used += STRIDE; seat[j] = used / STRIDE; verts[to] = V[o] + k.x; verts[to + 1] = V[o + 1] + k.y; verts[to + 2] = V[o + 2] + k.z; for (let r = 3; r < STRIDE; r++) verts[to + r] = V[o + r]; }
          idx.push(seat[j] - 1);
        }
      }
      skin.patch.put(i, verts.subarray(0, used), idx);
    });
  }
  /** Показать и спрятать детали предмета в общих буферах мира: меняются только отрезки тех, с кем что-то случилось. */
  private mask(i: number): void {
    const it = this.items[i], model = this.o.models[i], { spans } = this.o.merger.of(i), { plan } = it.body!;
    it.kept ??= spans.map((s) => (s.geometry.index!.array as Uint32Array).slice(s.i0, s.i0 + s.indices));
    it.seen ??= new Uint8Array(model!.parts.length).fill(1);
    model!.parts.forEach((p, k) => {
      const id = plan.owner[k], on = id >= 0 ? !it.gone.has(id) && !it.open.has(id) && !it.sink : !it.cracked;
      if ((it.seen![k] === 1) === on) return;
      it.seen![k] = on ? 1 : 0;
      const from = model!.baked[p.mesh].geometry, n = spans.findIndex((s) => s.from === from), s = spans[n]; if (!s) return;
      const a = s.geometry.index!, idx = a.array as Uint32Array, o = s.i0 + p.i0;
      if (on) idx.set(it.kept![n].subarray(p.i0, p.i0 + p.indices), o); else idx.fill(0, o, o + p.indices);
      a.addUpdateRange(o, p.indices); a.needsUpdate = true;
    });
  }
  /** Показать предмет целым или убрать совсем, вместе с тенями и живыми узлами. */
  private show(i: number, on: boolean): void {
    const it = this.items[i], { spans } = this.o.merger.of(i), live = this.o.live.get(i);
    it.kept ??= spans.map((s) => (s.geometry.index!.array as Uint32Array).slice(s.i0, s.i0 + s.indices));
    for (const [k, s] of spans.entries()) {
      const a = s.geometry.index!, idx = a.array as Uint32Array;
      if (on) idx.set(it.kept[k], s.i0); else idx.fill(0, s.i0, s.i0 + s.indices);
      a.addUpdateRange(s.i0, s.indices); a.needsUpdate = true;
    }
    if (on) it.kept = it.seen = null; else for (const s of this.skins) s.patch.drop(i);
    if (live) { live.off = !on; if (live.root) live.root.visible = on; }
    this.o.contact.set(i, on); this.o.casters.set(i, on); this.o.refreshShadow();
  }

  /** Что под точкой p: пуля упирается в прямоугольник предмета, а деталь там может уже отлететь или не быть вовсе. null — предмет целиком живой. */
  touch(i: number, p: V3): Touched | null {
    const it = this.items[i], m = this.o.models[i], plan = it.body?.plan;
    if (!m || !m.parts.length) return null;
    let boxes = this.boxes.get(m.key); if (!boxes) this.boxes.set(m.key, (boxes = m.parts.map((_, k) => boxOfPart(m, k))));
    const [x, y, z] = this.inside(i, p), off = (b: Box) => Math.max(b[0] - x, x - b[3], b[1] - y, y - b[4], b[2] - z, z - b[5], -0.01);
    let best = -1, near = Infinity;
    for (const [k, b] of boxes.entries()) { const id = plan ? plan.owner[k] : -1; if (id >= 0 && it.gone.has(id)) continue; const d = off(b); if (d < near) { near = d; best = k; } }
    if (best < 0) return null;
    if (it.cracked && plan!.owner[best] < 0) near = Math.min(...it.body!.shards.map((s, j) => (it.lost.has(j) ? Infinity : off(boxOf(s)))));
    const part = m.parts[best], { geometry, material } = m.baked[part.mesh], src = material as THREE.MeshStandardMaterial, pick = src.map ? sampler(src.map) : null, U = geometry.getAttribute('uv');
    if (pick) { pick(U.getX(part.v0), U.getY(part.v0), tone); tone.multiply(src.color); } else if (src.map) tone.setRGB(0.5, 0.5, 0.5); else tone.copy(src.color);
    return { near, color: tone, finish: src === FINISH.metal ? 'metal' : src === FINISH.soft ? 'soft' : src === FINISH.leaf ? 'leaf' : 'plastic' };
  }

  update(dt: number, camera: THREE.Vector3): void {
    this.now += dt; this.eye.copy(camera);
    this.puffs.update(dt);
    for (const i of this.waiting) if (this.now >= this.items[i].wait) this.heal(i);
    // Время, потраченное на события до этого места, тоже из этого кадра.
    while (this.jobs.length && this.spent < (this.jobs[0].long ? FRESH : BUDGET)) { const j = this.jobs.shift()!; this.timed(() => { if (!j.run()) this.jobs.unshift(j); }); }
    this.settle();
    if (!this.jobs.length && this.spent === 0) this.ahead();
    this.spent = 0;
    for (const i of this.hurt) { this.items[i].bits?.hold(); this.ail(i); }
  }

  /** В спокойном кадре готовим впрок то, что стоит рядом: по миллисекунде за раз. */
  private ahead(): void {
    if (this.now >= this.look) {
      this.look = this.now + LOOK;
      const { props } = this.o.map, seen = new Set<string>(), gap = (i: number) => Math.hypot(props[i].x - this.eye.x, (props[i].y - this.eye.y) * 1.5, props[i].z - this.eye.z);
      const list = props.flatMap((p, i) => { const m = this.o.models[i], d = gap(i); return d < AROUND && m?.parts.length && ruins(p.kind) ? [{ m, d }] : []; }).sort((a, b) => a.d - b.d);
      this.coming = [];
      for (const { m } of list) { if (seen.size >= AHEAD) break; if (seen.has(m.key)) continue; seen.add(m.key); const k = this.bodies.of(m); if (!k.ready) this.coming.push(k); }
    }
    if (this.coming.length && this.coming[0].step()) this.coming.shift();
  }

  /** Побитая техника искрит и дымит, аквариум и кулер подтекают. Чем дальше зашло, тем гуще. */
  private ail(i: number): void {
    const w = this.items[i], kind = STUFF[breakable(this.o.map.props[i].kind)!.stuff].live;
    if (!kind || this.now < w.next) return;
    v.set(w.hit[0], w.hit[1], w.hit[2]);
    if (v.distanceTo(this.eye) > 24) { w.next = this.now + 1; return; }
    const floor = this.o.map.props[i].y;
    if (kind === 'leak') { this.puffs.drops(v, n.set(0, 0.2, 0), 1 + w.stage, 0.5, floor); w.next = this.now + 0.07; return; }
    // Дымок тянется ровно, искры — редкими очередями по два-три щелчка. На первом этапе только искрит.
    if (w.beat <= 0) w.beat = 8 + Math.floor(Math.random() * (34 - w.stage * 8));
    w.beat--;
    if (w.beat < 3) { this.puffs.sparks(v, up, 5 + w.stage * 2, 2, floor); if (w.beat === 2) this.onSpark?.([v.x, v.y, v.z]); w.next = this.now + 0.08 + Math.random() * 0.12; return; }
    if (w.stage > 1) this.puffs.smoke(v, '#4a4760', 0.22 + 0.06 * w.stage); w.next = this.now + 0.12 + Math.random() * 0.16;
  }

  dispose(): void {
    for (const s of this.skins) { s.patch.dispose(); s.still.dispose(); s.flying.dispose(); }
    this.puffs.dispose();
  }
}

const mid = (b: Box, k: number) => (b[k] + b[k + 3]) / 2;
/** Запись о прочности, если предмет теряет части, а не только сыплет крошкой. */
const ruins = (kind: AnyProp) => { const d = breakable(kind); return d && !d.proof ? d : null; };
/** Дверца, приоткрытая на долю k: распахнутая чуть провисает, выехавший ящик клюёт носом. */
function swung(q: Piece, b: Chunk, k: number): Shift {
  const w = q.swing!;
  if (w.kind === 'slide') { const d = w.by * k, tip = 0.16 * k * Math.sign(w.by); return { dx: w.axis === 0 ? d : 0, dy: -0.012 * k, dz: w.axis === 2 ? d : 0, rx: w.axis === 2 ? tip : 0, ry: 0, rz: w.axis === 0 ? -tip : 0 }; }
  const a = w.way * 1.75 * k, c = Math.cos(a), s = Math.sin(a), x = b.x - w.x, z = b.z - w.z;
  return { dx: x * c + z * s - x, dy: -0.018 * k, dz: z * c - x * s - z, rx: 0, ry: a, rz: 0.05 * k * w.way };
}
const textured = (m: THREE.Material) => { const s = m as THREE.MeshStandardMaterial; return !!s.map && !s.transparent && s.map.generateMipmaps !== false; };
function bones(g: THREE.BufferGeometry, who: Uint8Array): void {
  const w = new Uint8Array(who.length * 4); for (let i = 0; i < w.length; i += 4) w[i] = 255;
  g.setAttribute('skinIndex', new THREE.BufferAttribute(who, 1)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true));
}
