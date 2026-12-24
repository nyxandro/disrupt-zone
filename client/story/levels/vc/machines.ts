/** Свои механизмы казино: люстры-площадки, витрина, круглая дверь сейфа, колонны поддержки, тормоза, гарпуны, шарик рулетки. */
import * as THREE from 'three';
import { PILLAR, SHAFT } from '../../../../shared/story/levels/vc/layout';
import { Spring, canvasTexture, clamp01, damp, ease } from '../../../gfx/kit';
import { Builder, glass, instantiate } from '../../../world/props/build';
import { piece, rig, type Bone } from '../../../world/props/factoryKit';
import * as F from '../../../world/props/forms';
import { dot, fill, line } from '../../../world/props/paint';
import type { LevelClient, LevelScene, MachineKind } from '../../contracts';
import { INK } from './art';
import { C, UP, X90, Z90, bulb, gold, hoop, sunburst, tag, torus, turn } from './props/kit';
import { roomAt, seen } from './cull';
import { stateOf } from './state';

interface Made { root: THREE.Object3D; update?(dt: number, t: number, k: number): void }
type Make = (o: { id: string; kind: MachineKind; scene: LevelScene }) => Made;
const model = (height: number, base: number, make: (b: Builder) => void) => { const b = new Builder(height, base); make(b); return instantiate(b.bake()); };
const V = new THREE.Vector3();
const wants = (k: number) => k > 0.02 && k < 0.985;
/** Маяк: кольцо на полу и столб света — точка ждёт. */
function beacon(r: number, c: string, high = 5): { root: THREE.Group; set(on: boolean, t: number): void } {
  const root = new THREE.Group(), add = (g: THREE.BufferGeometry, o: number) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })); root.add(m); return m; };
  const ring = add(torus(r, 0.05, 40, 5), 0.9), beam = add(F.form(`vc-beam${r},${high}`, () => new THREE.CylinderGeometry(r * 0.62, r * 0.95, high, 24, 1, true).translate(0, high / 2, 0)), 0.13); ring.rotation.x = Math.PI / 2; ring.position.y = 0.06;
  return { root, set(on, t) { root.visible = on; const q = (t * 0.8) % 1; ring.scale.setScalar(0.85 + q * 0.35); (ring.material as THREE.MeshBasicMaterial).opacity = 0.95 * (1 - q); (beam.material as THREE.MeshBasicMaterial).opacity = 0.1 + 0.05 * Math.sin(t * 4); } };
}

/** Механизмы чужих залов не рисуем. dt = 0 — модель для рук носильщика, у неё зала нет. */
const inRoom = (make: Make): Make => (o) => {
  const m = make(o), st = stateOf(o.scene); let hid = false;
  return { root: m.root, update(dt, t, k) { m.root.getWorldPosition(V); const off = dt > 0 && !seen(st.rooms, roomAt(V.x, V.z)); if (hid && !off) { m.root.visible = true; hid = false; } m.update?.(dt, t, k); if (off) { m.root.visible = false; hid = true; } } };
};

const hush = new THREE.Group();
const none: Make = () => ({ root: hush.clone() });

