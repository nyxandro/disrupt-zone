/** Площадки. Столкновения — блоки описания, поэтому всё, на чём можно стоять, повторяет их точно, а красота висит снизу и по краям. */
import * as THREE from 'three';
import type { LocalBox, Mover } from '../../../shared/sim/machines';
import { S } from '../../fx/styles';
import type { Builder } from '../../world/props/build';
import * as Form from '../../world/props/forms';
import { block, danger, art, fill, plate, tape, text, FAT, HAND, INK } from './art';
import type { Part } from './parts';
import { K } from './sheets';
import { rise, rnd, v3, type Shop, type Unit } from './shop';
import { SIGN, hue } from './theme';

/** Площадка в работе: где она, куда едет и как быстро. */
interface Run { p: THREE.Vector3; v: THREE.Vector3; /** Пройдено метров, со знаком. */ way: number; /** 0 стоит … 1 едет. */ go: number }
type Move = (r: Run, dt: number, t: number, near: boolean) => void;
/** Настил: середина и размеры главного блока; верх всегда на y. */
interface Deck { x: number; y: number; z: number; w: number; h: number; d: number }
type Look = (s: Shop, root: Part, deck: Deck, m: Mover, note: string) => Move;

const X90 = [Math.PI / 2, 0, 0] as const, Z90 = [0, 0, Math.PI / 2] as const, UP = [-Math.PI / 2, 0, 0] as const, BACK = [0, Math.PI, 0] as const, NO = [0, 0, 0] as const;
const box = (b: Builder, w: number, h: number, d: number, c: string, x: number, y: number, z: number, cut = 0.02) => b.box(w, h, d, c, x, y, z, { c: cut });
/** Четыре стороны настила: середина, длина и поворот лицом наружу. */
const sides = (k: Deck) => [[0, k.d / 2, k.w, 0], [0, -k.d / 2, k.w, Math.PI], [k.w / 2, 0, k.d, Math.PI / 2], [-k.w / 2, 0, k.d, -Math.PI / 2]] as const;

/** Рифлёная плита с кантом: общая для техники. */
function plateDeck(b: Builder, s: Shop, k: Deck, th = Math.min(k.h, 0.3)) {
  const T = s.theme;
  box(b, k.w, th, k.d, T.frame, k.x, k.y - th / 2, k.z, 0.045); box(b, k.w - 0.3, 0.02, k.d - 0.3, T.dark, k.x, k.y - 0.004, k.z, 0.006);
  const nx = Math.max(2, Math.round((k.w - 0.4) / 0.34)), nz = Math.max(2, Math.round((k.d - 0.4) / 0.34));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) b.box(0.17, 0.012, 0.04, T.steel, k.x + ((i + 0.5) / nx - 0.5) * (k.w - 0.4), k.y + 0.004, k.z + ((j + 0.5) / nz - 0.5) * (k.d - 0.4), { r: [0, (i + j) % 2 ? 0.78 : -0.78, 0], c: 0, f: 'metal' });
  b.in(k.x, k.y, k.z, NO, () => { for (const [x, z, len, yaw] of sides(k)) b.in(x, 0, z, [0, yaw, 0], () => { tape(b, len - 0.1, 0.09, 0, 0.0125, -0.075, UP); box(b, len - 0.16, 0.05, 0.03, T.accent, 0, -th * 0.5, 0.004, 0.01); }); });
}

