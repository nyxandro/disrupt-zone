/**
 * Хореография насмешек. body пишет полную позу с нуля, hands ставит ладони по точкам тела.
 * Приёмы: замах перед акцентом, перелёт после, голова и кисти запаздывают за корпусом.
 */
import * as THREE from 'three';
import { hand, hands, type Ctx } from './ctx';
import { at, hump, plateau, seg, track } from './keys';
import { C } from './pose';
import { LEFT, RIGHT } from './skeleton';

export interface Dance {
  body(c: Ctx, t: number, dur: number): void;
  hands(c: Ctx, t: number, w: number, dur: number): void;
}
const { sin, cos, abs, PI, max, min, floor } = Math;
const both = (c: Ctx, k: 'x' | 'y' | 'z' | 'p' | 'w' | 'k', v: number, mirror = false) => {
  const l = { x: C.lx, y: C.ly, z: C.lz, p: C.lp, w: C.lw, k: C.lk }[k], r = { x: C.rx, y: C.ry, z: C.rz, p: C.rp, w: C.rw, k: C.rk }[k];
  c.p[l] += mirror ? -v : v; c.p[r] += v;
};
/** Резкий ход с затуханием и маленьким перелётом: 0→1 за d секунд. */
const snap = (t: number, d: number) => { const k = t / d; return k <= 0 ? 0 : k >= 3 ? 1 : 1 - Math.exp(-4.2 * k) * cos(k * 3.4); };

// ───────────── 1. Ржёт в лицо ─────────────
const laugh: Dance = {
  body(c, t) {
    const { p } = c, breath = hump(t, 0, 0.4), point = plateau(t, 0.2, 0.4, 1.1, 1.35), slap = plateau(t, 1.15, 1.4, 2.15, 2.4), wipe = plateau(t, 2.2, 2.35, 2.6, 2.9);
    const ha = sin(t * 31), hit = abs(sin((t - 1.3) * 13)) ** 2;
    both(c, 'x', 0.05, true); both(c, 'w', -0.2, true); both(c, 'k', 0.15 + 0.25 * slap);
    p[C.hy] = -0.02 - 0.05 * point - 0.17 * slap + 0.012 * ha * (point + slap); p[C.hz] = 0.07 * breath + 0.12 * slap - 0.04 * point;
    p[C.hp] = 0.1 * breath + 0.06 * point - 0.3 * slap; p[C.sp] = 0.2 * breath + 0.05 * point - 0.42 * slap; p[C.cp] = 0.22 * breath + (0.1 + 0.055 * ha) * point - (0.42 + 0.05 * ha) * slap - 0.08 * wipe;
    p[C.cw] = 0.38 * point + 0.14 * slap; p[C.hw] = 0.12 * point; p[C.sr] = -0.06 * slap; p[C.cr] = 0.05 * sin(t * 6) * point - 0.12 * slap;
    p[C.dp] = 0.28 * breath + (0.16 + 0.08 * sin(t * 31 - 0.8)) * point + (0.35 + 0.09 * sin(t * 31 - 0.8)) * slap; p[C.dr] = 0.12 * sin(t * 6 - 0.6) * point + 0.16 * sin(t * 7) * slap; p[C.dw] = -0.42 * point - 0.1 * slap + 0.12 * wipe;
    p[C.rp] = -0.12 * slap; p[C.ry] = 0.05 * hit * slap; p[C.sq] = 0.04 * breath + 0.012 * ha * (point + slap) - 0.03 * hit * slap; p[C.look] = 0.75 * point + 0.35 * wipe;
    c.face = 'laugh'; c.mouth = 0.15 + 0.2 * breath + (0.45 + 0.4 * ha) * max(point, slap); c.point[RIGHT] = point;
  },
  hands(c, t, w) {
    const point = plateau(t, 0.16, 0.36, 1.1, 1.35), slap = plateau(t, 1.15, 1.4, 2.15, 2.4), wipe = plateau(t, 2.2, 2.35, 2.6, 2.9), hit = abs(sin((t - 1.3) * 13)) ** 2, ha = sin(t * 31), { m, sk } = c;
    // Левая держится за живот, чтобы не лопнул.
    hand(c, LEFT, 'hips', -0.06, 0.17 + 0.01 * ha, -m.belly - 0.05, w).aimElbow(-1, -0.1, 0.25, w).wrist(1.2, 0.2, 0, 0, w);
    hand(c, RIGHT, 'chest', 0.31, -0.13 + 0.018 * ha, -0.57, w * point).aimElbow(0.6, -0.8, 0, w * point).wrist(-1.3, 0, 0, 0, w * point);
    const k = sk.legs[RIGHT].mid;
    if (slap > 0) { const g = sk.goals[RIGHT], a = w * slap; g.p.x += (k.x + 0.05 - g.p.x) * a; g.p.y += (k.y + 0.1 + 0.24 * (1 - hit) - g.p.y) * a; g.p.z += (k.z - 0.02 - 0.05 * (1 - hit) - g.p.z) * a; g.aimElbow(1, 0.1, 0.5, a).wrist(0, 0.5 - 1 * hit, 0, 0, a); }
    hand(c, RIGHT, 'head', 0.09 + 0.02 * sin(t * 18), m.eyeY - 0.01, -m.face - 0.05, w * wipe).aimElbow(0.9, -0.5, -0.1, w * wipe).wrist(-0.8, 0.2, 0, 0, w * wipe);
  },
};