// ───────────────────────── Люстра-площадка ─────────────────────────
const chandelier: Make = ({ scene }) => {
  const root = new THREE.Group(), body = model(3, 0.95, (b) => {
    turn(b, [[0.001, -0.62], [0.5, -0.56], [1.2, -0.36], [1.68, -0.12], [1.72, 0], [0.001, 0]], C.emer, 0, 0, 0, { seg: 32, f: 'gloss' }); hoop(b, 1.72, 0.07, C.gold, 0, -0.05, 0, { r: X90 }, 40); hoop(b, 1.2, 0.05, C.gold, 0, -0.38, 0, { r: X90 }, 32); b.add(F.form('vc-lampfloor', () => new THREE.CircleGeometry(1.62, 32)), C.wine, 0, 0.012, 0, { r: UP, f: 'soft' }); for (let i = 0; i < 8; i++) b.in(0, 0.016, 0, [0, i * 0.785, 0], () => b.box(0.08, 0.012, 1.3, C.gold, 0, 0, -0.85, { f: 'metal', c: 0 }));
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, x = Math.sin(a) * 1.72, z = Math.cos(a) * 1.72; b.add(F.form('vc-drop', () => new THREE.OctahedronGeometry(0.09)), C.cream, x, -0.34, z, { s: [0.9, 2, 0.9], f: 'gloss' }); b.lamp(F.form('vc-drop', () => new THREE.OctahedronGeometry(0.09)), '#fff0c8', 1.2, x * 0.7, -0.62, z * 0.7, { s: [0.7, 1.5, 0.7] }); if (i % 5 === 2) { b.tube([[x, -0.05, z], [x * 1.16, 0.06, z * 1.16], [x * 1.16, 0.26, z * 1.16]], 0.035, C.gold, { seg: 6, rad: 5, f: 'metal' }); b.cyl(0.05, 0.06, 0.26, C.white, x * 1.16, 0.4, z * 1.16, { seg: 8 }); b.lamp(F.puff(0.13, 0.26, 0.13, 2, 1), C.lamp, 3.4, x * 1.16, 0.66, z * 1.16); } }
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785, x = Math.sin(a) * 1.6, z = Math.cos(a) * 1.6; b.tube([[x, 0, z], [x * 0.94, 1.6, z * 0.94], [x * 0.5, 2.9, z * 0.5], [0, 3.5, 0]], 0.03, C.gold, { seg: 12, rad: 5, f: 'metal' }); } hoop(b, 0.8, 0.05, C.gold, 0, 2.95, 0, { r: X90 }, 28); b.puff(0.5, 0.6, 0.5, C.gold, 0, 3.55, 0, { p: 2.2, seg: 4, f: 'metal' }); b.lamp(F.puff(0.9, 0.5, 0.9, 2.3, 3), '#ffd890', 1.5, 0, -0.68, 0);
  }), chain = model(1, 1, (b) => { b.cyl(0.055, 0.055, 1, C.gold, 0, 0.5, 0, { seg: 8, f: 'metal', c: 0 }); }), trolley = model(1, 1, (b) => { b.box(0.9, 0.34, 0.6, C.black, 0, 0, 0, { c: 0.05, f: 'gloss' }); for (const x of [-0.3, 0.3]) b.cyl(0.16, 0.16, 0.7, C.gold, x, 0.2, 0, { r: X90, seg: 14, f: 'metal' }); });
  root.add(body, chain, trolley); void scene; const sway = new Spring(0, 26, 2.4); let last = 0;
  return { root, update(dt, t) { const x = root.position.x, v = dt > 0 ? (x - last) / Math.max(dt, 1e-3) : 0; last = x; const top = SHAFT.h - 1 - root.position.y; chain.position.y = 3.7; chain.scale.y = Math.max(0.1, top - 3.7); trolley.position.y = top; body.rotation.z = sway.update(Math.max(-0.03, Math.min(0.03, v * 0.012)), dt); body.rotation.y = Math.sin(t * 0.4) * 0.05; } };
};

