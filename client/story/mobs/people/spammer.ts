/** Спамер: пиджак сшит из баннеров, на груди кнопка «СКАЧАТЬ», вокруг кружат всплывающие окна, над головой висит курсор. */
import * as THREE from 'three';
import { ACT } from '../../../../shared/story/common';
import { Spring, clamp01, damp, ease, gBox } from '../../../gfx/kit';
import type { BuildMob, LevelScene, MobFrame } from '../../contracts';
import { label } from './atlas';
import { Person, SIDES, bump, cloth, leaf, rect, slabOf, suf, tint, vinyl } from './figure';
import { J } from './pose';
import { Puppet, beat, seg, type PersonPlan } from './puppet';
import { HeadShape, ball, bead, cyl, loft, ringGeo, tube } from './shapes';

/** Секунд между бросками. */
const THROW = 13 / 60;
const WINDOWS = 5, W = 0.44, H = 0.33;

/** Лоскутный баннер: фон, крупная надпись, подпись. */
function banner(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, bg: string, text: string, color: string, sub?: string): void {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = bg; g.fillRect(x, y, w, h);
  g.globalAlpha = 0.22; g.fillStyle = '#fff'; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(x + w / 2, y + h / 2); g.lineTo(x + w / 2 + Math.cos(a) * w, y + h / 2 + Math.sin(a) * w); g.lineTo(x + w / 2 + Math.cos(a + 0.26) * w, y + h / 2 + Math.sin(a + 0.26) * w); g.fill(); } g.globalAlpha = 1;
  label(g, text, x + w / 2, y + h * (sub ? 0.4 : 0.52), Math.min(h * 0.52, 74), color, w - 12, '#1b1a2b');
  if (sub) label(g, sub, x + w / 2, y + h * 0.78, Math.min(h * 0.24, 30), '#fff', w - 14, '#1b1a2b');
  g.strokeStyle = '#1b1a2b'; g.lineWidth = 5; g.strokeRect(x, y, w, h); g.restore();
}
/** Всплывающее окно с крестиком, который не работает. */
function popup(g: CanvasRenderingContext2D, w: number, h: number, bar: string, bg: string, body: (g: CanvasRenderingContext2D) => void): void {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); body(g); g.fillStyle = bar; g.fillRect(0, 0, w, 28);
  g.fillStyle = '#ff3b47'; g.fillRect(w - 32, 4, 26, 20); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(w - 25, 8); g.lineTo(w - 13, 20); g.moveTo(w - 13, 8); g.lineTo(w - 25, 20); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(8, 10, 70, 8); g.strokeStyle = '#1b1a2b'; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
}

