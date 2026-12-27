/** Жесты покоя и разминка. Каждый — законченная сценка в секундах; w — общий вес с плавным входом и выходом. */
import type { Expression } from '../../contracts';
import { gunPose, hand, hands, type Ctx } from './ctx';
import { hump, plateau, seg } from './keys';
import { C } from './pose';
import { LEFT } from './skeleton';

export interface Gesture {
  name: string; dur: number; fade: number;
  /** Левая рука остаётся на оружии; оружие убирается за спину. */
  keepLeft?: boolean; stow?: boolean;
  face?: Expression;
  body(c: Ctx, t: number, w: number): void;
  hands?(c: Ctx, t: number, w: number): void;
}
const { sin, cos, abs, PI } = Math;
/** Оружие расслабленно висит в правой руке, пока левая занята. */
const lower = (c: Ctx, w: number) => {
  if (c.f.weapon === 3) return; // базука лежит на плече сама
  if (c.f.weapon === 5) gunPose(c, 0.33, -0.5, -0.08, -0.6, -0.15, 0.1, w); else gunPose(c, 0.24, -0.38, -0.16, -0.7, 0.35, 0.15, w);
};

/** Ноги вместе с телом отрываются от пола. */
const lift = (c: Ctx, h: number) => { const { p } = c; p[C.hy] += h; p[C.ly] += h; p[C.ry] += h; p[C.lp] -= h * 4; p[C.rp] -= h * 4; };