const lift: Look = (s, root, k) => {
  const { theme: T, parts } = s, rail = 1.02, a = hue(SIGN.go);
  parts.add((b) => {
    plateDeck(b, s, k);
    // Перила стоят по углам: середина каждой стороны свободна, чтобы сойти можно было куда угодно.
    b.in(k.x, k.y, k.z, NO, () => {
      const lx = Math.min(0.75, k.w * 0.24), lz = Math.min(0.75, k.d * 0.24);
      for (const q of [-1, 1]) for (const e of [-1, 1]) {
        const x = q * (k.w / 2 - 0.08), z = e * (k.d / 2 - 0.08);
        b.cyl(0.045, 0.055, rail, T.accent, x, rail / 2, z, { seg: 10 }); b.add(Form.puff(0.13, 0.13, 0.13, 2.4, 2), T.main, x, rail + 0.03, z);
        for (const [px, pz] of [[x - q * lx, z], [x, z - e * lz]]) { b.cyl(0.03, 0.03, rail - 0.14, T.steel, px, rail / 2 - 0.06, pz, { seg: 8, f: 'metal' }); b.cyl(0.05, 0.06, 0.05, T.dark, px, 0.02, pz, { seg: 8 }); }
        b.tube([[x - q * lx, 0.02, z], [x - q * lx, rail - 0.1, z], [x - q * (lx - 0.12), rail - 0.02, z], [x, rail - 0.02, z]], 0.028, T.accent, { seg: 14, rad: 6 }); b.tube([[x, 0.02, z - e * lz], [x, rail - 0.1, z - e * lz], [x, rail - 0.02, z - e * (lz - 0.12)], [x, rail - 0.02, z]], 0.028, T.accent, { seg: 14, rad: 6 });
        b.cyl(0.02, 0.02, lx, T.steel, x - (q * lx) / 2, rail * 0.52, z, { r: Z90, seg: 6, f: 'metal' }); b.cyl(0.02, 0.02, lz, T.steel, x, rail * 0.52, z - (e * lz) / 2, { r: X90, seg: 6, f: 'metal' });
      }
    });
    // Подбрюшье: рама-ножницы и двигатель.
    const y = k.y - Math.min(k.h, 0.3); b.in(k.x, y, k.z, NO, () => {
      box(b, k.w * 0.7, 0.16, k.d * 0.5, T.dark, 0, -0.08, 0, 0.04); for (const q of [-1, 1]) { b.cyl(0.13, 0.13, k.d * 0.56, T.steel, q * k.w * 0.22, -0.2, 0, { r: X90, seg: 12, f: 'metal' }); for (const e of [-1, 1]) b.cyl(0.17, 0.17, 0.06, T.accent, q * k.w * 0.22, -0.2, e * k.d * 0.28, { r: X90, seg: 12 }); }
      box(b, 0.34, 0.24, 0.34, T.main, 0, -0.24, 0, 0.05);
    });
    b.pic(0.72, 0.18, plate(['ЛИФТ №-1'], T.dark, T.glow, { w: 256, h: 64, edge: T.glow, lit: true }), k.x, k.y - 0.14, k.z + k.d / 2 + 0.024); b.pic(0.72, 0.18, plate(['ЛИФТ №-1'], T.dark, T.glow, { w: 256, h: 64, edge: T.glow, lit: true }), k.x, k.y - 0.14, k.z - k.d / 2 - 0.024, { r: BACK });
  }, { up: root });
  const lamps = parts.add((b) => { for (const q of [-1, 1]) for (const e of [-1, 1]) b.lamp(Form.puff(0.07, 0.05, 0.07, 2.4, 2), T.glow, 3, k.x + q * (k.w / 2 - 0.08), k.y + rail + 0.1, k.z + e * (k.d / 2 - 0.08)); }, { up: root });
  const c = hue(T.glow), x = v3(), y = v3(), o = v3();
  return (r, _dt, t, near) => {
    lamps.glow = 0.35 + (r.go > 0.02 ? 0.65 + 0.5 * Math.sin(t * 10) : 0.25 * Math.sin(t * 2));
    if (!near) return;
    // Стрелки на полу и на торцах: куда едем.
    const up = r.v.y >= -0.01 ? 1 : -1, flat = Math.hypot(r.v.x, r.v.z) > Math.abs(r.v.y), color = r.go > 0.02 ? a : c, k0 = 0.35 + r.go * 0.65;
    if (flat) s.light.floor(K.chevrons, r.p.x + k.x, r.p.y + k.y + 0.014, r.p.z + k.z, 0.9, Math.min(k.w, k.d) - 0.5, Math.atan2(-r.v.x, -r.v.z), color, 1.5, k0, 1.4, 0.55, 0.3);
    else for (const [sx, sz, len, yaw] of sides(k)) {
      o.set(r.p.x + k.x + sx * 1.012, r.p.y + k.y + rail * 0.5, r.p.z + k.z + sz * 1.012); if (len < 1.2) continue;
      for (const q of [-1, 1]) { x.set(Math.cos(yaw) * 0.26, 0, -Math.sin(yaw) * 0.26); y.set(0, up * (rail - 0.2), 0); s.light.plane(K.chevrons, v3x.copy(o).addScaledVector(x, (q * (len / 2 - Math.min(0.75, len * 0.24) * 0.5 - 0.08)) / 0.26), x, y, color, 1.5, k0 * 0.8, 1.2, 0.3, 0.15); }
    }
    s.light.glow(r.p.x + k.x, r.p.y + k.y - k.h - 0.25, r.p.z + k.z, Math.max(k.w, k.d) * 1.1, c, 0.6, 0.35);
  };
};
const v3x = v3();