// ───────────── 2. Флосс ─────────────
const BEAT = 0.235;
/** Куда качнулись руки (−1 влево, +1 вправо) и какая рука впереди: каждые три удара меняются. */
const flossAt = (t: number) => { const b = max(0, t - 0.12) / BEAT, i = floor(b), k = min(1, (b - i) * 1.35), e = k * k * (3 - 2 * k), s = i % 2 ? 1 : -1; return t < 0.12 ? 0 : i === 0 ? s * e : s * (2 * e - 1); };
const floss: Dance = {
  body(c, t) {
    const { p } = c, s = flossAt(t), lag = flossAt(t - 0.06), b = 1 - s * s;
    both(c, 'x', 0.05, true); both(c, 'w', -0.22, true); both(c, 'k', 0.12);
    p[C.hx] = -0.085 * s; p[C.hy] = -0.045 - 0.035 * (1 - b); p[C.hr] = 0.15 * s; p[C.hw] = 0.2 * s; p[C.hz] = -0.02;
    p[C.sr] = -0.2 * s; p[C.sw] = -0.16 * s; p[C.cr] = -0.02 * s; p[C.cw] = -0.14 * lag; p[C.cp] = 0.04;
    p[C.lp] = -0.3 * max(0, s); p[C.rp] = -0.3 * max(0, -s); p[C.sq] = 0.03 * b - 0.015;
    p[C.dr] = 0.12 * lag; p[C.dw] = 0.06 * lag; p[C.dp] = 0.06 + 0.06 * b; p[C.look] = 0.9;
    c.face = 'smug';
  },
  hands(c, t, w) {
    const s = flossAt(t), lag = flossAt(t - 0.025), { m } = c, i = floor(max(0, t - 0.12) / BEAT), front = floor((i + 1) / 3) % 2;
    // Обе руки уходят в одну сторону: одна перед телом, другая за ним.
    for (const side of [LEFT, RIGHT] as const) {
      const fore = (side === LEFT) === (front === 0), z = fore ? -m.belly - 0.13 : m.back + 0.13, x = 0.45 * (side === LEFT ? s : lag) + (side === LEFT ? -0.05 : 0.05);
      hand(c, side, 'root', x + c.sk.pHips.x, c.sk.pHips.y + 0.02 + 0.07 * abs(s), c.sk.pHips.z + z * (0.55 + 0.45 * (1 - abs(s))), w).aimElbow(side === LEFT ? -1 : 1, 0.1, 0.6, w).wrist(0, 0, 0, 0, w);
    }
  },
};

