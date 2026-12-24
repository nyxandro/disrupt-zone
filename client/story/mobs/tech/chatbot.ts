/** Тупая нейронка: робот с экраном-лицом. Всегда уверен, иногда думает, при коротком замыкании показывает синий экран. Пальцев шесть. */
import * as THREE from 'three';
import { ACT } from '../../../../shared/story/common';
import type { BuildMob, LevelScene, MobFrame } from '../../contracts';
import { Spring, clamp01, damp, gBox } from '../../../gfx/kit';
import type { TechCell } from './atlas';
import { TechMob } from './base';
import { GLOW, METAL, blob, live, pic, type TechForge } from './forge';
import { rigGeo, type RigForge } from './rig';
import { showCell } from './skin';

type Bones = 'all' | 'hips' | 'torso' | 'plug0' | 'plug1' | 'head' | 'ant' | 'armL' | 'foreL' | 'handL' | 'index' | 'armR' | 'foreR' | 'drum' | 'thighL' | 'shinL' | 'thighR' | 'shinR';
const WHITE = '#dde3ee', MINT = '#12b48c', DEEP = '#0d6f5a', DARK = '#262a3c', GLOVE = '#f0e9dc';

function finger(f: TechForge, x: number, z: number, lean: number, len: number, r = 0.02): void { f.add(new THREE.CapsuleGeometry(r, len, 2, 6), GLOVE, x, -0.06 - len * 0.5, z, { rz: lean, rough: 0.4 }); }

