/** Оружие в руках: хваты, отдача, инерция, доставание и уборка за спину. Руки ложатся на оружие, а не наоборот. */
import * as THREE from 'three';
import type { BuildWeaponModel, HeroRig, WeaponModel } from '../../contracts';
import type { TeamId } from '../../../shared/config';
import { WEAPONS } from '../../../shared/weapons';
import { Spring } from '../../gfx/kit';
import { shove } from './clear';
import { gun, type Ctx } from './ctx';
import { C } from './pose';
import { damp, sat, seg } from './keys';
import { HOLDS, type Frame6 } from './holds';
import { LEFT, RIGHT, quat } from './skeleton';

const v = new THREE.Vector3(), vf = new THREE.Vector3(), qAim = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
const PISTOL = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
const fr = new Float64Array(6);
/** Секунды, за которые прежнее оружие исчезает из руки. */
const SWAP = 0.07;
/** Секунды, за которые рука переезжает от прежнего оружия к новому: обычно и когда клавиатурой бьют прямо из-под ствола. */
const BLEND = 0.13, BLEND_QUICK = 0.05;
/** Чужими глазами двуручное оружие чуть меньше: иначе от приклада до цевья не хватает рук. */
const GUN = 0.88;
/** Насколько ладонь может не дойти до середины цевья. */
const SLACK = 0.012;

const mixFrame = (to: Frame6, k: number) => { for (let i = 0; i < 6; i++) fr[i] += (to[i] - fr[i]) * k; };

export class Holder {
  private readonly models: (WeaponModel | undefined)[] = [];
  /** Держатель в правой кисти и крепление на спине. */
  private readonly inHand = new THREE.Group();
  private readonly onBack = new THREE.Group();
  private current = -1;
  private onSpine = false;
  /** Что видно на самом деле: при смене — сперва прежнее. */
  private shown = -1; private old = -1;
  private readonly last = new Float64Array(6);
  private readonly from = new Float64Array(6);
  /** 0 — в руках, 1 — за спиной. */
  stow = 0;
  /** Палец на спуске: 1 — ствол поднят к прицелу, 0 — расслабленно опущен. */
  aim = 0;
  private hot = 0;
  /** Сколько длится непрерывный огонь: чем дольше, тем сильнее трясёт. */
  heat = 0;
  sinceDraw = 9;
  private moved = 9; private blend = 0;
  private zoom = 0;
  private readonly back = new Spring(0, 260, 20);
  private readonly climb = new Spring(0, 190, 15);
  private readonly side = new Spring(0, 210, 15);
  private readonly roll = new Spring(0, 170, 12);
  private readonly torso = new Spring(0, 150, 13);
  private readonly swayX = new Spring(0, 90, 10);
  private readonly swayY = new Spring(0, 120, 11);
  /** Куда просится левая ладонь и насколько корпус довёрнут, чтобы она дотянулась. */
  private readonly fore = new THREE.Vector3();
  private foreOn = 0;
  private lean = 0;
  /** Сколько ещё докрутить на пальце, радианы. */
  private spin = 0;
  /** Правая рука свободно качается вместе с оружием (бег с клавиатурой). */
  pump = 0;

  constructor(private readonly rig: HeroRig, private readonly team: TeamId, private readonly build: BuildWeaponModel, private readonly chestBack: number) {
    rig.gripR.add(this.inHand);
    rig.joints.chest.add(this.onBack);
  }

  model(w: number): WeaponModel {
    let m = this.models[w];
    if (!m) { m = this.build(w, this.team); this.models[w] = m; }
    return m;
  }
  get weapon(): WeaponModel { return this.model(this.current); }
  shot(w: number): void {
    const k = HOLDS[w].kick, s = Math.random() * 2 - 1;
    this.hot = 1.15;
    this.back.kick(k.back); this.climb.kick(k.climb); this.side.kick(k.yaw * s); this.roll.kick(k.roll * (Math.random() * 2 - 1)); this.torso.kick(k.torso);
  }
  reset(): void {
    for (const s of [this.back, this.climb, this.side, this.roll, this.torso, this.swayX, this.swayY]) { s.x = 0; s.v = 0; }
    this.old = -1; this.blend = 0; this.stow = 0; this.hot = 0; this.aim = 0; this.zoom = 0; this.heat = 0; this.pump = 0; this.lean = 0; this.foreOn = 0;
  }

