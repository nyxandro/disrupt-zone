/** Что живёт вокруг островов само по себе: водопады охлаждения, радуги, рекламные дирижабли, стая чеков-чаек, разряды в туче. */
import * as THREE from 'three';
import { piece } from '../../../world/props/factoryKit';
import * as F from '../../../world/props/forms';
import { isleOf } from '../../../../shared/story/levels/cloud/isles';
import { AIR, HAZE, NOISE } from './air';
import { tag, type Tag } from './art';
import { BOLTS, FLAT, film } from './gear';
import { C, Z90, ball, cone, gloss, halo, metal } from './props/kit';

/** Водопад: остров, угол от севера по часовой, ширина, м. */
const FALLS: readonly (readonly [string, number, number])[] = [['hall', 4.3, 2.4], ['terrace', 1.9, 2.2], ['hub', 2.6, 2.6], ['hub', 5.0, 1.8], ['amazon', 4.4, 2.4], ['azure', 5.3, 2.2], ['google', 1.3, 2.4], ['pier', 1.75, 2.2], ['office', 1.62, 3.2], ['office', 4.66, 3.2], ['a0', 3.7, 2.2], ['a3', 5.2, 1.8], ['a4', 1.1, 1.8]];
function falls(): THREE.Mesh {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], N = 16;
  for (const [id, a, w] of FALLS) {
    const i = isleOf(id), dx = Math.sin(a), dz = -Math.cos(a), t = Math.atan2(dz / i.rz, dx / i.rx), e = 2 / i.n, X = i.x + i.rx * Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** e * 0.99, Z = i.z + i.rz * Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** e * 0.99, o = pos.length / 3;
    for (let k = 0; k <= N; k++) { const q = k / N, out = 0.35 + 1.5 * Math.sqrt(q), y = i.y - 1.5 - 19 * q ** 1.6, s = w * (0.5 + 0.35 * q); for (const c of [-1, -0.33, 0.33, 1]) { const bow = (1 - c * c) * 0.35; pos.push(X + dx * (out + bow) - dz * c * s, y, Z + dz * (out + bow) + dx * c * s); uv.push((c + 1) / 2, q); } }
    for (let k = 0; k < N; k++) for (let c = 0; c < 3; c++) { const p = o + k * 4 + c; idx.push(p, p + 1, p + 4, p + 1, p + 5, p + 4); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, film({ uniforms: AIR, vertexShader: FLAT, fragmentShader: `uniform float uT; varying vec2 vU; varying vec3 vW; ${NOISE} ${HAZE} void main(){ float x = vU.x, y = vU.y, seed = floor(vW.x * .1) * 3.; float s = vn(vec2(x * 16. + seed, y * 3.2 - uT * 1.5)) * .55 + vn(vec2(x * 38., y * 8. - uT * 3.1)) * .45, foam = smoothstep(.52, .86, s + y * .16); float side = smoothstep(0., .16, x) * smoothstep(1., .84, x); vec3 c = mix(vec3(.10, .34, .52), vec3(.95, .92, .92), foam); c += vec3(.5, .22, .10) * pow(max(0., dot(normalize(vW - cameraPosition), uSun)), 3.); float a = side * (.42 + foam * .5) * smoothstep(1., .5, y) * smoothstep(0., .04, y); gl_FragColor = vec4(mix(c, vec3(.03, .03, .08), uStorm), a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
  m.renderOrder = 4; m.frustumCulled = false; return m;
}
/** Радуги: одна исполинская на востоке и малые у водопадов. */
function rainbows(): THREE.Mesh {
  const list: readonly (readonly [number, number, number, number, number])[] = [[66, -22, 26, 58, -1.35], [-43, 2, 40, 8, 0.9], [10, 4, 36, 9, 0.25], [27, 14, -72, 9, -0.6]], pos: number[] = [], uv: number[] = [], idx: number[] = [], N = 40;
  for (const [x, y, z, r, yaw] of list) { const o = pos.length / 3; for (let k = 0; k <= N; k++) { const a = (k / N) * Math.PI; for (const q of [0.88, 1]) { const u = Math.cos(a) * r * q; pos.push(x + u * Math.cos(yaw), y + Math.sin(a) * r * q, z - u * Math.sin(yaw)); uv.push((q - 0.88) / 0.12, k / N); } } for (let k = 0; k < N; k++) { const p = o + k * 2; idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, film({ blending: THREE.AdditiveBlending, uniforms: AIR, vertexShader: FLAT, fragmentShader: 'uniform float uStorm; varying vec2 vU; void main(){ float h = (1. - vU.x) * .78; vec3 c = clamp(abs(mod(h * 6. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.); float a = smoothstep(0., .18, vU.x) * smoothstep(1., .82, vU.x) * smoothstep(0., .16, vU.y) * smoothstep(1., .84, vU.y); gl_FragColor = vec4(c * a * .30 * (1. - uStorm), 1.); }' }));
  m.renderOrder = 3; m.frustumCulled = false; return m;
}

/** Рекламный дирижабль: пузатый, с хвостом и транспарантом. */
function ship(root: THREE.Group, n: number): { o: THREE.Object3D; prop: THREE.Object3D } {
  const c = [C.cloud, C.coral, C.sun][n]!, o = piece(root, `cloudShip${n}`, 1, (b) => {
    b.add(F.turn([[0, -9], [0.9, -8.6], [2.2, -6.6], [3, -3], [3.1, 0.4], [2.6, 4], [1.5, 7], [0.5, 8.7], [0, 9]], 26), c, 0, 0, 0, { r: [Math.PI / 2, 0, 0], ...gloss }); for (let i = 0; i < 8; i++) b.add(F.turn([[0.02, -8.9], [0.92, -8.6], [2.22, -6.6], [3.03, -3], [3.13, 0.4], [2.63, 4], [1.52, 7], [0.5, 8.72]], 2), n ? C.cloud : C.coral, 0, 0, 0, { r: [Math.PI / 2, 0, i * Math.PI / 4], s: [0.12, 1, 1] });
    for (let i = 0; i < 4; i++) b.in(0, 0, 0, [0, 0, i * Math.PI / 2 + Math.PI / 4], () => b.box(0.16, 2.6, 2.4, C.red, 0, 1.9, 7.4, { c: 0.05, r: [0.3, 0, 0] })); b.box(1.3, 1.1, 3.6, C.woodD, 0, -3.6, -0.6, { c: 0.2 }); b.box(1.34, 0.12, 3.64, C.gold, 0, -3.1, -0.6, { c: 0.03, ...metal }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.lamp(F.box(0.02, 0.4, 0.4, 0.05), '#ffe2ac', 1.8, s * 0.66, -3.5, -1.9 + i * 0.66); b.cyl(0.26, 0.3, 0.6, C.steel, 0, -3.6, 1.6, { r: Z90, seg: 10 }); for (const s of [-1, 1]) for (const z of [-1.8, 0.8]) b.tube([[s * 0.5, -3.1, z], [s * 1.1, -2.6, z]], 0.04, C.ink, { seg: 2, rad: 4 }); b.lamp(ball(0.2, 8), C.red, 3, 0, 0, -9.1); b.add(cone(0.3, 0.5, 8), C.gold, 0, 0, -9, { r: [-Math.PI / 2, 0, 0], ...metal });
    for (const s of [-1, 1]) tag(b, `ship${n}` as Tag, 7.6, s * 3.16, 0.2, -0.4, [0, s * Math.PI / 2, 0]);
  }, 0.9), prop = piece(o as THREE.Group, 'cloudShipFan', 1, (b) => { for (let i = 0; i < 3; i++) b.box(0.18, 1.9, 0.05, C.gold, 0, 0, 0, { c: 0.02, r: [0, 0, i * Math.PI / 3] }); b.add(halo(1, 0.04, 20), C.steel, 0, 0, 0, metal); }, 1); prop.position.set(0, -3.6, 2);
  return { o, prop };
}
/** Чайки из кассовых чеков: сложены пополам и машут краями. */
function gulls(n: number): THREE.InstancedMesh {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.9, 0, -0.22, 0, 0, -0.34, 0, 0, 0.34, -0.9, 0, 0.3, 0.9, 0, -0.22, 0.9, 0, 0.3], 3)); g.setIndex([0, 3, 2, 0, 2, 1, 1, 2, 5, 1, 5, 4]);
  const m = film({ transparent: false, depthWrite: true, uniforms: AIR, vertexShader: `uniform float uT; varying float vL; varying vec3 vP; varying vec3 vW; void main(){ float i = float(gl_InstanceID), a = fract(sin(i * 12.99) * 4375.8), b = fract(sin(i * 78.2) * 1433.7), c = floor(i / 14.); vec3 home = vec3(sin(c * 2.4) * 34., 13. + c * 4.5 + b * 5., 74. - c * 46.); float w = uT * (.20 + .05 * a) + i * .37 + c, r = 9. + b * 11.; vec3 at = home + vec3(cos(w) * r, sin(w * 1.7 + i) * 1.6, sin(w) * r); float h = -w; vec3 p = position; p.y += abs(p.x) * (.35 + .55 * sin(uT * (5. + a * 3.) + i * 2.)); p *= .75 + a * .5; p = vec3(p.x * cos(h) + p.z * sin(h), p.y, -p.x * sin(h) + p.z * cos(h)); vL = .72 + .28 * sin(uT * (5. + a * 3.) + i * 2. + position.x); vP = position; vec4 q = vec4(at + p, 1.); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`, fragmentShader: `uniform float uT; varying float vL; varying vec3 vP, vW; ${HAZE} void main(){ vec3 c = vec3(.86, .72, .68) * vL; if (abs(vP.x) > .2 && fract(vP.x * 7.) < .28 && abs(vP.z) < .2) c *= .45; if (abs(vP.x) > .74) c = vec3(.75, .20, .16) * vL; vec3 v = vW - cameraPosition; float d = length(v); c = mix(c, hazeAt(v / d), (1. - exp(-pow(d * .0055, 2.)))); gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; return o;
}

export interface Backdrop { group: THREE.Group; update(dt: number, t: number, eye: THREE.Vector3): void; dispose(): void }
export function createBackdrop(quality: string): Backdrop {
  const group = new THREE.Group(), water = falls(), bow = rainbows(), birds = gulls(quality === 'low' ? 28 : 70), fleet = [0, 1, 2].map((n) => ship(group, n)); group.add(water, bow, birds);
  const at = [[-66, 34, 60, 0.4], [70, 26, 20, 2.4], [-60, 46, -104, 4.4]] as const;
  return {
    group,
    update(dt, t, eye) {
      const inside = AIR.uStorm.value > 0.9; birds.visible = bow.visible = !inside; water.visible = !inside;
      fleet.forEach(({ o, prop }, n) => { const [x, y, z, p] = at[n], a = t * 0.028 + p; o.visible = !inside && Math.hypot(eye.x - x, eye.z - z) < 200; o.position.set(x + Math.cos(a) * 16, y + Math.sin(t * 0.3 + p) * 1.2, z + Math.sin(a) * 34); o.rotation.y = Math.atan2(16 * Math.sin(a), -34 * Math.cos(a)); o.rotation.z = Math.sin(t * 0.4 + p) * 0.03; prop.rotation.z += dt * 7; });
    },
    dispose() { for (const o of [water, bow, birds]) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } },
  };
}

/** Разовые молнии: куда сказали, туда и ударило. */
export class Zaps {
  readonly group = new THREE.Group();
  private readonly pool = Array.from({ length: 4 }, () => { const k = { value: 0 }, H = 26, m = film({ blending: THREE.AdditiveBlending, uniforms: { ...AIR, uK: k }, vertexShader: FLAT, fragmentShader: `uniform float uT, uK; varying vec2 vU; ${NOISE} ${BOLTS(1)} void main(){ float s = strands(vec2((vU.x - .5) * 6., vU.y * ${H}.), 1., uT); gl_FragColor = vec4((vec3(.4, .5, 1.4) * s + vec3(1.) * max(0., s - 1.2) * 1.6) * uK * smoothstep(1., .6, vU.y), 1.); }` }), o = new THREE.Mesh(new THREE.PlaneGeometry(6, H).translate(0, H / 2, 0), m); o.visible = false; o.renderOrder = 10; o.frustumCulled = false; this.group.add(o); return { o, k }; });
  private next = 0;
  hit(x: number, y: number, z: number): void { const p = this.pool[this.next = (this.next + 1) % this.pool.length]; p.o.position.set(x, y, z); p.k.value = 1.5; p.o.visible = true; }
  update(dt: number, eye: THREE.Vector3): void { for (const p of this.pool) { if (!p.o.visible) continue; p.k.value -= dt * 4; p.o.visible = p.k.value > 0; p.o.rotation.y = Math.atan2(eye.x - p.o.position.x, eye.z - p.o.position.z); } }
  dispose(): void { for (const p of this.pool) { p.o.geometry.dispose(); (p.o.material as THREE.Material).dispose(); } }
}

/** Лучи маяков: от фонаря к стене тучи; зажигаются по одному. */
export class Beams {
  readonly group = new THREE.Group();
  private readonly list: { on: { value: number }; want: number }[];
  constructor(from: readonly (readonly [number, number, number])[], to: readonly [number, number, number], colors: readonly string[]) {
    this.list = from.map((p, n) => {
      const a = new THREE.Vector3(...p), z = new THREE.Vector3(...to), d = z.clone().sub(a), L = d.length(), on = { value: 0 };
      const o = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 2.4, L, 18, 1, true).translate(0, L / 2, 0).rotateX(Math.PI / 2), film({ blending: THREE.AdditiveBlending, uniforms: { ...AIR, uOn: on, uC: { value: new THREE.Color(colors[n]) } }, vertexShader: 'varying vec2 vU; varying float vF; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vec3 q = normalize(mat3(modelMatrix) * vec3(position.xy, 0.)); vF = abs(dot(q, normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `uniform float uT, uOn; uniform vec3 uC; varying vec2 vU; varying float vF; ${NOISE} void main(){ float n = .7 + .3 * vn(vec2(vU.x * 8., vU.y * 14. - uT * 3.)); float a = pow(vF, 1.7) * n * smoothstep(uOn * 1.05, uOn * 1.05 - .08, 1. - vU.y) * step(.01, uOn); gl_FragColor = vec4(uC * a * .9, 1.); }` }));
      o.position.copy(a); o.lookAt(z); o.renderOrder = 7; o.frustumCulled = false; this.group.add(o);
      return { on, want: 0 };
    });
  }
  light(n: number, on: boolean): void { this.list[n].want = on ? 1 : 0; }
  update(dt: number, k: number): void { this.list.forEach((b, i) => { b.on.value += (b.want - b.on.value) * Math.min(1, dt * 1.4); this.group.children[i].visible = b.on.value > 0.01 && k < 0.95; }); }
  dispose(): void { for (const o of this.group.children as THREE.Mesh[]) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }
}