export const COMMON: readonly Gesture[] = [
  { // Чешет зад: вдумчиво, с чувством
    name: 'scratch', dur: 2.4, fade: 0.35, face: 'smug',
    body(c, t, w) { const { p } = c, k = plateau(t, 0.35, 0.55, 1.75, 2), s = sin(t * 30) * k; lower(c, w); p[C.hz] -= 0.07 * w; p[C.hp] -= 0.16 * w; p[C.hw] += (-0.25 + 0.04 * s) * w; p[C.cw] += 0.2 * w; p[C.sp] += 0.1 * w; p[C.dp] += (0.25 + 0.05 * s) * w; p[C.dr] += 0.2 * w; p[C.look] -= 0.4 * w; p[C.hx] += 0.04 * w; p[C.lp] -= 0.35 * w; p[C.lk] += 0.2 * w; },
    hands(c, t, w) { const s = sin(t * 30) * plateau(t, 0.35, 0.55, 1.75, 2); hand(c, LEFT, 'hips', -0.1 + 0.012 * s, -0.09 + 0.03 * s, c.m.back + 0.04, w).aimElbow(-0.9, 0.3, 0.5, w).wrist(-0.9, 0, 0, 0.35 * s, w); },
  },
  { // Скребёт затылок и соображает
    name: 'think', dur: 2.3, fade: 0.35,
    body(c, t, w) { const { p } = c, s = sin(t * 24) * plateau(t, 0.4, 0.6, 1.5, 1.8); lower(c, w * 0.7); p[C.dr] += (0.3 + 0.03 * s) * w; p[C.dp] += 0.14 * w; p[C.dw] -= 0.3 * w * seg(t, 0.2, 1.2); p[C.cr] += 0.09 * w; p[C.hx] -= 0.04 * w; p[C.hr] += 0.06 * w; p[C.look] -= 0.3 * w; },
    hands(c, t, w) { const s = sin(t * 24) * plateau(t, 0.4, 0.6, 1.5, 1.8); hand(c, LEFT, 'head', -c.m.side * 0.75, c.m.eyeY + 0.12 + 0.02 * s, 0.13, w).aimElbow(-1, -0.1, -0.35, w).wrist(-0.4, 0.4 + 0.2 * s, 0, 0, w); },
  },
  { // Смотрит на часы и топает: ну когда уже
    name: 'watch', dur: 2.6, fade: 0.3, face: 'angry',
    body(c, t, w) { const { p } = c, tap = abs(sin(t * 11)) * plateau(t, 0.4, 0.6, 2, 2.2), no = plateau(t, 1.5, 1.65, 2.2, 2.4); lower(c, w); p[C.look] -= 0.8 * w; p[C.dp] -= (0.42 * (1 - no) - 0.1 * no) * w; p[C.dw] += (0.2 + 0.32 * sin(t * 13) * no) * w; p[C.cp] -= 0.07 * w; p[C.rp] += 0.32 * tap * w; p[C.hx] -= 0.045 * w; p[C.hr] += 0.07 * w; p[C.cr] -= 0.04 * w; },
    hands(c, t, w) { hand(c, LEFT, 'chest', -0.03, -0.1 + 0.02 * sin(t * 3), -0.32, w).aimElbow(-1, -0.25, 0.05, w).wrist(-1.1, 0, 0, 0, w); },
  },
  { // Нюхает подмышку. Зря
    name: 'sniff', dur: 2.8, fade: 0.3, face: 'disgust',
    body(c, t, w) { const { p } = c, in_ = plateau(t, 0.35, 0.65, 1.25, 1.4), sn = abs(sin(t * 15)) * plateau(t, 0.65, 0.75, 1.15, 1.25), yuck = plateau(t, 1.3, 1.42, 2.4, 2.7); lower(c, w); p[C.look] -= 0.9 * w; p[C.dw] += (1 * in_ - 0.55 * yuck) * w; p[C.dp] += (-0.45 * in_ + 0.05 * sn * 2 + 0.22 * yuck) * w; p[C.dr] += (0.3 * in_ - 0.25 * yuck) * w; p[C.cr] += (0.18 * in_ - 0.22 * yuck) * w; p[C.cp] += 0.12 * yuck * w; p[C.hx] -= 0.04 * yuck * w; p[C.dw] += 0.1 * sin(t * 26) * plateau(t, 1.35, 1.45, 1.8, 2) * w; },
    hands(c, t, w) { const wave = plateau(t, 1.45, 1.65, 2.35, 2.6); hand(c, LEFT, 'chest', -0.42, 0.42, -0.02, w * (1 - wave)); if (wave > 0) hand(c, LEFT, 'head', -0.06 + 0.1 * sin(t * 24), c.m.eyeY - 0.04, -c.m.face - 0.12, wave * w); c.sk.goals[LEFT].aimElbow(-0.9, 0.25 - wave, 0.1, w).wrist(0.9 * wave, 0, 0, 0.5 * sin(t * 24) * wave, w); },
  },
  { // Хрустит шеей
    name: 'neck', dur: 2.2, fade: 0.25, keepLeft: true,
    body(c, t, w) { const { p } = c, a = plateau(t, 0.2, 0.55, 0.85, 1.05), b = plateau(t, 1.05, 1.35, 1.65, 2), pop = hump(t, 0.6, 0.7) - hump(t, 1.4, 1.5), sh = plateau(t, 0.1, 0.5, 1.6, 2); p[C.look] -= 0.5 * w; p[C.dr] += (0.5 * a - 0.5 * b + 0.16 * pop) * w; p[C.nr] += (0.22 * a - 0.22 * b) * w; p[C.dp] += 0.1 * w; p[C.cr] -= (0.1 * a - 0.1 * b) * w; p[C.cp] += 0.12 * sh * w; p[C.gy] += 0.03 * sh * w; },
  },
  { // Зевает во весь рот
    name: 'yawn', dur: 2.6, fade: 0.4,
    body(c, t, w) { const { p } = c, y = plateau(t, 0.35, 0.95, 1.6, 2.1); lower(c, w * 0.8); p[C.look] -= 0.7 * w; p[C.dp] += 0.42 * y * w; p[C.cp] += 0.26 * y * w; p[C.sp] += 0.1 * y * w; p[C.sq] += 0.035 * y * w; p[C.lp] -= 0.25 * y * w; p[C.rp] -= 0.25 * y * w; p[C.dr] += 0.12 * y * w; p[C.dw] += 0.16 * sin(t * 20) * plateau(t, 2, 2.1, 2.3, 2.45) * w; c.mouth = Math.max(c.mouth, y * w); },
    hands(c, t, w) { const y = plateau(t, 0.25, 0.7, 1.7, 2.2); hand(c, LEFT, 'head', 0.01, c.m.eyeY - 0.2, -c.m.face - 0.07, w * y).aimElbow(-1, -0.15, -0.1, w * y).wrist(1.1, 0.35, 0, 0, w * y); },
  },
];