// ───────────────────────── Витрина и галстук ─────────────────────────
const pane = glass('#d8fff0', 0.24, 0.04);
const showcase: Make = () => { const root = new THREE.Group(), box = model(1.2, 1, (b) => { b.raw(F.box(1, 1.06, 1, 0), pane, 0, 0.53, 0); for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) gold(b, 0.05, 1.08, 0.05, x, 0.54, z); for (const s of [-1, 1]) { gold(b, 1.05, 0.05, 0.05, 0, 1.07, s * 0.5); gold(b, 0.05, 0.05, 1.05, s * 0.5, 1.07, 0); } b.puff(0.18, 0.2, 0.18, C.rose, 0, 1.2, 0, { p: 2, seg: 3, f: 'gloss' }); }); root.add(box); return { root, update(_dt, t, k) { const q = ease.inOut(clamp01(k)); box.position.y = 0.02 + q * 2.6; box.rotation.y = q * 2.4; box.scale.setScalar(Math.max(0.001, 1 - Math.max(0, q - 0.6) * 2.5)); box.visible = q < 0.99; void t; } }; };
const tieModel = () => model(1, 1, (b) => { b.in(0, 0.42, 0, [0, 0, 0], () => { b.box(0.17, 0.14, 0.09, C.gold, 0, 0.3, 0, { c: 0.035, f: 'metal' }); b.add(F.form('vc-tie', () => { const s = new THREE.Shape([[-0.06, 0.24], [0.06, 0.24], [0.13, -0.26], [0, -0.42], [-0.13, -0.26]].map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }).translate(0, 0, -0.018); }), C.gold, 0, 0, 0, { f: 'metal' }); for (const y of [0.12, -0.02, -0.16]) b.box(0.24, 0.045, 0.062, C.rose, 0, y, 0, { r: [0, 0, 0.6], c: 0, f: 'gloss' }); b.add(new THREE.OctahedronGeometry(0.045), C.cyan, 0, 0.04, 0.05, { f: 'gloss' }); b.add(torus(0.2, 0.025, 24, 6), C.gold, 0, 0.47, -0.03, { s: [0.8, 1, 1], f: 'metal' }); }); });
const tie: Make = ({ scene }) => {
  const root = new THREE.Group(), m = tieModel(), ring = beacon(0.6, C.lamp, 3), st = stateOf(scene); root.add(m, ring.root);
  return { root, update(dt, t, k) {
    // Для рук носильщика модель ставят один раз, с dt = 0: там она видна всегда и без маяка.
    if (dt === 0) { ring.root.visible = false; return; }
    if (st.tie) root.position.set(...st.tie); m.visible = k < 0.99; m.position.y = 0.08 + Math.sin(t * 2) * 0.05; m.rotation.y = t * 0.8; ring.set(wants(k), t); } };
};
/** Стойка фейсконтроля: зеркало, перед которым показывают галстук. */
const facecontrol: Make = ({ scene }) => {
  const root = new THREE.Group(), m = tieModel(), ring = beacon(0.9, C.lamp, 5), st = stateOf(scene); m.position.set(0, 0.95, 0.06); m.scale.setScalar(1.15);
  root.add(model(2.2, 0.6, (b) => { b.cyl(0.55, 0.62, 0.1, C.gold, 0, 0.05, 0, { seg: 24, f: 'metal' }); turn(b, [[0.2, 0.1], [0.12, 0.3], [0.1, 0.7], [0.3, 0.9], [0.34, 0.96], [0.001, 0.96]], C.emer, 0, 0, 0, { seg: 18, f: 'gloss' }); b.cyl(0.62, 0.62, 0.08, C.gold, 0, 1.62, -0.14, { r: X90, seg: 32, f: 'metal' }); b.cyl(0.54, 0.54, 0.02, '#bcd8e6', 0, 1.62, -0.09, { r: X90, seg: 32, f: 'metal' }); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; bulb(b, C.lamp, 2.4, 0.035, Math.sin(a) * 0.62, 1.62 + Math.cos(a) * 0.62, -0.08); } b.in(0, 2.24, -0.14, [0, 0, 0], () => sunburst(b, 9, 0.04, 0.5, 1.8, 0, 0, 0, C.gold, 0.05)); }), m, ring.root);
  return { root, update(_dt, t, k) { m.visible = k >= 0.99; m.rotation.y = Math.sin(t) * 0.3; ring.set(wants(k) && !!st.tie, t); } };
};

