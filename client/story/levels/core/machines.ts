/** Свои механизмы ядра: фронты загрузки, огненная завеса, клетка, удаляемые файлы и клавиши, клавиши-исполины, лицензия, порт. */
import * as THREE from 'three';
import type { LevelClient, LevelScene, MachineKind } from '../../contracts';
import { Spring, clamp01, damp, ease } from '../../../gfx/kit';
import { bar, raw } from '../../../world/props/factoryKit';
import * as F from '../../../world/props/forms';
import { skinMaterial } from '../../../world/surfaces';
import { BRIDGE, HOLES, LOADS, PITCH, ROWS, TILES, Y } from '../../../../shared/story/levels/core/layout';
import { FAT, HAND, HASH, MONO, P, TIME, build, fill, paper, seeded, text } from './pal';
import { OFFICE_SPECS, bigCap } from './props/office';
import { UP, X90 } from './props/os';
import { DESK_H, DESK_W } from './skins';
import { CORE } from './state';
import { canvasTexture } from '../../../gfx/kit';

interface Made { root: THREE.Object3D; update?(dt: number, t: number, k: number): void }
type Make = (o: { id: string; kind: MachineKind; scene: LevelScene }) => Made;
const group = (...o: THREE.Object3D[]) => { const g = new THREE.Group(); if (o.length) g.add(...o); return g; };
const V = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3();
const film = (uniforms: Record<string, THREE.IUniform>, frag: string, vert = 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }') => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: TIME, ...uniforms }, vertexShader: vert, fragmentShader: `uniform float uT; varying vec2 vU; ${HASH} ${frag}` });

// ───────────── полоса загрузки ─────────────
/** Плитки моста лежат в бездне россыпью и по команде собираются под ногами. */
const TILE = 1.16;
const front: Make = ({ id, scene }) => {
  const n = LOADS.findIndex((l) => l.id === id), z0 = LOADS[n].z, z1 = n + 1 < LOADS.length ? LOADS[n + 1].z : BRIDGE.z1, len = z0 - z1, nx = 4, nz = Math.round(len / 1.2), r = seeded(n * 31 + 7), k = { value: 1 };
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(BRIDGE.half * 2 + 0.6, 5).translate(0, 2.5, 0), film({ uK: k }, `uniform float uK; void main(){ vec2 r = rain(vec2(vU.x * 26., -vU.y * 26.), uT, 1.3); float scan = smoothstep(.06, 0., abs(fract(vU.y - uT * .35) - .5) - .0), edge = smoothstep(.985, 1., max(abs(vU.x - .5) * 2., abs(vU.y - .5) * 2.)); vec3 c = vec3(1., .10, .18) * (.10 + r.x * .9 + scan * .35 + edge * 1.6) + vec3(1., .7, .7) * r.y; float cut = step(h21(floor(vU * vec2(20., 18.))), uK); gl_FragColor = vec4(c * cut * smoothstep(0., .2, uK), 1.); }`)); wall.renderOrder = 7;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshBasicMaterial({ map: canvasTexture(256, 128, (g, w, h) => { fill(g, '#0a0508', 0, 0, w, h); g.strokeStyle = P.red; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); text(g, `${LOADS[n].pct} %`, w / 2, h * 0.54, { size: 78, color: '#fff', font: FAT }); }), toneMapped: false })); sign.position.set(0, 3.1, 0.05);
  const slab = new THREE.InstancedMesh(F.box(TILE, 0.2, TILE, 0.04), skinMaterial('core:white') as THREE.Material, nx * nz); slab.frustumCulled = false; slab.receiveShadow = true; const cells: { x: number; z: number; d: number; ax: number; ay: number; az: number; y: number }[] = [];
  // Общему покрытию нужны цвета вершин: здесь свет ровный.
  const geo = slab.geometry = slab.geometry.clone(), cnt = geo.getAttribute('position').count; geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(cnt * 3).fill(0.72), 3)); const pos = geo.getAttribute('position'); geo.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: cnt }, (_, i) => [pos.getX(i) / 4, pos.getZ(i) / 4]).flat(), 2));
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) cells.push({ x: (i - (nx - 1) / 2) * 1.2, z: -(j + 0.5) * (len / nz), d: j * 0.07 + r() * 0.16, ax: r() * 9 - 4.5, ay: r() * 9 - 4.5, az: r() * 5 - 2.5, y: -7 - r() * 9 });
  let on = -1, seen = false;
  return { root: group(wall, sign, slab), update(dt, _t, open) {
    if (open > 0.02 && on < 0) { on = seen ? 0 : 9; } if (open < 0.02) on = -1; seen = true;
    k.value = 1 - clamp01(open); wall.visible = open < 0.99; sign.visible = open < 0.1; if (on < 0) { slab.visible = false; return; }
    slab.visible = true; if (on > 4) { if (on < 99) { on = 100; } else return; } else { const was = on; on += dt; if (Math.floor(was * 7) !== Math.floor(on * 7) && on < 1.2) scene.audio.play('impactWall', { at: [0, 0, z0 - on * 6], vol: 0.35, pitch: 1.2 + on }); }
    cells.forEach((c, i) => { const q = clamp01((on - c.d) / 0.7), e = ease.out(q), rest = 1 - e; V.set(c.x + c.az * rest, 0.012 - 0.1 + c.y * rest + (q > 0 && q < 1 ? Math.sin(q * Math.PI) * 0.35 : 0), c.z + c.ax * rest * 0.6); M.compose(V, Q.setFromEuler(E.set(c.ax * rest, c.ay * rest, c.az * rest)), S.setScalar(0.35 + 0.65 * e)); slab.setMatrixAt(i, M); }); slab.instanceMatrix.needsUpdate = true;
  } };
};

