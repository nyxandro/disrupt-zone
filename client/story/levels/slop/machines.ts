/** Свои механизмы леса: кот-пробка, двери домиков, зубы идола, плети, гриб-переросток, гейзер, листья, плиты капчи. */
import * as THREE from 'three';
import type { LevelClient, LevelScene, MachineKind } from '../../contracts';
import { Spring, clamp01, damp, glow, mat } from '../../../gfx/kit';
import * as F from '../../../world/props/forms';
import { HOUSES, HOUSE, ODD, PLATES, PLATE_HALF } from '../../../../shared/story/levels/slop/spots';
import { C, INK, bark, blend, captchaSheet, words } from './art';
import { build } from './decor';
import { flesh, sculpt, seeded, type Bulb } from './flesh';
import { eye, shroom } from './props/plants';
import { SLOP_TIME } from './sky';
import { stateOf } from './state';

interface Made { root: THREE.Object3D; update?(dt: number, t: number, k: number): void }
type Make = (o: { id: string; kind: MachineKind; scene: LevelScene }) => Made;
const group = (...o: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...o); return g; };
const X90 = [Math.PI / 2, 0, 0] as const;
/** Кольцо-маячок: точка ждёт. */
const beacon = (r: number, c: string) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 6, 40).rotateX(Math.PI / 2), glow(c, 2.4)); m.position.y = 0.06; return m; };
const wants = (k: number) => k > 0.02 && k < 0.999;

/** Кот-пробка: спит поперёк мостика. Чем дольше чешут, тем громче мурчит; дочесали — встал и ушёл. */
const pet: Make = ({ scene }) => {
  const body = build(3.6, 0.8, (b) => {
    b.art(sculpt('slop-fat', () => { const l: Bulb[] = [{ a: [-1.5, 1.45, 0], b: [1.3, 1.55, 0], ra: 1.5, rb: 1.6, s: [1, 0.98, 0.86] }, { a: [-0.6, 0.6, 1.15], b: [0.8, 0.6, 1.2], ra: 0.55 }]; for (let i = 0; i < 7; i++) l.push({ a: [-1.9 + i * 0.62, 0.22, 1.35], ra: 0.3, s: [1, 0.8, 1.3] }); for (let i = 0; i < 4; i++) l.push({ a: [-1.4 + i * 0.75, 3.0, -0.7], b: [-1.1 + i * 0.75, 3.05, 0.6], ra: 0.13, cut: true, k: 0.18 }); return flesh(l, { cell: 0.2, k: 0.4 }); }), blend('fat', '#b0591f', '#f0a24a', '#ffe0a0', 6));
    b.puff(2.2, 1.2, 0.5, '#fff0d8', 0.1, 0.95, 1.28, { p: 2.4, seg: 4, f: 'soft' });
  });
  const head = build(2, 1, (b) => {
    b.art(sculpt('slop-fathead', () => flesh([{ a: [0, 0, 0], ra: 0.98, s: [1.1, 0.92, 0.88] }, { a: [-0.62, 0.68, 0], b: [-0.74, 1.12, 0], ra: 0.28, rb: 0.07, k: 0.12 }, { a: [0.62, 0.68, 0], b: [0.74, 1.12, 0], ra: 0.28, rb: 0.07, k: 0.12 }, { a: [-0.28, -0.26, 0.72], ra: 0.34 }, { a: [0.28, -0.26, 0.72], ra: 0.34 }], { cell: 0.12, k: 0.2 })), blend('fat', '#b0591f', '#f0a24a', '#ffe0a0', 6));
    b.puff(0.24, 0.17, 0.14, '#ff6a8a', 0, -0.03, 1.0, { p: 2.3, seg: 3, f: 'gloss' }); b.tube([[-0.36, -0.3, 1.0], [-0.16, -0.42, 1.08], [0, -0.26, 1.08], [0.16, -0.42, 1.08], [0.36, -0.3, 1.0]], 0.028, INK, { seg: 14, rad: 5 });
    for (const q of [-1, 1]) for (let i = 0; i < 3; i++) b.tube([[q * 0.5, -0.2 - i * 0.09, 0.9], [q * 1.05, -0.1 - i * 0.16, 0.95], [q * 1.5, -0.12 - i * 0.22, 0.8]], 0.014, '#fff8ea', { seg: 4, rad: 3 });
    for (const [x, y, r] of [[-0.42, 0.24, 0.24], [0.42, 0.24, 0.24]] as const) b.tube([[x - r, y + 0.05, 0.86], [x, y - 0.1, 0.94], [x + r, y + 0.05, 0.86]], 0.04, INK, { seg: 10, rad: 5 });
  });
  head.position.set(1.35, 1.75, 1.35); const tail = build(2, 1, (b) => b.tube([[0, 0, 0], [-0.7, 0.4, 0.4], [-0.8, 1.2, 0.5], [-0.3, 1.7, 0.4]], 0.24, '#f0a24a', { seg: 14, rad: 9, f: 'soft' })); tail.position.set(-2.4, 0.6, 0.6);
  const ring = beacon(1, '#ffd23f'), cat = group(body, head, tail), all = group(cat, ring), purr = new Spring(1, 90, 7);
  // Стоит мордой к тому, кто чешет: точка — в трёх метрах перед ним.
  cat.position.z = -3.1; ring.position.z = 0.2;
  let gone = -1, seen = false;
  return { root: all, update(dt, t, k) {
    if (k >= 0.999 && gone < 0) { gone = seen ? 0 : 99; if (seen) scene.audio.play('launch', { vol: 0.5, pitch: 0.5 }); } if (k < 0.5 && gone >= 0) gone = -1; seen = true;
    ring.visible = wants(k); ring.scale.setScalar(1 + Math.sin(t * 4) * 0.06);
    const calm = gone < 0, hum = clamp01((k - 0.1) / 0.9), br = Math.sin(t * 1.5) * 0.025 + (calm ? Math.sin(t * 55) * 0.006 * hum : 0);
    body.scale.set(1 - br * 0.4, purr.update(1 + br, dt), 1 + br * 0.5); head.rotation.set(Math.sin(t * 0.8) * 0.04 - hum * 0.18, -0.25 + hum * 0.2, Math.sin(t * (1 + hum * 2)) * (0.03 + hum * 0.14)); tail.rotation.z = Math.sin(t * (1.2 + hum * 4)) * (0.15 + hum * 0.4); head.position.y = 1.75 + br * 2;
    if (calm) { cat.position.set(0, 0, -3.1); cat.rotation.set(0, 0, 0); cat.scale.setScalar(1); cat.visible = true; return; }
    gone += dt; const q = gone;
    // Потянулся, подпрыгнул и укатился с мостика вниз, как и положено буханке.
    cat.visible = q < 3.4; const j = clamp01((q - 0.7) / 2.6); cat.scale.set(1 + 0.12 * Math.sin(Math.min(1, q / 0.7) * Math.PI), 1 + 0.25 * Math.sin(Math.min(1, q / 0.7) * Math.PI), 1);
    cat.position.set(-j * 13, 14 * j * (0.52 - j) * 2.6, -3.1 - j * 1.5); cat.rotation.z = j * 9;
  } };
};