const platform: Look = (s, root, k) => {
  const { theme: T, parts } = s, th = Math.min(k.h, 0.34), R = Math.min(k.w, k.d), ex = k.w / 2 - R * 0.2, ez = k.d / 2 - R * 0.2, corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
  parts.add((b) => b.in(k.x, k.y, k.z, NO, () => {
    b.plate(k.w, th * 0.55, k.d, R * 0.16, T.main, 0, -th * 0.275, 0, { c: 0.05, seg: 5 }); b.plate(k.w - 0.34, 0.02, k.d - 0.34, R * 0.12, T.frame, 0, 0.001, 0, { c: 0.008, seg: 5 }); b.plate(k.w * 0.92, th * 0.5, k.d * 0.92, R * 0.14, T.dark, 0, -th * 0.72, 0, { c: 0.06, seg: 5 });
    // Насечка настила: крупные плиты со швами.
    for (const x of [-0.25, 0.25]) box(b, 0.03, 0.01, k.d - 0.5, T.dark, x * k.w, 0.01, 0, 0); box(b, k.w - 0.5, 0.01, 0.03, T.dark, 0, 0.01, 0, 0);
    for (const [q, e] of corners) { b.cyl(0.05, 0.05, 0.02, T.steel, q * (k.w / 2 - 0.3), 0.012, e * (k.d / 2 - 0.3), { seg: 6, f: 'metal' }); b.in(q * ex, -th, e * ez, NO, () => {
      b.add(Form.turn([[0.001, 0.02], [0.2, 0.02], [0.24, -0.08], [0.2, -0.2], [0.26, -0.34], [0.2, -0.35], [0.14, -0.22], [0.001, -0.2]].reverse().map(([a, y]) => [a * R * 0.62, y * R * 0.62] as const), 16), T.steel, 0, 0, 0, { f: 'metal' }); b.add(new THREE.TorusGeometry(R * 0.145, R * 0.02, 6, 16), T.accent, 0, -R * 0.06, 0, { r: X90 });
    }); }
    b.add(Form.puff(R * 0.5, th * 0.9, R * 0.5, 3, 4), T.frame, 0, -th * 1.05, 0); b.cyl(R * 0.1, R * 0.13, 0.12, T.accent, 0, -th * 1.5, 0, { seg: 12 });
  }), { up: root });
  const edge = parts.add((b) => b.in(k.x, k.y, k.z, NO, () => {
    for (const [x, z, len, yaw] of sides(k)) b.lamp(Form.box(len - R * 0.36, 0.035, 0.02, 0), T.glow, 2, x * 1.004, -th * 0.3, z * 1.004, { r: [0, yaw, 0] });
    for (const [q, e] of corners) b.lamp(Form.cyl(R * 0.1, R * 0.1, 0.02, 12, 0), T.glow, 3.4, q * ex, -th - R * 0.135, e * ez); b.lamp(Form.cyl(R * 0.07, R * 0.05, 0.05, 12, 0), T.glow2, 2.6, 0, -th * 1.5 - 0.07, 0);
  }), { up: root });
  const c = hue(T.glow), a = v3(), z = v3();
  return (r, dt, t, near) => {
    edge.glow = 0.8 + 0.2 * Math.sin(t * 3 + r.p.x); if (!near) return;
    corners.forEach(([q, e], i) => {
      const len = R * (0.42 + 0.1 * Math.sin(t * 23 + i * 2) + r.go * 0.25); a.set(r.p.x + k.x + q * ex, r.p.y + k.y - th - R * 0.13, r.p.z + k.z + e * ez); z.set(a.x - r.v.x * 0.05, a.y - len, a.z - r.v.z * 0.05);
      s.light.ribbon(K.steam, a, z, R * 0.34, c, 2.2, 0.95, 1, i * 0.7); s.light.glow(a.x, a.y - 0.06, a.z, R * 0.5, c, 1.4, 0.7);
      s.motes.spray(S.risePixel, 5, dt, a.x, a.y - 0.1, a.z, 0, -1.8, 0, 0.06, 0.3, 0.9);
    });
  };
};