// ───────────── 3. Присед уважения ─────────────
const teabag: Dance = {
  body(c, t) {
    const { p } = c, go = plateau(t, 0.1, 0.3, 1.72, 1.95), ph = (t - 0.2) / 0.31, k = 0.5 - 0.5 * cos(ph * PI * 2), d = k ** 0.8 * go, vel = sin(ph * PI * 2) * go, bow = plateau(t, 1.85, 2.02, 2.3, 2.6);
    both(c, 'x', 0.09, true); both(c, 'w', -0.5, true); both(c, 'k', 0.25 + 0.35 * d); both(c, 'p', -0.4 * d);
    p[C.hy] = -0.1 * go - 0.33 * d + 0.03 * (1 - k) * go; p[C.hz] = 0.05 * d; p[C.hp] = 0.12 * d; p[C.sp] = -0.12 * d - 0.05 * bow; p[C.cp] = -0.08 * d - 0.02 * vel; p[C.sq] = -0.05 * vel;
    p[C.dp] = -0.1 + 0.16 * d + 0.07 * vel - 0.34 * bow; p[C.dr] = 0.14 * sin(ph * PI) * go; p[C.look] = 0.6 * (1 - bow); p[C.hw] = 0.1 * sin(ph * PI) * go; p[C.cw] = 0.2 * bow;
    c.face = 'smug';
  },
  hands(c, t, w) {
    const go = plateau(t, 0.1, 0.3, 1.72, 1.95), ph = (t - 0.2) / 0.31, k = (0.5 - 0.5 * cos(ph * PI * 2 - 0.5)) * go, heart = plateau(t, 1.78, 1.98, 2.35, 2.6), { m } = c;
    hands(c, 'hips', m.waist + 0.035, 0.08, 0.02, w, 1, 0.1 + 0.25 * k, 0.55); c.sk.goals[RIGHT].wrist(0.9, 0.5, 0, 0, w); c.sk.goals[LEFT].wrist(-0.9, 0.5, 0, 0, w);
    // Под конец — ладонь к сердцу: ничего личного.
    hand(c, RIGHT, 'chest', -0.07, -0.14, -m.chestFront - 0.055, w * heart).aimElbow(0.95, -0.35, -0.1, w * heart).wrist(-1.1, 0.15, 0, 0, w * heart);
  },
};

// ───────────── 4. Лузер ─────────────
/** Пальцы вверх, большой — к левому плечу героя, то есть вправо для зрителя. */
const L_SIGN = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0), new THREE.Vector3(1, 0, 0)));
const loser: Dance = {
  body(c, t) {
    const { p } = c, wind = hump(t, 0, 0.26), on = plateau(t, 0.18, 0.34, 1.9, 2.2), s = sin((t - 0.3) * 9.6) * plateau(t, 0.3, 0.45, 1.25, 1.4), hop = abs(cos((t - 0.3) * 9.6)) * plateau(t, 0.3, 0.45, 1.25, 1.4), jab = plateau(t, 1.36, 1.46, 1.72, 1.86);
    both(c, 'x', 0.05, true); both(c, 'k', 0.1); both(c, 'w', -0.15, true);
    p[C.hx] = 0.07 * s; p[C.hy] = -0.03 - 0.05 * wind + 0.02 * hop - 0.04 * jab; p[C.hr] = -0.1 * s; p[C.sr] = 0.16 * s; p[C.cr] = 0.06 * s; p[C.hz] = 0.03 * on - 0.09 * jab;
    p[C.sp] = -0.06 * on - 0.12 * jab; p[C.cp] = 0.12 * on - 0.16 * jab; p[C.cw] = -0.15 * wind + 0.12 * on + 0.35 * jab; p[C.lp] = -0.4 * max(0, s); p[C.rp] = -0.4 * max(0, -s); p[C.sq] = 0.03 * hop - 0.03 * wind;
    p[C.dr] = -0.26 * s + 0.1 * on; p[C.dp] = -0.12 * on + 0.1 * jab; p[C.dw] = -0.12 * on - 0.2 * jab; p[C.look] = 0.95;
    c.face = t < 1.36 ? 'laugh' : 'smug'; c.mouth = 0.5 * plateau(t, 0.3, 0.4, 1.3, 1.4) * (0.6 + 0.4 * sin(t * 20)); c.point[RIGHT] = on; c.thumb[RIGHT] = on * (1 - jab);
  },
  hands(c, t, w) {
    const { m } = c, wind = hump(t, 0, 0.24), jab = plateau(t, 1.36, 1.46, 1.72, 1.86), up = seg(t, 0.12, 0.28);
    hand(c, LEFT, 'hips', -m.waist - 0.035, 0.08, 0.02, w).aimElbow(-1, 0.1, 0.5, w).wrist(-0.9, 0.5, 0, 0, w);
    hand(c, RIGHT, 'chest', 0.4, -0.2 - 0.15 * wind, -0.1, w * (1 - up)); hand(c, RIGHT, 'head', 0.015, m.eyeY + 0.15, -m.face - 0.05, w * up * (1 - jab)); hand(c, RIGHT, 'chest', 0.2, 0, -0.6, w * jab);
    // Указательный вверх, большой в сторону: спереди читается буква L.
    c.sk.goals[RIGHT].aimElbow(0.6, -1, 0.1, w).wrist(-1.45 * jab + 0.2, 0, 0, 0, w).orient(L_SIGN, w * up * (1 - jab));
  },
};