/** Дверь домика. У подделки может висеть вверх ногами. */
const door: Make = ({ id, scene }) => {
  const n = Number(id.slice(4)), st = stateOf(scene), w = HOUSE.door * 2, h = HOUSE.doorHigh, hinge = new THREE.Group(), leaf = build(h, 0.9, (b) => {
    b.box(w - 0.04, h - 0.04, 0.12, ['#c85a7a', '#3f9ab0', '#d88a3a', '#7a5ac8', '#4fae6a'][n], 0, 0, 0, { c: 0.04 });
    for (const [y, q] of [[0.55, 0.62], [-0.5, 0.9]]) for (const s of [-1, 1]) b.box(w * 0.36, q, 0.04, '#fff0d8', s * w * 0.22, y, 0.06, { c: 0.02 }); b.puff(0.13, 0.13, 0.13, '#ffd23f', w * 0.36, 0.0, 0.12, { p: 2, seg: 3, f: 'metal' }); eye(b, 0, 0.62, 0.09, 0.09, C.teal); b.box(0.5, 0.1, 0.05, '#ffd23f', 0, -0.18, 0.08, { c: 0.02, f: 'metal' }); b.box(0.42, 0.34, 0.05, '#5a2a4a', 0, -h / 2 + 0.28, 0.07, { c: 0.03 });
  });
  leaf.position.set(w / 2, h / 2, 0); hinge.position.x = -w / 2; hinge.add(leaf);
  const root = group(hinge), a = HOUSES[n].rot * Math.PI / 2; hinge.rotation.order = 'YXZ'; const inner = group(hinge); inner.rotation.y = a; root.add(inner);
  let open = 0;
  return { root, update(dt, t, k) { const wrong = st.odd?.[n] === ODD.indexOf('door'); leaf.rotation.z = wrong ? Math.PI : 0; open = damp(open, k > 0.5 ? 1 : 0, 6, dt); const { scratch: q } = st, jolt = q.n === n && st.t < q.till ? Math.abs(Math.sin(t * 34)) * 0.16 : 0; hinge.rotation.y = -open * 1.9 - jolt * (1 - open) + (st.out >> n & 1 ? Math.sin(t * 2 + n) * 0.06 : 0); } };
};

