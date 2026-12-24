/** Свои механизмы этажей HR: трубы пневмопочты, исполинский стол, плиты паркета, телефоны, личное дело и сканер. */
import * as THREE from 'three';
import { MOVE } from '../../../../shared/config';
import { DESK, OFFICE, SLAB } from '../../../../shared/story/levels/hr/plan';
import { canvasTexture, clamp01, damp } from '../../../gfx/kit';
import { Builder, glass, instantiate } from '../../../world/props/build';
import * as F from '../../../world/props/forms';
import { skinMaterial, skinScale } from '../../../world/surfaces';
import type { LevelClient } from '../../contracts';
import { BACK, C, UP, X90, Z90, neonSmile, raw, ringForm, tag } from './props/kit';
import { GROWN } from './boss/paint';
import { STATE } from './state';

type Make = NonNullable<LevelClient['machines']>[string];
const model = (height: number, base: number, make: (b: Builder) => void) => { const b = new Builder(height, base); make(b); return instantiate(b.bake()); };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), K = new THREE.Color();

// ───────────────────────── Пневмопочта ─────────────────────────
const TUBE_R = 1.25, pipeGlass = glass('#c9fff0', 0.13, 0.04); pipeGlass.side = THREE.DoubleSide;
let ringMat: THREE.MeshBasicMaterial | undefined;
/** Стеклянная труба идёт ровно по дуге полёта: пассажир летит внутри неё. */
const tube: Make = ({ id, scene }) => {
  const pad = scene.world.pads.find((p) => p.def.id === id); if (!pad) throw new Error(`HR_TUBE_UNKNOWN: трубы «${id}» на карте нет`);
  const { def, v, t: T } = pad, root = new THREE.Group(), at = (t: number, out = new THREE.Vector3()) => out.set(v[0] * t, 0.95 + v[1] * t - (MOVE.gravity * t * t) / 2, v[2] * t), from = 0.13, to = T - 0.1;
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 22 }, (_, i) => at(from + ((to - from) * i) / 21))), long = curve.getLength(), n = Math.max(6, Math.round(long / 2.1));
  const pipe = new THREE.Mesh(new THREE.TubeGeometry(curve, 44, TUBE_R, 18, false), pipeGlass); pipe.renderOrder = 6; root.add(pipe);
  // Кольца: по ним бежит свет в сторону полёта.
  ringMat ??= new THREE.MeshBasicMaterial({ toneMapped: false }); const rings = new THREE.InstancedMesh(ringForm(TUBE_R + 0.03, 0.055, 32, 5), ringMat, n), way = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < n; i++) { const k = i / (n - 1); curve.getPointAt(k, V); curve.getTangentAt(k, way); rings.setMatrixAt(i, M.compose(V, Q.setFromUnitVectors(Z, way), S.setScalar(i === 0 || i === n - 1 ? 1.16 : 1))); rings.setColorAt(i, K.set('#fff')); }
  root.add(rings);
  const R = def.hx, yaw = Math.atan2(-v[0], -v[2]);
  root.add(model(2.6, 0.7, (b) => {
    // Станция: диск вровень с полом, рёбра жёсткости, воротник.
    b.cyl(R * 1.5, R * 1.56, 0.05, C.plum, 0, 0.012, 0, { seg: 32, c: 0.015 }); b.cyl(R * 1.18, R * 1.18, 0.03, C.white, 0, 0.035, 0, { seg: 32, f: 'gloss', c: 0.008 }); b.add(ringForm(R * 1.3, 0.05, 36, 6), C.gold, 0, 0.05, 0, { r: X90, f: 'metal' });
    b.in(0, 0, 0, [0, yaw, 0], () => { for (const [x, z] of [[1.42, 0.5], [-1.42, 0.5], [0, 1.5]] as const) { b.tube([[x, 0.02, z], [x * 1.12, 1.1, z * 1.1], [x * 0.92, 2.2, z * 0.85 - 0.3]], 0.075, C.pink, { seg: 10, rad: 7 }); b.cyl(0.15, 0.17, 0.1, C.plum, x, 0.06, z, { seg: 12 }); } tag(b, 'folder', 0.4, 0, 1.25, 1.72); tag(b, 's0', 0.9, 0, 1.75, 1.66, [-0.12, 0, 0]);
      for (let i = 0; i < 3; i++) b.box(0.62 - i * 0.12, 0.012, 0.1, C.hot, 0, 0.055, 0.3 - i * 0.28, { r: [0, 0, 0], c: 0 }); });
  }));
  const goal = model(1, 1, (b) => { b.lamp(ringForm(1.15, 0.045, 40, 4), C.neonMint, 2.2, 0, 0, 0, { r: X90 }); b.lamp(ringForm(0.7, 0.03, 32, 4), C.neonMint, 2.2, 0, 0, 0, { r: X90 }); }); goal.position.set(def.to[0] - def.x, def.to[1] - def.y + 0.02, def.to[2] - def.z); root.add(goal);
  const suck = new THREE.Mesh(new THREE.CylinderGeometry(TUBE_R * 0.92, R * 1.25, 2.2, 28, 1, true), new THREE.MeshBasicMaterial({ map: windTexture(), color: '#8ff2da', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })); suck.position.y = 1.1; suck.renderOrder = 7; root.add(suck);
  const wind = suck.material as THREE.MeshBasicMaterial, on = new THREE.Color('#3cecc4').multiplyScalar(2.2), hot = new THREE.Color('#ffffff').multiplyScalar(2.4), off = new THREE.Color('#7a4a72');
  return { root, update(_dt, t, k) {
    for (let i = 0; i < n; i++) { const w = Math.max(0, 1 - Math.abs((((t * 1.5 - i / n) % 1) + 1) % 1 - 0.5) * 7); K.copy(off).lerp(on, k * 0.75).lerp(hot, w * k); rings.setColorAt(i, K); } rings.instanceColor!.needsUpdate = true;
    goal.visible = k > 0.5; goal.scale.setScalar(1 + Math.sin(t * 4) * 0.05); wind.opacity = 0.55 * k; suck.visible = k > 0.02; windTexture().offset.set(t * 0.35, -t * 1.7);
  } };
};
let windMap: THREE.CanvasTexture | undefined;
function windTexture(): THREE.CanvasTexture {
  if (!windMap) { windMap = canvasTexture(256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = (i * 97) % w, y = (i * 53) % h, l = 60 + ((i * 31) % 90), q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; for (const o of [0, -h]) { g.save(); g.translate(0, o); g.fillRect(x, y, 2 + (i % 3), l); g.restore(); } } }); windMap.wrapS = windMap.wrapT = THREE.RepeatWrapping; }
  return windMap;
}

