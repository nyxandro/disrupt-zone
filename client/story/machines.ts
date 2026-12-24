/**
 * Вид механизмов, ловушек, ударов и лучей прохождения. Всё общее рисуется горсткой вызовов на уровень:
 * твёрдые детали — client/story/machines/parts.ts, свет и плёнки — sheets.ts, частицы — свой буфер, разметка ударов — strikes.ts.
 * Состояние каждый кадр берётся из World и схемы, поэтому вошедший посреди боя сразу видит правду.
 *
 * После двоеточия в look можно уточнить вид: «key:Ctrl» — клавиша с подписью, «socket:gpu» — гнездо под видеокарту,
 * «stamp:УВОЛЕН» — слово на штампе и оттиске, «crane:ХРУПКОЕ:ЛЕГАСИ» — строки на контейнере; так же подписывают ворота, кнопку,
 * рычаг, терминал, вентиль, плиту, балку и книгу.
 *
 * Уровень может заменить вид любого look (LevelClient.machines; ключ «gate:laser» — только для этого рода механизмов). Где окажется его корень и что такое k:
 * ворота — середина порога, 0 закрыты … 1 открыты; площадка — её начало координат; трос — начало мира (точки пути мировые);
 * катапульта — её точка; поток — середина дна; ловушка — её текущее место, 0 отдыхает, до 0.5 предупреждает, 1 бьёт;
 * точка действий — её место и поворот, 0 недоступна, 0.1 ждёт, дальше ход удержания, 1 сделано.
 */
import * as THREE from 'three';
import type { FxEvent } from '../../shared/protocol';
import type { Story } from '../../shared/schema';
import { hazardAt, type HazardState } from '../../shared/sim/machines';
import type { StoryLevel } from '../../shared/story/types';
import type { LevelClient, LevelScene, MachineKind } from './contracts';
import { openBook, type Book } from './machines/art';
import { Beams } from './machines/beams';
import { buildFlow, FLOWS } from './machines/flows';
import { buildGate, GATES } from './machines/gates';
import { buildHazard, HAZARDS } from './machines/hazards';
import { buildMover, MOVERS } from './machines/movers';
import { buildPad, PADS } from './machines/pads';
import { Parts } from './machines/parts';
import { buildRail, RAILS } from './machines/rails';
import { Sheets } from './machines/sheets';
import { Motes, toward, v3, type Shop, type Unit } from './machines/shop';
import { Strikes } from './machines/strikes';
import { THEMES } from './machines/theme';
import { buildUse, USES } from './machines/uses';

type Strike = Extract<FxEvent, { k: 'strike' }>;
type Beam = Extract<FxEvent, { k: 'beam' }>;

/** Сколько частиц живёт одновременно и дальше какого расстояния механизмы обходятся без света и частиц, м. */
const MOTES = 1500, NEAR = 58, FAR_LEFT = 1e9;
/** На сколько кусков режется уровень по длине. */
const SLABS = 5;
const AMOUNT = { low: 0.4, medium: 0.75, high: 1 } as const;

const TABLES = { gate: GATES, mover: MOVERS, rail: RAILS, pad: PADS, flow: FLOWS, hazard: HAZARDS, use: USES } as const;
const TITLES: Record<MachineKind, string> = { gate: 'ворот', mover: 'площадок', rail: 'тросов', pad: 'катапульт', flow: 'потоков', hazard: 'ловушек', use: 'точек действий' };
/** Все известные виды по роду механизма: для авторов уровней и лаборатории. */
export const MACHINE_LOOKS = Object.fromEntries(Object.entries(TABLES).map(([k, t]) => [k, Object.keys(t)])) as Record<MachineKind, string[]>;

/** Вид и его уточнение: «key:Ctrl» — клавиша с подписью, «socket:gpu» — гнездо под видеокарту. */
function lookOf<T>(kind: MachineKind, table: Record<string, T>, id: string, look: string): { make: T; note: string } {
  const cut = look.indexOf(':'), name = cut < 0 ? look : look.slice(0, cut);
  if (!Object.hasOwn(table, name)) throw new Error(`MACHINE_LOOK_UNKNOWN: у механизма «${id}» неизвестный вид «${look}», для ${TITLES[kind]} есть: ${Object.keys(table).join(', ')}`);
  return { make: table[name], note: cut < 0 ? '' : look.slice(cut + 1) };
}

