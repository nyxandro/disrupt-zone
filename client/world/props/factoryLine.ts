/** Сборочная линия: конвейер, приёмник, роборука, пресс, станок, рамка. */
import * as THREE from 'three';
import { dynamic, glass, type Builder } from './build';
import { displayArt, flow, screen, tag, tagArt } from './factoryArt';
import { sparks } from './factoryFx';
import { C, bar, botHand, botHead, fuse, liveMaterial, raw, rig, rod, rodForm, tiled, track, type Bone } from './factoryKit';
import * as F from './forms';
import { fill, line, onTick, picture, tickShared } from './paint';
import type { PropSpec } from './spec';

const X90 = [0, 0, Math.PI / 2] as const, UP = [-Math.PI / 2, 0, 0] as const, BACK = [0, Math.PI, 0] as const;
/** Прозрачные кожухи линии и станков: один материал — один вызов на всю карту. */
const cover = glass('#9fe9ff', 0.13, 0.12);

// ───────────── Конвейер ─────────────
/** Скорость ленты, м/с; детали и рисунок ленты едут по одним часам. */
const SPEED = 0.55, TILE = 0.5, LONG = 3;
const shift: THREE.IUniform<number> = { value: 0 };
let belt: THREE.Material | undefined;
function beltMat(): THREE.Material {
  if (!belt) {
    const t = picture('factory-belt', 128, 256, (g, w, h) => {
      fill(g, '#39427c', 0, 0, w, h); for (const x of [20, 84]) line(g, [[x, 40], [x + 34, h / 2], [x, h - 40]], '#4f5ca8', 16); fill(g, '#ffc928', 0, 6, w, 9); fill(g, '#ffc928', 0, h - 15, w, 9); fill(g, '#2a3163', 0, 0, 4, h);
    });
    belt = tiled(t, 0.7);
    onTick((time) => { shift.value = (time * SPEED) % LONG; t.offset.x = -(((time * SPEED) / TILE) % 1); });
  }
  return belt;
}

