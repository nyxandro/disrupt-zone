/**
 * Разбор модели на детали: что каркас, что дверца, что мелочь, кто за кого держится и на каком этапе слетает.
 * Считается по габаритам деталей, поэтому новый предмет ломается по частям сам. Где правила ошиблись,
 * роль называют в модели: b.as('door', () => { … }) — см. client/world/props/build.ts.
 */
import * as THREE from 'three';
import { FINISH, type Model, type Role, type RoleOptions } from './props/build';

/** Габарит: x0, y0, z0, x1, y1, z1. */
export type Box = [number, number, number, number, number, number];
/** Полость под отлетевшей дверцей: середина, наружу по оси, полуразмеры; координаты модели. inside — чем заполнена, если модель сказала сама. */
export interface Cavity { axis: 0 | 2; sign: 1 | -1; at: [number, number, number]; hw: number; hh: number; deep: number; inside?: RoleOptions['inside'] }
/** Как дверца приоткрывается на первом этапе: распахивается вокруг петли или выезжает вперёд. */
export type Swing = { kind: 'turn'; x: number; z: number; way: 1 | -1 } | { kind: 'slide'; axis: 0 | 2; by: number };
/** Деталь, которая отлетает целиком. */
export interface Piece {
  id: number; parts: number[]; box: Box; vol: number; role: Role;
  /** Этап, на котором её точно нет. Мелочь с at = 1 на первом этапе слетает не вся, а ближайшая к удару. */
  at: 1 | 2 | 3;
  /** За кого держится: номера деталей, −1 — каркас. */
  holds: number[];
  /** Плоское стекло: не отлетает, а рассыпается. */
  pane: boolean;
  swing: Swing | null; cavity: Cavity | null;
}
export interface Plan { pieces: Piece[]; /** Детали каркаса. */ frame: number[]; /** Деталь модели → номер Piece или −1. */ owner: Int16Array; box: Box; /** Низ каркаса: у машины он выше колёс. */ low: number; /** Каркас не колется вовсе: слетает только то, что на нём. */ whole: boolean; cavities: Cavity[] }

/** Ближе этого детали касаются друг друга, м. */
const TOUCH = 0.012;
/** Каркас — то, что тянется хотя бы на такую долю предмета, или занимает такую долю объёма. */
const SPAN = 0.55, BULK = 0.2;
/** Какая доля прикрученного предмета может отлететь деталями. */
const SHEDS = 0.25;
/** Какой глубины должна быть опора, чтобы в ней могла быть полость, м. */
const ROOM = 0.15;

interface Unit { parts: number[]; box: Box; /** Габарит самой крупной части: полотно дверцы без ручек и наклеек. */ main: Box; /** Выступы на ней: по ручке узнаём сторону петель. */ knobs: Box[]; vol: number; role: Role | null; o: RoleOptions; flat: boolean; clear: boolean; leaf: boolean; dead: boolean }

const union = (a: Box, b: Box): Box => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3]), Math.max(a[4], b[4]), Math.max(a[5], b[5])];
const dim = (b: Box, k: number) => b[k + 3] - b[k];
const volume = (b: Box) => Math.max(0.01, dim(b, 0)) * Math.max(0.01, dim(b, 1)) * Math.max(0.01, dim(b, 2));
const mid = (b: Box, k: number) => (b[k] + b[k + 3]) / 2;
/** Самый большой зазор между габаритами по осям; ноль и меньше — пересекаются. */
const gap = (a: Box, b: Box) => Math.max(a[0] - b[3], b[0] - a[3], a[1] - b[4], b[1] - a[4], a[2] - b[5], b[2] - a[5]);
const common = (a: Box, b: Box, k: number) => Math.max(0, Math.min(a[k + 3], b[k + 3]) - Math.max(a[k], b[k]));

export function boxOfPart(m: Model, i: number): Box {
  const { mesh, v0, verts } = m.parts[i], P = m.baked[mesh].geometry.getAttribute('position').array, b: Box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let o = v0 * 3, end = o + verts * 3; o < end; o += 3) for (let k = 0; k < 3; k++) { const v = P[o + k]; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; }
  return b;
}

/** Наклейки, картинки и экраны держатся за то, на чём нарисованы: своей толщины у них нет. */
const flatPart = (mat: THREE.MeshStandardMaterial, b: Box) => !!mat.map && mat.map.generateMipmaps !== false && Math.min(dim(b, 0), dim(b, 1), dim(b, 2)) < 0.004;