// ───────────────────────── Дверь сейфа ─────────────────────────
/** Круглая дверь семи метров: штурвал крутится, ригели уходят, махина катится в стену. Ось — X. */
const vault: Make = ({ scene }) => {
  const R = 3.72, root = new THREE.Group(), door = new THREE.Group(), wheel = new THREE.Group(), bolts = new THREE.Group(); root.add(door); door.position.y = 3.42;
  root.add(model(9, 0.9, (b) => { b.add(F.form('vc-arch', () => { const s = new THREE.Shape(); s.moveTo(-3.55, 0); s.lineTo(-3.55, 7.1); s.lineTo(3.55, 7.1); s.lineTo(3.55, 0); s.lineTo(3.5, 0); s.lineTo(3.5, 3.42); s.absarc(0, 3.42, 3.5, 0, Math.PI, false); s.lineTo(-3.5, 0); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 1.04, bevelEnabled: false }).translate(0, 0, -0.52); }), C.gun, 0, 0, 0, { r: [0, Math.PI / 2, 0], f: 'metal' }); for (const s of [-1, 1]) { b.add(F.form('vc-archring', () => new THREE.TorusGeometry(3.52, 0.16, 8, 48, Math.PI)), C.gold, s * 0.54, 3.42, 0, { r: [0, Math.PI / 2, 0], f: 'metal' }); for (const z of [-3.52, 3.52]) gold(b, 0.24, 3.42, 0.24, s * 0.54, 1.71, z); } gold(b, 1.1, 0.04, 7, 0, 0.02, 0, { c: 0 }); for (let i = 0; i < 17; i++) { const a = (i / 16) * Math.PI; bulb(b, i % 2 ? C.lamp : C.red, 2.4, 0.07, -0.64, 3.42 + Math.sin(a) * 3.76, Math.cos(a) * 3.76); } }));
  door.add(model(8, 0.95, (b) => { b.cyl(R - 0.28, R - 0.28, 0.7, C.steel, 0, 0, 0, { r: Z90, seg: 48, c: 0.12, f: 'metal' }); for (const [r, w, c] of [[R - 0.32, 0.2, C.gold], [2.5, 0.12, C.gold], [1.3, 0.1, C.brass]] as const) for (const s of [-1, 1]) b.add(torus(r, w, 48, 8), c, s * 0.36, 0, 0, { r: [0, Math.PI / 2, 0], f: 'metal' }); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; for (const s of [-1, 1]) b.puff(0.2, 0.34, 0.34, C.gold, s * 0.38, Math.cos(a) * 2.98, Math.sin(a) * 2.98, { p: 2.2, seg: 3, f: 'metal' }); } for (let i = 0; i < 8; i++) { const a = i * 0.785; b.in(-0.4, 0, 0, [a, 0, 0], () => b.box(0.14, 1.1, 0.4, C.gun, 0, 1.9, 0, { c: 0.05, f: 'metal' })); } b.in(-0.38, -1.88, 0, [0, -Math.PI / 2, 0], () => tag(b, 'badge', 0.9, 0, 0, 0.12)); }), wheel, bolts);
  wheel.position.x = -0.62; wheel.add(model(3, 1, (b) => { b.add(torus(1.05, 0.1, 36, 8), C.gold, 0, 0, 0, { r: [0, Math.PI / 2, 0], f: 'metal' }); for (let i = 0; i < 5; i++) b.in(0, 0, 0, [i * 1.2566, 0, 0], () => { b.cyl(0.06, 0.08, 1.25, C.gold, 0, 0.62, 0, { seg: 8, f: 'metal' }); b.puff(0.2, 0.2, 0.2, C.rose, 0, 1.27, 0, { p: 2, seg: 3, f: 'gloss' }); }); b.cyl(0.28, 0.34, 0.5, C.brass, 0.1, 0, 0, { r: Z90, seg: 18, f: 'metal' }); })); bolts.add(model(8, 1, (b) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; b.in(0, 0, 0, [a, 0, 0], () => b.cyl(0.14, 0.14, 0.7, C.gold, 0, R - 0.36, 0, { seg: 10, f: 'metal' })); } }));
  // Заслонка под кругом: снизу между кругом и порогом иначе светятся щели.
  const skirt = model(4, 0.9, (b) => { b.box(0.3, 3.5, 7, C.gun, 0.12, 1.75, 0, { c: 0.02, f: 'metal' }); gold(b, 0.34, 0.1, 7, 0.12, 0.3, 0); }); root.add(skirt);
  let q = -1, said = 0;
  return { root, update(dt, _t, k) { const on = k > 0.02; if (q < 0) q = on ? 4 : 0; q = on ? Math.min(4, q + dt) : Math.max(0, q - dt * 2); const spin = ease.inOut(clamp01(q / 1.1)), roll = ease.inOut(clamp01((q - 1.1) / 2.2)); wheel.rotation.x = spin * 9; skirt.position.y = -3.7 * ease.inOut(clamp01((q - 0.6) / 1.2)); skirt.visible = q < 1.8; bolts.scale.set(1, 1 - 0.13 * spin, 1 - 0.13 * spin); door.position.z = roll * 7.1; door.rotation.x = (roll * 7.1) / R; root.getWorldPosition(V); if (on && q > 0.02 && !said) { said = 1; scene.audio.play('lever', { at: [V.x, V.y + 3, V.z], vol: 1, pitch: 0.5 }); } if (said === 1 && q > 1.1) { said = 2; scene.audio.play('gate', { at: [V.x, V.y + 3, V.z], vol: 1, pitch: 0.55 }); scene.shake([V.x, V.y, V.z], 0.5); } if (!on) said = 0; if (roll > 0 && roll < 1 && dt > 0) scene.audio.loop('machine', 'vc-vault', { at: [V.x, V.y + 2, V.z], vol: 0.8, pitch: 0.6 }); } };
};