/** Что едет: голова, кисть с мнением, туловище. Набор у всех секций один, чтобы на стыках деталь не превращалась в другую. */
const CARGO: ((b: Builder) => void)[] = [
  (b) => { b.in(0, 0, 0, [0, 0.35, 0], () => {
    b.box(0.37, 0.24, 0.3, C.white, 0, 0.675, 0, { c: 0.055 }); raw(b, 0.29, 0.15, 0.02, C.ink, 0, 0.68, 0.148); for (const s of [-1, 1]) { bar(b, 0.06, 0.075, 0.01, C.aqua, 1.8, s * 0.07, 0.685, 0.161); raw(b, 0.035, 0.11, 0.11, C.orange, s * 0.198, 0.67, 0); }
    raw(b, 0.016, 0.04, 0.016, C.steel, 0, 0.81, 0); bar(b, 0.045, 0.035, 0.045, C.alarm, 1.8, 0, 0.842, 0); }); },
  (b) => { b.in(0, 0, 0, [0, -0.3, 0], () => {
    rod(b, 0.07, 0.11, 0.05, C.ink, 0, 0.58, 0, { seg: 9 }); b.box(0.21, 0.12, 0.11, C.orange, 0, 0.655, 0, { c: 0.025 });
    raw(b, 0.05, 0.13, 0.05, C.orange, -0.025, 0.765, 0); raw(b, 0.053, 0.03, 0.053, C.white, -0.025, 0.842, 0); for (const x of [-0.083, 0.032, 0.085]) raw(b, 0.046, 0.045, 0.075, C.rust, x, 0.72, 0.03); raw(b, 0.09, 0.045, 0.05, C.rust, 0.09, 0.65, 0.07); }); },
  (b) => { b.in(0, 0, 0, [0, 0.2, 0], () => {
    b.box(0.4, 0.23, 0.26, C.teal, 0, 0.675, 0, { c: 0.05 }); raw(b, 0.26, 0.11, 0.01, C.ink, 0, 0.68, 0.132); bar(b, 0.18, 0.04, 0.01, C.amber, 1.7, 0, 0.68, 0.138); rod(b, 0.06, 0.06, 0.05, C.steel, 0, 0.81, 0, { seg: 8 });
    for (const s of [-1, 1]) rod(b, 0.065, 0.065, 0.06, C.steel, s * 0.225, 0.71, 0, { r: X90, seg: 8 }); }); },
];
let cargo: THREE.BufferGeometry | undefined, cargoMat: THREE.Material | undefined;
function cargoMesh(): THREE.Mesh {
  if (!cargo) {
    // Второй комплект — «хвосты»: деталь на стыке видна сразу в двух секциях, каждая показывает только свою половину.
    const bones: Bone[] = [...CARGO, ...CARGO].map((make) => ({ at: [0, 0, 0], make }));
    cargo = fuse(0.9, 0.85, bones, true)[0]!.geometry;
    cargo.setAttribute('aItem', cargo.getAttribute('skinIndex')); cargo.deleteAttribute('skinIndex'); cargo.deleteAttribute('skinWeight');
    cargo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.7, 0), 1.65);
    cargoMat = liveMaterial('belt', { head: 'attribute vec4 aItem; uniform float uBelt;', uniforms: { uBelt: shift }, body: `
      float at = mod(mod(aItem.x, 3.) + uBelt, 3.) - 1.5; if (aItem.x > 2.5) at -= 3. * sign(at);
      transformed.x = clamp(transformed.x + at, -1.499, 1.499); if (abs(at) > 1.8) transformed = vec3(0., .5, 0.);` });
  }
  return dynamic(new THREE.Mesh(cargo, cargoMat));
}
function legs(b: Builder, xs: readonly number[]) {
  for (const x of xs) { for (const s of [-1, 1]) { raw(b, 0.1, 0.4, 0.1, C.frame, x, 0.22, s * 0.47); raw(b, 0.2, 0.04, 0.2, C.ink, x, 0.02, s * 0.47); } raw(b, 0.06, 0.07, 0.9, C.frame, x, 0.16, 0); }
}
const conveyor: PropSpec = { variants: 3, base: 0.62, make(b, v) {
  const paint = [C.orange, C.teal, C.yellow][v]!, name = (['speed', 'speedB', 'speedC'] as const)[v]!;
  // Лоток с роликами стоит до конца: детали едут по нему и без ленты. Низ закрыт: столкновение сплошное, и видно должно быть так же.
  b.as('frame', () => { legs(b, [-1.05, 1.05]); raw(b, 3, 0.06, 1.06, C.ink, 0, 0.475, 0); raw(b, 3, 0.38, 0.03, C.deep, 0, 0.26, 0); for (let i = 0; i < 12; i++) rod(b, 0.032, 0.032, 1.05, C.steel, -1.375 + i * 0.25, 0.514, 0, { r: [Math.PI / 2, 0, 0], seg: 6 }); }, { whole: true });
  // Лента рвётся посередине: сперва сползает одна половина, потом другая.
  for (const s of [-1, 1]) b.as('part', () => b.art(F.quad(1.5, 1.06), { mat: beltMat(), u0: s < 0 ? 0 : LONG / TILE / 2, u1: s < 0 ? LONG / TILE / 2 : LONG / TILE, v0: 0, v1: 1 }, s * 0.75, 0.551, 0, { r: UP }), { at: s < 0 ? 3 : 2 });
  for (const s of [-1, 1]) {
    b.as('part', () => { b.box(3, 0.17, 0.06, paint, 0, 0.485, s * 0.563, { c: 0.018 }); tag(b, name, 1.1, s * 0.75, 0.485, s * 0.5945, s > 0 ? undefined : BACK); }); b.as('loose', () => bar(b, 3, 0.024, 0.02, C.aqua, 1.5, 0, 0.385, s * 0.55)); raw(b, 3, 0.034, 0.036, C.steel, 0, 0.883, s * 0.578);
    for (const x of [-1.482, 0, 1.482]) raw(b, 0.036, 0.3, 0.036, C.steel, x, 0.72, s * 0.578);
    b.raw(F.quad(3, 0.31), cover, 0, 0.72, s * 0.58, s > 0 ? {} : { r: BACK });
  }
  for (const x of [-1.482, 0, 1.482]) raw(b, 0.036, 0.034, 1.12, C.steel, x, 0.883, 0);
  b.raw(F.quad(3, 1.12), cover, 0, 0.893, 0, { r: UP });
}, live(group) { group.add(cargoMesh()); return tickShared; } };