function plan(): PersonPlan {
  const b = new Person({ hips: 0.82, spine: 0.93, chest: 1.09, neck: 1.315, head: 1.365, shoulderX: 0.248, shoulderY: 1.245, elbowY: 0.98, handY: 0.735, hipX: 0.1, hipY: 0.785, kneeY: 0.44, footY: 0.095 });
  const { s, atlas } = b, SKIN = '#f0b98a', skin = vinyl(SKIN, 0.4), hair = vinyl('#241a33', 0.16), ink = vinyl('#1b1a2b', 0.45);

  const coat = atlas.add(1000, 400, (g) => {
    banner(g, 0, 0, 130, 210, '#22d3ee', '18+', '#fff', 'ШОК!'); banner(g, 130, 0, 104, 128, '#ffd23f', '-90%', '#ff3b47'); banner(g, 266, 0, 122, 118, '#ff4fa3', 'ЖМИ!', '#ffd23f'); banner(g, 388, 0, 132, 170, '#7b3ff2', 'КРИПТА', '#7cff5b', 'x1000 за ночь');
    banner(g, 0, 210, 124, 190, '#ff6b35', 'СКИДКА', '#fff', 'только сейчас'); banner(g, 124, 262, 126, 138, '#7cff5b', 'БОНУС', '#7b3ff2'); banner(g, 250, 262, 134, 138, '#3d7bff', 'WIN!', '#ffd23f'); banner(g, 384, 170, 136, 230, '#ff3b47', 'СРОЧНО', '#fff', 'осталось 2 шт');
    banner(g, 124, 128, 110, 134, '#10a37f', 'ХИТ', '#ffd23f', 'продаж'); banner(g, 234, 118, 150, 144, '#ff6b35', 'ДА!', '#fff');
    // Спина целиком: главный баннер.
    banner(g, 520, 0, 460, 236, '#ffd23f', 'ТЫ МИЛЛИОННЫЙ', '#ff3b47', 'посетитель! забери приз'); banner(g, 520, 236, 230, 164, '#ff4fa3', 'ВРАЧИ В ШОКЕ', '#fff', 'нужен лишь содовый…'); banner(g, 750, 236, 250, 164, '#10a37f', 'КАЗИНО', '#ffd23f', '777 фриспинов'); banner(g, 980, 0, 20, 236, '#22d3ee', '', '#fff');
    // Манишка и лацканы.
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(216, 0); g.lineTo(284, 0); g.lineTo(250, 190); g.fill(); g.fillStyle = '#ff2f8e'; g.beginPath(); g.moveTo(241, 8); g.lineTo(259, 8); g.lineTo(264, 120); g.lineTo(250, 160); g.lineTo(236, 120); g.fill();
    for (const k of [-1, 1]) { g.fillStyle = '#1b1a2b'; g.beginPath(); g.moveTo(250 + k * 32, 0); g.lineTo(250 + k * 66, 40); g.lineTo(250 + k * 44, 58); g.lineTo(250 + k * 46, 80); g.lineTo(250, 210); g.closePath(); g.fill(); }
  });
  const sleeve = [atlas.add(200, 150, (g, w, h) => { g.fillStyle = '#ffd23f'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1a2b'; for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(i * 50, h); g.lineTo(i * 50 + 25, h); g.lineTo(i * 50 + 75, 0); g.lineTo(i * 50 + 50, 0); g.fill(); } }),
    atlas.add(200, 150, (g, w, h) => { g.fillStyle = '#ff4fa3'; g.fillRect(0, 0, w, h); for (const x of [0.25, 0.75]) { label(g, 'SALE', w * x, 34, 34, '#ffd23f', 90, '#1b1a2b'); label(g, 'SALE', w * x, 78, 34, '#fff', 90, '#1b1a2b'); label(g, 'SALE', w * x, 122, 34, '#7cff5b', 90, '#1b1a2b'); } })];
  const white = cloth('#ffffff', 0.55), pants = cloth('#6a2fd6', 0.7);
  b.torso([
    { y: 0.71, rx: 0.202, zf: 0.142, zb: 0.142, p: 2.5 }, { y: 0.8, rx: 0.192, zf: 0.138, zb: 0.132, p: 2.5 }, { y: 0.92, rx: 0.178, zf: 0.134, zb: 0.12, p: 2.5 }, { y: 1.05, rx: 0.196, zf: 0.14, zb: 0.13, p: 2.6 },
    { y: 1.16, rx: 0.226, zf: 0.142, zb: 0.142, p: 2.7 }, { y: 1.26, rx: 0.214, zf: 0.114, zb: 0.132, p: 2.5 }, { y: 1.32, rx: 0.095, zf: 0.08, zb: 0.09 },
  ], white, { region: coat, bottom: 0 });
  b.torso([{ y: 0.65, rx: 0.12, zf: 0.09, zb: 0.1, p: 2.4 }, { y: 0.74, rx: 0.17, zf: 0.12, zb: 0.12, p: 2.4 }], pants, { seg: 12, bottom: 0.02, top: false });
  s.add(ringGeo(0.09, 0.02, 11, 4), cloth('#ffffff', 0.6), { bone: 'chest', at: [0, 0.232, 0], rot: [Math.PI / 2 - 0.2, 0, 0], scale: [1.05, 1, 1.4] });
  for (const side of SIDES) {
    const k = suf(side);
    b.limb('arm', side, [[0, 0.09], [-0.1, 0.086], [-0.24, 0.07], [-0.3, 0.069], [-0.4, 0.068], [-0.46, 0.074]], white, { region: sleeve[side < 0 ? 0 : 1] });
    s.add(loft([{ y: 0.0, rx: 0.046, zf: 0.046 }, { y: 0.05, rx: 0.052, zf: 0.052 }], { seg: 8, sub: 1, top: false, bottom: 0 }), cloth('#ffffff', 0.6), { bone: `hand${k}` });
    b.paw(side, vinyl('#d9d9e6', 0.55), { k: 1.24, fingers: 3 });
    b.limb('leg', side, [[0, 0.09], [-0.1, 0.093], [-0.24, 0.08], [-0.345, 0.075], [-0.5, 0.078], [-0.62, 0.098]], pants);
    b.boot(side, vinyl('#f7f4ec', 0.25), vinyl('#ff3b47', 0.4), { k: 1.08, toe: 1.32 });
    s.add(ball(6), vinyl('#ff3b47', 0.25), { bone: `foot${k}`, at: [side * 0.025, -0.045, -0.19], scale: [0.066, 0.045, 0.06] });
  }
  // Кнопка, которую так хочется нажать.
  const press = atlas.add(200, 84, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#5fe03a'); q.addColorStop(1, '#17a31d'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = '#eaffd8'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); label(g, 'СКАЧАТЬ', w / 2, h / 2 + 2, 38, '#fff', w - 30, '#0d5c14'); });
  s.bone('press', 'chest', [0, -0.04, -0.142]);
  s.add(gBox(0.27, 0.12, 0.05, 0.018, 1), vinyl('#0f7d18', 0.3), { bone: 'press', at: [0, 0, -0.012] });
  s.add(slabOf(rect(0.25, 0.102), 0.02, [-0.125, -0.051, 0.125, 0.051]).front, { color: '#ffffff', rough: 0.3, glow: 0.35 }, { bone: 'press', at: [0, 0, -0.0385], region: press });

  // Окна.
  const arts: ((g: CanvasRenderingContext2D, w: number, h: number) => void)[] = [
    (g, w, h) => popup(g, w, h, '#3d7bff', '#fffbe0', (c) => { label(c, 'ВЫ ВЫИГРАЛИ', w / 2, 56, 26, '#ff3b47', w - 16); label(c, '1 000 000 ₽', w / 2, 88, 30, '#10a37f', w - 16); c.fillStyle = '#ff6b35'; c.fillRect(42, 106, w - 84, 24); label(c, 'ЗАБРАТЬ', w / 2, 119, 18, '#fff', 90); }),
    (g, w, h) => popup(g, w, h, '#7a0f18', '#ff3b47', (c) => { c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(w / 2, 34); c.lineTo(w / 2 + 34, 90); c.lineTo(w / 2 - 34, 90); c.fill(); label(c, '!', w / 2, 70, 42, '#1b1a2b', 40); label(c, 'ВАШ ПК ЗАРАЖЁН', w / 2, 112, 20, '#fff', w - 14); }),
    (g, w, h) => popup(g, w, h, '#a31767', '#ffd3ea', (c) => { c.fillStyle = '#f0b98a'; c.beginPath(); c.arc(48, 74, 24, 0, 7); c.fill(); c.fillStyle = '#3a2a22'; c.beginPath(); c.arc(48, 66, 24, Math.PI, 0); c.fill(); c.fillRect(24, 92, 48, 10); c.fillStyle = '#17131f'; c.fillRect(32, 68, 32, 9); label(c, 'ГОРЯЧИЕ', 124, 58, 22, '#e01b6a', 90); label(c, 'ТИМЛИДЫ', 124, 82, 21, '#e01b6a', 90); label(c, 'РЯДОМ С ВАМИ', w / 2, 116, 20, '#2a2745', w - 16); }),
    (g, w, h) => popup(g, w, h, '#0f7d18', '#e9ffe0', (c) => { c.fillStyle = '#22b52a'; c.fillRect(16, 48, w - 32, 48); label(c, 'СКАЧАТЬ', w / 2, 73, 32, '#fff', w - 44); label(c, 'без вирусов (честно)', w / 2, 114, 15, '#2a2745', w - 16); }),
    (g, w, h) => popup(g, w, h, '#2a2745', '#ffd23f', (c) => { label(c, '-99%', w / 2, 66, 52, '#ff3b47', w - 20, '#fff'); label(c, 'ОСТАЛОСЬ 00:02', w / 2, 114, 19, '#2a2745', w - 16); }),
  ];
  const bits: string[] = [], frame = slabOf(rect(W, H), 0.026).rest;
  arts.forEach((draw, i) => {
    const bone = s.bone(`win${i}`, null, [0, 0, 0]); bits.push(bone);
    s.add(leaf(W, H, 0, 0.03), { color: '#f0f0f4', rough: 0.45, glow: 0.22 }, { bone, region: atlas.add(176, 132, draw) }); s.add(frame, ink, { bone });
  });
  // Курсор.
  s.bone('cursor', null, [0, 0, 0]);
  const arrow = (k: number, z: number, look: ReturnType<typeof vinyl>) => {
    const tri: [number, number][] = [[0, 0], [0, -0.3], [0.22, -0.215]], tail: [number, number][] = [[0.055, -0.235], [0.115, -0.21], [0.175, -0.345], [0.115, -0.37]];
    for (const p of [tri, tail]) { const { front, rest } = slabOf(p.map(([x, y]) => [(x - 0.08) * k + 0.08, (y + 0.17) * k - 0.17] as [number, number]), 0.026 + z); s.add(front, look, { bone: 'cursor', rot: [0, Math.PI, 0] }); s.add(rest, look, { bone: 'cursor', rot: [0, Math.PI, 0] }); }
  };
  arrow(1.3, 0, ink); arrow(1, 0.02, { color: '#e2e2ee', rough: 0.5, glow: 0.12 });

  const shape = new HeadShape([
    { y: -0.045, rx: 0.07, zf: 0.12, zb: 0.05, p: 2.2 }, { y: -0.01, rx: 0.12, zf: 0.16, zb: 0.09, p: 2.4 }, { y: 0.05, rx: 0.168, zf: 0.176, zb: 0.14, p: 2.4 }, { y: 0.13, rx: 0.183, zf: 0.176, zb: 0.172, p: 2.4 },
    { y: 0.22, rx: 0.183, zf: 0.17, zb: 0.182, p: 2.3 }, { y: 0.29, rx: 0.16, zf: 0.148, zb: 0.162, p: 2.2 }, { y: 0.34, rx: 0.095, zf: 0.09, zb: 0.1 },
  ]);
  b.throat(skin, 0.06);
  b.skull(shape, { skin: SKIN, mouthY: 0.045, blush: '#ff7a4a', blushK: 0.6, rough: 0.36, paint: (_x, y, z, out) => tint(out, '#b98a72', 0.4 * clamp01(-z * 8) * bump(y, 0.0, 0.05)) });
  b.ears(0.182, 0.13, 0.01, skin, vinyl('#d98a62'), 1.1);
  s.add(tube([[0, 0.17, shape.front(0, 0.17) + 0.004], [0, 0.125, shape.front(0, 0.125) - 0.045], [0, 0.098, shape.front(0, 0.098) - 0.03]], (t) => 0.014 + 0.018 * t, { seg: 6, steps: 3, caps: 'end' }), skin, { bone: 'head' });
  for (const q of SIDES) s.add(tube([[q * 0.006, 0.079, shape.front(0, 0.079) - 0.01], [q * 0.05, 0.083, shape.front(0.05, 0.083) - 0.008], [q * 0.085, 0.108, shape.front(0.085, 0.108) - 0.012]], (t) => 0.0085 * (1 - t * 0.7), { seg: 4, steps: 4, caps: false }), hair, { bone: 'head' });
  // Прилизанные волосы с завитком, гарнитура.
  s.add(loft([{ y: 0.1, rx: 0.188, zf: -0.05, zb: 0.182, p: 2.4 }, { y: 0.2, rx: 0.198, zf: 0.03, zb: 0.196, p: 2.4 }, { y: 0.28, rx: 0.186, zf: 0.146, zb: 0.19, p: 2.3 }, { y: 0.345, rx: 0.128, zf: 0.118, zb: 0.135 }, { y: 0.372, rx: 0.05, zf: 0.05, zb: 0.06 }], { seg: 14, sub: 1, top: 0.006, bottom: false, mod: (a) => 1 + 0.018 * Math.sin(a * 12) }), hair, { bone: 'head' });
  s.bone('curl', 'head', [0.02, 0.29, -0.15]);
  s.add(tube([[-0.07, 0.03, 0.02], [0.0, 0.055, -0.035], [0.06, 0.015, -0.055], [0.045, -0.035, -0.052], [0.01, -0.02, -0.055]], (t) => 0.034 * (1 - t * 0.75), { seg: 5, steps: 7, caps: 'end' }), hair, { bone: 'curl' });
  s.add(tube([[0.19, 0.14, 0.02], [0.196, 0.28, 0.02], [0.1, 0.39, 0.02], [-0.1, 0.39, 0.02], [-0.196, 0.28, 0.02], [-0.19, 0.14, 0.02]], 0.013, { seg: 4, steps: 10, caps: false }), vinyl('#f7f4ec', 0.3), { bone: 'head' });
  for (const q of SIDES) s.add(cyl(0.052, 0.052, 0.045, 9), vinyl('#ff4fa3', 0.3), { bone: 'head', at: [q * 0.2, 0.13, 0.015], rot: [0, 0, Math.PI / 2] });
  s.add(tube([[-0.21, 0.1, 0.0], [-0.2, 0.02, -0.1], [-0.12, 0.0, -0.215]], 0.008, { seg: 3, steps: 4, caps: false }), vinyl('#f7f4ec', 0.3), { bone: 'head' });
  s.add(bead(0), ink, { bone: 'head', at: [-0.115, 0.0, -0.222], scale: 0.022 });

  const face = {
    shape, eye: { x: 0.076, y: 0.176, r: 0.057, sink: 0.022, sy: 1.08 }, iris: '#33b34a', irisSize: 0.55, lid: '#c98a68', lash: '#2b1c22', tongueOut: false,
    brow: { w: 0.1, h: 0.013, gap: 0.014, color: '#241a33', style: 'arch' as const }, mouth: { y: 0.036, w: 0.178, h: 0.085, lip: '#c4664e', lipSize: 0.0085, lift: 0.01, goldTooth: 5 },
    moods: {
      idle: { up: 0.32, low: 0.3, smile: 1.05, open: 0.42, teeth: 1, asym: 0.8, skew: 0.35, dart: 1 },
      angry: { up: 0.1, low: 0.25, browTilt: 0.4, smile: 0.9, open: 0.95, teeth: 0.7, tongue: 1, w: 1.15, pupil: 0.8 },
      smug: { up: 0.5, low: 0.45, smile: 1.2, open: 0.4, teeth: 1, asym: 1.3, skew: 0.8, browY: 0.5 },
      dead: { cross: 0, up: 0, low: 0, pupil: 0.45, browY: 1, browTilt: -0.6, open: 0.8, smile: -0.7, teeth: 0.6, w: 0.9 },
    },
  };
  const rest = b.sculptEyes(face);
  return {
    body: b, face, rest, rim: '#ffd23f', height: 1.75, bits,
    gait: { cycle: 1.35, speed: 3, wide: 0.1, toes: 0.3, lift: 0.15, bounce: 0.07, sway: 0.04, roll: 0.09, lean: 0.08 },
    jiggles: [{ bone: 'curl', tip: [0.04, 0, -0.08], stiffness: 210, damping: 5, limit: 0.6 }],
  };
}

const v = new THREE.Vector3();
class Spammer extends Puppet {
  /** Рост окон: ушедшее в бросок вырастает заново. */
  private readonly grow = new Float32Array(WINDOWS).fill(1);
  private spin = 0; private fast = 0; private held = -1; private thrown = 0; private wide = 1; private readonly click = new Spring(0, 320, 12); private readonly wins: THREE.Object3D[]; private readonly cursor: THREE.Object3D; private readonly press: THREE.Object3D; private readonly pressZ: number;
  constructor(scene: LevelScene) {
    super('spammer', plan, scene);
    this.wins = Array.from({ length: WINDOWS }, (_, i) => this.bone(`win${i}`)); this.cursor = this.bone('cursor'); this.press = this.bone('press'); this.pressZ = this.press.position.z;
  }
  protected perform(dt: number, f: MobFrame): void {
    const { pose: p, t, actT: T, going, seed } = this, wave = Math.sin(t * 3.4 + seed), show = (1 - going) * seg(0.1, 0.5, Math.sin(t * 1.1 + seed));
    // Зазывала: пружинит, пританцовывает, то и дело показывает на кнопку.
    p.j(J.hips, 0.02, wave * 0.06, wave * 0.04).j(J.spine, 0.04, 0, -wave * 0.05).j(J.chest, 0.05, 0, -wave * 0.03).j(J.head, 0, 0, wave * 0.09).hips(wave * 0.02, -0.025 - Math.abs(wave) * 0.02, 0);
    p.arm(1, 0.55, 0.65 + wave * 0.08, 1.7, -0.35).j(J.handR, -0.6, 0, 0.3).arm(0, 0.3 + show * 0.1, 0.55 - show * 0.35, 1.3 + show * 0.4, show * 0.85).j(J.handL, show * 0.4);
    this.swing(0.5);
    this.mood(f.hp < 0.35 ? 'shock' : show > 0.5 ? 'smug' : 'idle');
    let fast = 0.55 + going * 0.5; this.wide = damp(this.wide, 1, 6, dt);
    if (this.act === ACT.WINDUP) {
      const w = ease.out(clamp01(T / 0.3));
      this.snap = 17; this.mood('smug'); p.arm(1, 2.35, 0.75, 1.1, -0.3).j(J.handR, 0.6).arm(0, 1.35, 0.1, 0.2, 0.15).m(J.spine, 0.16 * w, -0.35 * w).m(J.chest, 0.1 * w, -0.3 * w).m(J.head, 0, 0.45 * w).foot(0, 0, 0.12 * w, -0.1, 0.4); fast = 1.6;
    } else if (this.act === ACT.ATTACK) {
      // Мечет окна с двух рук по очереди, как карты.
      const n = this.rage > 0.5 ? 4 : 3, since = beat(T, 0, THROW, n), k = Math.min(n - 1, Math.floor(T / THROW)), s = k % 2 ? 0 : 1, y = s ? 1 : -1, hit = since < 0.11;
      if (k !== this.thrown) { this.thrown = k; this.toss(); }
      this.snap = hit ? 46 : 24; this.mood('angry'); fast = 2.4;
      if (hit) p.arm(s, 1.5, -0.12, 0.05, 0.1).arm(s ? 0 : 1, 2.0, 0.8, 1.3).m(J.spine, -0.22, 0.34 * y).m(J.chest, -0.1, 0.34 * y).m(J.head, 0.16, -0.5 * y).hips(0, -0.04, -0.1);
      else p.arm(s, 0.9, 0.3, 0.5).arm(s ? 0 : 1, 2.3, 0.75, 1.3).m(J.spine, -0.02, 0.05 * y).m(J.head, 0.1).hips(0, -0.02, -0.03);
      p.foot(0, 0, 0, -0.16);
    } else if (this.act === ACT.SPECIAL) {
      // Рекламная пауза: жмёт собственную кнопку, окна несутся каруселью.
      const beat = Math.sin(t * 12); fast = 4.5; this.wide = damp(this.wide, 1.5, 8, dt); this.mood('angry');
      p.arm(1, 2.7 + beat * 0.2, 0.5, 0.35).arm(0, 0.42 + beat * 0.12, 0.15, 1.75, 0.85).m(J.head, 0.15); if (T % 0.52 < dt) this.click.kick(5);
    }
    this.fast = damp(this.fast, fast * (1 - this.stun), 5, dt); this.spin += this.fast * dt;
    for (let i = 0; i < WINDOWS; i++) if (i !== this.held) this.grow[i] = Math.min(1, this.grow[i] + dt * 1.6);
  }
  protected override onAct(act: number, was: number): void {
    if (act === ACT.WINDUP) {
      // Берёт из хоровода то окно, что ближе к правой руке.
      let best = -9; for (let i = 0; i < WINDOWS; i++) { const a = this.angle(i), k = Math.cos(a) - Math.sin(a) * 0.4 + this.grow[i]; if (k > best) { best = k; this.held = i; } }
      this.talk(0.4);
    } else { if (act === ACT.ATTACK) { this.thrown = 0; this.talk(0.8); this.toss(); } if (was === ACT.WINDUP) this.held = -1; }
  }
  /** Окно ушло в полёт: сервер ведёт его сам, а в хороводе вырастет новое. */
  private toss(): void {
    let i = this.held; if (i < 0) for (let k = 0; k < WINDOWS; k++) if (this.grow[k] > 0.4 && (i < 0 || Math.sin(this.angle(k)) < Math.sin(this.angle(i)))) i = k;
    if (i >= 0) this.grow[i] = -0.6;
    this.held = -1; this.click.kick(4);
  }
  protected override onPlay(what: string): void { if (what === 'spam') this.click.kick(6); }
  private angle(i: number): number { return this.spin + (i / WINDOWS) * Math.PI * 2; }

  protected override afterPose(dt: number): void {
    const { t } = this, c = this.click.update(0, dt), alive = this.dead < 0, T = this.dead;
    this.press.position.z = this.pressZ + clamp01(c * 3) * 0.022;
    const hand = this.bone('handR'); if (this.held >= 0) hand.updateWorldMatrix(true, false);
    const up = this.born < 0.9 ? seg(0.3, 0.9, this.born) : 1;
    for (let i = 0; i < WINDOWS; i++) {
      if (this.bits.busy(i)) continue;
      const o = this.wins[i], g = this.grow[i] <= 0 ? 0.0001 : ease.back(clamp01(this.grow[i])) * up, a = this.angle(i), r = 0.78 * this.wide * (0.4 + 0.6 * up);
      if (!alive) { this.cover(o, i, T); continue; }
      const x = Math.cos(a) * r, z = Math.sin(a) * r, y = 1.08 + Math.sin(i * 2.4 + t * 0.9) * 0.26 - this.stun * 0.35 + Math.min(0, z) * 0.5;
      if (i === this.held) { this.root.worldToLocal(hand.localToWorld(v.set(0, -0.2, 0))); const k = 1 - Math.exp(-16 * dt); o.position.lerp(v, k); o.quaternion.slerp(q.setFromEuler(e.set(0.5, 0, 0.2)), k); o.scale.setScalar(1.1); continue; }
      o.position.set(x, y, z); o.quaternion.setFromEuler(e.set(-0.1 + this.stun * 0.5 * Math.sin(i * 3), Math.atan2(-x, -z), Math.sin(t * 1.7 + i * 1.9) * 0.1 + this.stun * Math.cos(i * 5) * 0.6)); o.scale.setScalar(Math.max(0.0001, g));
    }
    // Курсор караулит макушку; когда всё кончено — жмёт на крестик.
    const cur = this.cursor, aim = alive ? 0 : seg(0.55, 0.85, T), hit = alive ? 0 : bump(T, 0.95, 0.09), hide = alive ? up : 1 - seg(1.3, 1.45, T);
    cur.position.set(0.34 + Math.sin(t * 1.3) * 0.05 - aim * 0.12, 2.06 + Math.sin(t * 2.1) * 0.04 - aim * 0.42, -0.05 - aim * 0.34); cur.rotation.set(0, Math.sin(t * 0.8) * 0.35 * (1 - aim), 0.12 * Math.sin(t * 1.9)); cur.scale.setScalar(Math.max(0.0001, hide * (1 - hit * 0.3)));
  }
  /** Окна лепятся на самого спамера: закрыть их уже нельзя. */
  private cover(o: THREE.Object3D, i: number, T: number): void {
    const at = 0.12 + i * 0.13, k = ease.back(seg(at, at + 0.16, T)), a = COVER[i], flat01 = T > 1 ? 1 - seg(1.0, 1.14, T) : 1;
    v.set(a[0], a[1] * (0.05 + 0.95 * flat01) + (1 - flat01) * 0.9, a[2]); o.position.lerp(v, Math.max(0.12, k)); o.quaternion.slerp(q.setFromEuler(e.set(0, a[3], a[4])), Math.max(0.12, k)); o.scale.set(1.25, Math.max(0.02, 1.25 * flat01), 1.25);
  }
  protected override spawnPose(T: number): void {
    // Открывается, как окно: полоска, потом во весь рост.
    const x = ease.out(clamp01(T / 0.22)), y = ease.back(seg(0.2, 0.55, T)); this.rig.position.set(0, 0.85 * (1 - y), 0); this.rig.rotation.set(0, 0, 0); this.rig.scale.set(Math.max(0.02, x), Math.max(0.02, y), Math.max(0.05, y));
    this.pose.arms(1.2, 1, 0.3);
  }
  protected onDie(): number { this.mood('dead'); this.held = -1; this.grow.fill(1); return 2.6; }
  protected dying(dt: number, T: number): void {
    const p = this.pose, { rig, t } = this, w = Math.sin(t * 30) * 0.25 * (T < 1 ? 1 : 0);
    this.snap = 18; this.mood('dead');
    p.arms(1.5 + w, 0.7 - w * 0.5, 1.5).j(J.head, 0.1, w * 0.8).j(J.spine, 0.1).foot(0, 0, Math.max(0, w) * 0.3, 0).foot(1, 0, Math.max(0, -w) * 0.3, 0);
    // Щелчок по крестику — и схлопывается, как старый телевизор: в полоску, потом в точку.
    const line = seg(1.0, 1.14, T), dot = seg(1.2, 1.36, T);
    rig.scale.set((1 + line * 0.75) * (1 - dot) + 0.001, 1 - line * 0.985, 1 - line * 0.7); rig.position.y = line * 0.9;
    this.u.uFlash.value = line * (1 - seg(1.36, 1.5, T)); this.mouthU.uGhost.value = line * 2.6;
    if (T >= 1.36) rig.scale.setScalar(0.0001);
    if (T >= 1.2 && T < 1.2 + dt * 1.5) {
      this.root.getWorldPosition(v); const y0 = v.y, x0 = v.x, z0 = v.z;
      for (let i = 0; i < WINDOWS; i++) { const a = i * 1.257; this.bits.launch(i, { x: x0 + Math.cos(a) * 0.2, y: y0 + 0.95, z: z0 + Math.sin(a) * 0.2, vx: Math.cos(a) * 2.6, vy: 3 + (i % 3) * 0.8, vz: Math.sin(a) * 2.6, life: 1.3, spin: 5 + i, flutter: 0.35 }); }
    }
  }
}
const COVER: readonly (readonly [number, number, number, number, number])[] = [[-0.08, 1.12, -0.26, 0, 0.12], [0.1, 0.78, -0.27, 0, -0.16], [0.02, 1.5, -0.27, 0, 0.05], [0.0, 1.2, 0.25, Math.PI, 0.1], [-0.05, 0.48, -0.25, 0, 0.22]];

const q = new THREE.Quaternion(), e = new THREE.Euler();
export const spammer: BuildMob = (scene) => new Spammer(scene);
