/** Общее для отрезков облака: зоны островов и места, откуда лезут мобы. */
import type { V3 } from '../../../../shared/protocol';
import { at, isleOf } from '../../../../shared/story/levels/cloud/isles';
import type { Flow, Stage, Zone } from '../../api';

/** Весь остров; up — докуда вверх. */
export const isle = (id: string, up = 6): Zone => { const i = isleOf(id); return { box: [i.x - i.rx, i.y - 0.6, i.z - i.rz, i.x + i.rx, i.y + up, i.z + i.rz] }; };
export const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Zone => ({ box: [x0, y0, z0, x1, y1, z1] });
export const mid = (id: string, up = 0): V3 => at(id, 0, 0, up);
/** Точки по кругу острова: n штук, начиная с угла a, на доле радиуса k. */
export const round = (id: string, n: number, a: number, k: number, up = 0): V3[] => Array.from({ length: n }, (_, i) => at(id, a + (i / n) * Math.PI * 2, k, up));
/** Воздух вокруг острова: отсюда налетают счета и дроны. */
export const air = (id: string, n = 5, high = 6, out = 1.9): V3[] => round(id, n, 0.6, out, high);

/** Кто-то сел на первый остров или уже проскочил дальше: спешащего не разворачиваем к пропущенной кочке. */
export function* landed(s: Stage, id: string, ...further: string[]): Flow {
  const past = function* (): Flow { while (!further.some((o) => s.inside(isle(o)).some((p) => p.grounded))) yield; };
  yield* s.race(s.reach(isle(id), 'any'), past());
}

/** Сколько бот может стоять столбом, прежде чем позовём его к точке заново, с. */
const IDLE = 5;
/**
 * Бота, которого взрывом снесло с точки за камень, механизм больше не зовёт: он считает, что пришёл. Гасим точку на миг — и он ищет дорогу заново.
 * ids — точки, которых ждём сейчас.
 */
export function* unstick(s: Stage, ids: () => readonly string[]): Flow {
  const been = new Map<string, { x: number; z: number; t: number }>(), spot = (id: string) => s.level.uses.find((u) => u.id === id)!;
  for (;; yield* s.wait(0.25)) {
    for (const p of s.squad) {
      const b = been.get(p.id);
      if (!b || p.downT > 0 || Math.hypot(p.x - b.x, p.z - b.z) > 0.6) been.set(p.id, { x: p.x, z: p.z, t: s.tick });
    }
    const want = ids(), gap = (p: { x: number; y: number; z: number }, id: string) => { const u = spot(id); return Math.hypot(p.x - u.x, (p.y - u.y) * 0.6, p.z - u.z) - (u.reach ?? 1.8); };
    const lost = want.filter((id) => {
      if (s.used(id)) return false;
      const near = s.squad.filter((p) => p.downT === 0 && !want.some((o) => o !== id && s.used(o) && gap(p, o) < 0.3)).sort((a, c) => gap(a, id) - gap(c, id))[0];
      return !!near?.bot && gap(near, id) > 0.3 && s.tick - been.get(near.id)!.t > IDLE * 60;
    });
    if (!lost.length) continue;
    for (const id of lost) s.arm(id, false);
    been.clear();
    yield* s.wait(0.8);
    const still = ids();
    for (const id of lost) if (still.includes(id)) s.arm(id, true);
  }
}
/** Обычное «нажмите и ждите», но с присмотром за застрявшими ботами. */
export function* press(s: Stage, id: string): Flow {
  const off = s.go(unstick(s, () => [id]));
  try { yield* s.use(id); } finally { off(); }
}

/**
 * Несколько точек в любом порядке: люди выбирают сами, а ботов ведём к одной, пока её не сделают. Иначе, стоит боту взяться за первую,
 * подсказка перескакивает на соседнюю, и он мечется между ними. each зовётся на каждую сделанную: её номер и сколько осталось.
 * need — хватит стольких.
 */
export function* useAll(s: Stage, ids: readonly string[], each: (n: number, left: number) => void, need = ids.length): Flow {
  const left = new Set(ids), spots = ids.map((id) => { const u = s.level.uses.find((x) => x.id === id); if (!u) throw new Error(`CLOUD_USE_UNKNOWN: точки «${id}» на уровне нет`); return u; });
  let target = '';
  for (const id of ids) s.arm(id, true);
  const off = s.go(unstick(s, () => (target ? [target] : [])));
  try {
    for (let t = 0; ids.length - left.size < need; t++) {
      ids.forEach((id, n) => { if (left.has(id) && s.used(id)) { left.delete(id); target = ''; each(n, left.size); } });
      if (left.size && !target) {
        const far = (id: string) => { const u = spots[ids.indexOf(id)]; return Math.min(...s.squad.map((p) => Math.hypot(p.x - u.x, (p.y - u.y) * 1.5, p.z - u.z))); };
        target = [...left].sort((a, b) => far(a) - far(b))[0];
      }
      if (target && t % 30 === 0) s.guide({ use: target });
      yield;
    }
  } finally { off(); s.guide(null); for (const id of ids) s.arm(id, false); }
}