function unitsOf(m: Model): { units: Unit[]; box: Box } {
  const boxes = m.parts.map((_, i) => boxOfPart(m, i)), all = boxes.reduce(union), groups = new Map<number, number[]>(), units: Unit[] = [];
  m.parts.forEach((p, i) => { const g = groups.get(p.unit); if (g) g.push(i); else groups.set(p.unit, [i]); });
  const add = (parts: number[]) => {
    const first = m.parts[parts[0]], mats = parts.map((i) => m.baked[m.parts[i].mesh].material as THREE.MeshStandardMaterial);
    const big = parts.reduce((a, i) => (volume(boxes[i]) > volume(boxes[a]) ? i : a), parts[0]);
    units.push({
      parts, box: parts.map((i) => boxes[i]).reduce(union), main: boxes[big], knobs: parts.filter((i, k) => i !== big && !flatPart(mats[k], boxes[i])).map((i) => boxes[i]), vol: parts.reduce((s, i) => s + volume(boxes[i]), 0), role: first.role, o: first.o, dead: false,
      flat: parts.every((i, k) => flatPart(mats[k], boxes[i])), clear: mats.every((x) => x.transparent), leaf: mats.some((x) => x === FINISH.leaf) && !mats.some((x) => x === FINISH.gloss),
    });
  };
  for (const parts of groups.values()) {
    const box = parts.map((i) => boxes[i]).reduce(union), share = Math.max(dim(box, 0) / dim(all, 0), dim(box, 1) / dim(all, 1), dim(box, 2) / Math.max(0.05, dim(all, 2)));
    // Вложенный блок размером почти со весь предмет — просто сдвиг системы координат, а не деталь.
    if (parts.length > 1 && !m.parts[parts[0]].role && share > 0.6 && volume(box) > volume(all) * 0.2) for (const i of parts) add([i]); else add(parts);
  }
  return { units, box: all };
}

/** Есть ли за тонкой стоячей панелью что-то крупнее: тогда это дверца, а не стенка. Возвращает ось, сторону и опору. */
function panel(u: Unit, units: Unit[]): { axis: 0 | 2; sign: 1 | -1; back: Unit } | null {
  const b = u.main, axis = dim(b, 0) < dim(b, 2) ? 0 : 2, side = axis === 0 ? 2 : 0, th = dim(b, axis), w = dim(b, side), h = dim(b, 1);
  if (th > 0.13 || w < 0.05 || h < 0.05 || Math.max(w, h) < 0.1 || th > Math.min(w, h) * 0.45) return null;
  let best: { axis: 0 | 2; sign: 1 | -1; back: Unit } | null = null;
  for (const q of units) {
    // За дверцей обязан быть объём: книга на фоне задней стенки шкафа — не дверца.
    if (q === u || q.clear || q.vol < u.vol * 2 || dim(q.box, axis) < ROOM || common(b, q.box, side) * common(b, q.box, 1) < w * h * 0.6) continue;
    for (const sign of [1, -1] as const) {
      const inner = sign > 0 ? b[axis] : b[axis + 3], face = sign > 0 ? q.box[axis + 3] : q.box[axis], out = (sign > 0 ? b[axis + 3] : b[axis]) - face;
      // Панель торчит наружу хотя бы на толщину краски и стоит вплотную.
      if (out * sign > 0.004 && Math.abs(inner - face) < th + 0.03 && (!best || q.vol > best.back.vol)) best = { axis, sign, back: q };
    }
  }
  return best;
}