// ───────────── 5. Дэб ─────────────
const dab: Dance = {
  body(c, t) {
    const { p } = c, wind = hump(t, 0, 0.3), a = snap(t - 0.2, 0.09), b = snap(t - 0.98, 0.1), side = a * (1 - 2 * b), on = a * (1 - seg(t, 1.55, 1.8)), cross = hump(t, 0.86, 1.12), pulse = sin(max(0, t - 0.4) * 11) * 0.02 * on;
    both(c, 'x', 0.09, true); both(c, 'k', 0.2); both(c, 'w', -0.3, true);
    p[C.hy] = -0.03 - 0.13 * wind - 0.07 * on - 0.09 * cross + pulse; p[C.hx] = 0.075 * side; p[C.hr] = 0.05 * side; p[C.hw] = 0.14 * side;
    p[C.sr] = 0.1 * side; p[C.cr] = 0.14 * side; p[C.cw] = 0.24 * side; p[C.cp] = -0.18 * on - 0.16 * wind - 0.1 * cross; p[C.sp] = -0.08 * on;
    p[C.dp] = -0.44 * on; p[C.dw] = 0.34 * side; p[C.dr] = 0.2 * side; p[C.sq] = -0.05 * wind + 0.035 * on - 0.05 * cross; p[C.look] = 0.1 * (1 - on);
    p[C.lp] = -0.55 * max(0, -side); p[C.rp] = -0.55 * max(0, side); p[C.lk] += 0.2 * max(0, side); p[C.rk] += 0.2 * max(0, -side);
    c.face = 'smug';
  },
  hands(c, t, w) {
    const { m } = c, wind = 1 - seg(t, 0.14, 0.26), a = snap(t - 0.2, 0.09), b = snap(t - 0.98, 0.1), off = seg(t, 1.55, 1.8), L = a * (1 - b), R = b, keep = 1 - off;
    hands(c, 'chest', 0.34, -0.42 - 0.05 * wind, 0.02, w, 0.9, -0.1, 0.5);
    // Одна рука — стрела в небо, другая закрывает лицо сгибом локтя. Потом зеркально.
    for (const side of [LEFT, RIGHT] as const) {
      const s = side === LEFT ? -1 : 1, far = (side === LEFT ? L : R) * keep * w, near = (side === LEFT ? R : L) * keep * w;
      hand(c, side, 'chest', s * 0.62, 0.4, -0.12, far).aimElbow(s * 0.2, -1, 0.2, far).wrist(0, 0, 0, 0, far);
      hand(c, side, 'chest', -s * 0.24, 0.3, -m.face - 0.16, near).aimElbow(s * 0.75, 0.05, -0.8, near).wrist(0, 0.3, 0, 0, near);
    }
  },
};