const conveyorEnd: PropSpec = { variants: 3, base: 0.62, shared: true, make(b, v) {
  const [paint, name, count] = ([[C.teal, 'endWash', 'count2'], [C.steel, 'endOtk', 'count1'], [C.orange, 'endPack', 'count0']] as const)[v]!;
  b.box(1.0, 0.42, 1.04, C.deep, 0, 0.21, 0, { c: 0.02 }); b.box(1.1, 0.47, 1.18, paint, 0, 0.65, 0, { c: 0.06 }); b.as('part', () => raw(b, 1.02, 0.02, 0.8, C.ink, 0, 0.889, 0));
  // Внутри те, кого не довезли.
  b.as('part', () => botHead(b, -0.25, 0.46, 0.3, 0.8, C.aqua, 0.3)); b.as('part', () => botHand(b, 0.25, 0.46, 0.34, 1, C.orange, [0.2, -0.4, 0.3])); b.as('part', () => botHead(b, 0.18, 0.46, -0.28, 0.8, C.alarm, 2.8), { at: 3 });
  for (const s of [-1, 1]) {
    // Проём с резиновой занавеской — для ленты с любой стороны.
    b.as('glued', () => raw(b, 0.03, 0.36, 1.06, C.ink, s * 0.553, 0.7, 0)); for (let i = 0; i < 6; i++) b.as('loose', () => raw(b, 0.02, 0.29 - (i % 2) * 0.02, 0.155, i % 2 ? C.rubber : '#3d4684', s * 0.578, 0.72, -0.4 + i * 0.16, { r: [0, 0, s * 0.05] }));
    b.as('part', () => { raw(b, 0.045, 0.04, 1.12, C.yellow, s * 0.575, 0.875, 0); for (const z of [-0.54, 0.54]) raw(b, 0.045, 0.32, 0.04, C.yellow, s * 0.575, 0.7, z); });
    const r = s > 0 ? undefined : BACK; tag(b, name, 0.86, 0, 0.7, s * 0.5915, r); screen(b, count, 0.56, 0, 0.32, s * 0.523, r); b.pic(1.0, 0.07, tagArt('hazard'), 0, 0.09, s * 0.5215, r ? { r } : {});
  }
  for (const z of [-0.28, 0.28]) { b.cyl(0.07, 0.07, 0.012, C.steel, -0.3, 0.893, z, { seg: 8, c: 0.002 }); bar(b, 0.3, 0.004, 0.05, C.aqua, 1.4, 0.2, 0.897, z); }
} };

