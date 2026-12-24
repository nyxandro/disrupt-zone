/** Летящая мелочь: монеты, которые сыплются и звенят по полу, и бумажки, которые медленно кружат. */
import * as THREE from 'three';
import type { V3 } from '../../../../shared/protocol';
import type { World } from '../../../../shared/sim/world';
import { tagArt } from './art';
import { rod } from './props/kit';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const STRIDE = 11;
/** Запас монет: одна сетка, самые старые уступают место новым. Пол ищем лучом один раз, при броске. */
export class Coins {
  readonly mesh: THREE.InstancedMesh;
  private readonly d: Float32Array; private next = 0; private live = 0;
  constructor(private readonly world: World, private readonly max: number, size = 0.13) {
    this.d = new Float32Array(max * STRIDE);
    this.mesh = new THREE.InstancedMesh(rod(size, size, size * 0.24, 10), new THREE.MeshStandardMaterial({ color: '#ffc648', metalness: 0.6, roughness: 0.25, emissive: '#a05a10', emissiveIntensity: 0.5 }), max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.name = 'vc-coins';
    for (let i = 0; i < max; i++) this.mesh.setMatrixAt(i, ZERO);
  }
  toss(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, floor?: number): void {
    const o = this.next * STRIDE; this.next = (this.next + 1) % this.max; this.live = Math.max(this.live, life);
    let f = floor; if (f === undefined) { const h = this.world.ray(x, y, z, 0, -1, 0, 30); f = h ? y - h.t : y - 30; }
    this.d.set([x, y, z, vx, vy, vz, life, Math.random() * 6, 4 + Math.random() * 9, f + 0.03, life], o);
  }
  /** Фонтаном во все стороны. */
  burst(p: V3, n: number, up = 7, wide = 4.5, life = 3.2): void { const h = this.world.ray(p[0], p[1], p[2], 0, -1, 0, 30), floor = h ? p[1] - h.t : p[1] - 30; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = Math.sqrt(Math.random()) * wide; this.toss(p[0], p[1], p[2], Math.sin(a) * v, up * (0.55 + Math.random() * 0.6), Math.cos(a) * v, life * (0.7 + Math.random() * 0.5), floor); } }
  update(dt: number): void {
    if (this.live <= 0) { this.mesh.visible = false; return; }
    this.live -= dt; const { d, mesh } = this; let n = 0;
    for (let i = 0; i < this.max; i++) {
      const o = i * STRIDE; if (d[o + 6] <= 0) continue; d[o + 6] -= dt; if (d[o + 6] <= 0) continue;
      d[o + 4] -= 15 * dt; d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt; d[o + 7] += d[o + 8] * dt;
      if (d[o + 1] < d[o + 9]) { d[o + 1] = d[o + 9]; if (d[o + 4] < -1.5) { d[o + 4] *= -0.42; d[o + 3] *= 0.6; d[o + 5] *= 0.6; } else { d[o + 4] = 0; d[o + 3] = d[o + 5] = 0; d[o + 8] *= 0.2; } }
      const k = Math.min(1, d[o + 6] * 4), rest = Math.abs(d[o + 4]) < 0.01 && d[o + 1] <= d[o + 9] + 0.01;
      mesh.setMatrixAt(n++, M.compose(P.set(d[o], d[o + 1], d[o + 2]), Q.setFromEuler(rest ? E.set(0.06, d[o + 7], 0) : E.set(d[o + 7], d[o + 7] * 0.6, 0.4)), S.setScalar(k)));
    }
    mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { this.mesh.material instanceof THREE.Material && this.mesh.material.dispose(); this.mesh.dispose(); }
}

/** Дождь из бумажек: весь полёт считает видеокарта. burst — взрывом из точки; иначе вечно сыплются сверху в ящике. */
export class Papers {
  readonly mesh: THREE.InstancedMesh; private readonly u = { uT: { value: -1 }, uFrom: { value: new THREE.Vector3() }, uSize: { value: new THREE.Vector3() }, uFloor: { value: 0 } };
  constructor(n: number, forever: boolean, size: V3 = [40, 20, 40]) {
    const g = new THREE.PlaneGeometry(0.62, 0.34, 2, 1), seed = new Float32Array(n * 4), r = Math.random; for (let i = 0; i < n * 4; i++) seed[i] = r(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4));
    const reg = [tagArt('share'), tagArt('cash')], tex = (reg[0]!.mat as THREE.MeshStandardMaterial).map!; const uv = (i: 0 | 1) => new THREE.Vector4(reg[i]!.u0, reg[i]!.v0, reg[i]!.u1 - reg[i]!.u0, reg[i]!.v1 - reg[i]!.v0);
    const m = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide, emissive: '#6a5a40', emissiveIntensity: 0.35 }), { u } = this; u.uSize.value.set(...size);
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u, { uA: { value: uv(0) }, uB: { value: uv(1) } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 seed; uniform float uT, uFloor; uniform vec3 uFrom, uSize; uniform vec4 uA, uB;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvec4 cell = seed.w > .5 ? uA : uB; vMapUv = cell.xy + uv * cell.zw;')
        .replace('#include <begin_vertex>', `vec3 c; float a1 = seed.x * 6.283, lay = 0.;
          ${forever ? 'float fall = fract(seed.y + uT * (.035 + seed.z * .03)); c = uFrom + vec3((seed.x - .5) * uSize.x, uSize.y * (1. - fall), (seed.w - .5) * uSize.z); c.xz += vec2(sin(uT * (.6 + seed.z) + seed.x * 40.), cos(uT * (.5 + seed.y) + seed.z * 40.)) * 1.4;'
      : 'float v = 7. + seed.y * 17., q = (1. - exp(-1.7 * uT)) / 1.7; c = uFrom + vec3(sin(a1) * v * q * (1.2 - seed.z * .6), (seed.z * 13. + 4.) * q, cos(a1) * v * q * (1.2 - seed.z * .6)); float drop = max(0., uT - .7); c.y -= drop * (1.3 + seed.w * 1.5) + min(drop, 1.) * .4; c.xz += vec2(sin(uT * 1.7 + seed.x * 40.), cos(uT * 1.4 + seed.z * 40.)) * min(1., uT) * .7; lay = step(c.y, uFloor + .05 + seed.y * .06); c.y = max(c.y, uFloor + .05 + seed.y * .06);'}
          float spin = mix(uT * (2. + seed.y * 5.) + seed.x * 30., seed.x * 6., lay), tilt = mix(sin(uT * (2.2 + seed.z * 2.) + seed.w * 20.) * 1.1, 1.5708, lay); vec3 transformed = position; transformed.z += abs(position.x) * .25 * sin(uT * 4. + seed.x * 9.) * (1. - lay);
          float ct = cos(tilt), st = sin(tilt), cs = cos(spin), ss = sin(spin); transformed.yz = mat2(ct, st, -st, ct) * transformed.yz; transformed.xz = mat2(cs, -ss, ss, cs) * transformed.xz; transformed += c;`);
    };
    m.customProgramCacheKey = () => `vc-papers-${forever}`;
    this.mesh = new THREE.InstancedMesh(g, m, n); for (let i = 0; i < n; i++) this.mesh.setMatrixAt(i, new THREE.Matrix4()); this.mesh.frustumCulled = false; this.mesh.visible = forever; this.mesh.name = 'vc-papers'; if (forever) u.uT.value = 0;
  }
  start(p: V3, floor: number): void { this.u.uFrom.value.set(...p); this.u.uFloor.value = floor; this.u.uT.value = 0; this.mesh.visible = true; }
  place(p: V3): void { this.u.uFrom.value.set(...p); }
  update(dt: number): void { if (this.u.uT.value < 0) return; this.u.uT.value += dt; }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