/** Зубы идола: верхние уходят вверх, нижние вниз. */
const teeth: Make = () => {
  const row = (up: boolean) => build(3, 1, (b) => { for (let i = 0; i < 4; i++) b.box(0.84, 1.62, 0.62, i % 2 ? '#fff6e0' : '#ffeccc', -1.33 + i * 0.89, 0, 0, { c: 0.2, f: 'gloss', r: [0, 0, (i - 1.5) * (up ? -0.02 : 0.02)] }); if (up) b.box(0.84, 1.64, 0.64, '#ffd23f', -0.44, 0, 0.004, { c: 0.2, f: 'metal' }); }), top = row(true), low = row(false);
  let q = 0;
  return { root: group(top, low), update(dt, t, k) { q = damp(q, k, 5, dt); const j = k < 0.02 ? Math.max(0, Math.sin(t * 2.4)) * 0.03 : 0; top.position.y = 2.42 + q * 2 + j; low.position.y = 0.8 - q * 1.9 - j; low.visible = q < 0.98; } };
};

/** Плети поперёк дороги: сплетены и колются; пустят — втянутся в землю. */
const vines: Make = () => {
  const g = build(3, 0.8, (b) => {
    const r = seeded(77);
    for (let i = 0; i < 9; i++) { const x = -3 + i * 0.75, h = 1.9 + r() * 1.3, s = i % 2 ? 1 : -1; b.tube([[x, -0.2, 0], [x + s * 0.5, h * 0.35, 0.12 * s], [x - s * 0.35, h * 0.7, -0.1 * s], [x + s * 0.45, h, 0.1], [x + s * 0.75, h - 0.25, 0.12], [x + s * 0.6, h - 0.42, 0.1]], 0.1 - (i % 3) * 0.015, ['#2f8f4a', '#5a2a8f', '#3fb86a'][i % 3], { seg: 18, rad: 6, f: 'soft' }); for (let k = 0; k < 4; k++) b.cyl(0.001, 0.05, 0.22, '#ff4fa8', x + s * (k % 2 ? 0.3 : -0.05), 0.35 + k * h * 0.2, 0.16, { r: [1.2, 0, s * 0.6], seg: 5 }); }
    for (let i = 0; i < 5; i++) b.puff(0.34, 0.3, 0.2, [C.pink, C.sun, C.violet][i % 3], -2.4 + i * 1.2, 1.1 + (i % 2) * 0.8, 0.14, { p: 2.2, seg: 2, f: 'gloss' });
  });
  let q = -1;
  return { root: g, update(dt, t, k) { q = q < 0 ? k : damp(q, k, 3.5, dt); g.visible = q < 0.98; g.scale.set(1, Math.max(0.01, 1 - q), 1); g.rotation.z = Math.sin(t * 1.4) * 0.012; } };
};

/** Гриб-переросток из сида №42: растёт пружиной. */
const mega: Make = ({ scene }) => {
  const g = build(1.4, 0.8, (b) => {
    b.add(F.turn([[0.001, -0.05], [0.9, -0.02], [1.7, 0.14], [2.3, 0.42], [2.72, 0.5], [2.95, 0.3], [2.9, 0.02], [2.4, -0.2], [0.9, -0.4], [0.001, -0.42]].reverse() as [number, number][], 34), '#ff3f7a', 0, 0.03, 0, { f: 'gloss' });
    for (let i = 0; i < 11; i++) { const a = i * 0.572, s = 0.3 + (i % 3) * 0.14; b.puff(s, 0.13, s, '#fff0d8', Math.cos(a) * 2.45, 0.52, Math.sin(a) * 2.45, { p: 2.4, seg: 3 }); } b.add(new THREE.TorusGeometry(1.0, 0.06, 6, 30), '#ffd0dc', 0, 0.05, 0, { r: X90 }); b.pic(1.5, 1.5, words('mega', 256, 256, ['СИД', '42'], '#ff3f7a', '#fff0d8'), 0, 0.045, 0, { r: [-Math.PI / 2, 0, 0] });
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; shroom(b, Math.cos(a) * 2.7, 0, Math.sin(a) * 2.7, 0.7 + (i % 3) * 0.3, 0.32, i, 0.3, 10); } for (const q of [-0.35, 0.35]) eye(b, q, 0.12, 2.94, 0.2, C.teal);
  }), s = new Spring(0, 70, 5.5);
  const st = stateOf(scene); let first = true;
  // Посаженный дрожит бутоном, пока вокруг дерутся.
  return { root: g, update(dt, t, k) { if (first) { s.x = k; first = false; } const y = s.update(k > 0.05 ? 1 : st.bud ? 0.3 + Math.sin(t * 17) * 0.012 : 0, dt); g.visible = y > 0.02; g.scale.set(Math.max(0.01, y), Math.max(0.01, y * (2 - y)), Math.max(0.01, y)); g.rotation.y = (1 - clamp01(y)) * 3; } };
};