  /** Сменилось оружие — переставляем модель; wantStow — руки нужны для другого; strike — уже бьёт: клавиатура в руке сразу и в полный размер. */
  step(c: Ctx, wantStow: boolean, busy: number, strike: boolean): void {
    const { f, dt } = c;
    if (f.weapon !== this.current) { this.old = this.shown; this.current = f.weapon; this.sinceDraw = this.moved = 0; this.blend = this.old < 0 ? 0 : BLEND; this.from.set(this.last); } else { this.sinceDraw += dt; this.moved += dt; }
    if (strike && this.old >= 0 && WEAPONS[f.weapon].melee && f.draw < 0) { this.old = -1; this.sinceDraw = 9; this.blend = BLEND_QUICK; }
    // Прежнее оружие мгновение доживает в руке, уменьшаясь, потом рука достаёт новое.
    const show = this.old >= 0 && this.sinceDraw < SWAP ? this.old : this.current;
    if (show !== this.shown) {
      if (this.shown >= 0) this.model(this.shown).root.removeFromParent();
      this.shown = show; (this.onSpine ? this.onBack : this.inHand).add(this.model(show).root);
    }
    this.stow = wantStow ? Math.min(1, this.stow + dt / 0.2) : Math.max(0, this.stow - dt / 0.24);
    const spine = this.stow > 0.5;
    if (spine !== this.onSpine) { this.onSpine = spine; (spine ? this.onBack : this.inHand).add(this.model(this.shown).root); }
    const h = HOLDS[f.weapon], far = Math.abs(this.stow - 0.5) * 2, pop = far * (1 + 0.35 * Math.sin(far * Math.PI));
    if (spine) {
      const b = h.back;
      this.onBack.position.set(b[0], b[1], this.chestBack + b[2]); quat(this.onBack.quaternion, b[3], b[4], b[5]);
      this.onBack.scale.setScalar(Math.max(0.001, pop * h.backScale));
    } else this.inHand.scale.setScalar(Math.max(0.001, pop) * (h.left === 'free' ? 1 : GUN));

    this.hot = Math.max(0, this.hot - dt);
    const auto = f.firing && WEAPONS[f.weapon].auto && !WEAPONS[f.weapon].melee;
    if (auto) this.hot = 0.9;
    this.heat = damp(this.heat, auto ? 1 : 0, auto ? 0.9 : 3, dt);
    this.aim = damp(this.aim, this.hot > 0 || f.zoom ? 1 : 0, this.hot > 0 || f.zoom ? 24 : 5, dt);
    this.zoom = damp(this.zoom, f.zoom ? 1 : 0, 15, dt);
    this.back.update(0, dt); this.climb.update(0, dt); this.side.update(0, dt); this.roll.update(0, dt); this.torso.update(0, dt);
    this.swayX.update(Math.max(-0.35, Math.min(0.35, c.loco.yawRate * 0.045)), dt);
    this.swayY.update(Math.max(-0.12, Math.min(0.12, -f.vy * 0.014)) - c.loco.beat * 0.03, dt);
    const run = c.loco.run * (1 - c.loco.air * 0.5);
    this.pump = damp(this.pump, h.pump * run * (1 - this.aim) * (1 - busy), busy > 0 ? 40 : 10, dt);
  }