// ───────────── файрвол ─────────────
/** Огненная завеса во весь проём: кирпичи из пламени. */
const curtain: Make = () => {
  const k = { value: 1 }, m = new THREE.Mesh(new THREE.PlaneGeometry(12, 5.1).translate(0, 2.55, 0), film({ uK: k }, `uniform float uK; float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y); }
    void main(){ vec2 p = vU * vec2(12., 5.1); float f = n2(p * vec2(1.1, .7) - vec2(0., uT * 2.2)) * .6 + n2(p * vec2(2.7, 1.6) - vec2(uT * .4, uT * 3.6)) * .4; vec2 b = p / vec2(1.2, .5); b.x += mod(floor(b.y), 2.) * .5; vec2 q = abs(fract(b) - .5) * vec2(1.2, .5); float seam = smoothstep(.055, .0, min(.6 - q.x, .25 - q.y)); float h = smoothstep(uK * 1.35, uK * 1.35 - .35, vU.y + (f - .5) * .3); vec3 c = mix(vec3(1., .10, .06), vec3(1., .62, .22), smoothstep(.45, .85, f)); gl_FragColor = vec4(c * h * (.30 + f * .75 + seam * .9), 1.); }`)); m.renderOrder = 7;
  const word = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.5), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, map: canvasTexture(768, 156, (g, w, h) => { g.clearRect(0, 0, w, h); g.shadowColor = '#ff2138'; g.shadowBlur = 22; text(g, 'ДОСТУП ЗАПРЕЩЁН', w / 2, h / 2, { size: 82, color: '#fff', stroke: '#7a0a1a', strokeW: 12, max: w - 40 }); }) })); word.position.set(0, 2.9, 0.4); word.renderOrder = 8;
  return { root: group(m, word), update(_dt, t, open) { k.value = 1 - ease.inOut(clamp01(open)); m.visible = word.visible = open < 0.98; (word.material as THREE.MeshBasicMaterial).opacity = (1 - clamp01(open * 3)) * (0.85 + 0.15 * Math.sin(t * 7)); } };
};
/** Карантинная клетка: красные прутья уходят в пол. */
const cage: Make = () => {
  const base = build(2, 1, (b) => { b.box(1.9, 0.1, 1.9, P.ink, 0, 0.05, 0, { c: 0.03 }); for (const x of [-1, 1]) for (const z of [-1, 1]) { b.box(0.16, 2.1, 0.16, P.coal, x * 0.82, 1.05, z * 0.82, { c: 0.03 }); b.lamp(F.puff(0.14, 0.14, 0.14, 2.2, 2), P.red, 3, x * 0.82, 2.14, z * 0.82); } });
  const bars = build(2, 1, (b) => { for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const q = (i - 2) * 0.3; bar(b, 0.045, 1.9, 0.045, P.red, 2.6, q, 1.02, s * 0.82); bar(b, 0.045, 1.9, 0.045, P.red, 2.6, s * 0.82, 1.02, q); } b.box(1.74, 0.08, 1.74, P.coal, 0, 2.02, 0, { c: 0.02 }); b.pic(1.2, 0.34, paper('cage', 320, 92, (g, w, h) => { fill(g, P.red, 0, 0, w, h); text(g, 'КАРАНТИН', w / 2, h * 0.54, { size: 56, color: '#fff', max: w - 20 }); }), 0, 1.2, 0.86); });
  return { root: group(base, bars), update(_dt, t, k) { const e = ease.inOut(clamp01(k)); bars.position.y = -2.05 * e; bars.scale.y = 1 - e * 0.9; bars.visible = k < 0.98; bars.position.x = k < 0.01 ? Math.sin(t * 40) * 0.004 : 0; } };
};
/** Гнездо под клавишу Z: разъём с кабелем, уходящим к директору. */
const port: Make = ({ scene }) => {
  const body = build(1.4, 0.7, (b) => {
    b.box(2.6, 0.24, 1.6, P.ink, 0, 0.12, 0, { c: 0.05 }); b.box(2.1, 0.74, 1.2, P.coal, 0, 0.6, 0, { c: 0.08 }); b.box(1.3, 0.12, 1.1, P.ash, 0, 0.98, 0, { c: 0.03, f: 'metal' }); b.box(1.04, 0.13, 0.92, P.ink, 0, 0.99, 0, { c: 0.02 }); b.box(2.4, 2.3, 0.3, P.slate, 0, 1.35, -0.72, { c: 0.08 }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.box(0.1, 0.05, 0.05, P.gold, s * 0.42, 1.06, -0.36 + i * 0.18, { c: 0.01, f: 'metal' });
    b.pic(1.9, 0.9, paper('port', 512, 242, (g, w, h) => { fill(g, '#f3f5fa', 0, 0, w, h); g.strokeStyle = P.red; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16); text(g, 'СЮДА — КЛАВИШУ Z', w / 2, 84, { size: 48, color: '#15161e', max: w - 50 }); text(g, 'и ничего больше', w / 2, 166, { size: 44, color: P.red, font: HAND, max: w - 60 }); }), 0, 1.86, -0.565); b.tube([[-0.9, 0.5, -0.6], [-1.5, 0.3, -0.9], [-1.9, 0.1, -0.4], [-2.3, 0.05, -1.1]], 0.12, P.ink, { seg: 16 }); b.tube([[0.9, 0.5, -0.6], [1.6, 0.2, -0.8], [2.1, 0.06, -0.9]], 0.1, P.blood, { seg: 12 });
  }), key = build(1, 1, (b) => miniZ(b)), ring = beaconRing(1.5); key.position.set(0, 1.02, 0); let was = false;
  return { root: group(body, key, ring.mesh), update(dt, t, k) { const done = k > 0.99; if (done && !was) { scene.fx.burst('spawn', V.set(-30, Y.wall + 1.4, -58), '#ffffff'); scene.audio.play('useDone', { at: [-30, Y.wall + 1, -58], vol: 1, pitch: 0.7 }); } was = done; key.visible = done; ring.set(!done && k > 0.02, t, dt); } };
};
/** Клавиша Z, какой её носят в руках. */
function miniZ(b: import('../../../world/props/build').Builder): void { b.in(0, 0, 0, [0, 0, 0], () => { b.add(F.form('coreMiniZ', () => { const g = F.plate(0.84, 0.4, 0.84, 0.12, 5, 0.05).clone(), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const q = 1 - 0.18 * ((p.getY(i) + 0.2) / 0.4); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); } return g; }), P.white, 0, 0.2, 0, { f: 'gloss' }); b.pic(0.56, 0.56, paper('miniz', 192, 192, (g, w, h) => { fill(g, '#f3f5fa', 0, 0, w, h); text(g, 'Z', w / 2, h * 0.54, { size: 160, color: P.red }); }), 0, 0.404, 0, { r: UP }); for (const s of [-1, 1]) { bar(b, 0.76, 0.05, 0.04, P.red, 2.6, 0, 0.05, s * 0.41); bar(b, 0.04, 0.05, 0.76, P.red, 2.6, s * 0.41, 0.05, 0); } b.pic(0.5, 0.2, paper('minizs', 160, 64, (g, w, h) => { fill(g, '#ced2dd', 0, 0, w, h); text(g, 'ОТМЕНА', w / 2, h * 0.54, { size: 38, color: '#15161e', max: w - 12 }); }), 0, 0.2, 0.392, { r: [-0.18, 0, 0] }); }); }
const capz: Make = () => {
  const key = build(1, 1, (b) => miniZ(b)), ring = beaconRing(0.9), root = group(key, ring.mesh), home = new THREE.Vector3(NaN, 0, 0);
  return { root, update(dt, t, k) {
    // Так модель груза просят в руки: стоит смирно и видна всегда.
    if (dt === 0 && k === 1) { key.visible = true; key.position.set(0, 0, 0); key.scale.setScalar(0.72); ring.mesh.visible = false; return; }
    if (Number.isNaN(home.x)) home.copy(root.position); const at = CORE.zAt; if (at) root.position.set(at[0], at[1], at[2]); else root.position.copy(home);
    key.visible = k < 0.99; key.position.y = 0.5 + Math.sin(t * 2) * 0.1; key.rotation.set(0.5, t * 0.9, 0.12); ring.set(k > 0.02 && k < 0.99, t, dt);
  } };
};
/** Кольцо-маячок на полу и столб света над ним. */
function beaconRing(r: number, high = 3): { mesh: THREE.Group; set(on: boolean, t: number, dt: number): void } {
  const a = { value: 0 }, col = new THREE.Mesh(new THREE.CylinderGeometry(r, r, high, 28, 1, true).translate(0, high / 2, 0), film({ uA: a }, 'uniform float uA; void main(){ float s = .5 + .5 * sin(vU.y * 26. - uT * 5.); gl_FragColor = vec4(mix(vec3(1., .16, .24), vec3(1.), vU.y * .3) * pow(1. - vU.y, 2.) * (.35 + .3 * s) * uA, 1.); }')); col.renderOrder = 7;
  const mesh = group(col);
  return { mesh, set(on, t, dt) { a.value = damp(a.value, on ? 0.5 + 0.14 * Math.sin(t * 4) : 0, 8, dt); mesh.visible = a.value > 0.01; } };
}