function build(r: RigForge): void {
  r.bone('all', null, 0, 0, 0);
  const hips = r.bone('hips', 'all', 0, 0.44, 0);
  hips.drum(0.2, 0.12, DARK, 0, 0, 0, { rx: Math.PI / 2, rough: 0.6 }, 13);
  const body = r.bone('torso', 'hips', 0, 0.05, 0);
  body.add(blob(0.62, 0.56, 0.46, 0.62, 15), WHITE, 0, 0.25, 0, { rough: 0.22 });
  body.add(blob(0.635, 0.13, 0.475, 0.7, 12), MINT, 0, 0.05, 0, { rough: 0.3 });
  body.box(0.4, 0.245, 0.05, 0.02, '#eef2f8', 0, 0.27, -0.212, { rough: 0.35 });
  body.add(new THREE.PlaneGeometry(0.38, 0.217), '#eef2f8', 0, 0.27, -0.2385, pic('chest', { ry: Math.PI, rough: 0.35 }));
  for (let i = 0; i < 3; i++) body.ball(0.017, '#ffffff', -0.13 + i * 0.05, 0.435, -0.196, { glow: i === 1 ? 0.7 : GLOW.accent + 0.9 }, 5);
  body.box(0.36, 0.34, 0.12, 0.04, DARK, 0, 0.27, 0.225, { rough: 0.5 });
  body.add(new THREE.PlaneGeometry(0.28, 0.26), '#5a6078', 0, 0.28, 0.2862, pic('vents', { rough: 0.6 }));
  body.drum(0.075, 0.1, DARK, 0, 0.55, 0, { rx: Math.PI / 2, rough: 0.6 }, 12);
  for (let i = 0; i < 2; i++) body.add(new THREE.TorusGeometry(0.088, 0.019, 4, 11), '#aeb6c8', 0, 0.528 + i * 0.044, 0, { rx: Math.PI / 2, ...METAL });
  // Хвост — выдернутая из розетки вилка.
  r.bone('plug0', 'torso', 0.1, 0.1, 0.26).tube([[0, 0, 0], [0.02, -0.02, 0.09], [0.05, -0.12, 0.17]], 0.016, DARK, { rough: 0.7 }, 5, 6);
  const plug = r.bone('plug1', 'plug0', 0.05, -0.12, 0.17);
  plug.tube([[0, 0, 0], [0.02, -0.08, 0.05], [0.01, -0.14, 0.12]], 0.015, DARK, { rough: 0.7 }, 4, 6);
  plug.drum(0.042, 0.075, '#ff8a1c', 0.01, -0.16, 0.16, { rx: -0.7, rough: 0.4 }, 7);
  for (const s of [-1, 1]) plug.rod(0.008, 0.06, '#dfe5f0', 0.01 + s * 0.019, -0.195, 0.21, { rx: -0.7, ...METAL }, 5);

  const head = r.bone('head', 'torso', 0, 0.6, 0);
  head.add(gBox(0.66, 0.48, 0.44, 0.11), WHITE, 0, 0.24, 0, { rough: 0.2 });
  head.box(0.575, 0.425, 0.06, 0.045, '#10131f', 0, 0.24, -0.2, { rough: 0.15 });
  head.add(new THREE.PlaneGeometry(0.51, 0.383), '#0b1420', 0, 0.24, -0.2312, live(0.95, { ry: Math.PI, rough: 0.5 }));
  head.box(0.4, 0.3, 0.06, 0.03, DARK, 0, 0.24, 0.215, { rough: 0.5 }); head.add(new THREE.PlaneGeometry(0.3, 0.2), '#5a6078', 0, 0.24, 0.246, pic('vents', { rough: 0.6 }));
  // Гарнитура поддержки: наушники и микрофон у рта.
  for (const s of [-1, 1]) { head.drum(0.095, 0.075, MINT, s * 0.345, 0.23, 0, { ry: Math.PI / 2, rough: 0.35 }, 12); head.drum(0.05, 0.02, '#ffffff', s * 0.386, 0.23, 0, { ry: Math.PI / 2, glow: GLOW.accent + 0.75 }, 9); }
  head.add(new THREE.TorusGeometry(0.335, 0.022, 4, 12, Math.PI), DEEP, 0, 0.22, 0, { rough: 0.4, sy: 0.93 });
  head.tube([[-0.38, 0.19, -0.03], [-0.37, 0.06, -0.17], [-0.24, 0.015, -0.27]], 0.011, DARK, { rough: 0.5 }, 7, 5); head.ball(0.032, DARK, -0.22, 0.012, -0.28, { sx: 1.4, rough: 0.8 }, 6);
  const ant = r.bone('ant', 'head', 0.2, 0.47, 0.02);
  ant.rod(0.011, 0.16, '#aeb6c8', 0, 0.09, 0, { rx: Math.PI / 2, ...METAL }, 6); ant.ball(0.042, '#ffffff', 0, 0.19, 0, { glow: GLOW.accent + 0.9 }, 8); ant.drum(0.035, 0.03, DARK, 0, 0.015, 0, { rx: Math.PI / 2 }, 7);

  for (const s of [-1, 1]) {
    const L = s < 0 ? 'L' : 'R', arm = r.bone(`arm${L}`, 'torso', s * 0.335, 0.41, 0);
    arm.ball(0.088, MINT, 0, 0, 0, { rough: 0.3 }, 9); arm.rod(0.043, 0.2, DARK, 0, -0.13, 0, { rx: Math.PI / 2, rough: 0.7 }, 7);
    for (let i = 0; i < 3; i++) arm.add(new THREE.TorusGeometry(0.045, 0.012, 3, 8), '#4a5068', 0, -0.09 - i * 0.045, 0, { rx: Math.PI / 2, rough: 0.6 });
    const thigh = r.bone(`thigh${L}`, 'hips', s * 0.125, -0.03, 0);
    thigh.rod(0.05, 0.2, DARK, 0, -0.09, 0, { rx: Math.PI / 2, rough: 0.7 }, 8);
    const shin = r.bone(`shin${L}`, `thigh${L}`, 0, -0.18, 0);
    shin.ball(0.062, MINT, 0, 0, 0, { rough: 0.35 }, 8); shin.cone(0.07, 0.056, 0.14, WHITE, 0, -0.09, 0, { rx: -Math.PI / 2, rough: 0.25 }, 10);
    // Кеды на вырост.
    shin.add(blob(0.17, 0.12, 0.31, 0.65, 9), '#ff6b35', 0, -0.165, -0.055, { rough: 0.45 }); shin.box(0.185, 0.038, 0.325, 0.016, '#ffffff', 0, -0.211, -0.055, { rough: 0.6 });
    for (let i = 0; i < 2; i++) shin.box(0.075, 0.012, 0.022, 0, '#ffffff', 0, -0.108 - i * 0.012, -0.09 - i * 0.045, { rx: -0.3 });
  }
  const fore = r.bone('foreL', 'armL', 0, -0.25, 0);
  fore.ball(0.055, MINT, 0, 0, 0, { rough: 0.35 }, 8); fore.cone(0.062, 0.048, 0.17, WHITE, 0, -0.1, 0, { rx: -Math.PI / 2, rough: 0.25 }, 12);
  const hand = r.bone('handL', 'foreL', 0, -0.2, 0);
  hand.drum(0.058, 0.03, MINT, 0, 0, 0, { rx: Math.PI / 2, rough: 0.4 }, 12); hand.add(blob(0.15, 0.13, 0.075, 0.8, 8), GLOVE, 0, -0.065, 0, { rough: 0.4 });
  // Шесть пальцев: пять веером и большой; указательный — отдельной костью, он главный.
  finger(hand, 0.02, 0, 0.06, 0.06); finger(hand, -0.012, 0, -0.06, 0.062); finger(hand, -0.043, 0, -0.18, 0.055); finger(hand, -0.07, 0.004, -0.34, 0.043);
  hand.add(new THREE.CapsuleGeometry(0.021, 0.05, 2, 6), GLOVE, 0.088, -0.062, -0.012, { rz: 1.05, rough: 0.4 });
  r.bone('index', 'handL', 0.05, -0.11, 0).add(new THREE.CapsuleGeometry(0.021, 0.075, 2, 6), GLOVE, 0.006, -0.05, 0, { rz: 0.14, rough: 0.4 });

  // Правая рука — токеномёт на вырост: ствол продолжает предплечье.
  const gun = r.bone('foreR', 'armR', 0, -0.25, 0), up = { rx: Math.PI / 2 };
  gun.ball(0.062, MINT, 0, 0, 0, { rough: 0.35 }, 8); gun.drum(0.088, 0.13, WHITE, 0, -0.1, 0, { ...up, rough: 0.22 }, 12); gun.drum(0.094, 0.03, '#ffffff', 0, -0.18, 0, { ...up, glow: GLOW.accent + 0.7 }, 12);
  gun.drum(0.066, 0.2, DARK, 0, -0.27, 0, { ...up, rough: 0.4 }, 10); gun.drum(0.082, 0.045, MINT, 0, -0.37, 0, { ...up, rough: 0.3 }, 11); gun.drum(0.05, 0.006, '#ffffff', 0, -0.3935, 0, { ...up, glow: GLOW.accent + 1.4 }, 10);
  gun.box(0.05, 0.1, 0.05, 0.015, DARK, 0, -0.1, 0.1, { rough: 0.5 });
  // Барабан с токенами сверху: крутится, пока стреляет.
  const drum = r.bone('drum', 'foreR', 0, -0.1, 0.15);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; drum.add(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 7), '#ffffff', Math.cos(a) * 0.045, 0, Math.sin(a) * 0.045, pic('chip', { rough: 0.3, glow: 0.35 })); }
  drum.drum(0.03, 0.12, DARK, 0, 0, 0, { ...up }, 8);
}