export class Machines {
  private readonly book: Book;
  private readonly shop: Shop;
  private readonly units: Unit[] = [];
  private readonly byId = new Map<string, Unit>();
  private readonly strikes: Strikes;
  private readonly beams: Beams;
  private readonly custom: THREE.Object3D[] = [];
  private story: Story | null = null;
  private clock = 0;

  constructor(private readonly scene: LevelScene, private readonly level: StoryLevel, private readonly client: LevelClient) {
    this.book = openBook();
    const parts = new Parts(), light = new Sheets(), motes = new Motes(MOTES);
    motes.mesh.renderOrder = 19;
    const s: Shop = (this.shop = { scene, world: scene.world, level, theme: THEMES[level.key], parts, light, motes });
    const { map } = level, w = scene.world, clock = () => this.clock, story = () => this.story;
    for (const d of map.gates ?? []) this.put('gate', d.id, d.look, (look) => { const l = lookOf('gate', GATES, d.id, look); return buildGate(s, d, l.make, l.note); }, () => {
      const b = d.boxes, lo = (k: 0 | 1 | 2) => Math.min(...b.map((x) => x.min[k])), hi = (k: 0 | 1 | 2) => Math.max(...b.map((x) => x.max[k]));
      return { at: v3((lo(0) + hi(0)) / 2, lo(1), (lo(2) + hi(2)) / 2), k: slow(() => (w.switched.get(d.id) ? 1 : 0), 1) };
    });
    for (const m of w.movers) this.put('mover', m.def.id, m.def.look, (look) => { const l = lookOf('mover', MOVERS, m.def.id, look); return buildMover(s, m, l.make, l.note, clock); }, () => ({ at: v3(), k: () => 1, move: (o) => { const p = m.pos(this.clock, [0, 0, 0]); o.position.set(p[0], p[1], p[2]); } }));
    for (const r of w.rails) this.put('rail', r.def.id, r.def.look, (look) => buildRail(s, r, lookOf('rail', RAILS, r.def.id, look).make), () => ({ at: v3(), k: slow(() => (w.works(r.def) ? 1 : 0), 0.6) }));
    for (const p of w.pads) this.put('pad', p.def.id, p.def.look, (look) => buildPad(s, p, lookOf('pad', PADS, p.def.id, look).make), () => ({ at: v3(p.def.x, p.def.y, p.def.z), k: slow(() => (w.works(p.def) ? 1 : 0), 0.4) }));
    for (const f of w.flows) this.put('flow', f.id, f.look, (look) => buildFlow(s, f, lookOf('flow', FLOWS, f.id, look).make), () => ({ at: v3((f.min[0] + f.max[0]) / 2, f.min[1], (f.min[2] + f.max[2]) / 2), k: slow(() => (w.works(f) ? 1 : 0), 0.6) }));
    for (const h of w.hazards) this.put('hazard', h.def.id, h.def.look, (look) => { const l = lookOf('hazard', HAZARDS, h.def.id, look); return buildHazard(s, h.def, h.path, l.make, l.note, clock); }, () => {
      const st: HazardState = { phase: 'off', k: 0, pos: [0, 0, 0] };
      return { at: v3(), k: () => (!w.works(h.def) ? 0 : hazardAt(h.def, h.path, this.clock, st).phase === 'on' ? 1 : st.phase === 'warn' ? st.k * 0.5 : 0), move: (o) => { hazardAt(h.def, h.path, this.clock, st); o.position.set(st.pos[0], st.pos[1], st.pos[2]); } };
    });
    for (const u of level.uses) this.put('use', u.id, u.look, (look) => { const l = lookOf('use', USES, u.id, look); return buildUse(s, u, l.make, l.note, story); }, () => ({
      at: v3(u.x, u.y, u.z), yaw: (u.rot ?? 0) * (Math.PI / 2),
      // Уроненный груз лежит там, где стоит его метка: другого адреса у него нет.
      ...(u.kind === 'item' && { move: (o: THREE.Object3D) => { const p = this.story?.marks.get(`use:${u.id}`) ?? u; o.position.set(p.x, p.y, p.z); } }),
      k: () => { const q = this.story?.uses.get(u.id); return !q ? 0 : q.done ? 1 : q.live ? 0.1 + 0.9 * (q.k / 100) : 0; },
    }));
    parts.seal(SLABS);
    this.strikes = new Strikes(s); this.beams = new Beams(s);
    scene.scene.add(parts.group, light.mesh, motes.mesh, this.strikes.group);
  }

