/** Дорожки анимации вида от первого лица. Всё разбирается заранее, в кадре память не выделяется. */
import * as THREE from 'three';
import { clamp01, ease } from '../../gfx/kit';
import { POSES, type FingerPose, type Pose } from './poses';

export const RAD = Math.PI / 180;
const E = new THREE.Euler(0, 0, 0, 'YXZ');
/** Углы в градусах: тангаж (+ вверх), рысканье (+ влево), крен (+ против часовой). */
export const setDeg = (q: THREE.Quaternion, pitch: number, yaw: number, roll: number) => q.setFromEuler(E.set(pitch * RAD, yaw * RAD, roll * RAD, 'YXZ'));

export type P6 = readonly [number, number, number, number, number, number];
/** Ключ заданной позы переводим в добавку к исходной: клип прибавляется к позе «у бедра». */
export const rel = (hip: P6, keys: readonly (readonly number[])[]) => keys.map((k) => [k[0], ...hip.map((h, i) => k[i + 1] - h)]);

/**
 * Дорожка чисел: ключи [t, x, y, z, тангаж, рысканье, крен]. Между ключами — монотонная кубика:
 * движение течёт через промежуточные позы, а одинаковые соседние ключи держат паузу без выбегов.
 */
export class Track {
  readonly out: Float32Array;
  private n: number; private w: number; private t: Float32Array; private v: Float32Array; private m: Float32Array;
  constructor(keys: readonly (readonly number[])[]) {
    this.n = keys.length; this.w = keys[0].length - 1;
    this.out = new Float32Array(this.w); this.t = Float32Array.from(keys, (k) => k[0]);
    this.v = new Float32Array(this.n * this.w); this.m = new Float32Array(this.n * this.w);
    for (let i = 0; i < this.n; i++) {
      if (keys[i].length !== this.w + 1 || (i && this.t[i] <= this.t[i - 1])) throw new Error(`VIEWMODEL_TRACK_INVALID: ключ ${i} дорожки задан неверно`);
      for (let c = 0; c < this.w; c++) this.v[i * this.w + c] = keys[i][c + 1];
    }
    for (let c = 0; c < this.w; c++) for (let i = 1; i < this.n - 1; i++) {
      const a = this.v[(i - 1) * this.w + c], b = this.v[i * this.w + c], d = this.v[(i + 1) * this.w + c];
      const s0 = (b - a) / (this.t[i] - this.t[i - 1]), s1 = (d - b) / (this.t[i + 1] - this.t[i]);
      this.m[i * this.w + c] = s0 * s1 <= 0 ? 0 : (2 * s0 * s1) / (s0 + s1);
    }
  }
  at(t: number): Float32Array {
    const { n, w, out, v, m } = this;
    let i = 0;
    while (i < n - 2 && t >= this.t[i + 1]) i++;
    if (n === 1 || t <= this.t[0]) { for (let c = 0; c < w; c++) out[c] = v[c]; return out; }
    const h = this.t[i + 1] - this.t[i], k = clamp01((t - this.t[i]) / h), k2 = k * k, k3 = k2 * k;
    const a = 2 * k3 - 3 * k2 + 1, b = k3 - 2 * k2 + k, c1 = -2 * k3 + 3 * k2, d = k3 - k2;
    for (let c = 0, p = i * w, q = p + w; c < w; c++, p++, q++) out[c] = a * v[p] + b * h * m[p] + c1 * v[q] + d * h * m[q];
    return out;
  }
}

/** К чему привязан ключ руки: камера, оружие, оно же без движения клипа (base), обычное место на оружии, подвижная деталь (part) или её штатное место (rest). */
export type Hold = 'cam' | 'gun' | 'base' | 'home' | `part:${string}` | `rest:${string}`;
/** Как рука берёт предмет: место ладони и поворот кисти в системе предмета, поза до касания. Пальцы сомкнутся сами. */
export interface Grab {
  p?: readonly [number, number, number]; r: readonly [number, number, number]; f: FingerPose;
  /** Взять щепотью: середина между подушечками большого и указательного ложится в точку p предмета. */
  pinch?: boolean;
  /** Только коснуться: в точке p — кончик указательного. */
  tip?: boolean;
  thumb?: readonly [number, number];
  /**
   * Погладить живое: пальцы ложатся не на одну деталь, а на всё оружие, каким оно бывает в эту долю перезарядки (−1 — в покое).
   * Место и поворот — по-прежнему в системе детали, к которой привязан ключ.
   */
  live?: number;
}
/** Готовый хват под конкретную кисть: место кисти в предмете и предмета в кисти. */
export interface Fit { pose: Pose; p: THREE.Vector3; q: THREE.Quaternion; op: THREE.Vector3; oq: THREE.Quaternion }
export interface HandKey {
  t: number; on: Hold;
  /** Рука держит предмет: p и r тогда говорят, где сам предмет в системе привязки. slack — ладонь ещё (или уже) отведена, пальцы раскрыты. */
  grab?: Grab; slack?: number;
  /** Центр ладони (точка хвата) и поворот кисти в системе привязки. Для home не нужны. */
  p?: readonly [number, number, number]; r?: readonly [number, number, number];
  f?: FingerPose;
  e?: 'io' | 'lin' | 'in' | 'out' | 'back';
  /** Выгиб пути к этому ключу, метры в системе камеры. */
  arc?: readonly [number, number, number];
}
/** Рука заходит не от бедра: сдвиг плеча и сторона локтя, до доли until клипа. */
export interface Reach { shoulder: readonly [number, number, number]; pole: readonly [number, number, number]; until: number }
export interface HandState { pos: THREE.Vector3; quat: THREE.Quaternion; fingers: Pose }
export const handState = (): HandState => ({ pos: new THREE.Vector3(), quat: new THREE.Quaternion(), fingers: POSES.rest });