// ───────────────────────── Колонны поддержки ─────────────────────────
const DRUMS = 6, DH = 15 / DRUMS;
const PILLAR_PLAN: readonly Bone[] = Array.from({ length: DRUMS }, (_, i): Bone => ({ at: [0, i * DH, 0], make(b) {
  const w = PILLAR * 2 - 0.1; b.box(w, DH, w, i === 0 || i === DRUMS - 1 ? C.emer : C.cream, 0, DH / 2, 0, { c: 0.16, f: 'gloss' }); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { gold(b, 0.12, DH - 0.4, 0.08, -1.05 + k * 0.7, DH / 2, s * (w / 2)); gold(b, 0.08, DH - 0.4, 0.12, s * (w / 2), DH / 2, -1.05 + k * 0.7); } gold(b, w + 0.16, 0.16, w + 0.16, 0, 0.08, 0); if (i === 1 || i === 3) for (let k = 0; k < 4; k++) b.in(0, DH / 2, 0, [0, k * Math.PI / 2, 0], () => { b.box(w, 0.8, 0.12, C.ink, 0, 0, w / 2 + 0.05, { c: 0.02 }); b.lamp(F.box(w - 0.2, 0.05, 0.03, 0), C.green, 2.6, 0, 0.32, w / 2 + 0.12); b.lamp(F.box(w - 0.2, 0.05, 0.03, 0), C.green, 2.6, 0, -0.32, w / 2 + 0.12); for (let q = 0; q < 3; q++) b.add(F.form('vc-up', () => new THREE.ConeGeometry(0.2, 0.34, 3)), C.leaf, -0.8 + q * 0.8, 0, w / 2 + 0.13, { s: [1, 1, 0.3], f: 'gloss' }); });
} }));
const pillar: Make = ({ scene }) => {
  const root = new THREE.Group(), b = rig(root, 'vc-pillar', 15, () => PILLAR_PLAN, 0.8), v = b.map(() => new THREE.Vector3()), w = b.map(() => new THREE.Vector3()); let state = -1, t0 = 0, rise = 1;
  return { root, update(dt, t, k) {
    const down = k > 0.05 ? 1 : 0;
    if (state < 0) { state = down; if (down) t0 = 99; } if (down !== state) { state = down; if (down) { t0 = 0; b.forEach((o, i) => { o.position.set(0, i * DH, 0); o.rotation.set(0, 0, 0); v[i]!.set((Math.random() - 0.5) * 7, 1 + i * 0.7, (Math.random() - 0.5) * 7); w[i]!.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(3.4); }); } else { rise = 0; root.getWorldPosition(V); scene.audio.play('lift', { at: [V.x, V.y + 1, V.z], vol: 1, pitch: 0.6 }); } }
    if (!down) { rise = Math.min(1, rise + dt / 1.4); const q = ease.back(clamp01(rise)); b.forEach((o, i) => { o.position.set(0, i * DH - 15.4 * (1 - q), 0); o.rotation.set(0, 0, 0); }); root.visible = true; return; }
    // Барабаны валятся врассыпную, потом тонут в полу: обломков, о которые спотыкаются, не остаётся.
    t0 += dt; root.visible = t0 < 5; if (!root.visible) return; b.forEach((o, i) => { v[i]!.y -= 17 * dt; o.position.addScaledVector(v[i]!, dt); o.rotation.x += w[i]!.x * dt; o.rotation.z += w[i]!.z * dt; const floor = 0.4 - Math.max(0, t0 - 2.4) * 1.6; if (o.position.y < floor) { o.position.y = floor; if (v[i]!.y < -4) { root.getWorldPosition(V); scene.fx.explosion('chunk', [V.x + o.position.x, V.y + 0.3, V.z + o.position.z], [0, 1, 0]); scene.audio.play('slam', { at: [V.x, V.y, V.z], vol: 0.5, pitch: 0.8 + i * 0.06 }); } v[i]!.y *= -0.2; v[i]!.x *= 0.5; v[i]!.z *= 0.5; w[i]!.multiplyScalar(0.3); } }); void t;
  } };
};