const tram: Look = (s, root, k, m) => {
  const { theme: T, parts, world } = s, p0 = m.path.pts[0], dir = v3(), R = 0.24, th = Math.min(k.h, 0.34), under = k.y - th;
  const p1 = m.path.pts[m.path.pts.length - 1]; dir.set(p1[0] - p0[0], 0, p1[2] - p0[2]); const alongX = Math.abs(dir.x) > Math.abs(dir.z), L = alongX ? k.w : k.d, W = alongX ? k.d : k.w, turn = alongX ? Math.PI / 2 : 0;
  // Дальше Z — вдоль рельсов.
  parts.add((b) => b.in(k.x, k.y, k.z, [0, turn, 0], () => {
    box(b, W, th * 0.7, L, T.accent, 0, -th * 0.35, 0, 0.05); box(b, W - 0.24, 0.02, L - 0.24, T.dark, 0, 0.0, 0, 0.005);
    const n = Math.round((L - 0.3) / 0.28); for (let i = 0; i < n; i++) box(b, W - 0.3, 0.02, 0.24, i % 2 ? SIGN.wood : SIGN.woodDark, 0, 0.004, ((i + 0.5) / n - 0.5) * (L - 0.3), 0.006);
    box(b, W * 0.7, th * 0.7, L * 0.94, T.dark, 0, -th * 0.95, 0, 0.04);
    for (const e of [-1, 1]) {
      box(b, W * 0.9, 0.2, 0.12, T.dark, 0, -th * 0.6, e * (L / 2 + 0.05), 0.04); for (const q of [-1, 1]) { b.cyl(0.09, 0.09, 0.16, T.steel, q * W * 0.32, -th * 0.6, e * (L / 2 + 0.14), { r: X90, seg: 12, f: 'metal' }); b.cyl(0.14, 0.14, 0.05, T.main, q * W * 0.32, -th * 0.6, e * (L / 2 + 0.22), { r: X90, seg: 14 }); }
      tape(b, W * 0.86, 0.12, 0, -th * 0.6, e * (L / 2 + 0.115), e > 0 ? NO : BACK);
    }
    for (const q of [-1, 1]) { b.pic(Math.min(1.5, L * 0.6), 0.2, plate(['ВОЗИМ ТЕХДОЛГ С 2007'], T.dark, '#ffffff', { w: 420, h: 56 }), q * (W / 2 + 0.004), -th * 0.34, 0, { r: [0, (q * Math.PI) / 2, 0] }); for (const e of [-1, 1]) b.cyl(0.07, 0.07, 0.24, T.steel, q * W * 0.4, under - k.y - 0.12, e * L * 0.32, { seg: 8, f: 'metal' }); }
  }), { up: root });
  const lamps = parts.add((b) => b.in(k.x, k.y, k.z, [0, turn, 0], () => { for (const e of [-1, 1]) for (const q of [-1, 1]) b.lamp(Form.puff(0.16, 0.12, 0.08, 3, 2), e > 0 ? '#fff0c4' : SIGN.danger, 2.6, q * W * 0.44, -th * 0.2, e * (L / 2 + 0.03)); }), { up: root });
  // Бортики из описания: те же блоки, но нарядные.
  const wheels = [-1, 1].flatMap((e) => [-1, 1].map((q) => {
    const w = parts.add((b) => { b.cyl(R, R, 0.1, T.dark, 0, 0, 0, { r: Z90, seg: 18, c: 0.02 }); b.cyl(R * 1.16, R * 1.16, 0.03, T.steel, -q * 0.05, 0, 0, { r: Z90, seg: 18, f: 'metal' }); b.cyl(R * 0.35, R * 0.35, 0.14, T.accent, 0, 0, 0, { r: Z90, seg: 10 }); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; b.cyl(0.03, 0.03, 0.12, T.steel, 0, Math.cos(a) * R * 0.66, Math.sin(a) * R * 0.66, { r: Z90, seg: 6, f: 'metal' }); } }, { up: root });
    const lx = q * W * 0.4, lz = e * L * 0.32; w.at(k.x + (alongX ? lz : lx), under - 0.24, k.z + (alongX ? -lx : lz)); w.r.set(0, turn, 0, 'YXZ'); return w;
  }));
  // Рельсы со шпалами вдоль всего пути; к полу, если он близко, — на опорах.
  const line = parts.add(null), y = under - 0.24 - R;
  parts.add((b) => {
    const pt = v3(), half = W * 0.4;
    for (let i = 1; i < m.path.pts.length; i++) {
      const a = m.path.pts[i - 1], c = m.path.pts[i], dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2], len = Math.hypot(dx, dy, dz); if (len < 0.05) continue;
      const yaw = Math.atan2(dx, dz), pitch = -Math.asin(dy / len), ends = L / 2 + 0.4;
      b.in((a[0] + c[0]) / 2 + k.x, (a[1] + c[1]) / 2 + y, (a[2] + c[2]) / 2 + k.z, [pitch, yaw, 0], () => {
        const full = len + ends * 2 / Math.max(1, m.path.pts.length - 1);
        for (const q of [-1, 1]) { b.box(0.05, 0.1, full, T.steel, q * half, -0.05, 0, { c: 0.01, f: 'metal' }); b.box(0.14, 0.03, full, T.steel, q * half, -0.115, 0, { c: 0, f: 'metal' }); }
        const n = Math.min(90, Math.round(full / 0.62)); for (let j = 0; j < n; j++) b.box(half * 2 + 0.5, 0.07, 0.2, j % 2 ? SIGN.woodDark : SIGN.wood, 0, -0.165, ((j + 0.5) / n - 0.5) * full, { c: 0.015 });
      });
      for (let d = 0; d <= len; d += 3) { const f = d / len; pt.set(a[0] + dx * f + k.x, a[1] + dy * f + y - 0.2, a[2] + dz * f + k.z); const h = world.ray(pt.x, pt.y, pt.z, 0, -1, 0, 5, true); if (h && h.t > 0.12) b.in(pt.x, pt.y, pt.z, [0, yaw, 0], () => { for (const q of [-1, 1]) b.box(0.12, h.t, 0.12, T.frame, q * half * 0.8, -h.t / 2, 0, { c: 0.02 }); b.box(half * 2, 0.1, 0.1, T.frame, 0, -0.1, 0, { c: 0.02 }); }); }
    }
  }, { up: line });
  const lit = hue('#fff0c4'), fwd = v3();
  return (r, dt, _t, near) => {
    for (const w of wheels) w.r.x = r.way / R; lamps.glow = 0.5 + r.go * 0.5; root.p.y = r.p.y + (r.go > 0.02 ? Math.sin(r.way * 5) * 0.008 : 0);
    if (!near) return;
    if (r.go > 0.05) { fwd.copy(r.v).normalize(); s.light.glow(r.p.x + k.x + fwd.x * (L / 2 + 0.3), r.p.y + k.y - th * 0.2, r.p.z + k.z + fwd.z * (L / 2 + 0.3), 1.1, lit, 1.2, 0.5 * r.go); if (Math.random() < dt * 5) s.motes.burst(S.spark, 5, wheels[0].world.elements[12], wheels[0].world.elements[13] - R, wheels[0].world.elements[14], -fwd.x * 2, 1, -fwd.z * 2, 0.03, 1.2); }
  };
};

