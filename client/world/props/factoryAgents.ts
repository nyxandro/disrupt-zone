/** Обитатели завода: агенты за работой, спящие в капсулах, курьер, дрон и голограмма начальника. */
import * as THREE from 'three';
import { dynamic, glass, type Builder } from './build';
import { displayArt, flow, mask, tag, tagArt, type FaceName } from './factoryArt';
import { holoMat, smoke } from './factoryFx';
import { C, bar, raw, rig, rod, rodForm, type Bone } from './factoryKit';
import { haloMat } from './factoryPosters';
import * as F from './forms';
import { tickShared } from './paint';
import type { PropSpec } from './spec';

const X90 = [0, 0, Math.PI / 2] as const;

// ───────────── Тело агента: общие части в своих координатах ─────────────

/** Корпус у всех сизый и матовый, поверх рабочий жилет: белые роботы в игре — живые игроки, мебель с ними путать нельзя. */
const BODY = '#949db9', LIMB = '#78819f';
function legs(b: Builder, dark = false, lite = false) {
  const skin = dark ? '#6a5a68' : LIMB;
  if (lite) { for (const s of [-1, 1]) { b.box(0.15, 0.1, 0.25, C.frame, s * 0.105, 0.05, 0.03, { c: 0.03 }); rod(b, 0.06, 0.056, 0.52, skin, s * 0.1, 0.36, 0, { seg: 7 }); raw(b, 0.12, 0.1, 0.13, C.frame, s * 0.1, 0.37, 0.004); } b.box(0.3, 0.13, 0.2, C.frame, 0, 0.66, 0, { c: 0.035 }); return; }
  for (const s of [-1, 1]) { b.box(0.15, 0.1, 0.25, C.frame, s * 0.105, 0.05, 0.03, { c: 0.03 }); rod(b, 0.05, 0.058, 0.24, skin, s * 0.1, 0.22, 0, { seg: 8 }); b.puff(0.13, 0.12, 0.14, C.frame, s * 0.1, 0.37, 0.008, { p: 2.6, seg: 2 }); rod(b, 0.062, 0.05, 0.22, skin, s * 0.1, 0.52, 0, { seg: 8 }); }
  b.box(0.3, 0.13, 0.2, C.frame, 0, 0.66, 0, { c: 0.035 });
}
function torso(b: Builder, vest: string | null, dark = false) {
  rod(b, 0.075, 0.09, 0.08, C.ink, 0, 0.03, 0, { seg: 9 }); b.box(0.38, 0.38, 0.25, dark ? '#7d6c78' : BODY, 0, 0.25, 0, { c: 0.07 });
  if (vest) { b.box(0.405, 0.27, 0.272, vest, 0, 0.225, 0, { c: 0.05 }); raw(b, 0.411, 0.035, 0.17, C.yellow, 0, 0.18, 0); raw(b, 0.29, 0.035, 0.279, C.yellow, 0, 0.18, 0); for (const s of [-1, 1]) raw(b, 0.04, 0.25, 0.28, C.yellow, s * 0.11, 0.245, 0); }
  bar(b, 0.07, 0.045, 0.01, dark ? C.alarm : C.aqua, 1.8, 0, 0.3, vest ? 0.142 : 0.13); rod(b, 0.05, 0.05, 0.07, C.ink, 0, 0.46, 0, { seg: 8 });
}
function head(b: Builder, name: FaceName, ear: string, dark = false, lite = false) {
  b.box(0.44, 0.34, 0.33, dark ? '#8a7480' : BODY, 0, 0.19, 0, { c: 0.085 }); if (lite) raw(b, 0.385, 0.28, 0.02, C.ink, 0, 0.19, 0.16); else b.plate(0.385, 0.02, 0.28, 0.06, C.ink, 0, 0.19, 0.16, { r: [Math.PI / 2, 0, 0], seg: 2, c: 0.004 }); mask(b, name, 0.345, 0, 0.19, 0.1715);
  for (const s of [-1, 1]) (lite ? rod(b, 0.085, 0.085, 0.05, ear, s * 0.235, 0.19, 0, { r: X90, seg: 9 }) : b.cyl(0.085, 0.085, 0.05, ear, s * 0.235, 0.19, 0, { r: X90, seg: 10, c: 0.015 })); raw(b, 0.2, 0.16, 0.02, C.frame, 0, 0.19, -0.168);
  rod(b, 0.011, 0.011, 0.08, C.frame, 0.1, 0.385, 0, { seg: 5 }); b.lamp(F.puff(0.055, 0.055, 0.055, 2, 2), dark ? C.alarm : C.amber, 1.7, 0.1, 0.44, 0);
}
const ARM = 0.27;
function upperArm(b: Builder, dark = false) { b.puff(0.135, 0.135, 0.15, C.frame, 0, 0, 0, { p: 2.4, seg: 2 }); rod(b, 0.043, 0.047, 0.22, dark ? '#6a5a68' : LIMB, 0, -0.14, 0, { seg: 8 }); }
function foreArm(b: Builder, cuff: string, lite = false) {
  if (lite) { rod(b, 0.058, 0.045, 0.21, cuff, 0, -0.09, 0, { seg: 7 }); raw(b, 0.085, 0.09, 0.09, C.ink, 0, -0.225, 0); return; }
  b.puff(0.1, 0.1, 0.1, C.frame, 0, 0, 0, { p: 2.4, seg: 2 }); b.cyl(0.058, 0.045, 0.17, cuff, 0, -0.11, 0, { seg: 8, c: 0.008 }); b.box(0.085, 0.09, 0.09, C.ink, 0, -0.225, 0, { c: 0.025 }); raw(b, 0.03, 0.05, 0.03, C.ink, 0, -0.215, 0.055); }

