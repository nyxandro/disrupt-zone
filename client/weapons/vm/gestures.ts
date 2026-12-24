/** Насмешки и «вторая сцена»: жесты обеими руками, оружие убрано. Координаты — центр ладони перед камерой. */
import { clamp01, ease, lerp } from '../../gfx/kit';
import { POSES, type FingerPose } from './poses';
import { setDeg, type HandState } from './anim';

export interface Scene {
  L: HandState; R: HandState;
  /** Добавка к позе оружия: x y z, тангаж, рысканье, крен. */
  gun: Float32Array;
  /** Капля или искра рядом с рукой. */
  spark(kind: 'tear' | 'clap', x: number, y: number, z: number): void;
}
const put = (h: HandState, x: number, y: number, z: number, pitch: number, yaw: number, roll: number, f: FingerPose) => { h.pos.set(x, y, z); setDeg(h.quat, pitch, yaw, roll); h.fingers = POSES[f]; };
const hide = (s: Scene, k = 1) => { s.gun[0] = 0.08 * k; s.gun[1] = -0.62 * k; s.gun[2] = 0.05 * k; s.gun[3] = -50 * k; s.gun[4] = 0; s.gun[5] = 20 * k; };
const sin = Math.sin, PI = Math.PI;
/** Мягкий меандр: быстро перелетает и держит край. */
const snap = (p: number) => Math.tanh(sin(p * 2 * PI) * 3.2) / 0.9967;

type Gesture = (t: number, dt: number, s: Scene) => void;

/** 1. Ржать в лицо: тычет пальцем и хлопает себя по пузу. */
const laugh: Gesture = (t, _dt, s) => {
  hide(s);
  const ha = Math.abs(sin(t * 15)) * (0.75 + 0.25 * sin(t * 3.1)), slap = Math.max(0, sin(t * 7.5));
  put(s.R, 0.17 + sin(t * 4) * 0.015, -0.085 + ha * 0.03, -0.5 - ha * 0.03, 4 + ha * 7, 14 + sin(t * 4) * 5, -12, 'point');
  put(s.L, -0.13, -0.2 - slap * 0.055 + ha * 0.012, -0.36 + slap * 0.05, -12, -72, 34 + slap * 14, slap > 0.7 ? 'flat' : 'rest');
};
/** 2. Флосс: кулаки мотаются из стороны в сторону, руки прямые. */
const floss: Gesture = (t, _dt, s) => {
  hide(s);
  const w = snap(t * 1.55), front = snap(t * 0.775 + 0.25), lift = Math.abs(sin(t * 1.55 * PI * 2)) * -0.035;
  put(s.R, 0.13 + w * 0.2, -0.19 - lift, -0.46 + front * 0.07, -34, 6 - w * 34, -w * 16, 'fist');
  put(s.L, -0.13 + w * 0.2, -0.19 - lift, -0.46 - front * 0.07, -34, -6 - w * 34, -w * 16, 'fist');
};
/** 3. Присед уважения: воинское приветствие, левая на сердце. */
const respect: Gesture = (t, _dt, s) => {
  hide(s);
  const k = ease.back(clamp01(t / 0.32)), bob = sin(t * 9) * 0.008, tip = Math.max(0, sin(t * 4.6)) ** 6;
  put(s.R, lerp(0.34, 0.215, k) + tip * 0.05, lerp(-0.3, 0.135, k) + bob + tip * 0.02, -0.36 - tip * 0.1, lerp(-10, 24, k), 58 - tip * 34, 62, 'flat');
  put(s.L, -0.1, -0.215 + bob * 1.4, -0.37, 0, -76, 28 + sin(t * 9) * 3, 'flat');
};
/** 4. Лузер: «L» из пальцев и тычок в сторону виновника. */
const loser: Gesture = (t, _dt, s) => {
  hide(s);
  const k = ease.back(clamp01(t / 0.28)), push = Math.max(0, sin(t * 8.5)), tilt = sin(t * 4.25) * 9;
  put(s.R, 0.12, lerp(-0.35, 0.035, k) + push * 0.012, -0.44 - push * 0.07, 84, -84 + tilt * 0.4, tilt, 'loser');
  put(s.L, -0.17, lerp(-0.35, -0.13, clamp01(t / 0.35)), -0.47 - Math.max(0, sin(t * 8.5 + PI)) * 0.05, 6, -14, 10, 'point');
};
/** 5. Дэб: нырок лицом в локоть, левая стрелой вверх. */
const dab: Gesture = (t, _dt, s) => {
  hide(s);
  const wind = clamp01(t / 0.2), k = ease.back(clamp01((t - 0.2) / 0.16)), again = clamp01((t - 0.95) / 0.12) * (1 - clamp01((t - 1.15) / 0.14)), h = k * (1 - again * 0.35), jit = sin(t * 40) * 0.004 * (1 - clamp01((t - 0.36) / 0.4)) * k;
  put(s.R, lerp(0.22 + wind * 0.08, -0.115, h), lerp(-0.22, 0.045, h) + jit, lerp(-0.42, -0.3, h), lerp(10, 26, h), lerp(-10, 72, h), lerp(0, 58, h), 'flat');
  put(s.L, lerp(-0.16 + wind * 0.05, -0.38, h), lerp(-0.24, 0.17, h) + jit, lerp(-0.42, -0.6, h), lerp(10, 36, h), lerp(-10, 44, h), lerp(0, -70, h), h > 0.5 ? 'flat' : 'fist');
};
/** 6. Робот: суставы щёлкают по тактам, между тактами — мёртвая пауза и дрожь сервомоторов. */
const ROBOT: readonly (readonly number[])[] = [ // правая: y, pitch; левая: y, pitch; разворот
  [0.02, 88, -0.2, -40, 0], [-0.2, -40, 0.02, 88, 0], [-0.08, 0, -0.08, 0, 24], [-0.08, 0, -0.08, 0, -24], [0.02, 88, 0.02, 88, 0], [-0.2, -40, -0.2, -40, 0], [0.02, 88, -0.08, 0, 16], [-0.08, 0, 0.02, 88, -16]];