const crane: Look = (s, root, k, m, note) => {
  const { theme: T, parts, world } = s, top = k.y, h = k.h, words = (note || 'ХРУПКОЕ:ЛЕГАСИ').split(':');
  parts.add((b) => b.in(k.x, top - h / 2, k.z, NO, () => {
    // Контейнер: гофра по бокам, уголки, вывеска.
    box(b, k.w - 0.08, h - 0.06, k.d - 0.08, T.accent, 0, 0, 0, 0.03);
    for (const [x, z, len, yaw] of sides(k)) b.in(x, 0, z, [0, yaw, 0], () => {
      const n = Math.round((len - 0.3) / 0.2); if (h > 0.5) for (let i = 0; i < n; i++) b.box(0.09, h - 0.24, 0.05, T.accent, ((i + 0.5) / n - 0.5) * (len - 0.3), 0, -0.025, { c: 0.02 });
      for (const e of [-1, 1]) box(b, len, 0.12, 0.08, T.dark, 0, e * (h / 2 - 0.06), -0.03, 0.02);
      const pw = Math.min(len * 0.7, 1.9), ph = Math.min(h * 0.5, 0.62); if (h > 0.5) { box(b, pw + 0.1, ph + 0.08, 0.03, T.dark, 0, 0, 0.002, 0.01); b.pic(pw, ph, plate(words, '#fff3df', '#d01530', { w: 420, h: 150, edge: '#d01530' }), 0, 0, 0.0185); }
    });
    for (const q of [-1, 1]) for (const e of [-1, 1]) { box(b, 0.14, h, 0.14, T.dark, q * (k.w / 2 - 0.07), 0, e * (k.d / 2 - 0.07), 0.02); box(b, 0.2, 0.16, 0.2, T.steel, q * (k.w / 2 - 0.1), h / 2 - 0.08, e * (k.d / 2 - 0.1), 0.03); }
    b.in(0, h / 2, 0, NO, () => { for (let i = -1; i <= 1; i += 2) tape(b, k.w - 0.5, 0.12, 0, 0.0065, i * (k.d / 2 - 0.26), UP); box(b, k.w - 0.44, 0.012, k.d - 0.44, T.frame, 0, 0, 0, 0.004); b.pic(0.7, 0.7, danger('bang'), 0, 0.0075, 0, { r: UP }); });
  }), { up: root });
  // Стропы сходятся к крюку выше головы, крюк — на тросе до самого потолка.
  const hy = 2.9; parts.add((b) => b.in(k.x, k.y, k.z, NO, () => {
    for (const q of [-1, 1]) for (const e of [-1, 1]) { const a = v3(q * (k.w / 2 - 0.1), 0, e * (k.d / 2 - 0.1)), c = v3(0, hy - 0.12, 0), d = c.clone().sub(a), l = d.length(), mid = a.clone().add(c).multiplyScalar(0.5), e2 = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.divideScalar(l))); b.cyl(0.018, 0.018, l, T.steel, mid.x, mid.y, mid.z, { r: [e2.x, e2.y, e2.z], seg: 6, c: 0, f: 'metal' }); }
    b.add(new THREE.TorusGeometry(0.13, 0.035, 8, 16), T.steel, 0, hy, 0, { f: 'metal' }); b.tube([[0, hy + 0.42, 0], [0, hy + 0.26, 0], [0.13, hy + 0.12, 0], [0.09, hy - 0.05, 0], [-0.05, hy - 0.07, 0], [-0.12, hy + 0.04, 0]], 0.045, T.accent, { seg: 18, rad: 7 });
    box(b, 0.42, 0.46, 0.3, T.accent, 0, hy + 0.66, 0, 0.06); for (const z of [-1, 1]) { b.cyl(0.16, 0.16, 0.05, T.dark, 0, hy + 0.7, z * 0.16, { r: X90, seg: 16 }); b.pic(0.2, 0.2, danger('press'), 0, hy + 0.7, z * 0.187, z > 0 ? {} : { r: BACK }); } tape(b, 0.4, 0.05, 0, hy + 0.46, 0.152, NO);
  }), { up: root });
  const rope = parts.add((b) => { for (const q of [-0.06, 0.06]) b.cyl(0.022, 0.022, 1, T.steel, q, 0.5, 0, { seg: 6, c: 0, f: 'metal' }); }, { up: root }).at(k.x, k.y + hy + 0.88, k.z);
  const p = m.path.pts[0], high = p[1] + k.y + rise(world, p[0] + k.x, p[1] + k.y + 0.1, p[2] + k.z, 60);
  return (r) => { rope.s.y = Math.max(0.2, high - (r.p.y + k.y + hy + 0.88)); };
};