// ───────────── Роборука ─────────────
const SHOULDER = 1, L1 = 1.15, L2 = 0.95, HAND = 0.4;
/** [время, поворот, вылет, высота кисти, работа] */
const MOVES: readonly (readonly (readonly number[])[])[] = [
  [[0, -0.95, 0.5, 1.95, 0], [0.8, -0.95, 0.67, 1.42, 0], [1, -0.95, 0.68, 1.4, 1], [2.5, -0.5, 0.68, 1.4, 1], [2.7, -0.5, 0.66, 1.45, 0], [3.5, 0.2, 0.42, 2.05, 0], [4.2, 0.95, 0.5, 1.9, 0], [4.9, 0.95, 0.67, 1.42, 0], [5.1, 0.95, 0.68, 1.4, 1], [6.5, 0.55, 0.68, 1.4, 1], [6.7, 0.55, 0.66, 1.45, 0], [7.8, -0.95, 0.5, 1.95, 0]],
  [[0, -1.1, 0.45, 2, 0], [0.9, -1.1, 0.62, 1.55, 0], [1.3, -1.1, 0.62, 1.55, 0], [2.2, 0, 0.5, 1.95, 0], [2.6, 0, 0.55, 1.8, 1], [4.4, 0, 0.55, 1.8, 1], [4.8, 0, 0.5, 1.9, 0], [5.6, 1.1, 0.62, 1.55, 0], [6, 1.1, 0.62, 1.5, 0], [7.4, -1.1, 0.45, 2, 0]],
  [[0, 0.5, 0.45, 1.95, 0], [0.7, 0.5, 0.6, 1.5, 0], [0.9, 0.5, 0.6, 1.5, 1], [3.4, 0.5, 0.6, 1.5, 1], [3.6, 0.5, 0.6, 1.6, 0], [4.4, -0.3, 0.42, 2.05, 0], [5.4, -0.5, 0.5, 1.7, 0], [6.2, -0.5, 0.5, 1.7, 0], [7.2, 0.5, 0.45, 1.95, 0]],
];
function armBones(v: number): Bone[] {
  const [paint, dark] = ([[C.orange, C.rust], [C.teal, C.petrol], [C.yellow, '#d99a10']] as const)[v]!, name = (['armA', 'armB', 'armC'] as const)[v]!;
  const joint = (b: Builder, r: number, w: number, y: number) => { b.cyl(r, r, w, C.deep, 0, y, 0, { r: X90, seg: 14, c: 0.02 }); rod(b, r * 0.72, r * 0.72, w + 0.03, paint, 0, y, 0, { r: X90, seg: 12 }); b.lamp(rodForm(r * 0.4, r * 0.4, w + 0.036, 10), C.aqua, 1.6, 0, y, 0, { r: X90 }); };
  return [
    { at: [0, 0.62, 0], make(b) { b.cyl(0.27, 0.3, 0.14, C.deep, 0, 0.07, 0, { seg: 16, c: 0.02 }); b.box(0.5, 0.16, 0.42, paint, 0, 0.19, 0, { c: 0.04 }); for (const s of [-1, 1]) b.box(0.09, 0.34, 0.34, paint, s * 0.2, 0.36, 0, { c: 0.03 }); b.box(0.26, 0.26, 0.2, C.steel, 0, 0.33, -0.27, { c: 0.03, f: 'metal' }); } },
    { at: [0, SHOULDER, 0], up: 0, make(b) {
      joint(b, 0.19, 0.33, 0); b.add(F.sideProfile([[-0.15, 0], [0.15, 0], [0.12, 0.62], [0.13, 1.14], [-0.13, 1.14], [-0.16, 0.62]], 0.2, 0.03), paint, 0, 0, 0); for (const s of [-1, 1]) tag(b, name, 0.52, s * 0.1015, 0.58, 0, [0, s * Math.PI / 2, s * Math.PI / 2]);
      b.tube([[0.06, 0.1, -0.17], [0.07, 0.5, -0.25], [0.07, 0.9, -0.24], [0.05, 1.12, -0.17]], 0.028, C.ink, { seg: 8, rad: 5 }); } },
    { at: [0, SHOULDER + L1, 0], up: 1, make(b) {
      joint(b, 0.165, 0.3, 0); b.box(0.19, 0.2, 0.22, dark, 0, -0.02, -0.18, { c: 0.03 }); b.add(F.sideProfile([[-0.12, 0.02], [0.12, 0.02], [0.085, 0.86], [-0.085, 0.86]], 0.16, 0.025), paint, 0, 0, 0); b.box(0.175, 0.07, 0.24, C.ink, 0, 0.42, 0, { c: 0.01 });
      b.tube([[0.03, 0.1, -0.15], [0.03, 0.45, -0.19], [0.03, 0.85, -0.13]], 0.02, C.ink, { seg: 6, rad: 5 }); } },
    { at: [0, SHOULDER + L1 + L2, 0], up: 2, make(b) {
      joint(b, 0.105, 0.23, 0); b.cyl(0.075, 0.085, 0.13, dark, 0, 0.09, 0, { seg: 10, c: 0.012 }); b.cyl(0.095, 0.095, 0.03, C.chrome, 0, 0.165, 0, { seg: 12, f: 'metal', c: 0.006 });
      // Глаза на запястье: рука смотрит, на что бы упасть.
      for (const s of [-1, 1]) { b.puff(0.11, 0.11, 0.08, C.white, s * 0.058, -0.03, -0.125, { p: 2, seg: 3, f: 'gloss' }); b.puff(0.05, 0.05, 0.03, C.ink, s * 0.05, -0.012, -0.162, { p: 2, seg: 1, f: 'gloss' }); }
      if (v === 0) { b.cyl(0.04, 0.05, 0.1, C.ink, 0, 0.23, 0, { seg: 8, c: 0.006 }); b.cyl(0.014, 0.034, 0.1, C.chrome, 0, 0.33, 0, { seg: 8, f: 'metal', c: 0.003 }); bar(b, 0.02, 0.03, 0.02, C.ice, 3, 0, HAND - 0.01, 0); }
      else if (v === 1) {
        b.box(0.29, 0.05, 0.1, C.deep, 0, 0.2, 0, { c: 0.012 }); for (const s of [-1, 1]) b.box(0.03, 0.17, 0.08, C.steel, s * 0.13, 0.3, 0, { c: 0.008, f: 'metal' });
        b.in(0, 0.33, 0, [Math.PI, 0, 0], () => { b.box(0.225, 0.17, 0.18, C.white, 0, 0, 0, { c: 0.035 }); raw(b, 0.18, 0.1, 0.02, C.ink, 0, 0, 0.086); for (const s of [-1, 1]) { bar(b, 0.05, 0.014, 0.008, C.amber, 2, s * 0.042, 0.008, 0.098, { r: [0, 0, 0.7] }); bar(b, 0.05, 0.014, 0.008, C.amber, 2, s * 0.042, 0.008, 0.099, { r: [0, 0, -0.7] }); } });
      } else { b.cyl(0.024, 0.024, 0.2, C.wood, 0, 0.27, 0, { seg: 7, c: 0.003 }); b.box(0.12, 0.12, 0.19, C.steel, 0, 0.37, 0, { c: 0.018, f: 'metal' }); raw(b, 0.124, 0.05, 0.196, C.red, 0, 0.36, 0); }
    } },
  ];
}
const roboArm: PropSpec = { variants: 3, base: 0.62, make(b, v) {
  b.plate(1.06, 0.09, 1.06, 0.12, C.ink, 0, 0.045, 0, { seg: 2 }); b.box(0.92, 0.16, 0.92, C.deep, 0, 0.16, 0, { c: 0.03 }); for (let i = 0; i < 4; i++) b.in(0, 0, 0, [0, i * Math.PI / 2, 0], () => { b.pic(0.8, 0.1, tagArt('hazard'), 0, 0.16, 0.4615); raw(b, 0.07, 0.03, 0.07, C.chrome, 0.38, 0.25, 0.38, { f: 'metal' }); });
  b.add(F.turn([[0.36, 0.22], [0.35, 0.3], [0.27, 0.42], [0.26, 0.6]], 16), [C.rust, C.petrol, '#d99a10'][v]!, 0, 0, 0); b.lamp(rodForm(0.285, 0.285, 0.03, 16), C.aqua, 1.5, 0, 0.605, 0);
  b.box(0.24, 0.3, 0.16, C.steel, -0.3, 0.38, -0.33, { c: 0.02 }); bar(b, 0.05, 0.05, 0.01, C.lime, 1.8, -0.35, 0.44, -0.245); bar(b, 0.05, 0.05, 0.01, C.alarm, 1.8, -0.26, 0.44, -0.245); b.tube([[-0.3, 0.5, -0.33], [-0.25, 0.62, -0.3], [-0.12, 0.6, -0.24]], 0.025, C.ink, { seg: 6, rad: 5 });
}, live(group, v, seed) {
  const [turret, upper, fore, wrist] = rig(group, `roboArm${v}`, 2.7, () => armBones(v), 0.7) as [THREE.Bone, THREE.Bone, THREE.Bone, THREE.Bone];
  const arc = sparks(v ? 0.8 : 1.1), pose = new Float32Array(4), keys = MOVES[v]!; group.add(arc);
  return (dt, t) => {
    tickShared(dt, t); const time = t + seed * 1.37; track(keys, time, pose);
    const on = pose[3]!, yaw = pose[0]! + (v === 1 ? 0 : Math.sin(time * 2.6) * 0.03 * on), r = pose[1]! + (v ? 0 : Math.sin(time * 8.3) * 0.018 * on);
    // Два звена: косинусы дают локоть, кисть всегда смотрит вниз.
    const beat = v === 2 ? on * Math.max(0, Math.sin(time * 9)) : 0, y = pose[2]! + beat * 0.16, h = y - SHOULDER, d = Math.hypot(r, h);
    const a1 = Math.atan2(r, h) - Math.acos(Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))), a2 = Math.atan2(r - L1 * Math.sin(a1), h - L1 * Math.cos(a1));
    turret.rotation.y = yaw; upper.rotation.x = a1; fore.rotation.x = a2 - a1;
    wrist.rotation.x = Math.PI - a2 + (v === 1 ? Math.sin(time * 17) * 0.28 * on : 0) - beat * 0.7; wrist.rotation.y = v === 1 ? Math.sin(time * 1.3) * 0.5 * (1 - on) : 0;
    arc.visible = v === 0 ? on > 0.6 : v === 2 && on > 0.6 && Math.sin(time * 9) < -0.35;
    if (arc.visible) arc.position.set(Math.sin(yaw) * r, y - HAND - 0.02, Math.cos(yaw) * r);
  };
} };