/** Гейзер: кольцо губ и столб пикселей, пока открыт кран. */
const geyser: Make = () => {
  const base = build(1, 0.8, (b) => { b.add(new THREE.TorusGeometry(1.12, 0.24, 10, 28), '#ff5a8a', 0, 0.06, 0, { r: X90, s: [1, 1, 0.8], f: 'gloss' }); b.cyl(1.0, 1.0, 0.03, '#12306a', 0, 0.012, 0, { seg: 24 }); for (let i = 0; i < 8; i++) { const a = i * 0.785; b.box(0.3, 0.2, 0.24, i % 2 ? '#8f7fc8' : '#c8b8f0', Math.cos(a) * 1.45, 0.08, Math.sin(a) * 1.45, { r: [0, -a, 0.1], c: 0.05 }); } });
  const n = 90, seed = new Float32Array(n * 4), r = seeded(12); for (let i = 0; i < n * 4; i++) seed[i] = r();
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); const uK = { value: 0 };
  const jet = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({ uniforms: { uT: SLOP_TIME, uK }, vertexShader: 'attribute vec4 seed; uniform float uT, uK; varying vec3 vC; void main(){ float l = fract(uT * (1.1 + seed.x * .8) + seed.y), h = mix(.5, 5.2, uK) * l, a = seed.z * 6.283 + l * 2., w = .25 + l * l * mix(.2, 1.0, uK); vec3 p = vec3(cos(a) * w * seed.w * 1.4, h, sin(a) * w * seed.w * 1.4); float s = (.10 + seed.x * .16) * (1. - l * .7) * mix(.35, 1., uK); vC = mix(vec3(.05, .55, 1.), seed.y > .7 ? vec3(1., .3, .7) : vec3(.75, 1., 1.), step(.4, seed.w)); gl_Position = projectionMatrix * modelViewMatrix * vec4(floor(p * 7.) / 7. + position * s, 1.); }', fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC * 1.3, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }), n);
  jet.frustumCulled = false;
  return { root: group(base, jet), update(dt, _t, k) { uK.value = damp(uK.value, k, 5, dt); } };
};

/** Летучий камень с лужайкой, лист кувшинки, шляпка-лифт. Верх — ровно на высоте площадки. */
const boulder: Make = () => {
  const g = build(1, 0.8, (b) => { b.art(sculpt('slop-boulder', () => flesh([{ a: [0, -0.62, 0], ra: 1.1, s: [1.1, 0.55, 1.1] }, { a: [0.5, -0.9, 0.4], ra: 0.6 }, { a: [-0.5, -1.2, -0.2], ra: 0.5 }], { cell: 0.2, k: 0.4 })), bark(3)); b.plate(2.8, 0.14, 2.8, 0.7, '#8fdc3a', 0, -0.07, 0, { f: 'soft', c: 0.05 }); for (const q of [-1, 1]) eye(b, q * 0.4, -0.55, 1.18, 0.2, C.pink); shroom(b, 1.05, 0, -1.05, 0.4, 0.2, 1, 0.2, 9); });
  return { root: g };
};
const leaf: Make = ({ id }) => {
  const g = build(1, 1, (b) => {
    const s = new THREE.Shape(), R = 1.72; for (let i = 0; i <= 40; i++) { const a = 0.16 + (i / 40) * (6.283 - 0.32), k = R * (1 + 0.035 * Math.sin(a * 9)); i ? s.lineTo(Math.sin(a) * k, Math.cos(a) * k) : s.moveTo(Math.sin(a) * k, Math.cos(a) * k); } s.lineTo(0, 0.2);
    b.add(F.form('slop-leaf', () => new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelOffset: -0.05, bevelSegments: 1 }).rotateX(-Math.PI / 2)), '#3fc86a', 0, -0.172, 0, { f: 'gloss' });
    for (let i = 0; i < 9; i++) { const a = 0.4 + i * 0.68; b.box(0.05, 0.02, 1.4, '#a8f07a', Math.sin(a) * 0.78, 0.0, Math.cos(a) * -0.78, { r: [0, -a, 0], c: 0 }); } b.puff(0.4, 0.16, 0.4, '#ff8fc8', 1.1, 0.06, 1.0, { p: 2.4, seg: 3 }); b.puff(0.3, 0.22, 0.34, '#e0245e', -1.15, 0.1, 0.85, { p: 2.4, seg: 3, f: 'gloss' }); eye(b, -1.15, 0.2, 1.0, 0.07, INK);
  });
  g.rotation.y = id === 'leafA' ? 0.6 : 2.2; return { root: group(g), update(_dt, t) { g.rotation.z = Math.sin(t * 1.3) * 0.008; } };
};
const cap: Make = () => ({ root: build(3, 0.9, (b) => {
  b.add(F.turn([[0.001, -1.2], [1.2, -1.15], [2.9, -0.72], [3.25, -0.42], [3.28, -0.16], [3.05, 0], [0.001, 0]], 34), '#ff8a2a', 0, 0, 0, { f: 'gloss' }); b.add(F.turn([[0.6, -1.16], [1.6, -1.08], [2.95, -0.7]].reverse() as [number, number][], 30), '#fff0c0', 0, -0.03, 0, { f: 'leaf' });
  for (let i = 0; i < 10; i++) { const a = i * 0.63; b.cyl(0.26 + (i % 3) * 0.08, 0.26 + (i % 3) * 0.08, 0.02, '#fff6da', Math.cos(a) * 2.45, 0.004, Math.sin(a) * 2.45, { seg: 14, c: 0 }); } b.pic(2.6, 2.6, words('lift', 384, 384, ['ЛИФТ', 'только вверх'], '#ff8a2a', '#fff6da'), 0, 0.008, 0, { r: [-Math.PI / 2, 0, 0] });
  b.add(F.turn([[0.9, -18], [0.8, -9], [0.7, -4], [0.75, -2], [1.1, -1.1]], 16), '#fff0d8', 0, 0, 0, { f: 'soft' }); for (let i = 0; i < 9; i++) b.add(F.turn([[0.74, 0], [1.05, 0.05], [1.0, 0.12], [0.7, 0.2]], 14), '#ffd8a8', 0, -2.4 - i * 1.6, 0, { f: 'soft' });
}) });

