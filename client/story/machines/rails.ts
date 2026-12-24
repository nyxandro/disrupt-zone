/** Тросы и рельсы для сёрфинга. Огни бегут туда, куда едут, и с той же скоростью: направление видно издалека. */
import * as THREE from 'three';
import type { Rail } from '../../../shared/sim/world';
import type { Path } from '../../../shared/sim/paths';
import type { V3 } from '../../../shared/protocol';
import type { Builder } from '../../world/props/build';
import * as Form from '../../world/props/forms';
import { S } from '../../fx/styles';
import { along, type Part } from './parts';
import { K } from './sheets';
import { toward, v3, type Shop, type Unit } from './shop';
import { SIGN, hue, type Theme } from './theme';

/** Отрезок троса: точки и метры от начала пути. */
interface Run { pts: THREE.Vector3[]; at: number[] }
/** Изгиб, который глаз ещё не ловит (косинус), и самый длинный прямой кусок, м. */
const STRAIGHT = Math.cos(0.055), LONG = 5;
/** Точек у пути больше, чем нужно картинке: на прямых участках лишние выбрасываем. Едут всё равно по настоящему пути. */
function ease(r: Run): Run {
  const pts = [r.pts[0]], at = [r.at[0]], a = v3(), b = v3();
  for (let i = 1; i < r.pts.length - 1; i++) {
    const last = pts[pts.length - 1];
    a.copy(r.pts[i]).sub(last).normalize(); b.copy(r.pts[i + 1]).sub(r.pts[i]).normalize();
    if (a.dot(b) > STRAIGHT && r.at[i + 1] - at[at.length - 1] < LONG) continue;
    pts.push(r.pts[i]); at.push(r.at[i]);
  }
  pts.push(r.pts[r.pts.length - 1]); at.push(r.at[r.at.length - 1]);
  return { pts, at };
}
interface Look { color(T: Theme): string; /** Тело троса на отрезке. */ body(b: Builder, r: Run, T: Theme): void; /** Начало и конец: система повёрнута вдоль хода, -Z вперёд. */ end(b: Builder, T: Theme, start: boolean): void; ring: number }

const X90 = [Math.PI / 2, 0, 0] as const;
const up = v3(0, 1, 0);

