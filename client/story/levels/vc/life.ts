/** Живость казино: колесо, экраны, аквариум с акулами в галстуках, денежный фонтан, лучи прожекторов и бык за стеклом. */
import * as THREE from 'three';
import type { V3 } from '../../../../shared/protocol';
import { BULL } from '../../../../shared/story/levels/vc/mobs';
import { FOUNTAIN, HARPOONS, HEAPS, PIT, PITCH, SHAFT, TANK, WHEEL } from '../../../../shared/story/levels/vc/layout';
import type { WorldView } from '../../../contracts';
import type { LevelLife, LevelScene, MobFrame } from '../../contracts';
import { damp } from '../../../gfx/kit';
import * as F from '../../../world/props/forms';
import { rig, type Bone } from '../../../world/props/factoryKit';
import { BullView } from './bull/view';
import { Coins, Papers } from './coins';
import { Cull, Room, seen } from './cull';
import { C, rod } from './props/kit';
import { Screens } from './screens';
import { stateOf } from './state';
import { Wheel } from './wheel';

const V = new THREE.Vector3();
/** Рыба-инвестор: на вид обычная акула, если не считать галстука. */
const FISH: readonly Bone[] = [
  { at: [0, 0, 0], make(b) { b.puff(0.95, 0.9, 2.4, '#6f8fb0', 0, 0, -0.1, { p: 2.3, seg: 6, f: 'gloss' }); b.puff(0.7, 0.5, 1.9, '#e6eef4', 0, -0.2, -0.2, { p: 2.3, seg: 5, f: 'gloss' }); b.puff(0.5, 0.42, 0.9, '#6f8fb0', 0, 0.08, -1.3, { p: 2.2, seg: 4, f: 'gloss' }); b.add(F.form('vc-dorsal', () => { const s = new THREE.Shape([[-0.5, 0], [0.1, 0.8], [0.34, 0.76], [0.4, 0]].map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }).rotateY(-Math.PI / 2).translate(0.04, 0, 0); }), '#4a688c', 0, 0.36, 0, { f: 'gloss' }); for (const s of [-1, 1]) { b.puff(1.0, 0.09, 0.5, '#4a688c', s * 0.72, -0.18, -0.3, { p: 2.6, seg: 3, f: 'gloss', r: [0, s * 0.5, s * -0.35] }); b.puff(0.15, 0.17, 0.1, C.white, s * 0.3, 0.2, -1.2, { p: 2, seg: 3 }); b.puff(0.08, 0.1, 0.08, C.ink, s * 0.345, 0.2, -1.24, { p: 2, seg: 2 }); } for (let i = 0; i < 7; i++) b.add(F.form('vc-ftooth', () => new THREE.ConeGeometry(0.04, 0.12, 4)), C.white, -0.18 + i * 0.06, -0.2, -1.5 + Math.abs(i - 3) * 0.05, { r: [Math.PI, 0, 0] }); b.box(0.2, 0.16, 0.1, C.rose, 0, -0.46, -0.72, { c: 0.04, f: 'gloss' }); b.box(0.24, 0.66, 0.06, C.rose, 0, -0.72, -0.56, { r: [-0.5, 0, 0], c: 0.02, f: 'gloss' }); b.cyl(0.22, 0.24, 0.3, C.black, 0, 0.5, -1.0, { seg: 14, f: 'gloss', r: [0.2, 0, 0] }); b.cyl(0.36, 0.36, 0.03, C.black, 0, 0.36, -1.02, { seg: 18, f: 'gloss', r: [0.2, 0, 0] }); } },
  { at: [0, 0, 0.95], up: 0, make(b) { b.puff(0.62, 0.62, 1.2, '#6f8fb0', 0, 0.02, 0.35, { p: 2.3, seg: 5, f: 'gloss' }); } }, { at: [0, 0, 1.8], up: 1, make(b) { b.puff(0.34, 0.34, 0.8, '#6f8fb0', 0, 0, 0.15, { p: 2.3, seg: 4, f: 'gloss' }); for (const s of [-1, 1]) b.puff(0.1, 0.9, 0.42, '#4a688c', 0, s * 0.42, 0.62, { p: 2.5, seg: 4, f: 'gloss', r: [s * -0.55, 0, 0] }); } },
];
/** Струя монет по дуге: весь полёт на видеокарте, по кругу. */
function jet(n: number, from: V3, wide: number, up: number, fall: number, size: number): { mesh: THREE.InstancedMesh; u: { uT: { value: number }; uK: { value: number } } } {
  const g = rod(size, size, size * 0.24, 14).clone(), seed = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) seed[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 3)); const u = { uT: { value: 0 }, uK: { value: 1 } }, m = new THREE.MeshStandardMaterial({ color: '#ffc648', metalness: 0.6, roughness: 0.25, emissive: '#a05a10', emissiveIntensity: 0.5 }), T = (up + Math.sqrt(up * up + 2 * 9 * fall)) / 9;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 seed; uniform float uT, uK;').replace('#include <begin_vertex>', `float life = ${T.toFixed(3)}, l = fract(uT / life + seed.x) * life, a = seed.y * 6.283, w = sqrt(seed.z) * ${wide.toFixed(2)}, c1 = cos(l * 7. + seed.x * 9.), s1 = sin(l * 7. + seed.x * 9.); vec3 transformed = position; transformed.yz = mat2(c1, s1, -s1, c1) * transformed.yz; transformed.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * transformed.xz; transformed *= step(seed.x, uK); transformed += vec3(sin(a) * w * l, ${up.toFixed(2)} * (.8 + seed.z * .4) * l - 4.5 * l * l, cos(a) * w * l);`); }; m.customProgramCacheKey = () => `vc-jet${T}${wide}${up}`;
  const mesh = new THREE.InstancedMesh(g, m, n), M = new THREE.Matrix4(); for (let i = 0; i < n; i++) mesh.setMatrixAt(i, M); mesh.position.set(...from); mesh.frustumCulled = false; return { mesh, u };
}
/** Конусы света: от прожекторов на сцену и от люстр в зал. stage — те, что разгораются в темноте. */
function cones(): { mesh: THREE.Mesh; u: { uStage: { value: number }; uT: { value: number } } } {
  const pos: number[] = [], k: number[] = [], who: number[] = [], idx: number[] = [], cone = (x: number, y0: number, z: number, y1: number, r0: number, r1: number, dx: number, dz: number, w: number) => { const n = 18, o = pos.length / 3; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; pos.push(x + Math.sin(a) * r0, y0, z + Math.cos(a) * r0, x + dx + Math.sin(a) * r1, y1, z + dz + Math.cos(a) * r1); k.push(1, 0); who.push(w, w); if (i) { const b = o + i * 2; idx.push(b - 2, b - 1, b, b, b - 1, b + 1); } } };
  for (const [i, x] of [-54, -49.4, -42.6, -38].entries()) cone(x, 7.4, -27.9, PITCH.stage + 0.05, 0.2, 2.1, (i - 1.5) * 1.1, -5.5, i + 1); for (const x of [-52, -46, -40]) cone(x, 7.2, -35.8, PITCH.stage + 0.05, 0.2, 1.9, 0, 3.2, 1); for (const [x, z] of [[-46, 18.6]] as const) cone(x, 12.6, z, 0.1, 1.2, 6.4, 0, 0, 0); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; cone(PIT.cx + Math.sin(a) * 12.6, 16, PIT.cz + Math.cos(a) * 12.6, PIT.y + 0.05, 0.3, 3.2, -Math.sin(a) * 4, -Math.cos(a) * 4, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 1)); g.setAttribute('aWho', new THREE.Float32BufferAttribute(who, 1)); g.setIndex(idx); const u = { uStage: { value: 0.5 }, uT: { value: 0 } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'attribute float aK, aWho; varying float vK, vW; varying vec3 vP; void main(){ vK = aK; vW = aWho; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uStage, uT; varying float vK, vW; varying vec3 vP; void main(){ float n = .75 + .25 * sin(vP.x * 1.3 + uT * .4) * sin(vP.y * 1.9 - uT * .3); float a = pow(vK, 1.5) * n * (vW > .5 ? .22 * uStage : .10); gl_FragColor = vec4(vec3(1., .84, .56) * a, 1.); }' })); mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.name = 'vc-cones'; return { mesh, u };
}