// ───────────── лицензия ─────────────
/** Свиток на 4000 страниц: пока листают, бумага бежит, а под стойкой растёт рулон. */
const PAGES = ['ЛИЦЕНЗИОННОЕ СОГЛАШЕНИЕ', '1. Вы согласны.', '2. С чем — узнаете позже.', '3. Душа передаётся вместе', 'с правами на неё.', '4. Отпуск: см. пункт 9.', '5. Почка левая.', '6. Почка правая (опция).', '7. Кофе — собственность фонда.', '8. Плакать — в нерабочее.', '9. Пункт 9 удалён.', '10. Нерабочего не бывает.', '11. Возврату не подлежите.', '12. Вас здесь не было.'];
const eula: Make = ({ scene }) => {
  const map = canvasTexture(512, 1024, (g, w, h) => { fill(g, '#f6f1e2', 0, 0, w, h); PAGES.forEach((s, i) => text(g, s, i ? 34 : w / 2, 40 + i * 72, { size: i ? 34 : 40, color: i === 0 ? '#c8172c' : '#2b2e3b', font: i ? MONO : FAT, weight: i ? 700 : 900, align: i ? 'left' : 'center', max: w - 60 })); for (let i = 0; i < 15; i++) fill(g, 'rgba(20,22,34,.18)', 20, 72 + i * 72, w - 40, 2); }); map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.85, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.28 }), sheet = new THREE.Mesh(F.form('coreScroll', () => { const g = new THREE.PlaneGeometry(1.9, 3.2, 1, 24), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, y < -0.7 ? 0.9 * Math.sin((-0.7 - y) * 0.9) : 0); if (y < -0.7) p.setY(i, -0.7 - (1 - Math.cos((-0.7 - y) * 0.9)) * 0.9 - (-0.7 - y) * 0.35); } g.computeVertexNormals(); return g; }), mat); sheet.position.set(0, 2.05, 0.02);
  const body = build(3.8, 0.7, (b) => { b.box(2.9, 0.24, 1.7, P.ink, 0, 0.12, 0.2, { c: 0.05 }); for (const s of [-1, 1]) { b.box(0.26, 3.5, 0.34, P.coal, s * 1.16, 1.85, -0.1, { c: 0.05 }); bar(b, 0.05, 3, 0.04, P.red, 2.2, s * 1.16, 1.9, 0.09); b.puff(0.4, 0.4, 0.4, P.gold, s * 1.16, 3.72, -0.1, { p: 2.2, seg: 4, f: 'metal' }); } b.box(2.5, 0.8, 0.12, P.slate, 0, 0.62, -0.2, { c: 0.04 }); b.pic(1.8, 0.34, paper('eulasign', 480, 92, (g, w, h) => { fill(g, P.red, 0, 0, w, h); text(g, 'ЛИСТАТЬ ДО ПОСИНЕНИЯ', w / 2, h * 0.54, { size: 40, color: '#fff', max: w - 24 }); }), 0, 0.42, 1.052, { r: [0, 0, 0] }); b.box(1.9, 0.44, 0.1, P.ink, 0, 0.42, 1.0, { c: 0.02 }); });
  const roll = build(1, 1, (b) => { b.cyl(0.28, 0.28, 2.06, '#efe6cf', 0, 0, 0, { r: X90, seg: 20, c: 0.03 }); for (const s of [-1, 1]) { b.cyl(0.14, 0.14, 0.3, P.gold, s * 1.1, 0, 0, { r: X90, seg: 12, f: 'metal' }); raw(b, 0.05, 0.5, 0.08, P.red, s * 1.26, 0.1, 0); } }), crank = group(roll); crank.position.set(0, 3.42, -0.05); const heap = build(1, 1, (b) => { for (let i = 0; i < 7; i++) b.box(1.8, 0.035, 0.6 + (i % 3) * 0.1, i % 2 ? '#f6f1e2' : '#e6dcc0', (i % 2) * 0.03, 0.27 + i * 0.045, 0.7, { r: [0, ((i * 3) % 5 - 2) * 0.03, 0], c: 0 }); }), ring = beaconRing(1.9, 4); let page = 0, last = 0, tick = 0;
  return { root: group(body, sheet, crank, heap, ring.mesh), update(dt, t, k) {
    const p = clamp01((k - 0.1) / 0.9), v = k > 0.99 ? 0 : Math.max(0, p - last) / Math.max(dt, 1e-3); last = p; page += dt * (v > 0.001 ? 1.1 + v * 3 : k > 0.02 && k < 0.99 ? 0.03 : 0); map.offset.y = -page % 1; crank.rotation.x = page * 5; heap.scale.set(1, 0.6 + p * 2.4, 1); sheet.rotation.x = Math.sin(t * 1.4) * 0.006; ring.set(k > 0.02 && k < 0.99, t, dt); tick -= dt; if (v > 0.001 && tick < 0) { tick = 0.16; scene.physics.debris('paper', [(Math.random() - 0.5) * 1.6, 1.4, 40.4], [(Math.random() - 0.5) * 3, 2.4, 2.4], 1); }
  } };
};