// ───────────── Агент-рабочий ─────────────
const enum B { root, torso, head, armL, foreL, armR, foreR }
const FACE: readonly FaceName[] = ['busy', 'chill', 'sleep', 'bored', 'courier', 'strike', 'happy'];
const VEST: readonly string[] = [C.orange, C.petrol, C.violet, C.orange, C.teal, C.red, C.orange];
/** Отступ назад у тех, кто держит что-то перед собой: руки и вещи остаются внутри габарита. */
const SET_BACK: readonly number[] = [-0.13, -0.05, -0.1, -0.104, -0.107, -0.11, -0.1];

function gear(v: number, bone: B, b: Builder) {
  if (bone === B.root && v === 0) {
    // Стойка с клавиатурой и маленьким экраном: лицо видно поверх.
    b.cyl(0.13, 0.15, 0.03, C.ink, 0, 0.015, 0.33, { seg: 10 }); rod(b, 0.025, 0.025, 0.86, C.steel, 0, 0.45, 0.35, { seg: 7 }); b.box(0.44, 0.03, 0.18, C.frame, 0, 0.89, 0.33, { c: 0.01 }); for (let r = 0; r < 3; r++) bar(b, 0.38, 0.008, 0.032, [C.aqua, C.ice, C.aqua][r]!, 0.9, 0, 0.908, 0.27 + r * 0.045);
    b.box(0.3, 0.2, 0.025, C.ink, 0, 1.03, 0.425, { r: [0.12, 0, 0], c: 0.01 }); mask(b, 'code', 0.27, 0, 1.03, 0.408, [-0.12, Math.PI, 0]); tag(b, 'bugs', 0.12, 0.05, 1.03, 0.4405, [0.12, 0, 0.1]);
  }
  if (v === 1 && bone === B.foreR) {
    // Трансформатор вместо сигареты: рёбра, катушки, шланг.
    b.in(0, -0.24, 0.07, [0, 0, 0], () => { b.box(0.13, 0.17, 0.11, C.steel, 0, 0, 0, { c: 0.02 }); for (const y of [-0.05, 0, 0.05]) raw(b, 0.15, 0.018, 0.125, C.frame, 0, y, 0); mask(b, 'hot', 0.1, 0, 0.0, 0.066); for (const s of [-1, 1]) b.cyl(0.02, 0.026, 0.05, C.orange, s * 0.035, -0.105, 0, { seg: 7, c: 0.004 }); });
  }
  if (v === 3 && bone === B.foreL) { b.in(0, -0.25, 0.048, [-0.5, 0, 0], () => { b.box(0.2, 0.25, 0.022, C.ink, 0, 0, 0, { c: 0.01 }); mask(b, 'tablet', 0.17, 0, 0, 0.0125); }); }
  if (v === 4 && bone === B.torso) { b.box(0.38, 0.24, 0.2, C.card, 0, 0.19, 0.27, { c: 0.012 }); mask(b, 'soul', 0.32, 0, 0.19, 0.3715); raw(b, 0.07, 0.006, 0.205, '#f0c98f', 0, 0.312, 0.27); }
  if (v === 5 && bone === B.torso) { b.box(0.52, 0.335, 0.02, C.wood, 0, 0.315, 0.24, { c: 0.006 }); mask(b, 'strikeSign', 0.5, 0, 0.315, 0.2515); rod(b, 0.018, 0.018, 0.72, C.wood, 0, 0.05, 0.222, { seg: 6 }); }
  if (v === 6 && bone === B.foreR) { b.in(0, -0.23, 0.02, [1.0, 0, 0], () => { rod(b, 0.016, 0.016, 1.02, C.wood, 0, -0.1, 0, { seg: 6 }); b.box(0.28, 0.05, 0.07, C.red, 0, -0.53, 0, { c: 0.012 }); b.box(0.3, 0.1, 0.06, C.yellow, 0, -0.59, 0, { c: 0.01 }); }); }
}
function agentBones(v: number): Bone[] {
  const z = SET_BACK[v]!, vest = VEST[v]!, cuff = v === 2 ? C.frame : C.steel, with_ = (n: B, make: (b: Builder) => void) => (b: Builder) => { make(b); gear(v, n, b); };
  return [
    { at: [0, 0, z], make: with_(B.root, (b) => legs(b)) },
    { at: [0, 0.7, z], up: B.root, make: with_(B.torso, (b) => torso(b, vest)) },
    { at: [0, 1.21, z], up: B.torso, make: (b) => head(b, FACE[v]!, vest) },
    { at: [-0.245, 1.06, z], up: B.torso, make: (b) => upperArm(b) }, { at: [-0.245, 1.06 - ARM, z], up: B.armL, make: with_(B.foreL, (b) => foreArm(b, cuff)) },
    { at: [0.245, 1.06, z], up: B.torso, make: (b) => upperArm(b) }, { at: [0.245, 1.06 - ARM, z], up: B.armR, make: with_(B.foreR, (b) => foreArm(b, cuff)) },
  ];
}
/** Поза каждого занятия: наклоны корпуса и головы, плечи, локти [x, z]. Поверх — своё движение. */
const POSE: readonly { torso: number; head: number; L: readonly [number, number, number]; R: readonly [number, number, number] }[] = [
  { torso: 0.08, head: 0.2, L: [-0.45, 0.12, -1.05], R: [-0.45, -0.12, -1.05] }, { torso: -0.06, head: -0.1, L: [0.1, -0.13, -1.0], R: [-0.95, -0.42, -1.55] },
  { torso: 0.1, head: 0.42, L: [-0.12, -0.05, -0.1], R: [-0.12, 0.05, -0.1] }, { torso: 0, head: 0.12, L: [-0.34, 0.24, -1.3], R: [-0.34, -0.14, -1.25] },
  { torso: -0.06, head: 0.05, L: [-0.42, 0.13, -0.95], R: [-0.42, -0.13, -0.95] }, { torso: 0, head: 0, L: [-0.35, 0.3, -1.2], R: [-0.35, -0.3, -1.2] },
  { torso: 0.12, head: 0.15, L: [-0.5, 0.42, -0.75], R: [-0.42, -0.1, -0.55] },
];
const agentWorker: PropSpec = { variants: 7, make() { /* всё тело живое: см. live */ }, live(group, v, seed) {
  const bones = rig(group, `agent${v}`, 1.75, () => agentBones(v), 0.72), at = (n: B) => bones[n]!.rotation, p = POSE[v]!, puffs = v === 1 ? smoke(0.62) : null;
  at(B.armL).z = p.L[1]; at(B.armR).z = p.R[1];
  if (puffs) { puffs.position.set(0.05, 1.34, 0.17); group.add(puffs); }
  return (dt, t) => {
    tickShared(dt, t); const a = t + seed * 1.9, breath = Math.sin(a * 1.6);
    let tx = p.torso + breath * 0.012, ty = 0, tz = 0, hx = p.head, hy = 0, hz = 0, lx = p.L[0], le = p.L[2], rx = p.R[0], re = p.R[2];
    if (v === 0) { le += Math.max(0, Math.sin(a * 17)) * 0.16; re += Math.max(0, Math.sin(a * 14 + 2)) * 0.18; hy = Math.sin(a * 0.9) * 0.12; hx += Math.sin(a * 8) * 0.012; tz = Math.sin(a * 0.9) * 0.015; }
    else if (v === 1) { const drag = Math.max(0, Math.sin(a * 0.9)); re -= drag * 0.34; rx -= drag * 0.1; hx -= 0.18 * (1 - drag); hy = 0.12 + Math.sin(a * 0.45) * 0.3 * (1 - drag); tz = Math.sin(a * 0.45) * 0.03; }
    else if (v === 2) { const nod = (a * 0.23) % 1; hx += nod < 0.9 ? nod * 0.22 : (1 - nod) * 1.98; hz = Math.sin(a * 0.5) * 0.1; tx += Math.sin(a * 0.9) * 0.035; tz = Math.sin(a * 0.5) * 0.03; lx += Math.sin(a * 0.9) * 0.06; rx += Math.sin(a * 0.9 + 1) * 0.06; }
    else if (v === 3) { const swipe = Math.max(0, Math.sin(a * 2.4)); rx -= swipe * 0.14; ty = Math.sin(a * 0.4) * 0.05; hx += Math.sin(a * 0.6) > 0.75 ? -0.3 : 0.1; hy = -0.18 + swipe * 0.05; }
    else if (v === 4) { ty = Math.sin(a * 0.8) * 0.1; hy = Math.sin(a * 0.8 - 0.7) * 0.4; tz = Math.sin(a * 1.6) * 0.02; }
    else if (v === 5) { const shake = Math.sin(a * 6.5) * Math.max(0, Math.sin(a * 0.8)); ty = shake * 0.08; tz = shake * 0.03; hx = -0.12 * Math.max(0, Math.sin(a * 0.8)); hy = shake * 0.12; }
    else { const push = Math.sin(a * 2.2); rx += push * 0.16; lx += push * 0.12; ty = push * 0.12; hy = -push * 0.1; }
    at(B.torso).set(tx, ty, tz); at(B.head).set(hx - tx, hy, hz); at(B.armL).x = lx; at(B.foreL).x = le; at(B.armR).x = rx; at(B.foreR).x = re;
  };
} };

