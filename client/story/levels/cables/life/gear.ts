/** Крупная живая техника шахты: турбина подъёма, табло фаз, кольца ядра холода, брызги хладагента. */
import * as THREE from 'three';
import * as F from '../../../../world/props/forms';
import type { Builder } from '../../../../world/props/build';
import { piece } from '../../../../world/props/factoryKit';
import { SHAFT } from '../../../../../shared/story/levels/cables/machines';
import { ARENA } from '../../../../../shared/story/levels/cables/spots';
import { FAT, MONO, dot, fill, rr, text } from '../../../../world/props/paint';
import { canvasTexture, clamp01, damp } from '../../../../gfx/kit';
import { shaftClock } from '../shaft';
import { C, ring } from '../props/kit';

const TAIL = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n', FLAT = [Math.PI / 2, 0, 0] as const;
const glowMat = (frag: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ uniforms: { uT: shaftClock, ...uniforms }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float uT; varying vec2 vU; ${frag}` });

/** Главный вентилятор: два встречных винта в кожухе на дне шахты. Первый включают фазы, второй — раскрутка плитами. */
export class Turbine {
  readonly group = new THREE.Group();
  private readonly low: THREE.Object3D; private readonly high: THREE.Object3D; private readonly blur: THREE.Mesh; private readonly k = { value: 0 };
  private a = 0; private b = 0; private va = 0.25; private vb = 0.12;
  constructor() {
    const x = (SHAFT[0] + SHAFT[2]) / 2, z = (SHAFT[1] + SHAFT[3]) / 2, g = this.group; g.position.set(x, -3.4, z);
    // Кожух, растяжки, решётка и мотор.
    piece(g, 'cab-turbine', 1, (b) => {
      b.add(F.turn([[4.75, -3.2], [5.25, -3.2], [5.35, 1.0], [5.1, 1.35], [4.8, 1.2], [4.72, 0.6]], 40), C.frame, 0, 0, 0); b.lamp(ring(4.92, 0.07, 48, 5), C.cyan, 3.4, 0, 1.3, 0, { r: FLAT }); b.lamp(ring(5.36, 0.05, 48, 4), C.pink, 2.6, 0, -0.6, 0, { r: FLAT });
      for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; b.box(0.5, 0.14, 0.3, i % 2 ? C.yellow : C.ink, Math.cos(a) * 5.12, 1.38, Math.sin(a) * 5.12, { r: [0, -a, 0], c: 0.03 }); if (i % 4 === 0) { b.box(0.34, 9, 0.34, C.deep, Math.cos(a + 0.785) * 5.5, -6, Math.sin(a + 0.785) * 5.5, { c: 0.05 }); } }
      for (const q of [0, 1.571]) for (const y of [-0.9, -2.9]) b.box(9.6, 0.26, 0.42, C.blue, 0, y, 0, { r: [0, q + 0.4, 0], c: 0.05, f: 'metal' });
      b.cyl(1.05, 1.25, 2.6, C.ink, 0, -2.2, 0, { seg: 18, c: 0.1 }); b.lamp(ring(1.22, 0.05, 26, 4), C.lime, 3, 0, -1.5, 0, { r: FLAT }); for (let i = 0; i < 8; i++) { const a = i * 0.785; b.box(0.12, 1.7, 0.16, C.frame, Math.cos(a) * 1.2, -2.3, Math.sin(a) * 1.2, { r: [0, -a, 0], c: 0.02 }); }
    }, 1);
    const blades = (b: Builder, n: number, R: number, c: string, tip: string, pitch: number) => { b.cyl(0.8, 0.95, 0.5, C.ink, 0, 0, 0, { seg: 16, c: 0.08 }); b.puff(1.1, 0.6, 1.1, c, 0, 0.3, 0, { p: 2.2, seg: 3, f: 'gloss' }); for (let i = 0; i < n; i++) b.in(0, 0, 0, [0, (i / n) * 6.283, 0], () => { b.box(R - 0.7, 0.08, 1.35, c, (R + 0.7) / 2, 0, 0, { r: [pitch, 0, 0], c: 0.03, f: 'metal' }); b.box(0.5, 0.1, 1.42, tip, R - 0.25, 0, 0, { r: [pitch, 0, 0], c: 0.03 }); b.lamp(F.box(0.1, 0.12, 1.3, 0), C.cyan, 3, R - 0.02, 0, 0, { r: [pitch, 0, 0] }); }); };
    this.low = piece(g, 'cab-rotor-low', 1, (b) => blades(b, 7, 4.6, C.steel, C.yellow, 0.5), 1); this.high = piece(g, 'cab-rotor-high', 1, (b) => blades(b, 5, 4.5, '#7a86d8', C.pink, -0.55), 1); this.high.position.y = -1.9;
    this.blur = new THREE.Mesh(new THREE.RingGeometry(0.9, 4.65, 48, 1).rotateX(-Math.PI / 2), glowMat(`uniform float uK; void main() { vec2 p = vU * 2. - 1.; float r = length(p), a = atan(p.y, p.x), s = .5 + .5 * sin(a * 7. - uT * 31.), q = .5 + .5 * sin(a * 23. + uT * 47.); gl_FragColor = vec4(mix(vec3(.1, .7, .95), vec3(1., .3, .75), clamp(uK - 1., 0., 1.)) * (.12 + .3 * s * q) * min(uK, 1.) * smoothstep(1., .9, r) * smoothstep(.15, .5, r), 1.);${TAIL}}`, { uK: this.k }));
    this.blur.position.y = 0.35; this.blur.renderOrder = 5; g.add(this.blur);
    g.traverse((o) => { o.castShadow = false; });
  }
  get power(): number { return this.k.value; }
  get at(): [number, number, number] { const p = this.group.position; return [p.x, p.y, p.z]; }
  update(dt: number, first: boolean, second: boolean): void { this.va = damp(this.va, first ? (second ? 21 : 13) : 0.25, 0.8, dt); this.vb = damp(this.vb, second ? 19 : 0.12, 0.8, dt); this.a += this.va * dt; this.b -= this.vb * dt; this.low.rotation.y = this.a; this.high.rotation.y = this.b; this.k.value = damp(this.k.value, first ? (second ? 2 : 1) : 0, 1, dt); this.blur.visible = this.k.value > 0.03; }
}

/** Табло над шахтой: три лампы фаз и раскрутка в процентах. */
export class PhaseBoard {
  readonly mesh: THREE.Mesh; private readonly map: THREE.CanvasTexture; private on = -1; private spin = -1;
  constructor() {
    this.map = canvasTexture(512, 256, () => undefined); this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.7), new THREE.MeshBasicMaterial({ map: this.map, toneMapped: false, color: '#d8d8d8' })); this.mesh.position.set(82.96, 14.6, 23); this.mesh.rotation.y = -Math.PI / 2; this.mesh.name = 'cables-phases'; this.set(0, 0);
  }
  set(on: number, spin: number): void {
    const q = Math.floor(spin * 20); if (on === this.on && q === this.spin) return; this.on = on; this.spin = q;
    const g = (this.map.image as HTMLCanvasElement).getContext('2d')!; fill(g, '#070a22', 0, 0, 512, 256); rr(g, 8, 8, 496, 240, 24, undefined, '#22e2f5', 7);
    ['#22e2f5', '#ff3fa0', '#8dff4a'].forEach((c, i) => { const x = 96 + i * 160, lit = i < on; if (lit) { g.save(); g.shadowColor = c; g.shadowBlur = 40; dot(g, x, 88, 44, c); g.restore(); dot(g, x - 14, 74, 12, '#ffffff'); } else dot(g, x, 88, 44, '#141a44', '#3a4590', 6); text(g, `${i + 1}`, x, 92, { size: 46, color: lit ? '#070a22' : '#5564b8', font: FAT }); });
    if (on < 3) text(g, `ФАЗ: ${on} ИЗ 3`, 256, 196, { size: 52, color: '#ffffff', font: FAT, max: 440 });
    else { rr(g, 40, 164, 432, 60, 14, '#141a44', '#3a4590', 5); rr(g, 46, 170, 420 * clamp01(spin), 48, 10, '#8dff4a'); text(g, spin >= 1 ? 'ЛЕТИМ!' : `ОБОРОТЫ ${Math.round(spin * 100)} %`, 256, 196, { size: 36, color: '#ffffff', font: MONO, stroke: '#070a22', strokeW: 8, max: 400 }); }
    this.map.needsUpdate = true;
  }
}

/** Ядро холода: чем больше батарей, тем больше колец крутится и ярче столб. */
export class Core {
  readonly group = new THREE.Group(); private readonly rings: THREE.Object3D[]; private readonly beam: THREE.Mesh; private readonly k = { value: 0 }; private pulse = 0;
  constructor() {
    this.group.position.set(36, 0, -22);
    this.rings = [0, 1, 2].map((i) => { const p = piece(this.group, `cab-core${i}`, 1, (b) => { const R = 2.75 - i * 0.12; b.add(ring(R, 0.12, 44, 7), C.steel, 0, 0, 0, { r: FLAT, f: 'metal' }); b.lamp(ring(R + 0.02, 0.05, 44, 4), i === 1 ? C.pink : C.cold, 3.4, 0, 0.12, 0, { r: FLAT }); for (let n = 0; n < 6; n++) { const a = (n / 6) * 6.283; b.box(0.5, 0.5, 0.34, n % 2 ? C.frame : C.white, Math.cos(a) * R, 0, Math.sin(a) * R, { r: [0, -a, 0], c: 0.06 }); b.lamp(F.box(0.08, 0.24, 0.36, 0), C.cyan, 3, Math.cos(a) * (R + 0.26), 0, Math.sin(a) * (R + 0.26), { r: [0, -a, 0] }); } }, 1); p.position.y = 21.6 + i * 1.7; return p; });
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.45, 8, 24, 1, true), glowMat(`uniform float uK; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); } void main() { vec2 q = floor(vec2(vU.x * 40., vU.y * 26. - uT * 9.)); float s = step(.72, h(q)) * (.4 + .6 * h(q + 3.)), e = smoothstep(0., .1, vU.y) * smoothstep(1., .8, vU.y); gl_FragColor = vec4(vec3(.35, .85, 1.) * (s * .55 + .1) * e * uK, 1.);${TAIL}}`, { uK: this.k }));
    this.beam.position.y = 22.4; this.beam.renderOrder = 5; this.group.add(this.beam);
  }
  kick(): void { this.pulse = 1; }
  update(dt: number, t: number, have: number, need: number): void { this.pulse = Math.max(0, this.pulse - dt * 0.8); this.k.value = damp(this.k.value, have / Math.max(1, need) + this.pulse * 1.5, 2.5, dt); this.beam.visible = this.k.value > 0.02; this.rings.forEach((r, i) => { const on = have > i || have >= need ? 1 : 0; r.rotation.y += dt * (on ? (i % 2 ? -1.6 : 1.3) * (1 + this.pulse * 4) : 0.05); r.position.y = 21.6 + i * 1.7 + Math.sin(t * 1.4 + i * 2) * 0.12 * on; r.rotation.z = Math.sin(t * 0.8 + i) * 0.05 * on; }); }
}

/** Хладагент с макушки колонны: шесть струй на червя и облако пара. */
export class Coolant {
  readonly group = new THREE.Group(); private readonly k = { value: 0 }; private left = 0;
  constructor() {
    this.group.position.set(ARENA.x, 23.2, ARENA.z);
    piece(this.group, 'cab-nozzles', 1, (b) => { b.add(ring(3.7, 0.24, 30, 8), C.white, 0, 0, 0, { r: FLAT }); b.lamp(ring(3.98, 0.05, 40, 4), C.cyan, 3, 0, 0, 0, { r: FLAT }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; b.cyl(0.24, 0.42, 0.7, C.frame, Math.cos(a) * 4.2, -0.24, Math.sin(a) * 4.2, { r: [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9], seg: 10, c: 0.04 }); b.cyl(0.44, 0.44, 0.12, C.yellow, Math.cos(a) * 4.45, -0.44, Math.sin(a) * 4.45, { r: [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9], seg: 12 }); } }, 1);
    // Струя: завеса, расходящаяся книзу.
    const g = new THREE.CylinderGeometry(4.9, 10.4, 13, 36, 6, true), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const v = 0.5 - p.getY(i) / 13, k = 1 + Math.sin(v * 2.2) * 0.22; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: shaftClock, uK: this.k }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uT, uK; varying vec2 vU; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
        void main() { float s = pow(.5 + .5 * cos(vU.x * 37.7), 1.6), d = 1. - vU.y, a = n(vec2(vU.x * 60., vU.y * 7. + uT * 9.)) * .6 + n(vec2(vU.x * 130., vU.y * 15. + uT * 15.)) * .4, wet = smoothstep(.0, .08, d) * smoothstep(1., .5, d); gl_FragColor = vec4(mix(vec3(.45, .85, 1.), vec3(1.), a), clamp((s * .7 + d * .5) * smoothstep(.3, .75, a) * wet * uK, 0., .85));${TAIL}}` }));
    m.position.y = -6.6; m.renderOrder = 7; this.group.add(m); this.curtain = m;
  }
  private readonly curtain: THREE.Mesh;
  pour(seconds: number): void { this.left = seconds; }
  update(dt: number): void { this.left -= dt; this.k.value = damp(this.k.value, this.left > 0 ? 1 : 0, this.left > 0 ? 9 : 2.5, dt); this.curtain.visible = this.k.value > 0.02; }
}