/** stays — прикрученное: остов обязан остаться укрытием; hung — висит на стене, ног у него нет. */
export function planOf(m: Model, stays: boolean, hung: boolean): Plan {
  const { units, box } = unitsOf(m), size = [dim(box, 0), dim(box, 1), dim(box, 2)], solid = units.filter((u) => !u.flat && !u.clear), total = solid.reduce((s, u) => s + u.vol, 0);

  // Картинка достаётся тому, к чему ближе всего прижата.
  const join = (u: Unit, hosts: Unit[]) => {
    let host: Unit | null = null, near = 0.05;
    for (const q of hosts) {
      if (q === u || q.dead) continue;
      const axis = [0, 1, 2].reduce((a, k) => (dim(u.box, k) < dim(u.box, a) ? k : a), 0), d = Math.min(Math.abs(mid(u.box, axis) - q.box[axis]), Math.abs(mid(u.box, axis) - q.box[axis + 3])) + Math.max(0, gap(u.box, q.box)) * 2;
      if (d < near) { near = d; host = q; }
    }
    if (!host) return false;
    host.parts.push(...u.parts); u.dead = true;
    return true;
  };
  for (const u of units) if (u.flat && !u.role && !join(u, solid)) u.role = 'frame';

  const backs = new Map<Unit, { axis: 0 | 2; sign: 1 | -1; back: Unit }>();
  for (const [n, u] of units.entries()) {
    if (u.dead) continue;
    if (u.role === 'door' || (!u.role && !u.clear)) { const p = panel(u, solid); if (p) { backs.set(u, p); u.role ??= 'door'; } }
    if (u.role) continue;
    const span = (k: number) => dim(u.box, k) / Math.max(0.05, size[k]), long = Math.max(dim(u.box, 0), dim(u.box, 1), dim(u.box, 2));
    if (u.clear) u.role = 'part';
    else if (u.leaf) { u.role = 'loose'; if (n % 5 > 1) u.o = { ...u.o, at: 2 }; }
    else if (u.vol > total * BULK || (Math.max(span(0), span(1), span(2)) >= SPAN && u.vol > total * 0.02) || (u.box[1] < box[1] + 0.03 && span(1) > 0.3)) u.role = 'frame';
    else u.role = long < 0.16 || u.vol < total * 0.004 ? 'loose' : 'part';
  }
  const alive = units.filter((u) => !u.dead);
  // Совсем без каркаса держаться не за что: им становится то, на чём предмет стоит, а у висящего — самая крупная деталь.
  if (!alive.some((u) => u.role === 'frame')) {
    const loose = alive.filter((u) => !u.clear && !u.parts.some((i) => m.parts[i].role)), pool = loose.length ? loose : alive, feet = pool.filter((u) => u.box[1] < box[1] + 0.03 && u.vol > total * 0.003);
    for (const u of feet.length ? feet : [[...pool].sort((a, b) => b.vol - a.vol)[0]]) { u.role = 'frame'; backs.delete(u); }
  }

  if (stays) {
    // Отлететь может не больше трети прикрученного: пуля ведь и дальше упирается во весь его габарит. Крупные детали остаются.
    let sum = 0;
    for (const u of alive.filter((u) => u.role !== 'frame' && !u.clear).sort((a, b) => a.vol - b.vol)) { sum += u.vol; if (sum > total * SHEDS && !u.parts.some((i) => m.parts[i].role)) { u.role = 'frame'; backs.delete(u); } }
  }
  if (stays && !hung) {
    // Ноги верблюда мельче туловища, но без них оно повисло бы: идём от пола до каркаса и берём всю цепочку.
    const free = alive.filter((u) => u.role !== 'frame' && !u.clear && !u.parts.some((i) => m.parts[i].role)), from = new Map<Unit, Unit | null>(alive.filter((u) => u.role === 'frame').map((u) => [u, null])), queue = [...from.keys()];
    if (!queue.some((u) => u.box[1] < box[1] + 0.05)) {
      for (const u of queue) for (const q of free) if (!from.has(q) && gap(u.box, q.box) < TOUCH) { from.set(q, u); queue.push(q); }
      for (const u of free) if (u.box[1] < box[1] + 0.03) for (let q: Unit | null | undefined = u; q && q.role !== 'frame'; q = from.get(q)) { q.role = 'frame'; backs.delete(q); }
    }
  }

  // Ручки, петли и лампочки отлетают вместе с дверцей.
  const doors = alive.filter((u) => u.role === 'door' || u.role === 'part');
  for (const u of alive) {
    if (u.dead || (u.role !== 'loose' && u.role !== 'glued') || u.leaf || u.parts.some((i) => m.parts[i].role === 'loose')) continue;
    const host = doors.filter((d) => !d.dead && d !== u && d.vol > u.vol * 2.5 && gap(u.box, d.box) < TOUCH).sort((a, b) => gap(u.box, a.box) - gap(u.box, b.box))[0];
    if (host) { host.parts.push(...u.parts); host.knobs.push(u.box); u.dead = true; }
  }

  const kept = alive.filter((u) => !u.dead), frame = kept.filter((u) => u.role === 'frame' || u.role === 'glued').flatMap((u) => u.parts), movers = kept.filter((u) => u.role !== 'frame' && u.role !== 'glued'), frames = kept.filter((u) => u.role === 'frame' || u.role === 'glued');
  const pieces = movers.map((u, id): Piece => {
    const back = backs.get(u), tiny = u.clear && Math.min(dim(u.box, 0), dim(u.box, 1), dim(u.box, 2)) < 0.03;
    return {
      id, parts: u.parts, box: u.box, vol: u.vol, role: u.role!, at: u.o.at ?? (u.role === 'loose' || tiny ? 1 : 2), holds: [], pane: tiny,
      swing: back ? swingOf(u, back, box) : null,
      cavity: back && back.back.role === 'frame' && !u.o.open ? { ...cavityOf(u.main, back.axis, back.sign, back.back.box), inside: u.o.inside } : null,
    };
  });
  for (const a of pieces) {
    for (const b of pieces) if (a !== b && gap(a.box, b.box) < TOUCH) a.holds.push(b.id);
    if (frames.some((f) => gap(a.box, f.box) < TOUCH)) a.holds.push(-1);
    // Деталь, нарисованная с зазором, держится за ближайшую: иначе упала бы сама собой.
    if (!a.holds.length) { let best = -1, near = Math.min(...frames.map((f) => gap(a.box, f.box))); for (const b of pieces) if (b !== a && b.vol > a.vol && gap(a.box, b.box) < near) { near = gap(a.box, b.box); best = b.id; } a.holds.push(best); }
  }
  // Без опоры не остаётся никто: слетела полка — на том же этапе падает и то, что на ней.
  for (const s of [1, 2, 3] as const) { const held = holding(pieces, (p) => p.at > s); for (const p of pieces) if (p.at > s && !held.has(p.id)) p.at = s; }

  const owner = new Int16Array(m.parts.length).fill(-1);
  for (const p of pieces) for (const i of p.parts) owner[i] = p.id;
  return { pieces, frame, owner, box, low: Math.min(...frames.map((u) => u.box[1])), whole: frames.some((u) => u.o.whole), cavities: pieces.flatMap((p) => (p.cavity ? [p.cavity] : [])) };
}