const book: Look = (s, root, k, _m, note) => {
  const { theme: T, parts } = s, th = k.h, name = (note || 'ДЕЛО № 404:сотрудник не найден').split(':');
  const cover = art(`cover|${T.accent}|${name.join('|')}`, 512, 384, (g, w, h) => {
    fill(g, T.accent, 0, 0, w, h); const l = g.createLinearGradient(0, 0, w, h); l.addColorStop(0, 'rgba(255,255,255,.25)'); l.addColorStop(1, 'rgba(0,0,0,.18)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 6; g.strokeRect(20, 20, w - 40, h - 40); fill(g, '#fff8ea', 90, 70, w - 180, 170); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(90, 70, w - 180, 170);
    block(g, [name[0]], 104, 80, w - 208, 90, { color: INK, font: FAT }); if (name[1]) block(g, [name[1]], 104, 164, w - 208, 60, { color: '#d01530', font: HAND });
    text(g, 'ГигаЧё · хранить вечно', w / 2, 300, { size: 34, color: 'rgba(255,255,255,.85)', max: w - 80 });
  });
  parts.add((b) => b.in(k.x, k.y, k.z, NO, () => {
    b.plate(k.w, 0.07, k.d, 0.06, T.accent, 0, -0.035, 0, { c: 0.02 }); b.plate(k.w, 0.07, k.d, 0.06, T.accent, 0, -th + 0.035, 0, { c: 0.02 }); b.cyl(th / 2 + 0.01, th / 2 + 0.01, k.d - 0.02, T.accent, -k.w / 2 + 0.02, -th / 2, 0, { r: X90, seg: 14, c: 0.02 });
    const n = Math.max(3, Math.round((th - 0.14) / 0.045)); for (let i = 0; i < n; i++) b.box(k.w - 0.16 - (i % 3) * 0.02, (th - 0.14) / n - 0.006, k.d - 0.14 - ((i * 7) % 4) * 0.02, i % 2 ? '#fff8ea' : '#efe6d4', 0.02, -0.07 - ((i + 0.5) * (th - 0.14)) / n, 0, { c: 0 });
    b.pic(k.w * 0.94, k.d * 0.94, cover, 0.02, 0.0015, 0, { r: UP }); b.pic(k.w * 0.94, k.d * 0.94, cover, 0, -th - 0.0015, 0, { r: [Math.PI / 2, 0, 0] });
    for (const [i, c] of [T.glow, '#ffd23f', T.glow2].entries()) box(b, 0.24, 0.02, 0.2, c, k.w / 2 + 0.05, -th * 0.45, (i - 1) * k.d * 0.24, 0.005);
    b.tube([[k.w * 0.2, -0.05, k.d / 2 - 0.02], [k.w * 0.2, -0.2, k.d / 2 + 0.06], [k.w * 0.24, -0.62, k.d / 2 + 0.08], [k.w * 0.2, -0.95, k.d / 2 + 0.03]], 0.03, '#ff3b47', { seg: 10, rad: 5 });
  }), { up: root });
  // Крылья: по три бумажных пера с каждой стороны, машут в разнобой.
  const wings = [-1, 1].map((q) => { const w = parts.add((b) => { for (let i = 0; i < 4; i++) b.add(Form.sideProfile([[-0.22, 0], [0.26, 0], [0.34, 0.03], [0.1, 0.06], [-0.2, 0.05]], 1.15 - i * 0.18, 0.004), i % 2 ? '#ffffff' : '#f3ecdc', q * (0.58 - i * 0.05), i * 0.02, -k.d * 0.26 + i * k.d * 0.17, { r: [0, q * (i - 1.5) * 0.14, 0] }); }, { up: root }).at(k.x + q * (k.w / 2 - 0.02), k.y - th * 0.42, k.z); return w; });
  const c = hue(T.glow);
  return (r, dt, t, near) => {
    const f = Math.sin(t * (4 + r.go * 5)), g = Math.cos(t * (4 + r.go * 5)); wings.forEach((w, i) => { const q = i ? 1 : -1; w.r.set(g * 0.18, 0, q * (0.12 + f * 0.62)); });
    if (!near) return; s.light.glow(r.p.x + k.x, r.p.y + k.y - th - 0.3, r.p.z + k.z, Math.max(k.w, k.d) * 1.3, c, 0.7, 0.35);
    s.motes.spray(S.confetti, 2.2, dt, r.p.x + k.x + rnd(-0.5, 0.5) * k.w, r.p.y + k.y - th, r.p.z + k.z + rnd(-0.5, 0.5) * k.d, 0, -0.4, 0, 0.1, 0.5, 1.5); s.motes.spray(S.twinkle, 5, dt, r.p.x + k.x, r.p.y + k.y - th - 0.1, r.p.z + k.z, 0, -0.5, 0, Math.min(k.w, k.d) * 0.5, 0.4, 0.8);
  };
};

const gear: Look = (s, root, k) => {
  const { theme: T, parts } = s, R = Math.max(k.w, k.d) * 0.62, th = Math.min(k.h, 0.36);
  parts.add((b) => b.in(k.x, k.y, k.z, NO, () => { b.plate(k.w, 0.12, k.d, Math.min(k.w, k.d) * 0.14, T.main, 0, -0.06, 0, { c: 0.03, seg: 5 }); b.plate(k.w - 0.3, 0.02, k.d - 0.3, 0.2, T.frame, 0, 0.0, 0, { c: 0.006 }); b.add(new THREE.TorusGeometry(Math.min(k.w, k.d) * 0.3, 0.03, 6, 28), T.accent, 0, 0.004, 0, { r: X90, s: [1, 1, 0.4] }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; b.cyl(0.055, 0.055, 0.02, T.steel, Math.cos(a) * k.w * 0.4, 0.008, Math.sin(a) * k.d * 0.4, { seg: 6, f: 'metal' }); } b.pic(0.5, 0.5, danger('bang'), 0, 0.012, 0, { r: UP }); }), { up: root });
  const big = parts.add((b) => cog(b, R, th, 14, T.accent, T.dark), { up: root }).at(k.x, k.y - 0.12 - th * 0.55, k.z);
  const small = parts.add((b) => { cog(b, R * 0.42, th * 0.8, 9, T.steel, T.dark); }, { up: root }).at(k.x + R * 1.0, k.y - 0.2 - th * 0.55 - th, k.z + R * 0.75), low = parts.add((b) => cog(b, R * 0.62, th * 0.8, 11, T.main, T.dark), { up: root }).at(k.x, k.y - 0.2 - th * 1.45, k.z);
  const axle = parts.add((b) => { b.cyl(0.13, 0.13, th * 3.2, T.steel, 0, -th * 1.4, 0, { seg: 12, f: 'metal' }); b.lamp(Form.puff(0.34, 0.2, 0.34, 2.4, 3), T.glow, 2.4, 0, -th * 3.0, 0); }, { up: root }).at(k.x, k.y - 0.1, k.z);
  const c = hue(T.glow);
  return (r, _dt, t, near) => { const a = t * 0.5 + r.way * 0.8; big.r.y = a; low.r.y = -a * 1.25; small.r.y = -a * 2.1; axle.glow = 0.75 + 0.25 * Math.sin(t * 4); if (near) s.light.glow(r.p.x + k.x, r.p.y + k.y - 0.1 - th * 3, r.p.z + k.z, 1.6, c, 1, 0.5); };
};
/** Шестерня плашмя: зубья, обод, спицы, ступица. */
export function cog(b: Builder, R: number, h: number, teeth: number, paint: string, dark: string) {
  const s = new THREE.Shape(), step = (Math.PI * 2) / teeth, at = (a: number, r: number) => [Math.cos(a) * r, Math.sin(a) * r] as const;
  for (let i = 0; i < teeth; i++) { const a = i * step; for (const [d, r] of [[-0.3, 0.84], [-0.18, 1], [0.18, 1], [0.3, 0.84]] as const) { const [x, y] = at(a + d * step, R * r); if (i === 0 && d === -0.3) s.moveTo(x, y); else s.lineTo(x, y); } }
  for (let i = 0; i < 5; i++) { const a0 = (i / 5) * Math.PI * 2 + 0.16, a1 = ((i + 1) / 5) * Math.PI * 2 - 0.16, hole = new THREE.Path(); hole.moveTo(...at(a0, R * 0.34)); hole.lineTo(...at(a0, R * 0.68)); hole.absarc(0, 0, R * 0.68, a0, a1, false); hole.lineTo(...at(a1, R * 0.34)); hole.absarc(0, 0, R * 0.34, a1, a0, true); s.holes.push(hole); }
  const g = new THREE.ExtrudeGeometry(s, { depth: h * 0.8, bevelEnabled: true, bevelSize: 0.02, bevelThickness: h * 0.1, bevelSegments: 1, curveSegments: 5 }); g.translate(0, 0, -h * 0.4); g.rotateX(-Math.PI / 2);
  b.add(g, paint); b.cyl(R * 0.2, R * 0.24, h * 1.3, dark, 0, 0, 0, { seg: 14 }); b.cyl(R * 0.09, R * 0.09, h * 1.45, '#dbe4ff', 0, 0, 0, { seg: 6, f: 'metal' });
}

export const MOVERS: Record<string, Look> = { lift, platform, tram, crane, book, gear };

/** Остальные блоки площадки: бортики, стенки, ступеньки — в тех же красках. */
function extras(s: Shop, root: Part, rest: readonly LocalBox[]) {
  const T = s.theme;
  if (rest.length) s.parts.add((b) => { for (const l of rest) { const w = l[3] - l[0], h = l[4] - l[1], d = l[5] - l[2], x = (l[0] + l[3]) / 2, y = (l[1] + l[4]) / 2, z = (l[2] + l[5]) / 2; box(b, w, h, d, T.main, x, y, z, 0.03); if (h > 0.3) { box(b, w + 0.03, 0.07, d + 0.03, T.accent, x, l[4] - 0.035, z, 0.015); const long = w > d, len = (long ? w : d) - 0.2; for (const q of [-1, 1]) if (len > 0.4 && h > 0.4) tape(b, len, 0.1, x + (long ? 0 : q * (w / 2 + 0.003)), l[1] + 0.12, z + (long ? q * (d / 2 + 0.003) : 0), [0, long ? (q > 0 ? 0 : Math.PI) : (q * Math.PI) / 2, 0]); } } }, { up: root });
}

export function buildMover(s: Shop, m: Mover, look: Look, note: string, clock: () => number): Unit {
  const { min, max } = m.path, area = (l: LocalBox) => (l[3] - l[0]) * (l[5] - l[2]), main = m.def.boxes.reduce((a, l) => (area(l) > area(a) ? l : a));
  const deck: Deck = { x: (main[0] + main[3]) / 2, y: main[4], z: (main[2] + main[5]) / 2, w: main[3] - main[0], h: main[4] - main[1], d: main[5] - main[2] };
  const at = v3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2), r = Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2 + Math.max(deck.w, deck.d) + 3;
  s.parts.focus(at.x, at.y, at.z, r);
  const root = s.parts.add(null), move = look(s, root, deck, m, note);
  extras(s, root, m.def.boxes.filter((l) => l !== main));
  const run: Run = { p: v3(), v: v3(), way: 0, go: 0 }, out: [number, number, number] = [0, 0, 0], was = v3();
  let fresh = true;
  return { id: m.def.id, at, r, update(dt, t, near) {
    m.pos(clock(), out); was.copy(run.p); run.p.set(out[0], out[1], out[2]);
    if (fresh || dt <= 0) fresh = false;
    else { run.v.copy(run.p).sub(was).divideScalar(dt); if (run.v.lengthSq() > 1600) run.v.set(0, 0, 0); }
    const speed = run.v.length(), sign = Math.abs(run.v.x) > Math.abs(run.v.z) ? Math.sign(run.v.x) : Math.sign(run.v.z);
    run.way += speed * dt * (sign || 1); run.go += (Math.min(1, speed / 1.2) - run.go) * Math.min(1, dt * 6);
    root.p.copy(run.p); move(run, dt, t, near);
  } };
}