// ───────────── Зарядная капсула ─────────────
const podGlass = glass('#8fe9ff', 0.16, 0.08);
const arc = (r: number, h: number, from: number, len: number, seg: number) => F.form(`pod${r},${h},${from.toFixed(2)},${len.toFixed(2)}`, () => new THREE.CylinderGeometry(r, r, h, seg, 1, true, from, len));
/** Изнанка капсулы: светящаяся стенка, по которой ползёт волна зарядки, — на её фоне виден силуэт жильца. */
const lining = () => F.form('podLining', () => { const g = new THREE.CylinderGeometry(0.468, 0.468, 1.78, 12, 1, true, Math.PI / 2 - 0.1, Math.PI + 0.2), I = g.index!; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, a); } return g; });
const chargePod: PropSpec = { variants: 3, base: 0.66, shared: true, make(b, v) {
  const c = [C.aqua, C.amber, C.aqua][v]!, paint = [C.white, C.steel, C.white][v]!, name = (['pod0', 'pod1', 'pod2'] as const)[v]!, dead = v === 1;
  b.cyl(0.48, 0.5, 0.2, C.deep, 0, 0.1, 0, { seg: 16, c: 0.03 }); b.lamp(rodForm(0.4, 0.4, 0.012, 14), c, 1.1, 0, 0.206, 0); b.cyl(0.36, 0.48, 0.12, paint, 0, 2.29, 0, { seg: 16, c: 0.03 }); rod(b, 0.49, 0.49, 0.24, paint, 0, 2.12, 0, { seg: 16 }); b.lamp(rodForm(0.4, 0.4, 0.012, 14), c, 1.6, 0, 1.996, 0);
  // Спинка-скорлупа, рёбра-лампы, прозрачная дверь.
  b.add(arc(0.475, 1.82, Math.PI / 2 - 0.2, Math.PI + 0.4, 12), C.frame, 0, 1.1, 0, { f: 'leaf' }); b.art(lining(), dead ? flow('podDead', '#5a1d08', '#c2480f', 0.12) : flow('pod', '#0a5570', '#22b9d8', 0.22), 0, 1.1, 0); for (const s of [-1, 1]) { b.box(0.07, 1.84, 0.1, paint, s * 0.475, 1.1, 0.06, { c: 0.02 }); bar(b, 0.025, 1.7, 0.025, c, 1.8, s * 0.425, 1.1, 0.05); }
  b.raw(arc(0.47, 1.8, -Math.PI / 2 + 0.22, Math.PI - 0.44, 12), podGlass, 0, 1.1, 0);
  b.box(0.66, 0.2, 0.05, C.ink, 0, 2.13, 0.468, { c: 0.02 }); b.pic(0.6, 0.143, displayArt(name), 0, 2.13, 0.4945); b.pic(0.6, 0.06, tagArt('hazard'), 0, 0.1, 0.492); b.tube([[0.3, 2.3, -0.1], [0.42, 2.28, -0.3], [0.44, 1.7, -0.36], [0.42, 0.3, -0.36]], 0.03, C.ink, { seg: 8, rad: 5 });
  if (v === 2) { b.tube([[-0.1, 1.95, 0], [-0.12, 1.5, 0.05], [0.03, 1.25, 0.08]], 0.018, C.orange, { seg: 7, rad: 5 }); b.box(0.06, 0.09, 0.05, C.ink, 0.04, 1.21, 0.085, { c: 0.01 }); b.tube([[0.12, 1.95, -0.05], [0.16, 1.7, 0], [0.1, 1.5, 0]], 0.018, C.teal, { seg: 6, rad: 5 }); tag(b, 'podNote', 0.36, -0.02, 1.0, 0.33, [0, 0, 0.12]); for (const s of [-1, 1]) b.box(0.15, 0.1, 0.25, C.frame, s * 0.12, 0.26, 0.08 + s * 0.04, { c: 0.03, r: [0, s * 0.3, 0] }); return; }
  b.in(0, 0.2, -0.06, [0, 0, 0], () => {
    legs(b, dead, true); b.in(0, 0.7, 0, [0.05, 0, 0], () => {
      torso(b, dead ? null : C.violet, dead); b.in(0, 0.49, 0, [dead ? 0.42 : 0.26, dead ? 0.2 : 0, dead ? 0.26 : 0.12], () => head(b, dead ? 'dead' : 'sleep', dead ? C.frame : C.violet, dead, true), 0.94);
      for (const s of [-1, 1]) b.in(s * 0.235, 0.36, 0, [dead ? 0.1 : -0.4, 0, s * 0.03], () => { upperArm(b, dead); b.in(0, -ARM, 0, [dead ? -0.1 : -1.35, -s * (dead ? 0 : 0.7), 0], () => foreArm(b, C.steel, true)); });
    });
  });
} };