/** Трубка вдоль ломаной; off — сдвиг [вбок, вверх], twist — оборотов на метр вокруг оси троса. */
function pipe(r: Run, radius: number, seg: number, off: readonly [number, number] = [0, 0], twist = 0, step = 1e9): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], dir = v3(), a = v3(), c = v3(), side = v3(), top = v3(), n = v3(), p = v3();
  const rows: { p: THREE.Vector3; d: THREE.Vector3; at: number }[] = [];
  r.pts.forEach((q, i) => {
    dir.set(0, 0, 0); if (i > 0) dir.add(a.copy(q).sub(r.pts[i - 1]).normalize()); if (i < r.pts.length - 1) dir.add(c.copy(r.pts[i + 1]).sub(q).normalize());
    rows.push({ p: q, d: dir.clone().normalize(), at: r.at[i] });
    const nx = r.pts[i + 1]; if (!nx) return;
    const len = r.at[i + 1] - r.at[i], m = Math.floor(len / step); for (let j = 1; j <= m; j++) { const f = (j * step) / len; if (f < 0.999) rows.push({ p: q.clone().lerp(nx, f), d: nx.clone().sub(q).normalize(), at: r.at[i] + len * f }); }
  });
  rows.forEach((w, i) => {
    side.crossVectors(w.d, Math.abs(w.d.y) > 0.98 ? v3(1, 0, 0) : up).normalize(); top.crossVectors(side, w.d);
    const t = w.at * twist * Math.PI * 2, ox = off[0] * Math.cos(t) - off[1] * Math.sin(t), oy = off[0] * Math.sin(t) + off[1] * Math.cos(t);
    for (let j = 0; j <= seg; j++) { const f = (j / seg) * Math.PI * 2; n.copy(side).multiplyScalar(Math.cos(f)).addScaledVector(top, Math.sin(f)); p.copy(w.p).addScaledVector(side, ox).addScaledVector(top, oy).addScaledVector(n, radius); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(j / seg, w.at); }
    if (i) for (let j = 0; j < seg; j++) { const o = i * (seg + 1) + j, q = o - seg - 1; idx.push(q, o, q + 1, q + 1, o, o + 1); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
/** Повторить деталь каждые step метров: система повёрнута вдоль троса, -Z вперёд. */
function every(b: Builder, r: Run, step: number, make: (i: number) => void) {
  for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], c = r.pts[i], len = r.at[i] - r.at[i - 1]; for (let d = Math.ceil(r.at[i - 1] / step) * step; d < r.at[i]; d += step) { const f = (d - r.at[i - 1]) / len, q = aim(c.clone().sub(a)); b.in(a.x + (c.x - a.x) * f, a.y + (c.y - a.y) * f, a.z + (c.z - a.z) * f, q, () => make(Math.round(d / step))); } }
}
const m4 = new THREE.Matrix4(), e3 = new THREE.Euler();
const aim = (d: THREE.Vector3): readonly [number, number, number] => { m4.lookAt(v3(), d, Math.abs(d.y) > 0.98 * d.length() ? v3(1, 0, 0) : up); e3.setFromRotationMatrix(m4); return [e3.x, e3.y, e3.z]; };

const cable: Look = {
  color: (T) => T.glow, ring: 0.5,
  body(b, r, T) {
    b.add(pipe(r, 0.13, 7), T.dark, 0, 0, 0, { f: 'soft' });
    for (const [x, y, c] of [[0.105, 0.075, T.glow], [-0.105, 0.075, T.glow2], [0, -0.13, T.glow]] as const) b.art(pipe(r, 0.032, 4, [x, y]), along(c, 1.9));
    every(b, r, 3.2, (i) => { b.cyl(0.17, 0.17, 0.3, T.frame, 0, 0, 0, { r: X90, seg: 8, c: 0 }); b.cyl(0.182, 0.182, 0.07, i % 3 ? T.steel : T.accent, 0, 0, 0, { r: X90, seg: 8, c: 0, f: i % 3 ? 'metal' : 'plastic' }); b.box(0.12, 0.05, 0.16, T.dark, 0, 0.17, 0, { c: 0.015 }); });
  },
  end(b, T, start) {
    // Разъём: гнездо в начале, вилка в конце.
    b.cyl(0.24, 0.17, 0.5, T.frame, 0, 0, start ? 0.2 : -0.2, { r: X90, seg: 10, c: 0.04 }); b.cyl(0.3, 0.3, 0.2, T.accent, 0, 0, start ? 0.5 : -0.5, { r: X90, seg: 10, c: 0.04 }); b.cyl(0.26, 0.26, 0.34, T.dark, 0, 0, start ? 0.68 : -0.68, { r: X90, seg: 10, c: 0.03 });
    for (const x of [-0.09, 0.09]) b.box(0.05, 0.14, 0.34, T.steel, x, 0, start ? 0.96 : -0.96, { c: 0.01, f: 'metal' }); for (let i = 0; i < 3; i++) b.add(new THREE.TorusGeometry(0.2 - i * 0.015, 0.024, 4, 10), T.dark, 0, 0, (start ? -1 : 1) * (0.06 + i * 0.09));
  },
};
const neon: Look = {
  color: (T) => T.glow2, ring: 0.5,
  body(b, r, T) {
    b.art(pipe(r, 0.062, 6, [0, 0.0]), along(T.glow2, 2.1)); for (const x of [-0.13, 0.13]) b.add(pipe(r, 0.03, 4, [x, -0.05]), T.steel, 0, 0, 0, { f: 'metal' }); b.add(pipe(r, 0.055, 5, [0, -0.22]), T.frame);
    every(b, r, 2.1, (i) => { b.box(0.34, 0.05, 0.1, T.dark, 0, -0.085, 0, { c: 0 }); for (const q of [-1, 1]) b.box(0.035, 0.19, 0.07, T.dark, q * 0.075, -0.15, 0, { r: [0, 0, q * -0.42], c: 0 }); if (i % 4 === 0) { b.box(0.44, 0.09, 0.2, T.accent, 0, -0.09, 0, { c: 0.03 }); for (const q of [-1, 1]) b.lamp(Form.box(0.03, 0.05, 0.12, 0), T.glow, 2.4, q * 0.225, -0.09, 0); } });
  },
  end(b, T, start) { b.box(0.5, 0.3, 0.5, T.frame, 0, -0.1, start ? 0.25 : -0.25, { c: 0.06 }); b.box(0.36, 0.12, 0.54, T.accent, 0, 0.0, start ? 0.25 : -0.25, { c: 0.03 }); for (const q of [-1, 1]) b.lamp(Form.box(0.02, 0.06, 0.4, 0), T.glow2, 2.6, q * 0.255, -0.1, start ? 0.25 : -0.25); b.cyl(0.1, 0.1, 0.2, T.steel, 0, 0, start ? 0 : 0, { r: X90, seg: 10, f: 'metal' }); },
};
const HEMP = ['#d9b27a', '#c99a5e', '#b98549'] as const;
const rope: Look = {
  color: () => '#ffd98a', ring: 0.42,
  body(b, r, T) {
    HEMP.forEach((c, i) => { const a = (i / 3) * Math.PI * 2; b.add(pipe(r, 0.047, 4, [Math.cos(a) * 0.043, Math.sin(a) * 0.043], 0.9, 0.24), c, 0, 0, 0, { f: 'soft' }); });
    // Флажки: носом по ходу.
    every(b, r, 1.5, (i) => { b.cyl(0.1, 0.1, 0.07, '#8a5a33', 0, 0, 0, { r: X90, seg: 7, c: 0 }); const c = [T.accent, T.glow, T.glow2, T.main][i % 4]!; b.add(flag(), c, 0, -0.06, 0, { f: 'leaf' }); });
  },
  end(b, T, start) { const z = start ? 0.12 : -0.12; b.add(Form.puff(0.34, 0.34, 0.34, 2.4, 3), HEMP[1], 0, 0, z, { f: 'soft' }); for (const a of [0.4, 1.5, 2.6]) b.add(new THREE.TorusGeometry(0.15, 0.045, 6, 16), HEMP[0], 0, 0, z, { r: [a, a * 1.7, 0], f: 'soft' }); b.add(new THREE.TorusGeometry(0.2, 0.045, 8, 18), T.steel, 0, 0, z * 3.2, { r: [0, Math.PI / 2, 0], f: 'metal' }); b.cyl(0.13, 0.15, 0.1, T.accent, 0, 0, z * 5, { r: X90, seg: 12 }); },
};
const flag = () => Form.form('rail-flag', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.16, 0, 0, -0.16, 0.02, -0.34, -0.12, 0, 0, 0.16, 0.02, -0.34, -0.12, 0.01, -0.2, 0.02], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 18 }, (_, i) => (i % 3 === 0 ? 1 : 0)), 3)); g.setIndex([0, 1, 2, 3, 4, 5]); return g; });
const tubeLook: Look = {
  color: (T) => T.glow, ring: 0.46,
  body(b, r, T) {
    b.add(pipe(r, 0.1, 8), T.steel, 0, 0, 0, { f: 'metal' }); b.art(pipe(r, 0.022, 4, [0, 0.105]), along(T.glow, 2));
    every(b, r, 2.6, (i) => { for (const z of [-0.045, 0.045]) b.cyl(0.17, 0.17, 0.05, i % 2 ? T.frame : T.accent, 0, 0, z, { r: X90, seg: 9, c: 0 }); for (let j = 0; j < 6; j++) { const a = (j / 6) * Math.PI * 2; b.cyl(0.022, 0.022, 0.18, T.dark, Math.cos(a) * 0.135, Math.sin(a) * 0.135, 0, { r: X90, seg: 6 }); } });
    every(b, r, 5.2, () => { b.cyl(0.108, 0.108, 0.5, SIGN.yellow, 0, 0, -0.9, { r: X90, seg: 12, c: 0 }); b.add(new THREE.ConeGeometry(0.109, 0.3, 12, 1, true), SIGN.ink, 0, 0, -1.0, { r: [-Math.PI / 2, 0, 0] }); });
  },
  end(b, T, start) { const z = start ? 1 : -1; b.cyl(0.2, 0.2, 0.12, T.accent, 0, 0, z * 0.06, { r: X90, seg: 16, c: 0.03 }); b.add(new THREE.TorusGeometry(0.17, 0.035, 8, 18), T.main, 0, 0, z * 0.24); for (const a of [0, Math.PI / 2]) b.cyl(0.02, 0.02, 0.34, T.main, 0, 0, z * 0.24, { r: [0, 0, a], seg: 6 }); b.cyl(0.04, 0.04, 0.26, T.steel, 0, 0, z * 0.14, { r: X90, seg: 8, f: 'metal' }); },
};