// ───────────────────────── Стол ─────────────────────────
/** Столешница со всем хозяйством; когда ворота «открываются», улетает через зал и застревает в стене высоко над дверью. */
const desk: Make = ({ scene }) => {
  // Мелочь на столе расставлена для стола 19×4,4 м; сам он вырос вместе с хозяйкой.
  const root = new THREE.Group(), body = new THREE.Group(), W = (DESK.x1 - DESK.x0 + 1.2) / GROWN, L = (DESK.z1 - DESK.z0 + 0.8) / GROWN, Y0 = 0.5 - 0.25 * GROWN; root.add(body); body.scale.setScalar(GROWN); body.position.y = Y0;
  body.add(model(6, 0.8, (b) => {
    b.plate(L, 0.5, W, 0.9, '#8c2443', 0, 0, 0, { r: [0, Math.PI / 2, 0], c: 0.08, f: 'gloss' }); b.plate(L - 0.7, 0.03, W - 0.7, 0.7, '#a83556', 0, 0.255, 0, { r: [0, Math.PI / 2, 0], f: 'gloss' }); b.plate(L - 1.6, 0.03, W - 1.6, 0.5, '#3f6f5c', 0, 0.27, 0, { r: [0, Math.PI / 2, 0], f: 'soft' });
    b.lamp(F.box(0.05, 0.07, L - 2, 0), '#ffb45a', 2.2, -W / 2 - 0.01, -0.02, 0); for (const s of [-1, 1]) b.box(W * 0.96, 0.1, 0.1, C.gold, 0, -0.1, s * (L / 2 + 0.01), { c: 0.03, f: 'metal' });
    // Табличка, стопки приговоров, стакан с карандашами в рост человека, лампа, кружка.
    // Табличка висит на цепях под столешницей: на столе она закрыла бы хозяйку.
    b.in(-W / 2 - 0.12, -1.2, 0, [0, -Math.PI / 2, 0], () => { b.box(6.0, 1.56, 0.16, C.gold, 0, 0, 0, { f: 'metal', c: 0.06 }); tag(b, 's5', 5.7, 0, 0, 0.085); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.add(ringForm(0.07, 0.022, 12, 6), C.gold, s * 2.6, 0.84 + i * 0.1, 0, { r: [0, i % 2 ? Math.PI / 2 : 0, 0], f: 'metal' }); });
    for (const [x, z, n, a] of [[0.6, -6.6, 16, 0.1], [-0.8, -7.7, 9, -0.2], [1.0, 6.4, 12, 0.3]] as const) for (let i = 0; i < n; i++) b.box(1.5, 0.12, 2.0, i % 3 ? C.paper : C.pink, x + Math.sin(i * 2.1) * 0.06, 0.36 + i * 0.125, z + Math.cos(i * 1.7) * 0.06, { r: [0, a + Math.sin(i * 3.3) * 0.08, 0], c: 0.01 });
    b.in(0.6, 0.36 + 16 * 0.125, -6.6, [0, -1.4, 0], () => tag(b, 'refused', 1.35, 0, 0.0, 0, UP));
    b.cyl(0.66, 0.56, 1.7, C.mint, -0.9, 1.12, 7.8, { seg: 24, f: 'gloss' }); b.in(-1.58, 1.15, 7.8, [0, -Math.PI / 2, 0], () => neonSmile(b, 0.4, 0, 0, 0.02, C.hot, 1.6)); for (let i = 0; i < 6; i++) { const a = i * 1.05; b.in(-0.9 + Math.cos(a) * 0.3, 2.2, 7.8 + Math.sin(a) * 0.3, [Math.sin(a) * 0.16, 0, -Math.cos(a) * 0.16], () => { b.cyl(0.11, 0.11, 2.2, [C.hot, C.gold, C.teal, C.lilac][i % 4]!, 0, 0, 0, { seg: 6 }); b.cyl(0.01, 0.11, 0.34, C.skin, 0, 1.27, 0, { seg: 6 }); b.cyl(0.12, 0.12, 0.2, C.blush, 0, -1.1, 0, { seg: 6 }); }); }
    b.cyl(0.62, 0.56, 1.15, C.white, 0.9, 0.85, 3.9, { seg: 26, f: 'gloss' }); b.add(ringForm(0.34, 0.1, 18, 8), C.white, 0.9, 0.85, 4.65, { r: [0, Math.PI / 2, 0], f: 'gloss' }); b.in(0.27, 0.85, 3.9, [0, -Math.PI / 2, 0], () => tag(b, 'gift0', 0.9, 0, 0, 0.02)); b.cyl(0.54, 0.54, 0.03, '#5a2f1c', 0.9, 1.38, 3.9, { seg: 24 });
    b.cyl(0.5, 0.56, 0.12, C.gold, 1.2, 0.34, -3.6, { seg: 22, f: 'metal' }); b.tube([[1.2, 0.36, -3.6], [1.4, 1.8, -3.6], [0.9, 3.0, -3.5], [0.1, 3.3, -3.2]], 0.09, C.gold, { seg: 18, rad: 8, f: 'metal' }); b.add(F.turn([[0.16, 0.5], [0.3, 0.42], [0.85, 0], [0.8, -0.02], [0.26, 0.36], [0.001, 0.4]], 24), C.hot, 0, 2.98, -3.15, { r: [0.1, 0, 0.25], f: 'gloss' }); b.lamp(F.puff(0.5, 0.5, 0.5, 2.05, 3), '#ffe0a8', 1.8, 0, 3.0, -3.15);
    b.in(-0.6, 0.29, 0.6, [0, 1.3, 0], () => { tag(b, 'resume', 2.0, 0, 0.0, 0, UP); });
  }));
  let T = -1; const spin = new THREE.Euler();
  return { root, update(dt, _t, k) {
    if (k <= 0) { T = -1; body.position.set(0, Y0, 0); body.rotation.set(0, 0, 0); return; }
    if (T < 0) { T = k > 0.99 ? 9 : 0; }
    const was = T; T += dt; const q = clamp01(T / 1.55), x = -((DESK.x0 + DESK.x1) / 2 - OFFICE.x0 - 1.5) * q, y = Y0 + Math.sin(q * Math.PI) * 6 + q * 13.5;
    body.position.set(x, y, -q * 1.5); spin.set(q * 0.16, q * 0.1, q * (Math.PI * 2 + 1.2)); if (T > 1.55) { const w = Math.exp(-(T - 1.55) * 4) * Math.sin((T - 1.55) * 30) * 0.08; spin.z += w; } body.rotation.copy(spin);
    if (was < 1.55 && T >= 1.55 && was < 5) { root.updateWorldMatrix(true, false); const p = body.getWorldPosition(V); scene.shake([p.x, p.y, p.z], 1); scene.audio.play('slam', { at: [p.x, p.y, p.z], vol: 1, pitch: 0.7 }); scene.physics.debris('paper', [p.x + 2, p.y, p.z], [6, 2, 0], 14); for (let i = -2; i < 3; i++) scene.fx.burst('land', new THREE.Vector3(p.x + 1.5, p.y - 1, p.z + i * 3), '#ffd6e2'); }
  } };
};