/** Кто знает, где сейчас камера, оружие и детали: пишет место привязки в системе вида. */
export interface Places { place(on: Hold, side: 1 | -1, p: THREE.Vector3, q: THREE.Quaternion): Pose | null; fit(g: Grab): Fit }

const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
const curve = { io: (t: number) => t * t * (3 - 2 * t), lin: (t: number) => t, in: (t: number) => t * t, out: (t: number) => 1 - (1 - t) * (1 - t), back: ease.back };

export class HandTrack {
  private pos: THREE.Vector3[]; private rot: THREE.Quaternion[]; private arcs: (THREE.Vector3 | null)[];
  constructor(private keys: readonly HandKey[]) {
    this.pos = keys.map((k) => new THREE.Vector3(...(k.p ?? [0, 0, 0])));
    this.rot = keys.map((k) => setDeg(new THREE.Quaternion(), ...(k.r ?? [0, 0, 0])));
    this.arcs = keys.map((k) => (k.arc ? new THREE.Vector3(...k.arc) : null));
  }
  private solve(i: number, side: 1 | -1, w: Places, p: THREE.Vector3, q: THREE.Quaternion): Pose {
    const k = this.keys[i], home = w.place(k.on, side, p, q);
    if (k.grab) {
      const f = w.fit(k.grab); p.add(p1b.copy(this.pos[i]).applyQuaternion(q)); q.multiply(this.rot[i]);
      p1b.copy(f.p); if (k.slack) p1b.add(p1c.set(k.slack * side, 0, k.slack * 0.4).applyQuaternion(f.q));
      p.add(p1b.applyQuaternion(q)); q.multiply(f.q); return k.slack ? POSES[k.grab.f] : f.pose;
    }
    if (k.on !== 'home') { p1b.copy(this.pos[i]).applyQuaternion(q); p.add(p1b); q.multiply(this.rot[i]); }
    return k.f ? POSES[k.f] : home ?? POSES.rest;
  }
  at(t: number, side: 1 | -1, w: Places, out: HandState) {
    const n = this.keys.length;
    let i = 0;
    while (i < n - 1 && t >= this.keys[i + 1].t) i++;
    const fa = this.solve(i, side, w, p0, q0);
    if (i === n - 1 || t <= this.keys[0].t) { out.pos.copy(p0); out.quat.copy(q0); out.fingers = fa; return; }
    const b = this.keys[i + 1], raw = clamp01((t - this.keys[i].t) / (b.t - this.keys[i].t)), k = curve[b.e ?? 'io'](raw);
    const fb = this.solve(i + 1, side, w, p1, q1);
    out.pos.lerpVectors(p0, p1, k); out.quat.slerpQuaternions(q0, q1, clamp01(k));
    const arc = this.arcs[i + 1];
    if (arc) out.pos.addScaledVector(arc, Math.sin(raw * Math.PI));
    out.fingers = raw > 0.45 ? fb : fa;
  }
}
const p1b = new THREE.Vector3(), p1c = new THREE.Vector3();

/** Деталь оружия или реквизит, которые рука несёт сама с момента a до b; hide — деталь спрятана, пока рука занята другим. */
export interface Carry { part?: string; item?: string; a: number; b: number; grab?: Grab; pop?: boolean; hide?: boolean }
export interface Clip {
  /** Секунды; для перезарядки и доставания ход приходит из симуляции. */
  dur?: number;
  gun?: Track; L?: HandTrack; R?: HandTrack;
  /** Правая рука заходит со стороны. */
  reachR?: Reach;
  /** Локоть левой руки по точкам вида [x, y, z, насколько подчинён 0..1]: предплечье тянется к нему, даже если для этого чуть удлинится. */
  elbowL?: Track;
  carry?: readonly Carry[];
  fade?: number;
  /** Все хваты клипа с предметом, к которому они относятся: подбираются заранее, при выборе героя. */
  grabs: readonly { grab: Grab; part?: string; item?: string; right?: boolean }[];
}
export const clip = (o: { dur?: number; gun?: readonly (readonly number[])[]; L?: readonly HandKey[]; R?: readonly HandKey[]; reachR?: Reach; elbowL?: readonly (readonly number[])[]; carry?: readonly Carry[]; fade?: number }): Clip => ({
  dur: o.dur, carry: o.carry, fade: o.fade, reachR: o.reachR, elbowL: o.elbowL && new Track(o.elbowL),
  grabs: [...(o.carry ?? []).filter((c) => c.grab).map((c) => ({ grab: c.grab!, part: c.part, item: c.item })), ...[o.L ?? [], o.R ?? []].flatMap((keys, right) => keys.filter((k) => k.grab).map((k) => ({ grab: k.grab!, part: k.on.includes(':') ? k.on.slice(5) : undefined, right: !!right })))],
  gun: o.gun && new Track(o.gun), L: o.L && new HandTrack(o.L), R: o.R && new HandTrack(o.R),
});