// ───────────────────────── Трибуна, тормоз, знаки, гарпун ─────────────────────────
const lectern: Make = () => {
  const root = new THREE.Group(), ring = beacon(0.9, C.lamp, 5), btn = piece(root, 'vc-clicker', 1, (b) => { b.puff(0.3, 0.16, 0.3, C.red, 0, 0, 0, { p: 2.5, seg: 4, f: 'gloss' }); b.lamp(torus(0.17, 0.02, 24, 5), C.red, 2.6, 0, -0.03, 0, { r: X90 }); }, 1); root.add(model(1.7, 0.6, (b) => { b.add(F.sideProfile([[-0.36, 0], [0.36, 0], [0.26, 0.2], [0.28, 1.02], [0.42, 1.16], [-0.34, 1.34], [-0.26, 1.0], [-0.28, 0.2]], 0.92, 0.03), C.walnut, 0, 0, 0, { f: 'gloss' }); gold(b, 1.0, 0.09, 0.8, 0, 0.045, 0); b.in(0, 1.26, 0.04, [0.23, 0, 0], () => gold(b, 1.06, 0.04, 0.84, 0, 0, 0)); b.in(0, 0.34, -0.3, [0, Math.PI, 0], () => { sunburst(b, 9, 0.08, 0.62, 1.7, 0, 0, 0, C.gold, 0.04); }); for (const x of [-0.34, 0.34]) { b.tube([[x, 1.3, -0.2], [x, 1.56, -0.22], [x * 0.7, 1.66, -0.02]], 0.016, C.steel, { seg: 8, rad: 5, f: 'metal' }); b.puff(0.09, 0.09, 0.16, C.ink, x * 0.68, 1.66, 0.04, { p: 2.3, seg: 3 }); } }), ring.root);
  return { root, update(_dt, t, k) { btn.position.set(0, 1.36 - 0.05 * (k > 0.12 && k < 0.98 ? 1 : 0), 0.06); ring.set(wants(k), t); } };
};
const num = (id: string) => Number(id.slice(-1));
/** Стояночный тормоз казино: рычаг в два метра, шкала, искры из-под колодок. */
const brake: Make = ({ id, scene }) => {
  const n = num(id), st = stateOf(scene), root = new THREE.Group(), ring = beacon(1.2, C.red, 7); let done = false, pull = 0;
  root.add(model(2.4, 0.6, (b) => { b.box(1.7, 0.3, 1.2, C.black, 0, 0.15, -0.1, { c: 0.06, f: 'gloss' }); gold(b, 1.76, 0.07, 1.26, 0, 0.3, -0.1); for (const s of [-1, 1]) b.box(0.16, 1.1, 0.8, C.wine, s * 0.42, 0.85, -0.1, { c: 0.05, f: 'gloss' }); b.cyl(0.24, 0.24, 1.1, C.gold, 0, 1.1, -0.1, { r: Z90, seg: 18, f: 'metal' }); for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.225; b.lamp(F.box(0.05, 0.05, 0.05, 0), i > 5 ? C.green : i > 2 ? C.lamp : C.red, 2, 0.53, 1.1 + Math.cos(a) * 0.62, -0.1 + Math.sin(a) * 0.62); } b.in(0, 0.3, 0.52, [-0.3, 0, 0], () => tag(b, 'brake', 1.1, 0, 0.12, 0.02)); }), ring.root);
  const lever = piece(root, 'vc-brake', 2.4, (b) => { b.box(0.16, 2.0, 0.2, C.steel, 0, 0.95, 0, { c: 0.04, f: 'metal' }); b.cyl(0.13, 0.13, 0.7, C.rose, 0, 2.0, 0, { r: Z90, seg: 14, f: 'gloss' }); for (const x of [-0.36, 0.36]) b.puff(0.2, 0.3, 0.3, C.gold, x, 2.0, 0, { p: 2.2, seg: 3, f: 'metal' }); }, 1); lever.position.set(0, 1.1, -0.1);
  return { root, update(dt, t, k) { const q = st.crank.get(n) ?? 0; done = q >= 1; pull = damp(pull, q, 9, dt); lever.rotation.x = -0.75 + pull * 1.6; ring.set(wants(k) || (k >= 0.985 && !done), t); if (k > 0.98 && !done && dt > 0) { root.getWorldPosition(V); scene.audio.loop('machine', `vc-brake${n}`, { at: [V.x, V.y + 1, V.z], vol: 0.8, pitch: 1.4 - q * 0.6 }); if (Math.random() < dt * 24) scene.fx.trail('bolt', V.add(new THREE.Vector3((Math.random() - 0.5) * 2, 0.2, (Math.random() - 0.5) * 2)), 0.1); } } };
};
/** Кнопка-постамент со знаком: крутящаяся табличка. */
const key: Make = ({ id, scene }) => {
  const n = num(id), st = stateOf(scene), root = new THREE.Group(), cap = piece(root, `vc-key${n}`, 1, (b) => { b.box(0.56, 0.56, 0.16, C.gold, 0, 0, 0, { c: 0.05, f: 'metal' }); tag(b, `key${n}`, 0.47, 0, 0, 0.084); }, 1), lampOn = new THREE.Mesh(torus(0.36, 0.03, 28, 5), new THREE.MeshBasicMaterial({ color: '#38f0a0', toneMapped: false })), s = new Spring(0, 200, 12);
  root.add(model(1.4, 0.6, (b) => { b.cyl(0.34, 0.4, 0.1, C.gold, 0, 0.05, 0, { seg: 20, f: 'metal' }); b.cyl(0.2, 0.28, 0.9, C.emer, 0, 0.5, 0, { seg: 16, f: 'gloss' }); hoop(b, 0.22, 0.035, C.gold, 0, 0.94, 0, { r: X90 }); b.in(0, 0.2, 0.25, [-0.09, 0, 0], () => sunburst(b, 5, 0.04, 0.5, 1.0, 0, 0, 0, C.gold, 0.03)); }), lampOn); lampOn.position.set(0, 1.3, 0.02); let was = 0;
  return { root, update(dt, t, k) { const got = st.code.slice(0, st.got).includes(n), bad = st.nope > st.t; if (k >= 0.99 && was < 0.99) s.kick(-3); was = k; cap.position.set(0, 1.3, 0.05 + s.update(got ? -0.07 : 0, dt)); cap.rotation.set(-0.18, 0, bad ? Math.sin(t * 50) * 0.08 : 0); const m = lampOn.material as THREE.MeshBasicMaterial; m.color.set(got ? '#38f0a0' : bad ? '#ff3a4a' : k > 0.05 ? '#ffcf6a' : '#5a4a50'); lampOn.rotation.x = -0.18; } };
};
/** Гарпун «Реальность»: баллиста, которую целят в капитализацию. */
const harpoon: Make = ({ id, scene }) => {
  const n = num(id), st = stateOf(scene), root = new THREE.Group(), ring = beacon(1.4, '#ff5a4a', 11), arm = new THREE.Group(), bolt = new THREE.Group(); let q = 0;
  root.add(model(3, 0.6, (b) => { b.cyl(1.0, 1.15, 0.24, C.black, 0, 0.12, 0, { seg: 26, f: 'gloss' }); hoop(b, 1.05, 0.07, C.gold, 0, 0.24, 0, { r: X90 }, 32); turn(b, [[0.6, 0.2], [0.34, 0.5], [0.28, 1.0], [0.44, 1.3], [0.001, 1.34]], C.wine, 0, 0, 0, { seg: 20, f: 'gloss' }); for (const s of [-1, 1]) b.box(0.12, 0.9, 0.5, C.gold, s * 0.4, 1.7, 0, { c: 0.04, f: 'metal' }); b.in(0, 0.72, 0.62, [-0.25, 0, 0], () => tag(b, 'reality', 1.3, 0, 0, 0)); }), arm, ring.root); arm.position.y = 2.1;
  arm.add(model(2, 1, (b) => { b.box(0.44, 0.4, 2.6, C.gun, 0, 0, 0.1, { c: 0.08, f: 'metal' }); for (const s of [-1, 1]) { b.tube([[0, 0, 1.1], [s * 0.8, 0.05, 1.15], [s * 1.5, 0.05, 0.7], [s * 1.8, 0.05, 0.1]], 0.1, C.gold, { seg: 12, rad: 8, f: 'metal' }); b.tube([[s * 1.8, 0.05, 0.1], [0, 0.22, -0.7]], 0.02, C.white, { seg: 2, rad: 4 }); } for (const z of [-0.9, 0.9]) hoop(b, 0.3, 0.06, C.rose, 0, 0, z, {}, 18); b.puff(0.4, 0.4, 0.3, C.red, 0, 0.36, -0.9, { p: 2.3, seg: 3, f: 'gloss' }); }), bolt); bolt.add(model(1, 1, (b) => { b.cyl(0.07, 0.07, 2.6, C.steel, 0, 0.28, 0.6, { r: X90, seg: 10, f: 'metal' }); b.add(F.form('vc-spear', () => new THREE.ConeGeometry(0.24, 0.9, 6)), C.red, 0, 0.28, 2.2, { r: X90, f: 'gloss' }); for (const a of [0, 2.09, 4.19]) b.in(0, 0.28, -0.6, [0, 0, a], () => b.box(0.04, 0.4, 0.5, C.rose, 0, 0.22, 0, { c: 0 })); }));
  return { root, update(dt, t, k) { const held = k >= 0.985, gone = (st.ropes >> n) & 1; q = damp(q, st.crank.get(10 + n) ?? 0, 9, dt); arm.rotation.set(-0.5 + Math.sin(t * 0.8) * 0.02, Math.sin(t * 0.5 + n) * 0.12 * (held ? 0.2 : 1), 0); bolt.visible = !gone; bolt.position.z = -0.9 * q; if (held && !gone) arm.position.x = Math.sin(t * 44) * 0.012 * q; ring.set((wants(k) || held) && !gone, t); if (held && !gone && dt > 0) { root.getWorldPosition(V); scene.audio.loop('machine', `vc-hook${n}`, { at: [V.x, V.y + 2, V.z], vol: 0.7, pitch: 0.8 + q }); } } };
};