  /** Стойка корпуса под это оружие и отдача в плечо. */
  body(c: Ctx): void {
    const { p, f, t } = c, h = HOLDS[f.weapon], k = (1 - this.stow) * (1 - this.pump * 0.8), aim = this.aim;
    const blade = h.blade * (0.55 + 0.45 * aim) * k;
    const lean = this.lean * k;
    p[C.hw] -= lean * 0.35; p[C.sw] -= blade * 0.4 + lean * 0.25; p[C.cw] -= blade * 0.6 + lean * 0.4;
    p[C.cp] += this.torso.x - 0.07 * aim * k; p[C.sp] += this.torso.x * 0.6 + h.leanBack * k;
    p[C.cr] += this.roll.x * 0.25;
    p[C.hz] += Math.max(-0.05, Math.min(0.09, this.torso.x * 0.35));
    p[C.hy] -= 0.03 * aim * k * (1 - c.loco.crouch);
    // Щека к прикладу.
    p[C.dr] += (-0.2 * this.zoom - 0.06 * aim) * h.cheek * k; p[C.dp] -= 0.06 * this.zoom * h.cheek * k;
    if (this.heat > 0.01) {
      const a = this.heat * this.heat * h.shake;
      p[C.cr] += a * 0.05 * Math.sin(t * 71); p[C.cp] += a * 0.04 * Math.sin(t * 83 + 1); p[C.sp] -= a * 0.1;
      p[C.dr] += a * 0.05 * Math.sin(t * 67 + 2); p[C.hx] += a * 0.012 * Math.sin(t * 59); p[C.hr] += a * 0.03 * Math.sin(t * 61);
    }
  }

  /** Где должно быть оружие: удержание → прицел → спринт, плюс инерция, отдача и добавки клипов. Ставит цель правой ладони. */
  frame(c: Ctx): void {
    const { p, f, t, sk, loco } = c, h = HOLDS[f.weapon], K = sk.armK;
    for (let i = 0; i < 6; i++) fr[i] = h.ready[i];
    mixFrame(h.sprint, loco.sprint * (1 - this.aim)); mixFrame(h.aim, this.aim); if (h.zoom) mixFrame(h.zoom, this.zoom);
    const steady = 1 - 0.75 * this.zoom, bob = steady * loco.run * (1 - loco.air);
    fr[0] += bob * 0.028 * loco.swingLR; fr[1] += bob * -0.03 * loco.beat + Math.sin(t * 1.9) * 0.004; fr[4] += bob * 0.09 * loco.swingLR; fr[5] += bob * 0.07 * loco.swingLR;
    fr[4] += this.lean * h.follow - this.swayX.x * steady; fr[0] += this.swayX.x * 0.1; fr[3] += this.swayY.x * 0.9; fr[1] += this.swayY.x * 0.35;
    if (this.heat > 0.01) { const a = this.heat * this.heat * h.shake; fr[0] += a * 0.01 * Math.sin(t * 77); fr[1] += a * 0.012 * Math.sin(t * 89 + 1); fr[5] += a * 0.05 * Math.sin(t * 73); }
    fr[2] += this.back.x; fr[3] += this.climb.x; fr[4] += this.side.x; fr[5] += this.roll.x; fr[1] += this.climb.x * 0.05;
    // Доставание: из-за спины или с бедра, с перелётом.
    const d = f.draw >= 0 ? f.draw : sat(this.sinceDraw / (WEAPONS[f.weapon].draw / 60));
    if (d < 1) {
      const e = 1 - seg(d, 0.12, 0.8), over = Math.sin(seg(d, 0.55, 1) * Math.PI) * 0.14;
      for (let i = 0; i < 6; i++) fr[i] += (h.draw[i] - fr[i]) * e;
      fr[5] += h.flip * (1 - seg(d, 0.2, 0.85)); fr[3] += over; fr[2] -= over * 0.35;
      this.inHand.scale.multiplyScalar(this.shown === this.current ? Math.max(0.05, seg(this.sinceDraw, SWAP, SWAP + 0.09)) : 1 - 0.9 * this.sinceDraw / SWAP);
    }
    this.spin = d < 1 && h.twirl ? -h.twirl * (1 - seg(d, 0.1, 0.78)) : 0;
    if (c.gunW > 0) for (let i = 0; i < 6; i++) fr[i] += (c.gunTo[i] - fr[i]) * c.gunW;
    if (this.moved < this.blend) { const k = seg(this.moved, 0, this.blend); for (let i = 0; i < 6; i++) fr[i] = this.from[i] + (fr[i] - this.from[i]) * k; }
    for (let i = 0; i < 6; i++) this.last[i] = fr[i];
    for (let i = 0; i < 6; i++) fr[i] += p[C.gx + i];

    // Прицельная система: от середины плеч вдоль взгляда; удары живут в системе груди.
    quat(qAim, f.pitch, 0, 0).slerp(sk.qChest, h.follow);
    const down = Math.max(0, -f.pitch);
    fr[3] += down * 0.35 * (1 - this.aim) * (1 - c.gunW) * (h.grip === 'pistol' && h.pump === 0 ? 1 : 0);
    v.set(fr[0] * K, fr[1] * K + down * 0.03, fr[2] * K - down * 0.07).applyQuaternion(qAim).add(sk.pMid);
    quat(qa, fr[3], fr[4], fr[5]).premultiply(qAim);
    if (h.left !== 'free') v.addScaledVector(vf.set(0, 0, -1).applyQuaternion(sk.qChest), shove(f.weapon, this.weapon, GUN, c.m.trunk, qa, v, sk.qChest, sk.pMid));
    const g = sk.goals[RIGHT], keep = (1 - this.pump) * (1 - seg(this.stow, 0, 0.5));
    g.mix(v, keep).aimElbow(h.poleR[0], h.poleR[1], h.poleR[2], keep);
    qb.copy(qa); if (h.grip === 'pistol') qb.multiply(PISTOL);
    if (keep > 0.01) g.orient(qb, keep);
    gun.q.copy(qa);
    // Крутится само оружие, а не кисть: рука держит палец в скобе
    if (this.spin) gun.q.multiply(quat(qb, this.spin, 0, 0));
  }