/** Дождевик: надувается и пыхает спорами. */
const puffball: Make = ({ scene }) => {
  const g = build(1, 0.75, (b) => { b.puff(1.7, 1.4, 1.7, '#ffe0b0', 0, 0.62, 0, { p: 2.3, seg: 6, f: 'soft' }); for (let i = 0; i < 12; i++) { const a = i * 2.4, y = 0.4 + (i % 5) * 0.2, d = Math.sqrt(Math.max(0, 1 - ((y - 0.62) / 0.72) ** 2)) * 0.84; b.puff(0.2, 0.12, 0.2, '#e0558a', Math.cos(a) * d, y, Math.sin(a) * d, { p: 2.2, seg: 2 }); } b.add(new THREE.TorusGeometry(0.2, 0.08, 7, 16), '#8a2a5a', 0, 1.32, 0, { r: X90 }); for (const q of [-1, 1]) eye(b, q * 0.3, 0.75, 0.74, 0.15, C.violet); });
  const s = new Spring(1, 160, 8), p = new THREE.Vector3(); let was = 0;
  return { root: g, update(dt, _t, k) { if (k >= 0.99 && was < 0.99) { s.kick(-9); g.getWorldPosition(p); p.y += 1.2; scene.fx.burst('soaked', p, '#c8ff5a'); scene.fx.burst('land', p, '#ff9ad0'); } was = k; const y = s.update(k >= 0.99 ? 0.6 : 0.82 + k * 0.75, dt); g.scale.set(y, y * (1 + Math.sin(k * 40) * 0.03 * k), y); } };
};

/** Кулачок-колотушка у двери. */
const bell: Make = () => {
  const fist = build(1, 1, (b) => { b.puff(0.24, 0.22, 0.2, '#ffb27a', 0, 0, 0.1, { p: 3, seg: 4 }); for (let i = 0; i < 6; i++) b.puff(0.06, 0.12, 0.1, '#ff9a5a', -0.1 + i * 0.04, -0.01, 0.2, { p: 2.4, seg: 2 }); b.cyl(0.07, 0.08, 0.2, '#ff4fa8', 0, 0.16, 0.08, { seg: 9 }); }), plate = build(1, 1, (b) => { b.cyl(0.2, 0.22, 0.05, '#ffd23f', 0, 0, 0.0, { r: X90, seg: 18, f: 'metal' }); }), ring = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.025, 6, 28), glow('#ffd23f', 2.6)), s = new Spring(0, 160, 6);
  let was = 0; fist.position.y = 0;
  return { root: group(plate, fist, ring), update(dt, t, k) { if (k > 0.9 && was < 0.9) s.kick(-14); was = k; ring.visible = wants(k); ring.scale.setScalar(1 + 0.1 * Math.sin(t * 5)); fist.rotation.x = s.update(wants(k) ? Math.max(0, Math.sin(t * 3)) * -0.25 : 0, dt); } };
};