// ───────────── удаляемое ─────────────
/** Плита рассыпается на куски и собирается обратно: у каждого куска свой центр в вершинах, двигает их шейдер. */
const gone = (m: THREE.Material, k: { value: number }): THREE.Material => {
  const c = m.clone(); c.onBeforeCompile = (s) => { s.uniforms.uGone = k; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uGone; attribute vec4 aPart;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float q = clamp((uGone * 1.6 - aPart.w * .6), 0., 1.), a = q * (2. + aPart.w * 5.); vec3 o = position - aPart.xyz; float cs = cos(a), sn = sin(a); o = vec3(o.x * cs - o.y * sn, o.x * sn + o.y * cs, o.z); o.yz = mat2(cs, sn, -sn, cs) * o.yz; transformed = aPart.xyz * (1. + q * .25) + o * (1. - q * .75) - vec3(0., q * q * 11., 0.); }'); }; c.customProgramCacheKey = () => `core-gone-${m.name}`; return c;
};
const file: Make = ({ id }) => {
  const t0 = TILES.find((t) => t.id === id)!, cx = (t0.x0 + t0.x1) / 2, cz = (t0.z0 + t0.z1) / 2, k = { value: 0 }, nx = 5, nz = 4, w = (t0.x1 - t0.x0) / nx, d = (t0.z1 - t0.z0) / nz, r = seeded(cx * 3 + cz + 500);
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], part: number[] = [], col: number[] = [], idx: number[] = [], unit = new THREE.BoxGeometry(w - 0.02, 0.5, d - 0.02), P0 = unit.getAttribute('position'), N0 = unit.getAttribute('normal');
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const ox = -nx * w / 2 + (i + 0.5) * w, oz = -nz * d / 2 + (j + 0.5) * d, s = r(), from = pos.length / 3; for (let v = 0; v < P0.count; v++) { const x = P0.getX(v) + ox, y = P0.getY(v) + 0.25, z = P0.getZ(v) + oz, up = N0.getY(v); pos.push(x, y, z); nor.push(N0.getX(v), up, N0.getZ(v)); uv.push((x + cx) / DESK_W, (z + cz) / DESK_H); part.push(ox, 0.25, oz, s); const q = up > 0.5 ? 0.66 : 0.3; col.push(q, q, q); } for (let e = 0; e < unit.index!.count; e++) idx.push(from + unit.index!.getX(e)); }
  const g = new THREE.BufferGeometry(); for (const [n, a, c] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['aPart', part, 4], ['color', col, 3]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, c)); g.setIndex(idx);
  const m = new THREE.Mesh(g, gone(skinMaterial('core:desk'), k)); m.frustumCulled = false; m.receiveShadow = true; const edge = { value: 0 }, rim = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.8).rotateX(-Math.PI / 2), film({ uA: edge }, 'uniform float uA; void main(){ vec2 q = abs(vU - .5) * vec2(6., 4.8); float d = min(3. - q.x, 2.4 - q.y); gl_FragColor = vec4(vec3(1., .12, .2) * (smoothstep(.35, 0., d) + .06) * uA, 1.); }')); rim.position.y = 0.3; rim.renderOrder = 5; const icon = build(1, 1, (b) => OFFICE_SPECS.icon.make(b, TILES.indexOf(t0)));
  return { root: group(m, rim, icon), update(dt, t, open) { icon.position.y = 0.512 - k.value * k.value * 14; icon.rotation.set(k.value * 3, 0, k.value * 2); icon.visible = m.visible; k.value = open > 0.5 ? Math.min(1, k.value + dt * 1.1) : Math.max(0, k.value - dt * 1.9); m.visible = k.value < 0.995; edge.value = damp(edge.value, open > 0.5 ? 0.8 + 0.3 * Math.sin(t * 6) : 0, 6, dt); rim.visible = edge.value > 0.01; } };
};
/** Клавиша, которую стирают: проваливается, кувыркаясь, и возвращается пружиной. */
const cap: Make = ({ id }) => {
  const h = HOLES.find((x) => x.id === id)!, label = ROWS[h.row][h.col], body = build(1, 0.7, (b) => bigCap(b, label, label.length > 1 ? 'dark' : 'light')), back = new Spring(0, 120, 11), r = seeded(h.row * 11 + h.col); const ax = r() * 4 - 2, az = r() * 4 - 2; let fall = 0;
  const edge = { value: 0 }, rim = new THREE.Mesh(new THREE.PlaneGeometry(PITCH.key, PITCH.key).rotateX(-Math.PI / 2), film({ uA: edge }, 'uniform float uA; void main(){ vec2 q = abs(vU - .5) * 3.4; float d = 1.7 - max(q.x, q.y); gl_FragColor = vec4(vec3(1., .12, .2) * (smoothstep(.3, 0., d) + .05) * uA, 1.); }')); rim.position.y = 0.3; rim.renderOrder = 5;
  return { root: group(body, rim), update(dt, t, open) {
    if (open > 0.5) { fall = Math.min(3, fall + dt); back.x = 1; back.v = 0; body.visible = fall < 2; body.position.y = -7 * fall * fall; body.rotation.set(ax * fall, 0, az * fall); body.scale.setScalar(1); } else { if (fall > 0) fall = 0; const q = Math.max(-0.12, back.update(0, dt)); body.visible = true; body.position.y = -q * 3; body.rotation.set(0, 0, 0); body.scale.setScalar(1 - clamp01(q) * 0.9); }
    edge.value = damp(edge.value, open > 0.5 ? 0.9 : 0, 6, dt); rim.visible = edge.value > 0.01; void t;
  } };
};

