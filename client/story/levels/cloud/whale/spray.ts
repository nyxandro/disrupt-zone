/** Брызги, дым и облачные хлопья кита: мягкие комочки одним вызовом. Живут сами, пишутся по кругу. */
import * as THREE from 'three';

const MAX = 420;
export class Spray {
  readonly mesh: THREE.InstancedMesh;
  private readonly a: Float32Array; private readonly b: Float32Array; private readonly c: Float32Array;
  private readonly v = new Float32Array(MAX * 3); private readonly life = new Float32Array(MAX * 2); private readonly drag = new Float32Array(MAX * 2);
  private head = 0; private live = 0;
  /** big — во сколько раз крупнее и быстрее клубы: кит вырос, дым не должен отставать. */
  constructor(private readonly big = 1) {
    const g = new THREE.PlaneGeometry(2, 2); this.a = new Float32Array(MAX * 4); this.b = new Float32Array(MAX * 4); this.c = new Float32Array(MAX);
    g.setAttribute('aAt', new THREE.InstancedBufferAttribute(this.a, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aTint', new THREE.InstancedBufferAttribute(this.b, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(this.c, 1).setUsage(THREE.DynamicDrawUsage));
    this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 aAt, aTint; attribute float aSeed; varying vec2 vQ; varying vec4 vT; varying float vS; void main(){ vQ = position.xy; vT = aTint; vS = aSeed; vec4 v = viewMatrix * vec4(aAt.xyz, 1.); float c = cos(aSeed * 40.), s = sin(aSeed * 40.); v.xy += mat2(c, s, -s, c) * position.xy * aAt.w; gl_Position = projectionMatrix * v; }',
      fragmentShader: 'varying vec2 vQ; varying vec4 vT; varying float vS; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); } void main(){ float r = length(vQ), k = n(vQ * 2.6 + vS * 50.) * .6 + n(vQ * 5.3 + vS * 20.) * .4; float a = smoothstep(1., .25, r + (k - .5) * .7); if (a < .01) discard; float shade = .72 + .5 * smoothstep(-.6, .8, vQ.y + (k - .5)); vec3 c = vT.rgb * shade; float glow = max(0., vT.a - 1.); float o = a * min(1., vT.a); gl_FragColor = vec4(c * o * (1. + glow), o * (1. - min(1., glow)));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    }), MAX);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 11; this.mesh.count = MAX;
  }
  /** alpha больше единицы — светится. grow — во сколько раз разрастётся к концу. */
  puff(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number, color: THREE.Color, alpha = 0.8, grav = 0, grow = 1.6): void {
    size *= this.big; const q = Math.sqrt(this.big); vx *= q; vy *= q; vz *= q;
    const i = this.head = (this.head + 1) % MAX, o = i * 4;
    this.a[o] = x; this.a[o + 1] = y; this.a[o + 2] = z; this.a[o + 3] = size; this.b[o] = color.r; this.b[o + 1] = color.g; this.b[o + 2] = color.b; this.b[o + 3] = alpha; this.c[i] = Math.random();
    this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz; this.life[i * 2] = life; this.life[i * 2 + 1] = life; this.drag[i * 2] = grav; this.drag[i * 2 + 1] = (size * (grow - 1)) / life; this.live = Math.max(this.live, life);
    this.alpha[i] = alpha;
  }
  private readonly alpha = new Float32Array(MAX);
  update(dt: number): void {
    this.mesh.visible = this.live > 0; if (!this.mesh.visible) return; this.live -= dt;
    const { a, b, v, life, drag } = this, k = Math.exp(-1.1 * dt);
    for (let i = 0; i < MAX; i++) { if (life[i * 2] <= 0) { a[i * 4 + 3] = 0; continue; } life[i * 2] -= dt; const o = i * 4, p = i * 3; v[p] *= k; v[p + 1] = v[p + 1] * k - drag[i * 2] * dt; v[p + 2] *= k; a[o] += v[p] * dt; a[o + 1] += v[p + 1] * dt; a[o + 2] += v[p + 2] * dt; a[o + 3] += drag[i * 2 + 1] * dt; const q = Math.max(0, life[i * 2] / life[i * 2 + 1]); b[o + 3] = this.alpha[i] * Math.min(1, q * 1.7); if (life[i * 2] <= 0) a[o + 3] = 0; }
    for (const n of ['aAt', 'aTint', 'aSeed']) this.mesh.geometry.getAttribute(n).needsUpdate = true;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