/** Толща воды изнутри: задняя стенка, торцы и потолок одним узором, стекла спереди нет. */
function pool(D: number, H: number, W: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(D, H, W), uv = g.getAttribute('uv'); g.setIndex([...g.index!.array].slice(6));
  for (let i = 8; i < 24; i++) if (i < 12) uv.setXY(i, uv.getY(i), 1); else if (i > 15) uv.setX(i, (uv.getX(i) * D) / W);
  return g;
}

export function vcLife(s: LevelScene, view: WorldView): LevelLife {
  const { scene } = s, st = stateOf(s), cull = new Cull(view.group, s.world), root = new THREE.Group(), wheel = new Wheel(), screens = new Screens(), light = cones(), coins = new Coins(s.world, 150), fog = new THREE.FogExp2('#3a1822', 0.0052), before = scene.fog;
  scene.fog = fog; root.name = 'vc-life'; root.add(wheel.group, screens.group, light.mesh, coins.mesh); scene.add(root);
  const fountain = jet(90, [FOUNTAIN[0], 6.1, FOUNTAIN[2] + 0.35], 1.15, 2.6, 5.2, 0.11), falls = [[-15.6, 18.6], [11.6, 42.4]].map(([x, z]) => jet(70, [x!, SHAFT.h - 1, z!], 0.42, 0, SHAFT.h - SHAFT.bottom - 2, 0.2)); root.add(fountain.mesh, ...falls.map((f) => f.mesh));
  const shares = new Papers(90, true, [44, 26, 44]); shares.place([PIT.cx, PIT.y, PIT.cz]); root.add(shares.mesh);
  // Аквариум: толща воды светится, спины подсвечены, рыбы ходят кругами.
  const zc = (TANK.z0 + TANK.z1) / 2, W = TANK.z1 - TANK.z0, H = TANK.y1 - TANK.y0 + 0.9, uW = { uT: { value: 0 } }, water = new THREE.Mesh(pool(TANK.x1 - TANK.x0 - 0.3, H, W + 0.6), new THREE.ShaderMaterial({ uniforms: uW, side: THREE.BackSide, vertexShader: 'varying vec2 vQ; void main(){ vQ = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float uT; varying vec2 vQ; float c(vec2 p){ vec2 q = p; float v = 0.; for (int i = 0; i < 3; i++) { q += vec2(sin(q.y * 1.7 + uT * .5), cos(q.x * 1.5 - uT * .4)); v += abs(sin(q.x + q.y)); } return pow(1. - v / 3., 3.); } void main(){ vec3 a = mix(vec3(.01, .10, .20), vec3(.05, .55, .66), pow(vQ.y, 1.3)); float ray = pow(.5 + .5 * sin(vQ.x * 34. + sin(vQ.y * 3. + uT * .3) * 2. + uT * .2), 5.) * vQ.y; gl_FragColor = vec4(a + vec3(.25, .75, .8) * (c(vQ * vec2(22., 8.)) * .8 + ray * .28), 1.); #include <colorspace_fragment>\n }`.replace('; #include', ';\n#include') })); water.position.set((TANK.x0 + TANK.x1) / 2 - 0.1, TANK.y0 + H / 2, zc); root.add(water);
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(W, TANK.y1 - TANK.y0).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2fa8c8', transparent: true, opacity: 0.17, depthWrite: false })); haze.position.set(TANK.x1 - 0.12, (TANK.y0 + TANK.y1) / 2, zc); haze.renderOrder = 3; root.add(haze);
  const fish = Array.from({ length: 4 }, (_, i) => { const g = new THREE.Group(), b = rig(g, 'vc-fish', 2, () => FISH, 0.9); root.add(g); return { g, b, k: 0.8 + i * 0.13, off: i * 1.7, y: 3 + ((i * 2.3) % 5.4) }; });
  const bull = new BullView(s, true), ghost: MobFrame = { x: 70, y: PIT.y, z: 13, yaw: 0.9, pitch: 0, speed: 0, hp: 1, act: BULL.EAT, actTime: 0, flags: 0, p: [0.12, 0, -1.2, 0, 0, 0, 0, 0], eye: new THREE.Vector3() }; root.add(bull.root); bull.root.visible = false;
  // Свет зала: запоминаем, чтобы гасить на «проблемном» слайде.
  const lamps: { l: THREE.Light; k: number; live: boolean }[] = []; view.group.traverse((o) => { const l = o as THREE.Light; if (l.isLight) lamps.push({ l, k: l.intensity, live: (o as THREE.PointLight).isPointLight }); }); const env = scene.environmentIntensity; let dim = 0, tank = 0, spray = 0; const eye = new THREE.Vector3();
  return {
    update(dt, t, camera) {
      camera.getWorldPosition(eye); st.t = t; uW.uT.value = light.u.uT.value = fountain.u.uT.value = t; for (const f of falls) f.u.uT.value = t; ghost.eye.copy(eye);
      const rooms = (st.rooms = cull.update(camera)); wheel.group.visible = seen(rooms, Room.wheel); wheel.update(dt, t, st); screens.update(t, st, eye); coins.update(dt); shares.mesh.visible = seen(rooms, Room.pit); if (shares.mesh.visible) shares.update(dt);
      const hall = seen(rooms, Room.hall); fountain.mesh.visible = water.visible = haze.visible = hall; for (const f of falls) f.mesh.visible = seen(rooms, Room.bank);
      for (const f of fish) { f.g.visible = hall; if (!hall) continue; const a = t * 0.26 * f.k + f.off, x = -69.6 + Math.sin(a * 2) * 1.3, z = zc + Math.cos(a) * (W / 2 - 2.4); f.g.position.set(x, f.y + Math.sin(t * 0.7 + f.off) * 0.5, z); const vx = Math.cos(a * 2) * 2.6, vz = -Math.sin(a) * (W / 2 - 2.4); f.g.rotation.set(Math.sin(t * 0.8 + f.off) * 0.08, Math.atan2(-vx, -vz), Math.sin(t * 1.1 + f.off) * 0.08); f.b[1]!.rotation.y = Math.sin(t * 4 * f.k + f.off) * 0.3; f.b[2]!.rotation.y = Math.sin(t * 4 * f.k + f.off - 0.9) * 0.5; }
      if (tank > 0) { tank -= dt; if ((spray -= dt) < 0) { spray = 0.12; for (const z of [14, 20.5, 27]) s.fx.burst('soaked', V.set(TANK.x1 + 0.6, 2.4 + Math.random() * 2, z + (Math.random() - 0.5) * 3), '#8fe4ff'); } }
      // Свет в зале гаснет только для тех, кто в зале.
      dim = damp(dim, st.dark && eye.x < -24 && eye.z < 6 ? 1 : 0, 3.2, dt); light.u.uStage.value = 0.55 + dim * 1.9; for (const q of lamps) if (q.live) q.l.intensity *= 1 - 0.75 * dim; else q.l.intensity = q.k * (1 - 0.8 * dim); scene.environmentIntensity = env * (1 - 0.7 * dim); fog.color.set('#3a1822').lerp(DARK, dim);
      bull.root.visible = !st.boss && seen(rooms, Room.pit); if (bull.root.visible) { const c = t % 13; ghost.act = c < 8 ? BULL.EAT : BULL.IDLE; ghost.actTime = c < 8 ? c : c - 8; ghost.p = c < 8 ? [0.12, 0, -1.25, 0, 0, 0, 0, 0] : [0, Math.sin(t * 0.6) * 0.5, 0.1, 0, 0, 0, 0, 0]; const h = HEAPS[1]!; ghost.x = h[0] - 6.4; ghost.z = h[1] + 2.6; ghost.yaw = Math.atan2(-(h[0] - ghost.x), -(h[1] - ghost.z)); bull.root.position.set(ghost.x, ghost.y, ghost.z); bull.root.rotation.y = ghost.yaw; bull.update(dt, t, ghost); }
    },
    cue(what, o) {
      const { audio, fx } = s, at = o.p; switch (what) {
        case 'scan': if (st.scan !== (o.n ?? 0) && o.n) audio.play(o.n > 0 ? 'useDone' : 'alarm', { at: [-46, 4, 7], vol: 0.9 }); st.scan = o.n ?? 0; return; case 'tie': st.tie = at ?? null; return;
        case 'tank': tank = 2.6; audio.play('glass', { at: [TANK.x1, 4, 20], vol: 1, pitch: 0.7 }); audio.play('splat', { at: [TANK.x1, 2, 20], vol: 1, pitch: 0.5 }); s.shake([TANK.x1, 2, 20], 0.5); return;
        case 'jackpot': if (at) { coins.burst(at, 90, 9, 7, 4); audio.play('win', { at, vol: 0.7 }); audio.play('coin', { at, vol: 1 }); fx.burst('confetti', V.set(at[0], at[1] + 1, at[2])); } return;
        case 'slide': { const n = o.n ?? -1; if (n !== st.slide) { st.slide = n; audio.play('useDone', { at: [-46, 4, -40], vol: 0.7 }); } st.k = Number(o.s ?? 0); return; } case 'dark': if (st.dark !== !!o.n) audio.play('lever', { at: [-46, 6, -24], vol: 1, pitch: 0.6 }); st.dark = !!o.n; return; case 'pivot': st.pivot = o.n ?? 0; if (st.pivot) audio.play('gate', { at: [-46, 0, -34], vol: 0.6, pitch: 1.3 }); return; case 'coins': audio.play('coin', { at: [-46, 6, -34], vol: 0.7, pitch: 0.8 }); return;
        case 'wheel': st.angle = o.n ?? 0; st.layers = Number(o.s ?? 0); if (st.layers === 3) st.zero = false; return; case 'bet': { const was = st.bet; st.bet = o.n ?? -1; if (st.bet >= 0) audio.play('alarm', { at: [WHEEL.x, 2, WHEEL.z], vol: 0.6, pitch: 1.2 }); else if (was >= 0) audio.play('shock', { at: [WHEEL.x, 0, WHEEL.z], vol: 0.8 }); return; } case 'zero': st.zero = true; st.bet = -1; audio.play('streak', { at: [WHEEL.x, 2, WHEEL.z], vol: 1 }); return;
        case 'crank': st.crank.set(o.n ?? 0, Number(o.s ?? 0)); return; case 'brake': if (at) { audio.play('gate', { at, vol: 1, pitch: 0.7 }); s.shake(at, 0.5); for (let i = 0; i < 4; i++) fx.trail('bolt', V.set(at[0] + (Math.random() - 0.5) * 3, at[1], at[2] + (Math.random() - 0.5) * 3), 0.2); } return;
        case 'code': st.code = (o.s ?? '').split(',').filter(Boolean).map(Number); st.got = o.n ?? 0; return; case 'board': st.board = !!o.n; audio.play('lever', { at: [30, 6, 18], vol: 0.6, pitch: 1.5 }); return; case 'key': audio.play('useDone', { at: [35, 5, 28], vol: 0.8, pitch: 0.9 + (o.n ?? 0) * 0.15 }); return; case 'nope': st.nope = st.t + 1.6; audio.play('alarm', { at: [35, 6, 28], vol: 0.9, pitch: 0.8 }); return;
        case 'rope': { const n = o.n ?? 0, on = o.s === '1', h = HARPOONS[n]!; st.ropes = on ? st.ropes | (1 << n) : st.ropes & ~(1 << n); audio.play(on ? 'launch' : 'shieldBreak', { at: [h.x, PIT.y + 2, h.z], vol: 1, pitch: on ? 0.8 : 1 }); s.shake([h.x, PIT.y, h.z], 0.4); return; } case 'popped': st.ropes = 0; for (const i of [10, 11, 12]) st.crank.set(i, 0); return;
        case 'support': { const [x, z] = [[52, 6], [75, 6], [53, 31], [75, 31]][o.n ?? 0]!; s.shake([x!, PIT.y, z!], 0.5); return; } case 'pillar': if (at) { audio.play('explosion', { at, vol: 0.9, pitch: 0.7 }); fx.explosion('bomb', [at[0], at[1] + 2, at[2]], [0, 1, 0]); } return; case 'eat': return; case 'eaten': { const h = HEAPS[o.n ?? 0]!; coins.burst([h[0], PIT.y + 0.6, h[1]], 50, 8, 5, 2.5); return; }
        case 'boss': st.boss = true; return; case 'glimpse': audio.play('bossRoar', { at: [70, 0, 15], vol: 0.5, pitch: 0.8 }); return; case 'vault': coins.burst([34, 6, 37], 60, 6, 4, 3); return; case 'crash': audio.play('win', { vol: 0.8 }); return; case 'case': return;
      }
    },
    switched(id, on) { if (id === 'a_case' && on) s.audio.play('gate', { at: [-46, 1.6, 26.2], vol: 0.7, pitch: 1.6 }); },
    dispose() { scene.remove(root); if (scene.fog === fog) scene.fog = before; scene.environmentIntensity = env; for (const q of lamps) if (!q.live) q.l.intensity = q.k; wheel.dispose(); screens.dispose(); coins.dispose(); shares.dispose(); bull.dispose(); for (const f of [fountain, ...falls]) { f.mesh.geometry.dispose(); (f.mesh.material as THREE.Material).dispose(); f.mesh.dispose(); } for (const m of [light.mesh, water, haze]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } root.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) (o as THREE.SkinnedMesh).skeleton.dispose(); }); },
  };
}
const DARK = new THREE.Color('#07030a');
