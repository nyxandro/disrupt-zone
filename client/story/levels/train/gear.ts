/** Свой вид механизмов: дрон-такси, запасная платформа, горящая корма. */
import * as THREE from 'three';
import type { LevelClient } from '../../contracts';
import { bar, piece, raw, rod } from '../../../world/props/factoryKit';
import * as F from '../../../world/props/forms';
import { CARS, HALF } from '../../../../shared/story/levels/train/layout';
import { tag } from './art';
import { heap } from './land';
import { CARGO_PROPS } from './props/cargo';
import { CAR_PROPS, T, Z90, drift } from './props/cars';
import { NOISE, SKY_TIME } from './sky';

type Make = NonNullable<LevelClient['machines']>[string];
/** Невидимое: заслоны из воздуха и балки, которые рисует passing.ts. */
const none: Make = () => ({ root: new THREE.Group() });

/** Четыре курьерских дрона тащат один поддон с шашечками. */
const taxi: Make = ({ scene, id }) => {
  const root = new THREE.Group();
  root.add(heap((b) => {
    b.box(2.9, 0.26, 2.9, '#2b3168', 0, -0.16, 0, { c: 0.05 }); raw(b, 2.8, 0.05, 2.8, T.yellow, 0, -0.022, 0); for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) if ((i + k) % 2 && (i < 1 || i > 6 || k < 1 || k > 6)) raw(b, 0.34, 0.012, 0.34, '#1b1a2b', -1.2 + i * 0.343, 0.004, -1.2 + k * 0.343);
    raw(b, 1.9, 0.012, 1.9, '#5b6796', 0, 0.005, 0); for (const s of [-1, 1]) { b.box(2.9, 0.5, 0.1, T.yellow, 0, 0.25, s * 1.4, { c: 0.03 }); for (let i = 0; i < 10; i++) for (const k of [0, 1]) if ((i + k) % 2) raw(b, 0.28, 0.17, 0.02, '#1b1a2b', -1.26 + i * 0.28, 0.16 + k * 0.17, s * 1.455); bar(b, 2.6, 0.05, 0.05, T.sodium, 4, 0, -0.3, s * 1.3); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) { rod(b, 0.03, 0.03, 3.1, '#a3b0da', x * 1.42, 1.7, z * 1.42, { seg: 5 }); b.cyl(0.42, 0.34, 0.26, '#e9843a', x * 1.42, 3.36, z * 1.42, { seg: 14, c: 0.05 }); b.cyl(0.2, 0.3, 0.16, '#2b3168', x * 1.42, 3.56, z * 1.42, { seg: 12 }); b.lamp(F.puff(0.14, 0.1, 0.05, 2, 2), '#ff2a30', 4, x * 1.42, 3.36, z * 1.42 + 0.41); for (const a of [0.78, 2.36]) raw(b, 1.5, 0.07, 0.1, '#5a66a8', x * 1.42, 3.46, z * 1.42, { r: [0, a, 0] }); for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { b.cyl(0.07, 0.07, 0.12, '#1b1a2b', x * 1.42 + p * 0.53, 3.54, z * 1.42 + q * 0.53, { seg: 8 }); b.add(new THREE.TorusGeometry(0.34, 0.02, 5, 18), T.yellow, x * 1.42 + p * 0.53, 3.6, z * 1.42 + q * 0.53, { r: Z90 }); } }
    b.box(1.1, 0.34, 0.3, '#ffd23f', 0, 3.4, 0, { c: 0.06 }); for (const s of [-1, 1]) raw(b, 2.7, 0.05, 0.05, '#a3b0da', 0, 3.36, s * 1.42); raw(b, 0.05, 0.05, 2.7, '#a3b0da', 0, 3.36, 0); for (const s of [1, -1]) tag(b, 'spare', 0.9, 0, 3.4, s * 0.156, [0, s > 0 ? 0 : Math.PI, 0]);
  }));
  const fans: THREE.Object3D[] = []; for (const x of [-1, 1]) for (const z of [-1, 1]) for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const f = piece(root as THREE.Group, 'taxiFan', 1, (b) => { b.box(0.6, 0.014, 0.07, '#dfe8ff', 0, 0, 0, { c: 0 }); b.box(0.07, 0.014, 0.6, '#dfe8ff', 0, 0, 0, { c: 0 }); }, 1); f.position.set(x * 1.42 + p * 0.53, 3.62, z * 1.42 + q * 0.53); fans.push(f); }
  const was = new THREE.Vector3(NaN, 0, 0), at = new THREE.Vector3();
  return { root, update(dt, t) {
    fans.forEach((f, i) => { f.rotation.y += dt * (i % 2 ? 34 : -34); }); at.copy(root.position); const v = Number.isNaN(was.x) ? 0 : at.distanceTo(was) / Math.max(dt, 1e-3); was.copy(at);
    // Летит чуть носом вниз; настил под ногами остаётся ровным настолько, чтобы не проваливаться.
    root.rotation.x = Math.sin(t * 2.3) * 0.006; root.rotation.z = Math.sin(t * 1.9) * 0.006; scene.audio.loop('jet', `taxi:${id}`, { at: [at.x, at.y + 3, at.z], vol: 0.35 + Math.min(0.4, v * 0.15), pitch: 1.5 + v * 0.08 });
  } };
};