export const RAILS: Record<string, Look> = { cable, neon, rope, pipe: tubeLook };

/** Куски не длиннее max метров: далёкий конец троса отсекается отдельно. */
function split(p: Path, max: number): Run[] {
  const out: Run[] = []; let run: Run = { pts: [v3(...(p.pts[0] as unknown as V3))], at: [0] };
  const push = (x: THREE.Vector3, d: number) => { run.pts.push(x); run.at.push(d); };
  for (let i = 1; i < p.pts.length; i++) {
    const a = p.pts[i - 1], c = p.pts[i], from = p.at[i - 1], len = p.at[i] - from;
    for (;;) {
      const edge = run.at[0] + max; if (p.at[i] <= edge + 0.01) break;
      const f = (edge - from) / len; if (f > 1e-4) push(v3(a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, a[2] + (c[2] - a[2]) * f), edge);
      out.push(run); run = { pts: [run.pts[run.pts.length - 1].clone()], at: [run.at[run.at.length - 1]] };
      if (f <= 1e-4 && run.at[0] >= edge) break;
    }
    if (len > 1e-3) push(v3(c[0], c[1], c[2]), p.at[i]);
  }
  if (run.pts.length > 1) out.push(run);
  return out;
}

export function buildRail(s: Shop, r: Rail, look: Look): Unit {
  const { path, def } = r, { min, max, length } = path, T = s.theme, at = v3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2), radius = Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2 + 1.2;
  const lit: Part[] = [];
  for (const run of split(path, 40).map(ease)) {
    const box = new THREE.Box3().setFromPoints(run.pts), c = box.getCenter(v3()), o = run.pts[0].clone();
    s.parts.focus(c.x, c.y, c.z, box.getSize(v3()).length() / 2 + 1);
    for (const p of run.pts) p.sub(o);
    lit.push(s.parts.add((b) => look.body(b, run, T)).at(o.x, o.y, o.z));
  }
  const p: V3 = [0, 0, 0], d: V3 = [0, 0, 0], c = hue(look.color(T)), x = v3(), y = v3(), o = v3();
  for (const start of [true, false]) {
    path.point(start ? 0 : length, p); path.dir(start ? 0 : length, d); s.parts.focus(p[0], p[1], p[2], 2);
    const q = aim(v3(d[0], d[1], d[2])); lit.push(s.parts.add((b) => look.end(b, T, start)).at(p[0], p[1], p[2]).turn(q[0], q[1], q[2]));
  }
  path.point(0, p); path.dir(0, d); const head = v3(p[0], p[1], p[2]), dir = v3(d[0], d[1], d[2]), side = v3().crossVectors(dir, Math.abs(dir.y) > 0.98 ? v3(1, 0, 0) : up).normalize(), over = v3().crossVectors(side, dir);
  let k = s.world.works(def) ? 1 : 0, flash = 0;
  const lamps = Math.max(1, Math.round(length / 9));
  return { id: def.id, at, r: radius, update(dt, t, near) {
    k = toward(k, s.world.works(def) ? 1 : 0, dt, 0.7); flash = Math.max(0, flash - dt * 1.2);
    const way = t * def.speed; for (const q of lit) { q.glow = 0.07 + 0.93 * k + flash * 2; q.scroll = way % 5000; }
    if (!near || k < 0.03) return;
    for (let i = 0; i < lamps; i++) { path.point((way + i * (length / lamps)) % length, p); s.light.glow(p[0], p[1] + 0.05, p[2], 0.9, c, 1.5, 0.75 * k, 0.1); }
    // Начало: кольца, втягивающиеся в трос, и стрелки над ним.
    for (let i = 0; i < 2; i++) { const f = (t * 0.55 + i * 0.5) % 1, w = look.ring * 2 * (1.5 - f * 0.9); o.copy(head).addScaledVector(dir, f * 1.2 - 0.3); s.light.plane(K.ripple, o, x.copy(side).multiplyScalar(w), y.copy(over).multiplyScalar(w), c, 1.6, k * Math.sin(f * Math.PI) * 0.9); }
    const lift = def.pose === 'hang' ? -0.42 : 0.4; o.copy(head).addScaledVector(dir, 1.3).addScaledVector(over, lift); s.light.plane(K.chevrons, o, x.copy(side).multiplyScalar(0.55), y.copy(dir).multiplyScalar(2.4), c, 1.5, k * 0.9, 2.4, 0.6, 0.7);
  }, switched(on) { if (on) flash = 1; const n = Math.min(24, Math.round(length)); for (let i = 0; i < n; i++) { path.point(((i + Math.random()) / n) * length, p); s.motes.burst(S.sparkCyan, 3, p[0], p[1], p[2], 0, 1.4, 0, 0.08, 1.8); } } };
}