// ───────────────────────── Плиты пола ─────────────────────────
let crackMap: THREE.CanvasTexture | undefined;
const cracks = () => (crackMap ??= canvasTexture(512, 512, (g, w) => { g.clearRect(0, 0, w, w); g.lineCap = 'round'; for (let i = 0; i < 15; i++) { let a = (i / 15) * 6.283 + (i % 3) * 0.2, x = 256 + Math.cos(a) * 10, y = 256 + Math.sin(a) * 10; for (let k = 0; k < 9; k++) { const nx = x + Math.cos(a) * 32, ny = y + Math.sin(a) * 32; g.strokeStyle = 'rgba(24,4,24,.95)'; g.lineWidth = 11 - k; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); g.strokeStyle = 'rgba(255,120,80,.9)'; g.lineWidth = Math.max(1, 4 - k * 0.4); g.stroke(); x = nx; y = ny; a += Math.sin(i * 7.3 + k * 2.9) * 0.6; } } }));
/** Кусок паркета 7×7: золотая рамка, трещины по команде сценария, снизу — балки. */
const slab: Make = ({ id }) => {
  const root = new THREE.Group(), n = Number(id.slice(-1)), g = new THREE.BoxGeometry(SLAB * 2 - 0.002, 0.5, SLAB * 2 - 0.002), sc = skinScale('hr:parquet'), uv = g.getAttribute('uv') as THREE.BufferAttribute, pos = g.getAttribute('position'), nor = g.getAttribute('normal'), col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { const flat = Math.abs(nor.getY(i)) > 0.5; uv.setXY(i, pos.getX(i) / sc.u, flat ? pos.getZ(i) / sc.v : pos.getY(i) / sc.v); const l = flat ? (nor.getY(i) > 0 ? 0.92 : 0.3) : 0.5; col.set([l, l * 0.9, l * 0.92], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const top = new THREE.Mesh(g, skinMaterial('hr:parquet')); top.position.y = -0.25; top.receiveShadow = true; root.add(top);
  root.add(model(1, 0.8, (b) => { for (const s of [-1, 1]) { b.box(SLAB * 2 - 0.3, 0.012, 0.14, C.gold, 0, 0.004, s * (SLAB - 0.25), { c: 0, f: 'metal' }); b.box(0.14, 0.012, SLAB * 2 - 0.3, C.gold, s * (SLAB - 0.25), 0.004, 0, { c: 0, f: 'metal' }); b.box(0.3, 0.4, SLAB * 2 - 0.4, C.plum, s * 1.8, -0.7, 0, { c: 0.05 }); } b.box(SLAB * 2 - 0.4, 0.3, 0.3, C.plum, 0, -0.9, 0, { c: 0.05 }); }));
  const mat = new THREE.MeshBasicMaterial({ map: cracks(), transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, toneMapped: false }), web = new THREE.Mesh(new THREE.PlaneGeometry(SLAB * 2 - 0.4, SLAB * 2 - 0.4), mat); web.rotation.x = -Math.PI / 2; web.position.y = 0.014; web.renderOrder = 2; root.add(web);
  return { root, update(dt, t) { const at = STATE.crack[n]!, k = at < 0 ? 0 : 1; mat.opacity = damp(mat.opacity, k, 5, dt); web.visible = mat.opacity > 0.01; root.children.forEach((o) => { if (o !== web) o.rotation.z = k * Math.sin(t * 44 + n) * 0.0016; }); } };
};

// ───────────────────────── Телефон Генеральной ─────────────────────────
/** Дисковый телефон-исполин на золотой тумбе: звонит — трясётся и сияет, взяли трубку — висит на проводе. */
const phone: Make = ({ scene }) => {
  const root = new THREE.Group(), set = new THREE.Group(), hand = new THREE.Group(); root.add(set);
  root.add(model(1.2, 0.6, (b) => { b.cyl(0.62, 0.72, 0.12, C.plum, 0, 0.06, -0.1, { seg: 28 }); b.add(F.turn([[0.4, 0.1], [0.3, 0.3], [0.28, 0.6], [0.46, 0.78], [0.52, 0.82], [0.001, 0.82]], 24), C.gold, 0, 0, -0.1, { f: 'metal' }); b.lamp(ringForm(0.66, 0.03, 32, 5), C.neon, 2, 0, 0.13, -0.1, { r: X90 }); }));
  set.position.set(0, 0.82, -0.1);
  set.add(model(1, 0.75, (b) => {
    b.add(F.sideProfile([[-0.42, 0], [0.46, 0], [0.4, 0.16], [0.02, 0.5], [-0.3, 0.52], [-0.4, 0.3]], 0.92, 0.05), C.hot, 0, 0, 0, { f: 'gloss' }); for (const s of [-1, 1]) { b.puff(0.12, 0.16, 0.3, C.gold, s * 0.3, 0.56, -0.12, { p: 3, seg: 2, f: 'metal' }); }
    b.in(0, 0.3, 0.24, [-0.73, 0, 0], () => { b.cyl(0.3, 0.32, 0.05, C.white, 0, 0, 0.01, { r: X90, seg: 30, f: 'gloss' }); b.add(ringForm(0.2, 0.075, 28, 6), C.gold, 0, 0, 0.045, { s: [1, 1, 0.3], f: 'metal' }); for (let i = 0; i < 10; i++) { const a = 0.5 + i * 0.52; b.cyl(0.036, 0.036, 0.02, C.ink, Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.062, { r: X90, seg: 10, c: 0.004 }); } b.cyl(0.09, 0.09, 0.05, C.blush, 0, 0, 0.05, { r: X90, seg: 18 }); tag(b, 'noSmile', 0.13, 0, 0, 0.078); });
  }));
  const receiver = model(1, 0.9, (b) => { b.tube([[-0.46, 0.0, 0], [-0.34, 0.13, 0], [0, 0.17, 0], [0.34, 0.13, 0], [0.46, 0.0, 0]], 0.075, C.rose, { seg: 18, rad: 10, f: 'gloss' }); for (const s of [-1, 1]) { b.cyl(0.16, 0.13, 0.17, C.rose, s * 0.44, -0.05, 0, { seg: 20, f: 'gloss' }); b.cyl(0.14, 0.14, 0.03, C.gold, s * 0.44, -0.145, 0, { seg: 20, f: 'metal' }); } }); hand.add(receiver); hand.position.set(0, 0.74, -0.12); set.add(hand);
  const halo = new THREE.Group(); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(ringForm(1, 0.025, 40, 4), new THREE.MeshBasicMaterial({ color: '#ff4f96', transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = Math.PI / 2; halo.add(m); } halo.position.y = 1.4; root.add(halo);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 14, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#ff5fa2', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })); beam.position.y = 7.4; root.add(beam);
  let beat = 0;
  return { root, update(dt, t, k) {
    const ring = k > 0.05 && k < 0.95 ? 1 : 0, held = k >= 0.95 ? 1 : 0, burst = ring * (Math.sin(t * 3.2) > -0.2 ? 1 : 0.1);
    set.rotation.z = Math.sin(t * 52) * 0.05 * burst; set.position.x = Math.sin(t * 61) * 0.012 * burst; hand.position.set(held * 0.62, 0.74 + burst * (0.05 + Math.abs(Math.sin(t * 26)) * 0.09) + held * 0.42, -0.12 + held * 0.3); hand.rotation.set(0, 0, held * 1.1 + Math.sin(t * 40) * 0.09 * burst);
    halo.visible = beam.visible = ring > 0; halo.children.forEach((o, i) => { const q = (t * 1.1 + i / 3) % 1; o.scale.setScalar(0.5 + q * 2.4); ((o as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - q) * 0.8; });
    if (ring && burst > 0.5 && (beat -= dt) < 0) { beat = 0.62; root.getWorldPosition(V); scene.audio.play('alarm', { at: [V.x, V.y + 1.4, V.z], vol: 0.35, pitch: 1.9 }); }
  } };
};

// ───────────────────────── Личное дело и сканер ─────────────────────────
export const dossierModel = () => model(1, 0.9, (b) => {
  b.box(0.52, 0.66, 0.05, C.pink, 0, 0.36, -0.07, { c: 0.012 }); b.box(0.52, 0.62, 0.05, C.pink, 0, 0.34, 0.08, { c: 0.012, r: [0.05, 0, 0] }); for (let i = 0; i < 6; i++) b.box(0.48, 0.6, 0.012, i % 2 ? C.paper : C.blush, 0.01 * (i % 3), 0.35 + 0.012 * (i % 2), -0.04 + i * 0.019, { c: 0, r: [0.01 * i, 0, 0.012 * (i - 3)] }); tag(b, 'folder', 0.46, 0, 0.345, 0.112, [0.05, 0, 0]); b.box(0.12, 0.05, 0.2, C.gold, 0, 0.69, 0, { c: 0.015, f: 'metal' }); b.tube([[-0.14, 0.66, 0], [-0.1, 0.82, 0], [0.1, 0.82, 0], [0.14, 0.66, 0]], 0.025, C.plum, { seg: 12, rad: 6 });
});
const dossier: Make = () => {
  const root = new THREE.Group(), m = dossierModel(), ring = model(1, 1, (b) => b.lamp(ringForm(0.62, 0.03, 32, 4), C.neonMint, 2.2, 0, 0.03, 0, { r: X90 })); root.add(m, ring);
  return { root, update(dt, t, k) {
    // Для рук носильщика модель ставят один раз, с dt = 0: там она видна всегда и без кольца.
    if (dt === 0) { ring.visible = false; return; }
    // Лежит на постаменте с самого начала, у ног упавшего носильщика — тоже; пропадает, только пока её несут или сдали. Светится, когда можно брать.
    root.visible = k < 0.99; ring.visible = k > 0.01; m.position.y = 0.12 + Math.sin(t * 2) * 0.05; m.rotation.y = t * 0.9; ring.scale.setScalar(1 + Math.sin(t * 4) * 0.08); } };
};
const scanner: Make = () => {
  const root = new THREE.Group(), eye = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.05), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff4f96').multiplyScalar(2.4), toneMapped: false })), inside = dossierModel(); inside.scale.setScalar(0.8); inside.position.set(0, 1.0, 0.02);
  root.add(model(2.8, 0.6, (b) => {
    b.plate(1.7, 0.12, 1.2, 0.25, C.plum, 0, 0.06, 0); b.box(1.3, 0.78, 0.9, C.mint, 0, 0.5, 0, { c: 0.1, f: 'gloss' }); b.box(1.4, 0.1, 1.0, C.white, 0, 0.92, 0, { c: 0.04, f: 'gloss' }); raw(b, 0.7, 0.05, 0.34, C.ink, 0, 0.965, 0.02);
    for (const s of [-1, 1]) { b.box(0.2, 1.5, 0.5, C.white, s * 0.66, 1.65, -0.1, { c: 0.08, f: 'gloss' }); b.lamp(F.box(0.03, 1.2, 0.06, 0), C.neonMint, 2.2, s * 0.545, 1.65, 0.1); } b.puff(1.66, 0.5, 0.66, C.hot, 0, 2.48, -0.1, { p: 4, seg: 4, f: 'gloss' }); tag(b, 'scanTop', 1.2, 0, 2.48, 0.232); neonSmile(b, 0.3, 0, 0.5, 0.46, C.neon, 2.2); b.in(0, 0, 0, BACK, () => tag(b, 'scanTop', 1.2, 0, 2.48, 0.44));
    for (const s of [-1, 1]) b.cyl(0.06, 0.06, 0.1, C.gold, s * 0.52, 0.99, 0.36, { r: Z90, seg: 10, f: 'metal' });
  }), eye, inside); const mat = eye.material as THREE.MeshBasicMaterial, go = new THREE.Color('#4dff9a').multiplyScalar(2.2), wait = new THREE.Color('#ff4f96').multiplyScalar(2.4); let took = 0;
  return { root, update(dt, t, k) { const done = k > 0.95; took = done ? took + dt : 0; inside.visible = done; mat.color.copy(done && took > 1.6 ? go : wait); eye.visible = k > 0.05; eye.position.set(0, 1.65 + Math.sin(t * (done && took < 1.6 ? 9 : 2.2)) * 0.56, 0.16); } };
};

export const HR_MACHINES: NonNullable<LevelClient['machines']> = { tube, desk, slab, phone, dossier, scanner };