/** Банка с сидом. В руках — та же банка. */
const seed: Make = ({ scene }) => {
  const g = build(0.7, 0.9, (b) => { b.cyl(0.2, 0.2, 0.05, '#c97a4a', 0, 0.03, 0, { seg: 16 }); b.cyl(0.23, 0.23, 0.06, '#e0245e', 0, 0.55, 0, { seg: 16, f: 'gloss' }); b.puff(0.24, 0.3, 0.24, '#ffd23f', 0, 0.28, 0, { p: 2.2, seg: 4, f: 'gloss' }); b.tube([[0, 0.4, 0], [0.04, 0.47, 0.02], [0.1, 0.5, 0]], 0.02, '#3fc86a', { seg: 5, rad: 5 }); for (const q of [-1, 1]) eye(b, q * 0.06, 0.31, 0.11, 0.035, INK); b.pic(0.24, 0.12, words('seed', 160, 80, ['SEED 42'], '#fff6da', INK), 0, 0.14, 0.205); });
  const jar = new THREE.Mesh(F.cyl(0.21, 0.21, 0.5, 18, 0.02), mat('#d8fff6', { opacity: 0.32, rough: 0.05 })); jar.position.y = 0.28; const halo = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.02, 6, 30).rotateX(Math.PI / 2), glow('#ffd23f', 2.6)), all = group(g, jar, halo), st = stateOf(scene), home = new THREE.Vector3(); let placed = false;
  return { root: all, update(dt, t, k) {
    // В руках (так модель просит сам движок: без времени) кольцо не нужно.
    if (dt === 0 && t === 0) { halo.visible = false; g.position.y = jar.position.y - 0.28; return; }
    all.visible = wants(k); if (!all.visible || !all.parent) return;
    if (!placed) { placed = true; home.copy(all.position); }
    if (st.seedAt) all.position.set(...st.seedAt); else all.position.copy(home);
    const y = 0.12 + Math.sin(t * 2.2) * 0.06; g.position.y = y; jar.position.y = y + 0.28; g.rotation.y = jar.rotation.y = t * 0.8; halo.position.y = 0.05; halo.scale.setScalar(1 + 0.12 * Math.sin(t * 4)); } };
};
const bed: Make = () => {
  const g = build(1, 0.8, (b) => { for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; if (i === 4) continue; b.box(0.5, 0.26 + (i % 2) * 0.08, 0.1, i % 3 ? '#ffb45a' : '#ff8a5a', Math.sin(a) * 1.72, 0.14, Math.cos(a) * 1.72, { r: [0.05, a, 0.03], c: 0.03 }); } }), s = build(1.4, 0.9, (b) => { b.cyl(0.04, 0.05, 1.2, C.wood, 0, 0.6, 0, { seg: 6 }); b.box(1.25, 0.5, 0.07, '#7a3f22', 0, 1.15, 0.04, { c: 0.04, r: [0, 0, -0.05] }); b.pic(1.15, 0.42, words('bed', 384, 140, ['САЖАТЬ СЮДЫ'], '#d8f6a0', '#1f5a3a'), 0, 1.15, 0.08, { r: [0, 0, -0.05] }); });
  s.position.set(1.3, 0, -1.6); const ring = beacon(1.3, '#c8ff5a'); let k0 = 0;
  return { root: group(g, s, ring), update(dt, t, k) { k0 = damp(k0, k >= 0.999 ? 1 : 0, 3, dt); ring.visible = wants(k); ring.scale.setScalar(1 + 0.05 * Math.sin(t * 4)); g.scale.setScalar(1 + k0 * 0.75); s.visible = k0 < 0.5; } };
};
const tap: Make = () => {
  const base = build(1.3, 0.8, (b) => { b.art(sculpt('slop-valve', () => flesh([{ a: [0, -0.1, 0], b: [0, 0.85, 0], ra: 0.24, rb: 0.17 }, { a: [0, 0.95, 0], ra: 0.26 }, { a: [0, 0.75, 0.1], b: [0, 0.7, 0.45], ra: 0.13 }, { a: [0, 0.7, 0.45], b: [0, 0.52, 0.5], ra: 0.13, rb: 0.15 }], { cell: 0.075, k: 0.12 })), blend('chrome', '#6a7ad0', '#e8f0ff', '#ffc0e0')); }), wheel = build(1, 1, (b) => { b.add(new THREE.TorusGeometry(0.3, 0.05, 8, 26), '#ff3f6a', 0, 0, 0, { r: X90, f: 'gloss' }); for (let i = 0; i < 5; i++) { const a = i * 1.257; b.box(0.28, 0.05, 0.06, '#ff3f6a', Math.cos(a) * 0.15, 0, -Math.sin(a) * 0.15, { r: [0, a, 0], c: 0.015 }); b.puff(0.12, 0.12, 0.12, '#fff0d8', Math.cos(a) * 0.3, 0.02, -Math.sin(a) * 0.3, { p: 2.2, seg: 2 }); } b.cyl(0.06, 0.06, 0.16, '#ffd23f', 0, -0.05, 0, { seg: 8, f: 'metal' }); }); wheel.position.y = 1.3; const ring = beacon(0.75, '#5ff2ff'); let turn = 0;
  return { root: group(base, wheel, ring), update(dt, t, k) { turn = damp(turn, k > 0.9 ? 1 : 0, 5, dt); wheel.rotation.y = -turn * 5 - (k > 0.9 ? Math.sin(t * 14) * 0.05 : 0); wheel.position.y = 1.3 - turn * 0.12; ring.visible = wants(k); ring.scale.setScalar(1 + 0.08 * Math.sin(t * 5)); } };
};
/** Лейка: держат — льёт. */
const can: Make = () => {
  const c = build(1, 0.9, (b) => { b.cyl(0.26, 0.3, 0.46, '#4fd6ff', 0, 0, 0, { seg: 18, c: 0.04, f: 'gloss' }); b.tube([[0.2, -0.1, 0], [0.5, 0.05, 0], [0.72, 0.3, 0]], 0.055, '#2fa8e0', { seg: 8, rad: 7 }); b.cyl(0.15, 0.07, 0.1, '#2fa8e0', 0.76, 0.35, 0, { r: [0, 0, -0.7], seg: 12 }); b.tube([[-0.24, 0.16, 0], [-0.5, 0.2, 0], [-0.5, -0.12, 0], [-0.27, -0.14, 0]], 0.035, '#ff4fa8', { seg: 12, rad: 6 }); for (const q of [-1, 1]) eye(b, q * 0.09, 0.05, 0.27, 0.07, INK); b.pic(0.4, 0.1, words('can', 256, 64, ['НЕ ВОДА'], '#ffe23a', INK), 0, -0.13, 0.293); });
  const post = build(1, 0.8, (b) => { b.cyl(0.3, 0.36, 0.85, C.wood, 0, 0.42, 0, { seg: 10, c: 0.05 }); shroom(b, 0.36, 0, 0.1, 0.3, 0.16, 2, 0.3, 8); }), ring = beacon(0.85, '#5ff2ff'), drops = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), glow('#8fe9ff', 1.6), 14), m = new THREE.Matrix4(); c.position.y = 1.15; drops.frustumCulled = false; let q = 0, last = 0;
  return { root: group(c, post, ring, drops), update(dt, t, k) { const pour = k > last + 1e-4 && k < 0.999; last = k; q = damp(q, pour ? 1 : 0, 7, dt); c.rotation.z = -q * 0.75; c.position.y = 1.15 + q * 0.2; ring.visible = wants(k); drops.visible = q > 0.2; for (let i = 0; i < 14; i++) { const l = (t * 1.6 + i / 14) % 1; m.makeTranslation(0.95 + l * 0.7, 1.25 - l * l * 1.6, Math.sin(i * 9) * 0.12); drops.setMatrixAt(i, m); } drops.instanceMatrix.needsUpdate = true; } };
};