/** Поза рук и головы одним списком: так смена действия сама получается плавной. */
const A = { armRx: 0, armRz: 1, foreR: 2, armLx: 3, armLz: 4, foreL: 5, handL: 6, point: 7, headX: 8, headY: 9, headZ: 10, lean: 11, sink: 12, twist: 13 } as const;
type Slot = keyof typeof A;

class Chatbot extends TechMob<Bones> {
  private readonly cur = new Float32Array(14); private readonly want = new Float32Array(14);
  private readonly kick = new Spring(0, 260, 15); private readonly neck = new Spring(0, 170, 7); private readonly tail = new Spring(0, 60, 4);
  private shown: TechCell | '' = ''; private beat = 0; private told = false; private left = false; private trip = false; private blink = 2; private bored = Math.random() * 6;
  private readonly hv = new THREE.Vector3(); private back = 1; private low = 0; private off = false;

  constructor(scene: LevelScene) { super(scene, rigGeo('chatbot', 1.6, build), { reach: 2.4, block: 13, accent: '#17e3b2', light: 0.55 }); this.show('smile'); }

  private show(c: TechCell): void { if (c !== this.shown) { this.shown = c; showCell(this.rig.mat, c); } }
  private to(o: Partial<Record<Slot, number>>): void { for (const k in o) this.want[A[k as Slot]] = o[k as Slot]!; }