const POUND: Gesture = { // Стучит по стволу: заработало
  name: 'pound', dur: 2, fade: 0.25,
  body(c, t, w) { const { p } = c, h = hump(t, 0.55, 0.72) + hump(t, 0.85, 1.02) + hump(t, 1.2, 1.42); gunPose(c, 0.06, -0.2, -0.25, 0.25, 0.75, -0.5, w); p[C.gy] -= 0.03 * h * w; p[C.gr] += 0.15 * h * w; p[C.look] -= 0.8 * w; p[C.dp] -= 0.38 * w; p[C.dw] += 0.15 * w; p[C.dr] += 0.18 * w; p[C.cp] -= (0.1 + 0.05 * h) * w; },
  hands(c, t, w) { const h = hump(t, 0.55, 0.72) + hump(t, 0.85, 1.02) + hump(t, 1.2, 1.42); hand(c, LEFT, 'gun', -0.09 - 0.09 * (1 - h), 0.15 + 0.07 * (1 - h), -0.14, w).aimElbow(-0.95, -0.1, 0.1, w).wrist(0.5, 0.3 - 0.5 * h, 0, 0, w); },
};

/** По оружию: свои привычки у каждого. */
export const GUN_GESTURES: readonly (readonly Gesture[])[] = [
  [POUND, { // Закинул на плечо, упёр руку в бок
    name: 'shoulder', dur: 3.4, fade: 0.4, face: 'smug',
    body(c, t, w) { const { p } = c, tap = hump(t % 0.7, 0, 0.3) * plateau(t, 0.6, 0.8, 2.7, 2.9); gunPose(c, 0.23, -0.13, -0.14, 2.05, -0.25, 0.1, w); p[C.gp] -= 0.16 * tap * w; p[C.gy] += 0.02 * tap * w; p[C.hx] += 0.05 * w; p[C.hr] -= 0.1 * w; p[C.sr] += 0.12 * w; p[C.dr] += 0.12 * w; p[C.dp] += 0.12 * w; p[C.lp] -= 0.3 * w; p[C.lk] += 0.25 * w; },
    hands(c, _t, w) { hand(c, LEFT, 'hips', -c.m.waist - 0.04, 0.07, 0.02, w).aimElbow(-1, 0, 0.5, w).wrist(-0.9, 0.5, 0, 0, w); },
  }],
  [{ // Крутанул дробовик на пальце, как ковбой
    name: 'twirl', dur: 1.9, fade: 0.2, face: 'smug',
    body(c, t, w) { const { p } = c, k = seg(t, 0.3, 1.25), catch_ = hump(t, 1.2, 1.5); gunPose(c, 0.27, -0.16 - 0.05 * catch_, -0.26, 0.15 - PI * 4 * k, 0.05, 0.1, w); p[C.cw] -= 0.2 * w; p[C.hy] -= 0.05 * (hump(t, 0.15, 0.45) + catch_) * w; p[C.dr] -= 0.12 * w; p[C.dp] -= 0.06 * catch_ * w; p[C.hx] += 0.04 * w; },
    hands(c, _t, w) { hand(c, LEFT, 'hips', -c.m.waist - 0.04, 0.07, 0.02, w).aimElbow(-1, 0, 0.5, w).wrist(-0.9, 0.5, 0, 0, w); },
  }, { // Заглядывает в раструб: чего не стреляет-то?
    name: 'peek', dur: 3, fade: 0.35, face: 'shock',
    body(c, t, w) { const { p } = c, near = plateau(t, 0.45, 0.8, 1.9, 2.05), jolt = hump(t, 1.95, 2.35); gunPose(c, 0.03, -0.42, -0.4, 1.78, 0.05, 0, w); p[C.gz] -= 0.06 * jolt * w; p[C.look] -= 0.9 * w; p[C.dp] += (-0.42 * near + 0.3 * jolt) * w; p[C.dr] += 0.22 * near * sin(t * 2.6) * w; p[C.cp] += (-0.18 * near + 0.25 * jolt) * w; p[C.hz] += 0.05 * jolt * w; p[C.hy] -= 0.04 * w; },
    hands(c, t, w) { const j = hump(t, 1.95, 2.4); hand(c, LEFT, 'chest', -0.3 - 0.12 * j, -0.2 + 0.3 * j, -0.25, w).aimElbow(-0.9, -0.5, 0.3, w).wrist(0.8, 0.5, 0, 0, w); },
  }],
  [{ // Дует на горячие вентиляторы и обмахивает
    name: 'blow', dur: 2.6, fade: 0.35,
    body(c, t, w) { const { p } = c, b = plateau(t, 0.6, 0.75, 1.2, 1.35) + plateau(t, 1.5, 1.65, 2, 2.15); gunPose(c, 0.16, -0.17, -0.24, 0.1, 0.95, -0.25, w); p[C.look] -= 0.9 * w; p[C.dp] -= (0.3 + 0.08 * b) * w; p[C.dw] += 0.1 * w; p[C.cp] -= (0.12 + 0.05 * b) * w; c.mouth = Math.max(c.mouth, 0.35 * b * w); },
    hands(c, t, w) { const s = sin(t * 22); hand(c, LEFT, 'gun', -0.17 + 0.05 * s, 0.1 + 0.05 * s, -0.4, w).aimElbow(-0.95, -0.2, 0.1, w).wrist(0.6, 0.2, 0, 0.5 * s, w); },
  }, { // Поправляет монокль, держа рельсу торчком
    name: 'monocle', dur: 2.4, fade: 0.35, face: 'smug',
    body(c, t, w) { const { p } = c; gunPose(c, 0.3, -0.3, -0.16, 1.45, 0, 0.1, w); p[C.cp] += 0.1 * w; p[C.dp] += (0.14 + 0.05 * hump(t, 0.9, 1.3)) * w; p[C.dr] -= 0.12 * w; p[C.hx] += 0.04 * w; p[C.hr] -= 0.06 * w; },
    hands(c, t, w) { hand(c, LEFT, 'head', -c.m.side * 0.42, c.m.eyeY + 0.01 + 0.01 * sin(t * 16), -c.m.face - 0.03, w).aimElbow(-1, -0.6, -0.1, w).wrist(0.6, 0.2, 0, 0, w); },
  }],
  [{ // Подкидывает базуку на плече и лупит по корпусу: принтер зажевал
    name: 'jam', dur: 2.4, fade: 0.3, face: 'angry',
    body(c, t, w) { const { p } = c, hop = abs(sin(plateau(t, 0.2, 0.3, 0.75, 0.85) * t * 11)) * plateau(t, 0.2, 0.3, 0.8, 0.9), b = hump(t, 1.15, 1.32) + hump(t, 1.45, 1.62) + hump(t, 1.75, 1.95); p[C.gy] += (0.05 * hop - 0.02 * b) * w; p[C.hy] -= (0.05 * hop + 0.03 * b) * w; p[C.dw] -= 0.5 * w; p[C.look] -= 0.5 * w; p[C.dp] += 0.1 * w; p[C.cr] -= 0.06 * b * w; p[C.dr] += 0.08 * b * w; },
    hands(c, t, w) { const b = hump(t, 1.15, 1.32) + hump(t, 1.45, 1.62) + hump(t, 1.75, 1.95), k = seg(t, 0.8, 1.1); hand(c, LEFT, 'gun', -0.13 - 0.12 * (1 - b), 0.17 + 0.07 * (1 - b), -0.24, w * k).aimElbow(-0.95, 0.2, 0, w * k).wrist(0.4, 0.4 - 0.6 * b, 0, 0, w * k); },
  }],
  [{ // Хлебнул из кулера
    name: 'drink', dur: 3, fade: 0.35, face: 'smug',
    body(c, t, w) { const { p } = c, d = plateau(t, 0.45, 0.85, 2, 2.3), g = sin(t * 14) * d; gunPose(c, 0.03, 0.06, -0.33, 0.35, 0.05, 0, w * d); p[C.gp] += 0.5 * d * w; p[C.look] -= 0.9 * w; p[C.dp] += (0.5 * d + 0.05 * g) * w; p[C.cp] += 0.2 * d * w; p[C.sp] += 0.1 * d * w; p[C.hz] -= 0.05 * d * w; p[C.dw] += 0.3 * sin(t * 18) * plateau(t, 2.35, 2.45, 2.7, 2.9) * w; c.mouth = Math.max(c.mouth, d * (0.5 + 0.2 * g) * w); }, keepLeft: true,
  }, { // Баюкает кулер
    name: 'rock', dur: 3.2, fade: 0.4, face: 'smug', keepLeft: true,
    body(c, t, w) { const { p } = c, s = sin(t * 3.4); gunPose(c, 0.17, -0.24, -0.22, 0.15, 0.95, 0.25 * s, w); p[C.gx] += 0.05 * s * w; p[C.cw] += 0.2 * s * w; p[C.hw] -= 0.14 * s * w; p[C.hx] -= 0.05 * s * w; p[C.hr] += 0.06 * s * w; p[C.look] -= 0.9 * w; p[C.dp] -= 0.42 * w; p[C.dr] += 0.24 * w; p[C.dw] += 0.12 * w; p[C.hy] -= 0.02 * abs(s) * w; },
  }],
  [{ // Подбросил клавиатуру с оборотом и поймал
    name: 'flip', dur: 1.6, fade: 0.18, face: 'smug',
    body(c, t, w) { const { p } = c, k = seg(t, 0.3, 0.98), air = hump(t, 0.3, 0.98), cat = hump(t, 0.94, 1.25); gunPose(c, 0.27, -0.24 + 0.3 * air - 0.07 * cat, -0.28, 0.7 + PI * 2 * k, 0, 0, w); p[C.hy] -= (0.07 * hump(t, 0.1, 0.4) + 0.05 * cat) * w; p[C.sq] += (0.04 * air - 0.04 * cat) * w; p[C.dp] += (0.32 * air - 0.05) * w; p[C.look] -= 0.4 * w; p[C.cw] -= 0.14 * w; },
    hands(c, _t, w) { hand(c, LEFT, 'chest', -0.36, -0.3, -0.12, w).aimElbow(-0.9, -0.5, 0.3, w); },
  }, { // Печатает одним пальцем, как бухгалтер
    name: 'type', dur: 2.8, fade: 0.3,
    body(c, t, w) { const { p } = c, k = plateau(t, 0.4, 0.55, 2, 2.2), ent = hump(t, 2.05, 2.35); gunPose(c, 0.22, -0.27, -0.27, 0.05, 1.35, -1.45, w); p[C.gy] -= (0.006 * abs(sin(t * 24)) * k + 0.03 * ent) * w; p[C.look] -= 0.9 * w; p[C.dp] -= 0.42 * w; p[C.dw] += 0.12 * sin(t * 6) * k * w; p[C.cp] -= 0.12 * w; p[C.dp] += 0.3 * plateau(t, 2.3, 2.45, 2.6, 2.75) * w; },
    hands(c, t, w) { const k = plateau(t, 0.4, 0.55, 2, 2.2), up = abs(sin(t * 12)) * k + 1.4 * (1 - k) * (1 - hump(t, 2.05, 2.35)); hand(c, LEFT, 'gun', -0.09 - 0.05 * up, 0.04 * sin(t * 7), -0.22 + 0.12 * sin(t * 4.3), w).aimElbow(-0.95, -0.1, 0.2, w).wrist(-0.2, 0.3, 0, 0, w); },
  }],
  [{ // Лошадь нашёптывает на ухо. Он кивает
    name: 'whisper', dur: 3.2, fade: 0.35, face: 'smug',
    body(c, t, w) { const { p } = c, near = plateau(t, 0.4, 0.75, 2.5, 2.85), nod = plateau(t, 1.5, 1.6, 2.3, 2.45) * sin(t * 13), psst = near * sin(t * 21) * plateau(t, 0.8, 0.9, 1.4, 1.5); gunPose(c, 0.53 + 0.04 * (1 - near), 0.12, -0.13, 0.1, 1.8, -0.05, w); p[C.gr] += 0.05 * psst * w; p[C.gp] += 0.05 * psst * w; p[C.look] -= 0.7 * w; p[C.dr] -= 0.24 * near * w; p[C.dw] -= 0.1 * near * w; p[C.dp] += (0.05 + 0.13 * nod) * w; p[C.cr] -= 0.09 * near * w; p[C.hx] += 0.03 * w; },
    hands(c, _t, w) { hand(c, LEFT, 'hips', -c.m.waist - 0.04, 0.07, 0.02, w).aimElbow(-1, 0, 0.5, w).wrist(-0.9, 0.5, 0, 0, w); },
  }, { // Скачет верхом на пистолете
    name: 'ride', dur: 2.6, fade: 0.25, face: 'laugh',
    body(c, t, w) { const { p } = c, u = t * 2.9, k = u % 1, h = Math.max(0, sin(k * PI * 1.3 - 0.3)), dn = 1 - Math.min(1, h * 3); lift(c, 0.09 * h * w); p[C.hy] -= 0.09 * dn * w; p[C.lx] -= 0.05 * w; p[C.rx] += 0.05 * w; p[C.lk] += 0.35 * w; p[C.rk] += 0.35 * w; p[C.sq] += (0.03 - 0.06 * dn) * w; gunPose(c, 0.03, -0.36, -(c.m.chestFront + 0.2), 0.3, 0, 0, w); p[C.gp] += (0.25 * h - 0.2 * dn) * w; p[C.gy] += 0.03 * h * w; p[C.sp] -= 0.1 * w; p[C.cp] -= (0.08 + 0.06 * dn) * w; p[C.dp] += 0.12 * w; c.mouth = Math.max(c.mouth, 0.5 * h * w); },
    hands(c, t, w) { const a = t * 15; hand(c, LEFT, 'chest', -0.3 + 0.08 * cos(a), 0.36 + 0.05 * sin(a), 0.02, w).aimElbow(-1, 0.1, 0.1, w).wrist(0, 0.4 * sin(a), 0, 0.4 * cos(a), w); },
  }],
];