/** Плита капчи: картинка меняется по событию, верная — зеленеет, ошибка — краснеет. */
const captcha: Make = ({ id, scene }) => {
  const n = PLATES.findIndex((q) => q.id === id), st = stateOf(scene), w = PLATE_HALF * 2, frame = build(0.3, 1, (b) => { for (const [x, z, a] of [[0, 1, 0], [0, -1, 0], [1, 0, 1], [-1, 0, 1]] as const) b.box(w + 0.34, 0.09, 0.2, '#6d5aa8', x * (PLATE_HALF + 0.08), 0.035, z * (PLATE_HALF + 0.08), { r: [0, a * Math.PI / 2, 0], c: 0.04 }); for (const x of [-1, 1]) for (const z of [-1, 1]) b.puff(0.36, 0.2, 0.36, '#ffd23f', x * (PLATE_HALF + 0.08), 0.07, z * (PLATE_HALF + 0.08), { p: 2.4, seg: 3, f: 'gloss' }); });
  const geo = new THREE.PlaneGeometry(w, w).rotateX(-Math.PI / 2), pic = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: captchaSheet(), color: '#b4acc6', roughness: 0.6, emissiveMap: captchaSheet(), emissive: '#ffffff', emissiveIntensity: 0.06 })), uv = geo.getAttribute('uv') as THREE.BufferAttribute, rim = new THREE.Mesh(new THREE.RingGeometry(PLATE_HALF * 1.24, PLATE_HALF * 1.41, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2), glow('#ffffff', 1.6).clone()), rm = rim.material as THREE.MeshStandardMaterial, pm = pic.material as THREE.MeshStandardMaterial, col = new THREE.Color(); pic.position.y = 0.022; rim.position.y = 0.03; pic.receiveShadow = true;
  let shown = -1, flip = 1;
  return { root: group(frame, pic, rim), update(dt, t, k) {
    const on = st.round > 0 && st.pics.length === 9, want = on ? st.pics[n] : -1; if (want !== shown) { flip = Math.max(0, flip - dt * 6); if (flip === 0) { shown = want; if (shown >= 0) for (let i = 0; i < 4; i++) uv.setXY(i, ((shown % 4) + (i % 2 ? 0.985 : 0.015)) / 4, 1 - (Math.floor(shown / 4) + (i < 2 ? 0.015 : 0.985)) / 3); uv.needsUpdate = true; } } else flip = Math.min(1, flip + dt * 5);
    pic.scale.set(Math.max(0.02, flip), 1, 1); pic.visible = shown >= 0; const good = on && (st.good >> n & 1) === 1, bad = (st.bad.get(n) ?? 0) > st.t, hint = wants(k) || k >= 0.999;
    col.set(bad ? '#ff2f45' : good ? '#4fff7a' : hint ? '#ffe25a' : '#7a6ad0'); rm.color.lerp(col, 1 - Math.exp(-dt * 12)); rm.emissive.copy(rm.color); rm.emissiveIntensity = bad || good ? 1.8 + Math.sin(t * 9) * 0.6 : hint ? 1.1 + Math.sin(t * 5) * 0.4 : 0.35; pm.emissiveIntensity = good ? 0.3 : 0.06;
  } };
};
/** Перо над ладонью. */
const tickle: Make = () => {
  const f = build(1.4, 1, (b) => { b.tube([[0, 0, 0], [0.04, 0.6, 0], [0.2, 1.3, 0]], 0.025, '#fff6e0', { seg: 8, rad: 5 }); for (let i = 0; i < 9; i++) for (const q of [-1, 1]) b.add(F.leaf(0.42 - Math.abs(i - 4) * 0.03, 0.12, 0.4), i % 2 ? '#ff4fa8' : '#ffd23f', 0.04 + i * 0.016, 0.42 + i * 0.1, 0, { r: [0.3, q * Math.PI / 2 + (q > 0 ? 0 : 0), 0], f: 'leaf' }); }), ring = beacon(1.7, '#ff4fa8'), all = group(f, ring);
  return { root: all, update(_dt, t, k) { all.visible = wants(k); f.position.set(Math.sin(t * 5) * 0.3, 0.7 + Math.sin(t * 9) * 0.12, 0); f.rotation.z = Math.sin(t * 9) * 0.5; ring.scale.setScalar(1 + 0.06 * Math.sin(t * 5)); } };
};
/** Лишний палец: сам палец рисует рука, здесь — кольцо и ход рывка. */
const rip: Make = ({ scene }) => { const st = stateOf(scene), ring = beacon(1.5, '#ff4f6a'), all = group(ring); return { root: all, update(_dt, t, k) { all.visible = wants(k); st.rip = k; ring.scale.setScalar(1 + 0.08 * Math.sin(t * 7)); } }; };
const nothing: Make = () => ({ root: new THREE.Group() });

/** Дальше range метров механизм не рисуем; flat — мелочь, от которой и тень не нужна. */
const near = (make: Make, range: number, flat = false): Make => (o) => {
  const m = make(o), st = stateOf(o.scene);
  if (flat) m.root.traverse((q) => { q.castShadow = false; });
  return { root: m.root, update(dt, t, k) { m.root.visible = true; m.update?.(dt, t, k); if (m.root.position.distanceTo(st.eye) > range) m.root.visible = false; } };
};
export const SLOP_MACHINES: NonNullable<LevelClient['machines']> = {
  fatcat: nothing, pet: near(pet, 80), door: near(door, 46), teeth: near(teeth, 60), vines: near(vines, 60), mega: near(mega, 75), geyser: near(geyser, 60), boulder: near(boulder, 80), leaf: near(leaf, 70), cap: near(cap, 85), puffball: near(puffball, 45), bell: near(bell, 24, true),
  seed: near(seed, 30, true), bed: near(bed, 40, true), tap: near(tap, 40, true), can: near(can, 36, true), captcha: near(captcha, 42, true), tickle: near(tickle, 60, true), rip: near(rip, 60, true),
};