  private face(dt: number, t: number): TechCell {
    const a = this.act;
    this.blink -= dt; if (this.blink < 0) this.blink = 1.5 + Math.random() * 3;
    if (this.stun > 0.4) return 'bsod';
    if (this.hurtAgo < 0.28) return 'hurt';
    if (this.trip) return 'trip';
    if (a === ACT.WINDUP) return `spin${Math.floor(this.at * 13) % 8}` as TechCell;
    if (this.laugh > 0.4) return Math.sin(t * 22) > 0 ? 'talk' : 'blink';
    if (this.rage > 0.5) return 'rage';
    if (this.ally > 0.5) return 'ally';
    if (a === ACT.ATTACK || a === ACT.SPECIAL) return Math.sin(t * 21) > 0 ? 'smugTalk' : 'smug';
    if (a === ACT.RECOVER) return this.at < 0.7 ? 'oops' : 'smile';
    if (a === ACT.SPAWN) return this.at < 0.5 ? (`spin${Math.floor(this.at * 13) % 8}` as TechCell) : 'talk';
    if (this.blink < 0.13) return 'blink';
    // Стоит и объясняет, как всё устроено.
    return a !== ACT.MOVE && this.bored % 6 > 3.4 && Math.sin(t * 17) > -0.1 ? 'talk' : 'smile';
  }