// ───────────── Пресс ─────────────
const BED = 0.82, HIGH = 1.62, SLAM = 0.94;
/** Время удара внутри цикла и сам цикл, с. */
const HIT = 1.72, CYCLE = 2.7;
const press: PropSpec = { variants: 2, base: 0.62, make(b, v) {
  const paint = [C.yellow, C.teal][v]!;
  b.box(2.4, 0.72, 1.96, C.deep, 0, 0.36, 0, { c: 0.05 }); b.box(1.9, 0.1, 1.5, C.steel, 0, 0.77, 0, { c: 0.02, f: 'metal' });
  // Стойки держат верхнюю плиту и потому никуда не деваются.
  b.as('frame', () => { for (const x of [-1, 1]) for (const z of [-0.78, 0.78]) { rod(b, 0.1, 0.1, 1.7, C.chrome, x, 1.55, z, { seg: 12, f: 'metal' }); b.cyl(0.16, 0.16, 0.1, C.yellow, x, 0.77, z, { seg: 12, c: 0.02 }); } });
  b.box(2.4, 0.76, 1.96, paint, 0, 2.7, 0, { c: 0.07 }); b.box(1.7, 0.12, 1.4, C.ink, 0, 3.12, 0, { c: 0.04 }); b.box(0.5, 0.1, 0.9, C.steel, -0.4, 3.15, 0, { c: 0.02 }); raw(b, 2.1, 0.06, 1.7, C.ink, 0, 2.31, 0);
  for (const s of [-1, 1]) {
    const r = s > 0 ? undefined : BACK; tag(b, 'deadline', 2.0, 0, 2.74, s * 0.9815, r); tag(b, 'plans', 1.1, 0, 0.33, s * 0.9815, r); b.pic(2.24, 0.12, tagArt('hazard'), 0, 0.62, s * 0.9815, r ? { r } : {}); bar(b, 2.2, 0.03, 0.02, C.amber, 1.7, 0, 2.36, s * 0.972);
    tag(b, 'press', 0.7, s * 1.2015, 0.36, 0, [0, s * Math.PI / 2, 0]); b.as('part', () => { b.box(0.1, 1.3, 0.5, C.frame, s * 1.13, 1.6, 0, { c: 0.02 }); bar(b, 0.02, 1.0, 0.06, C.aqua, 1.4, s * 1.185, 1.6, 0); }); b.pic(1.7, 0.12, tagArt('hazard'), s * 1.2015, 0.62, 0.0, { r: [0, s * Math.PI / 2, 0] });
    for (const e of [-1, 1]) b.as('loose', () => b.puff(0.12, 0.12, 0.05, e > 0 ? C.red : C.lime, e * 0.85, 0.3, s * 0.973, { p: 2, seg: 2, f: 'gloss' }));
  }
}, live(group, _v, seed) {
  const [ram, victim] = rig(group, 'press', 3.2, () => [
    { at: [0, HIGH, 0], make(b) { b.box(1.78, 0.42, 1.36, C.orange, 0, 0.29, 0, { c: 0.05 }); b.box(1.66, 0.1, 1.24, C.steel, 0, 0.05, 0, { c: 0.02, f: 'metal' }); rod(b, 0.3, 0.3, 0.95, C.chrome, 0, 0.97, 0, { seg: 14, f: 'metal' }); for (const s of [-1, 1]) { b.in(0, 0.32, 0, s > 0 ? [0, 0, 0] : BACK, () => { for (const e of [-1, 1]) { b.puff(0.3, 0.2, 0.06, C.white, e * 0.3, 0, 0.68, { p: 2.4, seg: 2, f: 'gloss' }); b.puff(0.1, 0.1, 0.04, C.ink, e * 0.27, -0.03, 0.71, { p: 2, seg: 1, f: 'gloss' }); b.box(0.4, 0.07, 0.05, C.ink, e * 0.32, 0.11, 0.7, { r: [0, 0, e * 0.35], c: 0.01 }); } }); } } },
    { at: [0, BED, 0], make(b) { b.box(0.54, 0.42, 0.44, C.white, 0, 0.21, 0, { c: 0.08 }); for (const s of [-1, 1]) { b.in(0, 0.22, 0, s > 0 ? [0, 0, 0] : BACK, () => { b.box(0.44, 0.26, 0.02, C.ink, 0, 0, 0.215, { c: 0.01 }); for (const e of [-1, 1]) for (const k of [-1, 1]) bar(b, 0.12, 0.03, 0.01, C.amber, 2, e * 0.1, 0.02, 0.23, { r: [0, 0, k * 0.78] }); bar(b, 0.12, 0.025, 0.01, C.amber, 2, 0, -0.08, 0.23); }); b.cyl(0.07, 0.07, 0.06, C.orange, s * 0.285, 0.21, 0, { r: X90, seg: 8 }); } } },
  ], 0.8) as [THREE.Bone, THREE.Bone];
  const burst = sparks(1.8); burst.position.set(0, BED + 0.12, 0.72); group.add(burst);
  return (dt, t) => {
    tickShared(dt, t); const c = (t + seed * 0.61) % CYCLE;
    // Долгий подъём, пауза с прицеливанием, удар.
    const lift = c < HIT ? Math.min(1, c / 1.05) : 0, k = lift * lift * (3 - 2 * lift), fall = c > HIT - 0.13 && c < HIT ? (c - HIT + 0.13) / 0.13 : 0, after = c - HIT;
    ram.position.y = SLAM + (HIGH - SLAM) * k * (1 - fall * fall) + (k === 1 && !fall ? Math.sin(t * 40) * 0.006 : 0) + (after >= 0 && after < 0.2 ? Math.sin(after * 45) * 0.03 * (1 - after * 5) : 0);
    // Голова сплющивается под плитой и пружинит обратно.
    const room = (ram.position.y - BED) / 0.42, free = c < 1.2 ? 1 + Math.exp(-c * 3.2) * Math.sin(c * 17) * 0.45 : 1, h = Math.max(0.2, Math.min(room, free)), w = 1 / Math.sqrt(h);
    victim.scale.set(w, h, w); victim.rotation.y = Math.sin(t * 23) * 0.05 * (k === 1 && !fall ? 1 : 0);
    burst.visible = after >= 0 && after < 0.42;
  };
} };