/** Запасная платформа: пока ворота закрыты — стоит, открыли — Дедлайн сорвал её с рельсов. */
const spare: Make = ({ scene }) => {
  const root = new THREE.Group(), [z0, z1] = CARS.spare, L = z1 - z0;
  root.add(heap((b) => {
    b.in(0, 0.3, 0, [0, 0, 0], () => {
      b.box(HALF * 2, 0.3, L, '#8d6a55', 0, -0.15, 0, { c: 0.03 }); for (let i = 0; i < 24; i++) raw(b, HALF * 2 - 0.1, 0.02, L / 24 - 0.05, i % 3 ? '#97755f' : '#7c5b4c', 0, 0.008, -L / 2 + (i + 0.5) * L / 24); raw(b, HALF * 2 - 0.5, 0.45, L - 0.6, '#2b3168', 0, -0.52, 0); for (const s of [-1, 1]) { raw(b, 0.1, 0.12, L, T.yellow, s * (HALF - 0.05), 0.06, 0); for (let i = 0; i < 6; i++) raw(b, 0.12, 0.7, 0.16, '#5a66a8', s * (HALF - 0.1), 0.35, -L / 2 + 1 + i * 2); }
      for (const z of [-L / 2 + 2.3, L / 2 - 2.3]) b.in(0, -1.35, z, [0, 0, 0], () => CAR_PROPS.bogie.make(b, 0));
      // Два ящика стоят ровно там, где о них спотыкаются: ворота запасной платформы в shared/…/gear.ts.
      b.box(1.8, 1.2, 2.4, '#e8743a', -1.5, 0.6, -0.8, { c: 0.04 }); b.box(1.7, 1.2, 2.2, '#1fa7a0', 1.55, 0.6, 2.5, { c: 0.04 }); for (const [x, z, w] of [[-1.5, 0.415, 1.5], [1.55, 3.615, 1.5]] as const) tag(b, 'spare', w, x, 0.62, z); drift(b, 1.5, 0.14, 1.9, -1.5, 1.2, -0.8); drift(b, 1.4, 0.12, 1.6, 1.5, 1.2, 2.5); drift(b, 2.4, 0.2, 2, 1.2, 0, -3.6); b.in(-1.9, 0, 4.6, [0, 0, 0], () => CARGO_PROPS.lantern.make(b, 0));
    });
  }));
  const body = root.children[0]; let gone = 0;
  return { root, update(dt, _t, k) {
    if (k < 0.02) { gone = 0; body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); body.visible = true; return; }
    if (!gone) scene.shake([0, 0, (z0 + z1) / 2], 0.8);
    gone += dt; const f = Math.max(0, gone - 0.35);
    // Рывок к пасти, крен и кубарем под откос.
    body.position.set(-3.2 * Math.min(1, gone * 1.6) - 7 * f, 0.9 * Math.sin(Math.min(1, gone * 1.4) * Math.PI) - 8 * f * f, 12 * f * f); body.rotation.set(f * 0.7, f * 0.5, gone * 0.6 + f * 1.4); body.visible = gone < 3.5;
  } };
};

/** Горит корма: языки по всей площади ловушки, видно сквозь них, но идти туда не хочется. */
const blaze: Make = () => {
  const root = new THREE.Group(), n = 34, g = new THREE.PlaneGeometry(1.5, 2.3, 1, 1).translate(0, 1.15, 0), on = { value: 0 };
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { uT: SKY_TIME, uOn: on },
    vertexShader: `uniform float uT, uOn; varying vec2 vQ; varying float vS; void main(){ float i = float(gl_InstanceID); vS = fract(sin(i * 12.99) * 4375.8); vec2 c = vec2(fract(i * .618) - .5, (i + .5) / ${n}. - .5) * vec2(3.7, 5.5); vQ = vec2(position.x / .75, position.y / 2.3); float h = (.55 + .75 * vS + .2 * sin(uT * 7. + i)) * uOn; vec4 v = modelViewMatrix * vec4(c.x, position.y * h, c.y, 1.); v.x += position.x * (.7 + vS * .6); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform float uT, uOn; varying vec2 vQ; varying float vS; ${NOISE} void main(){ vec2 p = vec2(vQ.x * 1.6 + vS * 9., vQ.y * 2.2 - uT * (2.1 + vS)); float f = fbm(p) + .35 * vn(p * 3.); float body = smoothstep(1., .1, abs(vQ.x) * (1. + vQ.y * 1.1)) * smoothstep(1.05, .1, vQ.y + (f - .5) * .9); float a = body * smoothstep(.28, .7, f + .35 * (1. - vQ.y)); vec3 c = mix(vec3(1., .18, .05), vec3(1., .78, .28), smoothstep(.3, .9, a)); gl_FragColor = vec4(c * a * 1.5 * uOn, 1.); }`,
  });
  const fire = new THREE.InstancedMesh(g, m, n); fire.frustumCulled = false; fire.renderOrder = 8; root.add(fire);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 7.4).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { uT: SKY_TIME, uOn: on }, vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uT, uOn; varying vec2 vU; void main(){ float a = smoothstep(1., .2, length(vU)) * (.55 + .1 * sin(uT * 9.) + .08 * sin(uT * 23.)); gl_FragColor = vec4(vec3(1., .34, .08) * a * uOn, 1.); }' })); glow.position.y = 0.03; glow.renderOrder = 5; root.add(glow);
  return { root, update(dt, _t, k) { on.value += (k - on.value) * Math.min(1, dt * 3); root.visible = on.value > 0.02; } };
};
export const GEAR: NonNullable<LevelClient['machines']> = { none, taxi, spare, blaze };
