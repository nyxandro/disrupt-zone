/** Герой целиком: собирает слои в позу, решает руки и ноги, следит за лицом, оружием и событиями. */
import * as THREE from 'three';
import type { TeamId } from '../../../shared/config';
import type { HeroId } from '../../../shared/heroes';
import type { BuildWeaponModel, CharacterEvent, CharacterFrame, CharacterView, HeroRig } from '../../contracts';
import { Actions } from './actions';
import type { Ctx } from './ctx';
import { Face } from './face';
import { Fingers } from './fingers';
import { Holder } from './hold';
import { HOLDS } from './holds';
import { Idle } from './idle';
import { Locomotion, type Stance } from './locomotion';
import { measure } from './measure';
import { Pee } from './pee';
import { C, makePose } from './pose';
import { Reactions } from './react';
import { reloadBody, reloadHands, reloadRelease } from './reload';
import { LEFT, RIGHT, Skeleton } from './skeleton';
import { Taunts } from './taunts';
import { damp, sat, seg } from './keys';
import { WEAPONS } from '../../../shared/weapons';

const v = new THREE.Vector3(), q = new THREE.Quaternion();

export class Character implements CharacterView {
  private readonly sk: Skeleton;
  private readonly loco: Locomotion;
  private readonly holder: Holder;
  private readonly idle = new Idle();
  private readonly actions = new Actions();
  private readonly pee = new Pee();
  private readonly taunts = new Taunts();
  private readonly react = new Reactions();
  private readonly face: Face;
  private readonly fingers: Fingers;
  private readonly c: Ctx;
  private readonly stance: Stance = { ...HOLDS[0].stance };
  /** Патроны третьему лицу не передают, но модель по их убыли двигает затвор, поэтому считаем сами. */
  private readonly ammo = WEAPONS.map((w) => w.mag);
  private readonly gunState = { firing: false, ammo: 0, mag: 0, heat: 0, reload: -1 };
  private wasAlive = false;
  /** Событие появления приходит раньше первого живого кадра, а он сбрасывает реакции: придерживаем. */
  private born = false;
  private lag = 0;
  private f: CharacterFrame | null = null;

  constructor(readonly hero: HeroId, readonly team: TeamId, readonly rig: HeroRig, build: BuildWeaponModel) {
    this.sk = new Skeleton(rig);
    const m = measure(hero, rig);
    this.loco = new Locomotion(this.sk.legK, Math.abs(this.sk.restFoot[1].x));
    this.holder = new Holder(rig, team, build, m.chestBack);
    this.face = new Face(rig);
    this.fingers = new Fingers(rig, m.hand);
    // Кадр появится в первом update; до него слои не вызываются.
    this.c = { p: makePose(), sk: this.sk, m, loco: this.loco, f: null as unknown as CharacterFrame, t: 0, dt: 0, spin: 0, gunTo: new Float64Array(6), gunW: 0, point: [0, 0], thumb: [0, 0], open: [0, 0], mouth: 0, face: null };
  }

  private reset(): void {
    this.sk.reset(); this.loco.reset(); this.holder.reset(); this.actions.reset(); this.react.reset(); this.taunts.reset(); this.pee.reset(); this.idle.reset(); this.face.reset();
    this.ammo.forEach((_, i) => { this.ammo[i] = WEAPONS[i].mag; });
    this.lag = 0;
  }