// ───────────── Станок ─────────────
const inside = () => flow('cnc', '#0c5a78', '#4be9ff', 0.35);
const cncMachine: PropSpec = { variants: 2, base: 0.62, make(b, v) {
  const paint = [C.white, C.teal][v]!, trim = [C.teal, C.orange][v]!;
  b.box(2.3, 0.62, 1.5, paint, 0, 0.33, -0.03, { c: 0.05 }); raw(b, 2.2, 0.06, 1.4, C.ink, 0, 0.03, -0.03); b.box(2.3, 0.3, 1.5, paint, 0, 1.76, -0.03, { c: 0.05 }); b.box(0.2, 1.0, 1.5, paint, -1.05, 1.1, -0.03, { c: 0.03 }); b.box(0.72, 1.0, 1.5, paint, 0.79, 1.1, -0.03, { c: 0.03 }); raw(b, 1.42, 1.0, 0.1, C.deep, -0.26, 1.1, -0.72);
  b.pic(1.38, 0.96, inside(), -0.26, 1.12, -0.665); raw(b, 1.42, 0.05, 1.2, C.steel, -0.26, 0.65, -0.05); bar(b, 1.3, 0.03, 0.06, C.ice, 2, -0.26, 1.59, 0.5);
  b.raw(F.quad(1.4, 0.98), cover, -0.26, 1.12, 0.66); for (const y of [0.635, 1.595]) b.box(1.48, 0.07, 0.07, trim, -0.26, y, 0.7, { c: 0.02 }); for (const x of [-0.965, 0.445]) b.box(0.07, 1.02, 0.07, trim, x, 1.115, 0.7, { c: 0.02 }); b.box(0.045, 0.5, 0.06, C.chrome, 0.34, 1.1, 0.74, { c: 0.015, f: 'metal' });
  b.in(0.8, 1.22, 0.717, [-0.1, 0, 0], () => { b.box(0.54, 0.62, 0.06, C.ink, 0, 0, 0, { c: 0.02 }); b.pic(0.46, 0.2944, displayArt('cnc'), 0, 0.12, 0.0315); for (let i = 0; i < 6; i++) raw(b, 0.055, 0.045, 0.02, [C.lime, C.yellow, C.teal, C.white, C.orange, C.violet][i]!, -0.19 + (i % 3) * 0.085, -0.13 - Math.floor(i / 3) * 0.08, 0.035); b.puff(0.12, 0.12, 0.06, C.red, 0.15, -0.17, 0.03, { p: 2.4, seg: 2, f: 'gloss' }); });
  tag(b, 'cnc', 1.5, -0.3, 1.77, 0.7215); tag(b, 'cncNote', 0.24, 0.62, 0.45, 0.7215, [0, 0, 0.09]); b.pic(1.3, 0.09, tagArt('hazard'), -0.35, 0.2, 0.7215); for (const s of [-1, 1]) b.pic(0.9, 0.4, tagArt('louver'), s * 1.1515, 0.36, -0.05, { r: [0, s * Math.PI / 2, 0] }); b.pic(1.6, 0.5, tagArt('louver'), 0, 1.0, -0.7815, { r: BACK });
  // Светофор станка: горят все три, потому что никто не разобрался.
  b.cyl(0.035, 0.035, 0.03, C.ink, 0.95, 1.92, -0.4, { seg: 8 }); [C.lime, C.amber, C.alarm].forEach((c, i) => b.lamp(rodForm(0.045, 0.045, 0.055, 8), c, 1.8, 0.95, 1.965 + i * 0.062, -0.4)); b.cyl(0.05, 0.05, 0.015, C.ink, 0.95, 2.125, -0.4, { seg: 8, c: 0.003 });
}, live(group, v, seed) {
  const [spindle, part] = rig(group, 'cnc', 2.15, () => [
    { at: [-0.26, 1.2, 0], make(b) { b.box(0.3, 0.26, 0.3, C.orange, 0, 0.18, 0, { c: 0.04 }); b.cyl(0.08, 0.1, 0.14, C.chrome, 0, 0, 0, { seg: 10, f: 'metal' }); rod(b, 0.03, 0.008, 0.14, C.ink, 0, -0.12, 0, { seg: 6 }); raw(b, 0.1, 0.12, 0.1, C.deep, 0, 0.34, 0); } },
    { at: [-0.26, 0.68, 0], make(b) { b.cyl(0.24, 0.27, 0.07, C.ink, 0, 0.035, 0, { seg: 14 }); b.box(0.26, 0.22, 0.22, C.white, 0, 0.18, 0, { c: 0.05 }); raw(b, 0.2, 0.11, 0.02, C.ink, 0, 0.18, 0.105); for (const s of [-1, 1]) bar(b, 0.045, 0.05, 0.01, C.alarm, 2, s * 0.05, 0.185, 0.118); } },
  ], 0.9) as [THREE.Bone, THREE.Bone];
  const arc = sparks(0.75); group.add(arc);
  return (dt, t) => {
    tickShared(dt, t); const a = t * 0.9 + seed, down = Math.max(0, Math.sin(a * 1.7)), x = Math.sin(a) * (0.4 - down * 0.32);
    spindle.position.set(-0.26 + x, 1.27 - down * 0.105, Math.sin(a * 2.1) * 0.05); spindle.rotation.y = t * 22; part.rotation.y = t * (v ? -1.1 : 0.8);
    arc.visible = down > 0.93; if (arc.visible) arc.position.set(-0.26 + x, 1.0, 0.03);
  };
} };