export const WARM: readonly Gesture[] = [
  { // Прыжочки боксёра, руки болтаются
    name: 'hop', dur: 2.4, fade: 0.2,
    body(c, t, w) { const { p } = c, u = t * 2.6, k = u % 1, h = Math.max(0, sin(k * PI * 1.35 - 0.35)) * 0.11, dn = 1 - Math.min(1, h * 12), s = Math.floor(u) % 2 ? 1 : -1; lift(c, h * w); p[C.hy] -= 0.06 * dn * w; p[C.sq] += (0.035 - 0.07 * dn) * w; p[C.hx] += 0.03 * s * sin(k * PI) * w; p[C.cr] -= 0.08 * s * sin(k * PI) * w; p[C.dr] += 0.1 * s * sin(k * PI) * w; p[C.dp] -= 0.1 * dn * w; p[C.gy] += (0.03 - 0.05 * dn) * w; lower(c, w * 0.6); },
    hands(c, t, w) { const a = sin(t * 27), b = cos(t * 27); hand(c, LEFT, 'chest', -0.34 + 0.03 * a, -0.44 + 0.05 * b, -0.06, w).aimElbow(-0.8, 0, 0.6, w).wrist(0.4 * a, 0.6 * b, 0, 0.4 * a, w); },
  },
  { // Скручивания корпуса
    name: 'twist', dur: 2.6, fade: 0.3, keepLeft: true,
    body(c, t, w) { const { p } = c, s = sin(t * 5.2), l = sin(t * 5.2 - 0.5); p[C.cw] += 0.75 * s * w; p[C.sw] += 0.4 * s * w; p[C.hw] += 0.2 * s * w; p[C.dw] -= 0.45 * l * w; p[C.look] -= 0.35 * w; p[C.gw] += 0.85 * l * w; p[C.hy] -= (0.05 + 0.02 * abs(s)) * w; p[C.lp] -= Math.max(0, -s) * 0.4 * w; p[C.rp] -= Math.max(0, s) * 0.4 * w; p[C.gz] += 0.03 * abs(s) * w; },
  },
  { // Приседания с напряжённым лицом
    name: 'squat', dur: 2.7, fade: 0.25, face: 'pain',
    body(c, t, w) { const { p } = c, k = 0.5 - 0.5 * cos((t - 0.2) * PI * 2 / 0.76), d = k * plateau(t, 0.15, 0.3, 2.35, 2.55); p[C.lx] -= 0.08 * w; p[C.rx] += 0.08 * w; p[C.lk] += (0.25 + 0.3 * d) * w; p[C.rk] += (0.25 + 0.3 * d) * w; p[C.hy] -= 0.33 * d * w; p[C.hz] += 0.12 * d * w; p[C.sp] -= 0.28 * d * w; p[C.cp] -= 0.12 * d * w; p[C.dp] += 0.12 * d * w; p[C.sq] += 0.03 * (0.5 - d) * w; lower(c, w * 0.5); c.mouth = Math.max(c.mouth, 0.35 * (1 - d) * w); },
    hands(c, t, w) { const d = 0.5 - 0.5 * cos((t - 0.2) * PI * 2 / 0.76); hand(c, LEFT, 'chest', -0.2, -0.35 + 0.35 * d, -0.15 - 0.36 * d, w).aimElbow(-0.7, -0.6, 0.3, w); },
  },
  { // Тянет руки вверх и вбок
    name: 'stretch', dur: 3, fade: 0.4, stow: true,
    body(c, t, w) { const { p } = c, up = plateau(t, 0.3, 0.8, 2.3, 2.8), s = seg(t, 0.8, 1.2) * (1 - 2 * seg(t, 1.45, 1.85)) * (1 - seg(t, 2.1, 2.5)); p[C.sr] += 0.28 * s * w; p[C.cr] += 0.26 * s * w; p[C.hx] += 0.07 * s * w; p[C.hr] -= 0.1 * s * w; p[C.cp] += 0.14 * up * w; p[C.sq] += 0.05 * up * w; p[C.lp] -= 0.5 * up * w; p[C.rp] -= 0.5 * up * w; p[C.dp] += 0.2 * up * w; p[C.look] -= 0.5 * w; p[C.dr] -= 0.2 * s * w; },
    hands(c, t, w) { const up = plateau(t, 0.2, 0.75, 2.3, 2.8); hands(c, 'chest', 0.33 + 0.22 * sin(up * PI), -0.45 + 0.99 * up, -0.04, w, 1, -0.2, 0.3); },
  },
  { // Бой с тенью: левой, левой
    name: 'shadow', dur: 2.3, fade: 0.2, face: 'angry',
    body(c, t, w) { const { p } = c, b = sin(t * 13), j = hump(t % 0.52, 0.05, 0.3) * plateau(t, 0.2, 0.3, 1.9, 2); p[C.hy] -= (0.07 + 0.02 * abs(b)) * w; p[C.cw] -= (0.05 + 0.4 * j) * w; p[C.hw] -= 0.15 * j * w; p[C.cp] -= 0.16 * w; p[C.hz] -= 0.06 * j * w; p[C.hx] += 0.035 * b * w; p[C.dr] -= 0.08 * b * w; p[C.rp] -= 0.45 * w; p[C.sq] -= 0.02 * j * w; },
    hands(c, t, w) { const j = hump(t % 0.52, 0.05, 0.3) * plateau(t, 0.2, 0.3, 1.9, 2); hand(c, LEFT, 'chest', -0.13 + 0.06 * j, 0.02 + 0.03 * j, -0.27 - 0.34 * j, w).aimElbow(-0.6, -0.9, 0.2, w).wrist(-1.3 * j, 0, 0, 0, w); },
  },
  { // Манит: ну иди сюда
    name: 'come', dur: 2.2, fade: 0.25, face: 'smug',
    body(c, t, w) { const { p } = c, k = hump(t % 0.45, 0, 0.45) * plateau(t, 0.35, 0.45, 1.75, 1.9); lower(c, w * 0.8); p[C.dr] += 0.16 * w; p[C.dp] += (0.12 + 0.1 * k) * w; p[C.cw] -= 0.35 * w; p[C.cp] += 0.08 * w; p[C.hx] += 0.05 * w; p[C.hr] -= 0.08 * w; p[C.lp] -= 0.2 * w; c.point[LEFT] = w * (1 - k); },
    hands(c, t, w) { const k = hump(t % 0.45, 0, 0.45) * plateau(t, 0.35, 0.45, 1.75, 1.9); hand(c, LEFT, 'chest', -0.14, 0.02 + 0.05 * k, -0.52 + 0.12 * k, w).aimElbow(-0.5, -0.9, 0, w).wrist(2.6, 1.3 * k, 0, 0, w); },
  },
  { // Показывает: слежу за тобой
    name: 'eyes', dur: 2.2, fade: 0.25, face: 'angry',
    body(c, t, w) { const { p } = c, o = plateau(t, 0.95, 1.1, 1.6, 1.75); lower(c, w * 0.8); p[C.dp] -= 0.1 * w; p[C.cp] -= (0.1 + 0.08 * o) * w; p[C.hz] -= 0.04 * o * w; p[C.dr] += 0.08 * w; p[C.cw] -= 0.3 * o * w; c.point[LEFT] = w; },
    hands(c, t, w) { const o = plateau(t, 0.95, 1.1, 1.6, 1.75), nod = 0.02 * sin(t * 20) * (1 - o); hand(c, LEFT, 'head', -0.06, c.m.eyeY - 0.03 + nod, -c.m.face - 0.09, w * (1 - o)); hand(c, LEFT, 'chest', -0.12, 0, -0.58, w * o); c.sk.goals[LEFT].aimElbow(-0.8, -0.8, 0, w).wrist(0.8, 0.2, 0, 0, w); },
  },
];