  /** Собрать механизм: видом уровня, если он его переопределил, иначе общим. */
  private put(kind: MachineKind, id: string, look: string, general: (look: string) => Unit, own: () => { at: THREE.Vector3; yaw?: number; k(dt: number): number; move?(o: THREE.Object3D): void }): void {
    // «gate:laser» — только для ворот: одно имя вида бывает у разных механизмов.
    const table = this.client.machines, name = look.split(':')[0], mine = table?.[`${kind}:${name}`] ?? table?.[look] ?? table?.[name];
    let unit: Unit;
    if (mine) {
      const v = mine({ id, kind, scene: this.scene }), o = own();
      v.root.position.copy(o.at); v.root.rotation.y = o.yaw ?? 0;
      this.scene.scene.add(v.root); this.custom.push(v.root);
      unit = { id, at: o.at, r: FAR_LEFT, update: (dt, t) => { o.move?.(v.root); v.update?.(dt, t, o.k(dt)); } };
    } else unit = general(look);
    this.units.push(unit); this.byId.set(`${kind}:${id}`, unit); if (!this.byId.has(id)) this.byId.set(id, unit);
  }

  /** Раз в кадр. clock — тик сервера, по которому сейчас рисуются площадки (дробный). */
  update(dt: number, t: number, clock: number, story: Story): void {
    const { parts, light, motes } = this.shop, eye = light.eye;
    this.clock = clock; this.story = story; motes.amount = AMOUNT[this.scene.quality];
    light.begin(t);
    // Пока глаз неизвестен, расстояние — NaN, и сравнение считает механизм близким.
    for (const u of this.units) u.update(dt, t, !(u.at.distanceTo(eye) - u.r > NEAR));
    this.strikes.update(dt, t); this.beams.update(dt, t);
    light.end(); motes.update(dt, t); parts.flush(t);
  }
  /** Событие switch: вспышка и клубы в момент переключения. Само состояние берётся из мира. */
  switched(id: string, on: boolean): void { this.byId.get(id)?.switched?.(on); }
  /** Кого-то бросила катапульта: событие launch из stepPlayer (pad — номер в world.pads) или своё. */
  launched(id: string): void { this.byId.get(`pad:${id}`)?.launched?.(); }
  /** То же для чужого игрока: о его броске по сети не говорят, зато видно, что он взлетел отсюда. */
  launchedNear(x: number, y: number, z: number): void { for (const { def } of this.scene.world.pads) if (Math.abs(x - def.x) < def.hx + 1.2 && Math.abs(z - def.z) < def.hz + 1.2 && y > def.y - 0.5 && y < def.y + 3) this.launched(def.id); }

  strike(e: Strike): void { this.strikes.add(e); }
  strikeEnd(e: Extract<FxEvent, { k: 'strikeEnd' }>): void { this.strikes.cancel(e.id); }
  beam(e: Beam): void { this.beams.set(e); }
  /** Отряд вернулся к контрольной точке: недобитые удары и лучи больше ничего не значат. */
  clear(): void { this.strikes.clear(); this.beams.clear(); this.shop.motes.clear(); }

  dispose(): void {
    const { parts, light, motes } = this.shop, root = this.scene.scene;
    root.remove(parts.group, light.mesh, motes.mesh, this.strikes.group, ...this.custom);
    parts.dispose(); light.dispose(); this.strikes.dispose(); this.book.dispose();
    motes.mesh.geometry.dispose(); (motes.mesh.material as THREE.Material).dispose();
  }
}

/** Плавный выключатель для видов уровня. */
function slow(on: () => number, seconds: number): (dt: number) => number { let k = on(); return (dt) => (k = toward(k, on(), dt, seconds)); }