// ───────────── Рамка-сканер ─────────────
const scanGate: PropSpec = { variants: 2, base: 0.62, shared: true, make(b, v) {
  const paint = [C.shade, C.orange][v]!, wave = [flow('gateA', '#0a5f80', '#c8fbff', 0.6), flow('gateB', '#7a3a08', '#fff0c0', 0.6)][v]!, c = [C.aqua, C.amber][v]!;
  // Под обшивкой скелет с проводами: он стоит до конца, раз рамка держит и пули, и людей.
  b.as('frame', () => {
    for (const s of [-1, 1]) {
      b.box(0.2, 0.14, 0.5, C.ink, s * 0.7, 0.07, 0, { c: 0.02 }); for (const z of [-0.16, 0.16]) raw(b, 0.08, 2.1, 0.06, C.deep, s * 0.708, 1.12, z); for (let i = 0; i < 5; i++) raw(b, 0.1, 0.1, 0.3, C.ink, s * 0.708, 0.36 + i * 0.4, 0);
      for (let i = 0; i < 6; i++) raw(b, 0.105, 0.03, 0.05, [C.lime, C.red, C.yellow][i % 3]!, s * 0.708, 0.36 + (i % 5) * 0.4, (i % 3 - 1) * 0.09); b.tube([[s * 0.71, 0.2, 0.05], [s * 0.74, 0.7, -0.06], [s * 0.68, 1.3, 0.07], [s * 0.72, 2.0, 0]], 0.018, s > 0 ? C.orange : C.teal, { seg: 8, rad: 4 });
    }
    b.box(1.58, 0.27, 0.4, C.deep, 0, 2.26, 0, { c: 0.03 });
  }, { whole: true });
  for (const s of [-1, 1]) {
    // Обшивка слетает верхом и низом.
    b.as('part', () => { b.box(0.18, 1.16, 0.46, paint, s * 0.708, 1.54, 0, { c: 0.035 }); b.pic(0.16, 0.95, { ...wave, v0: wave.v0 + (wave.v1 - wave.v0) * 0.472 }, s * 0.6165, 1.545, 0, { r: [0, -s * Math.PI / 2, 0] }); });
    b.as('part', () => { b.box(0.18, 0.95, 0.46, paint, s * 0.708, 0.485, 0, { c: 0.035 }); b.pic(0.16, 0.85, { ...wave, v1: wave.v0 + (wave.v1 - wave.v0) * 0.472 }, s * 0.6165, 0.645, 0, { r: [0, -s * Math.PI / 2, 0] }); }, { at: 3 });
    for (const z of [-1, 1]) { bar(b, 0.03, 1.8, 0.012, c, 1.7, s * 0.64, 1.12, z * 0.23); b.pic(0.4, 0.05, tagArt('hazard'), s * 0.712, 0.24, z * 0.2315, { r: [0, z > 0 ? 0 : Math.PI, Math.PI / 2], s: [0.6, 2.6, 1] }); }
    raw(b, 0.012, 1.1, 0.26, C.deep, s * 0.794, 1.25, 0); bar(b, 0.012, 0.1, 0.1, C.lime, 1.6, s * 0.794, 1.95, 0);
  }
  for (const s of [-1, 1]) b.as('part', () => b.box(1.6, 0.28, 0.25, paint, 0, 2.26, s * 0.125, { c: 0.045 }), { at: s > 0 ? 2 : 3 }); b.as('loose', () => bar(b, 1.2, 0.02, 0.3, c, 1.6, 0, 2.112, 0));
  for (const s of [-1, 1]) { b.pic(1.0, 0.238, displayArt('gate'), 0, 2.265, s * 0.2515, s > 0 ? {} : { r: BACK }); bar(b, 0.08, 0.08, 0.01, C.alarm, 1.8, -s * 0.65, 2.265, s * 0.246); }
} };

export const LINE = { conveyor, conveyorEnd, roboArm, press, cncMachine, scanGate };