  /** Правая рука решена: оружие теперь там, где ладонь. Левая ложится на цевьё. release — насколько левая занята другим. */
  settle(c: Ctx, release: number): void {
    const { sk, f } = c, h = HOLDS[f.weapon];
    if (this.pump > 0.01) { qb.copy(sk.qHand[RIGHT]); if (h.grip === 'pistol') qb.multiply(qa.copy(PISTOL).invert()); gun.q.slerp(qb, this.pump); }
    gun.p.copy(sk.palm[RIGHT]); gun.k = h.left === 'free' ? 1 : GUN; gun.parts = this.weapon.parts; this.foreOn = 0;
    if (h.left === 'free') return;
    const keep = (1 - release) * (1 - seg(this.stow, 0, 0.5)) * (1 - this.pump);
    if (keep <= 0.001) return;
    if (h.left === 'foregrip') {
      const fore = this.weapon.foregrip;
      if (!fore) throw new Error(`ANIM_FOREGRIP_MISSING: у оружия ${f.weapon} нет точки для левой руки`);
      // Цевьё может сидеть на подвижной детали: поднимаемся до корня модели.
      v.copy(fore.position);
      for (let o = fore.parent; o && o !== this.weapon.root; o = o.parent) v.multiply(o.scale).applyQuaternion(o.quaternion).add(o.position);
    } else v.set(h.left[0], h.left[1], h.left[2]);
    v.multiplyScalar(gun.k).applyQuaternion(gun.q).add(gun.p); this.fore.copy(v); this.foreOn = keep;
    const g = sk.goals[LEFT];
    g.mix(v, keep).aimElbow(h.poleL[0], h.poleL[1], h.poleL[2], keep);
    quat(qa, 0, 0, h.palmL).premultiply(gun.q);
    if (h.foreGrip === 'pistol') qa.multiply(PISTOL);
    g.orient(qa, keep);
  }
  /** Поворот держателя, чтобы оружие смотрело точно туда, куда решил хват, а не куда повернулась кисть. */
  attach(c: Ctx): void {
    const { sk } = c;
    gun.p.copy(sk.palm[RIGHT]);
    // Не дотянулась левая — в следующих кадрах корпус понемногу разворачивается к цевью, пока ладонь не ляжет.
    const miss = this.foreOn > 0.98 ? sk.palm[LEFT].distanceTo(this.fore) - SLACK : -0.03;
    this.lean = Math.max(0, Math.min(0.6, this.lean + miss * 16 * c.dt));
    this.inHand.quaternion.copy(qa.multiplyQuaternions(sk.qHand[RIGHT], this.rig.gripR.quaternion).invert()).multiply(gun.q);
  }

  muzzle(out: THREE.Vector3): THREE.Vector3 { return this.weapon.muzzle.getWorldPosition(out); }
  dispose(): void { for (const m of this.models) m?.dispose(); this.inHand.removeFromParent(); this.onBack.removeFromParent(); }
}