// ───────────── клавиши-исполины ─────────────
const bigkey: Make = ({ id, scene }) => {
  const floor = id === 'any', label = floor ? 'ЛЮБАЯ' : id === 'ctrl' ? 'Ctrl' : 'Z', size = floor ? 3 : PITCH.key, body = build(1, 0.7, (b) => bigCap(b, label, id === 'undo' ? 'light' : 'dark')), jump = new Spring(0, 240, 17), glow = new THREE.MeshStandardMaterial({ color: '#15161e', emissive: '#ff2138', emissiveIntensity: 2.4, roughness: 0.4 });
  const frame = new THREE.Group(); for (const [x, z, w, d] of [[0, 1, 1, 0], [0, -1, 1, 0], [1, 0, 0, 1], [-1, 0, 0, 1]] as const) { const m = new THREE.Mesh(F.box(w ? size + 0.14 : 0.1, 0.16, d ? size + 0.14 : 0.1, 0.03), glow); m.position.set(x * (size / 2 + 0.05), 0.02, z * (size / 2 + 0.05)); frame.add(m); }
  const beam = { value: 0 }, tone = { value: 0 }, post = new THREE.Mesh(new THREE.BoxGeometry(size + 0.1, 9, size + 0.1).translate(0, 4.5, 0), film({ uA: beam, uOk: tone }, 'uniform float uA, uOk; void main(){ float s = .55 + .45 * sin(vU.y * 40. - uT * 6.); gl_FragColor = vec4(mix(vec3(1., .14, .22), vec3(.9, .96, 1.), uOk) * pow(1. - vU.y, 2.2) * (.30 + .22 * s) * uA, 1.); }')); post.renderOrder = 7; (post.material as THREE.ShaderMaterial).side = THREE.BackSide;
  body.scale.setScalar(size / 3.42); const top = floor ? 0.2 : 0.02, high = 0.9 * size / 3.42; let was = false;
  return { root: group(body, frame, post), update(dt, t, k) {
    // Залипшая у одиночки клавиша стоит нажатой, а последние секунды мигает.
    const glue = CORE.stuck[id], stuck = !!glue && glue.till > CORE.t, down = k > 0.99 || (stuck && (glue.left > 3 || Math.sin(t * 16) > -0.3)), wait = k > 0.02 && !down; if (down && !was) { scene.shake([0, 0, 0], 0); scene.audio.play('hitKeyboard', { at: [body.parent!.position.x, body.parent!.position.y, body.parent!.position.z], vol: 1, pitch: 0.42 }); } was = down;
    body.position.y = top - high - jump.update(down ? 1 : 0, dt) * (floor ? 0.17 : 0.12) + (wait ? Math.sin(t * 4) * 0.015 : 0); tone.value = damp(tone.value, down ? 1 : 0, 10, dt); beam.value = damp(beam.value, down ? 0.55 : wait ? 0.5 + 0.16 * Math.sin(t * 5) : 0, 7, dt); post.visible = beam.value > 0.01; glow.emissive.setRGB(1, 0.05 + 0.9 * tone.value, 0.1 + 0.9 * tone.value); glow.emissiveIntensity = down ? 3 : wait ? 1.6 + 1.2 * Math.sin(t * 5) : 0.35;
  } };
};
/** Свои механизмы дальше r метров от глаза не рисуются: до них ещё не дошли или уже ушли. */
const near = (make: Make, r: number): Make => (o) => { const v = make(o), { root } = v; return { root, update(dt, t, k) { if (dt > 0) { root.visible = root.position.distanceToSquared(CORE.eye) < r * r; if (!root.visible) return; } v.update?.(dt, t, k); } }; };
export const CORE_MACHINES: NonNullable<LevelClient['machines']> = { 'gate:front': near(front, 62), 'gate:curtain': near(curtain, 60), 'gate:cage': near(cage, 44), 'gate:file': near(file, 46), 'gate:cap': near(cap, 44), bigkey: near(bigkey, 60), eula: near(eula, 48), capz: near(capz, 44), port: near(port, 44) };