// ───────────── 6. Робот ─────────────
/** Поза: разворот груди, наклон груди, крен, голова вбок, голова вниз, присед, предплечья правой и левой (−1 вниз, +1 вверх), разведение рук, локти, мах плеч вперёд. */
const RB: readonly (readonly number[])[] = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0.2, 0.3, 0],
  [0, 0, 0, 0, 0, -0.03, 1, -1, 1.35, 1.57, 0],
  [0, 0, 0, 0.7, 0, -0.03, -1, 1, 1.35, 1.57, 0],
  [0.6, 0, 0, 0.7, 0, -0.07, -1, 1, 1.35, 1.57, 0],
  [0.6, 0, 0, -0.7, 0, -0.07, 1, 1, 1.35, 1.57, 0],
  [-0.6, 0, 0.14, -0.7, 0, -0.07, 1, -1, 1.35, 1.57, 0],
  [0, -0.75, 0, 0, -0.35, -0.05, 0, 0, 0.12, 0.12, 0.7],
  [0, -0.75, 0.22, 0.4, -0.35, -0.05, 0, 0, 0.12, 0.9, 0.7],
  [0, -0.35, 0, 0, 0, -0.03, 0, 0, 0.1, 1.57, 0.35],
  [0, 0, 0, 0, 0, 0, 0, 0, 0.1, 1.57, 0],
  [0, 0.05, 0, 0, 0.1, 0, 0, 0, 0.1, 1.57, 0],
];
const STEP = 0.3;
const rb = (t: number, ch: number, late: number): number => {
  const b = max(0, t - late) / STEP, i = min(RB.length - 1, floor(b)), j = min(RB.length - 1, i + 1), from = RB[i][ch], to = RB[j][ch], k = (b - i) * STEP;
  // Быстрый доворот, упор и мелкая дрожь сервопривода.
  const e = k < 0.09 ? 0 : seg(k, 0.09, 0.17), ring = k > 0.17 ? Math.exp(-(k - 0.17) * 34) * sin((k - 0.17) * 95) * 0.16 : 0;
  return from + (to - from) * (e + ring);
};
const robot: Dance = {
  body(c, t) {
    const { p } = c, tw = rb(t, 0, 0);
    both(c, 'x', 0.03, true);
    p[C.cw] = tw * 0.75; p[C.sw] = tw * 0.45; p[C.cp] = rb(t, 1, 0) * 0.55; p[C.sp] = rb(t, 1, 0) * 0.55; p[C.cr] = rb(t, 2, 0.02); p[C.dw] = rb(t, 3, 0.05) - tw * 0.6; p[C.dp] = rb(t, 4, 0.03); p[C.hy] = -0.015 + rb(t, 5, 0); p[C.hz] = -rb(t, 1, 0) * 0.1;
    const ab = rb(t, 8, 0), el = rb(t, 9, 0.02), fw = rb(t, 10, 0);
    p[C.Rr] = ab; p[C.Lr] = -ab; p[C.Rp] = 1.45 * rb(t, 6, 0.02) + fw; p[C.Lp] = 1.45 * rb(t, 7, 0.04) + fw; p[C.Re] = max(0.05, el); p[C.Le] = max(0.05, el);
    // Шаг на месте: носки доворачиваются рывками.
    const st = floor(t / STEP), k = seg((t / STEP - st) * STEP, 0.09, 0.17), foot = st % 2 ? C.ly : C.ry; p[foot] = 0.05 * sin(k * PI); p[C.lw] = tw * 0.4 + 0.1; p[C.rw] = tw * 0.4 - 0.1;
    c.face = t < 2.95 ? 'idle' : 'smug'; c.mouth = floor(t / 0.15) % 4 === 1 ? 0.5 : 0;
  },
  hands(c, t, w) {
    // Маятник предплечий, когда робот «обесточен» и висит.
    const hang = plateau(t, 1.95, 2.1, 2.35, 2.5), s = sin((t - 1.95) * 9) * Math.exp(-(t - 1.95) * 1.6) * hang;
    for (const i of [LEFT, RIGHT] as const) { const g = c.sk.goals[i]; g.p.x += s * 0.16 * w; g.wrist(0, rb(t, 10, 0) > 0.3 ? -0.3 : 0, 0, 0, w); }
  },
};

// ───────────── 7. Медленные аплодисменты ─────────────
export const CLAPS = [0.48, 1.03, 1.58, 2.13] as const;
/** Раскрытие рук: медленно развёл, резко хлопнул, спружинил. */
const OPEN = track(0, 0.7, 0.2, 1, 0.4, 0.85, 0.48, 0, 0.56, 0.22, 0.8, 1, 0.94, 0.9, 1.03, 0, 1.11, 0.22, 1.35, 1, 1.49, 0.9, 1.58, 0, 1.66, 0.22, 1.9, 1, 2.04, 0.9, 2.13, 0, 2.22, 0.18, 2.5, 0.35);
const clap: Dance = {
  body(c, t) {
    const { p } = c, o = at(OPEN, t), hit = 1 - min(1, o * 3), no = sin(t * 4.6);
    p[C.lx] = -0.05; p[C.rx] = 0.07; p[C.rz] = -0.05; p[C.rw] = -0.45; p[C.lw] = 0.2; p[C.rk] = 0.25;
    p[C.hx] = -0.055; p[C.hr] = 0.09; p[C.sr] = -0.1; p[C.hz] = -0.03; p[C.hp] = 0.06; p[C.sp] = 0.1; p[C.cp] = 0.06 + 0.05 * o - 0.05 * hit; p[C.hy] = -0.02 - 0.012 * hit; p[C.cw] = 0.1; p[C.sq] = 0.012 * o - 0.01 * hit;
    p[C.dw] = 0.3 * no; p[C.dp] = 0.05 - 0.1 * abs(no) + 0.06 * plateau(t, 2.2, 2.35, 2.6, 2.8); p[C.dr] = 0.14 + 0.05 * sin(t * 2.3); p[C.look] = 0.85;
    c.face = 'smug';
  },
  hands(c, t, w) {
    const o = at(OPEN, t), { m } = c, z = -m.chestFront - 0.24, y = -0.14 + 0.05 * o;
    // Левая ладонь снизу-подставкой, правая бьёт сверху.
    hand(c, LEFT, 'chest', -0.05 - 0.2 * o, y - 0.05 * o, z + 0.03 * o, w).aimElbow(-0.95, -0.6, 0.25, w).wrist(1.1, 0.25, 0, 0, w);
    hand(c, RIGHT, 'chest', 0.055 + 0.24 * o, y + 0.02 + 0.09 * o, z + 0.03 * o, w).aimElbow(0.95, -0.55, 0.25, w).wrist(-0.6, 0.15 + 0.5 * o, 0, 0, w);
  },
};