const robot: Gesture = (t, _dt, s) => {
  hide(s);
  const beat = t / 0.36, i = Math.floor(beat), k = ease.back(clamp01((beat - i) / 0.32)), a = ROBOT[i % 8], b = ROBOT[(i + 1) % 8], servo = sin(t * 90) * 0.0016 * clamp01(1.2 - (beat - i) * 1.4);
  const g = (n: number) => lerp(a[n], b[n], k), tw = g(4);
  put(s.R, 0.21 - tw * 0.0012, g(0) + servo, -0.45 - tw * 0.0022, g(1), tw * 0.5, 0, 'flat');
  put(s.L, -0.21 - tw * 0.0012, g(2) + servo, -0.45 + tw * 0.0022, g(3), tw * 0.5, 0, 'flat');
};
/** 7. Медленные аплодисменты. */
let clapped = -1;
const clap: Gesture = (t, _dt, s) => {
  hide(s);
  const T = 0.66, p = (t % T) / T, n = Math.floor(t / T);
  // Разводит лениво, сводит резко, после хлопка ладони чуть липнут.
  const open = p < 0.1 ? 0.04 * sin((p / 0.1) * PI) : p < 0.62 ? ease.inOut((p - 0.1) / 0.52) : 1 - ease.in((p - 0.62) / 0.38);
  if (t < 0.05) clapped = 0;
  if (n > clapped) { clapped = n; s.spark('clap', 0.005, -0.1, -0.44); }
  const nod = sin(t * 2.2) * 0.008;
  put(s.L, -0.022 - open * 0.055, -0.125 + nod - open * 0.02, -0.43, 34, -26, 26 + open * 8, 'flat');
  put(s.R, 0.024 + open * 0.13, -0.11 + nod + open * 0.03, -0.44 + open * 0.02, 38 + open * 8, 24 - open * 16, -20 - open * 16, 'flat');
};
/** 8. «Поплачь мне тут»: трёт кулаками глаза, потом смахивает слезу. */
let tear = 0;
const cry: Gesture = (t, dt, s) => {
  hide(s);
  const w = clamp01((t - 1.75) / 0.2), a = t * 11, k = ease.out(clamp01(t / 0.25)), sob = Math.abs(sin(t * 5)) * 0.02;
  if ((tear -= dt) <= 0) { tear = 0.09; const l = Math.random() < 0.5 ? -1 : 1; s.spark('tear', l * 0.12, -0.03, -0.3); }
  put(s.R, 0.135 + Math.cos(a) * 0.014, lerp(-0.3, 0.0, k) + sin(a) * 0.014 + sob - w * 0.04, -0.27, 62, 62, 14 + sin(a) * 14, 'fist');
  if (w <= 0) put(s.L, -0.135 - Math.cos(a) * 0.014, lerp(-0.3, 0.0, k) + sin(a) * 0.014 + sob, -0.27, 62, -62, -14 - sin(a) * 14, 'fist');
  else put(s.L, -0.12 - ease.out(w) * 0.13, 0.0 - w * 0.03, -0.29 - w * 0.12, 70 - w * 30, -62 + w * 80, -14, 'flick');
};
export const TAUNT_GESTURES: readonly Gesture[] = [laugh, floss, respect, loser, dab, robot, clap, cry];

/** Обе руки внизу у пояса, ствол зажат под мышкой; рисует восьмёрки. */
export const peeing: Gesture = (t, _dt, s) => {
  const x = sin(t * 2.3) * 0.02, y = sin(t * 4.6) * 0.008, sh = sin(t * 23) * 0.0012;
  s.gun[0] = 0.15; s.gun[1] = 0.02 + sin(t * 1.7) * 0.004; s.gun[2] = 0.13; s.gun[3] = -17; s.gun[4] = -13; s.gun[5] = -26;
  put(s.R, 0.05 + x, -0.262 + y + sh, -0.45, -20, 26, -34, 'wide');
  put(s.L, -0.05 + x * 0.8, -0.272 - y * 0.5 + sh, -0.43, -16, -30, 38, 'wide');
};