// ───────────── Курьер ─────────────
const deliveryBot: PropSpec = { variants: 2, base: 0.7, make(b) {
  for (const s of [-1, 1]) for (const z of [-0.33, 0, 0.33]) { b.cyl(0.125, 0.125, 0.1, C.ink, s * 0.345, 0.125, z, { r: X90, seg: 12, c: 0.025 }); b.cyl(0.06, 0.06, 0.11, C.steel, s * 0.345, 0.125, z, { r: X90, seg: 8, c: 0.01 }); }
  raw(b, 0.56, 0.06, 0.8, C.deep, 0, 0.17, 0);
}, live(group, v, seed) {
  const [body, mast] = rig(group, `courier${v}`, 0.75, () => [
    { at: [0, 0.2, 0], make(b) {
      const paint = [C.white, C.yellow][v]!; b.box(0.62, 0.27, 0.92, paint, 0, 0.145, 0, { c: 0.07 }); b.box(0.58, 0.08, 0.84, C.orange, 0, 0.3, -0.02, { c: 0.035 }); raw(b, 0.16, 0.03, 0.04, C.ink, 0, 0.345, 0.25);
      b.box(0.42, 0.2, 0.03, C.ink, 0, 0.17, 0.455, { c: 0.012 }); b.pic(0.38, 0.16, displayArt('lift'), 0, 0.17, 0.4715); for (const s of [-1, 1]) { tag(b, 'courier', 0.56, s * 0.3115, 0.16, -0.04, [0, s * Math.PI / 2, 0]); bar(b, 0.08, 0.04, 0.012, C.alarm, 1.8, s * 0.2, 0.17, -0.462); } b.box(0.2, 0.05, 0.02, C.ink, 0, 0.06, 0.458, { c: 0.006 }); } },
    { at: [-0.22, 0.52, -0.33], up: 0, make(b) { rod(b, 0.009, 0.009, 0.2, C.steel, 0, 0.1, 0, { seg: 5 }); b.box(0.012, 0.08, 0.13, C.orange, 0, 0.16, -0.065, { c: 0 }); } },
  ], 0.75) as [THREE.Bone, THREE.Bone];
  return (dt, t) => {
    tickShared(dt, t); const a = t + seed, go = Math.sin(a * 0.7) > 0.2 ? 1 : 0.15;
    body.position.y = 0.2 + Math.abs(Math.sin(a * 11)) * 0.008 * go; body.rotation.x = Math.sin(a * 5.5) * 0.012 * go; body.rotation.z = Math.sin(a * 7.3) * 0.012 * go; mast.rotation.z = Math.sin(a * 9) * 0.12 * go; mast.rotation.x = -Math.sin(a * 5.5) * 0.1 * go;
  };
} };