// ───────────── 8. Поплачь мне тут ─────────────
const cry: Dance = {
  body(c, t) {
    const { p } = c, sob = abs(sin(t * 10.5)), wail = plateau(t, 1.12, 1.3, 1.72, 1.88), rub = 1 - wail, end = plateau(t, 2.24, 2.36, 2.6, 2.9), s = sin(t * 5.25);
    both(c, 'x', 0.005, true); both(c, 'w', 0.3, true); both(c, 'k', -0.2);
    p[C.hy] = -0.07 - 0.03 * sob * rub + 0.04 * wail; p[C.hx] = 0.04 * s * rub; p[C.hr] = -0.05 * s * rub; p[C.sr] = 0.08 * s * rub; p[C.sp] = -0.2 * rub * (1 - end) + 0.12 * wail; p[C.cp] = -(0.2 + 0.08 * sob) * rub * (1 - end) + 0.24 * wail; p[C.cr] = 0.05 * s * rub; p[C.sq] = 0.025 * sob * rub + 0.04 * wail - 0.02;
    p[C.dp] = (-0.22 - 0.05 * sob) * rub * (1 - end) + (0.38 + 0.05 * sin(t * 34)) * wail + 0.1 * end; p[C.dr] = 0.16 * s * rub * (1 - end) + 0.14 * sin(t * 9) * wail - 0.2 * end; p[C.dw] = 0.12 * sin(t * 9) * wail; p[C.look] = 0.4 * rub + 0.4 * end;
    p[C.lp] = -0.35 * max(0, s) * rub; p[C.rp] = -0.35 * max(0, -s) * rub;
    c.face = end > 0.4 ? 'smug' : 'cry'; c.mouth = 0.25 * sob * rub * (1 - end) + wail * (0.85 + 0.15 * sin(t * 34));
  },
  hands(c, t, w) {
    const { m } = c, wail = plateau(t, 1.12, 1.3, 1.72, 1.88), end = plateau(t, 2.24, 2.36, 2.6, 2.9), a = sin(t * 21), b = cos(t * 21);
    // Кулачки трут глаза, на рёве руки всплескивают, в конце — «ути-пути».
    hand(c, RIGHT, 'head', 0.085 + 0.014 * a, m.eyeY + 0.014 * b, -m.face - 0.05, w).aimElbow(0.95, -0.5, -0.25, w).wrist(-0.9 + 0.5 * a, 0.3, 0, 0, w);
    hand(c, LEFT, 'head', -0.085 + 0.014 * a, m.eyeY - 0.014 * b, -m.face - 0.05, w).aimElbow(-0.95, -0.5, -0.25, w).wrist(0.9 + 0.5 * a, 0.3, 0, 0, w);
    hands(c, 'chest', 0.46, 0.02 + 0.04 * sin(t * 24), -0.3, w * wail, 0.5, -0.9, 0.2); if (wail > 0) { c.sk.goals[RIGHT].wrist(-1.4, 0.4, 0, 0, w * wail); c.sk.goals[LEFT].wrist(1.4, 0.4, 0, 0, w * wail); }
    hand(c, RIGHT, 'chest', 0.12, 0.08, -0.58, w * end).aimElbow(0.6, -0.8, 0, w * end).wrist(-1.3, 0, 0, 0, w * end); hand(c, LEFT, 'hips', -m.waist - 0.035, 0.08, 0.02, w * end).aimElbow(-1, 0.1, 0.5, w * end); c.point[RIGHT] = end;
  },
};

export const DANCES: Readonly<Record<number, Dance>> = { 1: laugh, 2: floss, 3: teabag, 4: loser, 5: dab, 6: robot, 7: clap, 8: cry };
