/** Взрыв диффузора: шар пиксельного шума, который за полсекунды «проясняется» в картинку с лишними пальцами и осыпается пикселями. */
import * as THREE from 'three';
import { particleAtlas } from './atlas';
import { ATLAS_SAMPLE } from './particles';

const MAX = 6;
const LIFE = 1.15;

const VERT = /* glsl */ `
attribute vec4 aBlast; attribute vec2 aState;
varying vec2 vP; varying vec2 vState;
void main() {
  vP = position.xy; vState = aState;
  float t = aState.x;
  float grow = 1.0 - pow(1.0 - min(1.0, t / 0.28), 3.0);
  float s = aBlast.w * (0.25 + 0.75 * grow + 0.12 * t);
  vec4 mv = viewMatrix * vec4(aBlast.xyz + vec3(0.0, t * 0.55, 0.0), 1.0);
  float a = sin(t * 14.0) * 0.12 * (1.0 - t);
  mv.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * s;
  mv.xyz *= 1.0 - min(0.5, 0.9 / max(length(mv.xyz), 0.1));
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */ `
uniform sampler2D uMap; uniform vec4 uRect;
varying vec2 vP; varying vec2 vState;
${ATLAS_SAMPLE}
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + vState.y) * 43758.5453); }
void main() {
  float t = vState.x;
  float n = 9.0 * exp2(floor(min(t * 9.0, 4.0)));
  vec2 cell = floor((vP + 0.5) * n);
  vec2 q = (cell + 0.5) / n;
  vec4 img = atlasSample(uMap, uRect.xy + uRect.zw * q);
  // Шумовой шар с рваным пиксельным краем
  float r = length(q - 0.5);
  float frame = floor(t * 40.0);
  float edge = 0.47 * smoothstep(0.0, 0.16, t) + (h(cell + frame) - 0.5) * 0.09;
  vec3 noise = vec3(h(cell + frame * 1.7), h(cell * 1.3 + frame + 5.0), h(cell * 0.7 - frame + 9.0));
  noise = mix(noise, noise * noise * vec3(2.4, 1.1, 2.6), 0.6);
  float clear = smoothstep(0.1, 0.52, t);
  float useImg = step(h(cell + 31.0), clear * 1.05);
  float aNoise = step(r, edge);
  vec3 c = mix(noise * 1.5, mix(noise, img.rgb, 0.55 + 0.45 * clear), useImg);
  float a = mix(aNoise, img.a, useImg);
  // Раскалённая середина в первые мгновения
  float hot = smoothstep(0.24, 0.0, t) * smoothstep(0.5, 0.0, r);
  c += vec3(3.0, 2.2, 1.2) * hot;
  // Осыпание: пиксели гаснут поодиночке, от краёв к центру
  float gone = smoothstep(0.62, 1.0, t);
  a *= step(gone * 1.35, h(cell + 77.0) + (0.5 - r) * 0.7 + 0.02);
  if (a < 0.02) discard;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a);
}`;

export class Blasts {
  readonly mesh: THREE.Mesh;
  private readonly center = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  private readonly state = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2);
  private readonly age = new Float32Array(MAX).fill(LIFE);
  private next = 0;

  constructor() {
    const atlas = particleAtlas(), quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
    g.setIndex(quad.index); g.setAttribute('position', quad.getAttribute('position'));
    g.setAttribute('aBlast', this.center); g.setAttribute('aState', this.state);
    g.instanceCount = MAX;
    const m = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: atlas.texture }, uRect: { value: new THREE.Vector4().fromArray(atlas.rects, atlas.index.gen * 4) } },
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, premultipliedAlpha: true, depthWrite: false,
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 21; this.mesh.visible = false;
  }

  add(x: number, y: number, z: number, size: number): void {
    const i = this.next; this.next = (this.next + 1) % MAX;
    this.age[i] = 0;
    this.center.setXYZW(i, x, y, z, size); this.center.needsUpdate = true;
    this.state.setXY(i, 0, Math.random() * 50);
  }

  update(dt: number): void {
    let live = false;
    for (let i = 0; i < MAX; i++) {
      if (this.age[i] >= LIFE) continue;
      this.age[i] += dt;
      if (this.age[i] >= LIFE) { this.center.setW(i, 0); this.center.needsUpdate = true; } else live = true;
      this.state.setX(i, Math.min(1, this.age[i] / LIFE));
    }
    this.state.needsUpdate = true;
    this.mesh.visible = live;
  }

  clear(): void { this.age.fill(LIFE); for (let i = 0; i < MAX; i++) this.center.setW(i, 0); this.center.needsUpdate = true; this.mesh.visible = false; }
}