  protected pose(dt: number, t: number, f: MobFrame): void {
    const b = this.b, a = this.act, T = this.at, w = this.want, c = this.cur, st = this.stun;
    this.bored += dt;
    if (this.trip && a !== ACT.WINDUP && a !== ACT.ATTACK) this.trip = false;
    this.show(this.face(dt, t));
    const talk = this.bored % 6 > 3.4, sway = Math.sin(t * 1.8 + this.seed);
    w.fill(0);
    this.to({ armRx: 0.25, foreR: 0.55, armRz: 0.12, armLx: 0.15, armLz: -0.16, foreL: 0.45, headZ: sway * 0.05, point: 0.7 });
    if (a === ACT.IDLE && talk) this.to({ armLx: 0.75, foreL: 1.75, armLz: -0.25, handL: 0.1, point: 0, headZ: 0.12 * Math.sin(t * 5), headX: 0.05 * Math.sin(t * 9) });
    if (a === ACT.MOVE) this.to({ lean: -0.1, armRx: 0.9, foreR: 0.55, armLx: 0.1, foreL: 0.9 });
    if (a === ACT.WINDUP) this.to({ armRx: 1.5 + f.pitch, foreR: 0.02, armRz: 0, armLx: 0.95, foreL: 2.2, armLz: 0.25, headZ: 0.22, headX: 0.12, twist: 0.16, point: 0.1, lean: 0.06 });
    // Палит с двух рук: справа пушка, слева — просто палец, и он тоже стреляет.
    if (a === ACT.ATTACK) this.to({ armRx: 1.52 + f.pitch, foreR: 0, armRz: -0.04, armLx: 1.45 + f.pitch, armLz: 0.04, foreL: 0.06, handL: 0, point: 0, headZ: -0.1, lean: 0.08 });
    // Поплыл: уверенно смотрит не туда.
    if (this.trip) { w[A.headZ] = 0.34; w[A.headY] = 0.4; w[A.twist] = 0.22; }
    if (a === ACT.SPECIAL) this.to({ armRx: 2.7, foreR: 0.2, armLx: 2.6, armLz: -0.5, foreL: 0.3, point: 0, headX: 0.25, lean: 0.1 });
    // «Вы правы, извините» — разводит руками.
    if (a === ACT.RECOVER) { const k = clamp01(1 - (T - 0.5) * 2.2); this.to({ armRx: 0.3, armRz: 0.65 * k + 0.12, foreR: 0.7, armLx: 0.35, armLz: -0.75 * k - 0.16, foreL: 1.1, handL: 0.5 * k, headZ: 0.28 * k, headX: -0.06, sink: 0.03 * k, point: 0 }); }
    if (this.laugh > 0.3) this.to({ armRx: 0.9, foreR: 1.6, armLx: 1.5, foreL: 1.2, armLz: -0.3, point: 0, headX: 0.22 + Math.sin(t * 22) * 0.1, lean: 0.16 });
    if (st > 0.3) this.to({ armRx: 0.02, armRz: 0.05, foreR: 0.05, armLx: 0.02, armLz: -0.05, foreL: 0.05, handL: 0, point: 0.9, headX: -0.42, headZ: 0.28, headY: 0, lean: -0.24, sink: 0.05, twist: 0 });
    const l = this.look(f, 1.35, 0.6);
    if (st < 0.3 && a !== ACT.WINDUP && !this.trip) { w[A.headY] += l.yaw * 0.8; w[A.headX] += l.pitch * 0.5; }
    for (let i = 0; i < c.length; i++) c[i] = damp(c[i], w[i], i <= A.foreR && a === ACT.WINDUP ? 16 : 12, dt);

    // Отдача: о выстрелах могут сообщать поштучно ('shot'); пока не сообщают, частим в темпе очереди сами.
    if (a !== ACT.ATTACK) this.beat = 0; else if (!this.told && st < 0.3 && T < 0.6) { this.beat -= dt; if (this.beat <= 0) { this.beat += 0.1; this.shot(1); } }
    const rec = this.kick.update(0, dt), nod = this.neck.update(0, dt);
    const step = this.way * 5.6, g = this.go * (1 - st), sw = Math.sin(step), s = this.rise, buzz = st * Math.sin(t * 71) * 0.012;
    b.all.scale.set(s * (1 + this.rage * 0.06), s * (1 + this.rage * 0.06), s * (1 + this.rage * 0.06));
    b.all.position.set(buzz, 0, 0); b.all.rotation.set(this.tiltX.x * 0.3 - this.vz * 0.02, 0, this.tiltZ.x * 0.3);
    // Переваливается, как пингвин с дипломом.
    b.hips.position.x += sw * 0.035 * g; b.hips.position.y += Math.abs(Math.cos(step)) * 0.035 * g - c[A.sink] - 0.012 * g; b.hips.rotation.set(0, sw * 0.12 * g, sw * 0.11 * g);
    b.torso.rotation.set(c[A.lean] + rec * 0.1 + this.tiltX.x * 0.3, c[A.twist] - sw * 0.16 * g, -sw * 0.05 * g + this.tiltZ.x * 0.25);
    b.torso.scale.y = 1 + Math.sin(t * 2.6 + this.seed) * 0.012 * (1 - st);
    for (const side of [-1, 1]) {
      const ph = side < 0 ? sw : -sw, lift = Math.max(0, side < 0 ? Math.cos(step) : -Math.cos(step)), th = side < 0 ? b.thighL : b.thighR, sh = side < 0 ? b.shinL : b.shinR;
      th.rotation.set(ph * 0.62 * g + lift * 0.25 * g + st * 0.2, side * -0.08, -b.hips.rotation.z); sh.rotation.x = -lift * 0.95 * g - st * 0.35;
      th.position.y += c[A.sink] * 0.6;
    }
    b.head.position.y += Math.abs(nod) * 0.02 + Math.sin(t * 2.6 + this.seed - 0.6) * 0.006;
    b.head.rotation.set(c[A.headX] - nod * 0.16 + this.tiltX.x * 0.7 + Math.sin(t * 6) * 0.05 * st, c[A.headY] - c[A.twist] + sw * 0.05 * g, c[A.headZ] + this.tiltZ.x * 0.7 + sw * 0.06 * g + Math.sin(t * 4.1) * 0.07 * st);
    b.ant.rotation.set(-nod * 0.5 + this.tiltX.x, 0, -b.head.rotation.z * 1.4 + Math.sin(t * 7 + this.seed) * 0.05 + this.tiltZ.x);
    const recL = this.left ? rec : rec * 0.2, recR = this.left ? rec * 0.2 : rec;
    b.armR.rotation.set(c[A.armRx] - sw * 0.35 * g * (a === ACT.MOVE ? 0.5 : 0) + recR * 0.22, 0, c[A.armRz]); b.foreR.rotation.x = c[A.foreR]; b.foreR.position.y += recR * 0.07;
    b.drum.rotation.y = a === ACT.WINDUP ? T * 9 : a === ACT.ATTACK ? t * 22 : 0.3;
    b.armL.rotation.set(c[A.armLx] + recL * 0.3 + sw * 0.45 * g * (a === ACT.MOVE ? 1 : 0), 0, c[A.armLz]);
    b.foreL.rotation.x = c[A.foreL] + (a === ACT.IDLE && talk ? Math.sin(t * 9) * 0.12 : 0) + (a === ACT.WINDUP ? Math.sin(t * 11) * 0.06 : 0);
    b.handL.rotation.set(c[A.handL], a === ACT.ATTACK ? 0 : 0.6, 0); b.index.rotation.x = c[A.point];
    const wag = this.tail.update(this.vz * 0.16 + sw * 0.25 * g, dt);
    b.plug0.rotation.set(-Math.abs(this.vz) * 0.1, wag * 0.8, 0); b.plug1.rotation.set(Math.sin(t * 2.1) * 0.08 - Math.abs(this.vz) * 0.08, 0, wag);
    if (st > 0.4) this.fizz(b.head, 0.32, 11, dt);
  }