// ───────────── Дрон ─────────────
const blur = glass('#cfefff', 0.2, 0.3);
const drone: PropSpec = { variants: 2, base: 0.8, make() { /* весь дрон в воздухе и шевелится */ }, live(group, v, seed) {
  const arms = [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const;
  const bones = rig(group, `drone${v}`, 0.35, () => [
    { at: [0, 0.17, 0], make(b) {
      const paint = [C.white, C.yellow][v]!; b.puff(0.36, 0.15, 0.4, paint, 0, 0, 0, { p: 3, seg: 3 }); b.box(0.2, 0.03, 0.22, C.orange, 0, 0.07, -0.02, { c: 0.01 }); b.puff(0.15, 0.13, 0.06, C.ink, 0, -0.005, 0.185, { p: 2.4, seg: 2, f: 'gloss' }); b.lamp(F.puff(0.075, 0.075, 0.03, 2, 2), v ? C.alarm : C.aqua, 2.2, 0, -0.005, 0.21);
      for (const [x, z] of arms) { b.box(0.06, 0.03, 0.34, C.frame, x * 0.17, 0.02, z * 0.17, { r: [0, (x * z * Math.PI) / 4, 0], c: 0.01 }); b.cyl(0.03, 0.036, 0.07, C.ink, x * 0.27, 0.035, z * 0.27, { seg: 8, c: 0.006 }); b.raw(rodForm(0.145, 0.145, 0.004, 14), blur, x * 0.27, 0.085, z * 0.27); bar(b, 0.03, 0.02, 0.03, z > 0 ? C.lime : C.alarm, 2, x * 0.27, -0.008, z * 0.27); }
      for (const s of [-1, 1]) { b.box(0.02, 0.02, 0.26, C.frame, s * 0.13, -0.135, 0, { c: 0 }); b.box(0.02, 0.07, 0.02, C.frame, s * 0.12, -0.1, 0.08, { c: 0 }); b.box(0.02, 0.07, 0.02, C.frame, s * 0.12, -0.1, -0.08, { c: 0 }); } b.box(0.12, 0.06, 0.12, [C.card, C.red][v]!, 0, -0.1, 0, { c: 0.01 }); } },
    ...arms.map(([x, z]): Bone => ({ at: [x * 0.27, 0.25, z * 0.27], up: 0, make(b) { b.box(0.28, 0.008, 0.026, C.ink, 0, 0, 0, { c: 0 }); } })),
  ], 0.85), body = bones[0]!;
  return (dt, t) => {
    tickShared(dt, t); const a = t + seed * 2.1; body.position.y = 0.17 + Math.sin(a * 1.9) * 0.018; body.rotation.set(Math.sin(a * 1.3) * 0.045, Math.sin(a * 0.5) * 0.06, Math.cos(a * 1.7) * 0.045);
    for (let i = 1; i < 5; i++) bones[i]!.rotation.y = a * (i % 2 ? 31 : -31) + i;
  };
} };

// ───────────── Голограмма начальника ─────────────
let boss: THREE.BufferGeometry | undefined, ring: THREE.BufferGeometry | undefined;
function bossGeometry(): THREE.BufferGeometry {
  if (boss) return boss;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], m = new THREE.Matrix4(), n = new THREE.Matrix3(), v = new THREE.Vector3();
  const put = (g: THREE.BufferGeometry, x: number, y: number, z: number, hot = 0, r: readonly [number, number, number] = [0, 0, 0]) => {
    m.makeRotationFromEuler(new THREE.Euler(...r)).setPosition(x, y, z); n.getNormalMatrix(m); const o = pos.length / 3, P = g.getAttribute('position'), N = g.getAttribute('normal');
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(n); nor.push(v.x, v.y, v.z); uv.push(hot, 0); }
    for (const i of g.index!.array) idx.push(o + i);
  };
  // Порядок важен: глубину пишет тот, кто раньше, поэтому сперва всё ближнее к зрителю — иначе свечение сложится в белое пятно.
  put(F.cyl(0.03, 0.034, 0.2, 7, 0.01), 0.4, 1.18, 0.42, 1, [1.25, 0, 0]); put(F.puff(0.17, 0.17, 0.18, 3, 2), 0.42, 1.12, 0.3); put(F.cyl(0.075, 0.09, 0.34, 9, 0.01), 0.44, 0.98, 0.12, 0, [-1.0, 0, 0.2]); put(F.cyl(0.075, 0.09, 0.36, 9, 0.01), -0.47, 0.92, 0.04, 0, [-0.2, 0, -0.24]);
  put(F.puff(0.12, 0.12, 0.05, 2, 2), 0, 1.92, 0.29, 1); put(F.box(0.56, 0.03, 0.22, 0.01), 0, 1.83, 0.33, 0, [0.25, 0, 0]);
  for (const s of [-1, 1]) { put(F.box(0.24, 0.06, 0.05, 0.01), s * 0.16, 1.7, 0.27, 0, [0, 0, s * 0.42]); put(F.box(0.17, 0.1, 0.03, 0.01), s * 0.15, 1.6, 0.262, 1, [0, 0, s * 0.22]); put(F.cyl(0.11, 0.11, 0.07, 10, 0.01), s * 0.36, 1.58, 0.02, 0, [0, 0, Math.PI / 2]); }
  put(F.box(0.3, 0.05, 0.03, 0.01), 0, 1.42, 0.262, 1); put(F.box(0.12, 0.08, 0.04, 0.01), 0, 1.17, 0.2, 1); put(F.box(0.1, 0.3, 0.03, 0.01), 0, 0.98, 0.215, 1, [0.05, 0, 0]);
  put(F.box(0.84, 0.09, 0.62, 0.04), 0, 1.985, 0.0); put(F.box(0.72, 0.13, 0.52, 0.05), 0, 1.89, 0.02); put(F.box(0.66, 0.5, 0.46, 0.1), 0, 1.58, 0.02); put(F.cyl(0.1, 0.12, 0.12, 10, 0), 0, 1.27, 0); put(F.puff(0.84, 0.5, 0.4, 3.4, 4), 0, 1.0, 0); put(F.puff(0.5, 0.3, 0.3, 3, 3), 0, 0.76, 0);
  boss = new THREE.BufferGeometry(); boss.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); boss.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); boss.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); boss.setIndex(idx); boss.computeBoundingSphere();
  return boss;
}
const bossHologram: PropSpec = { variants: 2, base: 0.7, make(b) {
  b.cyl(0.6, 0.68, 0.12, C.deep, 0, 0.06, 0, { seg: 20, c: 0.025 }); b.cyl(0.52, 0.58, 0.07, C.steel, 0, 0.15, 0, { seg: 20, f: 'metal', c: 0.015 }); b.lamp(rodForm(0.4, 0.4, 0.02, 20), C.aqua, 2, 0, 0.19, 0); b.cyl(0.2, 0.26, 0.05, C.ink, 0, 0.215, 0, { seg: 14 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; bar(b, 0.1, 0.03, 0.02, i % 2 ? C.amber : C.aqua, 1.8, Math.sin(a) * 0.64, 0.06, Math.cos(a) * 0.64, { r: [-0.65, a, 0] }); }
}, live(group, v, seed) {
  // Три узла, а не один: гаснет по частям — сперва верхняя надпись, потом нижняя, последним сам начальник.
  const body = new THREE.Mesh(bossGeometry(), holoMat(v ? 1 : 0));
  ring ??= new THREE.CylinderGeometry(0.685, 0.685, 0.26, 28, 1, true);
  const rings = [0, 1].map((i) => { const m = new THREE.Mesh(ring!, haloMat((v ? 1 - i : i) as 0 | 1)); m.position.y = i ? 0.5 : 2.32; group.add(dynamic(new THREE.Group()).add(m)); return m; });
  group.add(dynamic(new THREE.Group()).add(body));
  body.renderOrder = 2; for (const r of rings) r.renderOrder = 3;
  return (dt, t) => {
    tickShared(dt, t); const a = t + seed; body.rotation.y = Math.sin(a * 0.55) * 0.5 + (v ? Math.sin(a * 9) * 0.03 : 0); body.rotation.x = Math.sin(a * (v ? 6 : 2.4)) * 0.03; body.position.y = Math.sin(a * 1.2) * 0.035;
    rings[0]!.rotation.y = a * 0.12; rings[1]!.rotation.y = -a * 0.12;
  };
} };

export const AGENTS = { agentWorker, chargePod, deliveryBot, drone, bossHologram };