/** Кто из деталей ещё держится: цепочка касаний до каркаса. stays — какие вообще на месте. */
export function holding(pieces: readonly Piece[], stays: (p: Piece) => boolean): Set<number> {
  const held = new Set<number>(), queue = pieces.filter((p) => stays(p) && p.holds.includes(-1));
  for (const p of queue) held.add(p.id);
  for (let i = 0; i < queue.length; i++) for (const q of pieces) if (!held.has(q.id) && stays(q) && (q.holds.includes(queue[i].id) || queue[i].holds.includes(q.id))) { held.add(q.id); queue.push(q); }
  return held;
}

function swingOf(u: Unit, { axis, sign }: { axis: 0 | 2; sign: 1 | -1 }, all: Box): Swing {
  const b = u.main, side = axis === 0 ? 2 : 0, w = dim(b, side), h = dim(b, 1);
  if (u.o.slide || (h < 0.32 && w > h * 1.15)) return { kind: 'slide', axis, by: sign * Math.min(0.3, dim(all, axis) * 0.35) };
  // Петли — с той стороны, где нет ручки; без ручки — с внешнего края предмета.
  const c = mid(b, side), knob = u.knobs.filter((k) => Math.abs(mid(k, side) - c) > w * 0.12).sort((p, q) => Math.abs(mid(q, side) - c) - Math.abs(mid(p, side) - c))[0], far = knob ? mid(knob, side) > c ? -1 : 1 : c < mid(all, side) ? -1 : 1;
  const edge = far < 0 ? b[side] : b[side + 3], face = sign > 0 ? b[axis] : b[axis + 3];
  // Поворот вокруг Y: вперёд идёт край, противоположный петле.
  const way = (axis === 2 ? far * sign : -far * sign) as 1 | -1;
  return { kind: 'turn', x: axis === 0 ? face : edge, z: axis === 0 ? edge : face, way };
}

function cavityOf(b: Box, axis: 0 | 2, sign: 1 | -1, back: Box): Cavity {
  const side = axis === 0 ? 2 : 0, face = sign > 0 ? Math.max(back[axis + 3], b[axis]) : Math.min(back[axis], b[axis + 3]), at: [number, number, number] = [0, mid(b, 1), 0];
  at[axis] = face + sign * 0.003; at[side] = mid(b, side);
  return { axis, sign, at, hw: Math.max(0.02, dim(b, side) / 2 - 0.016), hh: Math.max(0.02, dim(b, 1) / 2 - 0.016), deep: Math.min(0.55, Math.max(0.08, dim(back, axis) * 0.8)) };
}