  private shot(k: number): void { this.left = !this.left; this.kick.kick(9 * k); this.neck.kick(3 * k); }
  protected emote(what: string): void {
    if (what === 'shot') { this.told = true; this.shot(1); }
    else if (what === 'hallucinate') this.trip = true;
    else if (what === 'windup' || what === 'soaked' || what === 'captcha') this.neck.kick(7);
  }

  protected drop(ix: number, _iy: number, iz: number): number {
    this.back = iz >= -0.2 ? 1 : -1; this.hv.set(ix * 0.12, 0, iz * 0.12).clampLength(0, 1.6); this.hv.y = 4.6;
    this.low = this.ground();
    this.show('gone');
    return 1.8;
  }
  /** Перегрев мозга: голову срывает с пружины, тело садится и валится. */
  protected fall(dt: number, t: number): void {
    const b = this.b, T = this.dead, pop = 0.22;
    if (T < pop) { b.all.position.x = Math.sin(t * 90) * 0.02; b.head.scale.setScalar(1 + (T / pop) * 0.16); this.fizz(b.head, 0.3, 60, dt); return; }
    // Дальше голова летит сама по себе, в осях моба.
    if (!this.off) { this.off = true; b.head.scale.setScalar(1); this.rig.mesh.updateWorldMatrix(true, true); this.rig.mesh.attach(b.head); this.junk('token', b.torso, 6, 4); this.junk('bolt', b.torso, 4); }
    const h = b.head, k = clamp01((T - pop) / 0.55), down = k * k, low = this.low + 0.06;
    this.hv.y -= 13 * dt; h.position.addScaledVector(this.hv, dt);
    if (h.position.y < low) { h.position.y = low; if (this.hv.y < -1.2) this.hv.y *= -0.42; else this.hv.y = 0; this.hv.x *= 0.6; this.hv.z *= 0.6; }
    const roll = clamp01((T - pop) / 0.75);
    h.rotation.set(Math.sin(roll * Math.PI) * 0.5, roll * Math.PI * 2, roll * 0.32);
    b.all.position.x = 0;
    b.all.rotation.x = this.back * down * 1.45; b.all.position.y = this.low * k + down * 0.2;
    b.thighL.rotation.x = 0.55 * k; b.thighR.rotation.x = 0.15 * k; b.shinL.rotation.x = -0.9 * k; b.shinR.rotation.x = -0.4 * k;
    b.armL.rotation.set(0.3, 0, -1.4 * k); b.armR.rotation.set(0.4, 0, 1.1 * k); b.foreL.rotation.x = 0.4; b.foreR.rotation.x = 0.3; b.torso.rotation.set(0, 0, 0);
    if (T < 1) this.fizz(b.torso, 0.25, 26, dt);
  }
}
export const chatbot: BuildMob = (scene) => new Chatbot(scene);