  play(e: CharacterEvent): void {
    const w = this.f?.weapon;
    switch (e.k) {
      case 'shot':
        if (w === undefined) return;
        this.holder.shot(w); this.actions.shot(w); this.idle.wake();
        if (WEAPONS[w].mag > 0) this.ammo[w] = (this.ammo[w] > 0 ? this.ammo[w] : WEAPONS[w].mag) - 1;
        return;
      case 'swing': this.actions.swing(e.heavy, w !== undefined && !WEAPONS[w].melee); this.idle.wake(); return;
      case 'throw': this.actions.throwIt(); this.idle.wake(); return;
      case 'hurt': this.react.hurt(e.dir, e.head, e.strong, this.f?.yaw ?? 0, this.loco); this.idle.wake(); return;
      case 'jump': this.loco.jump(); return;
      case 'land': this.loco.land(e.speed); return;
      case 'soaked': this.react.soaked(); this.idle.wake(); return;
      case 'spawn': if (this.wasAlive) this.react.spawn(); else this.born = true; return;
      case 'kill': this.react.kill(); return;
      case 'talk': this.face.mouth.say(e.seconds); return;
      default: throw new Error(`ANIM_EVENT_UNKNOWN: неизвестное событие героя «${(e as { k: string }).k}»`);
    }
  }

  voice(level: number): void { this.face.mouth.hear(level); }

  update(dt: number, t: number, f: CharacterFrame): void {
    const { c, rig, sk, loco, holder } = this, { p } = c;
    this.f = f;
    rig.root.position.set(f.x, f.y, f.z);
    if (!f.alive) {
      if (this.wasAlive) { rig.root.scale.set(1, 1, 1); this.fingers.hide(); this.wasAlive = false; }
      this.face.dead(dt, f); rig.update(dt, t, 0);
      return;
    }
    if (!this.wasAlive) { this.wasAlive = true; this.reset(); if (this.born) this.react.spawn(); this.born = false; }
    dt = Math.min(dt, 0.1);
    c.f = f; c.t = t; c.dt = dt; c.spin = 0; c.gunW = 0; c.point[0] = c.point[1] = c.thumb[0] = c.thumb[1] = c.open[0] = c.open[1] = 0; c.mouth = 0; c.face = null;

    const { taunts, idle, actions, pee, react } = this;
    taunts.step(c); pee.step(c); actions.step(c); react.step(c); idle.step(c, taunts.weight + pee.weight + actions.busy + holder.aim);
    holder.step(c, taunts.weight > 0.02 && f.taunt > 0 || pee.weight > 0.02 && f.peeing || idle.stow, actions.busy, actions.striking);

    // Стойка: плавно переезжает к стойке под нынешнее оружие; покой переставляет ноги.
    const want = HOLDS[f.weapon].stance, st = this.stance, free = holder.stow, k = 1 - Math.exp(-9 * dt);
    st.lx += (want.lx * (1 - free * 0.6) + idle.shift.lx - st.lx) * k; st.lz += (want.lz * (1 - free) + idle.shift.lz - loco.crouch * 0.09 - st.lz) * k; st.lw += (want.lw + idle.shift.lw - st.lw) * k;
    st.rx += (want.rx * (1 - free * 0.6) + idle.shift.rx - st.rx) * k; st.rz += (want.rz * (1 - free) + idle.shift.rz + loco.crouch * 0.12 - st.rz) * k; st.rw += (want.rw * (1 - free * 0.6) + idle.shift.rw - st.rw) * k;

    p.fill(0); p[C.look] = 1;
    loco.update(dt, f, st); loco.write(p, dt, t, f);
    this.upper(dt);
    idle.body(c); holder.body(c); reloadBody(c); actions.body(c); pee.body(c); idle.gesture(c); taunts.body(c); react.body(c);

    rig.root.rotation.set(0, f.yaw + c.spin, 0);
    const sq = Math.max(-0.35, Math.min(0.3, p[C.sq])), wide = 1 / Math.sqrt(1 + sq);
    rig.root.scale.set(wide, 1 + sq, wide);
    sk.begin(dt); sk.torso(p, f.pitch * 0.92);
    sk.leg(LEFT, p); sk.leg(RIGHT, p);

    // Сначала правая рука находит рукоять, потом левая — цевьё, потом жесты поправляют обе.
    sk.armGoal(LEFT, p); sk.armGoal(RIGHT, p);
    sk.goals[0].qw = sk.goals[1].qw = 0;
    holder.frame(c); sk.arm(RIGHT);
    holder.settle(c, Math.max(reloadRelease(c), actions.release, react.release, idle.release));
    reloadHands(c); actions.hands(c); pee.hands(c); idle.hands(c); taunts.hands(c); react.hands(c);
    sk.arm(RIGHT); sk.arm(LEFT); sk.commit();
    holder.attach(c);
    this.fingers.show(c.point, c.thumb, c.open);

    const g = this.gunState, w = WEAPONS[f.weapon];
    if (f.reload >= 0.97) this.ammo[f.weapon] = w.mag;
    g.firing = f.firing; g.ammo = this.ammo[f.weapon]; g.mag = w.mag; g.reload = f.reload; g.heat = f.weapon === 2 ? sat(1 - actions.sinceShot / 1.3) : holder.heat;
    holder.weapon.update(dt, t, g);

    this.face.update(dt, t, f, c, { hurt: react.pain, disgust: react.disgust, gloat: react.gloat, combat: Math.max(holder.aim, actions.busy) });
    rig.setGhost(f.shield);
    rig.update(dt, t, loco.speed);
  }

