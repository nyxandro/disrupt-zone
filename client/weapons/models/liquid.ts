/** Вода в бутыли: шейдер срезает тело воды по мировой горизонтали, поверхность качается от рывков. */
import * as THREE from 'three';
import { Spring } from '../../gfx/kit';

const UP = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();

export class Liquid {
  readonly mesh: THREE.Mesh;
  private material: THREE.MeshStandardMaterial;
  private u = { uUp: { value: new THREE.Vector3(0, 1, 0) }, uLevel: { value: 0 }, uTop: { value: new THREE.Color('#d9f6ff') } };
  private sx = new Spring(0, 90, 2.6); private sz = new Spring(0, 90, 2.6);
  private prev = new THREE.Vector3(); private pv = new THREE.Vector3(); private warm = false;
  /** half — полувысота и radius тела воды; геометрия с центром в середине бутыли, ось — Y. */
  constructor(g: THREE.BufferGeometry, private half: number, private radius: number, color = '#2fa8f5') {
    const m = this.material = new THREE.MeshStandardMaterial({ color, roughness: 0.12, side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.28 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLq;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLq = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vLq; uniform vec3 uUp, uTop; uniform float uLevel;')
        .replace('#include <color_fragment>', `
float over = dot(vLq, uUp) - uLevel;
if (over > 0.) discard;
float foam = smoothstep(-.012, -.001, over);
diffuseColor.rgb = mix(diffuseColor.rgb * (.62 + .5 * smoothstep(-.2, 0., over)), uTop, foam * .75);
if (!gl_FrontFacing) diffuseColor.rgb = uTop;`);
    };
    m.customProgramCacheKey = () => 'dz-liquid';
    this.mesh = new THREE.Mesh(g, m);
  }
  update(dt: number, fill: number, shake: number, t: number) {
    this.mesh.matrixWorld.decompose(p, q, s);
    const k = s.x || 1;
    if (dt > 0) {
      const vx = (p.x - this.prev.x) / dt / k, vz = (p.z - this.prev.z) / dt / k;
      if (this.warm && Math.abs(vx) + Math.abs(vz) < 40) {
        this.sx.kick(Math.max(-2.5, Math.min(2.5, vx - this.pv.x)) * 1.6); this.sz.kick(Math.max(-2.5, Math.min(2.5, vz - this.pv.z)) * 1.6);
        this.pv.set(vx, 0, vz);
      }
      this.warm = true; this.prev.copy(p);
    }
    const lim = (v: number) => Math.max(-0.75, Math.min(0.75, v));
    UP.set(lim(this.sx.update(0, dt)) + Math.sin(t * 31) * 0.05 * shake, 1, lim(this.sz.update(0, dt)) + Math.sin(t * 27 + 1) * 0.05 * shake).normalize();
    UP.applyQuaternion(q.invert());
    this.u.uUp.value.copy(UP);
    const a = Math.min(1, Math.abs(UP.y)), e = a * this.half + Math.sqrt(1 - a * a) * this.radius;
    this.u.uLevel.value = fill <= 0 ? -1 : -e + 2 * e * (0.04 + fill * 0.9);
  }
  dispose() { this.material.dispose(); }
}