// ───────────────────────── Шарик и едущая сцена ─────────────────────────
const ball: Make = ({ scene }) => {
  const root = new THREE.Group(), R = 1.12, m = new THREE.Mesh(new THREE.SphereGeometry(R, 30, 20), new THREE.MeshStandardMaterial({ roughness: 0.18, map: canvasTexture(512, 256, (g, w, h) => { fill(g, '#fff4dc', 0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(180,140,90,.16)'; g.lineWidth = 2; g.beginPath(); const x = (i * 97) % w; g.moveTo(x, 0); g.bezierCurveTo(x + 30, 80, x - 30, 160, x + 20, h); g.stroke(); } for (const x of [128, 384]) { for (const s of [-1, 1]) dot(g, x + s * 26, 104, 12, INK); g.strokeStyle = INK; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.arc(x, 122, 34, 0.3, 2.84); g.stroke(); line(g, [[x - 48, 80], [x - 14, 92]], INK, 8); line(g, [[x + 48, 80], [x + 14, 92]], INK, 8); } fill(g, '#d8405e', 0, 178, w, 12); fill(g, '#f3bf50', 0, 192, w, 6); }) }));
  m.castShadow = m.receiveShadow = true; m.position.y = R; root.add(m); const last = new THREE.Vector3(NaN, 0, 0), axis = new THREE.Vector3(), Q = new THREE.Quaternion(); let gone = 0;
  return { root, update(dt, _t, k) { const p = root.position; if (Number.isNaN(last.x)) last.copy(p); const dx = p.x - last.x, dz = p.z - last.z, d = Math.hypot(dx, dz); if (d > 1e-5 && d < 3) { axis.set(dz / d, 0, -dx / d); m.quaternion.premultiply(Q.setFromAxisAngle(axis, d / R)); } last.copy(p); gone = damp(gone, k > 0.5 ? 0 : 1, 3, dt); m.scale.setScalar(Math.max(0.001, 1 - gone)); m.visible = gone < 0.98; if (k > 0.5 && dt > 0) scene.audio.loop('machine', 'vc-ball', { at: [p.x, p.y + 1, p.z], vol: 0.7, pitch: 0.45 }); } };
};
let chevrons: THREE.CanvasTexture | null = null;
const pivot: Make = ({ id }) => {
  chevrons ??= (() => { const t = canvasTexture(256, 256, (g) => { g.strokeStyle = '#ffd98a'; g.lineWidth = 34; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(70, 20); g.lineTo(176, 128); g.lineTo(70, 236); g.stroke(); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const W = 21.2, D = 16.6, dir = id === 'b_left' ? -1 : 1, map = chevrons.clone(); map.needsUpdate = true; map.repeat.set((W / 2.6) * dir, D / 2.6); const mat = new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), m = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), mat), root = new THREE.Group(); m.position.y = 0.03; m.renderOrder = 2; root.add(m);
  return { root, update(dt, _t, k) { mat.opacity = damp(mat.opacity, k > 0.5 ? 0.75 : 0, 8, dt); m.visible = mat.opacity > 0.01; map.offset.x -= (dt * 2.1) / 2.6; } };
};

export const VC_MACHINES: NonNullable<LevelClient['machines']> = { 'flow:none': none, pivot: inRoom(pivot), chandelier: inRoom(chandelier), case: inRoom(showcase), vault, pillar: inRoom(pillar), tie, facecontrol: inRoom(facecontrol), lectern: inRoom(lectern), brake: inRoom(brake), sign: inRoom(key), harpoon: inRoom(harpoon), ball: inRoom(ball) };