  /** Общая основа верха: взгляд раскладывается на поясницу и грудь, свободные руки качаются на бегу и отстают от корпуса. */
  private upper(dt: number): void {
    const { c, loco } = this, { p, f } = c, pitch = f.pitch;
    p[C.sp] += pitch * 0.2; p[C.cp] += pitch * 0.3;
    // Голова поворачивается первой, грудь за ней.
    const yr = Math.max(-6, Math.min(6, loco.yawRate));
    p[C.cw] -= yr * 0.035; p[C.sw] -= yr * 0.02; p[C.dw] += yr * 0.03; p[C.dr] += yr * 0.012;
    this.lag = damp(this.lag, loco.swingLR, 22 * loco.tempo, dt);
    const run = loco.run * (1 - loco.air * 0.6), lead = this.lag, sp = loco.sprint, bend = 1.15 * run + 0.35 * sp, amp = (0.8 + 0.3 * sp) * run, cr = loco.crouch;
    p[C.Rp] = 0.06 + amp * lead + 0.12 * run + cr * 0.3; p[C.Lp] = 0.06 - amp * lead + 0.12 * run + cr * 0.3;
    p[C.Rr] = 0.14 + 0.08 * run; p[C.Lr] = -0.14 - 0.08 * run;
    p[C.Rw] = 0.25 * run * Math.max(0, lead); p[C.Lw] = -0.25 * run * Math.max(0, -lead);
    p[C.Re] = 0.22 + bend + 0.45 * run * lead; p[C.Le] = 0.22 + bend - 0.45 * run * lead;
    p[C.Rt] = 0; p[C.Lt] = 0;
    // В полёте руки разлетаются в стороны.
    const a = loco.air, up = seg(f.vy, 4, -6);
    p[C.Rr] += a * (0.35 + 0.75 * up); p[C.Lr] -= a * (0.35 + 0.75 * up); p[C.Re] += a * 0.5; p[C.Le] += a * 0.5;
    p[C.Rp] += a * 0.5 * (1 - up); p[C.Lp] -= a * 0.4 * (1 - up);
    p[C.dp] -= 0.05 * loco.beat * loco.run;
  }

  muzzle(out: THREE.Vector3): THREE.Vector3 { return this.holder.muzzle(out); }
  headTop(out: THREE.Vector3): THREE.Vector3 {
    const h = this.rig.joints.head;
    h.getWorldPosition(out); h.getWorldQuaternion(q);
    return out.add(v.set(0, this.c.m.topY, 0).applyQuaternion(q));
  }
  hose(out: THREE.Vector3): THREE.Vector3 { return this.rig.hose.getWorldPosition(out); }
  dispose(): void { this.holder.dispose(); this.rig.dispose(); }
}
