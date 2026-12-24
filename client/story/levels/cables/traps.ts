/** Ловушки каньона: искрящий разрыв (прыгай), свисающий пучок (пригнись), дуга между клещами (уйди вбок). */
import * as THREE from 'three';
import type { LevelClient } from '../../contracts';
import type { Builder } from '../../../world/props/build';
import * as F from '../../../world/props/forms';
import { piece } from '../../../world/props/factoryKit';
import { sparks } from '../../../world/props/factoryFx';
import { shaftClock } from './shaft';

const C = { ink: '#12163a', frame: '#3a4590', steel: '#a9b8ee', copper: '#ff9a4a', amber: '#ffb04a', pink: '#ff3fa0', cyan: '#22e2f5', red: '#ff3a48' } as const;
const X90 = [0, 0, Math.PI / 2] as const;
type Make = NonNullable<LevelClient['machines']>[string];

const boltGeo = new THREE.PlaneGeometry(1, 1);
let boltMat: THREE.ShaderMaterial | undefined;
/** Разряд на плоскости: три ломаные жилы в аддитивном свете; сила — в цвете вершин экземпляра. */
function bolt(w: number, h: number): { mesh: THREE.Mesh; power(k: number): void } {
  boltMat ??= new THREE.ShaderMaterial({
    uniforms: { uT: shaftClock, uK: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT, uK; varying vec2 vU; float h(float p) { return fract(sin(p * 91.7) * 43758.5); } float n(float x, float s) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h(i + s), h(i + 1. + s), f) - .5; }
      void main() { float s = floor(uT * 18.), a = 0.; for (int i = 0; i < 3; i++) { float q = float(i) * 7.3 + s, x = .5 + (n(vU.y * 5., q) * .5 + n(vU.y * 13., q + 3.) * .22) * smoothstep(0., .2, vU.y) * smoothstep(1., .8, vU.y); float d = abs(vU.x - x); a += .012 / (d + .012) * .5 + .003 / (d + .003); } a *= smoothstep(.5, .3, abs(vU.x - .5)); gl_FragColor = vec4(vec3(.35, .8, 1.) * a * uK, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = boltMat.clone(); m.uniforms.uT = shaftClock;
  const mesh = new THREE.Mesh(boltGeo, m); mesh.scale.set(w, h, 1); mesh.renderOrder = 12;
  return { mesh, power(k) { m.uniforms.uK.value = k; mesh.visible = k > 0.02; } };
}

/** Разрыв изоляции: медь торчит веером, над ним табличка со стрелкой вверх. */
const spark: Make = () => {
  const root = new THREE.Group();
  piece(root, 'cables-spark', 1, (b: Builder) => {
    for (const s of [-1, 1]) { b.add(F.cyl(0.3, 0.2, 0.42, 12, 0.03), C.ink, s * 0.62, 0, 0, { r: [0, 0, s * Math.PI / 2] }); b.add(F.cyl(0.33, 0.33, 0.1, 12, 0.02), C.amber, s * 0.86, 0, 0, { r: X90 }); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; b.tube([[s * 0.46, Math.sin(a) * 0.1, Math.cos(a) * 0.1], [s * 0.26, Math.sin(a) * 0.2 + 0.05, Math.cos(a) * 0.2], [s * (0.08 + (i % 3) * 0.04), Math.sin(a) * 0.42 + 0.08, Math.cos(a) * 0.42]], 0.022, C.copper, { seg: 5, rad: 4, f: 'metal' }); } }
    b.lamp(F.puff(0.24, 0.24, 0.24, 2.2, 2), '#bff2ff', 5, 0, 0.05, 0);
    for (const s of [-1, 1]) { b.box(0.05, 0.75, 0.05, C.steel, 0, 0.1, s * 0.78, { c: 0.01, f: 'metal' }); b.lamp(F.box(0.09, 0.09, 0.09, 0.02), C.red, 4, 0, 0.52, s * 0.78); }
    b.box(0.07, 0.08, 1.6, C.steel, 0, -0.3, 0, { c: 0.01, f: 'metal' });
  }, 0.9);
  const s = sparks(1.5), z = bolt(1.7, 0.9); z.mesh.position.y = 0.28; z.mesh.rotation.set(0, Math.PI / 2, 0); root.add(s, z.mesh);
  return { root, update(_dt, t, k) { const on = k > 0.6 ? 1 : 0; s.visible = on > 0; z.power(on * (0.6 + 0.4 * Math.sin(t * 31) * Math.sin(t * 7.7))); } };
};
/** Пучок сверху: перетянут стяжками, концы искрят, на нём болтается ботинок того, кто не пригнулся. */
const bundle: Make = () => {
  const root = new THREE.Group();
  const p = piece(root, 'cables-bundle', 8, (b: Builder) => {
    const cols = ['#5a1f63', '#17505e', '#3d2370', '#1f2a6e', '#7a1f4c', '#1b5a4a'];
    for (let i = 0; i < 15; i++) { const a = i * 2.4, R = 0.1 + Math.sqrt(i / 15) * 0.62, x = Math.cos(a) * R * 0.4, z = Math.sin(a) * R * 1.35, low = 1.5 + ((i * 7) % 5) * 0.1; b.tube([[x * 1.6, 11, z * 1.7], [x, 6, z * 0.6], [x * 1.1, 3.2, z], [x * 1.4, low + 0.5, z * 1.15], [x * 1.7, low, z * 1.25]], 0.075 + (i % 3) * 0.02, cols[i % 6]!, { seg: 12, rad: 6 }); b.cyl(0.1, 0.1, 0.12, C.steel, x * 1.7, low - 0.02, z * 1.25, { seg: 7, c: 0.01, f: 'metal' }); b.lamp(F.puff(0.1, 0.1, 0.1, 2.2, 1), i % 2 ? C.pink : C.cyan, 3.4, x * 1.7, low - 0.1, z * 1.25); }
    for (const y of [2.5, 4.2, 6.4]) b.add(F.form(`strap${y}`, () => new THREE.TorusGeometry(0.62, 0.06, 6, 16).rotateX(Math.PI / 2).scale(0.62, 1, 1.32)), C.amber, 0, y, 0);
    b.tube([[0.2, 2.6, 0.9], [0.24, 2.1, 1.0], [0.22, 1.86, 1.0]], 0.018, '#f3f7ff', { seg: 4, rad: 4 }); b.box(0.2, 0.14, 0.34, '#d8483c', 0.22, 1.76, 1.04, { c: 0.05 }); b.box(0.18, 0.18, 0.16, '#d8483c', 0.22, 1.86, 0.96, { c: 0.05 }); b.box(0.22, 0.05, 0.38, '#f3f7ff', 0.22, 1.68, 1.04, { c: 0.02 });
  }, 0.95);
  return { root, update(_dt, t) { const a = root.position.x; p.rotation.z = Math.sin(t * 1.1 + a) * 0.02; p.rotation.x = Math.sin(t * 0.8 + a * 2) * 0.025; } };
};
/** Клещи-катушки сверху и снизу кабеля; между ними по расписанию бьёт дуга. */
const arc: Make = () => {
  const root = new THREE.Group();
  piece(root, 'cables-arc', 3, (b: Builder) => {
    for (const [y, s] of [[2.55, 1], [-0.45, -1]] as const) { b.box(0.5, 0.2, 1.9, C.frame, 0, y + s * 0.2, 0, { c: 0.05 }); b.cyl(0.26, 0.34, 0.24, C.ink, 0, y, 0, { seg: 14, c: 0.03 }); for (let i = 0; i < 3; i++) b.cyl(0.2 - i * 0.03, 0.2 - i * 0.03, 0.06, '#f3e2c0', 0, y - s * (0.16 + i * 0.09), 0, { seg: 12, c: 0.02 }); b.lamp(F.puff(0.2, 0.2, 0.2, 2.2, 2), C.cyan, 3.6, 0, y - s * 0.46, 0); }
    for (const s of [-1, 1]) { b.box(0.16, 3.4, 0.16, C.frame, 0, 1.05, s * 0.92, { c: 0.04 }); for (let i = 0; i < 6; i++) b.box(0.18, 0.2, 0.18, i % 2 ? C.amber : C.ink, 0, 0.1 + i * 0.36, s * 0.92, { c: 0.01 }); b.lamp(F.box(0.2, 0.14, 0.2, 0.03), C.red, 4, 0, 2.9, s * 0.92); }
    b.tube([[0, 2.9, 0.4], [0.3, 5, 0.7], [-0.2, 9, 0.5], [0, 14, 0]], 0.09, C.ink, { seg: 12, rad: 6 });
  }, 0.95);
  const a = bolt(1.6, 2.6), b = bolt(1.6, 2.6); a.mesh.position.y = b.mesh.position.y = 1.05; a.mesh.rotation.y = Math.PI / 2; b.mesh.rotation.y = Math.PI / 4; root.add(a.mesh, b.mesh);
  return { root, update(_dt, t, k) { const p = k >= 1 ? 2.4 : k > 0 ? k * 0.7 * (Math.sin(t * 40) > 0 ? 1 : 0.2) : 0; a.power(p); b.power(p * 0.7); } };
};

export const TRAPS: NonNullable<LevelClient['machines']> = { spark, bundle, arc };
